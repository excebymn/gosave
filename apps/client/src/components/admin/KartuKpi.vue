<script setup lang="ts">
import { computed } from 'vue'
import { rupiah } from '@gosave/shared'
import AngkaNaik from '../AngkaNaik.vue'
import Ikon from '../Ikon.vue'
import type { NamaIkon } from '../../config/ikon'

// Satu angka penting dengan perubahan dibanding periode sebelumnya.
// Arah perubahan ditulis dengan panah, tanda +/-, dan kata (bukan warna saja).
const props = withDefaults(
  defineProps<{
    label: string
    nilai: number
    delta: number | null
    ikon: NamaIkon
    format?: (n: number) => string
    pembanding?: string
  }>(),
  { format: rupiah, pembanding: 'dari 7 hari sebelumnya' },
)

const arah = computed(() => (props.delta === null ? 'tanpa' : props.delta > 0 ? 'naik' : props.delta < 0 ? 'turun' : 'tetap'))
const teksDelta = computed(() => {
  if (props.delta === null) return 'Belum ada pembanding'
  if (props.delta === 0) return 'Sama'
  return `${props.delta > 0 ? '+' : '-'}${Math.abs(props.delta)}%`
})
</script>

<template>
  <div class="kartu kartu-angkat flex flex-col gap-2">
    <div class="flex items-center justify-between gap-2">
      <p class="text-sm font-bold text-redup">{{ label }}</p>
      <span class="grid h-9 w-9 place-items-center rounded-none bg-peran-100 text-peran-700"><Ikon :nama="ikon" :ukuran="18" /></span>
    </div>
    <p class="text-2xl font-extrabold tabular-nums"><AngkaNaik :nilai="nilai" :format="format" /></p>
    <p class="flex items-center gap-1.5 text-sm text-redup">
      <span class="lencana bg-latar px-2 py-0.5 text-tinta">
        <Ikon v-if="arah === 'naik'" nama="panahAtas" :ukuran="14" :tebal="2.6" />
        <Ikon v-else-if="arah === 'turun'" nama="panahBawah" :ukuran="14" :tebal="2.6" />
        {{ teksDelta }}
      </span>
      <span v-if="delta !== null">
        <span class="sr-only">{{ arah }}</span> {{ pembanding }}
      </span>
    </p>
  </div>
</template>
