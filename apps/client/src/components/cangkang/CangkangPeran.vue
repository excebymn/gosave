<script setup lang="ts">
import { computed } from 'vue'
import type { Peran } from '@gosave/shared'
import CangkangAdmin from './CangkangAdmin.vue'
import CangkangPetugas from './CangkangPetugas.vue'
import CangkangTamu from './CangkangTamu.vue'

// Tiap peran punya kerangka halaman sendiri (navigasi, header, suasana). Isi halaman tetap lewat slot.
const props = defineProps<{ peran: Peran }>()
const kerangka = computed(() =>
  props.peran === 'admin' ? CangkangAdmin : props.peran === 'petugas' ? CangkangPetugas : CangkangTamu,
)
</script>

<template>
  <component :is="kerangka"><slot /></component>
</template>
