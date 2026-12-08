<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  aktivitasPetugas,
  arusHarian,
  arusMingguan,
  bandingkanPeriode,
  formatTanggal,
  nasabahPasif,
  penabungTeratas,
  pesanGalat,
  progresTargetAdmin,
  rupiah,
  saldoPerNasabah,
  susunKelas,
  tanggalLokal,
  type LogAktivitas,
  type Nasabah,
  type Pengumuman,
  type Ringkasan,
  type TargetTabungan,
  type Transaksi,
} from '@gosave/shared'
import AngkaNaik from '../../components/AngkaNaik.vue'
import DaftarPeringkat from '../../components/admin/DaftarPeringkat.vue'
import GrafikArus from '../../components/admin/GrafikArus.vue'
import KartuKpi from '../../components/admin/KartuKpi.vue'
import HalftoneImg from '../../components/HalftoneImg.vue'
import Ikon from '../../components/Ikon.vue'
import Muncul from '../../components/Muncul.vue'
import { getFitur, getRepo } from '../../repo'

// Dasbor Admin: gambaran seluruh tabungan sekolah dalam satu layar. Semua angka dihitung dari data
// yang sama dengan halaman lain (fungsi murni di packages/shared/src/admin.ts).
const hariIni = tanggalLokal()
const nasabah = ref<Nasabah[]>([])
const transaksi = ref<Transaksi[]>([])
const ringkasan = ref<Ringkasan>({ setor: 0, tarik: 0, saldo: 0 })
const target = ref<TargetTabungan | null>(null)
const pengumuman = ref<Pengumuman[]>([])
const log = ref<LogAktivitas[]>([])
const memuat = ref(true)
const galat = ref('')
const periode = ref<'hari' | 'minggu'>('hari')

onMounted(async () => {
  try {
    const repo = getRepo()
    const fitur = getFitur()
    const [n, t, r] = await Promise.all([repo.listNasabah(), repo.listTransaksi({}), repo.ringkasan()])
    nasabah.value = n
    transaksi.value = t
    ringkasan.value = r
    // Fitur tambahan boleh gagal tanpa merusak dasbor (misalnya 0003 belum dijalankan di Supabase)
    const [tg, p, l] = await Promise.allSettled([fitur.targetSekolah(), fitur.semuaPengumuman(), fitur.daftarLog(8)])
    if (tg.status === 'fulfilled') target.value = tg.value
    if (p.status === 'fulfilled') pengumuman.value = p.value
    if (l.status === 'fulfilled') log.value = l.value
    if ([tg, p, l].some((x) => x.status === 'rejected')) {
      galat.value = 'Sebagian fitur (target, pengumuman, log) belum bisa dimuat. Pastikan 0003_fitur_admin.sql sudah dijalankan.'
    }
  } catch (e) {
    galat.value = pesanGalat(e)
  } finally {
    memuat.value = false
  }
})

const sapaan = computed(() => {
  const jam = new Date().getHours()
  return jam < 11 ? 'Selamat pagi' : jam < 15 ? 'Selamat siang' : jam < 18 ? 'Selamat sore' : 'Selamat malam'
})
const banding = computed(() => bandingkanPeriode(transaksi.value, hariIni, 7))
const titik = computed(() => (periode.value === 'hari' ? arusHarian(transaksi.value, hariIni, 14) : arusMingguan(transaksi.value, hariIni, 8)))
const kelas = computed(() => susunKelas(nasabah.value, transaksi.value))
const teratas = computed(() => penabungTeratas(nasabah.value, transaksi.value, 5))
const petugas = computed(() => aktivitasPetugas(transaksi.value, hariIni, 30).slice(0, 5))
const pasif = computed(() => nasabahPasif(nasabah.value, transaksi.value, hariIni, 30))
const aktifJumlah = computed(() => nasabah.value.filter((n) => n.status === 'aktif').length)
const progres = computed(() => (target.value ? progresTargetAdmin(Math.max(0, ringkasan.value.saldo), target.value.nominal, target.value.tenggat, hariIni) : null))
const tayang = computed(() => pengumuman.value.filter((p) => p.aktif && (!p.tampil_sampai || p.tampil_sampai >= hariIni)))
const saldo = computed(() => saldoPerNasabah(transaksi.value))
const rataRata = (n: number) => rupiah(n)
const kali = (n: number) => `${n} transaksi`
const waktuLog = (iso: string) => new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
</script>

<template>
  <div class="flex flex-col gap-6">
    <p v-if="galat" role="alert" class="rounded-kontrol bg-galat-50 px-4 py-3 text-galat-700">{{ galat }}</p>

    <div v-if="memuat" class="flex flex-col gap-6" aria-busy="true" aria-label="Memuat">
      <div class="rangka h-56"></div>
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><div v-for="i in 4" :key="i" class="rangka h-32 rounded-kartu"></div></div>
      <div class="rangka h-80 rounded-kartu"></div>
    </div>

    <template v-else>
      <!-- Hero: saldo mengendap + jalan pintas -->
      <Muncul>
        <section class="grid overflow-hidden border-[3px] border-tinta bg-peran-700 text-white md:grid-cols-[1.6fr_1fr]">
          <div class="p-6 sm:p-8">
            <p class="label text-peran-100">{{ sapaan }}, Admin · Saldo mengendap seluruh sekolah</p>
            <p class="judul-besar mt-5 text-[clamp(2.4rem,7.5vw,5.2rem)] tabular-nums"><AngkaNaik :nilai="ringkasan.saldo" :durasi="1200" /></p>
            <p class="mt-3 text-peran-100">{{ aktifJumlah }} nasabah aktif · {{ transaksi.length }} transaksi tercatat</p>
            <div class="mt-6 flex flex-wrap gap-2">
              <RouterLink :to="{ name: 'transaksi' }" class="tombol tombol-koin"><Ikon nama="tambah" :ukuran="18" :tebal="2.8" />Catat transaksi</RouterLink>
              <RouterLink :to="{ name: 'nasabah' }" class="tombol border-white/50 text-white hover:bg-white hover:text-tinta"><Ikon nama="nasabah" :ukuran="18" />Nasabah</RouterLink>
              <RouterLink :to="{ name: 'pengumuman' }" class="tombol border-white/50 text-white hover:bg-white hover:text-tinta"><Ikon nama="lonceng" :ukuran="18" />Pengumuman baru</RouterLink>
            </div>
          </div>
          <div class="relative hidden min-h-60 overflow-hidden bg-latar md:block">
            <HalftoneImg nama="admin-dashboard" peran="admin" class="pointer-events-none absolute right-0 bottom-0 h-[118%] w-[118%] max-w-none translate-x-[10%]" />
          </div>
        </section>
      </Muncul>

      <!-- KPI 7 hari -->
      <section class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Ringkasan 7 hari terakhir">
        <Muncul><KartuKpi label="Setoran 7 hari" :nilai="banding.sekarang.setor" :delta="banding.delta.setor" ikon="panahAtas" /></Muncul>
        <Muncul :tunda="70"><KartuKpi label="Penarikan 7 hari" :nilai="banding.sekarang.tarik" :delta="banding.delta.tarik" ikon="panahBawah" /></Muncul>
        <Muncul :tunda="140"><KartuKpi label="Arus bersih 7 hari" :nilai="banding.sekarang.bersih" :delta="banding.delta.bersih" ikon="grafik" /></Muncul>
        <Muncul :tunda="210"><KartuKpi label="Transaksi 7 hari" :nilai="banding.sekarang.jumlah" :delta="banding.delta.jumlah" ikon="transaksi" :format="(n: number) => `${n}`" /></Muncul>
      </section>

      <!-- Arus kas + target dan pengumuman -->
      <div class="grid items-start gap-6 xl:grid-cols-[2fr_1fr]">
        <Muncul>
          <section class="kartu" aria-labelledby="judul-arus">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <h2 id="judul-arus" class="flex items-center gap-2 text-lg font-extrabold"><Ikon nama="grafik" class="text-peran-600" saat-terlihat />Arus kas</h2>
              <div class="inline-flex border-2 border-tinta text-sm font-bold" role="group" aria-label="Periode">
                <button type="button" class="px-3 py-1" :class="periode === 'hari' ? 'bg-tinta text-white' : 'text-tinta hover:bg-peran-100'" :aria-pressed="periode === 'hari'" @click="periode = 'hari'">14 hari</button>
                <button type="button" class="px-3 py-1" :class="periode === 'minggu' ? 'bg-tinta text-white' : 'text-tinta hover:bg-peran-100'" :aria-pressed="periode === 'minggu'" @click="periode = 'minggu'">8 pekan</button>
              </div>
            </div>
            <GrafikArus :titik="titik" :satuan="periode" class="mt-3" />
          </section>
        </Muncul>

        <div class="flex flex-col gap-6">
          <Muncul :tunda="100">
            <section class="kartu" aria-labelledby="judul-target">
              <div class="flex items-center justify-between gap-2">
                <h2 id="judul-target" class="flex items-center gap-2 text-lg font-extrabold"><Ikon nama="bendera" class="text-peran-600" saat-terlihat />Target sekolah</h2>
                <RouterLink :to="{ name: 'target' }" class="text-sm font-bold text-peran-700 hover:underline">Atur</RouterLink>
              </div>
              <template v-if="target && progres">
                <p class="mt-2 font-bold">{{ target.nama }}</p>
                <div class="mt-3 h-4 overflow-hidden border border-tinta bg-peran-100" role="progressbar" :aria-valuenow="progres.persen" aria-valuemin="0" aria-valuemax="100" aria-label="Kemajuan target">
                  <div class="h-full rounded-none bg-peran-600 transition-[width] duration-1000 ease-out" :style="{ width: progres.persen + '%' }"></div>
                </div>
                <p class="mt-2 flex justify-between text-sm"><span class="font-bold text-peran-700">{{ progres.persen }}%</span><span class="text-redup">{{ rupiah(target.nominal) }}</span></p>
                <p class="text-sm text-redup">
                  <template v-if="progres.tercapai">Target tercapai.</template>
                  <template v-else>Kurang {{ rupiah(progres.sisa) }}<template v-if="progres.hariSisa !== null && progres.hariSisa >= 0">, {{ progres.hariSisa }} hari lagi</template><template v-if="progres.terlambat">, tenggat sudah lewat</template>.</template>
                </p>
              </template>
              <p v-else class="mt-2 text-redup">Belum ada target. Tamu akan melihat target ini di berandanya.</p>
            </section>
          </Muncul>

          <Muncul :tunda="160">
            <section class="kartu" aria-labelledby="judul-info">
              <div class="flex items-center justify-between gap-2">
                <h2 id="judul-info" class="flex items-center gap-2 text-lg font-extrabold"><Ikon nama="lonceng" class="text-peran-600" saat-terlihat />Pengumuman tayang</h2>
                <RouterLink :to="{ name: 'pengumuman' }" class="text-sm font-bold text-peran-700 hover:underline">Kelola</RouterLink>
              </div>
              <p v-if="!tayang.length" class="mt-2 text-redup">Tidak ada pengumuman yang tayang.</p>
              <ul v-else class="mt-2 flex flex-col gap-2">
                <li v-for="p in tayang.slice(0, 3)" :key="p.id" class="rounded-kontrol bg-latar px-3 py-2">
                  <p class="font-bold">{{ p.judul }}</p>
                  <p v-if="p.tampil_sampai" class="text-xs text-redup">Tayang sampai {{ formatTanggal(p.tampil_sampai) }}</p>
                </li>
              </ul>
            </section>
          </Muncul>
        </div>
      </div>

      <!-- Peringkat -->
      <div class="grid items-start gap-6 lg:grid-cols-3">
        <Muncul>
          <section class="kartu" aria-labelledby="judul-kelas">
            <div class="flex items-center justify-between gap-2">
              <h2 id="judul-kelas" class="flex items-center gap-2 text-lg font-extrabold"><Ikon nama="kelas" class="text-peran-600" saat-terlihat />Kelas teratas</h2>
              <RouterLink :to="{ name: 'kelas' }" class="text-sm font-bold text-peran-700 hover:underline">Semua</RouterLink>
            </div>
            <p class="text-sm text-redup">Rata-rata saldo per siswa</p>
            <DaftarPeringkat :baris="kelas.slice(0, 5).map((k) => ({ id: k.kelas, judul: 'Kelas ' + k.kelas, keterangan: k.anggota + ' siswa', nilai: k.rataRata }))" :format="rataRata" kosong="Belum ada nasabah." />
          </section>
        </Muncul>
        <Muncul :tunda="80">
          <section class="kartu" aria-labelledby="judul-top">
            <h2 id="judul-top" class="flex items-center gap-2 text-lg font-extrabold"><Ikon nama="bintang" class="text-peran-600" saat-terlihat />Saldo terbesar</h2>
            <p class="text-sm text-redup">Lima nasabah aktif</p>
            <DaftarPeringkat :baris="teratas.map((t) => ({ id: t.id, judul: t.nama, keterangan: t.kelas, nilai: t.saldo }))" :format="rupiah" kosong="Belum ada saldo." />
          </section>
        </Muncul>
        <Muncul :tunda="160">
          <section class="kartu" aria-labelledby="judul-petugas">
            <h2 id="judul-petugas" class="flex items-center gap-2 text-lg font-extrabold"><Ikon nama="nasabah" class="text-peran-600" saat-terlihat />Aktivitas petugas</h2>
            <p class="text-sm text-redup">Transaksi dicatat, 30 hari terakhir</p>
            <DaftarPeringkat :baris="petugas.map((p) => ({ id: p.petugas, judul: p.petugas, nilai: p.jumlah }))" :format="kali" kosong="Belum ada transaksi bulan ini." />
          </section>
        </Muncul>
      </div>

      <!-- Perlu perhatian + log -->
      <div class="grid items-start gap-6 lg:grid-cols-2">
        <Muncul>
          <section class="kartu" aria-labelledby="judul-pasif">
            <h2 id="judul-pasif" class="flex items-center gap-2 text-lg font-extrabold"><Ikon nama="lonceng" class="text-peran-600" saat-terlihat />Lama tidak menabung</h2>
            <p class="text-sm text-redup">Nasabah aktif tanpa transaksi 30 hari terakhir: {{ pasif.length }}</p>
            <p v-if="!pasif.length" class="mt-3 text-redup">Semua nasabah aktif menabung bulan ini.</p>
            <ul v-else class="mt-3 flex flex-col">
              <li v-for="p in pasif.slice(0, 6)" :key="p.id" class="flex items-center justify-between gap-3 border-t border-garis py-2 first:border-t-0">
                <RouterLink :to="{ name: 'nasabah-detail', params: { id: p.id } }" class="min-w-0 truncate font-bold hover:underline">{{ p.nama }} <span class="font-normal text-redup">{{ p.kelas }}</span></RouterLink>
                <span class="shrink-0 text-sm text-redup">{{ p.hariSunyi === null ? 'Belum pernah' : `${p.hariSunyi} hari lalu` }}<template v-if="saldo[p.id]"> · {{ rupiah(saldo[p.id] ?? 0) }}</template></span>
              </li>
            </ul>
          </section>
        </Muncul>
        <Muncul :tunda="80">
          <section class="kartu" aria-labelledby="judul-log">
            <div class="flex items-center justify-between gap-2">
              <h2 id="judul-log" class="flex items-center gap-2 text-lg font-extrabold"><Ikon nama="daftar" class="text-peran-600" saat-terlihat />Aktivitas terbaru</h2>
              <RouterLink :to="{ name: 'log' }" class="text-sm font-bold text-peran-700 hover:underline">Log dan ekspor</RouterLink>
            </div>
            <p v-if="!log.length" class="mt-3 text-redup">Belum ada aktivitas tercatat.</p>
            <ul v-else class="mt-3 flex flex-col">
              <li v-for="l in log" :key="l.id" class="border-t border-garis py-2 first:border-t-0">
                <p class="text-sm"><span class="font-bold">{{ l.nama_pengguna }}</span> · {{ l.aksi }} {{ l.objek }}</p>
                <p class="truncate text-sm text-redup">{{ l.rincian }} · {{ waktuLog(l.waktu) }}</p>
              </li>
            </ul>
          </section>
        </Muncul>
      </div>
    </template>
  </div>
</template>
