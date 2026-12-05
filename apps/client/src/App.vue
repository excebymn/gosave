<script setup lang="ts">
import DemoBanner from './components/DemoBanner.vue'
import { useSesi } from './stores/sesi'

const sesi = useSesi()
</script>

<template>
  <DemoBanner v-if="sesi.mode === 'demo'" />
  <RouterView />
</template>
