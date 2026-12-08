<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router'
import { PERAN_INFO } from '@gosave/shared'
import Ikon from '../Ikon.vue'
import LogoGoSave from '../LogoGoSave.vue'
import TombolLonceng from '../notifikasi/TombolLonceng.vue'
import { MENU, menuAktif } from '../../config/menu'
import { useSesi } from '../../stores/sesi'

// Tamu: etalase terbuka. Bilah atas bergaris tebal dengan menu bernomor di layar lebar,
// dan bilah tab solid di bawah untuk HP.
const router = useRouter()
const route = useRoute()
const sesi = useSesi()

const aktif = (nama: string) => menuAktif(route.path, '/' + nama)

async function gantiPeran() {
  await sesi.keluar()
  router.push({ name: 'pilih-mode' })
}
</script>

<template>
  <div class="min-h-dvh">
    <header class="sticky top-0 z-30 border-b-[3px] border-tinta bg-latar">
      <div class="mx-auto flex max-w-6xl items-center gap-3 px-5 py-3">
        <LogoGoSave />

        <!-- Menu desktop -->
        <nav aria-label="Menu utama" class="mx-6 hidden flex-1 md:block">
          <ul class="flex gap-1">
            <li v-for="(m, i) in MENU.tamu" :key="m.nama">
              <RouterLink
                :to="{ name: m.nama }"
                class="flex items-baseline gap-2 px-3 py-2 font-bold whitespace-nowrap transition-colors"
                :class="aktif(m.nama) ? 'bg-peran-600 text-white' : 'hover:bg-peran-100'"
                :aria-current="aktif(m.nama) ? 'page' : undefined"
              >
                <span class="font-mono text-[11px] font-medium opacity-70">0{{ i + 1 }}</span>
                {{ m.label }}
              </RouterLink>
            </li>
          </ul>
        </nav>

        <div class="ml-auto flex items-center gap-2 md:ml-0">
          <span v-if="sesi.mode === 'demo'" class="lencana hidden bg-koin-400 text-tinta sm:inline-flex" title="Data hanya ada di perangkat ini">Demo</span>
          <span class="lencana hidden bg-peran-600 text-white sm:inline-flex">
            {{ PERAN_INFO.tamu.label }}<template v-if="sesi.mode === 'online'"> · Online</template>
          </span>
          <TombolLonceng />
          <button type="button" class="tombol tombol-kecil tombol-sekunder h-10" @click="gantiPeran">
            <Ikon nama="keluar" :ukuran="16" />
            <span class="hidden sm:inline">{{ sesi.mode === 'online' ? 'Keluar' : 'Ganti peran' }}</span>
            <span class="sm:hidden">{{ sesi.mode === 'online' ? 'Keluar' : 'Ganti' }}</span>
          </button>
        </div>
      </div>
    </header>

    <main class="mx-auto max-w-6xl px-5 pt-6 pb-28 md:pb-14">
      <slot />
    </main>

    <!-- Menu HP: tab solid di bawah -->
    <nav aria-label="Menu utama" class="fixed inset-x-0 bottom-0 z-40 border-t-[3px] border-tinta bg-latar pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul class="grid grid-cols-4">
        <li v-for="m in MENU.tamu" :key="m.nama">
          <RouterLink
            :to="{ name: m.nama }"
            class="flex flex-col items-center gap-1 border-r border-tinta/20 py-2.5 text-[11px] font-bold transition-colors last:border-r-0"
            :class="aktif(m.nama) ? 'bg-peran-600 text-white' : 'text-tinta active:bg-peran-100'"
            :aria-current="aktif(m.nama) ? 'page' : undefined"
          >
            <Ikon :nama="m.ikon" :ukuran="20" />
            {{ m.label }}
          </RouterLink>
        </li>
      </ul>
    </nav>
  </div>
</template>
