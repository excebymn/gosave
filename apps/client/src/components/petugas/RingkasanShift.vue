<script setup lang="ts">
import { computed, ref } from 'vue'
import { ringkasanHari, type Transaksi } from '@gosave/shared'
import AngkaNaik from '../AngkaNaik.vue'
import Ikon from '../Ikon.vue'
import Muncul from '../Muncul.vue'

// Ringkasan kerja hari ini. "Hanya saya" menghitung transaksi atas nama petugas yang sedang masuk.
const props = defineProps<{ transaksi: Transaksi[]; hariIni: string; namaSaya: string }>()

const cakupan = ref<'semua' | 'saya'>('semua')
const r = computed(() =>
  ringkasanHari(props.transaksi, props.hariIni, cakupan.value === 'saya' ? props.namaSaya : undefined),
)
</script>

<template>
  <section aria-labelledby="judul-shift">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h2 id="judul-shift" class="text-lg font-extrabold">Hari ini</h2>
      <div role="group" aria-label="Cakupan ringkasan" class="inline-flex rounded-none bg-peran-100 p-1 text-sm font-bold">
        <button
          v-for="c in ([['semua', 'Semua petugas'], ['saya', 'Hanya saya']] as const)"
          :key="c[0]"
          type="button"
          :aria-pressed="cakupan === c[0]"
          class="rounded-none px-3.5 py-1 transition-all duration-200"
          :class="cakupan === c[0] ? 'bg-permukaan text-peran-700 shadow-sm' : 'text-redup hover:text-peran-700'"
          @click="cakupan = c[0]"
        >
          {{ c[1] }}
        </button>
      </div>
    </div>

    <div class="mt-3 grid gap-3 sm:grid-cols-3">
      <Muncul class="h-full">
        <div class="kartu kartu-angkat h-full">
          <p class="flex items-center gap-1.5 text-sm text-redup"><Ikon nama="panahAtas" :ukuran="16" class="text-setor-700" />Setoran</p>
          <p class="mt-1 text-2xl font-extrabold text-setor-700"><AngkaNaik :nilai="r.setor" /></p>
        </div>
      </Muncul>
      <Muncul :tunda="80" class="h-full">
        <div class="kartu kartu-angkat h-full">
          <p class="flex items-center gap-1.5 text-sm text-redup"><Ikon nama="panahBawah" :ukuran="16" class="text-tarik-700" />Penarikan</p>
          <p class="mt-1 text-2xl font-extrabold text-tarik-700"><AngkaNaik :nilai="r.tarik" /></p>
        </div>
      </Muncul>
      <Muncul :tunda="160" class="h-full">
        <div class="rounded-kartu bg-peran-800 p-5 text-white border border-tinta h-full">
          <p class="flex items-center gap-1.5 text-sm text-peran-100"><Ikon nama="transaksi" :ukuran="16" />Transaksi</p>
          <p class="mt-1 text-2xl font-extrabold"><AngkaNaik :nilai="r.jumlah" :format="(n) => String(n)" :durasi="600" /></p>
        </div>
      </Muncul>
    </div>
  </section>
</template>
