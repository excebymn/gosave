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
    <div class="overflow-hidden rounded-kartu bg-permukaan shadow-angkat">
      <div class="px-6 pt-8 pb-6 text-center" role="status">
        <svg viewBox="0 0 64 64" class="mx-auto h-20 w-20" :class="setor ? 'text-setor-700' : 'text-tarik-700'" aria-hidden="true">
          <circle cx="32" cy="32" r="28" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" class="gambar-lingkaran" />
          <path d="M20 33 L29 42 L45 24" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" class="gambar-centang" />
        </svg>
        <h2 class="mt-4 text-2xl font-extrabold">{{ struk.jenis }} berhasil</h2>
        <p class="text-redup">Tercatat untuk {{ struk.nama }}</p>
        <p class="mt-5 text-sm text-redup">Total</p>
        <p class="text-4xl font-extrabold" :class="setor ? 'text-setor-700' : 'text-tarik-700'">
          {{ setor ? '+' : '-' }}<AngkaNaik :nilai="struk.nominal" :durasi="700" />
        </p>
      </div>

      <!-- garis sobekan tiket -->
      <div class="relative" aria-hidden="true">
        <span class="absolute top-1/2 -left-3 h-6 w-6 -translate-y-1/2 rounded-full bg-latar"></span>
        <span class="absolute top-1/2 -right-3 h-6 w-6 -translate-y-1/2 rounded-full bg-latar"></span>
        <div class="mx-6 border-t-2 border-dashed border-garis"></div>
      </div>

      <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 px-6 py-5 text-sm">
        <dt class="text-redup">Kelas</dt>
        <dd class="text-right font-bold">{{ struk.kelas }}</dd>
        <dt class="text-redup">Tanggal</dt>
        <dd class="text-right font-bold">{{ formatTanggal(struk.tanggal) }}</dd>
        <dt class="text-redup">Petugas</dt>
        <dd class="text-right font-bold">{{ struk.petugas }}</dd>
        <template v-if="struk.keterangan">
          <dt class="text-redup">Catatan</dt>
          <dd class="text-right font-bold">{{ struk.keterangan }}</dd>
        </template>
        <dt class="text-redup">Saldo sekarang</dt>
        <dd class="text-right text-base font-extrabold text-peran-700">{{ rupiah(struk.saldoBaru) }}</dd>
        <dt class="text-redup">No. transaksi</dt>
        <dd class="text-right font-mono text-xs text-redup">{{ struk.idTransaksi.slice(0, 8).toUpperCase() }}</dd>
      </dl>
    </div>

    <div class="mt-4 grid gap-3 sm:grid-cols-2">
      <button type="button" class="tombol tombol-utama" @click="$emit('lagi')">Catat lagi untuk {{ namaDepan }}</button>
      <button type="button" class="tombol tombol-sekunder" @click="$emit('selesai')">Selesai</button>
    </div>

    <Konfeti ref="konfeti" />
  </div>
</template>
