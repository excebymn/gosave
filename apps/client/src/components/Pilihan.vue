<script setup lang="ts">
import { computed } from 'vue'
import {
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectPortal,
  SelectRoot,
  SelectTrigger,
  SelectValue,
  SelectViewport,
} from '@animate-ui/vue/primitives/reka-ui/select'
import Ikon from './Ikon.vue'

// Pengganti <select> bawaan browser. Daftar pilihan bawaan browser digambar oleh sistem operasi,
// jadi warnanya tidak bisa dijaga (teks bisa putih di atas putih). Di sini semuanya digambar sendiri:
// teks selalu gelap di atas putih, baris yang disorot jadi gelap, baris terpilih diberi tanda centang.
// Dibangun di atas Select dari Animate UI (Reka UI), jadi keyboard (panah, Enter, Esc, ketik huruf) dan pembaca layar tetap jalan.
//
// Pemakaian:  <Pilihan v-model="x" :opsi="[{ nilai: 'a', label: 'A' }]" id="f-x" />
// Nilai kosong ('') boleh dipakai untuk "Semua ..."; Reka UI melarangnya, jadi diganti penanda di dalam.
export interface OpsiPilihan {
  nilai: string
  label: string
  nonaktif?: boolean
}

defineOptions({ inheritAttrs: false })
const model = defineModel<string>({ required: true })
const props = defineProps<{ opsi: OpsiPilihan[]; id?: string; nonaktif?: boolean; placeholder?: string }>()

const KOSONG = '__kosong__'
const keDalam = (v: string) => (v === '' ? KOSONG : v)
const keLuar = (v: unknown) => (v === KOSONG ? '' : String(v ?? ''))

const nilaiDalam = computed({
  get: () => keDalam(model.value),
  set: (v) => (model.value = keLuar(v)),
})
const label = computed(() => props.opsi.find((o) => o.nilai === model.value)?.label ?? props.placeholder ?? '')
</script>

<template>
  <SelectRoot v-model="nilaiDalam" :disabled="nonaktif">
    <SelectTrigger
      :id="id"
      v-bind="$attrs"
      class="input flex items-center justify-between gap-2 text-left data-[state=open]:border-peran-600 data-[state=open]:bg-peran-50 data-[placeholder]:text-redup"
    >
      <span class="min-w-0 flex-1 truncate">
        <SelectValue :placeholder="placeholder">{{ label }}</SelectValue>
      </span>
      <Ikon nama="lipatBawah" :ukuran="18" :tebal="2.4" diam class="transition-transform duration-200 [[data-state=open]_&]:rotate-180" />
    </SelectTrigger>

    <SelectPortal>
      <SelectContent
        position="popper"
        :side-offset="4"
        :collision-padding="8"
        class="z-[90] max-h-[min(18rem,var(--reka-select-content-available-height))] min-w-[var(--reka-select-trigger-width)] overflow-hidden border-2 border-tinta bg-permukaan text-tinta shadow-[4px_4px_0_0_var(--color-tinta)]"
      >
        <SelectViewport class="max-h-[inherit] overflow-y-auto">
          <SelectItem
            v-for="o in opsi"
            :key="o.nilai"
            :value="keDalam(o.nilai)"
            :disabled="o.nonaktif"
            class="flex cursor-pointer items-center justify-between gap-3 border-b border-garis px-3 py-2.5 text-tinta outline-none select-none last:border-b-0 not-data-[highlighted]:data-[state=checked]:bg-peran-100 data-[disabled]:pointer-events-none data-[disabled]:opacity-40 data-[highlighted]:bg-tinta data-[highlighted]:text-white data-[state=checked]:font-bold"
          >
            <SelectItemText>{{ o.label }}</SelectItemText>
            <SelectItemIndicator class="grid shrink-0 place-items-center"><Ikon nama="centang" :ukuran="18" :tebal="2.6" diam /></SelectItemIndicator>
          </SelectItem>
        </SelectViewport>
      </SelectContent>
    </SelectPortal>
  </SelectRoot>
</template>
