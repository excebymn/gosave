import Dexie, { type Table } from 'dexie'
import { brand, type Nasabah, type Transaksi } from '@gosave/shared'

/**
 * Database lokal untuk Mode Demo. Nama tabel dan kolom sama dengan skema SQL,
 * jadi bentuk data di perangkat dan di Supabase identik.
 */
export class GoSaveDb extends Dexie {
  declare nasabah: Table<Nasabah, string>
  declare transaksi_tabungan: Table<Transaksi, string>

  constructor(nama: string = brand.localDbName) {
    super(nama)
    this.version(1).stores({
      nasabah: 'id, &no_rekening, nama_siswa, kelas, status',
      transaksi_tabungan: 'id, id_nasabah, jenis_transaksi, tanggal',
    })
  }
}

export const db = new GoSaveDb()
