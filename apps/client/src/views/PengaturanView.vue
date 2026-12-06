<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { PERAN_INFO, pesanGalat, tanggalLokal } from '@gosave/shared'
import AppShell from '../components/AppShell.vue'
import TombolKonfirmasi from '../components/TombolKonfirmasi.vue'
import {
  buatCadangan,
  hitungData,
  isiDataContoh,
  pulihkanCadangan,
  resetDemo,
  type JumlahData,
} from '../repo/demo'
import { supabaseTersedia } from '../online/client'
import { bisaDipasang, pasangAplikasi } from '../pwa'
import { useSesi } from '../stores/sesi'

const router = useRouter()
const sesi = useSesi()

const web = import.meta.env.MODE !== 'native'
const BATAS_BERKAS = 5 * 1024 * 1024 // 5 MB, jauh di atas ukuran data sekolah

const jumlah = ref<JumlahData>({ nasabah: 0, transaksi: 0 })
const pesan = ref('')
const galat = ref('')
const sibuk = ref(false)
const teksImpor = ref('')

async function muatJumlah() {
  jumlah.value = await hitungData()
}

// Menjalankan satu aksi dan menampilkan hasilnya sebagai pesan sukses atau galat
async function jalankan(aksi: () => Promise<string>) {
  pesan.value = ''
  galat.value = ''
  sibuk.value = true
  try {
    pesan.value = await aksi()
    await muatJumlah()
  } catch (e) {
    galat.value = pesanGalat(e)
  } finally {
    sibuk.value = false
  }
}

const isiContoh = () =>
  jalankan(async () => {
    const j = await isiDataContoh()
    return `Data contoh terisi: ${j.nasabah} nasabah dan ${j.transaksi} transaksi.`
  })

const hapusSemua = () =>
  jalankan(async () => {
    await resetDemo()
    return 'Semua data sudah dihapus.'
  })

function simpanBerkas(nama: string, teks: string) {
  const url = URL.createObjectURL(new Blob([teks], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = nama
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const unduhCadangan = () =>
  jalankan(async () => {
    const c = await buatCadangan()
    simpanBerkas(`gosave-cadangan-${tanggalLokal()}.json`, JSON.stringify(c, null, 2))
    return `Cadangan dibuat: ${c.nasabah.length} nasabah dan ${c.transaksi_tabungan.length} transaksi.`
  })

const salinCadangan = () =>
  jalankan(async () => {
    const c = await buatCadangan()
    await navigator.clipboard.writeText(JSON.stringify(c))
    return 'Cadangan disalin. Tempel di tempat yang aman, misalnya catatan atau pesan ke dirimu sendiri.'
  })

async function pilihBerkas(e: Event) {
  const berkas = (e.target as HTMLInputElement).files?.[0]
  if (!berkas) return
  galat.value = ''
  if (berkas.size > BATAS_BERKAS) {
    galat.value = 'Berkas terlalu besar untuk cadangan GoSave.'
    return
  }
  teksImpor.value = await berkas.text()
}

const pulihkan = () =>
  jalankan(async () => {
    const j = await pulihkanCadangan(teksImpor.value)
    teksImpor.value = ''
    return `Cadangan dipulihkan: ${j.nasabah} nasabah dan ${j.transaksi} transaksi.`
  })

async function gantiPeran() {
  await sesi.keluar()
  router.push({ name: 'pilih-mode' })
}

async function pindahKeOnline() {
  await sesi.keluar()
  router.push({ name: 'pilih-mode' }) // halaman awal menghubungi server dulu, lalu menawarkan pilihan
}

async function pindahKeDemo() {
  await sesi.keluar()
  router.push({ name: 'pilih-mode', query: { mode: 'demo' } })
}

onMounted(() => {
  if (sesi.mode === 'demo') muatJumlah() // hitungan ini hanya untuk data lokal Mode Demo
})
</script>

<template>
  <AppShell>
    <div class="flex flex-col gap-5">
      <h1 class="text-2xl font-extrabold">Pengaturan</h1>

      <section class="rounded-kartu bg-permukaan p-5 shadow-kartu">
        <h2 class="text-lg font-extrabold">{{ sesi.mode === 'online' ? 'Akun' : 'Peran' }}</h2>
        <p class="mt-1 text-redup">
          <template v-if="sesi.mode === 'online' && sesi.peran !== 'tamu'">
            Masuk sebagai <strong class="text-tinta">{{ sesi.namaOnline }}</strong>
            ({{ sesi.peran ? PERAN_INFO[sesi.peran].label : '' }}).
          </template>
          <template v-else>
            Kamu masuk sebagai <strong class="text-tinta">{{ sesi.peran ? PERAN_INFO[sesi.peran].label : '' }}</strong>.
            {{ sesi.peran ? PERAN_INFO[sesi.peran].deskripsi + '.' : '' }}
          </template>
        </p>
        <button type="button" class="tombol tombol-sekunder mt-3" @click="gantiPeran">
          {{ sesi.mode === 'online' ? 'Keluar' : 'Ganti peran' }}
        </button>
      </section>

      <section class="rounded-kartu bg-permukaan p-5 shadow-kartu">
        <h2 class="text-lg font-extrabold">Mode</h2>
        <p v-if="sesi.mode === 'online'" class="mt-1 text-redup">
          Sekarang memakai <strong class="text-tinta">Mode Online</strong>: data tersimpan di server dan dipakai bersama
          semua perangkat.
        </p>
        <p v-else class="mt-1 text-redup">
          Sekarang memakai <strong class="text-tinta">Mode Demo</strong>: data tersimpan di perangkat ini dan tidak
          perlu internet.
          <template v-if="!supabaseTersedia"> Mode Online belum diaktifkan di aplikasi ini.</template>
        </p>
        <button v-if="sesi.mode === 'online'" type="button" class="tombol tombol-sekunder mt-3" @click="pindahKeDemo">
          Pindah ke Mode Demo
        </button>
        <button v-else-if="supabaseTersedia" type="button" class="tombol tombol-sekunder mt-3" @click="pindahKeOnline">
          Pindah ke Mode Online
        </button>
      </section>

      <p v-if="pesan" role="status" class="rounded-kontrol bg-setor-50 px-4 py-3 font-bold text-setor-700">{{ pesan }}</p>
      <p v-if="galat" role="alert" class="rounded-kontrol bg-tarik-50 px-4 py-3 text-tarik-700">{{ galat }}</p>

      <section v-if="sesi.boleh('demo.kelola')" class="flex flex-col gap-6 rounded-kartu bg-permukaan p-5 shadow-kartu">
        <div>
          <h2 class="text-lg font-extrabold">Data demo</h2>
          <p class="mt-1 text-redup">
            Saat ini ada {{ jumlah.nasabah }} nasabah dan {{ jumlah.transaksi }} transaksi di perangkat ini.
          </p>
        </div>

        <div>
          <h3 class="font-extrabold">Data contoh</h3>
          <p class="mt-1 text-sm text-redup">
            Mengisi delapan nasabah dengan riwayat tiga bulan, untuk mencoba semua fitur.
            <span v-if="jumlah.nasabah > 0">Hanya bisa saat data masih kosong.</span>
          </p>
          <button
            type="button"
            class="tombol tombol-utama mt-3"
            :disabled="sibuk || jumlah.nasabah > 0"
            @click="isiContoh"
          >
            Isi data contoh
          </button>
        </div>

        <div>
          <h3 class="font-extrabold">Ekspor cadangan</h3>
          <p class="mt-1 text-sm text-redup">
            Menyimpan seluruh data ke satu berkas JSON. Di aplikasi Android, berkas unduhan bisa saja tidak tersimpan:
            pakai “Salin cadangan” lalu tempel ke catatan atau pesan.
          </p>
          <div class="mt-3 flex flex-wrap gap-3">
            <button type="button" class="tombol tombol-sekunder" :disabled="sibuk" @click="unduhCadangan">
              Unduh cadangan (.json)
            </button>
            <button type="button" class="tombol tombol-sekunder" :disabled="sibuk" @click="salinCadangan">
              Salin cadangan
            </button>
          </div>
        </div>

        <div>
          <h3 class="font-extrabold">Impor cadangan</h3>
          <p class="mt-1 text-sm text-redup">
            Pilih berkas cadangan, atau tempel isinya. Seluruh data sekarang akan <strong>diganti</strong>.
          </p>
          <label for="berkas" class="sr-only">Pilih berkas cadangan</label>
          <input id="berkas" type="file" accept=".json,application/json" class="input mt-3" @change="pilihBerkas" />
          <label for="tempel" class="sr-only">Atau tempel isi cadangan</label>
          <textarea
            id="tempel"
            v-model="teksImpor"
            class="input mt-3 h-28 font-mono text-sm"
            placeholder="Atau tempel isi cadangan di sini"
            spellcheck="false"
          />
          <div class="mt-3">
            <TombolKonfirmasi
              label="Pulihkan cadangan"
              label-yakin="Yakin? Data sekarang diganti"
              :disabled="sibuk || !teksImpor.trim()"
              @konfirmasi="pulihkan"
            />
          </div>
        </div>

        <div>
          <h3 class="font-extrabold">Hapus semua data</h3>
          <p class="mt-1 text-sm text-redup">Mengosongkan nasabah dan transaksi di perangkat ini. Tidak bisa dibatalkan.</p>
          <div class="mt-3">
            <TombolKonfirmasi
              label="Hapus semua data"
              :disabled="sibuk || (jumlah.nasabah === 0 && jumlah.transaksi === 0)"
              @konfirmasi="hapusSemua"
            />
          </div>
        </div>
      </section>

      <p v-else-if="sesi.mode === 'demo'" class="rounded-kontrol bg-biru-50 px-4 py-3 text-biru-700">
        Data demo hanya bisa dikelola oleh Admin. Ganti peran untuk membukanya.
      </p>
      <p v-else class="rounded-kontrol bg-biru-50 px-4 py-3 text-biru-700">
        Data Mode Online tersimpan di server. Cadangan dan pengelolaan akun dilakukan lewat dashboard Supabase.
      </p>

      <section v-if="bisaDipasang" class="rounded-kartu bg-permukaan p-5 shadow-kartu">
        <h2 class="text-lg font-extrabold">Pasang aplikasi</h2>
        <p class="mt-1 text-redup">Pasang GoSave di perangkat ini agar terbuka seperti aplikasi biasa dan bisa dipakai offline.</p>
        <button type="button" class="tombol tombol-utama mt-3" @click="pasangAplikasi">Pasang GoSave</button>
      </section>

      <p v-if="web" class="text-sm text-redup">
        Mau pakai di HP atau komputer?
        <RouterLink :to="{ name: 'unduh' }" class="font-bold text-biru-700 hover:underline">Unduh aplikasinya.</RouterLink>
      </p>
    </div>
  </AppShell>
</template>
