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
  admin: DASAR.map((m) => (m.nama === 'dashboard' ? { ...m, label: 'Dashboard' } : m)),
}

/** Halaman anak (misalnya /nasabah/:id) tetap menyalakan menu induknya. */
export function menuAktif(pathSaatIni: string, pathMenu: string): boolean {
  return pathSaatIni === pathMenu || pathSaatIni.startsWith(pathMenu + '/')
}
