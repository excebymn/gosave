<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  formatTanggal,
  nasabahSering,
  pesanGalat,
  rupiah,
  saldoPerNasabah,
  tanggalLokal,
  type Nasabah,
  type Transaksi,
} from '@gosave/shared'
import HalftoneImg from '../../components/HalftoneImg.vue'
import Ikon from '../../components/Ikon.vue'
import Muncul from '../../components/Muncul.vue'
import PilihNasabah from '../../components/petugas/PilihNasabah.vue'
import RingkasanShift from '../../components/petugas/RingkasanShift.vue'
import { getRepo } from '../../repo'
import { useSesi } from '../../stores/sesi'

// Beranda Petugas: apa yang perlu dilihat sebelum mulai bekerja, dan jalan pintas ke pencatatan.
const sesi = useSesi()
const router = useRouter()

const nasabah = ref<Nasabah[]>([])
const transaksi = ref<Transaksi[]>([])
const memuat = ref(true)
const galat = ref('')
const hariIni = tanggalLokal()

onMounted(async () => {
  try {
    const repo = getRepo()
    const [n, t] = await Promise.all([repo.listNasabah(), repo.listTransaksi({})])
    nasabah.value = n
    transaksi.value = t
  } catch (e) {
    galat.value = pesanGalat(e)
  } finally {
    memuat.value = false
  }
})

const saldo = computed(() => saldoPerNasabah(transaksi.value))
const aktif = computed(() => new Set(nasabah.value.filter((n) => n.status === 'aktif').map((n) => n.id)))
const sering = computed(() => nasabahSering(transaksi.value, aktif.value, hariIni))
const namaNasabah = computed(() => Object.fromEntries(nasabah.value.map((n) => [n.id, n.nama_siswa])))

// Daftar terakhir: transaksi hari ini; bila belum ada, yang terbaru secara umum
const terakhirHariIni = computed(() => transaksi.value.filter((t) => t.tanggal === hariIni))
const terakhir = computed(() => (terakhirHariIni.value.length ? terakhirHariIni.value : transaksi.value).slice(0, 6))
const judulTerakhir = computed(() => (terakhirHariIni.value.length ? 'Transaksi hari ini' : 'Transaksi terbaru'))

const sapaan = computed(() => {
  const jam = new Date().getHours()
  return jam < 11 ? 'Selamat pagi' : jam < 15 ? 'Selamat siang' : jam < 18 ? 'Selamat sore' : 'Selamat malam'
})
const tanggalPanjang = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

function mulai(id: string) {
  router.push({ name: 'transaksi', query: { nasabah: id } })
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <p v-if="galat" role="alert" class="rounded-kontrol bg-galat-50 px-4 py-3 text-galat-700">{{ galat }}</p>

    <div v-if="memuat" class="flex flex-col gap-6" aria-busy="true" aria-label="Memuat">
      <div class="rangka h-28 rounded-kartu"></div>
      <div class="grid gap-3 sm:grid-cols-3"><div v-for="i in 3" :key="i" class="rangka h-24 rounded-kartu"></div></div>
      <div class="rangka h-64 rounded-kartu"></div>
    </div>

    <!-- Belum ada nasabah: ajakan memulai -->
    <Muncul v-else-if="!nasabah.length" class="kartu text-center">
      <HalftoneImg nama="kosong" class="mx-auto aspect-square w-48" />
      <p class="mt-2 text-lg font-extrabold">Belum ada nasabah</p>
      <p class="text-redup">Yuk, tambah yang pertama, lalu mulai mencatat tabungan.</p>
      <RouterLink v-if="sesi.boleh('nasabah.tambah')" :to="{ name: 'nasabah' }" class="tombol tombol-utama mt-4">Tambah nasabah</RouterLink>
    </Muncul>

    <template v-else>
      <Muncul>
        <section class="grid overflow-hidden border-[3px] border-tinta bg-peran-100 md:grid-cols-[1.5fr_1fr]">
          <div class="flex flex-col justify-between gap-8 p-6 sm:p-8">
            <p class="label text-peran-800">{{ tanggalPanjang }}</p>
            <div>
              <h1 class="judul-besar text-[clamp(3rem,9vw,6rem)] text-peran-900">{{ sapaan }}!</h1>
              <p class="mt-3 text-lg text-peran-900/80">Siap mencatat tabungan hari ini?</p>
              <RouterLink :to="{ name: 'transaksi' }" class="tombol tombol-utama mt-6 h-14 px-6 text-base">
                <Ikon nama="tambah" :ukuran="20" :tebal="2.8" />
                Catat transaksi
              </RouterLink>
            </div>
          </div>
          <div class="relative hidden min-h-56 overflow-hidden bg-latar md:block">
            <HalftoneImg nama="unduh" class="pointer-events-none absolute right-0 bottom-0 h-[118%] w-[118%] max-w-none translate-x-[8%]" />
          </div>
        </section>
      </Muncul>

      <RingkasanShift :transaksi="transaksi" :hari-ini="hariIni" :nama-saya="sesi.namaPetugas" />

      <div class="grid items-start gap-6 lg:grid-cols-2">
        <Muncul>
          <section class="kartu" aria-labelledby="judul-cari">
            <h2 id="judul-cari" class="flex items-center gap-2 text-lg font-extrabold">
              <Ikon nama="cari" class="text-peran-600" saat-terlihat />
              Cari nasabah
            </h2>
            <p class="mb-3 text-sm text-redup">Pilih nasabah untuk langsung mencatat setor atau tarik.</p>
            <PilihNasabah :nasabah="nasabah" :saldo="saldo" :sering="sering" :maks="5" @pilih="mulai" />
          </section>
        </Muncul>

        <Muncul :tunda="120">
          <section class="kartu" aria-labelledby="judul-terakhir">
            <div class="flex items-center justify-between gap-3">
              <h2 id="judul-terakhir" class="flex items-center gap-2 text-lg font-extrabold">
                <Ikon nama="daftar" class="text-peran-600" saat-terlihat />
                {{ judulTerakhir }}
              </h2>
              <RouterLink :to="{ name: 'transaksi' }" class="text-sm font-bold text-peran-700 hover:underline">Lihat semua</RouterLink>
            </div>

            <p v-if="!terakhir.length" class="mt-3 text-redup">Belum ada transaksi. Catat setoran pertama.</p>
            <ul v-else class="mt-3 flex flex-col">
              <li v-for="(t, i) in terakhir" :key="t.id">
                <Muncul :tunda="i * 50" class="flex items-center gap-3 border-t border-garis py-3 first:border-t-0">
                  <span
                    class="grid h-10 w-10 shrink-0 place-items-center"
                    :class="t.jenis_transaksi === 'Setor' ? 'bg-setor-50 text-setor-700' : 'bg-tarik-50 text-tarik-700'"
                  >
                    <Ikon :nama="t.jenis_transaksi === 'Setor' ? 'panahAtas' : 'panahBawah'" :ukuran="18" :tebal="2.8" />
                  </span>
                  <div class="min-w-0 flex-1">
                    <p class="truncate font-bold">{{ namaNasabah[t.id_nasabah] ?? 'Nasabah dihapus' }}</p>
                    <p class="truncate text-sm text-redup">{{ t.jenis_transaksi }} · {{ formatTanggal(t.tanggal) }} · {{ t.petugas }}</p>
                  </div>
                  <p class="shrink-0 font-extrabold" :class="t.jenis_transaksi === 'Setor' ? 'text-setor-700' : 'text-tarik-700'">
                    {{ t.jenis_transaksi === 'Setor' ? '+' : '-' }}{{ rupiah(t.nominal) }}
                  </p>
                </Muncul>
              </li>
            </ul>
          </section>
        </Muncul>
      </div>
    </template>
  </div>
</template>
