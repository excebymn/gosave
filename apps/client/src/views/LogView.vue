<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { keCsv, pesanGalat, tanggalLokal, type LogAktivitas, type Nasabah, type Transaksi } from '@gosave/shared'
import Ikon from '../components/Ikon.vue'
import Muncul from '../components/Muncul.vue'
import Pilihan, { type OpsiPilihan } from '../components/Pilihan.vue'
import { getFitur, getRepo } from '../repo'
import { unduhTeks } from '../utils/unduh'

// Log aktivitas (siapa mengubah apa) dan ekspor CSV. Di Mode Online log diisi trigger database dan tidak bisa diubah.
const log = ref<LogAktivitas[]>([])
const memuat = ref(true)
const galat = ref('')
const info = ref('')
const objek = ref('semua')
const sibuk = ref(false)

onMounted(async () => {
  try {
    log.value = await getFitur().daftarLog(300)
  } catch (e) {
    galat.value = pesanGalat(e)
  } finally {
    memuat.value = false
  }
})

const objekAda = computed(() => [...new Set(log.value.map((l) => l.objek))].sort())
const opsiObjek = computed<OpsiPilihan[]>(() => [{ nilai: 'semua', label: 'Semua' }, ...objekAda.value.map((o) => ({ nilai: o, label: o }))])
const tampil = computed(() => (objek.value === 'semua' ? log.value : log.value.filter((l) => l.objek === objek.value)))
const waktu = (iso: string) => new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

async function ekspor(jenis: 'nasabah' | 'transaksi' | 'log') {
  sibuk.value = true
  galat.value = ''
  info.value = ''
  try {
    const repo = getRepo()
    let csv = ''
    if (jenis === 'nasabah') {
      const [n, t] = await Promise.all([repo.listNasabah(), repo.listTransaksi({})])
      const saldo = new Map<string, number>()
      for (const x of t) saldo.set(x.id_nasabah, (saldo.get(x.id_nasabah) ?? 0) + (x.jenis_transaksi === 'Setor' ? x.nominal : -x.nominal))
      csv = keCsv<Nasabah>(n, [
        { judul: 'No. rekening', nilai: (b) => b.no_rekening },
        { judul: 'Nama siswa', nilai: (b) => b.nama_siswa },
        { judul: 'Kelas', nilai: (b) => b.kelas },
        { judul: 'Status', nilai: (b) => b.status },
        { judul: 'Saldo', nilai: (b) => saldo.get(b.id) ?? 0 },
      ])
    } else if (jenis === 'transaksi') {
      const [n, t] = await Promise.all([repo.listNasabah(), repo.listTransaksi({})])
      const nama = new Map(n.map((x) => [x.id, x]))
      csv = keCsv<Transaksi>(t, [
        { judul: 'Tanggal', nilai: (b) => b.tanggal },
        { judul: 'No. rekening', nilai: (b) => nama.get(b.id_nasabah)?.no_rekening },
        { judul: 'Nama siswa', nilai: (b) => nama.get(b.id_nasabah)?.nama_siswa },
        { judul: 'Jenis', nilai: (b) => b.jenis_transaksi },
        { judul: 'Nominal', nilai: (b) => b.nominal },
        { judul: 'Petugas', nilai: (b) => b.petugas },
        { judul: 'Keterangan', nilai: (b) => b.keterangan },
      ])
    } else {
      csv = keCsv<LogAktivitas>(await getFitur().daftarLog(1000), [
        { judul: 'Waktu', nilai: (b) => b.waktu },
        { judul: 'Pengguna', nilai: (b) => b.nama_pengguna },
        { judul: 'Aksi', nilai: (b) => b.aksi },
        { judul: 'Objek', nilai: (b) => b.objek },
        { judul: 'Rincian', nilai: (b) => b.rincian },
      ])
    }
    unduhTeks(`gosave-${jenis}-${tanggalLokal()}.csv`, csv)
    info.value = 'Berkas CSV dibuat. Di aplikasi Android, unduhan bisa saja tidak tersimpan: bila begitu, ekspor dari versi web.'
  } catch (e) {
    galat.value = pesanGalat(e)
  } finally {
    sibuk.value = false
  }
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <Muncul>
      <section class="kartu" aria-labelledby="judul-ekspor">
        <h2 id="judul-ekspor" class="flex items-center gap-2 text-lg font-extrabold"><Ikon nama="unduh" class="text-peran-600" saat-terlihat />Ekspor data (CSV)</h2>
        <p class="text-sm text-redup">Dibuka di Excel atau Google Sheets. Sel yang diawali = + - @ diberi tanda petik agar tidak dijalankan sebagai rumus.</p>
        <div class="mt-3 flex flex-wrap gap-2">
          <button type="button" class="tombol tombol-sekunder gap-2" :disabled="sibuk" @click="ekspor('nasabah')"><Ikon nama="nasabah" :ukuran="18" />Nasabah dan saldo</button>
          <button type="button" class="tombol tombol-sekunder gap-2" :disabled="sibuk" @click="ekspor('transaksi')"><Ikon nama="transaksi" :ukuran="18" />Semua transaksi</button>
          <button type="button" class="tombol tombol-sekunder gap-2" :disabled="sibuk" @click="ekspor('log')"><Ikon nama="daftar" :ukuran="18" />Log aktivitas</button>
        </div>
        <p v-if="info" role="status" class="mt-3 rounded-kontrol bg-setor-50 px-3 py-2 text-setor-700">{{ info }}</p>
      </section>
    </Muncul>

    <p v-if="galat" role="alert" class="rounded-kontrol bg-galat-50 px-4 py-3 text-galat-700">{{ galat }}</p>

    <Muncul :tunda="80">
      <section class="kartu" aria-labelledby="judul-log-semua">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h2 id="judul-log-semua" class="text-lg font-extrabold">Log aktivitas</h2>
          <div class="flex items-center gap-2 text-sm font-bold">
            <label for="f-objek">Objek</label>
            <Pilihan id="f-objek" v-model="objek" :opsi="opsiObjek" class="w-auto min-w-36 py-1 font-normal" />
          </div>
        </div>
        <div v-if="memuat" class="rangka mt-3 h-32"></div>
        <p v-else-if="!tampil.length" class="mt-3 text-redup">Belum ada aktivitas tercatat.</p>
        <div v-else class="mt-3 overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead class="text-redup"><tr><th class="py-2 pr-4 font-bold">Waktu</th><th class="py-2 pr-4 font-bold">Pengguna</th><th class="py-2 pr-4 font-bold">Aksi</th><th class="py-2 font-bold">Rincian</th></tr></thead>
            <tbody>
              <tr v-for="l in tampil" :key="l.id" class="border-t border-garis">
                <td class="py-2 pr-4 whitespace-nowrap">{{ waktu(l.waktu) }}</td>
                <td class="py-2 pr-4">{{ l.nama_pengguna }}</td>
                <td class="py-2 pr-4 whitespace-nowrap">{{ l.aksi }} {{ l.objek }}</td>
                <td class="py-2 break-words">{{ l.rincian }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p class="mt-3 text-xs text-redup">Menampilkan 300 aktivitas terbaru. Ekspor memuat hingga 1000.</p>
      </section>
    </Muncul>
  </div>
</template>
