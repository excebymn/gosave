<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  copy,
  formatTanggal,
  hitungRingkasan,
  mutasiDenganSaldo,
  pesanGalat,
  rupiah,
  samarkanRekening,
  type BarisMutasi,
  type Nasabah,
  type Transaksi,
} from '@gosave/shared'
import AppShell from '../components/AppShell.vue'
import { getRepo } from '../repo'
import { useSesi } from '../stores/sesi'

const props = defineProps<{ id: string }>()

const sesi = useSesi()
const repo = getRepo()

const nasabah = ref<Nasabah | null>(null)
const baris = ref<Array<BarisMutasi<Transaksi>>>([])
const memuat = ref(true)
const galat = ref('')

const ringkasan = computed(() => hitungRingkasan(baris.value.map((b) => b.transaksi)))
const terbaruDulu = computed(() => [...baris.value].reverse())
const rekening = computed(() => {
  if (!nasabah.value) return ''
  return sesi.boleh('rekening.lihat_penuh') ? nasabah.value.no_rekening : samarkanRekening(nasabah.value.no_rekening)
})

onMounted(async () => {
  try {
    const [semua, mutasi] = await Promise.all([repo.listNasabah(), repo.mutasi(props.id)])
    nasabah.value = semua.find((n) => n.id === props.id) ?? null
    baris.value = mutasiDenganSaldo(mutasi)
  } catch (e) {
    galat.value = pesanGalat(e)
  } finally {
    memuat.value = false
  }
})
</script>

<template>
  <AppShell>
    <div class="flex flex-col gap-5">
      <RouterLink :to="{ name: 'nasabah' }" class="text-sm font-bold text-biru-700 hover:underline">
        ← Daftar nasabah
      </RouterLink>

      <p v-if="galat" role="alert" class="rounded-kontrol bg-tarik-50 px-4 py-3 text-tarik-700">{{ galat }}</p>

      <p v-else-if="!memuat && !nasabah" class="rounded-kartu bg-permukaan p-5 text-redup shadow-kartu">
        Nasabah ini tidak ditemukan. Mungkin sudah dihapus.
      </p>

      <template v-else-if="nasabah">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 class="text-2xl font-extrabold">{{ nasabah.nama_siswa }}</h1>
            <p class="mt-1 text-redup">
              Kelas {{ nasabah.kelas }} · {{ rekening }} ·
              <span :class="nasabah.status === 'aktif' ? 'text-biru-700' : ''">
                {{ nasabah.status === 'aktif' ? 'Aktif' : 'Nonaktif' }}
              </span>
            </p>
          </div>
          <RouterLink
            v-if="sesi.boleh('transaksi.input') && nasabah.status === 'aktif'"
            :to="{ name: 'transaksi', query: { nasabah: nasabah.id } }"
            class="tombol tombol-utama"
          >
            Catat transaksi
          </RouterLink>
        </div>

        <section class="grid gap-4 sm:grid-cols-3" aria-label="Ringkasan nasabah">
          <div class="rounded-kartu bg-permukaan p-5 shadow-kartu">
            <p class="text-sm text-redup">Total setoran</p>
            <p class="mt-1 text-2xl font-extrabold text-setor-700">{{ rupiah(ringkasan.setor) }}</p>
          </div>
          <div class="rounded-kartu bg-permukaan p-5 shadow-kartu">
            <p class="text-sm text-redup">Total penarikan</p>
            <p class="mt-1 text-2xl font-extrabold text-tarik-700">{{ rupiah(ringkasan.tarik) }}</p>
          </div>
          <div class="rounded-kartu bg-biru-600 p-5 text-white shadow-kartu">
            <p class="text-sm text-biru-100">Saldo</p>
            <p class="mt-1 text-2xl font-extrabold">{{ rupiah(ringkasan.saldo) }}</p>
          </div>
        </section>

        <section class="rounded-kartu bg-permukaan p-5 shadow-kartu">
          <h2 class="text-lg font-extrabold">Mutasi</h2>
          <p v-if="!baris.length" class="mt-3 text-redup">{{ copy.kosong.transaksi }}</p>

          <div v-else class="mt-3 overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead class="text-redup">
                <tr>
                  <th class="py-2 pr-4 font-bold">Tanggal</th>
                  <th class="py-2 pr-4 font-bold">Jenis</th>
                  <th class="py-2 pr-4 text-right font-bold">Nominal</th>
                  <th class="py-2 pr-4 text-right font-bold">Saldo</th>
                  <th class="py-2 font-bold">Keterangan</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="b in terbaruDulu" :key="b.transaksi.id" class="border-t border-garis">
                  <td class="py-2 pr-4 whitespace-nowrap">{{ formatTanggal(b.transaksi.tanggal) }}</td>
                  <td class="py-2 pr-4">
                    <span
                      class="rounded-full px-2 py-0.5 font-bold"
                      :class="b.transaksi.jenis_transaksi === 'Setor' ? 'bg-setor-50 text-setor-700' : 'bg-tarik-50 text-tarik-700'"
                    >
                      {{ b.transaksi.jenis_transaksi }}
                    </span>
                  </td>
                  <td
                    class="py-2 pr-4 text-right font-bold whitespace-nowrap"
                    :class="b.transaksi.jenis_transaksi === 'Setor' ? 'text-setor-700' : 'text-tarik-700'"
                  >
                    {{ b.transaksi.jenis_transaksi === 'Setor' ? '+' : '-' }}{{ rupiah(b.transaksi.nominal) }}
                  </td>
                  <td class="py-2 pr-4 text-right whitespace-nowrap">{{ rupiah(b.saldo) }}</td>
                  <td class="py-2">{{ b.transaksi.keterangan ?? '' }}</td>
                </tr>
              </tbody>
            </table>
            <p class="mt-3 text-sm text-redup">Terbaru di atas. Kolom saldo menunjukkan saldo setelah transaksi itu.</p>
          </div>
        </section>
      </template>
    </div>
  </AppShell>
</template>
