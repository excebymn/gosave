<script setup lang="ts">
import { useRouter } from 'vue-router'
import { PERAN_INFO, brand, type Peran } from '@gosave/shared'
import LogoGoSave from '../components/LogoGoSave.vue'
import { useSesi } from '../stores/sesi'

const router = useRouter()
const sesi = useSesi()
const daftarPeran: Peran[] = ['admin', 'petugas', 'tamu']
const web = import.meta.env.MODE !== 'native' // di aplikasi Android dan desktop, tautan unduh tidak perlu

function masuk(p: Peran) {
  sesi.pilihPeran(p)
  router.push({ name: 'dashboard' })
}
</script>

<template>
  <main class="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-8 px-5 py-10">
    <div class="flex flex-col items-center gap-2 text-center">
      <LogoGoSave />
      <p class="text-redup">{{ brand.tagline }}</p>
    </div>

    <section class="rounded-kartu bg-permukaan p-6 shadow-kartu">
      <h1 class="text-xl font-extrabold">Mau masuk sebagai siapa?</h1>
      <p class="mt-1 text-sm text-redup">
        Ini Mode Demo. Data tersimpan di perangkat ini dan tidak perlu akun.
      </p>

      <ul class="mt-5 flex flex-col gap-3">
        <li v-for="p in daftarPeran" :key="p">
          <button
            type="button"
            class="w-full rounded-kontrol border border-garis px-4 py-3 text-left transition-colors hover:border-biru-300 hover:bg-biru-50"
            @click="masuk(p)"
          >
            <span class="block font-bold">{{ PERAN_INFO[p].label }}</span>
            <span class="block text-sm text-redup">{{ PERAN_INFO[p].deskripsi }}</span>
          </button>
        </li>
      </ul>
    </section>

    <p v-if="web" class="text-center text-sm text-redup">
      Mau pakai di HP atau komputer?
      <RouterLink :to="{ name: 'unduh' }" class="font-bold text-biru-700 hover:underline">Unduh aplikasinya</RouterLink>
    </p>
  </main>
</template>
