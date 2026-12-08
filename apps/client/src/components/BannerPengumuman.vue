<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { tanggalLokal, type Pengumuman } from '@gosave/shared'
import { getFitur } from '../repo'
import Ikon from './Ikon.vue'

// Pengumuman yang sedang tayang, dari Admin. Gagal memuat tidak mengganggu halaman: banner cukup tidak tampil.
const daftar = ref<Pengumuman[]>([])
const KUNCI = 'gosave_pengumuman_ditutup'

function bacaDitutup(): string[] {
  try {
    return JSON.parse(sessionStorage.getItem(KUNCI) ?? '[]') as string[]
  } catch {
    return []
  }
}
const ditutup = ref<string[]>(bacaDitutup())

function tutup(id: string) {
  ditutup.value = [...ditutup.value, id]
  try {
    sessionStorage.setItem(KUNCI, JSON.stringify(ditutup.value))
  } catch {
    // penyimpanan tidak tersedia: tertutup selama halaman terbuka saja
  }
}

onMounted(async () => {
  try {
    daftar.value = (await getFitur().pengumumanTayang(tanggalLokal())).slice(0, 3)
  } catch {
    daftar.value = []
  }
})
</script>

<template>
  <TransitionGroup v-if="daftar.length" name="daftar" tag="div" class="flex flex-col gap-2" aria-label="Pengumuman" role="region">
    <div
      v-for="p in daftar.filter((x) => !ditutup.includes(x.id))"
      :key="p.id"
      class="flex items-start gap-3 rounded-kartu border border-koin-400/60 bg-koin-400/15 px-4 py-3"
    >
      <span class="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-koin-400 text-tinta animate-denyut"><Ikon nama="lonceng" :ukuran="18" /></span>
      <div class="min-w-0 flex-1">
        <p class="font-extrabold">{{ p.judul }}</p>
        <p class="text-sm break-words text-tinta/80">{{ p.isi }}</p>
      </div>
      <button type="button" class="tombol h-8 w-8 shrink-0 p-0! text-redup hover:bg-black/5" :aria-label="`Tutup pengumuman ${p.judul}`" @click="tutup(p.id)">
        <Ikon nama="tutup" :ukuran="16" />
      </button>
    </div>
  </TransitionGroup>
</template>
