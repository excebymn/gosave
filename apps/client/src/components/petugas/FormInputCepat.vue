<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  copy,
  nominalDariDigit,
  pesanGalat,
  rupiah,
  tambahNominal,
  tanggalLokal,
  formatTanggal,
  type JenisTransaksi,
  type Nasabah,
} from '@gosave/shared'
import { getRepo } from '../../repo'
import { useNotifikasi } from '../../stores/notifikasi'
import { useSesi } from '../../stores/sesi'
import AngkaNaik from '../AngkaNaik.vue'
import Ikon from '../Ikon.vue'
import Numpad from './Numpad.vue'
import PilihNasabah from './PilihNasabah.vue'
import StrukSukses from './StrukSukses.vue'
import type { DataStruk } from './tipe'

// Alur catat transaksi dalam tiga langkah: pilih nasabah, ketik nominal di numpad, lalu struk.
const props = defineProps<{
  nasabah: Nasabah[]
  saldo: Record<string, number>
  sering: string[]
  memuat: boolean
  nasabahAwal?: string
}>()
const emit = defineEmits<{ tersimpan: [] }>()

const sesi = useSesi()
const notif = useNotifikasi()
const repo = getRepo()

type Langkah = 'pilih' | 'nominal' | 'sukses'
const langkah = ref<Langkah>('pilih')
const idNasabah = ref('')
const jenis = ref<JenisTransaksi>('Setor')
const digit = ref('')
const keterangan = ref('')
const tanggal = ref(tanggalLokal())
const bukaCatatan = ref(false)
const bukaTanggal = ref(false)
const mencatat = ref(false)
const galat = ref('')
const struk = ref<DataStruk | null>(null)

const terpilih = computed(() => props.nasabah.find((n) => n.id === idNasabah.value) ?? null)
const nominal = computed(() => nominalDariDigit(digit.value))
const saldoSaatIni = computed(() => props.saldo[idNasabah.value] ?? 0)
const kurang = computed(() => jenis.value === 'Tarik' && nominal.value > saldoSaatIni.value)
const saldoSetelah = computed(() => saldoSaatIni.value + (jenis.value === 'Setor' ? nominal.value : -nominal.value))
const bisaKirim = computed(() => nominal.value > 0 && !kurang.value && !mencatat.value)
const nasabahAktif = computed(() => props.nasabah.filter((n) => n.status === 'aktif'))

const CEPAT = [1000, 2000, 5000, 10000]

function pilih(id: string) {
  idNasabah.value = id
  jenis.value = 'Setor'
  digit.value = ''
  keterangan.value = ''
  bukaCatatan.value = false
  bukaTanggal.value = false
  tanggal.value = tanggalLokal()
  galat.value = ''
  langkah.value = 'nominal'
}

function kembaliKePilihan() {
  langkah.value = 'pilih'
  galat.value = ''
}

async function kirim() {
  if (!bisaKirim.value || !terpilih.value) return
  galat.value = ''
  mencatat.value = true
  try {
    const n = terpilih.value
    const saldoBaru = saldoSetelah.value
    const baru = await repo.addTransaksi({
      id_nasabah: n.id,
      jenis_transaksi: jenis.value,
      nominal: nominal.value,
      tanggal: tanggal.value,
      petugas: sesi.namaPetugas,
      keterangan: keterangan.value.trim() || null,
    })
    struk.value = {
      jenis: baru.jenis_transaksi,
      nominal: baru.nominal,
      nama: n.nama_siswa,
      kelas: n.kelas,
      tanggal: baru.tanggal,
      petugas: baru.petugas,
      keterangan: baru.keterangan,
      saldoBaru,
      idTransaksi: baru.id,
    }
    langkah.value = 'sukses'
    // Struk sudah menjadi konfirmasi; catatannya masuk riwayat notifikasi tanpa toast tambahan
    notif.catat(
      { jenis: 'transaksi', judul: `${baru.jenis_transaksi} ${rupiah(baru.nominal)} tersimpan`, isi: `${n.nama_siswa} · saldo ${rupiah(saldoBaru)}`, tautan: 'transaksi' },
      { toast: false },
    )
    emit('tersimpan')
  } catch (e) {
    galat.value = pesanGalat(e)
  } finally {
    mencatat.value = false
  }
}

function catatLagi() {
  digit.value = ''
  keterangan.value = ''
  bukaCatatan.value = false
  galat.value = ''
  langkah.value = 'nominal'
}

function selesai() {
  idNasabah.value = ''
  struk.value = null
  langkah.value = 'pilih'
}

// Datang dari halaman lain dengan nasabah yang sudah dipilih (/transaksi?nasabah=<id>), sekali saja
let awalDipakai = false
watch(
  () => [props.nasabahAwal, props.nasabah.length] as const,
  ([id]) => {
    if (awalDipakai || !id) return
    if (nasabahAktif.value.some((n) => n.id === id)) {
      awalDipakai = true
      pilih(id)
    }
  },
  { immediate: true },
)

// Escape kembali satu langkah, supaya petugas komputer tidak perlu meraih mouse
function tekanKunci(e: KeyboardEvent) {
  if (e.key === 'Escape' && langkah.value === 'nominal') kembaliKePilihan()
}
onMounted(() => window.addEventListener('keydown', tekanKunci))
onBeforeUnmount(() => window.removeEventListener('keydown', tekanKunci))
</script>

<template>
  <section class="kartu overflow-hidden" aria-labelledby="judul-catat">
    <div class="flex items-center justify-between gap-3">
      <h2 id="judul-catat" class="flex items-center gap-2 text-lg font-extrabold">
        <Ikon nama="transaksi" class="text-peran-600" saat-terlihat />
        Catat setor atau tarik
      </h2>
      <ol class="flex items-center gap-1.5 text-xs font-bold text-redup" aria-label="Langkah">
        <li v-for="(l, i) in (['pilih', 'nominal', 'sukses'] as const)" :key="l" class="flex items-center gap-1.5">
          <span
            class="grid h-6 w-6 place-items-center rounded-none transition-colors duration-300"
            :class="langkah === l ? 'bg-peran-600 text-white' : i < ['pilih', 'nominal', 'sukses'].indexOf(langkah) ? 'bg-peran-200 text-peran-800' : 'bg-peran-50 text-redup'"
            :aria-current="langkah === l ? 'step' : undefined"
          >
            {{ i + 1 }}
          </span>
          <span v-if="i < 2" class="h-0.5 w-4 rounded bg-garis"></span>
        </li>
      </ol>
    </div>

    <div class="mt-4">
      <div v-if="memuat" class="flex flex-col gap-3" aria-busy="true" aria-label="Memuat">
        <div class="rangka h-12"></div>
        <div class="rangka h-16"></div>
        <div class="rangka h-16"></div>
      </div>

      <p v-else-if="!nasabahAktif.length" class="text-redup">
        Belum ada nasabah aktif.
        <RouterLink :to="{ name: 'nasabah' }" class="font-bold text-peran-700 underline">Tambah nasabah dulu.</RouterLink>
      </p>

      <Transition v-else name="langkah" mode="out-in">
        <!-- Langkah 1: pilih nasabah -->
        <div v-if="langkah === 'pilih'" key="pilih">
          <p class="mb-3 text-redup">Siapa yang menabung atau menarik hari ini?</p>
          <PilihNasabah :nasabah="nasabah" :saldo="saldo" :sering="sering" autofokus @pilih="pilih" />
        </div>

        <!-- Langkah 2: nominal -->
        <div v-else-if="langkah === 'nominal' && terpilih" key="nominal" class="grid grid-cols-1 gap-5 md:grid-cols-[1fr_1fr] md:gap-8 [&>*]:min-w-0">
          <div class="flex flex-col gap-4">
            <div class="flex items-center gap-3 border border-tinta bg-peran-50 p-3">
              <button type="button" class="tombol h-10 w-10 shrink-0 bg-permukaan p-0! text-peran-700 hover:bg-peran-100" aria-label="Ganti nasabah" @click="kembaliKePilihan">
                <Ikon nama="kembali" />
              </button>
              <span class="grid h-11 w-11 shrink-0 place-items-center rounded-none bg-peran-600 font-extrabold text-white">
                {{ terpilih.nama_siswa.charAt(0).toUpperCase() }}
              </span>
              <div class="min-w-0 flex-1">
                <p class="truncate font-extrabold">{{ terpilih.nama_siswa }}</p>
                <p class="truncate text-sm text-redup">Kelas {{ terpilih.kelas }} · {{ terpilih.no_rekening }}</p>
              </div>
              <div class="shrink-0 text-right">
                <p class="text-xs text-redup">Saldo</p>
                <p class="font-extrabold text-peran-700"><AngkaNaik :nilai="saldoSaatIni" :durasi="500" /></p>
              </div>
            </div>

            <div role="radiogroup" aria-label="Jenis transaksi" class="grid grid-cols-2 gap-2">
              <button
                v-for="j in (['Setor', 'Tarik'] as const)"
                :key="j"
                type="button"
                role="radio"
                :aria-checked="jenis === j"
                class="flex items-center justify-center gap-2 rounded-kontrol border-2 px-4 py-3 font-extrabold transition-all duration-150 active:scale-[0.98]"
                :class="
                  jenis === j
                    ? j === 'Setor'
                      ? 'border-setor-700 bg-setor-50 text-setor-700'
                      : 'border-tarik-700 bg-tarik-50 text-tarik-700'
                    : 'border-garis text-redup hover:border-peran-300'
                "
                @click="jenis = j"
              >
                <Ikon :nama="j === 'Setor' ? 'panahAtas' : 'panahBawah'" :ukuran="18" :tebal="2.8" />
                {{ j === 'Setor' ? copy.aksi.setor : copy.aksi.tarik }}
              </button>
            </div>

            <div class="flex flex-wrap gap-2" aria-label="Tombol cepat">
              <button
                v-for="c in CEPAT"
                :key="c"
                type="button"
                class="rounded-none border border-tinta bg-permukaan px-3 py-1.5 text-sm font-bold transition-all hover:border-peran-300 hover:bg-peran-50 active:scale-95"
                @click="digit = tambahNominal(digit, c)"
              >
                +{{ c.toLocaleString('id-ID') }}
              </button>
              <button
                v-if="jenis === 'Tarik' && saldoSaatIni > 0"
                type="button"
                class="rounded-none border border-tarik-700 bg-tarik-50 px-3 py-1.5 text-sm font-bold text-tarik-700 transition-all active:scale-95"
                @click="digit = String(saldoSaatIni)"
              >
                Tarik semua
              </button>
            </div>

            <div class="flex flex-col gap-2 text-sm">
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-redup">Tanggal:</span>
                <span class="font-bold">{{ tanggal === tanggalLokal() ? 'Hari ini' : formatTanggal(tanggal) }}</span>
                <button type="button" class="font-bold text-peran-700 hover:underline" @click="bukaTanggal = !bukaTanggal">
                  {{ bukaTanggal ? 'Tutup' : 'Ubah' }}
                </button>
              </div>
              <input v-if="bukaTanggal" v-model="tanggal" type="date" class="input" :max="tanggalLokal()" aria-label="Tanggal transaksi" />

              <button v-if="!bukaCatatan" type="button" class="flex items-center gap-1.5 self-start font-bold text-peran-700 hover:underline" @click="bukaCatatan = true">
                <Ikon nama="tambah" :ukuran="16" />
                Tambah catatan
              </button>
              <input
                v-else
                v-model="keterangan"
                type="text"
                class="input"
                maxlength="500"
                placeholder="Catatan (boleh kosong)"
                aria-label="Catatan"
                autocomplete="off"
              />
            </div>
          </div>

          <div class="flex flex-col gap-3">
            <div class="border border-tinta bg-peran-50 px-4 py-4 text-center" aria-live="polite">
              <p class="text-sm text-redup">Nominal</p>
              <p
                class="text-4xl font-extrabold tabular-nums transition-colors"
                :class="nominal === 0 ? 'text-redup/60' : kurang ? 'text-galat-700' : jenis === 'Setor' ? 'text-setor-700' : 'text-tarik-700'"
              >
                {{ rupiah(nominal) }}<span class="animate-kedip font-light text-peran-400" aria-hidden="true">|</span>
              </p>
              <p v-if="kurang" role="alert" class="mt-1 text-sm font-bold text-galat-700">{{ copy.saldoKurang(saldoSaatIni) }}</p>
              <p v-else-if="nominal > 0" class="mt-1 text-sm text-redup">Saldo jadi {{ rupiah(saldoSetelah) }}</p>
              <p v-else class="mt-1 text-sm text-redup">Ketik nominal di bawah</p>
            </div>

            <Numpad v-model="digit" :nonaktif="mencatat" @kirim="kirim" />

            <p v-if="galat" role="alert" class="rounded-kontrol bg-galat-50 px-4 py-3 text-galat-700">{{ galat }}</p>

            <button
              type="button"
              class="tombol h-14 text-lg text-white"
              :class="jenis === 'Setor' ? 'bg-setor-700 hover:bg-setor-700/90' : 'bg-tarik-700 hover:bg-tarik-700/90'"
              :disabled="!bisaKirim"
              @click="kirim"
            >
              {{ mencatat ? 'Menyimpan…' : nominal > 0 ? `${jenis === 'Setor' ? copy.aksi.setor : copy.aksi.tarik} ${rupiah(nominal)}` : copy.aksi.simpan }}
            </button>
          </div>
        </div>

        <!-- Langkah 3: struk -->
        <StrukSukses v-else-if="langkah === 'sukses' && struk" key="sukses" :struk="struk" @lagi="catatLagi" @selesai="selesai" />
      </Transition>
    </div>
  </section>
</template>
