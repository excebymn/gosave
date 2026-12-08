<script setup lang="ts">
import { ref } from 'vue'
import { adaPembaruan, siapOffline, terapkanPembaruan } from '../pwa'

const ditunda = ref(false) // "Nanti" menyembunyikan pemberitahuan sampai aplikasi dibuka lagi
</script>

<template>
  <div
    v-if="adaPembaruan && !ditunda"
    role="status"
    class="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-md flex-wrap items-center justify-between gap-3 border-2 border-tinta bg-tinta px-4 py-3 text-white shadow-[4px_4px_0_0_var(--color-koin-400)]"
  >
    <p class="text-sm font-bold">Versi baru GoSave tersedia. Selesaikan dulu yang sedang diisi, lalu muat ulang.</p>
    <div class="flex gap-2">
      <button type="button" class="tombol tombol-kecil bg-koin-400 text-tinta hover:bg-koin-500" @click="terapkanPembaruan">
        Muat ulang
      </button>
      <button type="button" class="tombol tombol-kecil text-white hover:bg-white/10" @click="ditunda = true">Nanti</button>
    </div>
  </div>

  <div
    v-else-if="siapOffline"
    role="status"
    class="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-md border-2 border-tinta bg-tinta px-4 py-3 text-sm font-bold text-white shadow-[4px_4px_0_0_var(--color-koin-400)]"
  >
    GoSave siap dipakai tanpa internet.
  </div>
</template>
