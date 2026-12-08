<script setup lang="ts">
import { useSesi } from '../stores/sesi'
import DasborPetugas from './dasbor/DasborPetugas.vue'
import DasborAdmin from './dasbor/DasborAdmin.vue'
import BerandaTamu from './tamu/BerandaTamu.vue'

// Beranda berbeda untuk tiap peran. Tiap peran punya tampilan sendiri.
const sesi = useSesi()
</script>

<template>
  <BerandaTamu v-if="sesi.peran === 'tamu'" />
  <DasborPetugas v-else-if="sesi.peran === 'petugas'" />
  <DasborAdmin v-else />
</template>
