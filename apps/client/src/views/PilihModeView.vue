<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { PERAN_INFO, type Peran } from '@gosave/shared'
import HalftoneImg from '../components/HalftoneImg.vue'
import Ikon from '../components/Ikon.vue'
import LogoGoSave from '../components/LogoGoSave.vue'
import Muncul from '../components/Muncul.vue'
import type { NamaIkon } from '../config/ikon'
import { pingServer, supabaseTersedia, tamuOnlineAktif } from '../online/client'
import { useSesi } from '../stores/sesi'

const route = useRoute()
const router = useRouter()
const sesi = useSesi()

const daftarPeran: Peran[] = ['admin', 'petugas', 'tamu']
const IKON_PERAN: Record<Peran, NamaIkon> = { admin: 'grafik', petugas: 'transaksi', tamu: 'bintang' }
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
  <main class="relative min-h-dvh overflow-hidden">
    <!-- Latar: gelembung warna tiga peran -->
    <div aria-hidden="true" class="pointer-events-none absolute inset-0 -z-10">
      <span class="absolute -top-16 -left-10 h-56 w-56 rounded-full bg-langit-200/60 blur-3xl animate-melayang"></span>
      <span class="absolute top-1/3 -right-10 h-64 w-64 rounded-full bg-biru-200/50 blur-3xl animate-melayang [animation-delay:-2s]"></span>
      <span class="absolute -bottom-16 left-1/3 h-56 w-56 rounded-full bg-merah-100/70 blur-3xl animate-melayang [animation-delay:-4s]"></span>
    </div>

    <div class="mx-auto grid min-h-dvh max-w-5xl items-center gap-8 px-5 py-10 md:grid-cols-2 md:gap-12">
      <!-- Sambutan -->
      <div class="flex flex-col items-center gap-4 text-center md:items-start md:text-left">
        <Muncul><LogoGoSave /></Muncul>
        <Muncul :tunda="80">
          <h1 class="text-4xl leading-tight font-extrabold text-peran-900 md:text-5xl">
            Nabung jadi
            <span class="relative inline-block text-peran-600">
              gampang
              <svg aria-hidden="true" viewBox="0 0 200 12" preserveAspectRatio="none" class="absolute -bottom-1 left-0 h-2.5 w-full text-koin-400">
                <path d="M3 8 C 50 2, 100 12, 197 4" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" />
              </svg>
            </span>
          </h1>
        </Muncul>
        <Muncul :tunda="160">
          <p class="max-w-sm text-lg text-redup">Catat dan pantau tabungan siswa di bank mini sekolah, dari HP maupun komputer.</p>
        </Muncul>
        <HalftoneImg nama="pilih-mode" peran="petugas" class="mt-2 aspect-square w-40 md:w-full md:max-w-sm" />
      </div>

      <!-- Pilihan -->
      <div class="flex flex-col gap-4">
        <section v-if="langkah === 'cek'" class="kartu p-6!" aria-live="polite">
          <p class="flex items-center gap-3 text-redup">
            <span class="h-5 w-5 animate-spin rounded-full border-2 border-peran-200 border-t-peran-600" aria-hidden="true"></span>
            Menghubungi server…
          </p>
        </section>

        <template v-else-if="langkah === 'mode'">
          <Muncul class="kartu p-6!">
            <h2 class="flex items-center gap-2 text-xl font-extrabold"><Ikon nama="koin" class="text-peran-600" />Mode Online</h2>
            <p class="mt-1 text-sm text-redup">
              Data tersimpan di server dan dipakai bersama oleh semua perangkat sekolah. Butuh internet.
            </p>
            <div class="mt-4 flex flex-col gap-3">
              <RouterLink :to="{ name: 'login' }" class="tombol tombol-utama">Masuk (admin atau petugas)</RouterLink>
              <button v-if="tamuOnlineAktif" type="button" class="tombol tombol-sekunder" @click="masukTamuOnline">
                Lihat sebagai tamu
              </button>
            </div>
          </Muncul>

          <Muncul :tunda="100" class="kartu p-6!">
            <h2 class="flex items-center gap-2 text-xl font-extrabold"><Ikon nama="unduh" class="text-peran-600" />Mode Demo</h2>
            <p class="mt-1 text-sm text-redup">Untuk mencoba tanpa akun. Data hanya ada di perangkat ini.</p>
            <button type="button" class="tombol tombol-sekunder mt-4" @click="langkah = 'demo'">Coba Mode Demo</button>
          </Muncul>
        </template>

        <section v-else aria-labelledby="judul-peran">
          <h2 id="judul-peran" class="text-xl font-extrabold">Mau masuk sebagai siapa?</h2>
          <p class="mt-1 text-sm text-redup">Ini Mode Demo. Data tersimpan di perangkat ini dan tidak perlu akun.</p>

          <ul class="mt-5 flex flex-col gap-3">
            <li v-for="(p, i) in daftarPeran" :key="p">
              <Muncul :tunda="i * 90">
                <!-- data-peran di sini memberi tiap kartu warna perannya sendiri -->
                <button
                  type="button"
                  :data-peran="p"
                  class="group flex w-full items-center gap-4 rounded-kartu border-2 border-transparent bg-permukaan p-4 text-left shadow-kartu transition-all duration-200 hover:-translate-y-0.5 hover:border-peran-400 hover:shadow-angkat active:scale-[0.99]"
                  @click="masukDemo(p)"
                >
                  <span
                    class="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-peran-100 text-peran-700 transition-colors duration-200 group-hover:bg-peran-600 group-hover:text-white"
                  >
                    <Ikon :nama="IKON_PERAN[p]" :ukuran="24" />
                  </span>
                  <span class="min-w-0 flex-1">
                    <span class="block text-lg font-extrabold">{{ PERAN_INFO[p].label }}</span>
                    <span class="block text-sm text-redup">{{ PERAN_INFO[p].deskripsi }}</span>
                  </span>
                  <Ikon nama="kembali" class="shrink-0 rotate-180 text-redup transition-transform duration-200 group-hover:translate-x-1 group-hover:text-peran-600" />
                </button>
              </Muncul>
            </li>
          </ul>

          <button
            v-if="supabaseTersedia"
            type="button"
            class="mt-4 text-sm font-bold text-peran-700 hover:underline"
            @click="kembaliKePilihanMode"
          >
            ← Kembali ke pilihan mode
          </button>
        </section>

        <p v-if="web && langkah !== 'cek'" class="text-center text-sm text-redup md:text-left">
          Mau pakai di HP atau komputer?
          <RouterLink :to="{ name: 'unduh' }" class="font-bold text-peran-700 hover:underline">Unduh aplikasinya</RouterLink>
        </p>
      </div>
    </div>
  </main>
</template>
