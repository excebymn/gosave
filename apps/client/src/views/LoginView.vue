<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { pesanGalat } from '@gosave/shared'
import HalftoneImg from '../components/HalftoneImg.vue'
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
  <main class="grid min-h-dvh md:grid-cols-[1fr_1.05fr]">
    <section class="relative hidden flex-col justify-between overflow-hidden bg-biru-600 pt-8 text-latar md:sticky md:top-0 md:flex md:h-dvh">
      <div class="px-10">
        <div class="flex items-center justify-between border-b border-latar/40 pb-3">
          <LogoGoSave terang />
          <p class="label text-latar/70">Admin dan petugas</p>
        </div>
        <h1 class="judul-besar mt-14 text-[clamp(3.5rem,7vw,7rem)]">Selamat<br />datang<br /><span class="text-koin-400">kembali.</span></h1>
      </div>
      <!-- Foto tampil utuh: tinggi mengikuti panel, menempel di dasar -->
      <div class="relative min-h-60 flex-1 overflow-hidden bg-latar">
        <HalftoneImg nama="sukses" peran="petugas" class="absolute right-10 bottom-0 aspect-square h-full max-w-none" />
      </div>
    </section>

    <section class="flex flex-col justify-center px-5 py-8 md:px-14">
      <div class="mb-8 md:hidden"><LogoGoSave /></div>
      <form class="mx-auto flex w-full max-w-md flex-col gap-5" @submit.prevent="kirim">
        <div>
          <p class="label">Mode Online</p>
          <h2 class="mt-3 text-4xl leading-none font-extrabold tracking-[-0.045em]">Masuk</h2>
          <p class="mt-3 text-redup">Untuk admin dan petugas. Akunnya dibuatkan oleh admin sekolah.</p>
        </div>

        <div class="flex flex-col gap-1.5">
          <label for="email" class="label text-tinta">Email</label>
          <input id="email" v-model="email" class="input h-12" type="email" autocomplete="username" required />
        </div>
        <div class="flex flex-col gap-1.5">
          <label for="sandi" class="label text-tinta">Kata sandi</label>
          <input id="sandi" v-model="kataSandi" class="input h-12" type="password" autocomplete="current-password" required />
        </div>

        <p v-if="galat" role="alert" class="border-2 border-galat-700 bg-galat-50 px-4 py-3 text-galat-700">{{ galat }}</p>

        <button type="submit" class="tombol tombol-utama h-12 text-base" :disabled="masuk">{{ masuk ? 'Masuk…' : 'Masuk' }}</button>
        <RouterLink :to="{ name: 'pilih-mode' }" class="text-sm font-bold text-peran-700 hover:underline">← Kembali</RouterLink>
      </form>
    </section>
  </main>
</template>
