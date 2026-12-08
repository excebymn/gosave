<script setup lang="ts">
import { computed, ref } from 'vue'
import { hitungProyeksi, rupiah, type Frekuensi } from '@gosave/shared'
import { PEMBANDING } from '../../config/tamu'
import AngkaNaik from '../AngkaNaik.vue'
import Ikon from '../Ikon.vue'

const nominal = ref(5000)
const frekuensi = ref<Frekuensi>('hari-sekolah')
const bulan = ref(6)

const hasil = computed(() => hitungProyeksi(nominal.value, frekuensi.value, bulan.value))
const tertinggi = computed(() => Math.max(1, hasil.value.total))
const terjangkau = computed(() => PEMBANDING.filter((p) => hasil.value.total >= p.harga))
const berikutnya = computed(() => PEMBANDING.find((p) => hasil.value.total < p.harga))
</script>

<template>
  <section class="kartu" aria-labelledby="judul-simulasi">
    <h2 id="judul-simulasi" class="flex items-center gap-2 text-lg font-extrabold">
      <Ikon nama="koin" class="text-peran-600" saat-terlihat />
      Simulasi: kalau kamu menabung…
    </h2>

    <div class="mt-4 grid gap-6 md:grid-cols-2">
      <div class="flex flex-col gap-5">
        <div>
          <label for="sim-nominal" class="flex items-baseline justify-between font-bold">
            Sekali menabung
            <output class="text-xl font-extrabold text-peran-700">{{ rupiah(nominal) }}</output>
          </label>
          <input id="sim-nominal" v-model.number="nominal" type="range" min="1000" max="20000" step="1000" class="mt-2 w-full accent-peran-600" />
        </div>

        <fieldset>
          <legend class="font-bold">Seberapa sering</legend>
          <div class="mt-2 inline-flex rounded-none bg-peran-100 p-1 text-sm font-bold">
            <label
              v-for="f in ([['hari-sekolah', 'Tiap hari sekolah'], ['pekan', 'Tiap pekan']] as const)"
              :key="f[0]"
              class="cursor-pointer rounded-none px-4 py-1.5 transition-all duration-200 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-peran-500"
              :class="frekuensi === f[0] ? 'bg-permukaan text-peran-700 shadow-sm' : 'text-redup'"
            >
              <input v-model="frekuensi" type="radio" name="sim-frekuensi" :value="f[0]" class="sr-only" />
              {{ f[1] }}
            </label>
          </div>
        </fieldset>

        <div>
          <label for="sim-bulan" class="flex items-baseline justify-between font-bold">
            Selama
            <output class="text-xl font-extrabold text-peran-700">{{ bulan }} bulan</output>
          </label>
          <input id="sim-bulan" v-model.number="bulan" type="range" min="1" max="12" step="1" class="mt-2 w-full accent-peran-600" />
        </div>
      </div>

      <div class="border border-tinta bg-peran-50 p-5">
        <p class="text-sm text-redup">Tabunganmu jadi</p>
        <p class="text-4xl font-extrabold text-peran-700"><AngkaNaik :nilai="hasil.total" :durasi="500" /></p>

        <div class="mt-4 flex h-24 items-end gap-1" aria-hidden="true">
          <span
            v-for="(v, i) in hasil.perBulan"
            :key="i"
            class="flex-1 rounded-t-md bg-peran-400 transition-[height] duration-500 ease-out"
            :style="{ height: Math.max(4, (v / tertinggi) * 100) + '%' }"
          ></span>
        </div>
        <p class="mt-1 text-xs text-redup">Tiap batang adalah akhir satu bulan.</p>

        <ul class="mt-4 flex flex-col gap-1.5 text-sm">
          <li v-for="p in terjangkau" :key="p.label" class="flex items-center gap-2 font-bold text-peran-800">
            <Ikon nama="centang" :ukuran="16" class="text-peran-600" />
            Cukup untuk: {{ p.label }}
          </li>
          <li v-if="berikutnya" class="text-redup">
            Sedikit lagi: {{ berikutnya.label }} (kurang {{ rupiah(berikutnya.harga - hasil.total) }}).
          </li>
        </ul>
        <p class="mt-3 text-xs text-redup">Harga pembanding hanya perkiraan kasar.</p>
      </div>
    </div>
  </section>
</template>
