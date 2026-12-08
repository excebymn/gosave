<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import Ikon from '../Ikon.vue'
import type { NamaIkon } from '../../config/ikon'
import { terapkanPembaruan } from '../../pwa'
import { useNotifikasi, type JenisNotif, type Notif } from '../../stores/notifikasi'

// Panel notifikasi: lembar dari bawah di HP, kotak kecil di bawah lonceng pada layar lebar.
const notif = useNotifikasi()
const router = useRouter()

const saring = ref<'semua' | 'baru'>('semua')
const panel = ref<HTMLElement | null>(null)
const tombolTutup = ref<HTMLButtonElement | null>(null)
let pemicu: HTMLElement | null = null

const tampil = computed(() => (saring.value === 'baru' ? notif.urut.filter((n) => !n.dibaca) : notif.urut))

const hariKe = (iso: string) => {
  const d = new Date(iso)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
}
function labelHari(iso: string): string {
  const sekarang = new Date()
  const hariIni = new Date(sekarang.getFullYear(), sekarang.getMonth(), sekarang.getDate()).getTime()
  const selisih = Math.round((hariIni - hariKe(iso)) / 86_400_000)
  if (selisih <= 0) return 'Hari ini'
  if (selisih === 1) return 'Kemarin'
  return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long' })
}
const kelompok = computed(() => {
  const peta = new Map<string, Notif[]>()
  for (const n of tampil.value) {
    const k = labelHari(n.waktu)
    peta.set(k, [...(peta.get(k) ?? []), n])
  }
  return [...peta.entries()].map(([label, daftar]) => ({ label, daftar }))
})

function jam(iso: string): string {
  return new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace('.', ':')
}

const IKON: Record<JenisNotif, NamaIkon> = { pengumuman: 'lonceng', transaksi: 'transaksi', target: 'bendera', sistem: 'info' }
const WARNA: Record<JenisNotif, string> = {
  pengumuman: 'bg-koin-400 text-tinta',
  transaksi: 'bg-peran-600 text-white',
  target: 'bg-tinta text-white',
  sistem: 'bg-garis text-tinta',
}
const NAMA: Record<JenisNotif, string> = { pengumuman: 'Pengumuman', transaksi: 'Transaksi', target: 'Target', sistem: 'Aplikasi' }

function buka(n: Notif) {
  notif.tandaiDibaca(n.id)
  if (n.tautan) {
    notif.tutup()
    void router.push({ name: n.tautan })
  }
}

function tekanKunci(e: KeyboardEvent) {
  if (e.key === 'Escape') notif.tutup()
}

watch(
  () => notif.terbuka,
  async (buka) => {
    document.body.style.overflow = buka && matchMedia('(max-width: 767px)').matches ? 'hidden' : ''
    if (buka) {
      pemicu = document.activeElement as HTMLElement | null
      saring.value = 'semua'
      window.addEventListener('keydown', tekanKunci)
      await nextTick()
      tombolTutup.value?.focus()
    } else {
      window.removeEventListener('keydown', tekanKunci)
      pemicu?.focus?.()
    }
  },
)
// Pindah halaman menutup panel
router.afterEach(() => notif.tutup())

onBeforeUnmount(() => {
  document.body.style.overflow = ''
  window.removeEventListener('keydown', tekanKunci)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="panel-notif">
      <div v-if="notif.terbuka" class="fixed inset-0 z-[60]">
        <div class="absolute inset-0 bg-tinta/40 md:bg-transparent" @click="notif.tutup()"></div>

        <section
          ref="panel"
          role="dialog"
          aria-modal="true"
          aria-labelledby="judul-notif"
          class="panel-notif absolute inset-x-0 bottom-0 flex max-h-[88dvh] flex-col border-t-[3px] border-tinta bg-latar md:inset-x-auto md:top-[4.5rem] md:right-6 md:bottom-auto md:max-h-[min(40rem,calc(100dvh-6rem))] md:w-[26rem] md:border-2 md:shadow-angkat"
        >
          <!-- Kepala -->
          <header class="flex items-start justify-between gap-3 bg-tinta px-5 py-4 text-white">
            <div>
              <p class="label text-white/60">Pusat notifikasi</p>
              <h2 id="judul-notif" class="mt-2 text-2xl leading-none font-extrabold">
                {{ notif.belumDibaca ? `${notif.belumDibaca} belum dibaca` : 'Semua sudah dibaca' }}
              </h2>
            </div>
            <button
              ref="tombolTutup"
              type="button"
              class="grid h-9 w-9 shrink-0 place-items-center border-2 border-white/40 hover:bg-white hover:text-tinta"
              aria-label="Tutup notifikasi"
              @click="notif.tutup()"
            >
              <Ikon nama="tutup" :ukuran="18" />
            </button>
          </header>

          <!-- Penyaring dan aksi -->
          <div class="flex flex-wrap items-center justify-between gap-2 border-b-2 border-tinta bg-permukaan px-5 py-2.5">
            <div role="group" aria-label="Saring notifikasi" class="flex gap-1">
              <button
                v-for="f in ([['semua', 'Semua'], ['baru', 'Belum dibaca']] as const)"
                :key="f[0]"
                type="button"
                :aria-pressed="saring === f[0]"
                class="px-2.5 py-1 font-mono text-[11px] font-semibold tracking-[0.06em] uppercase"
                :class="saring === f[0] ? 'bg-tinta text-white' : 'text-redup hover:text-tinta'"
                @click="saring = f[0]"
              >
                {{ f[1] }}
              </button>
            </div>
            <div class="flex gap-3 text-sm font-bold">
              <button v-if="notif.belumDibaca" type="button" class="flex items-center gap-1 text-peran-700 hover:underline" @click="notif.tandaiSemuaDibaca()">
                <Ikon nama="centangGanda" :ukuran="16" />Tandai dibaca
              </button>
              <button v-if="notif.item.length" type="button" class="flex items-center gap-1 text-redup hover:text-tinta hover:underline" @click="notif.kosongkan()">
                <Ikon nama="sampah" :ukuran="16" />Hapus semua
              </button>
            </div>
          </div>

          <!-- Daftar -->
          <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]">
            <div v-if="!kelompok.length" class="px-5 py-12 text-center">
              <span class="mx-auto grid h-12 w-12 place-items-center border-2 border-tinta"><Ikon nama="lonceng" :ukuran="22" /></span>
              <p class="mt-4 text-lg font-extrabold">{{ saring === 'baru' ? 'Tidak ada yang baru' : 'Belum ada notifikasi' }}</p>
              <p class="mt-1 text-sm text-redup">Pengumuman, transaksi, dan kabar penting akan muncul di sini.</p>
            </div>

            <section v-for="g in kelompok" :key="g.label" :aria-label="g.label">
              <h3 class="label sticky top-0 z-10 border-b border-garis bg-latar px-5 py-2">{{ g.label }}</h3>
              <ul>
                <li v-for="n in g.daftar" :key="n.id" class="relative border-b border-garis">
                  <span v-if="!n.dibaca" class="absolute inset-y-0 left-0 w-1.5 bg-peran-600" aria-hidden="true"></span>
                  <div class="flex gap-3 py-3.5 pr-3 pl-5" :class="n.dibaca ? '' : 'bg-permukaan'">
                    <span class="grid h-10 w-10 shrink-0 place-items-center" :class="WARNA[n.jenis]"><Ikon :nama="IKON[n.jenis]" :ukuran="18" /></span>
                    <div class="min-w-0 flex-1">
                      <p class="label flex items-center gap-2">
                        {{ NAMA[n.jenis] }}<span aria-hidden="true">·</span><time :datetime="n.waktu">{{ jam(n.waktu) }}</time>
                        <span v-if="!n.dibaca" class="sr-only">belum dibaca</span>
                      </p>
                      <p class="mt-1.5 leading-snug break-words" :class="n.dibaca ? 'font-bold' : 'font-extrabold'">{{ n.judul }}</p>
                      <p class="mt-0.5 text-sm leading-snug break-words text-redup">{{ n.isi }}</p>
                      <div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-bold">
                        <button v-if="n.aksi === 'muat-ulang'" type="button" class="flex items-center gap-1 text-peran-700 hover:underline" @click="terapkanPembaruan">
                          Muat ulang<Ikon nama="panahKanan" :ukuran="14" :tebal="2.6" />
                        </button>
                        <button v-else-if="n.tautan" type="button" class="flex items-center gap-1 text-peran-700 hover:underline" @click="buka(n)">
                          Buka<Ikon nama="panahKanan" :ukuran="14" :tebal="2.6" />
                        </button>
                        <button v-if="!n.dibaca" type="button" class="text-redup hover:text-tinta hover:underline" @click="notif.tandaiDibaca(n.id)">Tandai dibaca</button>
                      </div>
                    </div>
                    <button type="button" class="grid h-8 w-8 shrink-0 place-items-center text-redup hover:bg-tinta hover:text-white" :aria-label="`Hapus notifikasi ${n.judul}`" @click="notif.hapus(n.id)">
                      <Ikon nama="tutup" :ukuran="16" />
                    </button>
                  </div>
                </li>
              </ul>
            </section>
          </div>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>
