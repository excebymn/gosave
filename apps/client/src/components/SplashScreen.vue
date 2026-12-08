<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { brand } from '@gosave/shared'
import HalftoneImg from './HalftoneImg.vue'
import LogoGoSave from './LogoGoSave.vue'

// Splashscreen: tampil setiap aplikasi atau situs dibuka. Ketuk, Enter, Spasi, atau Esc untuk melewati.
// Gerak dimatikan untuk pengguna prefers-reduced-motion; tulisan tetap tampil sebentar.
const emit = defineEmits<{ selesai: [] }>()

const kurangiGerak = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
const DURASI_MS = kurangiGerak ? 1200 : 2700

const lewati = ref<HTMLButtonElement | null>(null)
let timer = 0
let selesai = false

function akhiri() {
  if (selesai) return
  selesai = true
  window.clearTimeout(timer)
  emit('selesai')
}

onMounted(() => {
  lewati.value?.focus({ preventScroll: true })
  timer = window.setTimeout(akhiri, DURASI_MS)
})
onBeforeUnmount(() => window.clearTimeout(timer))

const BARIS = [
  { teks: 'GoSave,', warna: 'text-latar', tunda: 120 },
  { teks: "let's", warna: 'text-latar', tunda: 260 },
  { teks: 'save!', warna: 'text-koin-400', tunda: 400 },
]
const gerak = (tunda: number) => (kurangiGerak ? undefined : { animation: `naik-teks 0.75s cubic-bezier(0.2, 0.8, 0.2, 1) ${tunda}ms both` })
</script>

<template>
  <div class="fixed inset-0 z-[100] overflow-hidden bg-biru-600 text-latar" role="dialog" aria-modal="true" :aria-label="`${brand.name}, let's save!`">
    <button ref="lewati" type="button" class="absolute inset-0 z-20 cursor-pointer" aria-label="Lewati pengantar" @click="akhiri"></button>

    <div class="relative grid h-full grid-rows-[minmax(0,1fr)_42%] md:grid-cols-[1.25fr_1fr] md:grid-rows-1">
      <!-- Teks -->
      <div class="flex min-h-0 flex-col justify-between px-5 pt-5 pb-5 md:px-10 md:pt-8 md:pb-8">
        <div class="flex items-start justify-between gap-4 border-b border-latar/40 pb-3">
          <LogoGoSave terang kecil />
          <p class="label text-right text-latar/70">{{ brand.tagline }}</p>
        </div>

        <div>
          <h1 class="judul-besar text-[clamp(3.6rem,19vw,6.6rem)] md:text-[clamp(5rem,9.5vw,10rem)]">
            <span v-for="b in BARIS" :key="b.teks" class="block overflow-hidden pb-[0.08em]">
              <span class="block" :class="b.warna" :style="gerak(b.tunda)">{{ b.teks }}</span>
            </span>
          </h1>

          <div class="mt-5 flex items-center gap-4">
            <div class="h-[3px] flex-1 bg-latar/25" aria-hidden="true">
              <div class="h-full origin-left bg-koin-400" :style="kurangiGerak ? { transform: 'scaleX(1)' } : { animation: `isi-garis ${DURASI_MS - 200}ms linear both` }"></div>
            </div>
            <p class="label shrink-0 text-latar/70">Ketuk untuk lanjut</p>
          </div>
        </div>
      </div>

      <!-- Foto halftone di atas panel krem -->
      <div class="relative min-h-0 bg-latar">
        <div class="absolute top-4 left-4 z-10 bg-koin-400 px-2 py-1 md:top-8 md:left-8">
          <p class="label text-tinta">Nabung jadi gampang</p>
        </div>
        <div class="absolute inset-x-0 bottom-0 flex justify-center" :style="kurangiGerak ? undefined : { animation: 'masuk-foto 0.9s cubic-bezier(0.2, 0.8, 0.2, 1) 350ms both' }">
          <HalftoneImg nama="pilih-mode" peran="petugas" class="aspect-square h-[min(100%,46rem)] max-w-full" />
        </div>
      </div>
    </div>
  </div>
</template>
