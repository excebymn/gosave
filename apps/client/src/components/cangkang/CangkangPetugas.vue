<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router'
import Ikon from '../Ikon.vue'
import LogoGoSave from '../LogoGoSave.vue'
import { MENU, menuAktif } from '../../config/menu'
import { useSesi } from '../../stores/sesi'

// Petugas: kerangka untuk bekerja cepat. Header biru tua yang membulat di bawah, tombol Transaksi yang
// menonjol (tombol bulat di tengah menu bawah pada HP, tombol kuning di header pada layar lebar).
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
    <header class="relative overflow-hidden rounded-b-[28px] bg-peran-800 text-white">
      <!-- hiasan titik halftone halus -->
      <div aria-hidden="true" class="pointer-events-none absolute inset-0 halftone-hiasan opacity-60"></div>

      <div class="relative mx-auto flex max-w-5xl flex-col gap-4 px-5 pt-5 pb-7">
        <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <LogoGoSave terang />
          <div class="flex items-center gap-2 text-sm">
            <span class="hidden items-center gap-1.5 text-peran-100 sm:inline-flex">
              <Ikon nama="centang" :ukuran="16" />
              {{ sesi.mode === 'online' ? sesi.namaPetugas : 'Petugas (demo)' }}
            </span>
            <button
              type="button"
              class="tombol tombol-kecil gap-1.5 bg-white/10 text-white hover:bg-white/20"
              @click="gantiPeran"
            >
              <Ikon nama="keluar" :ukuran="16" />
              {{ sesi.mode === 'online' ? 'Keluar' : 'Ganti peran' }}
            </button>
          </div>
        </div>

        <!-- Menu desktop -->
        <nav aria-label="Menu utama" class="hidden items-center justify-between gap-4 md:flex">
          <ul class="flex gap-1">
            <li v-for="m in MENU.petugas.filter((x) => x.nama !== 'transaksi')" :key="m.nama">
              <RouterLink
                :to="{ name: m.nama }"
                class="inline-flex items-center gap-2 rounded-kontrol px-4 py-2 font-bold whitespace-nowrap transition-colors"
                :class="aktif(m.nama) ? 'bg-white/15 text-white' : 'text-peran-100 hover:bg-white/10'"
                :aria-current="aktif(m.nama) ? 'page' : undefined"
              >
                <Ikon :nama="m.ikon" :ukuran="18" />
                {{ m.label }}
              </RouterLink>
            </li>
          </ul>
          <RouterLink
            :to="{ name: transaksi.nama }"
            class="tombol gap-2 bg-koin-400 text-tinta shadow-md hover:bg-koin-500"
            :aria-current="aktif(transaksi.nama) ? 'page' : undefined"
          >
            <Ikon nama="tambah" :ukuran="18" :tebal="2.8" />
            Catat transaksi
          </RouterLink>
        </nav>
      </div>
    </header>

    <main class="mx-auto max-w-5xl px-5 pt-6 pb-32 md:pb-12">
      <slot />
    </main>

    <!-- Menu HP: bilah bawah dengan tombol Transaksi di tengah -->
    <nav
      aria-label="Menu utama"
      class="fixed inset-x-0 bottom-0 z-40 rounded-t-[28px] bg-permukaan pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_30px_rgb(20_33_61/0.10)] md:hidden"
    >
      <ul class="mx-auto grid max-w-md grid-cols-5 items-end px-2 pt-2 pb-2">
        <li v-for="m in kiri" :key="m.nama">
          <RouterLink
            :to="{ name: m.nama }"
            class="flex flex-col items-center gap-0.5 rounded-kontrol py-1.5 text-[11px] font-bold transition-colors"
            :class="aktif(m.nama) ? 'text-peran-700' : 'text-redup'"
            :aria-current="aktif(m.nama) ? 'page' : undefined"
          >
            <span
              class="grid h-8 w-12 place-items-center rounded-full transition-colors"
              :class="aktif(m.nama) ? 'bg-peran-100' : ''"
            >
              <Ikon :nama="m.ikon" :ukuran="21" />
            </span>
            {{ m.label }}
          </RouterLink>
        </li>

        <li class="flex justify-center">
          <RouterLink
            :to="{ name: transaksi.nama }"
            class="-mt-8 grid h-16 w-16 place-items-center rounded-full border-4 border-permukaan bg-peran-600 text-white shadow-angkat transition-transform active:scale-90"
            :class="aktif(transaksi.nama) ? 'ring-4 ring-peran-200' : 'animate-denyut'"
            :aria-label="'Catat transaksi'"
            :aria-current="aktif(transaksi.nama) ? 'page' : undefined"
          >
            <Ikon nama="tambah" :ukuran="28" :tebal="3" />
          </RouterLink>
        </li>

        <li v-for="m in kanan" :key="m.nama">
          <RouterLink
            :to="{ name: m.nama }"
            class="flex flex-col items-center gap-0.5 rounded-kontrol py-1.5 text-[11px] font-bold transition-colors"
            :class="aktif(m.nama) ? 'text-peran-700' : 'text-redup'"
            :aria-current="aktif(m.nama) ? 'page' : undefined"
          >
            <span
              class="grid h-8 w-12 place-items-center rounded-full transition-colors"
              :class="aktif(m.nama) ? 'bg-peran-100' : ''"
            >
              <Ikon :nama="m.ikon" :ukuran="21" />
            </span>
            {{ m.label }}
          </RouterLink>
        </li>
        <li>
          <button
            type="button"
            class="flex w-full flex-col items-center gap-0.5 rounded-kontrol py-1.5 text-[11px] font-bold text-redup"
            @click="gantiPeran"
          >
            <span class="grid h-8 w-12 place-items-center rounded-full">
              <Ikon nama="keluar" :ukuran="21" />
            </span>
            {{ sesi.mode === 'online' ? 'Keluar' : 'Ganti' }}
          </button>
        </li>
      </ul>
    </nav>
  </div>
</template>
