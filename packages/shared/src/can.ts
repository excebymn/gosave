import type { Peran } from './types'

export type Aksi =
  | 'nasabah.lihat'
  | 'rekening.lihat_penuh'
  | 'nasabah.tambah'
  | 'nasabah.ubah'
  | 'nasabah.hapus'
  | 'transaksi.lihat'
  | 'transaksi.input'
  | 'pengguna.kelola'
  | 'transaksi_ditolak.tinjau'
  | 'demo.kelola' // isi contoh, reset, impor, dan ekspor data demo
  | 'pengumuman.kelola'
  | 'target.kelola'
  | 'log.lihat'
  | 'data.ekspor' // unduh CSV nasabah, transaksi, log

const TAMU: Aksi[] = ['nasabah.lihat', 'transaksi.lihat']
const PETUGAS: Aksi[] = [
  ...TAMU,
  'rekening.lihat_penuh',
  'nasabah.tambah',
  'nasabah.ubah',
  'transaksi.input',
]
const ADMIN: Aksi[] = [
  ...PETUGAS,
  'nasabah.hapus',
  'pengguna.kelola',
  'transaksi_ditolak.tinjau',
  'demo.kelola',
  'pengumuman.kelola',
  'target.kelola',
  'log.lihat',
  'data.ekspor',
]

const IZIN: Record<Peran, ReadonlySet<Aksi>> = {
  tamu: new Set(TAMU),
  petugas: new Set(PETUGAS),
  admin: new Set(ADMIN),
}

/**
 * Hak akses sesuai tabel di rencana. Dipakai di Mode Demo.
 * Di Mode Online, penjaganya tetap RLS di database, bukan fungsi ini.
 */
export function can(peran: Peran, aksi: Aksi): boolean {
  return IZIN[peran]?.has(aksi) ?? false // peran tak dikenal: tolak
}
