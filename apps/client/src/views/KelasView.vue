<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { pesanGalat, rupiah, saldoPerNasabah, susunKelas, type Nasabah, type Transaksi } from '@gosave/shared'
import Ikon from '../components/Ikon.vue'
import Muncul from '../components/Muncul.vue'
import { getRepo } from '../repo'

// Ringkasan per kelas untuk Admin: siapa saja anggotanya, total, dan rata-rata saldo.
const nasabah = ref<Nasabah[]>([])
const transaksi = ref<Transaksi[]>([])
const memuat = ref(true)
const galat = ref('')

onMounted(async () => {
  try {
    const repo = getRepo()
    ;[nasabah.value, transaksi.value] = await Promise.all([repo.listNasabah(), repo.listTransaksi({})])
  } catch (e) {
    galat.value = pesanGalat(e)
  } finally {
    memuat.value = false
  }
})

const saldo = computed(() => saldoPerNasabah(transaksi.value))
const kelas = computed(() => susunKelas(nasabah.value, transaksi.value))
const anggota = (k: string) =>
  nasabah.value
    .filter((n) => n.kelas === k && n.status === 'aktif')
    .map((n) => ({ ...n, saldo: saldo.value[n.id] ?? 0 }))
    .sort((a, b) => b.saldo - a.saldo || a.nama_siswa.localeCompare(b.nama_siswa, 'id'))
const nonaktif = computed(() => nasabah.value.filter((n) => n.status !== 'aktif').length)
</script>

<template>
  <div class="flex flex-col gap-5">
    <p v-if="galat" role="alert" class="rounded-kontrol bg-galat-50 px-4 py-3 text-galat-700">{{ galat }}</p>
    <div v-if="memuat" class="grid gap-4 md:grid-cols-2" aria-busy="true" aria-label="Memuat"><div v-for="i in 4" :key="i" class="rangka h-40 rounded-kartu"></div></div>

    <p v-else-if="!kelas.length" class="kartu text-redup">Belum ada nasabah aktif, jadi belum ada kelas untuk ditampilkan.</p>

    <template v-else>
      <p class="text-redup">
        {{ kelas.length }} kelas, diurutkan dari rata-rata saldo per siswa tertinggi. Anggota yang belum menabung ikut dihitung.
        <template v-if="nonaktif"> {{ nonaktif }} nasabah nonaktif tidak termasuk.</template>
      </p>
      <div class="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Muncul v-for="(k, i) in kelas" :key="k.kelas" :tunda="i * 50">
          <section class="kartu">
            <div class="flex items-start justify-between gap-3">
              <div>
                <h2 class="text-xl font-extrabold">Kelas {{ k.kelas }}</h2>
                <p class="text-sm text-redup">{{ k.anggota }} siswa aktif</p>
              </div>
              <span v-if="i === 0" class="lencana bg-koin-400/30 text-tinta"><Ikon nama="bintang" :ukuran="14" />Teratas</span>
            </div>
            <dl class="mt-3 grid grid-cols-2 gap-3 text-sm">
              <div class="rounded-kontrol bg-peran-50 p-3"><dt class="text-redup">Rata-rata</dt><dd class="text-lg font-extrabold tabular-nums">{{ rupiah(k.rataRata) }}</dd></div>
              <div class="rounded-kontrol bg-peran-50 p-3"><dt class="text-redup">Total</dt><dd class="text-lg font-extrabold tabular-nums">{{ rupiah(k.total) }}</dd></div>
            </dl>
            <details class="mt-3">
              <summary class="cursor-pointer font-bold text-peran-700">Lihat anggota</summary>
              <ul class="mt-2 flex flex-col">
                <li v-for="n in anggota(k.kelas)" :key="n.id" class="flex justify-between gap-3 border-t border-garis py-1.5 text-sm">
                  <RouterLink :to="{ name: 'nasabah-detail', params: { id: n.id } }" class="min-w-0 truncate hover:underline">{{ n.nama_siswa }}</RouterLink>
                  <span class="shrink-0 font-bold tabular-nums">{{ rupiah(n.saldo) }}</span>
                </li>
              </ul>
            </details>
          </section>
        </Muncul>
      </div>
    </template>
  </div>
</template>
