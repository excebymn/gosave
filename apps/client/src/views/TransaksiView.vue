<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import {
  bacaNominal,
  copy,
  formatTanggal,
  hitungRingkasan,
  pesanGalat,
  rupiah,
  saldoPerNasabah,
  tanggalLokal,
  type JenisTransaksi,
  type Nasabah,
  type Transaksi,
} from '@gosave/shared'
import AppShell from '../components/AppShell.vue'
import { getRepo } from '../repo'
import { useSesi } from '../stores/sesi'

const sesi = useSesi()
const repo = getRepo()
const route = useRoute()

const BATAS_TABEL = 100

const semuaNasabah = ref<Nasabah[]>([])
const riwayat = ref<Transaksi[]>([]) // sudah disaring
const saldo = ref<Record<string, number>>({}) // dari semua transaksi, bukan yang disaring
const memuat = ref(true)
const galatDaftar = ref('')

// Form catat
const idNasabah = ref('')
const jenis = ref<JenisTransaksi>('Setor')
const nominalTeks = ref<string | number>('') // v-model pada input type=number berisi angka
const tanggal = ref(tanggalLokal())
const keterangan = ref('')
const galat = ref('')
const info = ref('')
const mencatat = ref(false)
let timerInfo: number | undefined

// Filter riwayat
const filterJenis = ref<'' | JenisTransaksi>('')
const filterNasabah = ref('')
const dari = ref('')
const sampai = ref('')
let urutanRiwayat = 0

const nasabahAktif = computed(() => semuaNasabah.value.filter((n) => n.status === 'aktif'))
const namaNasabah = computed(() => Object.fromEntries(semuaNasabah.value.map((n) => [n.id, n.nama_siswa])))
const saldoTerpilih = computed(() => (idNasabah.value ? (saldo.value[idNasabah.value] ?? 0) : null))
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

async function catat() {
  galat.value = ''
  mencatat.value = true
  try {
    const nominal = bacaNominal(nominalTeks.value)
    if (nominal === null) {
      galat.value = copy.nominalInvalid
      return
    }
    await repo.addTransaksi({
      id_nasabah: idNasabah.value,
      jenis_transaksi: jenis.value,
      nominal,
      tanggal: tanggal.value,
      petugas: sesi.namaPetugas,
      keterangan: keterangan.value.trim() || null,
    })
    info.value = `${jenis.value} ${rupiah(nominal)} tersimpan`
    clearTimeout(timerInfo)
    timerInfo = window.setTimeout(() => (info.value = ''), 4000)
    nominalTeks.value = ''
    keterangan.value = ''
    await muat()
  } catch (e) {
    galat.value = pesanGalat(e)
  } finally {
    mencatat.value = false
  }
}

watch([filterJenis, filterNasabah, dari, sampai], muatRiwayat)

onMounted(async () => {
  await muat()
  // Datang dari halaman detail nasabah: /transaksi?nasabah=<id>
  const awal = route.query.nasabah
  if (typeof awal === 'string' && nasabahAktif.value.some((n) => n.id === awal)) idNasabah.value = awal
})
onBeforeUnmount(() => clearTimeout(timerInfo))
</script>

<template>
  <AppShell>
    <div class="flex flex-col gap-5">
      <h1 class="text-2xl font-extrabold">Transaksi</h1>

      <section v-if="sesi.boleh('transaksi.input')" class="rounded-kartu bg-permukaan p-5 shadow-kartu">
        <h2 class="text-lg font-extrabold">Catat setor atau tarik</h2>

        <p v-if="!memuat && !nasabahAktif.length" class="mt-3 text-redup">
          Belum ada nasabah aktif.
          <RouterLink :to="{ name: 'nasabah' }" class="font-bold text-biru-700 underline">Tambah nasabah dulu.</RouterLink>
        </p>

        <form v-else class="mt-4 flex flex-col gap-4" @submit.prevent="catat">
          <fieldset class="flex flex-col gap-1">
            <legend class="text-sm font-bold">Jenis</legend>
            <div class="mt-1 grid grid-cols-2 gap-3">
              <label
                class="flex cursor-pointer items-center justify-center rounded-kontrol border-2 px-4 py-2 font-bold has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-biru-500"
                :class="jenis === 'Setor' ? 'border-setor-700 bg-setor-50 text-setor-700' : 'border-garis text-redup'"
              >
                <input v-model="jenis" type="radio" value="Setor" class="sr-only" />
                {{ copy.aksi.setor }}
              </label>
              <label
                class="flex cursor-pointer items-center justify-center rounded-kontrol border-2 px-4 py-2 font-bold has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-biru-500"
                :class="jenis === 'Tarik' ? 'border-tarik-700 bg-tarik-50 text-tarik-700' : 'border-garis text-redup'"
              >
                <input v-model="jenis" type="radio" value="Tarik" class="sr-only" />
                {{ copy.aksi.tarik }}
              </label>
            </div>
          </fieldset>

          <div class="grid gap-4 sm:grid-cols-2">
            <div class="flex flex-col gap-1">
              <label for="nasabah" class="text-sm font-bold">Nasabah</label>
              <select id="nasabah" v-model="idNasabah" class="input" required>
                <option value="" disabled>Pilih nasabah</option>
                <option v-for="n in nasabahAktif" :key="n.id" :value="n.id">
                  {{ n.nama_siswa }} ({{ n.kelas }})
                </option>
              </select>
              <p v-if="saldoTerpilih !== null" class="text-sm text-redup">Saldo saat ini {{ rupiah(saldoTerpilih) }}</p>
            </div>

            <div class="flex flex-col gap-1">
              <label for="nominal" class="text-sm font-bold">Nominal (Rp)</label>
              <input
                id="nominal"
                v-model="nominalTeks"
                class="input"
                type="number"
                inputmode="numeric"
                min="1"
                step="1"
                placeholder="10000"
                required
              />
            </div>

            <div class="flex flex-col gap-1">
              <label for="tanggal" class="text-sm font-bold">Tanggal</label>
              <input id="tanggal" v-model="tanggal" class="input" type="date" required />
            </div>

            <div class="flex flex-col gap-1">
              <label for="keterangan" class="text-sm font-bold">Keterangan (boleh kosong)</label>
              <input id="keterangan" v-model="keterangan" class="input" type="text" autocomplete="off" />
            </div>
          </div>

          <p v-if="galat" role="alert" class="rounded-kontrol bg-tarik-50 px-4 py-3 text-tarik-700">{{ galat }}</p>
          <p v-if="info" role="status" class="rounded-kontrol bg-setor-50 px-4 py-3 font-bold text-setor-700">{{ info }}</p>

          <div>
            <button type="submit" class="tombol tombol-utama" :disabled="mencatat">{{ copy.aksi.simpan }}</button>
          </div>
        </form>
      </section>

      <p v-else class="rounded-kontrol bg-biru-50 px-4 py-3 text-biru-700">
        Peran Tamu hanya bisa melihat riwayat. Ganti peran untuk mencatat transaksi.
      </p>

      <section class="rounded-kartu bg-permukaan p-5 shadow-kartu">
        <h2 class="text-lg font-extrabold">Riwayat</h2>

        <p v-if="galatDaftar" role="alert" class="mt-3 rounded-kontrol bg-tarik-50 px-4 py-3 text-tarik-700">
          {{ galatDaftar }}
        </p>

        <div class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div class="flex flex-col gap-1">
            <label for="f-jenis" class="text-sm font-bold">Jenis</label>
            <select id="f-jenis" v-model="filterJenis" class="input">
              <option value="">Semua jenis</option>
              <option value="Setor">Setor</option>
              <option value="Tarik">Tarik</option>
            </select>
          </div>
          <div class="flex flex-col gap-1">
            <label for="f-nasabah" class="text-sm font-bold">Nasabah</label>
            <select id="f-nasabah" v-model="filterNasabah" class="input">
              <option value="">Semua nasabah</option>
              <option v-for="n in semuaNasabah" :key="n.id" :value="n.id">{{ n.nama_siswa }} ({{ n.kelas }})</option>
            </select>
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
          <p v-if="rentangTerbalik" role="status" class="text-sm text-tarik-700">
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
          <div class="rounded-kontrol bg-biru-50 px-4 py-3">
            <dt class="text-sm text-biru-700">Selisih (setor dikurangi tarik)</dt>
            <dd class="text-lg font-extrabold text-biru-700">{{ rupiah(subtotal.saldo) }}</dd>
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
                    class="text-biru-700 hover:underline"
                  >
                    {{ namaNasabah[t.id_nasabah] }}
                  </RouterLink>
                  <span v-else>Nasabah dihapus</span>
                </td>
                <td class="py-2 pr-4">
                  <span
                    class="rounded-full px-2 py-0.5 font-bold"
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
  </AppShell>
</template>
