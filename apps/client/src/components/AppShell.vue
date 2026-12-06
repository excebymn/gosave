<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router'
import { PERAN_INFO } from '@gosave/shared'
import LogoGoSave from './LogoGoSave.vue'
import { useSesi } from '../stores/sesi'

const router = useRouter()
const route = useRoute()
const sesi = useSesi()

const menu = [
  { nama: 'dashboard', path: '/dashboard', label: 'Dashboard' },
  { nama: 'nasabah', path: '/nasabah', label: 'Nasabah' },
  { nama: 'transaksi', path: '/transaksi', label: 'Transaksi' },
  { nama: 'pengaturan', path: '/pengaturan', label: 'Pengaturan' },
]

// Halaman anak (misalnya /nasabah/:id) tetap menyalakan menu induknya
const aktif = (path: string) => route.path === path || route.path.startsWith(path + '/')

async function gantiPeran() {
  await sesi.keluar()
  router.push({ name: 'pilih-mode' })
}
</script>

<template>
  <div class="mx-auto flex max-w-5xl flex-col gap-5 px-5 py-6">
    <header class="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
      <LogoGoSave />
      <div class="flex items-center gap-3 text-sm">
        <span class="text-redup">
          {{ sesi.peran ? PERAN_INFO[sesi.peran].label : '' }}<template v-if="sesi.mode === 'online'">
            · Online</template>
        </span>
        <button type="button" class="tombol tombol-kecil tombol-sekunder" @click="gantiPeran">
          {{ sesi.mode === 'online' ? 'Keluar' : 'Ganti peran' }}
        </button>
      </div>
    </header>

    <nav aria-label="Menu utama" class="-mx-1 flex gap-1 overflow-x-auto px-1">
      <RouterLink
        v-for="m in menu"
        :key="m.nama"
        :to="{ name: m.nama }"
        class="rounded-kontrol px-4 py-2 font-bold whitespace-nowrap transition-colors"
        :class="aktif(m.path) ? 'bg-biru-100 text-biru-700' : 'text-redup hover:bg-biru-50'"
        :aria-current="aktif(m.path) ? 'page' : undefined"
      >
        {{ m.label }}
      </RouterLink>
    </nav>

    <main>
      <slot />
    </main>
  </div>
</template>
