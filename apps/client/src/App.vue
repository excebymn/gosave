<script setup lang="ts">
import DemoBanner from './components/DemoBanner.vue'
import PwaToast from './components/PwaToast.vue'
import { useSesi } from './stores/sesi'

const sesi = useSesi()
</script>

<template>
  <DemoBanner v-if="sesi.mode === 'demo'" />
  <RouterView />
  <PwaToast />
</template>
