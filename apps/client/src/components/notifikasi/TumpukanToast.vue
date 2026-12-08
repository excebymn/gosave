<script setup lang="ts">
import Ikon from '../Ikon.vue'
import type { NamaIkon } from '../../config/ikon'
import { useNotifikasi, type JenisNotif } from '../../stores/notifikasi'

// Toast: kabar sesaat di sudut layar. Yang penting tetap tersimpan di pusat notifikasi.
const notif = useNotifikasi()
const IKON: Record<JenisNotif, NamaIkon> = { pengumuman: 'lonceng', transaksi: 'centang', target: 'bendera', sistem: 'info' }

function ketuk(buka: boolean | undefined, id: number) {
  notif.tutupToast(id)
  if (buka) notif.buka()
}
</script>

<template>
  <div class="pointer-events-none fixed inset-x-4 bottom-24 z-[70] flex flex-col items-stretch gap-2 md:inset-x-auto md:right-6 md:bottom-6 md:w-96" role="status" aria-live="polite">
    <TransitionGroup name="toast">
      <div
        v-for="t in notif.toast"
        :key="t.id"
        class="pointer-events-auto flex items-stretch border-2 border-tinta bg-tinta text-white shadow-[4px_4px_0_0_var(--color-koin-400)]"
      >
        <span class="grid w-11 shrink-0 place-items-center bg-koin-400 text-tinta"><Ikon :nama="IKON[t.jenis]" :ukuran="20" :tebal="2.6" /></span>
        <button type="button" class="min-w-0 flex-1 px-3 py-2.5 text-left" :class="t.buka ? 'cursor-pointer' : 'cursor-default'" @click="ketuk(t.buka, t.id)">
          <p class="leading-snug font-extrabold break-words">{{ t.judul }}</p>
          <p v-if="t.isi" class="mt-0.5 text-sm leading-snug break-words text-white/70">{{ t.isi }}</p>
        </button>
        <button type="button" class="grid w-9 shrink-0 place-items-center text-white/60 hover:text-white" aria-label="Tutup" @click="notif.tutupToast(t.id)">
          <Ikon nama="tutup" :ukuran="16" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>
