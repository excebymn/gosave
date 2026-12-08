import Dexie, { type Table } from 'dexie'
import { brand, type LogAktivitas, type Nasabah, type Pengumuman, type TargetTabungan, type Transaksi } from '@gosave/shared'

/**
 * Database lokal untuk Mode Demo. Nama tabel dan kolom sama dengan skema SQL,
 * jadi bentuk data di perangkat dan di Supabase identik.
 */
export class GoSaveDb extends Dexie {
  declare nasabah: Table<Nasabah, string>
  declare transaksi_tabungan: Table<Transaksi, string>
  declare pengumuman: Table<Pengumuman, string>
  declare target_tabungan: Table<TargetTabungan, string>
  declare log_aktivitas: Table<LogAktivitas, string>

  constructor(nama: string = brand.localDbName) {
    super(nama)
    this.version(1).stores({
      nasabah: 'id, &no_rekening, nama_siswa, kelas, status',
      transaksi_tabungan: 'id, id_nasabah, jenis_transaksi, tanggal',
    })
    // Versi 2 (Tahap 4): hanya menambah tabel. Data lama tetap utuh.
    this.version(2).stores({
      pengumuman: 'id, aktif',
      target_tabungan: 'id, id_nasabah',
      log_aktivitas: 'id, waktu',
    })
  }
}

export const db = new GoSaveDb()
