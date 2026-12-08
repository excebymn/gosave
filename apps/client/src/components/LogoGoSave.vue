<script setup lang="ts">
import { brand } from '@gosave/shared'

// BASE_URL: '/' di web, './' di Android dan desktop
const logo = import.meta.env.BASE_URL + brand.logo

// terang: tulisan putih, untuk latar gelap (header petugas, sidebar admin)
withDefaults(defineProps<{ terang?: boolean; kecil?: boolean }>(), { terang: false, kecil: false })
</script>

<template>
  <span class="inline-flex items-center gap-2.5">
    <img :src="logo" alt="" class="rounded-kontrol" :class="kecil ? 'h-8 w-8' : 'h-10 w-10'" />
    <span
      class="font-extrabold tracking-[-0.04em]"
      :class="[kecil ? 'text-xl' : 'text-2xl', terang ? 'text-white' : 'text-peran-700']"
    >{{ brand.name }}</span>
  </span>
</template>
