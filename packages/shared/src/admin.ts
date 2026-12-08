// Logika murni untuk tampilan Admin: arus kas, perbandingan periode, aktivitas petugas, target, dan ekspor CSV.
import type { Nasabah, Transaksi } from './types'
import { saldoPerNasabah } from './saldo'

const HARI_MS = 86_400_000
const nomorHari = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return Math.floor(Date.UTC(y!, m! - 1, d!) / HARI_MS)
}
const dariNomor = (n: number) => new Date(n * HARI_MS).toISOString().slice(0, 10)

/** Geser tanggal YYYY-MM-DD sebanyak `n` hari (boleh negatif). */
export const geserHari = (iso: string, n: number): string => dariNomor(nomorHari(iso) + n)

/** Selisih hari `b - a`. */
export const selisihHari = (a: string, b: string): number => nomorHari(b) - nomorHari(a)

// ---------------------------------------------------------------- arus kas

export interface TitikArus {
  mulai: string // tanggal pertama periode
  akhir: string // tanggal terakhir periode
  setor: number
  tarik: number
  bersih: number
}

type Tx = Pick<Transaksi, 'jenis_transaksi' | 'nominal' | 'tanggal'>

function jumlahkan(transaksi: Tx[], dari: string, sampai: string) {
  let setor = 0
  let tarik = 0
  let n = 0
  for (const t of transaksi) {
    if (t.tanggal < dari || t.tanggal > sampai) continue
    n++
    if (t.jenis_transaksi === 'Setor') setor += t.nominal
    else tarik += t.nominal
  }
  return { setor, tarik, n }
}

/** Setor dan tarik per hari untuk `hari` hari terakhir (termasuk hari ini), dari yang terlama. Hari kosong tetap ada. */
export function arusHarian(transaksi: Tx[], hariIni: string, hari = 14): TitikArus[] {
  const hasil: TitikArus[] = []
  for (let i = hari - 1; i >= 0; i--) {
    const tgl = geserHari(hariIni, -i)
    const { setor, tarik } = jumlahkan(transaksi, tgl, tgl)
    hasil.push({ mulai: tgl, akhir: tgl, setor, tarik, bersih: setor - tarik })
  }
  return hasil
}

/** Setor dan tarik per blok 7 hari, blok terakhir berakhir pada hari ini. Dari yang terlama. */
export function arusMingguan(transaksi: Tx[], hariIni: string, minggu = 8): TitikArus[] {
  const hasil: TitikArus[] = []
  for (let i = minggu - 1; i >= 0; i--) {
    const akhir = geserHari(hariIni, -i * 7)
    const mulai = geserHari(akhir, -6)
    const { setor, tarik } = jumlahkan(transaksi, mulai, akhir)
    hasil.push({ mulai, akhir, setor, tarik, bersih: setor - tarik })
  }
  return hasil
}

// ---------------------------------------------------------------- perbandingan periode

export interface RingkasPeriode {
  setor: number
  tarik: number
  bersih: number
  jumlah: number
}

export interface Perbandingan {
  sekarang: RingkasPeriode
  sebelumnya: RingkasPeriode
  /** Persen perubahan; null bila periode sebelumnya 0 (tidak ada dasar pembanding). */
  delta: { setor: number | null; tarik: number | null; bersih: number | null; jumlah: number | null }
}

/** Persen perubahan dibulatkan; null bila dasar 0. Dasar negatif memakai nilai mutlaknya agar arah tetap benar. */
export function persenUbah(sekarang: number, sebelumnya: number): number | null {
  if (sebelumnya === 0) return null
  return Math.round(((sekarang - sebelumnya) / Math.abs(sebelumnya)) * 100)
}

/** Bandingkan `hari` hari terakhir dengan `hari` hari tepat sebelumnya. */
export function bandingkanPeriode(transaksi: Tx[], hariIni: string, hari = 7): Perbandingan {
  const a = jumlahkan(transaksi, geserHari(hariIni, -(hari - 1)), hariIni)
  const b = jumlahkan(transaksi, geserHari(hariIni, -(2 * hari - 1)), geserHari(hariIni, -hari))
  const sekarang = { setor: a.setor, tarik: a.tarik, bersih: a.setor - a.tarik, jumlah: a.n }
  const sebelumnya = { setor: b.setor, tarik: b.tarik, bersih: b.setor - b.tarik, jumlah: b.n }
  return {
    sekarang,
    sebelumnya,
    delta: {
      setor: persenUbah(sekarang.setor, sebelumnya.setor),
      tarik: persenUbah(sekarang.tarik, sebelumnya.tarik),
      bersih: persenUbah(sekarang.bersih, sebelumnya.bersih),
      jumlah: persenUbah(sekarang.jumlah, sebelumnya.jumlah),
    },
  }
}

// ---------------------------------------------------------------- petugas

export interface AktivitasPetugas {
  petugas: string
  jumlah: number
  setor: number
  tarik: number
  terakhir: string // tanggal transaksi terakhir
}

/** Aktivitas per petugas dalam `hari` hari terakhir, dari yang paling banyak mencatat. */
export function aktivitasPetugas(
  transaksi: Pick<Transaksi, 'jenis_transaksi' | 'nominal' | 'tanggal' | 'petugas'>[],
  hariIni: string,
  hari = 30,
): AktivitasPetugas[] {
  const dari = geserHari(hariIni, -(hari - 1))
  const peta = new Map<string, AktivitasPetugas>()
  for (const t of transaksi) {
    if (t.tanggal < dari || t.tanggal > hariIni) continue
    const k = peta.get(t.petugas) ?? { petugas: t.petugas, jumlah: 0, setor: 0, tarik: 0, terakhir: '' }
    k.jumlah++
    if (t.jenis_transaksi === 'Setor') k.setor += t.nominal
    else k.tarik += t.nominal
    if (t.tanggal > k.terakhir) k.terakhir = t.tanggal
    peta.set(t.petugas, k)
  }
  return [...peta.values()].sort((a, b) => b.jumlah - a.jumlah || a.petugas.localeCompare(b.petugas, 'id'))
}

// ---------------------------------------------------------------- nasabah

export interface NasabahPasif {
  id: string
  nama: string
  kelas: string
  terakhir: string | null // tanggal transaksi terakhir; null = belum pernah
  hariSunyi: number | null
}

/** Nasabah aktif yang tidak bertransaksi dalam `hari` hari terakhir. Yang belum pernah menabung ada di urutan akhir. */
export function nasabahPasif(
  nasabah: Pick<Nasabah, 'id' | 'nama_siswa' | 'kelas' | 'status'>[],
  transaksi: Pick<Transaksi, 'id_nasabah' | 'tanggal'>[],
  hariIni: string,
  hari = 30,
): NasabahPasif[] {
  const terakhir = new Map<string, string>()
  for (const t of transaksi) {
    const lama = terakhir.get(t.id_nasabah)
    if (!lama || t.tanggal > lama) terakhir.set(t.id_nasabah, t.tanggal)
  }
  const hasil: NasabahPasif[] = []
  for (const n of nasabah) {
    if (n.status !== 'aktif') continue
    const tgl = terakhir.get(n.id) ?? null
    const sunyi = tgl === null ? null : selisihHari(tgl, hariIni)
    if (sunyi !== null && sunyi < hari) continue
    hasil.push({ id: n.id, nama: n.nama_siswa, kelas: n.kelas, terakhir: tgl, hariSunyi: sunyi })
  }
  return hasil.sort((a, b) => {
    if (a.hariSunyi === null && b.hariSunyi !== null) return 1
    if (b.hariSunyi === null && a.hariSunyi !== null) return -1
    return (b.hariSunyi ?? 0) - (a.hariSunyi ?? 0) || a.nama.localeCompare(b.nama, 'id')
  })
}

export interface PenabungTeratas {
  id: string
  nama: string // nama lengkap (tampilan admin)
  kelas: string
  saldo: number
}

/** Saldo terbesar di antara nasabah aktif (nama lengkap, untuk Admin). */
export function penabungTeratas(
  nasabah: Pick<Nasabah, 'id' | 'nama_siswa' | 'kelas' | 'status'>[],
  transaksi: Pick<Transaksi, 'id_nasabah' | 'jenis_transaksi' | 'nominal'>[],
  jumlah = 5,
): PenabungTeratas[] {
  const saldo = saldoPerNasabah(transaksi)
  return nasabah
    .filter((n) => n.status === 'aktif' && (saldo[n.id] ?? 0) > 0)
    .map((n) => ({ id: n.id, nama: n.nama_siswa, kelas: n.kelas, saldo: saldo[n.id] ?? 0 }))
    .sort((a, b) => b.saldo - a.saldo || a.nama.localeCompare(b.nama, 'id'))
    .slice(0, jumlah)
}

// ---------------------------------------------------------------- target

export interface ProgresTargetAdmin {
  persen: number // 0..100, dibulatkan ke bawah agar "100%" hanya berarti tercapai
  tercapai: boolean
  sisa: number // rupiah yang masih kurang (tidak negatif)
  hariSisa: number | null // null = tanpa tenggat; negatif = lewat
  terlambat: boolean // lewat tenggat dan belum tercapai
}

/** Seperti progresTarget milik Tamu, tetapi hariSisa boleh negatif (lewat tenggat) dan ada penanda terlambat. */
export function progresTargetAdmin(terkumpul: number, nominal: number, tenggat: string | null, hariIni: string): ProgresTargetAdmin {
  const aman = Math.max(0, terkumpul)
  const tercapai = nominal > 0 && aman >= nominal
  const hariSisa = tenggat ? selisihHari(hariIni, tenggat) : null
  return {
    persen: nominal > 0 ? Math.min(100, Math.floor((aman / nominal) * 100)) : 0,
    tercapai,
    sisa: Math.max(0, nominal - aman),
    hariSisa,
    terlambat: hariSisa !== null && hariSisa < 0 && !tercapai,
  }
}

// ---------------------------------------------------------------- CSV

export interface KolomCsv<T> {
  judul: string
  nilai: (baris: T) => string | number | null | undefined
}

/**
 * Satu sel CSV. Sel teks yang diawali = + - @ (atau tab/CR) diberi tanda petik di depan agar
 * Excel/Sheets tidak menjalankannya sebagai rumus (CSV injection). Angka asli tidak diubah.
 */
export function selCsv(nilai: string | number | null | undefined): string {
  if (nilai === null || nilai === undefined) return ''
  let teks = typeof nilai === 'number' ? String(nilai) : nilai
  if (typeof nilai === 'string' && /^[=+\-@\t\r]/.test(teks)) teks = `'${teks}`
  return /[",\r\n]/.test(teks) ? `"${teks.replace(/"/g, '""')}"` : teks
}

/** CSV dengan pemisah koma dan baris CRLF. Tambahkan BOM saat menyimpan berkas agar Excel membaca UTF-8. */
export function keCsv<T>(baris: T[], kolom: KolomCsv<T>[]): string {
  const kepala = kolom.map((k) => selCsv(k.judul)).join(',')
  const isi = baris.map((b) => kolom.map((k) => selCsv(k.nilai(b))).join(','))
  return [kepala, ...isi].join('\r\n') + '\r\n'
}

// ---------------------------------------------------------------- label

/** Rupiah ringkas untuk sumbu grafik: 1500 menjadi "Rp1,5 rb", 2000000 menjadi "Rp2 jt". */
export function rupiahRingkas(n: number): string {
  const mutlak = Math.abs(n)
  const tanda = n < 0 ? '-' : ''
  const bulat = (x: number) => String(Math.round(x * 10) / 10).replace('.', ',')
  if (mutlak >= 1_000_000_000) return `${tanda}Rp${bulat(mutlak / 1_000_000_000)} M`
  if (mutlak >= 1_000_000) return `${tanda}Rp${bulat(mutlak / 1_000_000)} jt`
  if (mutlak >= 1_000) return `${tanda}Rp${bulat(mutlak / 1_000)} rb`
  return `${tanda}Rp${mutlak}`
}

/** Batas atas "bulat" untuk sumbu: 1, 2, 5 dikali pangkat sepuluh. Nol menjadi 1000 agar sumbu tidak runtuh. */
export function batasBulat(n: number): number {
  if (n <= 0) return 1000
  const pangkat = Math.pow(10, Math.floor(Math.log10(n)))
  for (const k of [1, 2, 5, 10]) if (k * pangkat >= n) return k * pangkat
  return 10 * pangkat
}
