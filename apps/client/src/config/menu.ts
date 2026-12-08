import type { Peran } from '@gosave/shared'
import type { NamaIkon } from './ikon'

export interface ItemMenu {
  /** Nama rute di router.ts */
  nama: string
  label: string
  ikon: NamaIkon
}

// Satu-satunya tempat menu tiap peran didefinisikan. Menambah halaman baru (misalnya Kelas atau Pengumuman
// di tampilan Admin) cukup menambah rute dan satu baris di sini.
const DASAR: ItemMenu[] = [
  { nama: 'dashboard', label: 'Beranda', ikon: 'beranda' },
  { nama: 'nasabah', label: 'Nasabah', ikon: 'nasabah' },
  { nama: 'transaksi', label: 'Transaksi', ikon: 'transaksi' },
  { nama: 'pengaturan', label: 'Pengaturan', ikon: 'pengaturan' },
]

export const MENU: Record<Peran, ItemMenu[]> = {
  tamu: DASAR.map((m) => (m.nama === 'transaksi' ? { ...m, label: 'Riwayat' } : m)),
  petugas: DASAR,
  admin: [
    { nama: 'dashboard', label: 'Dashboard', ikon: 'beranda' },
    { nama: 'nasabah', label: 'Nasabah', ikon: 'nasabah' },
    { nama: 'transaksi', label: 'Transaksi', ikon: 'transaksi' },
    { nama: 'kelas', label: 'Kelas', ikon: 'kelas' },
    { nama: 'target', label: 'Target', ikon: 'bendera' },
    { nama: 'pengumuman', label: 'Pengumuman', ikon: 'lonceng' },
    { nama: 'log', label: 'Log dan ekspor', ikon: 'daftar' },
    { nama: 'pengaturan', label: 'Pengaturan', ikon: 'pengaturan' },
  ],
}

/** Halaman anak (misalnya /nasabah/:id) tetap menyalakan menu induknya. */
export function menuAktif(pathSaatIni: string, pathMenu: string): boolean {
  return pathSaatIni === pathMenu || pathSaatIni.startsWith(pathMenu + '/')
}
