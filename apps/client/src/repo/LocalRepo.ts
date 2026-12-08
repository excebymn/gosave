import {
  GoSaveError,
  buatId,
  buatNoRekening,
  hitungRingkasan,
  hitungSaldo,
  nasabahInputSchema,
  parseOrThrow,
  transaksiInputSchema,
  validasiPenarikan,
  type FilterTransaksi,
  type Nasabah,
  type NasabahInput,
  type Ringkasan,
  type Transaksi,
  type TransaksiInput,
} from '@gosave/shared'
import { db as dbBawaan, type GoSaveDb } from '../db'
import type { BankRepo } from './BankRepo'
import type { Pencatat } from './LocalFitur'

const sekarang = () => new Date().toISOString()

/** Terbaru di atas: tanggal turun, lalu waktu dicatat turun. */
const terbaruDulu = (a: Transaksi, b: Transaksi) =>
  b.tanggal.localeCompare(a.tanggal) || b.created_at.localeCompare(a.created_at)

/** Urutan kronologis untuk mutasi rekening. */
const terlamaDulu = (a: Transaksi, b: Transaksi) =>
  a.tanggal.localeCompare(b.tanggal) || a.created_at.localeCompare(b.created_at)

export class LocalRepo implements BankRepo {
  /** `catat` (opsional) mengisi log aktivitas. Dipanggil SETELAH transaksi Dexie selesai, karena tabel log tidak ikut dalam lingkupnya. */
  constructor(
    private readonly db: GoSaveDb = dbBawaan,
    private readonly catat?: Pencatat,
  ) {}

  async listNasabah(q?: string): Promise<Nasabah[]> {
    const semua = await this.db.nasabah.toArray()
    const kata = q?.trim().toLowerCase()
    const hasil = kata
      ? semua.filter((n) =>
          [n.nama_siswa, n.no_rekening, n.kelas].some((v) => v.toLowerCase().includes(kata)),
        )
      : semua
    return hasil.sort((a, b) => a.nama_siswa.localeCompare(b.nama_siswa, 'id'))
  }

  async saveNasabah(input: NasabahInput): Promise<Nasabah> {
    const data = parseOrThrow(nasabahInputSchema, input)

    const { hasil, baru: dibuat, statusBerubah } = await this.db.transaction('rw', this.db.nasabah, async () => {
      const semua = await this.db.nasabah.toArray()
      const lama = data.id ? semua.find((n) => n.id === data.id) : undefined
      const noRekening =
        data.no_rekening ?? lama?.no_rekening ?? buatNoRekening(semua.map((n) => n.no_rekening))

      if (semua.some((n) => n.no_rekening === noRekening && n.id !== lama?.id)) {
        throw new GoSaveError('no_rekening_duplikat', `No. rekening ${noRekening} sudah dipakai.`)
      }

      const waktu = sekarang()
      if (lama) {
        const diubah: Nasabah = {
          ...lama,
          no_rekening: noRekening,
          nama_siswa: data.nama_siswa,
          kelas: data.kelas,
          status: data.status ?? lama.status,
          updated_at: waktu,
        }
        await this.db.nasabah.put(diubah)
        return { hasil: diubah, baru: false, statusBerubah: lama.status !== diubah.status }
      }

      const baru: Nasabah = {
        id: data.id ?? buatId(),
        no_rekening: noRekening,
        nama_siswa: data.nama_siswa,
        kelas: data.kelas,
        status: data.status ?? 'aktif',
        created_at: waktu,
        updated_at: waktu,
      }
      await this.db.nasabah.add(baru)
      return { hasil: baru, baru: true, statusBerubah: false }
    })
    const aksi = dibuat ? 'tambah' : statusBerubah ? (hasil.status === 'aktif' ? 'aktifkan' : 'nonaktifkan') : 'ubah'
    await this.catat?.(aksi, 'nasabah', `${hasil.nama_siswa} (${hasil.kelas})`)
    return hasil
  }

  async deleteNasabah(id: string): Promise<void> {
    const lama = await this.db.nasabah.get(id)
    await this.db.transaction('rw', this.db.nasabah, this.db.transaksi_tabungan, async () => {
      const jumlah = await this.db.transaksi_tabungan.where('id_nasabah').equals(id).count()
      if (jumlah > 0) {
        throw new GoSaveError(
          'nasabah_punya_transaksi',
          'Nasabah ini sudah punya transaksi, jadi tidak bisa dihapus. Nonaktifkan saja.',
        )
      }
      await this.db.nasabah.delete(id)
    })
    if (lama) await this.catat?.('hapus', 'nasabah', `${lama.nama_siswa} (${lama.kelas})`)
  }

  async listTransaksi(filter: FilterTransaksi): Promise<Transaksi[]> {
    const semua = await this.db.transaksi_tabungan.toArray()
    return semua
      .filter((t) => !filter.jenis || t.jenis_transaksi === filter.jenis)
      .filter((t) => !filter.id_nasabah || t.id_nasabah === filter.id_nasabah)
      .filter((t) => !filter.dari || t.tanggal >= filter.dari)
      .filter((t) => !filter.sampai || t.tanggal <= filter.sampai)
      .sort(terbaruDulu)
  }

  async addTransaksi(input: TransaksiInput): Promise<Transaksi> {
    const data = parseOrThrow(transaksiInputSchema, input)

    const { baru, nama } = await this.db.transaction('rw', this.db.nasabah, this.db.transaksi_tabungan, async () => {
      const nasabah = await this.db.nasabah.get(data.id_nasabah)
      if (!nasabah) throw new GoSaveError('nasabah_tidak_ada', 'Nasabah tidak ditemukan.')
      if (nasabah.status !== 'aktif') {
        throw new GoSaveError('nasabah_nonaktif', 'Nasabah ini nonaktif, jadi belum bisa bertransaksi.')
      }

      if (data.jenis_transaksi === 'Tarik') {
        const riwayat = await this.db.transaksi_tabungan.where('id_nasabah').equals(data.id_nasabah).toArray()
        const cek = validasiPenarikan(hitungSaldo(riwayat), data.nominal)
        if (!cek.ok) throw new GoSaveError('saldo_kurang', cek.pesan)
      }

      const baru: Transaksi = {
        id: buatId(),
        id_nasabah: data.id_nasabah,
        jenis_transaksi: data.jenis_transaksi,
        nominal: data.nominal,
        tanggal: data.tanggal,
        petugas: data.petugas,
        id_petugas: data.id_petugas ?? null,
        keterangan: data.keterangan ?? null,
        created_at: sekarang(),
      }
      await this.db.transaksi_tabungan.add(baru)
      return { baru, nama: nasabah.nama_siswa }
    })
    await this.catat?.(baru.jenis_transaksi.toLowerCase(), 'transaksi', `Rp${baru.nominal} - ${nama}`)
    return baru
  }

  async mutasi(idNasabah: string): Promise<Transaksi[]> {
    const riwayat = await this.db.transaksi_tabungan.where('id_nasabah').equals(idNasabah).toArray()
    return riwayat.sort(terlamaDulu)
  }

  async ringkasan(): Promise<Ringkasan> {
    return hitungRingkasan(await this.db.transaksi_tabungan.toArray())
  }
}
