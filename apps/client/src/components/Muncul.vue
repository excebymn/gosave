<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

// Isi naik pelan dan memudar masuk saat pertama kali terlihat di layar.
// `tunda` (ms) mengatur giliran, jadi daftar kartu muncul satu per satu.
const props = withDefaults(defineProps<{ tunda?: number; tag?: string }>(), { tunda: 0, tag: 'div' })

const el = ref<HTMLElement | null>(null)
const tampil = ref(false)
let pengamat: IntersectionObserver | undefined

onMounted(() => {
  if (typeof IntersectionObserver === 'undefined' || !el.value) {
    tampil.value = true
    return
  }
  pengamat = new IntersectionObserver(
    ([entri]) => {
      if (entri?.isIntersecting) {
        tampil.value = true
        pengamat?.disconnect()
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -30px 0px' },
  )
  pengamat.observe(el.value)
})
onBeforeUnmount(() => pengamat?.disconnect())
</script>

<template>
  <component
    :is="props.tag"
    ref="el"
    class="muncul"
    :class="{ 'muncul-tampil': tampil }"
    :style="{ transitionDelay: props.tunda ? `${props.tunda}ms` : undefined }"
  >
    <slot />
  </component>
</template>
