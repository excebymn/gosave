// PWA: pendaftaran service worker, pemberitahuan pembaruan, dan tombol "Pasang aplikasi".
// Di build native (Android dan desktop) tidak melakukan apa-apa.
import { ref } from 'vue'

interface PeristiwaPasang extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export const adaPembaruan = ref(false)
export const siapOffline = ref(false)
export const bisaDipasang = ref(false)

let menunggu: ServiceWorker | null = null
let tundaPasang: PeristiwaPasang | null = null
let timerOffline: number | undefined

function tandaiSiapOffline() {
  siapOffline.value = true
  clearTimeout(timerOffline)
  timerOffline = window.setTimeout(() => (siapOffline.value = false), 6000)
}

function pantau(worker: ServiceWorker | null) {
  if (!worker) return
  worker.addEventListener('statechange', () => {
    if (worker.state !== 'installed') return
    if (navigator.serviceWorker.controller) {
      // Sudah ada versi lama yang berjalan: ini pembaruan
      menunggu = worker
      adaPembaruan.value = true
    } else {
      // Pemasangan pertama: semua berkas sudah tersimpan untuk dipakai offline
      tandaiSiapOffline()
    }
  })
}

export async function daftarkanPwa(): Promise<void> {
  if (import.meta.env.MODE === 'native') return

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault() // tahan agar tombol "Pasang" bisa kita tampilkan sendiri
    tundaPasang = e as PeristiwaPasang
    bisaDipasang.value = true
  })
  window.addEventListener('appinstalled', () => {
    tundaPasang = null
    bisaDipasang.value = false
  })

  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return

  try {
    const reg = await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`)
    if (reg.waiting && navigator.serviceWorker.controller) {
      menunggu = reg.waiting
      adaPembaruan.value = true
    }
    pantau(reg.installing)
    reg.addEventListener('updatefound', () => pantau(reg.installing))
    // Aplikasi yang dibiarkan terbuka lama tetap memeriksa pembaruan tiap jam
    window.setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000)
  } catch (e) {
    console.warn('Service worker gagal didaftarkan', e)
  }
}

/** Mengaktifkan versi baru lalu memuat ulang halaman. */
export function terapkanPembaruan(): void {
  if (!menunggu) return
  navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true })
  menunggu.postMessage({ type: 'SKIP_WAITING' })
}

export async function pasangAplikasi(): Promise<void> {
  if (!tundaPasang) return
  const peristiwa = tundaPasang
  tundaPasang = null // sebuah peristiwa hanya bisa dipakai sekali
  bisaDipasang.value = false
  await peristiwa.prompt()
  await peristiwa.userChoice
}
