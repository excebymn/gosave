<script setup lang="ts">
import { computed } from 'vue'
import { IKON, type NamaIkon } from '../config/ikon'

// Ikon garis tebal dengan ujung membulat, senada dengan panah di logo (lihat BRAND.md).
// Warna mengikuti teks sekitar (currentColor). Dekoratif, jadi disembunyikan dari pembaca layar.
const props = withDefaults(defineProps<{ nama: NamaIkon; ukuran?: number; tebal?: number }>(), {
  ukuran: 22,
  tebal: 2.2,
})
const jalur = computed(() => IKON[props.nama])
</script>

<template>
  <svg
    :width="ukuran"
    :height="ukuran"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    :stroke-width="tebal"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
    class="shrink-0"
  >
    <path v-for="(d, i) in jalur" :key="i" :d="d" />
  </svg>
</template>
