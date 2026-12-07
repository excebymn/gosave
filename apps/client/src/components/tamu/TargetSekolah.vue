<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { progresTarget, rupiah, tanggalLokal } from '@gosave/shared'
import Ikon from '../Ikon.vue'
import Konfeti from '../Konfeti.vue'

const props = defineProps<{ nama: string; total: number; target: number; tenggat: string | null }>()

const progres = computed(() => progresTarget(props.total, props.target, props.tenggat, tanggalLokal()))

// Bar mengisi dari kosong setelah tampil, supaya terlihat tumbuh
const lebar = ref(0)
const konfeti = ref<InstanceType<typeof Konfeti> | null>(null)
let timer: number | undefined

onMounted(() => {
  timer = window.setTimeout(() => {
    lebar.value = progres.value.persen
    if (progres.value.tercapai) konfeti.value?.tembak({ jumlah: 110 })
  }, 500)
})
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <section class="kartu" aria-labelledby="judul-target">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 id="judul-target" class="flex items-center gap-2 text-lg font-extrabold">
          <Ikon nama="bendera" class="text-peran-600" />
          {{ nama }}
        </h2>
        <p class="mt-1 text-redup">
          <template v-if="progres.tercapai">Target tercapai! Hebat, terima kasih semuanya.</template>
          <template v-else>Kurang {{ rupiah(progres.sisa) }} lagi untuk sampai di {{ rupiah(target) }}.</template>
        </p>
      </div>
      <span v-if="progres.hariSisa !== null" class="lencana bg-peran-100 text-peran-800">
        <Ikon nama="lonceng" :ukuran="16" />
        {{ progres.hariSisa > 0 ? `${progres.hariSisa} hari lagi` : 'Tenggat sudah lewat' }}
      </span>
    </div>

    <div
      class="mt-5 h-5 overflow-hidden rounded-full bg-peran-100"
      role="progressbar"
      aria-label="Kemajuan menuju target"
      :aria-valuenow="progres.persen"
      aria-valuemin="0"
      aria-valuemax="100"
    >
      <div
        class="relative h-full rounded-full bg-peran-600 transition-[width] duration-[1400ms] ease-out"
        :style="{ width: lebar + '%' }"
      >
        <span class="absolute inset-y-0 right-0 w-10 rounded-full bg-white/25 blur-sm"></span>
      </div>
    </div>
    <p class="mt-2 flex justify-between text-sm font-bold">
      <span class="text-peran-700">{{ progres.persen }}%</span>
      <span class="text-redup">{{ rupiah(total) }} dari {{ rupiah(target) }}</span>
    </p>

    <Konfeti ref="konfeti" />
  </section>
</template>
