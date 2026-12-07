<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { PERAN_INFO } from '@gosave/shared'
import Ikon from '../Ikon.vue'
import LogoGoSave from '../LogoGoSave.vue'
import { MENU, menuAktif } from '../../config/menu'
import { useSesi } from '../../stores/sesi'

// Admin: ruang kerja lengkap. Sidebar gelap di layar lebar, drawer di HP, dan bilah judul di atas isi.
const router = useRouter()
const route = useRoute()
const sesi = useSesi()

const aktif = (nama: string) => menuAktif(route.path, '/' + nama)
const judul = () => (route.meta.judul as string | undefined) ?? 'GoSave'
const hariIni = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

const laciBuka = ref(false)
const tombolMenu = ref<HTMLButtonElement | null>(null)

function tutupLaci() {
  laciBuka.value = false
}
function tekanKunci(e: KeyboardEvent) {
  if (e.key === 'Escape' && laciBuka.value) {
    tutupLaci()
    tombolMenu.value?.focus()
  }
}

// Pindah halaman menutup laci. Saat laci terbuka, halaman di belakangnya tidak ikut bergulir.
watch(() => route.path, tutupLaci)
watch(laciBuka, (buka) => {
  document.body.style.overflow = buka ? 'hidden' : ''
  if (buka) window.addEventListener('keydown', tekanKunci)
  else window.removeEventListener('keydown', tekanKunci)
})
onBeforeUnmount(() => {
  document.body.style.overflow = ''
  window.removeEventListener('keydown', tekanKunci)
})

async function gantiPeran() {
  await sesi.keluar()
  router.push({ name: 'pilih-mode' })
}
</script>

<template>
  <div class="lg:flex">
    <!-- Sidebar (layar lebar) -->
    <aside class="hidden h-dvh w-64 shrink-0 flex-col bg-peran-900 text-white lg:sticky lg:top-0 lg:flex">
      <div class="px-5 pt-6 pb-4">
        <LogoGoSave terang />
        <p class="mt-1 text-xs font-bold tracking-wide text-peran-200">Ruang kerja admin</p>
      </div>
      <nav aria-label="Menu utama" class="flex-1 overflow-y-auto px-3 py-2">
        <ul class="flex flex-col gap-1">
          <li v-for="m in MENU.admin" :key="m.nama">
            <RouterLink
              :to="{ name: m.nama }"
              class="relative flex items-center gap-3 rounded-kontrol px-3 py-2.5 font-bold transition-colors"
              :class="aktif(m.nama) ? 'bg-white/12 text-white' : 'text-peran-200 hover:bg-white/8 hover:text-white'"
              :aria-current="aktif(m.nama) ? 'page' : undefined"
            >
              <span
                class="absolute top-2 bottom-2 left-0 w-1 rounded-full bg-koin-400 transition-opacity duration-200"
                :class="aktif(m.nama) ? 'opacity-100' : 'opacity-0'"
                aria-hidden="true"
              ></span>
              <Ikon :nama="m.ikon" :ukuran="20" />
              {{ m.label }}
            </RouterLink>
          </li>
        </ul>
      </nav>
      <div class="m-3 rounded-kartu bg-white/8 p-3">
        <p class="text-xs text-peran-200">Masuk sebagai</p>
        <p class="truncate font-extrabold">{{ sesi.mode === 'online' ? sesi.namaPetugas : 'Admin (demo)' }}</p>
        <button
          type="button"
          class="tombol tombol-kecil mt-2 w-full gap-1.5 bg-white/10 text-white hover:bg-white/20"
          @click="gantiPeran"
        >
          <Ikon nama="keluar" :ukuran="16" />
          {{ sesi.mode === 'online' ? 'Keluar' : 'Ganti peran' }}
        </button>
      </div>
    </aside>

    <div class="min-w-0 flex-1">
      <!-- Bilah atas -->
      <header class="sticky top-0 z-30 border-b border-garis bg-latar/85 backdrop-blur">
        <div class="mx-auto flex max-w-6xl items-center gap-3 px-5 py-3 lg:px-8">
          <button
            ref="tombolMenu"
            type="button"
            class="tombol tombol-sekunder -ml-1 h-10 w-10 p-0! lg:hidden"
            aria-label="Buka menu"
            :aria-expanded="laciBuka"
            aria-controls="laci-admin"
            @click="laciBuka = true"
          >
            <Ikon nama="menu" />
          </button>
          <div class="min-w-0 flex-1">
            <p class="truncate text-xl font-extrabold lg:text-2xl">{{ judul() }}</p>
            <p class="hidden text-sm text-redup sm:block">{{ hariIni }}</p>
          </div>
          <span class="lencana bg-peran-100 text-peran-700">
            <Ikon nama="bintang" :ukuran="14" />
            {{ PERAN_INFO.admin.label }}<template v-if="sesi.mode === 'online'"> · Online</template>
          </span>
        </div>
      </header>

      <main class="mx-auto max-w-6xl px-5 py-6 lg:px-8">
        <slot />
      </main>
    </div>

    <!-- Laci menu (HP dan tablet) -->
    <Transition name="laci">
      <div v-if="laciBuka" class="fixed inset-0 z-50 lg:hidden">
        <div class="laci-latar absolute inset-0 bg-peran-900/50" @click="tutupLaci"></div>
        <aside
          id="laci-admin"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          class="laci-panel absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-peran-900 text-white shadow-angkat"
        >
          <div class="flex items-center justify-between px-5 pt-5 pb-3">
            <LogoGoSave terang />
            <button type="button" class="tombol h-9 w-9 p-0! text-white hover:bg-white/10" aria-label="Tutup menu" @click="tutupLaci">
              <Ikon nama="tutup" :ukuran="20" />
            </button>
          </div>
          <nav aria-label="Menu utama" class="flex-1 overflow-y-auto px-3 py-2">
            <ul class="flex flex-col gap-1">
              <li v-for="m in MENU.admin" :key="m.nama">
                <RouterLink
                  :to="{ name: m.nama }"
                  class="flex items-center gap-3 rounded-kontrol px-3 py-3 font-bold transition-colors"
                  :class="aktif(m.nama) ? 'bg-white/12 text-white' : 'text-peran-200'"
                  :aria-current="aktif(m.nama) ? 'page' : undefined"
                >
                  <Ikon :nama="m.ikon" :ukuran="20" />
                  {{ m.label }}
                </RouterLink>
              </li>
            </ul>
          </nav>
          <div class="m-3 rounded-kartu bg-white/8 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <p class="truncate font-extrabold">{{ sesi.mode === 'online' ? sesi.namaPetugas : 'Admin (demo)' }}</p>
            <button
              type="button"
              class="tombol tombol-kecil mt-2 w-full gap-1.5 bg-white/10 text-white hover:bg-white/20"
              @click="gantiPeran"
            >
              <Ikon nama="keluar" :ukuran="16" />
              {{ sesi.mode === 'online' ? 'Keluar' : 'Ganti peran' }}
            </button>
          </div>
        </aside>
      </div>
    </Transition>
  </div>
</template>
