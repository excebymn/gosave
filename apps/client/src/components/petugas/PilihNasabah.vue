<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { cariNasabah, rupiah, type Nasabah } from '@gosave/shared'
import Ikon from '../Ikon.vue'

// Pencarian nasabah yang cepat: ketik nama, kelas, atau nomor rekening; Enter memilih hasil pertama.
const props = withDefaults(
  defineProps<{
    nasabah: Nasabah[]
    saldo: Record<string, number>
    sering?: string[]
    maks?: number
    autofokus?: boolean
  }>(),
  { sering: () => [], maks: 40, autofokus: false },
)
const emit = defineEmits<{ pilih: [id: string] }>()

const kata = ref('')
const kotak = ref<HTMLInputElement | null>(null)

const hasil = computed(() => cariNasabah(props.nasabah, kata.value).slice(0, props.maks))
const adaLebih = computed(() => cariNasabah(props.nasabah, kata.value).length > props.maks)
const seringTampil = computed(() => {
  const peta = new Map(props.nasabah.map((n) => [n.id, n]))
  return props.sering.map((id) => peta.get(id)).filter((n): n is Nasabah => Boolean(n))
})

// Fokus otomatis hanya di perangkat dengan kursor (komputer), agar papan ketik HP tidak muncul sendiri
onMounted(() => {
  if (props.autofokus && matchMedia('(pointer: fine)').matches) kotak.value?.focus()
})

function enter() {
  const pertama = hasil.value[0]
  if (pertama && kata.value.trim()) emit('pilih', pertama.id)
}
const inisial = (n: Nasabah) => n.nama_siswa.trim().charAt(0).toUpperCase()
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="relative">
      <Ikon nama="cari" class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-redup" />
      <input
        ref="kotak"
        v-model="kata"
        type="search"
        class="input h-12 pl-11 text-base"
        placeholder="Cari nama, kelas, atau nomor rekening"
        aria-label="Cari nasabah"
        autocomplete="off"
        enterkeyhint="go"
        @keydown.enter.prevent="enter"
      />
    </div>

    <div v-if="seringTampil.length && !kata.trim()">
      <p class="text-sm font-bold text-redup">Sering dilayani</p>
      <ul class="mt-2 flex gap-2 overflow-x-auto pb-1">
        <li v-for="n in seringTampil" :key="n.id" class="shrink-0">
          <button
            type="button"
            class="flex items-center gap-2 rounded-none border border-tinta bg-permukaan py-1.5 pr-4 pl-1.5 font-bold transition-all hover:border-peran-300 hover:bg-peran-50 active:scale-95"
            @click="emit('pilih', n.id)"
          >
            <span class="grid h-8 w-8 place-items-center rounded-none bg-peran-100 text-sm text-peran-700">{{ inisial(n) }}</span>
            {{ n.nama_siswa.split(' ')[0] }}
          </button>
        </li>
      </ul>
    </div>

    <TransitionGroup name="daftar" tag="ul" class="relative flex flex-col gap-2">
      <li v-for="n in hasil" :key="n.id">
        <button
          type="button"
          class="flex w-full items-center gap-3 rounded-kontrol border border-tinta bg-permukaan p-3 text-left transition-all duration-150 hover:border-peran-300 hover:bg-peran-50 active:scale-[0.99]"
          @click="emit('pilih', n.id)"
        >
          <span class="grid h-11 w-11 shrink-0 place-items-center rounded-none bg-peran-100 font-extrabold text-peran-700">{{ inisial(n) }}</span>
          <span class="min-w-0 flex-1">
            <span class="block truncate font-bold">{{ n.nama_siswa }}</span>
            <span class="block truncate text-sm text-redup">Kelas {{ n.kelas }} · {{ n.no_rekening }}</span>
          </span>
          <span class="shrink-0 text-right">
            <span class="block text-xs text-redup">Saldo</span>
            <span class="block font-extrabold text-peran-700">{{ rupiah(saldo[n.id] ?? 0) }}</span>
          </span>
        </button>
      </li>
    </TransitionGroup>

    <p v-if="!hasil.length" class="rounded-kontrol bg-peran-50 px-4 py-3 text-redup" role="status">
      Tidak ada nasabah aktif yang cocok dengan "{{ kata }}".
    </p>
    <p v-else-if="adaLebih" class="text-center text-sm text-redup">Ketik lebih banyak untuk mempersempit hasil.</p>
  </div>
</template>
