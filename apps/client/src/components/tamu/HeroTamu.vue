<script setup lang="ts">
import { brand } from '@gosave/shared'
import AngkaNaik from '../AngkaNaik.vue'
import HalftoneImg from '../HalftoneImg.vue'
import Ikon from '../Ikon.vue'

defineProps<{ total: number; penabung: number; pekanIni: number }>()
defineEmits<{ simulasi: [] }>()
</script>

<template>
  <section class="grid overflow-hidden border-[3px] border-tinta bg-peran-100 md:grid-cols-[1.35fr_1fr]" aria-labelledby="judul-hero">
    <div class="flex flex-col p-6 sm:p-9">
      <p class="label text-peran-800">{{ brand.tagline }} · Tabungan teman-teman sekolah</p>
      <h1 id="judul-hero" class="sr-only">Tabungan teman-teman sekolah</h1>
      <p class="judul-besar mt-6 text-[clamp(3.2rem,11vw,7rem)] text-peran-800 tabular-nums">
        <AngkaNaik :nilai="total" :durasi="1400" />
      </p>
      <p class="mt-3 text-lg text-peran-900/80">terkumpul dari {{ penabung }} penabung</p>

      <dl class="mt-7 grid grid-cols-2 border-t-[3px] border-tinta text-peran-900">
        <div class="border-r border-tinta/30 py-3 pr-3">
          <dt class="label text-peran-800">Penabung aktif</dt>
          <dd class="mt-1.5 text-3xl font-extrabold tracking-[-0.04em] tabular-nums">{{ penabung }}</dd>
        </div>
        <div class="py-3 pl-4">
          <dt class="label text-peran-800">Setoran pekan ini</dt>
          <dd class="mt-1.5 text-3xl font-extrabold tracking-[-0.04em] tabular-nums">{{ pekanIni }}</dd>
        </div>
      </dl>

      <button type="button" class="tombol tombol-utama mt-6 self-start" @click="$emit('simulasi')">
        Hitung tabunganmu
        <Ikon nama="panahBawah" :ukuran="18" />
      </button>
    </div>

    <div class="relative min-h-64 overflow-hidden bg-latar">
      <p class="label absolute top-4 left-4 z-10 bg-koin-400 px-2 py-1 text-tinta">Nabung jadi gampang</p>
      <HalftoneImg nama="hero-tamu" class="pointer-events-none absolute right-0 bottom-0 h-[110%] w-[110%] max-w-none translate-x-[5%]" />
    </div>
  </section>
</template>
