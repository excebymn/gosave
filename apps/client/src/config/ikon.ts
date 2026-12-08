// Peta nama ikon aplikasi ke ikon animasi Hugeicons dari Animate UI.
// Berkas ikonnya ada di src/components/animate-ui/icons/hugeicons (disalin dari registry Animate UI).
// Untuk menambah ikon: salin berkasnya dari registry, impor di sini, lalu beri nama.
import type { Component } from 'vue'
import ArrowDown01 from '../components/animate-ui/icons/hugeicons/ArrowDown01.vue'
import ArrowDown02 from '../components/animate-ui/icons/hugeicons/ArrowDown02.vue'
import ArrowLeft01 from '../components/animate-ui/icons/hugeicons/ArrowLeft01.vue'
import ArrowRight02 from '../components/animate-ui/icons/hugeicons/ArrowRight02.vue'
import ArrowUp02 from '../components/animate-ui/icons/hugeicons/ArrowUp02.vue'
import ArrowUpDown from '../components/animate-ui/icons/hugeicons/ArrowUpDown.vue'
import BellRing from '../components/animate-ui/icons/hugeicons/BellRing.vue'
import Cancel01 from '../components/animate-ui/icons/hugeicons/Cancel01.vue'
import ChartNoAxesColumnIncreasing from '../components/animate-ui/icons/hugeicons/ChartNoAxesColumnIncreasing.vue'
import Check from '../components/animate-ui/icons/hugeicons/Check.vue'
import CheckCheck from '../components/animate-ui/icons/hugeicons/CheckCheck.vue'
import Delete02 from '../components/animate-ui/icons/hugeicons/Delete02.vue'
import Download04 from '../components/animate-ui/icons/hugeicons/Download04.vue'
import Flag from '../components/animate-ui/icons/hugeicons/Flag.vue'
import Home03 from '../components/animate-ui/icons/hugeicons/Home03.vue'
import Info from '../components/animate-ui/icons/hugeicons/Info.vue'
import Layers01 from '../components/animate-ui/icons/hugeicons/Layers01.vue'
import List from '../components/animate-ui/icons/hugeicons/List.vue'
import Logout01 from '../components/animate-ui/icons/hugeicons/Logout01.vue'
import Menu01 from '../components/animate-ui/icons/hugeicons/Menu01.vue'
import PlusSign from '../components/animate-ui/icons/hugeicons/PlusSign.vue'
import Search01 from '../components/animate-ui/icons/hugeicons/Search01.vue'
import Settings02 from '../components/animate-ui/icons/hugeicons/Settings02.vue'
import Star from '../components/animate-ui/icons/hugeicons/Star.vue'
import Users from '../components/animate-ui/icons/hugeicons/Users.vue'
import Wallet from '../components/animate-ui/icons/hugeicons/Wallet.vue'

export const IKON = {
  beranda: Home03,
  nasabah: Users,
  transaksi: ArrowUpDown,
  pengaturan: Settings02,
  keluar: Logout01,
  tambah: PlusSign,
  cari: Search01,
  tutup: Cancel01,
  menu: Menu01,
  kembali: ArrowLeft01,
  panahAtas: ArrowUp02,
  panahBawah: ArrowDown02,
  lipatBawah: ArrowDown01,
  koin: Wallet,
  bintang: Star,
  lonceng: BellRing,
  daftar: List,
  bendera: Flag,
  kelas: Layers01,
  grafik: ChartNoAxesColumnIncreasing,
  centang: Check,
  unduh: Download04,
  sampah: Delete02,
  centangGanda: CheckCheck,
  panahKanan: ArrowRight02,
  info: Info,
} as const satisfies Record<string, Component>

export type NamaIkon = keyof typeof IKON
