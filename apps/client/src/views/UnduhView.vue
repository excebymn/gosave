<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { brand, formatTanggal } from '@gosave/shared'
import LogoGoSave from '../components/LogoGoSave.vue'
import { DOWNLOADS, LATEST_RELEASE_API, RELEASES_PAGE } from '../config/downloads'
import { deteksiPlatform, type Platform } from '../config/platform'
import { bisaDipasang, pasangAplikasi } from '../pwa'

const platform = deteksiPlatform()

const daftar: Array<{ id: Platform; nama: string; berkas: string; catatan: string; langkah?: string[] }> = [
  {
    id: 'android',
    nama: 'Android',
    berkas: 'gosave-android.apk',
    catatan:
      'Belum ada di Play Store, jadi dipasang manual. Atau lewati semuanya: buka alamat web GoSave di Chrome, lalu pilih “Instal aplikasi”.',
    langkah: [
      'Unduh berkasnya, lalu buka dari notifikasi unduhan atau aplikasi Berkas.',
      'Bila diminta, izinkan pemasangan aplikasi tidak dikenal untuk browser atau aplikasi Berkas yang kamu pakai.',
      'Samsung: bila pemasangan diblokir, matikan Auto Blocker di Pengaturan, Keamanan dan privasi. Nyalakan lagi setelah selesai.',
      'Bila muncul peringatan Play Protect, pilih “Detail lainnya”, lalu “Tetap instal”.',
      'Gagal dengan pesan konflik paket? Hapus GoSave versi lama dulu (cadangkan data Mode Demo lebih dulu), lalu pasang lagi.',
    ],
  },
  {
    id: 'windows',
    nama: 'Windows',
    berkas: 'gosave-windows.exe',
    catatan:
      'Windows mungkin menampilkan peringatan SmartScreen karena aplikasi ini belum bertanda tangan. Pilih “More info”, lalu “Run anyway”.',
  },
  {
    id: 'mac',
    nama: 'macOS',
    berkas: 'gosave-mac.dmg',
    catatan: 'Pertama kali dibuka: klik kanan aplikasinya, pilih Open, lalu Open sekali lagi.',
  },
  {
    id: 'linux',
    nama: 'Linux',
    berkas: 'gosave-linux.AppImage',
    catatan:
      'Beri izin eksekusi dengan chmod +x. Bila muncul galat FUSE, pasang fuse2 (Arch) atau libfuse2 (Debian dan Ubuntu), atau jalankan dengan --appimage-extract-and-run.',
  },
]

const versi = ref<string | null>(null)
const terbit = ref<string | null>(null)

// Versi terbaru hanya pelengkap. Bila gagal (tanpa internet, batas API), tombol unduh tetap berfungsi.
onMounted(async () => {
  const kontrol = new AbortController()
  const batas = window.setTimeout(() => kontrol.abort(), 5000)
  try {
    const r = await fetch(LATEST_RELEASE_API, {
      signal: kontrol.signal,
      headers: { Accept: 'application/vnd.github+json' },
    })
    if (!r.ok) throw new Error(`GitHub membalas ${r.status}`)
    const d = (await r.json()) as { tag_name?: string; published_at?: string }
    versi.value = d.tag_name ?? null
    terbit.value = d.published_at ? formatTanggal(d.published_at.slice(0, 10)) : null
  } catch (e) {
    console.warn('Versi terbaru tidak bisa dimuat', e)
  } finally {
    clearTimeout(batas)
  }
})
</script>

<template>
  <main class="mx-auto flex max-w-3xl flex-col gap-6 px-5 py-8">
    <header class="flex flex-col items-center gap-2 text-center">
      <LogoGoSave />
      <h1 class="mt-2 text-2xl font-extrabold">Unduh {{ brand.name }}</h1>
      <p class="text-redup">Pilih yang sesuai dengan perangkatmu. Semuanya gratis.</p>
      <p v-if="versi" class="text-sm font-bold text-biru-700">
        Versi terbaru {{ versi }}<span v-if="terbit"> · terbit {{ terbit }}</span>
      </p>
    </header>

    <div
      v-if="bisaDipasang"
      class="flex flex-wrap items-center justify-between gap-3 rounded-kartu bg-biru-50 px-5 py-4"
    >
      <p class="text-sm text-biru-700">
        <strong>Tanpa mengunduh berkas:</strong> pasang GoSave langsung dari browser ini, dan tetap bisa dipakai offline.
      </p>
      <button type="button" class="tombol tombol-utama" @click="pasangAplikasi">Pasang GoSave</button>
    </div>

    <ul class="grid gap-4 sm:grid-cols-2">
      <li
        v-for="p in daftar"
        :key="p.id"
        class="flex flex-col gap-3 rounded-kartu bg-permukaan p-5 border border-tinta"
        :class="platform === p.id ? 'ring-2 ring-biru-500' : ''"
      >
        <div class="flex items-center justify-between gap-2">
          <h2 class="text-lg font-extrabold">{{ p.nama }}</h2>
          <span v-if="platform === p.id" class="rounded-none bg-biru-100 px-2 py-0.5 text-xs font-bold text-biru-700">
            Cocok untuk perangkatmu
          </span>
        </div>
        <div class="flex grow flex-col gap-2 text-sm text-redup">
          <p>{{ p.catatan }}</p>
          <ol v-if="p.langkah" class="list-decimal space-y-1 pl-5">
            <li v-for="(langkah, i) in p.langkah" :key="i">{{ langkah }}</li>
          </ol>
        </div>
        <a
          :href="DOWNLOADS[p.id]"
          class="tombol"
          :class="platform === p.id ? 'tombol-utama' : 'tombol-sekunder'"
          :aria-label="`Unduh untuk ${p.nama}, berkas ${p.berkas}`"
        >
          Unduh untuk {{ p.nama }}
        </a>
      </li>
    </ul>

    <p class="text-center text-sm text-redup">
      <a :href="RELEASES_PAGE" class="font-bold text-biru-700 hover:underline">Lihat semua versi</a>
      ·
      <RouterLink to="/" class="font-bold text-biru-700 hover:underline">Pakai langsung di browser</RouterLink>
    </p>
  </main>
</template>
