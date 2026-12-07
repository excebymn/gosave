// packages/shared/src/brand.ts
// Identitas GoSave: nama, palet, dan teks antarmuka.
// Token Tailwind ada di theme.css; kesamaannya dengan `colors` di bawah dijaga oleh tes.
import { rupiah } from './format'
import type { Peran } from './types'

export const brand = {
  name: 'GoSave',
  slug: 'gosave', // dipakai untuk nama file rilis, nama database lokal, dan repo
  tagline: 'Nabung jadi gampang',
  logo: 'logo.svg', // satu berkas logo untuk semua; tambahkan import.meta.env.BASE_URL di depannya
  localDbName: 'gosave_demo', // nama database IndexedDB untuk Mode Demo
} as const

export const colors = {
  // Tamu: biru muda pastel. Gunakan 600 atau lebih gelap untuk tombol dengan teks putih (kontras 4,9:1)
  langit: {
    50: '#F0F8FF',
    100: '#DDF0FD',
    200: '#BCE0FA',
    300: '#8FCBF5',
    400: '#5FB2EE',
    500: '#3A9BE0',
    600: '#1D75B5',
    700: '#185E92',
    800: '#174D75',
    900: '#143E5E',
  },
  // Petugas: biru tua. Gunakan 600 untuk tombol dengan teks putih (kontras 6,3:1)
  biru: {
    50: '#EEF4FF',
    100: '#DCE8FF',
    200: '#BCD2FF',
    300: '#8DB2FF',
    400: '#5C8CFF',
    500: '#2F6BFF', // warna logo
    600: '#1F52E0',
    700: '#1A41B5',
    800: '#1B388F',
    900: '#1B3170',
  },
  // Admin: merah. Khusus identitas admin; penarikan memakai oranye (tarik), bukan merah
  merah: {
    50: '#FFF1F1',
    100: '#FFE0E1',
    200: '#FFC2C4',
    300: '#FF9DA1',
    400: '#F46C73',
    500: '#E0444D',
    600: '#C22A35',
    700: '#9C1E29',
    800: '#7C1A23',
    900: '#5E151C',
  },
  // Kuning koin, untuk sorotan kecil. Teks di atasnya memakai warna tinta
  koin: { 400: '#FFC83D', 500: '#F5B400', 50: '#FFF8E1' },
  // Makna transaksi
  setor: { 50: '#E7F7EE', 500: '#12A150', 700: '#0E7C3F' }, // 700 untuk teks
  tarik: { 50: '#FFF0E0', 500: '#F27A1A', 700: '#A84300' }, // oranye; 700 untuk teks
  // Pesan kesalahan. Terpisah dari Tarik (oranye) dan dari identitas admin (merah)
  galat: { 50: '#FDECEE', 700: '#B3202F' },
  // Netral hangat (krem) dengan teks kebiruan
  tinta: '#14213D', // teks utama
  redup: '#5B6B8C', // teks sekunder
  garis: '#E8E0D3', // border dan pemisah
  latar: '#FBF7F1', // latar halaman
  permukaan: '#FFFFFF', // kartu dan form
} as const

/**
 * Palet tiap peran. Nama paletnya harus ada di `colors` dan di blok [data-peran] pada theme.css
 * (dijaga oleh tes). `themeColor` dipakai untuk warna bilah status di HP dan PWA.
 */
export const temaPeran = {
  tamu: { palet: 'langit', themeColor: colors.langit[500] },
  petugas: { palet: 'biru', themeColor: colors.biru[600] },
  admin: { palet: 'merah', themeColor: colors.merah[600] },
} as const satisfies Record<Peran, { palet: 'langit' | 'biru' | 'merah'; themeColor: string }>

// Teks antarmuka. Kalimat biasa (sentence case), kata kerja jelas, tidak minta maaf berlebihan.
export const copy = {
  demoBanner: 'Mode demo: data hanya ada di perangkat ini',
  tidakTerhubung: {
    judul: 'Tidak bisa menghubungi server',
    isi: 'Aplikasi belum bisa terhubung ke database online. Coba lagi, atau lanjut memakai Mode Demo (offline). Data di Mode Demo hanya tersimpan di perangkat ini.',
    coba: 'Coba lagi',
    demo: 'Lanjut ke Mode Demo',
  },
  kosong: {
    nasabah: 'Belum ada nasabah. Yuk, tambah yang pertama.',
    transaksi: 'Belum ada transaksi. Catat setoran pertama.',
  },
  aksi: {
    setor: 'Setor',
    tarik: 'Tarik',
    simpan: 'Simpan',
    tambahNasabah: 'Tambah nasabah',
    hapus: 'Hapus',
    yakin: 'Yakin?',
  },
  saldoKurang: (saldo: number) =>
    `Saldo belum cukup untuk penarikan ini. Saldo saat ini ${rupiah(saldo)}.`,
  nominalInvalid: 'Nominal harus lebih dari 0.',
  tersimpan: 'Tersimpan',
} as const
