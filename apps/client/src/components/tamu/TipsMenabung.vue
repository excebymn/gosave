<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { TIPS } from '../../config/tamu'
import Ikon from '../Ikon.vue'

const aktif = ref(0)
const jeda = ref(false) // berhenti saat disentuh atau difokus, dan bila pengguna meminta gerak dikurangi
let timer: number | undefined

const kurangiGerak = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

function pilih(i: number) {
  aktif.value = i
}

onMounted(() => {
  if (kurangiGerak()) return
  timer = window.setInterval(() => {
    if (!jeda.value) aktif.value = (aktif.value + 1) % TIPS.length
  }, 6500)
})
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <section
    class="relative overflow-hidden rounded-[28px] bg-peran-700 p-6 text-white"
    aria-labelledby="judul-tips"
    @mouseenter="jeda = true"
    @mouseleave="jeda = false"
    @focusin="jeda = true"
    @focusout="jeda = false"
  >
    <div aria-hidden="true" class="halftone-hiasan pointer-events-none absolute inset-0 opacity-70"></div>
    <div class="relative">
      <h2 id="judul-tips" class="flex items-center gap-2 text-lg font-extrabold">
        <Ikon nama="bintang" class="text-koin-400" />
        Tips menabung
      </h2>

      <div class="mt-3 min-h-[5.5rem]" aria-live="off">
        <Transition name="geser" mode="out-in">
          <div :key="aktif">
            <p class="text-xl font-extrabold">{{ TIPS[aktif]!.judul }}</p>
            <p class="mt-1 text-peran-100">{{ TIPS[aktif]!.isi }}</p>
          </div>
        </Transition>
      </div>

      <div class="mt-3 flex items-center gap-2" role="group" aria-label="Pilih tips">
        <button
          v-for="(_, i) in TIPS"
          :key="i"
          type="button"
          class="h-2.5 rounded-full transition-all duration-300"
          :class="i === aktif ? 'w-7 bg-koin-400' : 'w-2.5 bg-white/40 hover:bg-white/70'"
          :aria-label="`Tips ${i + 1}`"
          :aria-current="i === aktif ? 'true' : undefined"
          @click="pilih(i)"
        ></button>
      </div>

      <div class="mt-5 rounded-kontrol bg-white/10 px-4 py-3">
        <p class="font-extrabold">Mau ikut menabung?</p>
        <p class="text-sm text-peran-100">Tanyakan ke petugas bank mini di sekolahmu. Gampang kok, nabung jadi gampang.</p>
      </div>
    </div>
  </section>
</template>
