<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { copy } from '@gosave/shared'
import LogoGoSave from '../components/LogoGoSave.vue'
import { pingServer } from '../online/client'

const router = useRouter()
const mencoba = ref(false)
const masihGagal = ref(false)

// Coba lagi hanya saat ditekan, tidak berulang sendiri. Alasan teknis hanya masuk konsol.
async function cobaLagi() {
  mencoba.value = true
  masihGagal.value = false
  const ok = await pingServer()
  mencoba.value = false
  if (ok) router.replace({ name: 'pilih-mode' })
  else masihGagal.value = true
}

function lanjutDemo() {
  router.push({ name: 'pilih-mode', query: { mode: 'demo' } })
}
</script>

<template>
  <main class="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-8 px-5 py-10">
    <div class="flex flex-col items-center gap-2 text-center">
      <LogoGoSave />
    </div>

    <section class="flex flex-col gap-4 rounded-kartu bg-permukaan p-6 border border-tinta">
      <h1 class="text-xl font-extrabold">{{ copy.tidakTerhubung.judul }}</h1>
      <p class="text-redup">{{ copy.tidakTerhubung.isi }}</p>
      <p v-if="masihGagal" role="status" class="rounded-kontrol bg-galat-50 px-4 py-3 text-sm text-galat-700">
        Masih belum bisa terhubung.
      </p>
      <div class="flex flex-col gap-3">
        <button type="button" class="tombol tombol-utama" :disabled="mencoba" @click="cobaLagi">
          {{ mencoba ? 'Menghubungi…' : copy.tidakTerhubung.coba }}
        </button>
        <button type="button" class="tombol tombol-sekunder" @click="lanjutDemo">{{ copy.tidakTerhubung.demo }}</button>
      </div>
    </section>
  </main>
</template>
