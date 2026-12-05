<script setup lang="ts">
import { useRouter } from 'vue-router'
import { PERAN_INFO } from '@gosave/shared'
import LogoGoSave from './LogoGoSave.vue'
import { useSesi } from '../stores/sesi'

const router = useRouter()
const sesi = useSesi()

const menu = [
  { nama: 'dashboard', label: 'Dashboard' },
  { nama: 'nasabah', label: 'Nasabah' },
  { nama: 'transaksi', label: 'Transaksi' },
]

function gantiPeran() {
  sesi.keluar()
  router.push({ name: 'pilih-mode' })
}
</script>

<template>
  <div class="mx-auto flex max-w-5xl flex-col gap-5 px-5 py-6">
    <header class="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
      <LogoGoSave />
      <div class="flex items-center gap-3 text-sm">
        <span class="text-redup">{{ sesi.peran ? PERAN_INFO[sesi.peran].label : '' }}</span>
        <button type="button" class="tombol tombol-kecil tombol-sekunder" @click="gantiPeran">Ganti peran</button>
      </div>
    </header>

    <nav aria-label="Menu utama" class="-mx-1 flex gap-1 overflow-x-auto px-1">
      <RouterLink v-for="m in menu" :key="m.nama" :to="{ name: m.nama }" custom v-slot="{ href, navigate, isActive }">
        <a
          :href="href"
          :aria-current="isActive ? 'page' : undefined"
          class="rounded-kontrol px-4 py-2 font-bold whitespace-nowrap transition-colors"
          :class="isActive ? 'bg-biru-100 text-biru-700' : 'text-redup hover:bg-biru-50'"
          @click="navigate"
        >
          {{ m.label }}
        </a>
      </RouterLink>
    </nav>

    <main>
      <slot />
    </main>
  </div>
</template>
