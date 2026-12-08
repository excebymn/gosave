<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  aktivitasTerbaru,
  pesanGalat,
  setoranPekanIni,
  susunKelas,
  susunPapan,
  tanggalLokal,
  type Nasabah,
  type Transaksi,
} from '@gosave/shared'
import AktivitasTerbaru from '../../components/tamu/AktivitasTerbaru.vue'
import GaleriLencana from '../../components/tamu/GaleriLencana.vue'
import HeroTamu from '../../components/tamu/HeroTamu.vue'
import KuisHarian from '../../components/tamu/KuisHarian.vue'
import PapanPenabung from '../../components/tamu/PapanPenabung.vue'
import SimulasiTabungan from '../../components/tamu/SimulasiTabungan.vue'
import TargetSekolah from '../../components/tamu/TargetSekolah.vue'
import TipsMenabung from '../../components/tamu/TipsMenabung.vue'
import Muncul from '../../components/Muncul.vue'
import { TARGET_SEKOLAH } from '../../config/tamu'
import { getFitur, getRepo } from '../../repo'

// Beranda Tamu: etalase yang ramah dan penuh gerak. Semua angka dihitung dari data yang sama dengan
// halaman lain; nama siswa selalu lewat namaPublik (di packages/shared/src/tamu.ts).
const nasabah = ref<Nasabah[]>([])
const transaksi = ref<Transaksi[]>([])
const total = ref(0)
// Target dari Admin; bila belum ada (atau gagal dimuat) dipakai nilai bawaan di config/tamu.ts
const target = ref<{ nama: string; nominal: number; tenggat: string | null }>({ ...TARGET_SEKOLAH })
const memuat = ref(true)
const galat = ref('')

onMounted(async () => {
  try {
    const repo = getRepo()
    const [n, t, r] = await Promise.all([repo.listNasabah(), repo.listTransaksi({}), repo.ringkasan()])
    nasabah.value = n
    transaksi.value = t
    total.value = r.saldo
    try {
      const tg = await getFitur().targetSekolah()
      if (tg) target.value = { nama: tg.nama, nominal: tg.nominal, tenggat: tg.tenggat }
    } catch {
      // fitur target belum tersedia: tetap pakai nilai bawaan
    }
  } catch (e) {
    galat.value = pesanGalat(e)
  } finally {
    memuat.value = false
  }
})

const papan = computed(() => susunPapan(nasabah.value, transaksi.value))
const kelas = computed(() => susunKelas(nasabah.value, transaksi.value))
const aktivitas = computed(() => aktivitasTerbaru(nasabah.value, transaksi.value, 6))
const pekanIni = computed(() => setoranPekanIni(transaksi.value, tanggalLokal()))

function keSimulasi() {
  const kurangiGerak = matchMedia('(prefers-reduced-motion: reduce)').matches
  document.getElementById('simulasi')?.scrollIntoView({ behavior: kurangiGerak ? 'auto' : 'smooth', block: 'start' })
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <p v-if="galat" role="alert" class="rounded-kontrol bg-galat-50 px-4 py-3 text-galat-700">{{ galat }}</p>

    <div v-if="memuat" class="flex flex-col gap-6" aria-busy="true" aria-label="Memuat">
      <div class="rangka h-72"></div>
      <div class="rangka h-32 rounded-kartu"></div>
      <div class="rangka h-64 rounded-kartu"></div>
    </div>

    <template v-else>
      <HeroTamu :total="total" :penabung="papan.length" :pekan-ini="pekanIni" @simulasi="keSimulasi" />

      <Muncul>
        <TargetSekolah
          :nama="target.nama"
          :total="total"
          :target="target.nominal"
          :tenggat="target.tenggat"
        />
      </Muncul>

      <div class="grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
        <Muncul><PapanPenabung :papan="papan" :kelas="kelas" /></Muncul>
        <Muncul :tunda="120"><AktivitasTerbaru :daftar="aktivitas" /></Muncul>
      </div>

      <GaleriLencana :papan="papan" />

      <Muncul><SimulasiTabungan id="simulasi" class="scroll-mt-6" /></Muncul>

      <div class="grid items-start gap-6 md:grid-cols-2">
        <Muncul><KuisHarian /></Muncul>
        <Muncul :tunda="120"><TipsMenabung /></Muncul>
      </div>
    </template>
  </div>
</template>
