<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router'
import Ikon from '../Ikon.vue'
import LogoGoSave from '../LogoGoSave.vue'
import TombolLonceng from '../notifikasi/TombolLonceng.vue'
import { MENU, menuAktif } from '../../config/menu'
import { useSesi } from '../../stores/sesi'

// Petugas: kerangka untuk bekerja cepat. Header biru tua solid, tombol "Catat transaksi" kuning yang selalu
// terlihat (di header pada layar lebar, tombol persegi di tengah tab bawah pada HP).
const router = useRouter()
const route = useRoute()
const sesi = useSesi()

const aktif = (nama: string) => menuAktif(route.path, '/' + nama)
const kiri = MENU.petugas.filter((m) => m.nama === 'dashboard' || m.nama === 'nasabah')
const kanan = MENU.petugas.filter((m) => m.nama === 'pengaturan')
const transaksi = MENU.petugas.find((m) => m.nama === 'transaksi')!

async function gantiPeran() {
  await sesi.keluar()
  router.push({ name: 'pilih-mode' })
}
</script>

<template>
  <div class="min-h-dvh">
    <header class="relative overflow-hidden bg-peran-800 text-white">
      <div aria-hidden="true" class="pointer-events-none absolute inset-0 halftone-hiasan opacity-60"></div>

      <div class="relative mx-auto flex max-w-6xl flex-col gap-4 px-5 pt-4 pb-0">
        <div class="flex items-center justify-between gap-3">
          <LogoGoSave terang />
          <div class="flex items-center gap-2 text-sm">
            <span v-if="sesi.mode === 'demo'" class="lencana bg-koin-400 text-tinta" title="Data hanya ada di perangkat ini">Demo</span>
            <span class="hidden items-center gap-1.5 font-mono text-xs tracking-wide text-peran-100 uppercase sm:inline-flex">
              {{ sesi.mode === 'online' ? sesi.namaPetugas : 'Petugas' }}
            </span>
            <TombolLonceng terang />
            <button type="button" class="tombol tombol-kecil h-10 border-white/40 text-white hover:bg-white hover:text-tinta" @click="gantiPeran">
              <Ikon nama="keluar" :ukuran="16" />
              <span class="sm:hidden">{{ sesi.mode === 'online' ? 'Keluar' : 'Ganti' }}</span>
              <span class="hidden sm:inline">{{ sesi.mode === 'online' ? 'Keluar' : 'Ganti peran' }}</span>
            </button>
          </div>
        </div>

        <!-- Menu desktop: tab yang menempel ke dasar header -->
        <nav aria-label="Menu utama" class="hidden items-end justify-between gap-4 md:flex">
          <ul class="flex gap-1">
            <li v-for="(m, i) in MENU.petugas.filter((x) => x.nama !== 'transaksi')" :key="m.nama">
              <RouterLink
                :to="{ name: m.nama }"
                class="flex items-baseline gap-2 px-4 py-3 font-bold whitespace-nowrap transition-colors"
                :class="aktif(m.nama) ? 'bg-latar text-tinta' : 'text-peran-100 hover:bg-white/10'"
                :aria-current="aktif(m.nama) ? 'page' : undefined"
              >
                <span class="font-mono text-[11px] font-medium opacity-60">0{{ i + 1 }}</span>
                {{ m.label }}
              </RouterLink>
            </li>
          </ul>
          <RouterLink
            :to="{ name: transaksi.nama }"
            class="tombol tombol-koin mb-2 gap-2"
            :aria-current="aktif(transaksi.nama) ? 'page' : undefined"
          >
            <Ikon nama="tambah" :ukuran="18" :tebal="3" />
            Catat transaksi
          </RouterLink>
        </nav>
        <div class="h-3 md:hidden"></div>
      </div>
    </header>

    <main class="mx-auto max-w-6xl px-5 pt-6 pb-32 md:pb-14">
      <slot />
    </main>

    <!-- Menu HP: tab solid dengan tombol Transaksi di tengah -->
    <nav
      aria-label="Menu utama"
      class="fixed inset-x-0 bottom-0 z-40 border-t-[3px] border-tinta bg-latar pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul class="grid grid-cols-5 items-end">
        <li v-for="m in kiri" :key="m.nama">
          <RouterLink
            :to="{ name: m.nama }"
            class="flex flex-col items-center gap-1 py-2.5 text-[11px] font-bold transition-colors"
            :class="aktif(m.nama) ? 'bg-peran-600 text-white' : 'text-tinta'"
            :aria-current="aktif(m.nama) ? 'page' : undefined"
          >
            <Ikon :nama="m.ikon" :ukuran="20" />
            {{ m.label }}
          </RouterLink>
        </li>

        <li class="flex justify-center">
          <RouterLink
            :to="{ name: transaksi.nama }"
            class="-mt-7 grid h-16 w-16 place-items-center border-[3px] border-tinta bg-koin-400 text-tinta shadow-[4px_4px_0_0_var(--color-tinta)] transition-transform active:translate-x-px active:translate-y-px"
            :class="aktif(transaksi.nama) ? 'bg-peran-600 text-white' : ''"
            aria-label="Catat transaksi"
            :aria-current="aktif(transaksi.nama) ? 'page' : undefined"
          >
            <Ikon nama="tambah" :ukuran="28" :tebal="3" />
          </RouterLink>
        </li>

        <li v-for="m in kanan" :key="m.nama">
          <RouterLink
            :to="{ name: m.nama }"
            class="flex flex-col items-center gap-1 py-2.5 text-[11px] font-bold transition-colors"
            :class="aktif(m.nama) ? 'bg-peran-600 text-white' : 'text-tinta'"
            :aria-current="aktif(m.nama) ? 'page' : undefined"
          >
            <Ikon :nama="m.ikon" :ukuran="20" />
            {{ m.label }}
          </RouterLink>
        </li>
        <li>
          <button type="button" class="flex w-full flex-col items-center gap-1 py-2.5 text-[11px] font-bold text-redup" @click="gantiPeran">
            <Ikon nama="keluar" :ukuran="20" />
            {{ sesi.mode === 'online' ? 'Keluar' : 'Ganti' }}
          </button>
        </li>
      </ul>
    </nav>
  </div>
</template>
