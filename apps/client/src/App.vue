<script setup lang="ts">
import { computed, ref, watch, watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import { temaPeran, type Peran } from '@gosave/shared'
import CangkangPeran from './components/cangkang/CangkangPeran.vue'
import HalamanView from './components/HalamanView.vue'
import PwaToast from './components/PwaToast.vue'
import PusatNotifikasi from './components/notifikasi/PusatNotifikasi.vue'
import TumpukanToast from './components/notifikasi/TumpukanToast.vue'
import SplashScreen from './components/SplashScreen.vue'
import { useNotifikasi } from './stores/notifikasi'
import { useSesi } from './stores/sesi'

const WARNA_AWAL = '#1F52E0' // sama dengan <meta name="theme-color"> di index.html

const route = useRoute()
const sesi = useSesi()
const notif = useNotifikasi()

// Splashscreen tampil setiap aplikasi atau situs dibuka (setiap pemuatan halaman)
const splash = ref(true)

// Pusat notifikasi hidup selama ada peran aktif, dan dibersihkan saat keluar
watch(
  () => sesi.peran,
  (p) => (p ? notif.mulai(p) : notif.berhenti()),
  { immediate: true },
)

// Saat keluar, peran dikosongkan sebelum router sempat pindah ke halaman awal. Kerangka dan warna peran
// terakhir dipertahankan selama itu, supaya layar tidak berkedip ke tampilan tanpa kerangka.
const peranTerakhir = ref<Peran | null>(null)
watch(
  () => sesi.peran,
  (p) => {
    if (p) peranTerakhir.value = p
  },
  { immediate: true },
)

// Halaman yang butuh peran dibungkus kerangka sesuai peran. Halaman awal, login, dan unduh berdiri sendiri.
const peranTampil = computed<Peran | null>(() => {
  if (route.meta.perluPeran !== true) return sesi.peran
  return sesi.peran ?? peranTerakhir.value
})

// Peran menentukan palet warna seluruh aplikasi lewat atribut data-peran (lihat theme.css)
watchEffect(() => {
  const peran = peranTampil.value
  const akar = document.documentElement
  if (peran) akar.dataset.peran = peran
  else delete akar.dataset.peran
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', peran ? temaPeran[peran].themeColor : WARNA_AWAL)
})
</script>

<template>
  <CangkangPeran v-if="route.meta.perluPeran === true && peranTampil" :peran="peranTampil">
    <HalamanView />
  </CangkangPeran>
  <HalamanView v-else />
  <!-- Tanpa peran (halaman awal, login) belum ada pusat notifikasi, jadi kabar aplikasi tampil lewat PwaToast -->
  <PwaToast v-if="!sesi.peran" />
  <template v-else>
    <PusatNotifikasi />
    <TumpukanToast />
  </template>
  <Transition name="splash-keluar">
    <SplashScreen v-if="splash" @selesai="splash = false" />
  </Transition>
</template>
