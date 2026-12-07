<script setup lang="ts">
import { useSesi } from '../stores/sesi'
import DasborPetugas from './dasbor/DasborPetugas.vue'
import DasborStaf from './dasbor/DasborStaf.vue'
import BerandaTamu from './tamu/BerandaTamu.vue'

// Beranda berbeda untuk tiap peran. Tamu (Tahap 2) dan Petugas (Tahap 3) sudah punya tampilan sendiri;
// Admin masih memakai dasbor lama sampai Tahap 4.
const sesi = useSesi()
</script>

<template>
  <BerandaTamu v-if="sesi.peran === 'tamu'" />
  <DasborPetugas v-else-if="sesi.peran === 'petugas'" />
  <DasborStaf v-else />
</template>
