<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { IKON, type NamaIkon } from '../config/ikon'

// Ikon animasi dari Animate UI (koleksi Hugeicons), dipetakan di config/ikon.ts.
// Warna mengikuti teks sekitar (currentColor). Dekoratif, jadi disembunyikan dari pembaca layar.
//
// Gerak:
// - Ikon di dalam tombol atau tautan bergerak saat tombol/tautannya disorot (hover atau fokus keyboard),
//   bukan hanya saat kursor tepat di atas ikon.
// - Ikon yang berdiri sendiri diam, kecuali diberi `saat-terlihat`: bergerak sekali ketika pertama muncul di layar.
// - Pengguna dengan prefers-reduced-motion tidak melihat gerak sama sekali (diatur oleh Animate UI).
const props = withDefaults(defineProps<{ nama: NamaIkon; ukuran?: number; tebal?: number; diam?: boolean; saatTerlihat?: boolean }>(), {
  ukuran: 22,
  tebal: 2,
  diam: false,
  saatTerlihat: false,
})

const komponen = ref<{ $el?: Element } | null>(null)
const disorot = ref(false)
let induk: Element | null = null

const nyala = () => (disorot.value = true)
const padam = () => (disorot.value = false)
// Fokus dari klik mouse tidak perlu menggerakkan ikon; hanya fokus keyboard
const fokusKeyboard = () => {
  if (induk instanceof HTMLElement && induk.matches(':focus-visible')) nyala()
}
const masukPointer = (e: Event) => {
  if ((e as PointerEvent).pointerType !== 'touch') nyala()
}

onMounted(() => {
  if (props.diam) return
  const el = komponen.value?.$el
  induk = el instanceof Element ? el.parentElement?.closest('a, button, [role="button"], label') ?? null : null
  if (!induk) return
  induk.addEventListener('pointerenter', masukPointer)
  induk.addEventListener('pointerleave', padam)
  induk.addEventListener('focusin', fokusKeyboard)
  induk.addEventListener('focusout', padam)
})
onBeforeUnmount(() => {
  if (!induk) return
  induk.removeEventListener('pointerenter', masukPointer)
  induk.removeEventListener('pointerleave', padam)
  induk.removeEventListener('focusin', fokusKeyboard)
  induk.removeEventListener('focusout', padam)
})
</script>

<template>
  <component
    :is="IKON[nama]"
    ref="komponen"
    :size="ukuran"
    :stroke-width="tebal"
    :animate="diam ? undefined : disorot"
    :animate-on-view="saatTerlihat && !diam ? true : undefined"
    :initial-on-animate-end="saatTerlihat && !diam ? true : undefined"
    aria-hidden="true"
    focusable="false"
    class="shrink-0"
  />
</template>
