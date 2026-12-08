<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { formatTanggal, pesanGalat, tanggalLokal, type Pengumuman } from '@gosave/shared'
import Ikon from '../components/Ikon.vue'
import Muncul from '../components/Muncul.vue'
import TombolKonfirmasi from '../components/TombolKonfirmasi.vue'
import { getFitur } from '../repo'

// Pengumuman dibuat Admin dan tampil sebagai banner di beranda Tamu dan Petugas.
const fitur = getFitur()
const hariIni = tanggalLokal()
const daftar = ref<Pengumuman[]>([])
const memuat = ref(true)
const galat = ref('')
const info = ref('')
const menyimpan = ref(false)

const idUbah = ref<string | null>(null)
const judul = ref('')
const isi = ref('')
const sampai = ref('')
const aktif = ref(true)

async function muat() {
  try {
    daftar.value = await fitur.semuaPengumuman()
    galat.value = ''
  } catch (e) {
    galat.value = pesanGalat(e)
  } finally {
    memuat.value = false
  }
}
onMounted(muat)

const status = (p: Pengumuman) => (!p.aktif ? 'Dimatikan' : p.tampil_sampai && p.tampil_sampai < hariIni ? 'Sudah lewat' : 'Tayang')

function reset() {
  idUbah.value = null
  judul.value = ''
  isi.value = ''
  sampai.value = ''
  aktif.value = true
}
function ubah(p: Pengumuman) {
  idUbah.value = p.id
  judul.value = p.judul
  isi.value = p.isi
  sampai.value = p.tampil_sampai ?? ''
  aktif.value = p.aktif
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

async function kerjakan(f: () => Promise<unknown>, pesan: string) {
  menyimpan.value = true
  galat.value = ''
  try {
    await f()
    info.value = pesan
    await muat()
  } catch (e) {
    galat.value = pesanGalat(e)
  } finally {
    menyimpan.value = false
  }
}

const simpan = () =>
  kerjakan(async () => {
    await fitur.simpanPengumuman({ id: idUbah.value ?? undefined, judul: judul.value, isi: isi.value, tampil_sampai: sampai.value || null, aktif: aktif.value })
    reset()
  }, 'Pengumuman disimpan.')
const hidupMati = (p: Pengumuman) =>
  kerjakan(() => fitur.simpanPengumuman({ id: p.id, judul: p.judul, isi: p.isi, tampil_sampai: p.tampil_sampai, aktif: !p.aktif }), p.aktif ? 'Pengumuman dimatikan.' : 'Pengumuman dinyalakan.')
const hapus = (p: Pengumuman) => kerjakan(() => fitur.hapusPengumuman(p.id), 'Pengumuman dihapus.')
const sisa = computed(() => 500 - isi.value.length)
</script>

<template>
  <div class="grid items-start gap-6 lg:grid-cols-[2fr_3fr]">
    <Muncul>
      <form class="kartu flex flex-col gap-3" @submit.prevent="simpan">
        <h2 class="flex items-center gap-2 text-lg font-extrabold"><Ikon nama="lonceng" class="text-peran-600" saat-terlihat />{{ idUbah ? 'Ubah pengumuman' : 'Pengumuman baru' }}</h2>
        <label class="flex flex-col gap-1 font-bold">Judul
          <input v-model="judul" class="input font-normal" maxlength="120" required />
        </label>
        <label class="flex flex-col gap-1 font-bold">Isi
          <textarea v-model="isi" class="input min-h-28 font-normal" maxlength="500" required></textarea>
          <span class="text-sm font-normal text-redup">Sisa {{ sisa }} karakter</span>
        </label>
        <label class="flex flex-col gap-1 font-bold">Tayang sampai (opsional)
          <input v-model="sampai" type="date" :min="hariIni" class="input font-normal" />
        </label>
        <label class="flex items-center gap-2 font-bold"><input v-model="aktif" type="checkbox" class="h-5 w-5 accent-peran-600" />Tayang sekarang</label>
        <p v-if="galat" role="alert" class="rounded-kontrol bg-galat-50 px-3 py-2 text-galat-700">{{ galat }}</p>
        <p v-else-if="info" role="status" class="rounded-kontrol bg-setor-50 px-3 py-2 text-setor-700">{{ info }}</p>
        <div class="flex gap-2">
          <button type="submit" class="tombol tombol-utama" :disabled="menyimpan">{{ idUbah ? 'Simpan perubahan' : 'Terbitkan' }}</button>
          <button v-if="idUbah" type="button" class="tombol tombol-sekunder" @click="reset">Batal</button>
        </div>
      </form>
    </Muncul>

    <Muncul :tunda="100">
      <section class="kartu" aria-labelledby="judul-daftar">
        <h2 id="judul-daftar" class="text-lg font-extrabold">Semua pengumuman</h2>
        <div v-if="memuat" class="rangka mt-3 h-24"></div>
        <p v-else-if="!daftar.length" class="mt-3 text-redup">Belum ada pengumuman. Yang kamu terbitkan tampil di beranda Tamu dan Petugas.</p>
        <TransitionGroup v-else name="daftar" tag="ul" class="mt-3 flex flex-col gap-3">
          <li v-for="p in daftar" :key="p.id" class="rounded-kontrol border border-tinta p-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <p class="font-extrabold">{{ p.judul }}</p>
              <span class="lencana" :class="status(p) === 'Tayang' ? 'bg-setor-50 text-setor-700' : 'bg-latar text-redup'">{{ status(p) }}</span>
            </div>
            <p class="mt-1 text-sm break-words text-redup">{{ p.isi }}</p>
            <p v-if="p.tampil_sampai" class="mt-1 text-xs text-redup">Sampai {{ formatTanggal(p.tampil_sampai) }}</p>
            <div class="mt-2 flex flex-wrap gap-2">
              <button type="button" class="tombol tombol-kecil tombol-sekunder" :disabled="menyimpan" @click="ubah(p)">Ubah</button>
              <button type="button" class="tombol tombol-kecil tombol-sekunder" :disabled="menyimpan" @click="hidupMati(p)">{{ p.aktif ? 'Matikan' : 'Nyalakan' }}</button>
              <TombolKonfirmasi label="Hapus" kecil :disabled="menyimpan" @konfirmasi="hapus(p)" />
            </div>
          </li>
        </TransitionGroup>
      </section>
    </Muncul>
  </div>
</template>
