<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { LENCANA, rupiah, type BarisKelas, type BarisPapan } from '@gosave/shared'
import { TAMPIL_LENCANA } from '../../config/tamu'
import Ikon from '../Ikon.vue'

const props = defineProps<{ papan: BarisPapan[]; kelas: BarisKelas[] }>()

type Tab = 'orang' | 'kelas'
const tab = ref<Tab>('orang')

const sepuluh = computed(() => props.papan.slice(0, 10))
// Urutan podium: juara 2, juara 1, juara 3 (yang pertama di tengah dan paling tinggi)
const podium = computed(() => {
  const [a, b, c] = props.papan
  return [b && { baris: b, peringkat: 2, tinggi: 96 }, a && { baris: a, peringkat: 1, tinggi: 128 }, c && { baris: c, peringkat: 3, tinggi: 72 }].filter(
    (x): x is { baris: BarisPapan; peringkat: number; tinggi: number } => Boolean(x),
  )
})
const sisa = computed(() => sepuluh.value.slice(3))
const tertinggi = computed(() => Math.max(1, ...sepuluh.value.map((p) => p.saldo)))
const kelasTertinggi = computed(() => Math.max(1, ...props.kelas.map((k) => k.rataRata)))

// Batang tumbuh dari nol setelah komponen tampil
const siap = ref(false)
onMounted(() => requestAnimationFrame(() => setTimeout(() => (siap.value = true), 150)))

const WARNA_PODIUM: Record<number, string> = {
  1: 'bg-peran-600 text-white',
  2: 'bg-peran-300 text-tinta',
  3: 'bg-peran-200 text-tinta',
}
</script>

<template>
  <section class="kartu" aria-labelledby="judul-papan">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h2 id="judul-papan" class="flex items-center gap-2 text-lg font-extrabold">
        <Ikon nama="grafik" class="text-peran-600" saat-terlihat />
        Papan penabung
      </h2>
      <div role="tablist" aria-label="Jenis papan" class="inline-flex rounded-none bg-peran-100 p-1 text-sm font-bold">
        <button
          v-for="t in ([['orang', 'Perorangan'], ['kelas', 'Antar kelas']] as const)"
          :key="t[0]"
          type="button"
          role="tab"
          :aria-selected="tab === t[0]"
          class="rounded-none px-4 py-1.5 transition-all duration-200"
          :class="tab === t[0] ? 'bg-permukaan text-peran-700 shadow-sm' : 'text-redup hover:text-peran-700'"
          @click="tab = t[0]"
        >
          {{ t[1] }}
        </button>
      </div>
    </div>

    <!-- Perorangan -->
    <div v-if="tab === 'orang'" role="tabpanel">
      <p v-if="!papan.length" class="mt-4 text-redup">Belum ada penabung. Yuk, jadi yang pertama!</p>

      <template v-else>
        <ol class="mt-6 flex items-end justify-center gap-3 sm:gap-5" aria-label="Tiga penabung teratas">
          <li v-for="p in podium" :key="p.baris.id" class="flex w-24 flex-col items-center text-center sm:w-32">
            <Ikon v-if="p.peringkat === 1" nama="bintang" :ukuran="26" class="mb-1 animate-denyut text-koin-500" />
            <p class="w-full truncate text-sm font-extrabold sm:text-base">{{ p.baris.nama }}</p>
            <p class="text-xs text-redup">{{ p.baris.kelas }}</p>
            <p class="mt-0.5 text-sm font-bold text-peran-700">{{ rupiah(p.baris.saldo) }}</p>
            <div
              class="mt-2 grid w-full place-items-center rounded-t-2xl text-2xl font-extrabold transition-[height] duration-700 ease-out"
              :class="WARNA_PODIUM[p.peringkat]"
              :style="{ height: siap ? p.tinggi + 'px' : '0px', transitionDelay: p.peringkat * 120 + 'ms' }"
            >
              <span v-show="siap">{{ p.peringkat }}</span>
            </div>
          </li>
        </ol>

        <ol v-if="sisa.length" start="4" class="mt-5 flex flex-col gap-3">
          <li v-for="(p, i) in sisa" :key="p.id" class="flex items-center gap-3">
            <span class="w-6 text-center font-extrabold text-redup">{{ i + 4 }}</span>
            <div class="min-w-0 flex-1">
              <div class="flex items-baseline justify-between gap-2">
                <p class="truncate font-bold">
                  {{ p.nama }} <span class="text-sm font-normal text-redup">· {{ p.kelas }}</span>
                </p>
                <p class="shrink-0 text-sm font-bold text-peran-700">{{ rupiah(p.saldo) }}</p>
              </div>
              <div class="mt-1 h-2 overflow-hidden border border-tinta bg-peran-100">
                <div
                  class="h-full rounded-none bg-peran-400 transition-[width] duration-700 ease-out"
                  :style="{ width: siap ? (p.saldo / tertinggi) * 100 + '%' : '0%', transitionDelay: i * 80 + 'ms' }"
                ></div>
              </div>
            </div>
            <ul class="flex shrink-0 -space-x-1.5" :aria-label="`${p.lencana.length} lencana`">
              <li
                v-for="id in p.lencana.slice(0, 3)"
                :key="id"
                class="grid h-7 w-7 place-items-center rounded-none ring-2 ring-permukaan"
                :class="TAMPIL_LENCANA[id].latar"
                :title="LENCANA[id].nama"
              >
                <Ikon :nama="TAMPIL_LENCANA[id].ikon" :ukuran="14" />
              </li>
            </ul>
          </li>
        </ol>
      </template>
    </div>

    <!-- Antar kelas -->
    <div v-else role="tabpanel">
      <p v-if="!kelas.length" class="mt-4 text-redup">Belum ada data kelas.</p>
      <ol v-else class="mt-5 flex flex-col gap-4">
        <li v-for="(k, i) in kelas" :key="k.kelas" class="flex items-center gap-3">
          <span
            class="grid h-9 w-9 shrink-0 place-items-center rounded-none font-extrabold"
            :class="i === 0 ? 'bg-koin-400 text-tinta' : 'bg-peran-100 text-peran-700'"
          >
            {{ i + 1 }}
          </span>
          <div class="min-w-0 flex-1">
            <div class="flex items-baseline justify-between gap-2">
              <p class="font-extrabold">Kelas {{ k.kelas }}</p>
              <p class="text-sm font-bold text-peran-700">{{ rupiah(k.rataRata) }} <span class="font-normal text-redup">per anak</span></p>
            </div>
            <div class="mt-1 h-3 overflow-hidden border border-tinta bg-peran-100">
              <div
                class="h-full rounded-none bg-peran-500 transition-[width] duration-700 ease-out"
                :style="{ width: (k.rataRata / kelasTertinggi) * 100 + '%', transitionDelay: i * 100 + 'ms' }"
              ></div>
            </div>
            <p class="mt-1 text-xs text-redup">{{ k.anggota }} anggota · total {{ rupiah(k.total) }}</p>
          </div>
        </li>
      </ol>
      <p class="mt-4 text-xs text-redup">Peringkat memakai rata-rata saldo per anak, jadi kelas kecil pun punya peluang.</p>
    </div>
  </section>
</template>
