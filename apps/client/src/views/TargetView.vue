<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  bacaNominal,
  formatTanggal,
  pesanGalat,
  progresTargetAdmin,
  rupiah,
  saldoPerNasabah,
  tanggalLokal,
  type Nasabah,
  type TargetTabungan,
  type Transaksi,
} from '@gosave/shared'
import Ikon from '../components/Ikon.vue'
import Muncul from '../components/Muncul.vue'
import Pilihan, { type OpsiPilihan } from '../components/Pilihan.vue'
import TombolKonfirmasi from '../components/TombolKonfirmasi.vue'
import { getFitur, getRepo } from '../repo'

// Target tabungan: satu target untuk seluruh sekolah (tampil di beranda Tamu) dan target pribadi per nasabah.
const fitur = getFitur()
const hariIni = tanggalLokal()
const daftar = ref<TargetTabungan[]>([])
const nasabah = ref<Nasabah[]>([])
const transaksi = ref<Transaksi[]>([])
const memuat = ref(true)
const galat = ref('')
const info = ref('')
const menyimpan = ref(false)

const idUbah = ref<string | null>(null)
const untuk = ref<string>('sekolah') // 'sekolah' atau id nasabah
const nama = ref('')
const nominal = ref<number | string>('')
const tenggat = ref('')

async function muat() {
  try {
    const repo = getRepo()
    ;[daftar.value, nasabah.value, transaksi.value] = await Promise.all([fitur.semuaTarget(), repo.listNasabah(), repo.listTransaksi({})])
    galat.value = ''
  } catch (e) {
    galat.value = pesanGalat(e)
  } finally {
    memuat.value = false
  }
}
onMounted(muat)

const saldo = computed(() => saldoPerNasabah(transaksi.value))
const totalSekolah = computed(() => Object.values(saldo.value).reduce((a, b) => a + b, 0))
const namaNasabah = (id: string | null) => nasabah.value.find((n) => n.id === id)?.nama_siswa ?? 'Nasabah dihapus'
const ada = computed(() => daftar.value.some((t) => t.id_nasabah === null))
const aktif = computed(() => nasabah.value.filter((n) => n.status === 'aktif'))
const opsiUntuk = computed<OpsiPilihan[]>(() => [
  { nilai: 'sekolah', label: `Seluruh sekolah${ada.value ? ' (sudah ada)' : ''}`, nonaktif: ada.value && !(idUbah.value && untuk.value === 'sekolah') },
  ...aktif.value.map((n) => ({ nilai: n.id, label: `${n.nama_siswa} (${n.kelas})` })),
])
const progres = (t: TargetTabungan) => progresTargetAdmin(t.id_nasabah === null ? totalSekolah.value : (saldo.value[t.id_nasabah] ?? 0), t.nominal, t.tenggat, hariIni)

function reset() {
  idUbah.value = null
  untuk.value = ada.value ? (aktif.value[0]?.id ?? 'sekolah') : 'sekolah'
  nama.value = ''
  nominal.value = ''
  tenggat.value = ''
}
function ubah(t: TargetTabungan) {
  idUbah.value = t.id
  untuk.value = t.id_nasabah ?? 'sekolah'
  nama.value = t.nama
  nominal.value = t.nominal
  tenggat.value = t.tenggat ?? ''
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

async function kerjakan(f: () => Promise<unknown>, pesan: string) {
  menyimpan.value = true
  galat.value = ''
  try {
    await f()
    info.value = pesan
    await muat()
  } catch (e) {
    galat.value = pesanGalat(e)
  } finally {
    menyimpan.value = false
  }
}
const simpan = () =>
  kerjakan(async () => {
    const n = bacaNominal(nominal.value)
    await fitur.simpanTarget({ id: idUbah.value ?? undefined, id_nasabah: untuk.value === 'sekolah' ? null : untuk.value, nama: nama.value, nominal: n ?? 0, tenggat: tenggat.value || null })
    reset()
  }, 'Target disimpan.')
const hapus = (t: TargetTabungan) => kerjakan(() => fitur.hapusTarget(t.id), 'Target dihapus.')
</script>

<template>
  <div class="grid items-start gap-6 lg:grid-cols-[2fr_3fr]">
    <Muncul>
      <form class="kartu flex flex-col gap-3" @submit.prevent="simpan">
        <h2 class="flex items-center gap-2 text-lg font-extrabold"><Ikon nama="bendera" class="text-peran-600" saat-terlihat />{{ idUbah ? 'Ubah target' : 'Target baru' }}</h2>
        <div class="flex flex-col gap-1 font-bold">
          <label for="f-untuk">Untuk</label>
          <Pilihan id="f-untuk" v-model="untuk" :opsi="opsiUntuk" :nonaktif="!!idUbah" class="font-normal" />
        </div>
        <label class="flex flex-col gap-1 font-bold">Nama target
          <input v-model="nama" class="input font-normal" maxlength="100" required placeholder="Contoh: Study tour kelas 6" />
        </label>
        <label class="flex flex-col gap-1 font-bold">Nominal (Rp)
          <input v-model="nominal" type="number" inputmode="numeric" min="1" step="1" class="input font-normal" required />
        </label>
        <label class="flex flex-col gap-1 font-bold">Tenggat (opsional)
          <input v-model="tenggat" type="date" class="input font-normal" />
        </label>
        <p v-if="galat" role="alert" class="rounded-kontrol bg-galat-50 px-3 py-2 text-galat-700">{{ galat }}</p>
        <p v-else-if="info" role="status" class="rounded-kontrol bg-setor-50 px-3 py-2 text-setor-700">{{ info }}</p>
        <div class="flex gap-2">
          <button type="submit" class="tombol tombol-utama" :disabled="menyimpan">{{ idUbah ? 'Simpan perubahan' : 'Simpan target' }}</button>
          <button v-if="idUbah" type="button" class="tombol tombol-sekunder" @click="reset">Batal</button>
        </div>
      </form>
    </Muncul>

    <Muncul :tunda="100">
      <section class="kartu" aria-labelledby="judul-target-daftar">
        <h2 id="judul-target-daftar" class="text-lg font-extrabold">Semua target</h2>
        <div v-if="memuat" class="rangka mt-3 h-24"></div>
        <p v-else-if="!daftar.length" class="mt-3 text-redup">Belum ada target. Target sekolah tampil di beranda Tamu lengkap dengan hitung mundur.</p>
        <TransitionGroup v-else name="daftar" tag="ul" class="mt-3 flex flex-col gap-3">
          <li v-for="t in daftar" :key="t.id" class="rounded-kontrol border border-tinta p-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <p class="font-extrabold">{{ t.nama }}</p>
              <span class="lencana bg-peran-100 text-peran-800">{{ t.id_nasabah === null ? 'Seluruh sekolah' : namaNasabah(t.id_nasabah) }}</span>
            </div>
            <div class="mt-2 h-3 overflow-hidden border border-tinta bg-peran-100" role="progressbar" :aria-valuenow="progres(t).persen" aria-valuemin="0" aria-valuemax="100" :aria-label="`Kemajuan ${t.nama}`">
              <div class="h-full rounded-none bg-peran-600 transition-[width] duration-1000 ease-out" :style="{ width: progres(t).persen + '%' }"></div>
            </div>
            <p class="mt-1 flex flex-wrap justify-between gap-x-3 text-sm">
              <span class="font-bold text-peran-700">{{ progres(t).persen }}% dari {{ rupiah(t.nominal) }}</span>
              <span class="text-redup">
                <template v-if="progres(t).tercapai">Tercapai</template>
                <template v-else>Kurang {{ rupiah(progres(t).sisa) }}</template>
                <template v-if="t.tenggat"> · {{ progres(t).terlambat ? 'tenggat lewat' : formatTanggal(t.tenggat) }}</template>
              </span>
            </p>
            <div class="mt-2 flex gap-2">
              <button type="button" class="tombol tombol-kecil tombol-sekunder" :disabled="menyimpan" @click="ubah(t)">Ubah</button>
              <TombolKonfirmasi label="Hapus" kecil :disabled="menyimpan" @konfirmasi="hapus(t)" />
            </div>
          </li>
        </TransitionGroup>
      </section>
    </Muncul>
  </div>
</template>
