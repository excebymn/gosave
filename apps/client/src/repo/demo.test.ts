import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { hitungRingkasan, saldoPerNasabah } from '@gosave/shared'
import { GoSaveDb } from '../db'
import { LocalRepo } from './LocalRepo'
import { buatCadangan, hitungData, isiDataContoh, pulihkanCadangan, resetDemo } from './demo'

let db: GoSaveDb

beforeEach(() => {
  db = new GoSaveDb(`uji_demo_${Math.random().toString(36).slice(2)}`)
})

afterEach(async () => {
  await db.delete()
})

describe('data demo', () => {
  it('mengisi data contoh yang utuh: saldo tidak negatif, ada yang nonaktif dan ada yang tanpa transaksi', async () => {
    const jumlah = await isiDataContoh(db, new Date(2026, 11, 5))
    expect(jumlah.nasabah).toBe(8)
    expect(jumlah.transaksi).toBeGreaterThan(30)

    const repo = new LocalRepo(db)
    const nasabah = await repo.listNasabah()
    const transaksi = await repo.listTransaksi({})
    expect(transaksi).toHaveLength(jumlah.transaksi)
    expect(Object.values(saldoPerNasabah(transaksi)).every((s) => s >= 0)).toBe(true)
    expect(nasabah.filter((n) => n.status === 'nonaktif')).toHaveLength(1)
    expect(nasabah.filter((n) => !transaksi.some((t) => t.id_nasabah === n.id))).toHaveLength(1)
    expect(transaksi.every((t) => t.tanggal <= '2026-12-05')).toBe(true)
  })

  it('data contoh selalu sama untuk tanggal yang sama', async () => {
    await isiDataContoh(db, new Date(2026, 11, 5))
    const a = hitungRingkasan(await new LocalRepo(db).listTransaksi({}))
    await resetDemo(db)
    await isiDataContoh(db, new Date(2026, 11, 5))
    const b = hitungRingkasan(await new LocalRepo(db).listTransaksi({}))
    expect(b).toEqual(a)
  })

  it('menolak mengisi data contoh bila data sudah ada', async () => {
    await new LocalRepo(db).saveNasabah({ nama_siswa: 'Ani', kelas: '5A' })
    await expect(isiDataContoh(db)).rejects.toMatchObject({ kode: 'validasi' })
  })

  it('reset mengosongkan semuanya', async () => {
    await isiDataContoh(db)
    await resetDemo(db)
    expect(await hitungData(db)).toEqual({ nasabah: 0, transaksi: 0 })
  })

  it('ekspor, reset, lalu impor mengembalikan data yang sama persis', async () => {
    await isiDataContoh(db, new Date(2026, 11, 5))
    const asal = await buatCadangan(db)
    await resetDemo(db)
    const jumlah = await pulihkanCadangan(JSON.stringify(asal), db)
    expect(jumlah).toEqual({ nasabah: asal.nasabah.length, transaksi: asal.transaksi_tabungan.length })

    const kembali = await buatCadangan(db)
    const urut = <T extends { id: string }>(x: T[]) => [...x].sort((p, q) => p.id.localeCompare(q.id))
    expect(urut(kembali.nasabah)).toEqual(urut(asal.nasabah))
    expect(urut(kembali.transaksi_tabungan)).toEqual(urut(asal.transaksi_tabungan))
  })

  it('impor yang rusak ditolak dan data lama tetap utuh', async () => {
    await isiDataContoh(db)
    const sebelum = await hitungData(db)
    await expect(pulihkanCadangan('{"aplikasi":"Lain"}', db)).rejects.toMatchObject({ kode: 'validasi' })
    expect(await hitungData(db)).toEqual(sebelum)
  })
})
