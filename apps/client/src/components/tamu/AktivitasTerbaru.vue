<script setup lang="ts">
import { formatTanggal, rupiah, type Aktivitas } from '@gosave/shared'
import Ikon from '../Ikon.vue'
import Muncul from '../Muncul.vue'

defineProps<{ daftar: Aktivitas[] }>()
</script>

<template>
  <section class="kartu" aria-labelledby="judul-aktivitas">
    <h2 id="judul-aktivitas" class="flex items-center gap-2 text-lg font-extrabold">
      <span class="relative flex h-3 w-3" aria-hidden="true">
        <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-peran-400 opacity-70"></span>
        <span class="relative inline-flex h-3 w-3 rounded-full bg-peran-600"></span>
      </span>
      Baru saja menabung
    </h2>

    <p v-if="!daftar.length" class="mt-3 text-redup">Belum ada setoran. Yuk, jadi yang pertama!</p>
    <ul v-else class="mt-3 flex flex-col">
      <li v-for="(a, i) in daftar" :key="a.id">
        <Muncul :tunda="i * 60" class="flex items-center gap-3 border-t border-garis py-3 first:border-t-0">
          <span class="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-peran-100 font-extrabold text-peran-700">
            {{ a.nama.charAt(0).toUpperCase() }}
          </span>
          <div class="min-w-0 flex-1">
            <p class="truncate font-bold">{{ a.nama }}</p>
            <p class="text-sm text-redup">{{ formatTanggal(a.tanggal) }}</p>
          </div>
          <p class="flex shrink-0 items-center gap-1 font-extrabold text-setor-700">
            <Ikon nama="panahAtas" :ukuran="16" />
            +{{ rupiah(a.nominal) }}
          </p>
        </Muncul>
      </li>
    </ul>
  </section>
</template>
