import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { GoSaveDb } from '../db'
import { buatPencatat, LocalFitur } from './LocalFitur'
import { LocalRepo } from './LocalRepo'
import { isiDataContoh, resetDemo } from './demo'

let db: GoSaveDb
let fitur: LocalFitur
let repo: LocalRepo

beforeEach(() => {
  db = new GoSaveDb(`uji_fitur_${Math.random().toString(36).slice(2)}`)
  fitur = new LocalFitur(db, () => 'Admin (demo)')
  repo = new LocalRepo(db, buatPencatat(db, () => 'Admin (demo)'))
})

afterEach(async () => {
  await db.delete()
})

describe('LocalFitur: pengumuman', () => {
  it('hanya yang aktif dan belum lewat tanggalnya yang tayang', async () => {
    await fitur.simpanPengumuman({ judul: 'Aktif', isi: 'a' })
    await fitur.simpanPengumuman({ judul: 'Lewat', isi: 'b', tampil_sampai: '2026-12-01' })
    await fitur.simpanPengumuman({ judul: 'Mati', isi: 'c', aktif: false })
    const tayang = await fitur.pengumumanTayang('2026-12-07')
    expect(tayang.map((p) => p.judul)).toEqual(['Aktif'])
    expect(await fitur.semuaPengumuman()).toHaveLength(3)
  })

  it('mengubah tidak menggandakan, dan menolak judul kosong', async () => {
    const p = await fitur.simpanPengumuman({ judul: 'Awal', isi: 'x' })
    await fitur.simpanPengumuman({ id: p.id, judul: 'Baru', isi: 'x', aktif: false })
    const semua = await fitur.semuaPengumuman()
    expect(semua).toHaveLength(1)
    expect(semua[0]).toMatchObject({ judul: 'Baru', aktif: false })
    await expect(fitur.simpanPengumuman({ judul: ' ', isi: 'x' })).rejects.toMatchObject({ kode: 'validasi' })
  })
})

describe('LocalFitur: target', () => {
  it('target sekolah hanya satu, tetapi boleh diubah', async () => {
    const t = await fitur.simpanTarget({ nama: 'Study tour', nominal: 1000 })
    await expect(fitur.simpanTarget({ nama: 'Kedua', nominal: 5 })).rejects.toMatchObject({ kode: 'validasi' })
    await fitur.simpanTarget({ id: t.id, nama: 'Study tour', nominal: 2000 })
    expect((await fitur.targetSekolah())?.nominal).toBe(2000)
  })

  it('target pribadi butuh nasabah yang ada', async () => {
    await expect(fitur.simpanTarget({ id_nasabah: '3f1d6a52-7f0b-4c52-9d0e-0a1b2c3d4e5f', nama: 'X', nominal: 10 })).rejects.toMatchObject({ kode: 'nasabah_tidak_ada' })
    const n = await repo.saveNasabah({ nama_siswa: 'Ani', kelas: '5A' })
    await fitur.simpanTarget({ id_nasabah: n.id, nama: 'Sepeda', nominal: 10 })
    expect(await fitur.targetSekolah()).toBeNull()
    expect(await fitur.semuaTarget()).toHaveLength(1)
  })
})

describe('log aktivitas (Mode Demo)', () => {
  it('mencatat nasabah, transaksi, pengumuman, dan target atas nama pengguna, terbaru dulu', async () => {
    const n = await repo.saveNasabah({ nama_siswa: 'Ani', kelas: '5A' })
    await repo.addTransaksi({ id_nasabah: n.id, jenis_transaksi: 'Setor', nominal: 5000, tanggal: '2026-12-07', petugas: 'Bu Rina' })
    await repo.saveNasabah({ id: n.id, nama_siswa: 'Ani', kelas: '5A', status: 'nonaktif' })
    await fitur.simpanPengumuman({ judul: 'Info', isi: 'x' })
    const log = await fitur.daftarLog()
    expect(log.map((l) => `${l.aksi} ${l.objek}`)).toEqual(['tambah pengumuman', 'nonaktifkan nasabah', 'setor transaksi', 'tambah nasabah'])
    expect(log.every((l) => l.nama_pengguna === 'Admin (demo)')).toBe(true)
    expect(log[2]!.rincian).toBe('Rp5000 - Ani')
  })

  it('transaksi yang ditolak tidak masuk log', async () => {
    const n = await repo.saveNasabah({ nama_siswa: 'Ani', kelas: '5A' })
    await expect(repo.addTransaksi({ id_nasabah: n.id, jenis_transaksi: 'Tarik', nominal: 1, tanggal: '2026-12-07', petugas: 'x' })).rejects.toMatchObject({ kode: 'saldo_kurang' })
    expect((await fitur.daftarLog()).map((l) => l.objek)).toEqual(['nasabah'])
  })

  it('data contoh mengisi target dan pengumuman tanpa memenuhi log; reset mengosongkan semuanya', async () => {
    await isiDataContoh(db, new Date(2026, 11, 5))
    expect(await fitur.targetSekolah()).not.toBeNull()
    expect((await fitur.pengumumanTayang('2026-12-05')).length).toBeGreaterThan(0)
    expect(await fitur.daftarLog()).toHaveLength(0)
    await resetDemo(db)
    expect(await fitur.semuaPengumuman()).toHaveLength(0)
    expect(await fitur.semuaTarget()).toHaveLength(0)
  })
})
