<script setup lang="ts">
import { computed } from 'vue'

// Daftar berperingkat dengan batang tipis. Nilai selalu ditulis sebagai angka di sampingnya.
export interface BarisPeringkat {
  id: string
  judul: string
  keterangan?: string
  nilai: number
}
const props = defineProps<{ baris: BarisPeringkat[]; format: (n: number) => string; kosong: string }>()
const maks = computed(() => Math.max(1, ...props.baris.map((b) => b.nilai)))
</script>

<template>
  <p v-if="!baris.length" class="mt-3 text-redup">{{ kosong }}</p>
  <ol v-else class="mt-3 flex flex-col gap-3">
    <li v-for="(b, i) in baris" :key="b.id" class="flex flex-col gap-1">
      <div class="flex items-baseline justify-between gap-3">
        <p class="min-w-0 truncate font-bold">
          <span class="mr-1.5 inline-block w-5 text-redup tabular-nums">{{ i + 1 }}.</span>{{ b.judul }}
          <span v-if="b.keterangan" class="ml-1 text-sm font-normal text-redup">{{ b.keterangan }}</span>
        </p>
        <p class="shrink-0 font-extrabold tabular-nums">{{ format(b.nilai) }}</p>
      </div>
      <div class="h-2 overflow-hidden border border-tinta bg-peran-100" aria-hidden="true">
        <div class="h-full rounded-none bg-peran-600 transition-[width] duration-700 ease-out" :style="{ width: Math.max(2, (b.nilai / maks) * 100) + '%' }"></div>
      </div>
    </li>
  </ol>
</template>
