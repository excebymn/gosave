<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { batasBulat, formatTanggal, rupiah, rupiahRingkas, type TitikArus } from '@gosave/shared'

// Arus kas: setoran naik dari garis nol, penarikan turun. Satu sumbu saja.
// Pembeda setor/tarik bukan hanya warna: arah (atas/bawah), arsiran pada tarik, legenda, tooltip, dan tampilan tabel.
const props = defineProps<{ titik: TitikArus[]; satuan: 'hari' | 'minggu' }>()

const uid = Math.random().toString(36).slice(2, 8)
const bungkus = ref<HTMLElement | null>(null)
const lebar = ref(640)
const tinggi = 280
const tampilan = ref<'grafik' | 'tabel'>('grafik')
const aktif = ref<number | null>(null)
let pengamat: ResizeObserver | undefined

onMounted(() => {
  if (!bungkus.value) return
  lebar.value = Math.max(280, bungkus.value.clientWidth)
  if (typeof ResizeObserver !== 'undefined') {
    pengamat = new ResizeObserver(([e]) => {
      if (e) lebar.value = Math.max(280, Math.floor(e.contentRect.width))
    })
    pengamat.observe(bungkus.value)
  }
})
onBeforeUnmount(() => pengamat?.disconnect())

const m = { kiri: 56, kanan: 8, atas: 10, bawah: 28 }
const area = computed(() => ({ w: lebar.value - m.kiri - m.kanan, h: tinggi - m.atas - m.bawah }))

const batas = computed(() => {
  const s = batasBulat(Math.max(0, ...props.titik.map((t) => t.setor)))
  const k = Math.max(0, ...props.titik.map((t) => t.tarik))
  return { atas: s, bawah: k === 0 ? 0 : batasBulat(k) }
})
const rentang = computed(() => batas.value.atas + batas.value.bawah)
const y = (nilai: number) => m.atas + ((batas.value.atas - nilai) / rentang.value) * area.value.h
const y0 = computed(() => y(0))

const garis = computed(() => {
  const hasil: number[] = [batas.value.atas]
  if (batas.value.atas >= 2) hasil.push(batas.value.atas / 2)
  hasil.push(0)
  if (batas.value.bawah) hasil.push(-batas.value.bawah)
  return hasil
})

const pita = computed(() => area.value.w / Math.max(1, props.titik.length))
const lebarBatang = computed(() => Math.min(24, Math.max(6, pita.value * 0.6)))
const tengah = (i: number) => m.kiri + pita.value * (i + 0.5)

/** Batang dengan ujung data membulat 4px dan pangkal rata di garis nol. */
function batang(i: number, nilai: number, arah: 'atas' | 'bawah'): string {
  if (nilai <= 0) return ''
  const x = tengah(i) - lebarBatang.value / 2
  const w = lebarBatang.value
  const ujung = arah === 'atas' ? y(nilai) : y(-nilai)
  const tinggiBatang = Math.abs(ujung - y0.value)
  const r = Math.min(4, tinggiBatang, w / 2)
  const dasar = y0.value
  if (arah === 'atas') {
    return `M${x},${dasar}V${ujung + r}Q${x},${ujung} ${x + r},${ujung}H${x + w - r}Q${x + w},${ujung} ${x + w},${ujung + r}V${dasar}Z`
  }
  return `M${x},${dasar}V${ujung - r}Q${x},${ujung} ${x + r},${ujung}H${x + w - r}Q${x + w},${ujung} ${x + w},${ujung - r}V${dasar}Z`
}

const pendek = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
const langkahLabel = computed(() => (props.titik.length > 10 && pita.value < 44 ? 2 : 1))
const labelX = computed(() => props.titik.map((t, i) => ({ i, teks: pendek(t.akhir) })).filter((l) => l.i % langkahLabel.value === (props.titik.length - 1) % langkahLabel.value))

const judulTitik = (t: TitikArus) => (props.satuan === 'hari' ? formatTanggal(t.akhir) : `${pendek(t.mulai)} - ${formatTanggal(t.akhir)}`)
const total = computed(() => props.titik.reduce((a, t) => ({ setor: a.setor + t.setor, tarik: a.tarik + t.tarik }), { setor: 0, tarik: 0 }))
const kosong = computed(() => total.value.setor === 0 && total.value.tarik === 0)

// Posisi tooltip: di atas titik, tidak keluar dari kotak
const tip = computed(() => {
  if (aktif.value === null) return null
  const t = props.titik[aktif.value]
  if (!t) return null
  const kiri = Math.min(Math.max(tengah(aktif.value), 90), lebar.value - 90)
  return { t, kiri }
})
</script>

<template>
  <div class="min-w-0">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <ul class="flex flex-wrap items-center gap-4 text-sm font-bold" aria-label="Legenda">
        <li class="flex items-center gap-2"><span class="h-3 w-3 rounded-none bg-setor-500"></span>Setor (naik)</li>
        <li class="flex items-center gap-2">
          <svg width="12" height="12" aria-hidden="true"><rect width="12" height="12" rx="3" :fill="`url(#arsir-${uid})`" stroke="var(--color-tarik-700)" stroke-width="1.5" /></svg>
          Tarik (turun)
        </li>
      </ul>
      <div class="inline-flex rounded-kontrol border border-tinta p-0.5 text-sm font-bold" role="group" aria-label="Tampilan data">
        <button type="button" class="rounded-none px-3 py-1" :class="tampilan === 'grafik' ? 'bg-peran-600 text-white' : 'text-redup'" :aria-pressed="tampilan === 'grafik'" @click="tampilan = 'grafik'">Grafik</button>
        <button type="button" class="rounded-none px-3 py-1" :class="tampilan === 'tabel' ? 'bg-peran-600 text-white' : 'text-redup'" :aria-pressed="tampilan === 'tabel'" @click="tampilan = 'tabel'">Tabel</button>
      </div>
    </div>

    <p class="sr-only">Total setor {{ rupiah(total.setor) }}, total tarik {{ rupiah(total.tarik) }} pada periode ini.</p>

    <div v-if="tampilan === 'grafik'" ref="bungkus" class="relative mt-3 min-w-0 overflow-hidden" @mouseleave="aktif = null">
      <svg :width="lebar" :height="tinggi" :viewBox="`0 0 ${lebar} ${tinggi}`" class="block max-w-full" role="img" aria-label="Grafik arus kas: setoran di atas garis nol, penarikan di bawah. Data yang sama tersedia di tampilan Tabel.">
        <defs>
          <pattern :id="`arsir-${uid}`" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" fill="var(--color-tarik-500)" />
            <line x1="0" y1="0" x2="0" y2="6" stroke="#fff" stroke-width="2" />
          </pattern>
        </defs>

        <g v-for="g in garis" :key="g">
          <line :x1="m.kiri" :x2="lebar - m.kanan" :y1="y(g)" :y2="y(g)" :stroke="g === 0 ? 'var(--color-redup)' : 'var(--color-garis)'" :stroke-width="g === 0 ? 1.5 : 1" />
          <text :x="m.kiri - 8" :y="y(g)" text-anchor="end" dominant-baseline="middle" class="fill-redup text-[11px]">{{ g === 0 ? 'Rp0' : rupiahRingkas(g) }}</text>
        </g>

        <g v-for="(t, i) in titik" :key="t.mulai">
          <rect v-if="aktif === i" :x="m.kiri + pita * i" :y="m.atas" :width="pita" :height="area.h" fill="var(--color-peran-100)" opacity="0.7" />
          <path :d="batang(i, t.setor, 'atas')" fill="var(--color-setor-500)" class="batang-tumbuh" :style="{ animationDelay: i * 25 + 'ms' }" />
          <path :d="batang(i, t.tarik, 'bawah')" :fill="`url(#arsir-${uid})`" stroke="var(--color-tarik-700)" stroke-width="1.5" class="batang-tumbuh batang-turun" :style="{ animationDelay: i * 25 + 'ms' }" />
        </g>

        <text v-for="l in labelX" :key="l.i" :x="tengah(l.i)" :y="tinggi - 8" text-anchor="middle" class="fill-redup text-[11px]">{{ l.teks }}</text>

        <!-- Area sentuh selebar satu pita, jauh lebih besar dari batangnya -->
        <rect
          v-for="(t, i) in titik"
          :key="'h' + t.mulai"
          :x="m.kiri + pita * i"
          :y="m.atas"
          :width="pita"
          :height="area.h"
          fill="transparent"
          tabindex="0"
          :aria-label="`${judulTitik(t)}: setor ${rupiah(t.setor)}, tarik ${rupiah(t.tarik)}`"
          class="outline-none focus-visible:stroke-peran-600 focus-visible:stroke-2"
          @mouseenter="aktif = i"
          @focus="aktif = i"
          @blur="aktif = null"
          @touchstart.passive="aktif = i"
        />
      </svg>

      <div
        v-if="tip"
        class="pointer-events-none absolute top-0 z-10 w-44 -translate-x-1/2 rounded-kontrol bg-tinta px-3 py-2 text-xs text-white shadow-angkat"
        :style="{ left: tip.kiri + 'px' }"
        role="status"
      >
        <p class="font-extrabold">{{ judulTitik(tip.t) }}</p>
        <p class="mt-1 flex justify-between"><span>Setor</span><span class="font-bold tabular-nums">+{{ rupiah(tip.t.setor) }}</span></p>
        <p class="flex justify-between"><span>Tarik</span><span class="font-bold tabular-nums">-{{ rupiah(tip.t.tarik) }}</span></p>
        <p class="mt-1 flex justify-between border-t border-white/25 pt-1"><span>Bersih</span><span class="font-bold tabular-nums">{{ tip.t.bersih >= 0 ? '+' : '-' }}{{ rupiah(Math.abs(tip.t.bersih)) }}</span></p>
      </div>

      <p v-if="kosong" class="absolute inset-x-0 top-1/3 text-center text-redup">Belum ada transaksi pada periode ini.</p>
    </div>

    <div v-else class="mt-3 max-h-80 overflow-auto">
      <table class="w-full text-left text-sm">
        <caption class="sr-only">Setor dan tarik per {{ satuan }}</caption>
        <thead class="sticky top-0 bg-permukaan text-redup">
          <tr>
            <th scope="col" class="py-2 pr-3 font-bold">{{ satuan === 'hari' ? 'Tanggal' : 'Pekan' }}</th>
            <th scope="col" class="py-2 pr-3 text-right font-bold">Setor</th>
            <th scope="col" class="py-2 pr-3 text-right font-bold">Tarik</th>
            <th scope="col" class="py-2 text-right font-bold">Bersih</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="t in [...titik].reverse()" :key="t.mulai" class="border-t border-garis">
            <th scope="row" class="py-2 pr-3 font-normal whitespace-nowrap">{{ judulTitik(t) }}</th>
            <td class="py-2 pr-3 text-right tabular-nums">+{{ rupiah(t.setor) }}</td>
            <td class="py-2 pr-3 text-right tabular-nums">-{{ rupiah(t.tarik) }}</td>
            <td class="py-2 text-right font-bold tabular-nums">{{ t.bersih >= 0 ? '+' : '-' }}{{ rupiah(Math.abs(t.bersih)) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
@keyframes batang-tumbuh {
  from { opacity: 0; transform: scaleY(0.2); }
  to { opacity: 1; transform: scaleY(1); }
}
.batang-tumbuh {
  transform-box: fill-box;
  transform-origin: center bottom;
  animation: batang-tumbuh 500ms ease-out backwards;
}
.batang-turun {
  transform-origin: center top;
}
</style>
