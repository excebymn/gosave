<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router'
import { PERAN_INFO } from '@gosave/shared'
import Ikon from '../Ikon.vue'
import LogoGoSave from '../LogoGoSave.vue'
import { MENU, menuAktif } from '../../config/menu'
import { useSesi } from '../../stores/sesi'

// Tamu: suasana etalase yang ringan. Latar biru muda dengan gelembung melayang, menu berupa pil melayang
// di bawah (HP) atau di bawah header (desktop).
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
  <div class="relative min-h-dvh overflow-x-clip">
    <!-- Latar: wash biru muda dan gelembung lembut -->
    <div aria-hidden="true" class="pointer-events-none absolute inset-x-0 top-0 -z-10 h-80 bg-linear-to-b from-peran-100 to-transparent">
      <span class="absolute -top-10 right-[8%] h-44 w-44 rounded-full bg-peran-200/70 blur-2xl animate-melayang"></span>
      <span class="absolute top-24 left-[6%] h-28 w-28 rounded-full bg-koin-400/30 blur-2xl animate-melayang [animation-delay:-2s]"></span>
      <span class="absolute top-40 right-[35%] h-20 w-20 rounded-full bg-peran-300/40 blur-xl animate-melayang [animation-delay:-4s]"></span>
    </div>

    <div class="mx-auto flex max-w-5xl flex-col gap-6 px-5 pt-6 pb-32 md:pb-12">
      <header class="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <LogoGoSave />
        <div class="flex items-center gap-2 text-sm">
          <span class="inline-flex items-center gap-1.5 rounded-full bg-permukaan/80 px-3 py-1.5 font-bold text-peran-700 shadow-kartu backdrop-blur">
            <Ikon nama="bintang" :ukuran="16" />
            {{ PERAN_INFO.tamu.label }}<template v-if="sesi.mode === 'online'"> · Online</template>
          </span>
          <button type="button" class="tombol tombol-kecil tombol-sekunder gap-1.5" @click="gantiPeran">
            <Ikon nama="keluar" :ukuran="16" />
            {{ sesi.mode === 'online' ? 'Keluar' : 'Ganti peran' }}
          </button>
        </div>
      </header>

      <!-- Menu desktop -->
      <nav aria-label="Menu utama" class="hidden md:block">
        <ul class="inline-flex gap-1 rounded-full bg-permukaan p-1.5 shadow-kartu">
          <li v-for="m in MENU.tamu" :key="m.nama">
            <RouterLink
              :to="{ name: m.nama }"
              class="inline-flex items-center gap-2 rounded-full px-4 py-2 font-bold whitespace-nowrap transition-all duration-200"
              :class="aktif(m.nama) ? 'bg-peran-600 text-white shadow-md' : 'text-redup hover:bg-peran-50 hover:text-peran-700'"
              :aria-current="aktif(m.nama) ? 'page' : undefined"
            >
              <Ikon :nama="m.ikon" :ukuran="18" />
              {{ m.label }}
            </RouterLink>
          </li>
        </ul>
      </nav>

      <main>
        <slot />
      </main>
    </div>

    <!-- Menu HP: pil melayang -->
    <nav
      aria-label="Menu utama"
      class="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 mx-auto max-w-sm md:hidden"
    >
      <ul class="grid grid-cols-4 rounded-full bg-permukaan/95 p-1.5 shadow-angkat backdrop-blur">
        <li v-for="m in MENU.tamu" :key="m.nama">
          <RouterLink
            :to="{ name: m.nama }"
            class="flex flex-col items-center gap-0.5 rounded-full py-1.5 text-[11px] font-bold transition-all duration-200"
            :class="aktif(m.nama) ? 'bg-peran-600 text-white' : 'text-redup active:scale-95'"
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
