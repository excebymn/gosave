<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { pesanGalat } from '@gosave/shared'
import LogoGoSave from '../components/LogoGoSave.vue'
import { useSesi } from '../stores/sesi'

const router = useRouter()
const sesi = useSesi()

const email = ref('')
const kataSandi = ref('')
const galat = ref('')
const masuk = ref(false)

async function kirim() {
  galat.value = ''
  masuk.value = true
  try {
    await sesi.masukOnline(email.value, kataSandi.value)
    kataSandi.value = ''
    router.push({ name: 'dashboard' })
  } catch (e) {
    galat.value = pesanGalat(e)
  } finally {
    masuk.value = false
  }
}
</script>

<template>
  <main class="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-8 px-5 py-10">
    <div class="flex flex-col items-center gap-2 text-center">
      <LogoGoSave />
    </div>

    <form class="flex flex-col gap-4 rounded-kartu bg-permukaan p-6 shadow-kartu" @submit.prevent="kirim">
      <div>
        <h1 class="text-xl font-extrabold">Masuk</h1>
        <p class="mt-1 text-sm text-redup">Untuk admin dan petugas. Akunnya dibuatkan oleh admin sekolah.</p>
      </div>

      <div class="flex flex-col gap-1">
        <label for="email" class="text-sm font-bold">Email</label>
        <input id="email" v-model="email" class="input" type="email" autocomplete="username" required />
      </div>
      <div class="flex flex-col gap-1">
        <label for="sandi" class="text-sm font-bold">Kata sandi</label>
        <input id="sandi" v-model="kataSandi" class="input" type="password" autocomplete="current-password" required />
      </div>

      <p v-if="galat" role="alert" class="rounded-kontrol bg-galat-50 px-4 py-3 text-galat-700">{{ galat }}</p>

      <button type="submit" class="tombol tombol-utama" :disabled="masuk">{{ masuk ? 'Masuk…' : 'Masuk' }}</button>
      <RouterLink :to="{ name: 'pilih-mode' }" class="text-center text-sm font-bold text-peran-700 hover:underline">
        ← Kembali
      </RouterLink>
    </form>
  </main>
</template>
