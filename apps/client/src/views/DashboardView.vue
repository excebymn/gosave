<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  PERAN_INFO,
  copy,
  formatTanggal,
  rupiah,
  type Nasabah,
  type Ringkasan,
  type Transaksi,
} from '@gosave/shared'
import LogoGoSave from '../components/LogoGoSave.vue'
import { getRepo } from '../repo'
import { useSesi } from '../stores/sesi'

const router = useRouter()
const sesi = useSesi()

const ringkasan = ref<Ringkasan>({ setor: 0, tarik: 0, saldo: 0 })
const terbaru = ref<Transaksi[]>([])
const namaNasabah = ref<Record<string, string>>({})
const memuat = ref(true)
const gagal = ref(false)

onMounted(async () => {
  try {
    const repo = getRepo()
    const [r, t, n] = await Promise.all([repo.ringkasan(), repo.listTransaksi({}), repo.listNasabah()])
    ringkasan.value = r
    terbaru.value = t.slice(0, 8)
    namaNasabah.value = Object.fromEntries(n.map((x: Nasabah) => [x.id, x.nama_siswa]))
  } catch (e) {
    console.error(e)
    gagal.value = true
  } finally {
    memuat.value = false
  }
})

function gantiPeran() {
  sesi.keluar()
  router.push({ name: 'pilih-mode' })
}
</script>

<template>
  <div class="mx-auto flex max-w-3xl flex-col gap-6 px-5 py-6">
    <header class="flex items-center justify-between gap-4">
      <LogoGoSave />
      <div class="flex items-center gap-3 text-sm">
        <span class="text-redup">{{ sesi.peran ? PERAN_INFO[sesi.peran].label : '' }}</span>
        <button
          type="button"
          class="rounded-kontrol border border-garis bg-permukaan px-3 py-1.5 font-bold hover:border-biru-300"
          @click="gantiPeran"
        >
          Ganti peran
        </button>
      </div>
    </header>

    <p v-if="gagal" role="alert" class="rounded-kontrol bg-tarik-50 px-4 py-3 text-tarik-700">
      Data belum bisa dimuat. Coba muat ulang halaman.
    </p>

    <section class="grid gap-4 sm:grid-cols-3" aria-label="Ringkasan">
      <div class="rounded-kartu bg-permukaan p-5 shadow-kartu">
        <p class="text-sm text-redup">Total setoran</p>
        <p class="mt-1 text-2xl font-extrabold text-setor-700">{{ rupiah(ringkasan.setor) }}</p>
      </div>
      <div class="rounded-kartu bg-permukaan p-5 shadow-kartu">
        <p class="text-sm text-redup">Total penarikan</p>
        <p class="mt-1 text-2xl font-extrabold text-tarik-700">{{ rupiah(ringkasan.tarik) }}</p>
      </div>
      <div class="rounded-kartu bg-biru-600 p-5 text-white shadow-kartu">
        <p class="text-sm text-biru-100">Saldo mengendap</p>
        <p class="mt-1 text-2xl font-extrabold">{{ rupiah(ringkasan.saldo) }}</p>
      </div>
    </section>

    <section class="rounded-kartu bg-permukaan p-5 shadow-kartu">
      <h2 class="text-lg font-extrabold">Transaksi terbaru</h2>

      <p v-if="!memuat && !terbaru.length" class="mt-3 text-redup">{{ copy.kosong.transaksi }}</p>

      <div v-else-if="terbaru.length" class="mt-3 overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead class="text-redup">
            <tr>
              <th class="py-2 pr-4 font-bold">Tanggal</th>
              <th class="py-2 pr-4 font-bold">Nasabah</th>
              <th class="py-2 pr-4 font-bold">Jenis</th>
              <th class="py-2 text-right font-bold">Nominal</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="t in terbaru" :key="t.id" class="border-t border-garis">
              <td class="py-2 pr-4 whitespace-nowrap">{{ formatTanggal(t.tanggal) }}</td>
              <td class="py-2 pr-4">{{ namaNasabah[t.id_nasabah] ?? 'Nasabah dihapus' }}</td>
              <td class="py-2 pr-4">
                <span
                  class="rounded-full px-2 py-0.5 font-bold"
                  :class="t.jenis_transaksi === 'Setor' ? 'bg-setor-50 text-setor-700' : 'bg-tarik-50 text-tarik-700'"
                >
                  {{ t.jenis_transaksi }}
                </span>
              </td>
              <td
                class="py-2 text-right font-bold whitespace-nowrap"
                :class="t.jenis_transaksi === 'Setor' ? 'text-setor-700' : 'text-tarik-700'"
              >
                {{ t.jenis_transaksi === 'Setor' ? '+' : '-' }}{{ rupiah(t.nominal) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>
