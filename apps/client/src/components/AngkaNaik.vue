<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { rupiah } from '@gosave/shared'

// Angka yang menghitung naik dari 0 (atau dari nilai sebelumnya) ke nilai akhir.
// Pembaca layar langsung mendapat nilai akhir; hitungan animasinya disembunyikan dari mereka.
const props = withDefaults(
  defineProps<{
    nilai: number
    durasi?: number
    format?: (n: number) => string
  }>(),
  { durasi: 900, format: rupiah },
)

const tampil = ref(0)
let bingkai = 0

const kurangiGerak = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

function jalan(dari: number, ke: number) {
  cancelAnimationFrame(bingkai)
  if (dari === ke || kurangiGerak()) {
    tampil.value = ke
    return
  }
  const mulai = performance.now()
  const langkah = (sekarang: number) => {
    const p = Math.min(1, (sekarang - mulai) / props.durasi)
    const halus = 1 - Math.pow(1 - p, 3) // melambat di ujung
    tampil.value = Math.round(dari + (ke - dari) * halus)
    if (p < 1) bingkai = requestAnimationFrame(langkah)
  }
  bingkai = requestAnimationFrame(langkah)
}

onMounted(() => jalan(0, props.nilai))
watch(
  () => props.nilai,
  (baru, lama) => jalan(lama, baru),
)
onBeforeUnmount(() => cancelAnimationFrame(bingkai))
</script>

<template>
  <span>
    <span class="sr-only">{{ format(nilai) }}</span>
    <span aria-hidden="true" class="tabular-nums">{{ format(tampil) }}</span>
  </span>
</template>
