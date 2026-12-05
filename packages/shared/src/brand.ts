// packages/shared/src/brand.ts
// Identitas GoSave: nama, palet, dan teks antarmuka.
// Token Tailwind ada di theme.css; kesamaannya dengan `colors` di bawah dijaga oleh tes.
import { rupiah } from './format'

export const brand = {
  name: 'GoSave',
  slug: 'gosave', // dipakai untuk nama file rilis, nama database lokal, dan repo
  tagline: 'Nabung jadi gampang',
  logo: 'logo.svg', // satu berkas logo untuk semua; tambahkan import.meta.env.BASE_URL di depannya
  localDbName: 'gosave_demo', // nama database IndexedDB untuk Mode Demo
} as const

export const colors = {
  // Biru utama. Gunakan 600 untuk tombol dengan teks putih (kontras 6,3:1)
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
  // Kuning koin, untuk sorotan kecil. Teks di atasnya memakai warna tinta
  koin: { 400: '#FFC83D', 500: '#F5B400', 50: '#FFF8E1' },
  // Makna transaksi
  setor: { 50: '#E7F7EE', 500: '#12A150', 700: '#0E7C3F' }, // 700 untuk teks
  tarik: { 50: '#FDECEC', 500: '#E5484D', 700: '#C93A3F' }, // 700 untuk teks
  // Netral kebiruan
  tinta: '#14213D', // teks utama
  redup: '#5B6B8C', // teks sekunder
  garis: '#DDE4F3', // border dan pemisah
  latar: '#F5F8FF', // latar halaman
  permukaan: '#FFFFFF', // kartu dan form
} as const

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
