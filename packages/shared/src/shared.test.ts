import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  GoSaveError,
  buatId,
  buatNoRekening,
  can,
  colors,
  hitungRingkasan,
  hitungSaldo,
  nasabahInputSchema,
  parseOrThrow,
  pesanGalat,
  saldoPerNasabah,
  samarkanRekening,
  transaksiInputSchema,
  validasiPenarikan,
  type Peran,
} from './index'

const t = (id_nasabah: string, jenis_transaksi: 'Setor' | 'Tarik', nominal: number) => ({
  id_nasabah,
  jenis_transaksi,
  nominal,
})

describe('hitung saldo dan ringkasan', () => {
  const data = [t('a', 'Setor', 50000), t('a', 'Tarik', 20000), t('b', 'Setor', 10000)]

  it('menghitung total setor, total tarik, dan saldo mengendap', () => {
    expect(hitungRingkasan(data)).toEqual({ setor: 60000, tarik: 20000, saldo: 40000 })
  })

  it('menghitung saldo per nasabah', () => {
    expect(hitungSaldo(data, 'a')).toBe(30000)
    expect(hitungSaldo(data, 'b')).toBe(10000)
    expect(hitungSaldo(data)).toBe(40000)
  })

  it('daftar kosong menghasilkan nol', () => {
    expect(hitungRingkasan([])).toEqual({ setor: 0, tarik: 0, saldo: 0 })
  })

  it('menghitung saldo semua nasabah sekaligus', () => {
    expect(saldoPerNasabah(data)).toEqual({ a: 30000, b: 10000 })
  })
})

describe('pesanGalat', () => {
  it('memakai pesan GoSaveError apa adanya', () => {
    expect(pesanGalat(new GoSaveError('validasi', 'Nama siswa wajib diisi.'))).toBe('Nama siswa wajib diisi.')
  })

  it('mengganti galat tak dikenal dengan pesan umum', () => {
    const asli = console.error
    console.error = () => {}
    try {
      expect(pesanGalat(new Error('rahasia teknis'))).toBe('Terjadi masalah. Coba lagi.')
    } finally {
      console.error = asli
    }
  })
})

describe('validasi penarikan', () => {
  it('menolak nominal yang melebihi saldo dan menyebut saldo saat ini', () => {
    const hasil = validasiPenarikan(5000, 7000)
    expect(hasil.ok).toBe(false)
    if (!hasil.ok) expect(hasil.pesan).toContain('Rp5.000')
  })

  it('menerima penarikan sebesar saldo', () => {
    expect(validasiPenarikan(5000, 5000).ok).toBe(true)
  })
})

describe('nomor rekening', () => {
  it('dimulai dari REK-0001', () => {
    expect(buatNoRekening([])).toBe('REK-0001')
  })

  it('melanjutkan nomor tertinggi dan mengabaikan yang diubah manual', () => {
    expect(buatNoRekening(['REK-0001', 'REK-0009', 'ABC-123'])).toBe('REK-0010')
  })

  it('menyamarkan semua kecuali tiga digit terakhir', () => {
    expect(samarkanRekening('REK-0001')).toBe('••••001')
  })
})

describe('buatId', () => {
  it('menghasilkan UUID v4 yang berbeda setiap kali', () => {
    const a = buatId()
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    expect(buatId()).not.toBe(a)
  })
})

describe('hak akses can(peran, aksi)', () => {
  it('tamu hanya melihat', () => {
    expect(can('tamu', 'nasabah.lihat')).toBe(true)
    expect(can('tamu', 'rekening.lihat_penuh')).toBe(false)
    expect(can('tamu', 'transaksi.input')).toBe(false)
  })

  it('petugas boleh tambah, ubah, dan input transaksi, tetapi tidak hapus', () => {
    expect(can('petugas', 'nasabah.tambah')).toBe(true)
    expect(can('petugas', 'nasabah.ubah')).toBe(true)
    expect(can('petugas', 'transaksi.input')).toBe(true)
    expect(can('petugas', 'rekening.lihat_penuh')).toBe(true)
    expect(can('petugas', 'nasabah.hapus')).toBe(false)
    expect(can('petugas', 'pengguna.kelola')).toBe(false)
  })

  it('admin boleh semuanya', () => {
    const aksi = ['nasabah.hapus', 'pengguna.kelola', 'transaksi_ditolak.tinjau', 'transaksi.input'] as const
    for (const a of aksi) expect(can('admin', a)).toBe(true)
  })

  it('peran tak dikenal ditolak', () => {
    expect(can('hantu' as Peran, 'nasabah.lihat')).toBe(false)
  })
})

describe('skema validasi', () => {
  const id = '3f1d6a52-7f0b-4c52-9d0e-0a1b2c3d4e5f'
  const dasar = { id_nasabah: id, jenis_transaksi: 'Setor', nominal: 1000, tanggal: '2026-12-05', petugas: 'Bu Rina' }

  it('menerima transaksi yang benar', () => {
    expect(parseOrThrow(transaksiInputSchema, dasar).nominal).toBe(1000)
  })

  it('menolak nominal nol, negatif, dan pecahan', () => {
    for (const nominal of [0, -5, 10.5]) {
      expect(() => parseOrThrow(transaksiInputSchema, { ...dasar, nominal })).toThrow(GoSaveError)
    }
  })

  it('menolak tanggal yang tidak ada di kalender', () => {
    expect(() => parseOrThrow(transaksiInputSchema, { ...dasar, tanggal: '2026-02-30' })).toThrow(GoSaveError)
  })

  it('nasabah: nama dirapikan dan no. rekening kosong menjadi tidak diisi', () => {
    const hasil = parseOrThrow(nasabahInputSchema, { nama_siswa: '  Budi ', kelas: '5A', no_rekening: '' })
    expect(hasil.nama_siswa).toBe('Budi')
    expect(hasil.no_rekening).toBeUndefined()
  })

  it('nasabah: nama dan kelas wajib diisi', () => {
    expect(() => parseOrThrow(nasabahInputSchema, { nama_siswa: ' ', kelas: '5A' })).toThrow(GoSaveError)
    expect(() => parseOrThrow(nasabahInputSchema, { nama_siswa: 'Budi', kelas: '' })).toThrow(GoSaveError)
  })
})

describe('theme.css sinkron dengan brand.colors', () => {
  const css = readFileSync(new URL('./theme.css', import.meta.url), 'utf8')
  const nilai = (nama: string) => new RegExp(`--color-${nama}:\\s*(#[0-9A-Fa-f]{6})`).exec(css)?.[1]?.toUpperCase()

  it('setiap warna di brand.ts ada di theme.css dengan nilai yang sama', () => {
    for (const [nama, v] of Object.entries(colors)) {
      if (typeof v === 'string') {
        expect(nilai(nama), nama).toBe(v.toUpperCase())
      } else {
        for (const [skala, hex] of Object.entries(v)) {
          expect(nilai(`${nama}-${skala}`), `${nama}-${skala}`).toBe(hex.toUpperCase())
        }
      }
    }
  })
})
