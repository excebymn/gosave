<script setup lang="ts">
import { computed, ref } from 'vue'
import { indeksHarian, tanggalLokal } from '@gosave/shared'
import { KUIS } from '../../config/tamu'
import Ikon from '../Ikon.vue'
import Konfeti from '../Konfeti.vue'

// Soal berganti tiap hari. "Soal lain" maju ke soal berikutnya tanpa menunggu besok.
const geser = ref(0)
const indeks = computed(() => (indeksHarian(tanggalLokal(), KUIS.length) + geser.value) % KUIS.length)
const soal = computed(() => KUIS[indeks.value]!)

const dipilih = ref<number | null>(null)
const sudahJawab = computed(() => dipilih.value !== null)
const benar = computed(() => dipilih.value === soal.value.benar)
const konfeti = ref<InstanceType<typeof Konfeti> | null>(null)

function jawab(i: number, e: MouseEvent) {
  if (sudahJawab.value) return
  dipilih.value = i
  if (i === soal.value.benar) konfeti.value?.tembak({ x: e.clientX, y: e.clientY, jumlah: 60 })
}

function soalLain() {
  geser.value++
  dipilih.value = null
}

const kelasPilihan = (i: number) => {
  if (!sudahJawab.value) return 'border-garis bg-permukaan hover:border-peran-300 hover:bg-peran-50 active:scale-[0.98]'
  if (i === soal.value.benar) return 'border-peran-600 bg-peran-600 text-white'
  if (i === dipilih.value) return 'border-galat-700 bg-galat-50 text-galat-700'
  return 'border-garis bg-permukaan opacity-60'
}
</script>

<template>
  <section class="kartu" aria-labelledby="judul-kuis">
    <div class="flex items-center justify-between gap-3">
      <h2 id="judul-kuis" class="flex items-center gap-2 text-lg font-extrabold">
        <Ikon nama="lonceng" class="text-peran-600" saat-terlihat />
        Kuis kilat
      </h2>
      <span class="lencana bg-koin-50 text-tinta">Soal hari ini</span>
    </div>

    <Transition name="geser" mode="out-in">
      <div :key="indeks">
        <p class="mt-4 text-lg font-bold">{{ soal.tanya }}</p>
        <ul class="mt-3 flex flex-col gap-2">
          <li v-for="(p, i) in soal.pilihan" :key="i">
            <button
              type="button"
              class="flex w-full items-center gap-3 rounded-kontrol border-2 px-4 py-3 text-left font-bold transition-all duration-150"
              :class="kelasPilihan(i)"
              :disabled="sudahJawab"
              @click="jawab(i, $event)"
            >
              <span class="grid h-7 w-7 shrink-0 place-items-center rounded-none bg-black/5 text-sm">
                <Ikon v-if="sudahJawab && i === soal.benar" nama="centang" :ukuran="16" :tebal="3" />
                <Ikon v-else-if="sudahJawab && i === dipilih" nama="tutup" :ukuran="16" :tebal="3" />
                <template v-else>{{ 'ABC'[i] }}</template>
              </span>
              {{ p }}
            </button>
          </li>
        </ul>

        <div aria-live="polite">
          <div v-if="sudahJawab" class="mt-4 rounded-kontrol bg-peran-50 px-4 py-3">
            <p class="font-extrabold" :class="benar ? 'text-peran-700' : 'text-galat-700'">
              {{ benar ? 'Betul sekali!' : 'Belum tepat, tapi tidak apa-apa.' }}
            </p>
            <p class="mt-0.5 text-sm">{{ soal.penjelasan }}</p>
          </div>
        </div>
      </div>
    </Transition>

    <button v-if="sudahJawab" type="button" class="tombol tombol-sekunder tombol-kecil mt-4 gap-1.5" @click="soalLain">
      Soal lain
      <Ikon nama="panahBawah" :ukuran="14" class="-rotate-90" />
    </button>

    <Konfeti ref="konfeti" />
  </section>
</template>
