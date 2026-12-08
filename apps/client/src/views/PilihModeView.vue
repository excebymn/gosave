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
  <main class="grid min-h-dvh md:grid-cols-[1.1fr_1fr]">
    <!-- Kiri: poster biru solid dengan foto halftone di panel krem -->
    <section class="relative flex flex-col justify-between gap-8 overflow-hidden bg-biru-600 pt-5 text-latar md:sticky md:top-0 md:h-dvh md:pt-8">
      <div class="px-5 md:px-10">
        <div class="flex items-center justify-between gap-4 border-b border-latar/40 pb-3">
          <LogoGoSave terang />
          <p class="label text-right text-latar/70">Bank mini sekolah</p>
        </div>
        <Muncul :tunda="60">
          <h1 class="judul-besar mt-8 text-[clamp(3.2rem,14vw,5.5rem)] md:mt-14 md:text-[clamp(4rem,7.2vw,7.5rem)]">
            Nabung<br />jadi<br /><span class="text-koin-400">gampang.</span>
          </h1>
        </Muncul>
        <Muncul :tunda="140">
          <p class="mt-5 max-w-sm text-lg leading-snug text-latar/85">Catat dan pantau tabungan siswa di bank mini sekolah, dari HP maupun komputer.</p>
        </Muncul>
      </div>

      <!-- Foto selalu tampil utuh (kepala sampai tangan), tinggi mengikuti panel dan menempel di dasar -->
      <div class="relative h-60 overflow-hidden bg-latar md:h-auto md:min-h-60 md:flex-1">
        <HalftoneImg nama="pilih-mode" peran="petugas" class="absolute bottom-0 left-1/2 aspect-square h-full max-w-none -translate-x-1/2 md:right-10 md:left-auto md:translate-x-0" />
      </div>
    </section>

    <!-- Kanan: pilihan -->
    <section class="flex flex-col justify-center gap-8 px-5 py-8 md:px-12 md:py-12">
      <div v-if="langkah === 'cek'" class="bagian" aria-live="polite">
        <p class="flex items-center gap-3 pt-3 text-redup">
          <span class="h-5 w-5 animate-spin rounded-full border-2 border-peran-200 border-t-peran-600" aria-hidden="true"></span>
          Menghubungi server…
        </p>
      </div>

      <template v-else-if="langkah === 'mode'">
        <div>
          <p class="label">Langkah 1 dari 2</p>
          <h2 class="mt-3 text-3xl leading-none font-extrabold tracking-[-0.04em] md:text-4xl">Mau pakai yang mana?</h2>
        </div>
        <ul class="border-t-[3px] border-tinta">
          <li>
            <Muncul class="border-b border-tinta py-5">
              <div class="flex items-baseline gap-4">
                <span class="angka text-sm text-redup">A</span>
                <div class="min-w-0 flex-1">
                  <h3 class="flex items-center gap-2 text-2xl font-extrabold"><Ikon nama="koin" class="text-peran-600" saat-terlihat />Mode Online</h3>
                  <p class="mt-1 text-redup">Data tersimpan di server dan dipakai bersama oleh semua perangkat sekolah. Butuh internet.</p>
                  <div class="mt-4 flex flex-wrap gap-3">
                    <RouterLink :to="{ name: 'login' }" class="tombol tombol-utama">Masuk (admin atau petugas)</RouterLink>
                    <button v-if="tamuOnlineAktif" type="button" class="tombol tombol-sekunder" @click="masukTamuOnline">Lihat sebagai tamu</button>
                  </div>
                </div>
              </div>
            </Muncul>
          </li>
          <li>
            <Muncul :tunda="100" class="border-b border-tinta py-5">
              <div class="flex items-baseline gap-4">
                <span class="angka text-sm text-redup">B</span>
                <div class="min-w-0 flex-1">
                  <h3 class="flex items-center gap-2 text-2xl font-extrabold"><Ikon nama="unduh" class="text-peran-600" saat-terlihat />Mode Demo</h3>
                  <p class="mt-1 text-redup">Untuk mencoba tanpa akun. Data hanya ada di perangkat ini.</p>
                  <button type="button" class="tombol tombol-sekunder mt-4" @click="langkah = 'demo'">Coba Mode Demo</button>
                </div>
              </div>
            </Muncul>
          </li>
        </ul>
      </template>

      <section v-else aria-labelledby="judul-peran">
        <p class="label">{{ supabaseTersedia ? 'Langkah 2 dari 2 · Mode Demo' : 'Mode Demo' }}</p>
        <h2 id="judul-peran" class="mt-3 text-3xl leading-none font-extrabold tracking-[-0.04em] md:text-4xl">Mau masuk sebagai siapa?</h2>
        <p class="mt-3 max-w-md text-redup">Data tersimpan di perangkat ini dan tidak perlu akun.</p>

        <ul class="mt-6 border-t-[3px] border-tinta">
          <li v-for="(p, i) in daftarPeran" :key="p">
            <Muncul :tunda="i * 90">
              <!-- data-peran di sini memberi tiap baris warna perannya sendiri -->
              <button
                type="button"
                :data-peran="p"
                class="group grid w-full grid-cols-[2.5rem_1fr_auto] items-center gap-3 border-b border-tinta px-1 py-5 text-left transition-colors duration-150 hover:bg-peran-600 hover:px-4 hover:text-white focus-visible:bg-peran-600 focus-visible:px-4 focus-visible:text-white"
                @click="masukDemo(p)"
              >
                <span class="angka text-sm text-redup group-hover:text-white/80 group-focus-visible:text-white/80">0{{ i + 1 }}</span>
                <span class="min-w-0">
                  <span class="block text-3xl leading-none font-extrabold tracking-[-0.04em]">{{ PERAN_INFO[p].label }}</span>
                  <span class="mt-1.5 block text-sm text-redup group-hover:text-white/85 group-focus-visible:text-white/85">{{ PERAN_INFO[p].deskripsi }}</span>
                </span>
                <span class="grid h-10 w-10 place-items-center border-2 border-current"><Ikon nama="panahKanan" :ukuran="20" :tebal="2.6" /></span>
              </button>
            </Muncul>
          </li>
        </ul>

        <button v-if="supabaseTersedia" type="button" class="mt-4 text-sm font-bold text-peran-700 hover:underline" @click="kembaliKePilihanMode">
          ← Kembali ke pilihan mode
        </button>
      </section>

      <p v-if="web && langkah !== 'cek'" class="text-sm text-redup">
        Mau pakai di HP atau komputer?
        <RouterLink :to="{ name: 'unduh' }" class="font-bold text-peran-700 underline">Unduh aplikasinya</RouterLink>
      </p>
    </section>
  </main>
</template>
