// Jalur SVG untuk <Ikon>. Kanvas 24 x 24, digambar dengan garis (bukan isian).
// Satu ikon boleh punya beberapa jalur.
export const IKON = {
  beranda: ['M3 11l9-8 9 8', 'M5 10v10h14V10', 'M10 20v-6h4v6'],
  nasabah: [
    'M16 20v-1a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v1',
    'M10 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
    'M20 20v-1a4 4 0 0 0-3-3.9',
    'M16 4.1a3.5 3.5 0 0 1 0 6.8',
  ],
  transaksi: ['M7 7h13', 'M16 3l4 4-4 4', 'M17 17H4', 'M8 13l-4 4 4 4'],
  pengaturan: [
    'M4 6h8',
    'M16 6h4',
    'M12 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
    'M4 12h3',
    'M11 12h9',
    'M7 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
    'M4 18h10',
    'M18 18h2',
    'M14 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  ],
  keluar: ['M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4', 'M16 17l5-5-5-5', 'M21 12H9'],
  tambah: ['M12 5v14', 'M5 12h14'],
  cari: ['M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', 'M21 21l-4.3-4.3'],
  tutup: ['M6 6l12 12', 'M18 6L6 18'],
  menu: ['M4 6h16', 'M4 12h16', 'M4 18h16'],
  kembali: ['M15 18l-6-6 6-6'],
  panahAtas: ['M12 19V5', 'M5 12l7-7 7 7'],
  panahBawah: ['M12 5v14', 'M19 12l-7 7-7-7'],
  koin: [
    'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
    'M12 7v10',
    'M9.5 9.5C9.5 8.5 10.6 8 12 8s2.5.6 2.5 1.6S13.4 11 12 11.3s-2.5 1-2.5 2.1S10.6 15 12 15s2.5-.6 2.5-1.5',
  ],
  bintang: ['M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z'],
  lonceng: ['M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z', 'M10 20a2 2 0 0 0 4 0'],
  daftar: ['M8 6h13', 'M8 12h13', 'M8 18h13', 'M3 6h.01', 'M3 12h.01', 'M3 18h.01'],
  bendera: ['M5 21V4', 'M5 4h11l-2 4 2 4H5'],
  kelas: ['M4 4h7v7H4z', 'M13 4h7v7h-7z', 'M4 13h7v7H4z', 'M13 13h7v7h-7z'],
  grafik: ['M4 20V10', 'M10 20V4', 'M16 20v-7', 'M22 20H2'],
  centang: ['M5 12l5 5L20 7'],
  unduh: ['M12 4v11', 'M7 10l5 5 5-5', 'M5 20h14'],
} as const satisfies Record<string, readonly string[]>

export type NamaIkon = keyof typeof IKON
