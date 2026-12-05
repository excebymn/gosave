<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { copy } from '@gosave/shared'

// Konfirmasi dua langkah: klik pertama berubah menjadi "Yakin?", klik kedua menjalankan.
// Kembali ke semula bila tidak diklik lagi dalam 4 detik.
defineProps<{ label: string; labelYakin?: string; disabled?: boolean; kecil?: boolean }>()
const emit = defineEmits<{ konfirmasi: [] }>()

const menunggu = ref(false)
let timer: number | undefined

function klik() {
  if (!menunggu.value) {
    menunggu.value = true
    clearTimeout(timer)
    timer = window.setTimeout(() => (menunggu.value = false), 4000)
    return
  }
  clearTimeout(timer)
  menunggu.value = false
  emit('konfirmasi')
}

onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <button
    type="button"
    class="tombol"
    :class="[kecil ? 'tombol-kecil' : '', menunggu ? 'tombol-bahaya' : 'tombol-sekunder']"
    :disabled="disabled"
    @click="klik"
  >
    {{ menunggu ? (labelYakin ?? copy.aksi.yakin) : label }}
  </button>
</template>
