<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Peran } from '@gosave/shared'
import { useSesi } from '../stores/sesi'

// Foto halftone dalam warna peran. Berkasnya dibuat oleh `npm run halftone` dari foto di folder `fotos/`
// dan disimpan sebagai public/halftone/<nama>-<peran>.webp (lihat BRAND.md).
// Selama berkasnya belum ada, yang tampil adalah pola titik halftone dari CSS, jadi tata letak sudah bisa dinilai.
const props = defineProps<{
  nama: string
  alt?: string
  /** Paksa warna peran tertentu. Bawaan: peran yang sedang aktif. */
  peran?: Peran
}>()

const sesi = useSesi()
const peranPakai = computed<Peran>(() => props.peran ?? sesi.peran ?? 'petugas')
const sumber = computed(() => `${import.meta.env.BASE_URL}halftone/${props.nama}-${peranPakai.value}.webp`)

const gagal = ref(false)
watch(sumber, () => (gagal.value = false))
</script>

<template>
  <div class="relative">
    <img
      v-if="!gagal"
      :src="sumber"
      :alt="alt ?? ''"
      :aria-hidden="alt ? undefined : 'true'"
      loading="lazy"
      decoding="async"
      class="h-full w-full object-contain"
      @error="gagal = true"
    />
    <div v-else class="halftone-kosong absolute inset-0" role="img" :aria-label="alt" :aria-hidden="alt ? undefined : 'true'"></div>
  </div>
</template>
