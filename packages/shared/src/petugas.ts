// Logika murni untuk tampilan Petugas: ringkasan hari ini, nasabah yang sering dilayani, pencarian, dan numpad.
import type { Nasabah, Transaksi } from './types'

// ---------------------------------------------------------------- ringkasan hari ini

export interface RingkasanHari {
  setor: number
  tarik: number
  jumlah: number // banyaknya transaksi
  selisih: number // setor dikurangi tarik
}

/**
 * Ringkasan transaksi pada satu tanggal. Bila `petugas` diberikan, hanya transaksi petugas itu
 * yang dihitung (nama dibandingkan persis seperti tersimpan di transaksi).
 */
export function ringkasanHari(
  transaksi: Pick<Transaksi, 'jenis_transaksi' | 'nominal' | 'tanggal' | 'petugas'>[],
  tanggal: string,
  petugas?: string,
): RingkasanHari {
  let setor = 0
  let tarik = 0
  let jumlah = 0
  for (const t of transaksi) {
    if (t.tanggal !== tanggal) continue
    if (petugas !== undefined && t.petugas !== petugas) continue
    jumlah++
    if (t.jenis_transaksi === 'Setor') setor += t.nominal
    else tarik += t.nominal
  }
  return { setor, tarik, jumlah, selisih: setor - tarik }
}

// ---------------------------------------------------------------- sering dilayani

const HARI_MS = 86_400_000
const nomorHari = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return Math.floor(Date.UTC(y!, m! - 1, d!) / HARI_MS)
}

/**
 * Id nasabah yang paling sering bertransaksi dalam `hari` hari terakhir, dari yang terbanyak.
 * Jumlah yang sama diurutkan dari transaksi terbaru. Hanya nasabah yang ada di `aktif`.
 */
export function nasabahSering(
  transaksi: Pick<Transaksi, 'id_nasabah' | 'tanggal'>[],
  aktif: Set<string>,
  hariIni: string,
  hari = 14,
  jumlah = 5,
): string[] {
  const batas = nomorHari(hariIni) - (hari - 1)
  const hitung = new Map<string, { n: number; terbaru: string }>()
  for (const t of transaksi) {
    if (!aktif.has(t.id_nasabah) || nomorHari(t.tanggal) < batas) continue
    const k = hitung.get(t.id_nasabah) ?? { n: 0, terbaru: '' }
    k.n++
    if (t.tanggal > k.terbaru) k.terbaru = t.tanggal
    hitung.set(t.id_nasabah, k)
  }
  return [...hitung.entries()]
    .sort((a, b) => b[1].n - a[1].n || b[1].terbaru.localeCompare(a[1].terbaru) || a[0].localeCompare(b[0]))
    .slice(0, jumlah)
    .map(([id]) => id)
}

// ---------------------------------------------------------------- pencarian

const baku = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim()

/**
 * Mencari nasabah aktif menurut nama, kelas, atau nomor rekening. Setiap kata harus cocok (dalam urutan apa pun).
 * Yang namanya diawali kata pertama tampil lebih dulu. Kata kosong mengembalikan semua nasabah aktif.
 */
export function cariNasabah(nasabah: Nasabah[], kata: string): Nasabah[] {
  const aktif = nasabah.filter((n) => n.status === 'aktif')
  const kunci = baku(kata).split(/\s+/).filter(Boolean)
  if (!kunci.length) return [...aktif].sort((a, b) => a.nama_siswa.localeCompare(b.nama_siswa, 'id'))

  const cocok = aktif.filter((n) => {
    const jerami = baku(`${n.nama_siswa} ${n.kelas} ${n.no_rekening}`)
    return kunci.every((k) => jerami.includes(k))
  })
  const awalan = (n: Nasabah) => (baku(n.nama_siswa).startsWith(kunci[0]!) ? 0 : 1)
  return cocok.sort((a, b) => awalan(a) - awalan(b) || a.nama_siswa.localeCompare(b.nama_siswa, 'id'))
}

// ---------------------------------------------------------------- numpad

export const DIGIT_MAKS = 9 // 999.999.999, jauh di bawah batas integer database

/** Menambah satu tombol numpad ('0' sampai '9' atau '000') ke deretan angka. Nol di depan dibuang. */
export function tambahDigit(digit: string, tombol: string, maks = DIGIT_MAKS): string {
  if (!/^\d+$/.test(tombol)) return digit
  const baru = (digit + tombol).replace(/^0+/, '')
  return baru.length > maks ? digit : baru
}

export const hapusDigit = (digit: string): string => digit.slice(0, -1)

/** Menambah jumlah tetap (tombol cepat seperti +5.000), tidak melebihi batas digit. */
export function tambahNominal(digit: string, tambahan: number, maks = DIGIT_MAKS): string {
  const baru = String((Number(digit) || 0) + tambahan)
  return baru.length > maks ? digit : baru
}

export const nominalDariDigit = (digit: string): number => (digit === '' ? 0 : Number(digit))
