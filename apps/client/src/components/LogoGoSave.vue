<script setup lang="ts">
import { brand } from '@gosave/shared'

// BASE_URL: '/' di web, './' di Android dan desktop
const logo = import.meta.env.BASE_URL + brand.logo
</script>

<template>
  <span class="inline-flex items-center gap-3">
    <img :src="logo" alt="" class="h-10 w-10 rounded-kontrol" />
    <span class="text-2xl font-extrabold tracking-tight text-biru-700">{{ brand.name }}</span>
  </span>
</template>
