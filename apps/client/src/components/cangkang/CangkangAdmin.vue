<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { PERAN_INFO } from '@gosave/shared'
import Ikon from '../Ikon.vue'
import LogoGoSave from '../LogoGoSave.vue'
import TombolLonceng from '../notifikasi/TombolLonceng.vue'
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
      <div class="border-b border-white/20 px-5 pt-6 pb-4">
        <LogoGoSave terang />
        <p class="label mt-3 text-peran-200">Ruang kerja admin</p>
      </div>
      <nav aria-label="Menu utama" class="flex-1 overflow-y-auto py-2">
        <ul>
          <li v-for="(m, i) in MENU.admin" :key="m.nama">
            <RouterLink
              :to="{ name: m.nama }"
              class="flex items-center gap-3 border-b border-white/10 px-5 py-3 font-bold transition-colors"
              :class="aktif(m.nama) ? 'bg-koin-400 text-tinta' : 'text-peran-100 hover:bg-white/10 hover:text-white'"
              :aria-current="aktif(m.nama) ? 'page' : undefined"
            >
              <span class="w-5 font-mono text-[11px] font-medium opacity-60">{{ String(i + 1).padStart(2, '0') }}</span>
              {{ m.label }}
            </RouterLink>
          </li>
        </ul>
      </nav>
      <div class="border-t border-white/20 p-4">
        <p class="label text-peran-200">Masuk sebagai</p>
        <p class="mt-1.5 truncate font-extrabold">{{ sesi.mode === 'online' ? sesi.namaPetugas : 'Admin (demo)' }}</p>
        <button type="button" class="tombol tombol-kecil mt-3 w-full border-white/40 text-white hover:bg-white hover:text-tinta" @click="gantiPeran">
          <Ikon nama="keluar" :ukuran="16" />
          {{ sesi.mode === 'online' ? 'Keluar' : 'Ganti peran' }}
        </button>
      </div>
    </aside>

    <div class="min-w-0 flex-1">
      <!-- Bilah atas -->
      <header class="sticky top-0 z-30 border-b-[3px] border-tinta bg-latar">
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
            <p class="label hidden sm:block">{{ hariIni }}</p>
            <p class="truncate text-xl leading-tight font-extrabold tracking-[-0.03em] sm:mt-1.5 lg:text-3xl">{{ judul() }}</p>
          </div>
          <span v-if="sesi.mode === 'demo'" class="lencana hidden bg-koin-400 text-tinta sm:inline-flex" title="Data hanya ada di perangkat ini">Demo</span>
          <span class="lencana hidden bg-peran-600 text-white sm:inline-flex">
            {{ PERAN_INFO.admin.label }}<template v-if="sesi.mode === 'online'"> · Online</template>
          </span>
          <TombolLonceng />
        </div>
      </header>

      <main class="mx-auto max-w-6xl px-5 py-6 lg:px-8">
        <slot />
      </main>
    </div>

    <!-- Laci menu (HP dan tablet) -->
    <Transition name="laci">
      <div v-if="laciBuka" class="fixed inset-0 z-50 lg:hidden">
        <div class="laci-latar absolute inset-0 bg-tinta/50" @click="tutupLaci"></div>
        <aside
          id="laci-admin"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          class="laci-panel absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r-[3px] border-tinta bg-peran-900 text-white"
        >
          <div class="flex items-center justify-between border-b border-white/20 px-5 pt-5 pb-3">
            <LogoGoSave terang />
            <button type="button" class="grid h-9 w-9 place-items-center border-2 border-white/40 hover:bg-white hover:text-tinta" aria-label="Tutup menu" @click="tutupLaci">
              <Ikon nama="tutup" :ukuran="20" />
            </button>
          </div>
          <nav aria-label="Menu utama" class="flex-1 overflow-y-auto">
            <ul>
              <li v-for="(m, i) in MENU.admin" :key="m.nama">
                <RouterLink
                  :to="{ name: m.nama }"
                  class="flex items-center gap-3 border-b border-white/10 px-5 py-3.5 font-bold transition-colors"
                  :class="aktif(m.nama) ? 'bg-koin-400 text-tinta' : 'text-peran-100'"
                  :aria-current="aktif(m.nama) ? 'page' : undefined"
                >
                  <span class="w-5 font-mono text-[11px] font-medium opacity-60">{{ String(i + 1).padStart(2, '0') }}</span>
                  {{ m.label }}
                </RouterLink>
              </li>
            </ul>
          </nav>
          <div class="border-t border-white/20 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <p class="truncate font-extrabold">{{ sesi.mode === 'online' ? sesi.namaPetugas : 'Admin (demo)' }}</p>
            <button type="button" class="tombol tombol-kecil mt-3 w-full border-white/40 text-white hover:bg-white hover:text-tinta" @click="gantiPeran">
              <Ikon nama="keluar" :ukuran="16" />
              {{ sesi.mode === 'online' ? 'Keluar' : 'Ganti peran' }}
            </button>
          </div>
        </aside>
      </div>
    </Transition>
  </div>
</template>
