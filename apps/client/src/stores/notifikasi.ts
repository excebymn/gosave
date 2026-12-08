import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { rupiah, tanggalLokal, type Peran } from '@gosave/shared'
import { getFitur, getRepo } from '../repo'
import { adaPembaruan, siapOffline } from '../pwa'
import { useSesi } from './sesi'

/**
 * Pusat notifikasi. Semua pemberitahuan (pengumuman admin, transaksi baru, target sekolah, kabar aplikasi)
 * berkumpul di satu kotak masuk yang dibuka dari ikon lonceng, tidak lagi menumpuk di atas halaman.
 *
 * Kotak masuk disimpan di perangkat, terpisah per mode dan peran. Item turunan (pengumuman, target, transaksi
 * dari perangkat lain) dihitung ulang tiap menit dan saat aplikasi kembali dibuka; id yang tetap membuatnya
 * tidak pernah muncul dua kali.
 */

export type JenisNotif = 'pengumuman' | 'transaksi' | 'target' | 'sistem'

export interface Notif {
  id: string
  jenis: JenisNotif
  judul: string
  isi: string
  waktu: string // ISO 8601
  dibaca: boolean
  /** Nama rute di router.ts untuk tombol "Buka" */
  tautan?: string
  /** Aksi khusus: memuat ulang aplikasi untuk versi baru */
  aksi?: 'muat-ulang'
}

export interface Toast {
  id: number
  judul: string
  isi?: string
  jenis: JenisNotif
  /** Notifikasi yang dibuka bila toast diketuk */
  buka?: boolean
}

const BATAS_ITEM = 60
const BATAS_TOAST_MS = 4500
const JEDA_SEGARKAN_MS = 60_000
const AMBANG_TARGET = [50, 75, 100] as const

function baca<T>(kunci: string, awal: T): T {
  try {
    const mentah = localStorage.getItem(kunci)
    return mentah ? (JSON.parse(mentah) as T) : awal
  } catch {
    return awal
  }
}
function tulis(kunci: string, nilai: unknown) {
  try {
    localStorage.setItem(kunci, JSON.stringify(nilai))
  } catch {
    // penyimpanan tidak tersedia: kotak masuk hanya hidup selama aplikasi terbuka
  }
}

export const useNotifikasi = defineStore('notifikasi', () => {
  const sesi = useSesi()

  const item = ref<Notif[]>([])
  const toast = ref<Toast[]>([])
  const terbuka = ref(false)
  const aktif = ref(false)

  let kunci = ''
  let kunciPenanda = ''
  let timer = 0
  let nomorToast = 0
  let sedangSegarkan = false

  const urut = computed(() => [...item.value].sort((a, b) => b.waktu.localeCompare(a.waktu)))
  const belumDibaca = computed(() => item.value.filter((n) => !n.dibaca).length)

  watch(
    item,
    (nilai) => {
      if (aktif.value) tulis(kunci, nilai)
    },
    { deep: true },
  )

  // ---- Operasi dasar

  /** Menambah item bila id-nya belum ada. Mengembalikan true bila benar-benar baru. */
  function tambah(n: Omit<Notif, 'waktu' | 'dibaca'> & { waktu?: string; dibaca?: boolean }): boolean {
    if (item.value.some((x) => x.id === n.id)) return false
    item.value = [{ ...n, waktu: n.waktu ?? new Date().toISOString(), dibaca: n.dibaca ?? false }, ...item.value].slice(0, BATAS_ITEM)
    return true
  }

  function tandaiDibaca(id: string) {
    const n = item.value.find((x) => x.id === id)
    if (n) n.dibaca = true
  }
  function tandaiSemuaDibaca() {
    item.value.forEach((n) => (n.dibaca = true))
  }
  function hapus(id: string) {
    item.value = item.value.filter((x) => x.id !== id)
  }
  function kosongkan() {
    item.value = []
  }

  // ---- Toast: pemberitahuan sesaat yang menumpuk di sudut, bukan di atas halaman

  function tampilToast(t: Omit<Toast, 'id'>) {
    const id = ++nomorToast
    toast.value = [...toast.value, { ...t, id }].slice(-3)
    window.setTimeout(() => tutupToast(id), BATAS_TOAST_MS)
  }
  function tutupToast(id: number) {
    toast.value = toast.value.filter((t) => t.id !== id)
  }

  /**
   * Kejadian dari dalam aplikasi (misalnya transaksi tersimpan): masuk kotak masuk sebagai sudah dibaca,
   * dan muncul sebagai toast.
   */
  function catat(n: Pick<Notif, 'jenis' | 'judul' | 'isi' | 'tautan'>, { toast: munculToast = true } = {}) {
    tambah({ ...n, id: `catat:${Date.now()}:${Math.random().toString(36).slice(2, 7)}`, dibaca: true })
    if (munculToast) tampilToast({ judul: n.judul, isi: n.isi, jenis: n.jenis })
  }

  function buka() {
    terbuka.value = true
  }
  function tutup() {
    terbuka.value = false
  }

  // ---- Item turunan

  async function dariPengumuman(): Promise<number> {
    let baru = 0
    try {
      const daftar = await getFitur().pengumumanTayang(tanggalLokal())
      for (const p of daftar) {
        if (tambah({ id: `pengumuman:${p.id}`, jenis: 'pengumuman', judul: p.judul, isi: p.isi, waktu: p.created_at })) baru++
      }
    } catch {
      // fitur pengumuman belum tersedia: lewati
    }
    return baru
  }

  async function dariTarget(): Promise<number> {
    try {
      const [t, r] = await Promise.all([getFitur().targetSekolah(), getRepo().ringkasan()])
      if (!t || t.nominal <= 0) return 0
      const persen = Math.floor((Math.max(0, r.saldo) / t.nominal) * 100)
      const tercapai = AMBANG_TARGET.filter((a) => persen >= a)
      if (!tercapai.length) return 0
      // Hanya ambang tertinggi yang dilaporkan, supaya pembukaan pertama tidak membanjiri kotak masuk
      const tertinggi = tercapai[tercapai.length - 1]
      const sudahAda = AMBANG_TARGET.some((a) => item.value.some((x) => x.id === `target:${t.id}:${a}`) && a >= tertinggi)
      if (sudahAda) return 0
      const selesai = tertinggi === 100
      return tambah({
        id: `target:${t.id}:${tertinggi}`,
        jenis: 'target',
        judul: selesai ? `Target "${t.nama}" tercapai!` : `Target "${t.nama}" sudah ${tertinggi}%`,
        isi: selesai ? 'Hebat, semua penabung ikut menyumbang. Waktunya merayakan.' : `Terkumpul ${rupiah(Math.max(0, r.saldo))} dari ${rupiah(t.nominal)}.`,
        tautan: 'dashboard',
      })
        ? 1
        : 0
    } catch {
      return 0
    }
  }

  /** Transaksi yang dicatat perangkat atau petugas lain sejak terakhir kali dilihat (khusus admin dan petugas). */
  async function dariTransaksi(): Promise<number> {
    if (sesi.peran === 'tamu') return 0
    try {
      const repo = getRepo()
      const [semua, nasabah] = await Promise.all([repo.listTransaksi({}), repo.listNasabah()])
      const penanda = baca<string | null>(kunciPenanda, null)
      const terbaru = semua.reduce((m, t) => (t.created_at > m ? t.created_at : m), '')
      if (terbaru) tulis(kunciPenanda, terbaru)
      if (penanda === null) return 0 // pembukaan pertama: hanya pasang penanda
      const nama = new Map(nasabah.map((n) => [n.id, n.nama_siswa]))
      const lain = semua.filter((t) => t.created_at > penanda && t.petugas !== sesi.namaPetugas)
      let baru = 0
      for (const t of lain.slice(0, 5)) {
        const ok = tambah({
          id: `transaksi:${t.id}`,
          jenis: 'transaksi',
          judul: `${t.jenis_transaksi} ${rupiah(t.nominal)}`,
          isi: `${nama.get(t.id_nasabah) ?? 'Nasabah'} · dicatat oleh ${t.petugas}`,
          waktu: t.created_at,
          tautan: 'transaksi',
        })
        if (ok) baru++
      }
      return baru
    } catch {
      return 0
    }
  }

  async function segarkan(): Promise<void> {
    if (!aktif.value || sedangSegarkan) return
    sedangSegarkan = true
    try {
      const sebelumnya = item.value.filter((n) => !n.dibaca).length
      await Promise.all([dariPengumuman(), dariTarget(), dariTransaksi()])
      const sesudahnya = item.value.filter((n) => !n.dibaca).length
      const tambahan = sesudahnya - sebelumnya
      if (tambahan > 0 && !terbuka.value) {
        const terbaru = urut.value.find((n) => !n.dibaca)
        tampilToast({
          judul: tambahan === 1 && terbaru ? terbaru.judul : `${tambahan} notifikasi baru`,
          isi: tambahan === 1 && terbaru ? terbaru.isi : 'Ketuk untuk membuka pusat notifikasi.',
          jenis: tambahan === 1 && terbaru ? terbaru.jenis : 'sistem',
          buka: true,
        })
      }
    } finally {
      sedangSegarkan = false
    }
  }

  // ---- Kabar aplikasi (PWA)
  watch(adaPembaruan, (ada) => {
    if (ada && aktif.value) {
      tambah({
        id: 'sistem:pembaruan',
        jenis: 'sistem',
        judul: 'Versi baru GoSave tersedia',
        isi: 'Selesaikan dulu yang sedang diisi, lalu muat ulang untuk memakai versi terbaru.',
        aksi: 'muat-ulang',
      })
      tampilToast({ judul: 'Versi baru GoSave tersedia', jenis: 'sistem', buka: true })
    }
  })
  watch(siapOffline, (siap) => {
    if (siap && aktif.value) {
      tambah({ id: 'sistem:offline', jenis: 'sistem', judul: 'GoSave siap dipakai tanpa internet', isi: 'Semua berkas sudah tersimpan di perangkat ini.' })
      tampilToast({ judul: 'GoSave siap dipakai tanpa internet', jenis: 'sistem' })
    }
  })

  // ---- Siklus hidup (dipanggil kerangka peran)

  function pantau() {
    if (document.visibilityState === 'visible') void segarkan()
  }

  function mulai(peran: Peran) {
    berhenti()
    const ruang = `${sesi.mode}_${peran}`
    kunci = `gosave_notif_${ruang}`
    kunciPenanda = `gosave_notif_penanda_${ruang}`
    item.value = baca<Notif[]>(kunci, [])
    aktif.value = true

    if (sesi.mode === 'demo') {
      tambah({
        id: 'sistem:demo',
        jenis: 'sistem',
        judul: 'Kamu memakai Mode Demo',
        isi: 'Data hanya tersimpan di perangkat ini. Cadangkan lewat Pengaturan bila perlu.',
        dibaca: true,
        tautan: peran === 'tamu' ? undefined : 'pengaturan',
      })
    }
    if (adaPembaruan.value) {
      tambah({ id: 'sistem:pembaruan', jenis: 'sistem', judul: 'Versi baru GoSave tersedia', isi: 'Muat ulang untuk memakai versi terbaru.', aksi: 'muat-ulang' })
    }

    void segarkan()
    timer = window.setInterval(pantau, JEDA_SEGARKAN_MS)
    document.addEventListener('visibilitychange', pantau)
    window.addEventListener('online', pantau)
  }

  function berhenti() {
    aktif.value = false
    terbuka.value = false
    toast.value = []
    window.clearInterval(timer)
    document.removeEventListener('visibilitychange', pantau)
    window.removeEventListener('online', pantau)
  }

  return {
    item,
    urut,
    belumDibaca,
    toast,
    terbuka,
    buka,
    tutup,
    tambah,
    catat,
    tandaiDibaca,
    tandaiSemuaDibaca,
    hapus,
    kosongkan,
    tampilToast,
    tutupToast,
    segarkan,
    mulai,
    berhenti,
  }
})
