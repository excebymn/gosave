<script setup lang="ts">
import Ikon from '../Ikon.vue'
import { useNotifikasi } from '../../stores/notifikasi'

// Pintu masuk ke pusat notifikasi. Dipasang di header tiap peran.
// terang: untuk latar gelap (header petugas, sidebar admin).
defineProps<{ terang?: boolean }>()
const notif = useNotifikasi()
</script>

<template>
  <button
    type="button"
    class="relative grid h-10 w-10 shrink-0 place-items-center border-2 transition-colors"
    :class="terang ? 'border-white/40 text-white hover:bg-white hover:text-tinta' : 'border-tinta text-tinta hover:bg-tinta hover:text-white'"
    :aria-label="notif.belumDibaca ? `Notifikasi, ${notif.belumDibaca} belum dibaca` : 'Notifikasi'"
    aria-haspopup="dialog"
    :aria-expanded="notif.terbuka"
    @click="notif.terbuka ? notif.tutup() : notif.buka()"
  >
    <Ikon nama="lonceng" :ukuran="20" />
    <span
      v-if="notif.belumDibaca"
      class="absolute -top-2 -right-2 grid h-5 min-w-5 place-items-center border-2 border-tinta bg-koin-400 px-1 font-mono text-[11px] leading-none font-bold text-tinta"
      aria-hidden="true"
    >{{ notif.belumDibaca > 9 ? '9+' : notif.belumDibaca }}</span>
  </button>
</template>
