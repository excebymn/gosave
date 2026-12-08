<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import {
  copy,
  formatTanggal,
  hitungRingkasan,
  nasabahSering,
  pesanGalat,
  rupiah,
  saldoPerNasabah,
  tanggalLokal,
  type JenisTransaksi,
  type Nasabah,
  type Transaksi,
} from '@gosave/shared'
import Pilihan, { type OpsiPilihan } from '../components/Pilihan.vue'
import FormInputCepat from '../components/petugas/FormInputCepat.vue'
import { getRepo } from '../repo'
import { useSesi } from '../stores/sesi'

const sesi = useSesi()
const repo = getRepo()
const route = useRoute()

const BATAS_TABEL = 100

const semuaNasabah = ref<Nasabah[]>([])
const riwayat = ref<Transaksi[]>([]) // sudah disaring
const saldo = ref<Record<string, number>>({}) // dari semua transaksi, bukan yang disaring
const semuaTransaksi = ref<Transaksi[]>([])
const memuat = ref(true)
const galatDaftar = ref('')

// Datang dari halaman lain dengan nasabah yang sudah dipilih: /transaksi?nasabah=<id>
const nasabahAwal = typeof route.query.nasabah === 'string' ? route.query.nasabah : undefined

// Filter riwayat
const filterJenis = ref<'' | JenisTransaksi>('')
const filterNasabah = ref('')
const opsiJenis: OpsiPilihan[] = [
  { nilai: '', label: 'Semua jenis' },
  { nilai: 'Setor', label: 'Setor' },
  { nilai: 'Tarik', label: 'Tarik' },
]
const opsiNasabah = computed<OpsiPilihan[]>(() => [
  { nilai: '', label: 'Semua nasabah' },
  ...semuaNasabah.value.map((n) => ({ nilai: n.id, label: `${n.nama_siswa} (${n.kelas})` })),
])
const dari = ref('')
const sampai = ref('')
let urutanRiwayat = 0

const nasabahAktif = computed(() => semuaNasabah.value.filter((n) => n.status === 'aktif'))
const namaNasabah = computed(() => Object.fromEntries(semuaNasabah.value.map((n) => [n.id, n.nama_siswa])))
const sering = computed(() =>
  nasabahSering(semuaTransaksi.value, new Set(nasabahAktif.value.map((n) => n.id)), tanggalLokal()),
)
const filterAktif = computed(() => Boolean(filterJenis.value || filterNasabah.value || dari.value || sampai.value))
const rentangTerbalik = computed(() => Boolean(dari.value && sampai.value && dari.value > sampai.value))
// Subtotal dihitung dari seluruh hasil filter, bukan dari 100 baris yang tampil
const subtotal = computed(() => hitungRingkasan(riwayat.value))

async function muatRiwayat() {
  const urutan = ++urutanRiwayat
  try {
    const hasil = await repo.listTransaksi({
      jenis: filterJenis.value || undefined,
      id_nasabah: filterNasabah.value || undefined,
      dari: dari.value || undefined,
      sampai: sampai.value || undefined,
    })
    if (urutan === urutanRiwayat) riwayat.value = hasil
  } catch (e) {
    galatDaftar.value = pesanGalat(e)
  }
}

async function muat() {
  try {
    const [n, semua] = await Promise.all([repo.listNasabah(), repo.listTransaksi({})])
    semuaNasabah.value = n
    semuaTransaksi.value = semua
    saldo.value = saldoPerNasabah(semua)
    await muatRiwayat()
  } catch (e) {
    galatDaftar.value = pesanGalat(e)
  } finally {
    memuat.value = false
  }
}

function resetFilter() {
  filterJenis.value = ''
  filterNasabah.value = ''
  dari.value = ''
  sampai.value = ''
}

watch([filterJenis, filterNasabah, dari, sampai], muatRiwayat)

onMounted(muat)
</script>

<template>
  <div class="flex flex-col gap-5">
    <h1 class="text-2xl font-extrabold">Transaksi</h1>

    <FormInputCepat
      v-if="sesi.boleh('transaksi.input')"
      :nasabah="semuaNasabah"
      :saldo="saldo"
      :sering="sering"
      :memuat="memuat"
      :nasabah-awal="nasabahAwal"
      @tersimpan="muat"
    />

    <p v-else class="rounded-kontrol bg-peran-50 px-4 py-3 text-peran-700">
      Peran Tamu hanya bisa melihat riwayat. Ganti peran untuk mencatat transaksi.
    </p>

    <section class="rounded-kartu bg-permukaan p-5 border border-tinta">
      <h2 class="text-lg font-extrabold">Riwayat</h2>

      <p v-if="galatDaftar" role="alert" class="mt-3 rounded-kontrol bg-galat-50 px-4 py-3 text-galat-700">
        {{ galatDaftar }}
      </p>

      <div class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div class="flex flex-col gap-1">
          <label for="f-jenis" class="text-sm font-bold">Jenis</label>
          <Pilihan id="f-jenis" v-model="filterJenis" :opsi="opsiJenis" />
        </div>
        <div class="flex flex-col gap-1">
          <label for="f-nasabah" class="text-sm font-bold">Nasabah</label>
          <Pilihan id="f-nasabah" v-model="filterNasabah" :opsi="opsiNasabah" />
        </div>
        <div class="flex flex-col gap-1">
          <label for="f-dari" class="text-sm font-bold">Dari tanggal</label>
          <input id="f-dari" v-model="dari" class="input" type="date" />
        </div>
        <div class="flex flex-col gap-1">
          <label for="f-sampai" class="text-sm font-bold">Sampai tanggal</label>
          <input id="f-sampai" v-model="sampai" class="input" type="date" />
        </div>
      </div>

      <div class="mt-3 flex flex-wrap items-center gap-3">
        <button v-if="filterAktif" type="button" class="tombol tombol-kecil tombol-sekunder" @click="resetFilter">
          Reset filter
        </button>
        <p v-if="rentangTerbalik" role="status" class="text-sm text-galat-700">
          Tanggal “dari” lebih akhir daripada “sampai”, jadi tidak ada hasil.
        </p>
      </div>

      <dl class="mt-4 grid gap-3 sm:grid-cols-3" :aria-label="filterAktif ? 'Subtotal sesuai filter' : 'Total semua transaksi'">
        <div class="rounded-kontrol bg-setor-50 px-4 py-3">
          <dt class="text-sm text-setor-700">Setor{{ filterAktif ? ' (sesuai filter)' : '' }}</dt>
          <dd class="text-lg font-extrabold text-setor-700">{{ rupiah(subtotal.setor) }}</dd>
        </div>
        <div class="rounded-kontrol bg-tarik-50 px-4 py-3">
          <dt class="text-sm text-tarik-700">Tarik{{ filterAktif ? ' (sesuai filter)' : '' }}</dt>
          <dd class="text-lg font-extrabold text-tarik-700">{{ rupiah(subtotal.tarik) }}</dd>
        </div>
        <div class="rounded-kontrol bg-peran-50 px-4 py-3">
          <dt class="text-sm text-peran-700">Selisih (setor dikurangi tarik)</dt>
          <dd class="text-lg font-extrabold text-peran-700">{{ rupiah(subtotal.saldo) }}</dd>
        </div>
      </dl>

      <p v-if="!memuat && !riwayat.length" class="mt-4 text-redup">
        {{ filterAktif ? 'Tidak ada transaksi yang cocok dengan filter.' : copy.kosong.transaksi }}
      </p>

      <div v-else-if="riwayat.length" class="mt-4 overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead class="text-redup">
            <tr>
              <th class="py-2 pr-4 font-bold">Tanggal</th>
              <th class="py-2 pr-4 font-bold">Nasabah</th>
              <th class="py-2 pr-4 font-bold">Jenis</th>
              <th class="py-2 pr-4 text-right font-bold">Nominal</th>
              <th class="py-2 pr-4 font-bold">Keterangan</th>
              <th class="py-2 font-bold">Petugas</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="t in riwayat.slice(0, BATAS_TABEL)" :key="t.id" class="border-t border-garis">
              <td class="py-2 pr-4 whitespace-nowrap">{{ formatTanggal(t.tanggal) }}</td>
              <td class="py-2 pr-4">
                <RouterLink
                  v-if="namaNasabah[t.id_nasabah]"
                  :to="{ name: 'nasabah-detail', params: { id: t.id_nasabah } }"
                  class="text-peran-700 hover:underline"
                >
                  {{ namaNasabah[t.id_nasabah] }}
                </RouterLink>
                <span v-else>Nasabah dihapus</span>
              </td>
              <td class="py-2 pr-4">
                <span
                  class="rounded-none px-2 py-0.5 font-bold"
                  :class="t.jenis_transaksi === 'Setor' ? 'bg-setor-50 text-setor-700' : 'bg-tarik-50 text-tarik-700'"
                >
                  {{ t.jenis_transaksi }}
                </span>
              </td>
              <td
                class="py-2 pr-4 text-right font-bold whitespace-nowrap"
                :class="t.jenis_transaksi === 'Setor' ? 'text-setor-700' : 'text-tarik-700'"
              >
                {{ t.jenis_transaksi === 'Setor' ? '+' : '-' }}{{ rupiah(t.nominal) }}
              </td>
              <td class="py-2 pr-4">{{ t.keterangan ?? '' }}</td>
              <td class="py-2 whitespace-nowrap text-redup">{{ t.petugas }}</td>
            </tr>
          </tbody>
        </table>
        <p v-if="riwayat.length > BATAS_TABEL" class="mt-3 text-sm text-redup">
          Menampilkan {{ BATAS_TABEL }} dari {{ riwayat.length }} transaksi. Subtotal di atas sudah mencakup semuanya.
          Persempit dengan filter untuk melihat sisanya.
        </p>
      </div>
    </section>
  </div>
</template>
