import { describe, expect, it } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import { SupabaseRepo, bersihkanCari, petakanGalat } from './SupabaseRepo'

// Klien Supabase tiruan: setiap pemanggilan berantai dicatat, dan `jawab` menentukan hasilnya.
type Panggilan = [string, unknown[]]
interface Jawaban {
  data?: unknown
  count?: number | null
  error?: unknown
}

function buatKlien(jawab: (tabel: string, panggilan: Panggilan[]) => Jawaban) {
  const log: Array<{ tabel: string; panggilan: Panggilan[] }> = []
  const klien = {
    from(tabel: string) {
      const panggilan: Panggilan[] = []
      log.push({ tabel, panggilan })
      const kueri: unknown = new Proxy(
        {},
        {
          get(_sasaran, nama) {
            if (typeof nama !== 'string') return undefined
            if (nama === 'then') {
              return (ok: (v: unknown) => unknown, tolak: (e: unknown) => unknown) =>
                Promise.resolve()
                  .then(() => {
                    const j = jawab(tabel, panggilan)
                    return { data: j.data ?? null, count: j.count ?? null, error: j.error ?? null }
                  })
                  .then(ok, tolak)
            }
            return (...args: unknown[]) => {
              panggilan.push([nama, args])
              return kueri
            }
          },
        },
      )
      return kueri
    },
  }
  return { klien: klien as unknown as SupabaseClient, log }
}

const repoDari = (klien: SupabaseClient, tamu = false) => new SupabaseRepo(() => Promise.resolve(klien), () => tamu)
const ada = (p: Panggilan[], nama: string) => p.find(([n]) => n === nama)
const ID = '3f1d6a52-7f0b-4c52-9d0e-0a1b2c3d4e5f'
const waktu = '2026-12-05T10:00:00.000Z'

const barisNasabah = (id: string, nama: string) => ({
  id, no_rekening: 'REK-0001', nama_siswa: nama, kelas: '5A', status: 'aktif', created_at: waktu, updated_at: waktu,
})
const barisTransaksi = (i: number) => ({
  id: `t-${i}`, id_nasabah: ID, jenis_transaksi: 'Setor', nominal: 1000, tanggal: '2026-12-01',
  petugas: 'Bu Rina', id_petugas: null, keterangan: null, created_at: waktu,
})

describe('petakanGalat', () => {
  it('mengenali kode dari trigger database', () => {
    expect(petakanGalat({ message: 'saldo_kurang', details: '30000', code: 'P0001' })).toMatchObject({ kode: 'saldo_kurang' })
    expect(petakanGalat({ message: 'saldo_kurang', details: '30000' }).message).toContain('Rp30.000')
    expect(petakanGalat({ message: 'nasabah_nonaktif' })).toMatchObject({ kode: 'nasabah_nonaktif' })
    expect(petakanGalat({ message: 'nasabah_tidak_ada' })).toMatchObject({ kode: 'nasabah_tidak_ada' })
  })

  it('mengenali kode Postgres untuk rekening ganda, hapus, izin, dan jaringan', () => {
    expect(petakanGalat({ code: '23505' }, { noRekening: 'X-1' })).toMatchObject({ kode: 'no_rekening_duplikat' })
    expect(petakanGalat({ code: '23503' }, { aksi: 'hapus' })).toMatchObject({ kode: 'nasabah_punya_transaksi' })
    expect(petakanGalat({ code: '23503' }, { aksi: 'transaksi' })).toMatchObject({ kode: 'nasabah_tidak_ada' })
    expect(petakanGalat({ code: '42501', message: 'new row violates row-level security policy' })).toMatchObject({ kode: 'tidak_berwenang' })
    expect(petakanGalat({ code: 'PGRST301', message: 'JWT expired' })).toMatchObject({ kode: 'tidak_berwenang' })
    expect(petakanGalat({ message: 'TypeError: Failed to fetch' })).toMatchObject({ kode: 'jaringan' })
  })

  it('galat tak dikenal tidak diubah menjadi pesan yang menyesatkan', () => {
    const e = petakanGalat({ message: 'sesuatu yang aneh' })
    expect(e.message).toBe('sesuatu yang aneh')
    expect('kode' in e).toBe(false)
  })
})

describe('bersihkanCari', () => {
  it('membuang karakter yang bisa merusak filter PostgREST', () => {
    expect(bersihkanCari('bu,di(x)%_*')).toBe('bu di x')
    expect(bersihkanCari('  ani  ')).toBe('ani')
    expect(bersihkanCari(undefined)).toBe('')
  })
})

describe('SupabaseRepo: transaksi', () => {
  it('menerjemahkan penarikan yang ditolak database, lengkap dengan saldo saat ini', async () => {
    const { klien } = buatKlien(() => ({ error: { message: 'saldo_kurang', details: '30000', code: 'P0001' } }))
    await expect(
      repoDari(klien).addTransaksi({ id_nasabah: ID, jenis_transaksi: 'Tarik', nominal: 50000, tanggal: '2026-12-05', petugas: 'x' }),
    ).rejects.toMatchObject({ kode: 'saldo_kurang' })
  })

  it('tidak mengirim id_petugas, dan memetakan baris hasil dengan nominal berupa angka', async () => {
    const { klien, log } = buatKlien(() => ({ data: { ...barisTransaksi(1), nominal: '5000', id_petugas: ID } }))
    const t = await repoDari(klien).addTransaksi({ id_nasabah: ID, jenis_transaksi: 'Setor', nominal: 5000, tanggal: '2026-12-05', petugas: 'x' })
    expect(t.nominal).toBe(5000)
    const kirim = ada(log[0].panggilan, 'insert')?.[1][0] as Record<string, unknown>
    expect('id_petugas' in kirim).toBe(false)
    expect(kirim.jenis_transaksi).toBe('Setor')
  })

  it('validasi lokal tetap berjalan sebelum menghubungi server', async () => {
    const { klien, log } = buatKlien(() => ({ data: barisTransaksi(1) }))
    await expect(
      repoDari(klien).addTransaksi({ id_nasabah: ID, jenis_transaksi: 'Setor', nominal: 0, tanggal: '2026-12-05', petugas: 'x' }),
    ).rejects.toMatchObject({ kode: 'validasi' })
    expect(log).toHaveLength(0)
  })

  it('membaca semua halaman, bukan hanya 1000 baris pertama', async () => {
    const { klien, log } = buatKlien((_tabel, panggilan) => {
      const [dari] = ada(panggilan, 'range')?.[1] as [number, number]
      const jumlah = dari === 0 ? 1000 : 5
      return { data: Array.from({ length: jumlah }, (_, i) => barisTransaksi(dari + i)), count: 1005 }
    })
    const hasil = await repoDari(klien).listTransaksi({})
    expect(hasil).toHaveLength(1005)
    expect(log).toHaveLength(2)
    expect(ada(log[1].panggilan, 'range')?.[1]).toEqual([1000, 1999])
  })

  it('menerapkan filter dan urutan yang stabil', async () => {
    const { klien, log } = buatKlien(() => ({ data: [], count: 0 }))
    await repoDari(klien).listTransaksi({ jenis: 'Tarik', id_nasabah: ID, dari: '2026-11-01', sampai: '2026-11-30' })
    const p = log[0].panggilan
    expect(ada(p, 'eq')?.[1]).toEqual(['jenis_transaksi', 'Tarik'])
    expect(ada(p, 'gte')?.[1]).toEqual(['tanggal', '2026-11-01'])
    expect(ada(p, 'lte')?.[1]).toEqual(['tanggal', '2026-11-30'])
    expect(p.filter(([n]) => n === 'order')).toHaveLength(3)
  })
})

describe('SupabaseRepo: nasabah', () => {
  it('menerjemahkan nomor rekening ganda', async () => {
    const { klien } = buatKlien(() => ({ error: { code: '23505', message: 'duplicate key' } }))
    await expect(repoDari(klien).saveNasabah({ nama_siswa: 'Ani', kelas: '5A', no_rekening: 'X-1' })).rejects.toMatchObject({
      kode: 'no_rekening_duplikat',
    })
  })

  it('tidak mengirim no_rekening bila kosong, supaya dibuat otomatis oleh database', async () => {
    const { klien, log } = buatKlien(() => ({ data: barisNasabah(ID, 'Ani') }))
    await repoDari(klien).saveNasabah({ nama_siswa: 'Ani', kelas: '5A', no_rekening: '' })
    const kirim = ada(log[0].panggilan, 'insert')?.[1][0] as Record<string, unknown>
    expect(kirim.no_rekening).toBeUndefined()
  })

  it('mengubah nasabah yang ada, dan membuat baru bila id belum ada', async () => {
    const { klien, log } = buatKlien((_t, p) => (ada(p, 'update') ? { data: null } : { data: barisNasabah(ID, 'Ani') }))
    const n = await repoDari(klien).saveNasabah({ id: ID, nama_siswa: 'Ani', kelas: '5A' })
    expect(n.id).toBe(ID)
    expect(log).toHaveLength(2)
    expect(ada(log[0].panggilan, 'update')).toBeTruthy()
    expect(ada(log[1].panggilan, 'insert')).toBeTruthy()
  })

  it('hapus: menolak nasabah bertransaksi, dan mengenali penolakan RLS yang diam-diam', async () => {
    const punyaTransaksi = buatKlien(() => ({ error: { code: '23503', message: 'fk' } })).klien
    await expect(repoDari(punyaTransaksi).deleteNasabah(ID)).rejects.toMatchObject({ kode: 'nasabah_punya_transaksi' })

    const ditolakRls = buatKlien(() => ({ data: [] })).klien // nol baris terhapus, tanpa galat
    await expect(repoDari(ditolakRls).deleteNasabah(ID)).rejects.toMatchObject({ kode: 'tidak_berwenang' })

    const berhasil = buatKlien(() => ({ data: [{ id: ID }] })).klien
    await repoDari(berhasil).deleteNasabah(ID)
  })

  it('pencarian memakai kata yang sudah dibersihkan', async () => {
    const { klien, log } = buatKlien(() => ({ data: [], count: 0 }))
    await repoDari(klien).listNasabah('bu,di(')
    expect(ada(log[0].panggilan, 'or')?.[1][0]).toBe('nama_siswa.ilike.*bu di*,no_rekening.ilike.*bu di*,kelas.ilike.*bu di*')
  })
})

describe('SupabaseRepo: tamu', () => {
  it('membaca dari tampilan publik, tanpa kolom internal', async () => {
    const { klien, log } = buatKlien((tabel) =>
      tabel === 'v_nasabah_publik'
        ? { data: [{ id: ID, nama_siswa: 'Ani', kelas: '5A', no_rekening_samar: '••••001', saldo: 5000 }], count: 1 }
        : { data: [{ id: 't1', id_nasabah: ID, nama_siswa: 'Ani', jenis_transaksi: 'Setor', nominal: 5000, tanggal: '2026-12-01', petugas: 'Bu Rina', created_at: waktu }], count: 1 },
    )
    const repo = repoDari(klien, true)
    const [n] = await repo.listNasabah()
    expect(n.no_rekening).toBe('••••001')
    const [t] = await repo.listTransaksi({})
    expect(t.keterangan).toBeNull()
    expect(t.id_petugas).toBeNull()
    expect(log.map((l) => l.tabel)).toEqual(['v_nasabah_publik', 'v_transaksi_publik'])
  })

  it('pencarian tamu tidak menyertakan no. rekening', async () => {
    const { klien, log } = buatKlien(() => ({ data: [], count: 0 }))
    await repoDari(klien, true).listNasabah('ani')
    expect(ada(log[0].panggilan, 'or')?.[1][0]).toBe('nama_siswa.ilike.*ani*,kelas.ilike.*ani*')
  })

  it('ringkasan dibaca dari tampilan ringkasan dan diubah menjadi angka', async () => {
    const { klien } = buatKlien(() => ({ data: { total_setor: '60000', total_tarik: 20000, saldo_mengendap: 40000 } }))
    expect(await repoDari(klien).ringkasan()).toEqual({ setor: 60000, tarik: 20000, saldo: 40000 })
  })

  it('galat jaringan dari mana pun menjadi kode jaringan', async () => {
    const { klien } = buatKlien(() => ({ error: { message: 'TypeError: Failed to fetch' } }))
    await expect(repoDari(klien).ringkasan()).rejects.toMatchObject({ kode: 'jaringan' })
    await expect(repoDari(klien).mutasi(ID)).rejects.toMatchObject({ kode: 'jaringan' })
  })
})
