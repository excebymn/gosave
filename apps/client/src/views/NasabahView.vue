<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  copy,
  pesanGalat,
  rupiah,
  samarkanRekening,
  saldoPerNasabah,
  type Nasabah,
  type StatusNasabah,
} from '@gosave/shared'
import AppShell from '../components/AppShell.vue'
import { getRepo } from '../repo'
import { useSesi } from '../stores/sesi'

const sesi = useSesi()
const repo = getRepo()

const daftar = ref<Nasabah[]>([])
const saldo = ref<Record<string, number>>({})
const kata = ref('')
const memuat = ref(true)
const galat = ref('') // galat tingkat daftar (muat, hapus)
const info = ref('')

// Form tambah dan ubah
const formTerbuka = ref(false)
const idUbah = ref<string | null>(null)
const nama = ref('')
const kelas = ref('')
const noRekening = ref('')
const status = ref<StatusNasabah>('aktif')
const galatForm = ref('')
const menyimpan = ref(false)

// Hapus dua langkah: klik pertama menjadi "Yakin?", klik kedua menghapus
const idHapus = ref<string | null>(null)
let timerHapus: number | undefined
let timerInfo: number | undefined
let urutanMuat = 0

async function muat() {
  const urutan = ++urutanMuat
  try {
    const [n, t] = await Promise.all([repo.listNasabah(kata.value), repo.listTransaksi({})])
    if (urutan !== urutanMuat) return // ada pencarian yang lebih baru
    daftar.value = n
    saldo.value = saldoPerNasabah(t)
    galat.value = ''
  } catch (e) {
    galat.value = pesanGalat(e)
  } finally {
    if (urutan === urutanMuat) memuat.value = false
  }
}

function tampilkanInfo(teks: string) {
  info.value = teks
  clearTimeout(timerInfo)
  timerInfo = window.setTimeout(() => (info.value = ''), 3000)
}

function bukaTambah() {
  idUbah.value = null
  nama.value = ''
  kelas.value = ''
  noRekening.value = ''
  status.value = 'aktif'
  galatForm.value = ''
  formTerbuka.value = true
}

function bukaUbah(n: Nasabah) {
  idUbah.value = n.id
  nama.value = n.nama_siswa
  kelas.value = n.kelas
  noRekening.value = n.no_rekening
  status.value = n.status
  galatForm.value = ''
  formTerbuka.value = true
}

function tutupForm() {
  formTerbuka.value = false
  idUbah.value = null
}

async function simpan() {
  galatForm.value = ''
  menyimpan.value = true
  try {
    await repo.saveNasabah({
      id: idUbah.value ?? undefined,
      nama_siswa: nama.value,
      kelas: kelas.value,
      no_rekening: noRekening.value,
      status: status.value,
    })
    tutupForm()
    tampilkanInfo(copy.tersimpan)
    await muat()
  } catch (e) {
    galatForm.value = pesanGalat(e)
  } finally {
    menyimpan.value = false
  }
}

async function hapus(n: Nasabah) {
  if (idHapus.value !== n.id) {
    idHapus.value = n.id
    clearTimeout(timerHapus)
    timerHapus = window.setTimeout(() => (idHapus.value = null), 4000)
    return
  }
  clearTimeout(timerHapus)
  idHapus.value = null
  try {
    await repo.deleteNasabah(n.id)
    tampilkanInfo('Nasabah dihapus')
    await muat()
  } catch (e) {
    galat.value = pesanGalat(e)
  }
}

function rekening(n: Nasabah) {
  return sesi.boleh('rekening.lihat_penuh') ? n.no_rekening : samarkanRekening(n.no_rekening)
}

watch(kata, muat)
onMounted(muat)
onBeforeUnmount(() => {
  clearTimeout(timerHapus)
  clearTimeout(timerInfo)
})
</script>

<template>
  <AppShell>
    <div class="flex flex-col gap-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h1 class="text-2xl font-extrabold">Nasabah</h1>
        <button
          v-if="sesi.boleh('nasabah.tambah') && !formTerbuka"
          type="button"
          class="tombol tombol-utama"
          @click="bukaTambah"
        >
          {{ copy.aksi.tambahNasabah }}
        </button>
      </div>

      <p v-if="info" role="status" class="rounded-kontrol bg-setor-50 px-4 py-3 font-bold text-setor-700">{{ info }}</p>
      <p v-if="galat" role="alert" class="rounded-kontrol bg-tarik-50 px-4 py-3 text-tarik-700">{{ galat }}</p>

      <form
        v-if="formTerbuka"
        class="flex flex-col gap-4 rounded-kartu bg-permukaan p-5 shadow-kartu"
        @submit.prevent="simpan"
      >
        <h2 class="text-lg font-extrabold">{{ idUbah ? 'Ubah nasabah' : copy.aksi.tambahNasabah }}</h2>

        <div class="grid gap-4 sm:grid-cols-2">
          <div class="flex flex-col gap-1">
            <label for="nama" class="text-sm font-bold">Nama siswa</label>
            <input id="nama" v-model="nama" class="input" type="text" autocomplete="off" required />
          </div>
          <div class="flex flex-col gap-1">
            <label for="kelas" class="text-sm font-bold">Kelas</label>
            <input id="kelas" v-model="kelas" class="input" type="text" autocomplete="off" required />
          </div>
          <div class="flex flex-col gap-1">
            <label for="norek" class="text-sm font-bold">No. rekening</label>
            <input
              id="norek"
              v-model="noRekening"
              class="input"
              type="text"
              autocomplete="off"
              placeholder="Dibuat otomatis bila dikosongkan"
            />
          </div>
          <div v-if="idUbah" class="flex flex-col gap-1">
            <label for="status" class="text-sm font-bold">Status</label>
            <select id="status" v-model="status" class="input">
              <option value="aktif">Aktif</option>
              <option value="nonaktif">Nonaktif</option>
            </select>
          </div>
        </div>

        <p v-if="galatForm" role="alert" class="rounded-kontrol bg-tarik-50 px-4 py-3 text-tarik-700">{{ galatForm }}</p>

        <div class="flex gap-3">
          <button type="submit" class="tombol tombol-utama" :disabled="menyimpan">{{ copy.aksi.simpan }}</button>
          <button type="button" class="tombol tombol-sekunder" @click="tutupForm">Batal</button>
        </div>
      </form>

      <section class="rounded-kartu bg-permukaan p-5 shadow-kartu">
        <label for="cari" class="sr-only">Cari nasabah</label>
        <input
          id="cari"
          v-model="kata"
          class="input"
          type="search"
          autocomplete="off"
          placeholder="Cari nama, kelas, atau no. rekening"
        />

        <p v-if="!memuat && !daftar.length" class="mt-4 text-redup">
          {{ kata ? 'Tidak ada nasabah yang cocok.' : copy.kosong.nasabah }}
        </p>

        <div v-else-if="daftar.length" class="mt-4 overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead class="text-redup">
              <tr>
                <th class="py-2 pr-4 font-bold">No. rekening</th>
                <th class="py-2 pr-4 font-bold">Nama</th>
                <th class="py-2 pr-4 font-bold">Kelas</th>
                <th class="py-2 pr-4 font-bold">Status</th>
                <th class="py-2 pr-4 text-right font-bold">Saldo</th>
                <th v-if="sesi.boleh('nasabah.ubah')" class="py-2 font-bold"><span class="sr-only">Aksi</span></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="n in daftar" :key="n.id" class="border-t border-garis">
                <td class="py-2 pr-4 whitespace-nowrap">{{ rekening(n) }}</td>
                <td class="py-2 pr-4">
                  <RouterLink
                    :to="{ name: 'nasabah-detail', params: { id: n.id } }"
                    class="font-bold text-biru-700 hover:underline"
                  >
                    {{ n.nama_siswa }}
                  </RouterLink>
                </td>
                <td class="py-2 pr-4">{{ n.kelas }}</td>
                <td class="py-2 pr-4">
                  <span
                    class="rounded-full px-2 py-0.5 font-bold"
                    :class="n.status === 'aktif' ? 'bg-biru-50 text-biru-700' : 'bg-garis text-redup'"
                  >
                    {{ n.status === 'aktif' ? 'Aktif' : 'Nonaktif' }}
                  </span>
                </td>
                <td class="py-2 pr-4 text-right font-bold whitespace-nowrap">{{ rupiah(saldo[n.id] ?? 0) }}</td>
                <td v-if="sesi.boleh('nasabah.ubah')" class="py-2 whitespace-nowrap">
                  <div class="flex justify-end gap-2">
                    <button type="button" class="tombol tombol-kecil tombol-sekunder" @click="bukaUbah(n)">Ubah</button>
                    <button
                      v-if="sesi.boleh('nasabah.hapus')"
                      type="button"
                      class="tombol tombol-kecil"
                      :class="idHapus === n.id ? 'tombol-bahaya' : 'tombol-sekunder'"
                      @click="hapus(n)"
                    >
                      {{ idHapus === n.id ? copy.aksi.yakin : copy.aksi.hapus }}
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  </AppShell>
</template>
