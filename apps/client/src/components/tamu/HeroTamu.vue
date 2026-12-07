<script setup lang="ts">
import { brand } from '@gosave/shared'
import AngkaNaik from '../AngkaNaik.vue'
import HalftoneImg from '../HalftoneImg.vue'
import Ikon from '../Ikon.vue'

defineProps<{ total: number; penabung: number; pekanIni: number }>()
defineEmits<{ simulasi: [] }>()
</script>

<template>
  <section class="relative overflow-hidden rounded-[28px] bg-peran-100 px-6 py-8 sm:px-10 sm:py-10" aria-labelledby="judul-hero">
    <span aria-hidden="true" class="absolute -top-6 -right-6 h-32 w-32 rounded-full bg-koin-400/40"></span>
    <span aria-hidden="true" class="absolute bottom-6 left-[44%] hidden h-5 w-5 rounded-full bg-peran-400 animate-melayang md:block"></span>

    <div class="relative grid items-center gap-6 md:grid-cols-[1.25fr_1fr]">
      <div>
        <p class="lencana bg-permukaan text-peran-700">
          <Ikon nama="bintang" :ukuran="16" />
          {{ brand.tagline }}
        </p>
        <h1 id="judul-hero" class="mt-4 text-2xl font-extrabold text-peran-900 sm:text-3xl">Tabungan teman-teman sekolah</h1>
        <p class="mt-3 text-5xl leading-none font-extrabold text-peran-700 sm:text-6xl">
          <AngkaNaik :nilai="total" :durasi="1400" />
        </p>
        <p class="mt-2 text-redup">terkumpul dari {{ penabung }} penabung</p>

        <ul class="mt-4 flex flex-wrap gap-2 text-sm font-bold">
          <li class="lencana bg-permukaan text-peran-800">
            <Ikon nama="nasabah" :ukuran="16" />
            {{ penabung }} penabung aktif
          </li>
          <li class="lencana bg-permukaan text-peran-800">
            <Ikon nama="panahAtas" :ukuran="16" />
            {{ pekanIni }} setoran pekan ini
          </li>
        </ul>

        <button type="button" class="tombol tombol-utama mt-6 gap-2" @click="$emit('simulasi')">
          Hitung tabunganmu
          <Ikon nama="panahBawah" :ukuran="18" />
        </button>
      </div>

      <div class="relative mx-auto w-full max-w-[18rem] md:max-w-none">
        <HalftoneImg nama="hero-tamu" class="aspect-square w-full" />
        <span
          aria-hidden="true"
          class="absolute top-2 left-2 grid h-12 w-12 place-items-center rounded-full bg-koin-400 text-tinta shadow-angkat animate-melayang"
        >
          <Ikon nama="koin" :ukuran="26" />
        </span>
      </div>
    </div>
  </section>
</template>
