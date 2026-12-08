<script setup lang="ts">
import { computed } from 'vue'
import { LENCANA, URUTAN_LENCANA, type BarisPapan, type IdLencana } from '@gosave/shared'
import { TAMPIL_LENCANA } from '../../config/tamu'
import Ikon from '../Ikon.vue'
import Muncul from '../Muncul.vue'

const props = defineProps<{ papan: BarisPapan[] }>()

const jumlah = computed(() => {
  const hasil = Object.fromEntries(URUTAN_LENCANA.map((id) => [id, 0])) as Record<IdLencana, number>
  for (const p of props.papan) for (const id of p.lencana) hasil[id]++
  return hasil
})
</script>

<template>
  <section aria-labelledby="judul-lencana">
    <h2 id="judul-lencana" class="flex items-center gap-2 text-lg font-extrabold">
      <Ikon nama="bintang" class="text-peran-600" saat-terlihat />
      Lencana yang bisa kamu kumpulkan
    </h2>
    <ul class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
      <li v-for="(id, i) in URUTAN_LENCANA" :key="id">
        <Muncul :tunda="i * 70" class="h-full">
          <div class="kartu kartu-angkat group h-full p-4!">
            <span
              class="grid h-12 w-12 place-items-center rounded-none transition-transform duration-300 group-hover:rotate-[-8deg] group-hover:scale-110"
              :class="TAMPIL_LENCANA[id].latar"
            >
              <Ikon :nama="TAMPIL_LENCANA[id].ikon" :ukuran="24" />
            </span>
            <p class="mt-3 font-extrabold">{{ LENCANA[id].nama }}</p>
            <p class="mt-0.5 text-sm text-redup">{{ LENCANA[id].deskripsi }}</p>
            <p class="mt-2 text-xs font-bold text-peran-700">
              {{ jumlah[id] > 0 ? `${jumlah[id]} teman sudah punya` : 'Belum ada yang punya. Jadi yang pertama!' }}
            </p>
          </div>
        </Muncul>
      </li>
    </ul>
  </section>
</template>
