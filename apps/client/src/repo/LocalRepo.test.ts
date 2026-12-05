import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { GoSaveDb } from '../db'
import { LocalRepo } from './LocalRepo'

let db: GoSaveDb
let repo: LocalRepo

beforeEach(() => {
  db = new GoSaveDb(`uji_${Math.random().toString(36).slice(2)}`)
  repo = new LocalRepo(db)
})

afterEach(async () => {
  await db.delete()
})

const tx = (id_nasabah: string, jenis_transaksi: 'Setor' | 'Tarik', nominal: number, tanggal = '2026-12-01') => ({
  id_nasabah,
  jenis_transaksi,
  nominal,
  tanggal,
  petugas: 'Bu Rina',
})

describe('LocalRepo: nasabah', () => {
  it('membuat nomor rekening otomatis berurutan', async () => {
    const a = await repo.saveNasabah({ nama_siswa: 'Ani', kelas: '5A' })
    const b = await repo.saveNasabah({ nama_siswa: 'Budi', kelas: '5B' })
    expect(a.no_rekening).toBe('REK-0001')
    expect(b.no_rekening).toBe('REK-0002')
    expect(a.status).toBe('aktif')
  })

  it('menolak nomor rekening ganda', async () => {
    await repo.saveNasabah({ nama_siswa: 'Ani', kelas: '5A', no_rekening: 'X-1' })
    await expect(repo.saveNasabah({ nama_siswa: 'Budi', kelas: '5B', no_rekening: 'X-1' })).rejects.toMatchObject({
      kode: 'no_rekening_duplikat',
    })
  })

  it('mengubah nasabah tanpa mengganti nomor rekeningnya', async () => {
    const a = await repo.saveNasabah({ nama_siswa: 'Ani', kelas: '5A' })
    const diubah = await repo.saveNasabah({ id: a.id, nama_siswa: 'Ani Lestari', kelas: '6A' })
    expect(diubah.no_rekening).toBe(a.no_rekening)
    expect(diubah.nama_siswa).toBe('Ani Lestari')
    expect(await repo.listNasabah()).toHaveLength(1)
  })

  it('mencari berdasarkan nama, rekening, atau kelas', async () => {
    await repo.saveNasabah({ nama_siswa: 'Ani', kelas: '5A' })
    await repo.saveNasabah({ nama_siswa: 'Budi', kelas: '6B' })
    expect(await repo.listNasabah('bud')).toHaveLength(1)
    expect(await repo.listNasabah('6b')).toHaveLength(1)
    expect(await repo.listNasabah('rek-000')).toHaveLength(2)
  })

  it('tidak menghapus nasabah yang sudah punya transaksi', async () => {
    const a = await repo.saveNasabah({ nama_siswa: 'Ani', kelas: '5A' })
    const b = await repo.saveNasabah({ nama_siswa: 'Budi', kelas: '5B' })
    await repo.addTransaksi(tx(a.id, 'Setor', 1000))
    await expect(repo.deleteNasabah(a.id)).rejects.toMatchObject({ kode: 'nasabah_punya_transaksi' })
    await repo.deleteNasabah(b.id)
    expect(await repo.listNasabah()).toHaveLength(1)
  })
})

describe('LocalRepo: transaksi', () => {
  it('menghitung ringkasan dari setoran dan penarikan', async () => {
    const a = await repo.saveNasabah({ nama_siswa: 'Ani', kelas: '5A' })
    await repo.addTransaksi(tx(a.id, 'Setor', 50000))
    await repo.addTransaksi(tx(a.id, 'Tarik', 20000))
    expect(await repo.ringkasan()).toEqual({ setor: 50000, tarik: 20000, saldo: 30000 })
  })

  it('menolak penarikan melebihi saldo dan tidak mencatat apa-apa', async () => {
    const a = await repo.saveNasabah({ nama_siswa: 'Ani', kelas: '5A' })
    await repo.addTransaksi(tx(a.id, 'Setor', 5000))
    await expect(repo.addTransaksi(tx(a.id, 'Tarik', 7000))).rejects.toMatchObject({ kode: 'saldo_kurang' })
    expect(await repo.mutasi(a.id)).toHaveLength(1)
  })

  it('menolak nominal tidak valid dan nasabah nonaktif atau tidak ada', async () => {
    const a = await repo.saveNasabah({ nama_siswa: 'Ani', kelas: '5A' })
    await expect(repo.addTransaksi(tx(a.id, 'Setor', 0))).rejects.toMatchObject({ kode: 'validasi' })
    await expect(
      repo.addTransaksi(tx('3f1d6a52-7f0b-4c52-9d0e-0a1b2c3d4e5f', 'Setor', 1000)),
    ).rejects.toMatchObject({ kode: 'nasabah_tidak_ada' })
    await repo.saveNasabah({ id: a.id, nama_siswa: 'Ani', kelas: '5A', status: 'nonaktif' })
    await expect(repo.addTransaksi(tx(a.id, 'Setor', 1000))).rejects.toMatchObject({ kode: 'nasabah_nonaktif' })
  })

  it('menyaring berdasarkan jenis dan rentang tanggal, terbaru di atas', async () => {
    const a = await repo.saveNasabah({ nama_siswa: 'Ani', kelas: '5A' })
    await repo.addTransaksi(tx(a.id, 'Setor', 1000, '2026-11-01'))
    await repo.addTransaksi(tx(a.id, 'Setor', 2000, '2026-12-01'))
    await repo.addTransaksi(tx(a.id, 'Tarik', 500, '2026-12-02'))
    const semua = await repo.listTransaksi({})
    expect(semua.map((t) => t.tanggal)).toEqual(['2026-12-02', '2026-12-01', '2026-11-01'])
    expect(await repo.listTransaksi({ jenis: 'Setor' })).toHaveLength(2)
    expect(await repo.listTransaksi({ dari: '2026-12-01' })).toHaveLength(2)
    expect(await repo.listTransaksi({ dari: '2026-11-15', sampai: '2026-12-01' })).toHaveLength(1)
  })

  it('mutasi berurutan dari yang terlama', async () => {
    const a = await repo.saveNasabah({ nama_siswa: 'Ani', kelas: '5A' })
    await repo.addTransaksi(tx(a.id, 'Setor', 2000, '2026-12-01'))
    await repo.addTransaksi(tx(a.id, 'Setor', 1000, '2026-11-01'))
    expect((await repo.mutasi(a.id)).map((t) => t.tanggal)).toEqual(['2026-11-01', '2026-12-01'])
  })
})
