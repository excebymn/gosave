<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { formatTanggal, rupiah } from '@gosave/shared'
import AngkaNaik from '../AngkaNaik.vue'
import Konfeti from '../Konfeti.vue'
import type { DataStruk } from './tipe'

const props = defineProps<{ struk: DataStruk }>()
defineEmits<{ lagi: []; selesai: [] }>()

const konfeti = ref<InstanceType<typeof Konfeti> | null>(null)
const setor = computed(() => props.struk.jenis === 'Setor')
const namaDepan = computed(() => props.struk.nama.split(' ')[0])

onMounted(async () => {
  await nextTick()
  konfeti.value?.tembak({ y: window.innerHeight * 0.3, jumlah: 90 })
})
</script>

<template>
  <div class="mx-auto w-full max-w-md">
    <div class="border-[3px] border-tinta bg-permukaan shadow-angkat">
      <div class="flex items-center justify-between border-b-[3px] border-tinta px-5 py-2" :class="setor ? 'bg-setor-700 text-white' : 'bg-tarik-700 text-white'">
        <p class="label text-white">Struk · {{ struk.jenis }}</p>
        <p class="label text-white/80">{{ struk.idTransaksi.slice(0, 8).toUpperCase() }}</p>
      </div>

      <div class="px-5 pt-6 pb-6" role="status">
        <div class="flex items-center gap-3">
          <svg viewBox="0 0 64 64" class="h-12 w-12 shrink-0" :class="setor ? 'text-setor-700' : 'text-tarik-700'" aria-hidden="true">
            <circle cx="32" cy="32" r="28" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" class="gambar-lingkaran" />
            <path d="M20 33 L29 42 L45 24" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" class="gambar-centang" />
          </svg>
          <div>
            <h2 class="text-2xl leading-none font-extrabold tracking-[-0.035em]">{{ struk.jenis }} berhasil</h2>
            <p class="mt-1 text-redup">Tercatat untuk {{ struk.nama }}</p>
          </div>
        </div>
        <p class="label mt-6">Total</p>
        <p class="judul-besar mt-2 text-6xl tabular-nums" :class="setor ? 'text-setor-700' : 'text-tarik-700'">
          {{ setor ? '+' : '-' }}<AngkaNaik :nilai="struk.nominal" :durasi="700" />
        </p>
      </div>

      <div class="mx-5 border-t-2 border-dashed border-tinta" aria-hidden="true"></div>

      <dl class="grid grid-cols-[auto_1fr] gap-y-2.5 px-5 py-5 text-sm">
        <dt class="label self-center pr-4">Kelas</dt>
        <dd class="text-right font-bold">{{ struk.kelas }}</dd>
        <dt class="label self-center pr-4">Tanggal</dt>
        <dd class="text-right font-bold">{{ formatTanggal(struk.tanggal) }}</dd>
        <dt class="label self-center pr-4">Petugas</dt>
        <dd class="text-right font-bold">{{ struk.petugas }}</dd>
        <template v-if="struk.keterangan">
          <dt class="label self-center pr-4">Catatan</dt>
          <dd class="text-right font-bold">{{ struk.keterangan }}</dd>
        </template>
        <dt class="label self-center border-t-2 border-tinta pt-3 pr-4">Saldo sekarang</dt>
        <dd class="border-t-2 border-tinta pt-3 text-right text-xl font-extrabold tracking-[-0.03em] text-peran-700 tabular-nums">{{ rupiah(struk.saldoBaru) }}</dd>
      </dl>
    </div>

    <div class="mt-5 grid gap-3 sm:grid-cols-2">
      <button type="button" class="tombol tombol-utama" @click="$emit('lagi')">Catat lagi untuk {{ namaDepan }}</button>
      <button type="button" class="tombol tombol-sekunder" @click="$emit('selesai')">Selesai</button>
    </div>

    <Konfeti ref="konfeti" />
  </div>
</template>
