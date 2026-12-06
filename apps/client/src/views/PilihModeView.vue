<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { PERAN_INFO, brand, type Peran } from '@gosave/shared'
import LogoGoSave from '../components/LogoGoSave.vue'
import { pingServer, supabaseTersedia, tamuOnlineAktif } from '../online/client'
import { useSesi } from '../stores/sesi'

const route = useRoute()
const router = useRouter()
const sesi = useSesi()

const daftarPeran: Peran[] = ['admin', 'petugas', 'tamu']
const web = import.meta.env.MODE !== 'native' // di aplikasi Android dan desktop, tautan unduh tidak perlu

// cek   : sedang menghubungi server
// mode  : memilih Online atau Demo (hanya bila Supabase dikonfigurasi dan server terjangkau)
// demo  : memilih peran untuk Mode Demo
type Langkah = 'cek' | 'mode' | 'demo'
const langkah = ref<Langkah>(supabaseTersedia && route.query.mode !== 'demo' ? 'cek' : 'demo')

async function cek() {
  langkah.value = 'cek'
  if (await pingServer()) langkah.value = 'mode'
  else router.replace({ name: 'tidak-terhubung' })
}

function kembaliKePilihanMode() {
  router.replace({ name: 'pilih-mode' }) // membuang ?mode=demo dari alamat
  cek()
}

onMounted(() => {
  if (langkah.value === 'cek') cek()
})

function masukDemo(p: Peran) {
  sesi.pilihPeran(p)
  router.push({ name: 'dashboard' })
}

function masukTamuOnline() {
  sesi.masukTamuOnline()
  router.push({ name: 'dashboard' })
}
</script>

<template>
  <main class="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-8 px-5 py-10">
    <div class="flex flex-col items-center gap-2 text-center">
      <LogoGoSave />
      <p class="text-redup">{{ brand.tagline }}</p>
    </div>

    <section v-if="langkah === 'cek'" class="rounded-kartu bg-permukaan p-6 shadow-kartu" aria-live="polite">
      <p class="text-redup">Menghubungi server…</p>
    </section>

    <section v-else-if="langkah === 'mode'" class="flex flex-col gap-4">
      <div class="rounded-kartu bg-permukaan p-6 shadow-kartu">
        <h1 class="text-xl font-extrabold">Mode Online</h1>
        <p class="mt-1 text-sm text-redup">
          Data tersimpan di server dan dipakai bersama oleh semua perangkat sekolah. Butuh internet.
        </p>
        <div class="mt-4 flex flex-col gap-3">
          <RouterLink :to="{ name: 'login' }" class="tombol tombol-utama">Masuk (admin atau petugas)</RouterLink>
          <button v-if="tamuOnlineAktif" type="button" class="tombol tombol-sekunder" @click="masukTamuOnline">
            Lihat sebagai tamu
          </button>
        </div>
      </div>

      <div class="rounded-kartu bg-permukaan p-6 shadow-kartu">
        <h2 class="text-xl font-extrabold">Mode Demo</h2>
        <p class="mt-1 text-sm text-redup">Untuk mencoba tanpa akun. Data hanya ada di perangkat ini.</p>
        <button type="button" class="tombol tombol-sekunder mt-4" @click="langkah = 'demo'">Coba Mode Demo</button>
      </div>
    </section>

    <section v-else class="rounded-kartu bg-permukaan p-6 shadow-kartu">
      <h1 class="text-xl font-extrabold">Mau masuk sebagai siapa?</h1>
      <p class="mt-1 text-sm text-redup">Ini Mode Demo. Data tersimpan di perangkat ini dan tidak perlu akun.</p>

      <ul class="mt-5 flex flex-col gap-3">
        <li v-for="p in daftarPeran" :key="p">
          <button
            type="button"
            class="w-full rounded-kontrol border border-garis px-4 py-3 text-left transition-colors hover:border-biru-300 hover:bg-biru-50"
            @click="masukDemo(p)"
          >
            <span class="block font-bold">{{ PERAN_INFO[p].label }}</span>
            <span class="block text-sm text-redup">{{ PERAN_INFO[p].deskripsi }}</span>
          </button>
        </li>
      </ul>

      <button
        v-if="supabaseTersedia"
        type="button"
        class="mt-4 text-sm font-bold text-biru-700 hover:underline"
        @click="kembaliKePilihanMode"
      >
        ← Kembali ke pilihan mode
      </button>
    </section>

    <p v-if="web && langkah !== 'cek'" class="text-center text-sm text-redup">
      Mau pakai di HP atau komputer?
      <RouterLink :to="{ name: 'unduh' }" class="font-bold text-biru-700 hover:underline">Unduh aplikasinya</RouterLink>
    </p>
  </main>
</template>
