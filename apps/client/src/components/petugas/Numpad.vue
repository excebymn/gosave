<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
import { hapusDigit, tambahDigit } from '@gosave/shared'
import Ikon from '../Ikon.vue'

// Numpad besar untuk nominal. Nilainya berupa deretan angka (string) lewat v-model.
// Papan ketik komputer juga bisa dipakai: angka, Backspace, dan Enter (kirim).
const props = defineProps<{ modelValue: string; nonaktif?: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [nilai: string]; kirim: [] }>()

const TOMBOL = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', 'hapus'] as const

function tekan(t: (typeof TOMBOL)[number]) {
  if (props.nonaktif) return
  emit('update:modelValue', t === 'hapus' ? hapusDigit(props.modelValue) : tambahDigit(props.modelValue, t))
}

function tekanKunci(e: KeyboardEvent) {
  if (props.nonaktif || e.ctrlKey || e.metaKey || e.altKey) return
  const sasaran = e.target as HTMLElement | null
  const sedangMengetik = sasaran?.matches('input, textarea, select, [contenteditable="true"]')
  if (sedangMengetik) return
  if (/^\d$/.test(e.key)) {
    emit('update:modelValue', tambahDigit(props.modelValue, e.key))
    e.preventDefault()
  } else if (e.key === 'Backspace') {
    emit('update:modelValue', hapusDigit(props.modelValue))
    e.preventDefault()
  } else if (e.key === 'Enter' && !sasaran?.matches('button, a')) {
    emit('kirim')
    e.preventDefault()
  }
}

onMounted(() => window.addEventListener('keydown', tekanKunci))
onBeforeUnmount(() => window.removeEventListener('keydown', tekanKunci))
</script>

<template>
  <div class="grid grid-cols-3 gap-2" role="group" aria-label="Papan angka">
    <button
      v-for="t in TOMBOL"
      :key="t"
      type="button"
      :disabled="nonaktif"
      class="grid h-14 place-items-center rounded-kontrol border border-tinta bg-permukaan text-2xl font-extrabold transition-all duration-100 select-none hover:border-peran-300 hover:bg-peran-50 active:scale-95 active:bg-peran-100 disabled:opacity-50 sm:h-16"
      :class="t === 'hapus' ? 'text-redup' : t === '000' ? 'text-xl' : ''"
      :aria-label="t === 'hapus' ? 'Hapus satu angka' : t"
      @click="tekan(t)"
    >
      <Ikon v-if="t === 'hapus'" nama="kembali" :ukuran="26" :tebal="2.6" />
      <template v-else>{{ t }}</template>
    </button>
  </div>
</template>
