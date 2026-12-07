// Logika murni untuk tampilan Tamu: papan penabung, lencana, target, simulasi, dan kuis harian.
// Semuanya fungsi biasa tanpa akses database, supaya mudah diuji dan sama di Mode Demo dan Mode Online.
import { saldoPerNasabah } from './saldo'
import type { Nasabah, Transaksi } from './types'

type Baris = Pick<Transaksi, 'jenis_transaksi' | 'nominal' | 'tanggal'>

const HARI_MS = 86_400_000

/** '2026-12-05' menjadi nomor hari sejak 1970 (UTC), supaya selisih hari tidak terpengaruh zona waktu. */
function nomorHari(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number)
  return Math.floor(Date.UTC(y!, m! - 1, d!) / HARI_MS)
}

// ---------------------------------------------------------------- nama

/**
 * Nama yang boleh tampil di halaman Tamu: nama depan dan inisial kata terakhir ("Budi Santoso" jadi "Budi S.").
 * Semua tampilan nama untuk Tamu harus lewat fungsi ini, jadi aturannya cukup diubah di sini.
 */
export function namaPublik(nama: string): string {
  const kata = nama.trim().split(/\s+/).filter(Boolean)
  if (kata.length === 0) return 'Siswa'
  if (kata.length === 1) return kata[0]!
  return `${kata[0]} ${kata[kata.length - 1]!.charAt(0).toUpperCase()}.`
}

// ---------------------------------------------------------------- lencana

export type IdLencana =
  | 'langkah-pertama'
  | 'rajin'
  | 'beruntun'
  | 'tabungan-utuh'
  | 'seratus-ribu'
  | 'setengah-juta'

export const LENCANA: Record<IdLencana, { nama: string; deskripsi: string }> = {
  'langkah-pertama': { nama: 'Langkah pertama', deskripsi: 'Sudah pernah menabung satu kali.' },
  rajin: { nama: 'Penabung rajin', deskripsi: 'Menabung minimal 8 kali.' },
  beruntun: { nama: 'Beruntun 4 pekan', deskripsi: 'Menabung 4 pekan berturut-turut tanpa bolong.' },
  'tabungan-utuh': { nama: 'Tabungan utuh', deskripsi: 'Menabung minimal 4 kali dan belum pernah menarik.' },
  'seratus-ribu': { nama: 'Seratus ribu', deskripsi: 'Saldo mencapai Rp100.000.' },
  'setengah-juta': { nama: 'Setengah juta', deskripsi: 'Saldo mencapai Rp500.000.' },
}

export const URUTAN_LENCANA = Object.keys(LENCANA) as IdLencana[]

/** Nomor pekan (Senin sampai Minggu) sejak 1970. 1 Jan 1970 hari Kamis, jadi digeser 3 hari. */
const nomorPekan = (iso: string) => Math.floor((nomorHari(iso) + 3) / 7)

/** Rentetan pekan berturut-turut terpanjang yang punya minimal satu setoran. */
export function pekanBeruntunTerpanjang(transaksi: Baris[]): number {
  const pekan = [...new Set(transaksi.filter((t) => t.jenis_transaksi === 'Setor').map((t) => nomorPekan(t.tanggal)))].sort(
    (a, b) => a - b,
  )
  let terpanjang = 0
  let sekarang = 0
  for (let i = 0; i < pekan.length; i++) {
    sekarang = i > 0 && pekan[i] === pekan[i - 1]! + 1 ? sekarang + 1 : 1
    terpanjang = Math.max(terpanjang, sekarang)
  }
  return terpanjang
}

/** Lencana yang sudah didapat satu nasabah, dari seluruh transaksinya. */
export function hitungLencana(transaksi: Baris[]): IdLencana[] {
  let setor = 0
  let tarik = 0
  let saldo = 0
  for (const t of transaksi) {
    if (t.jenis_transaksi === 'Setor') {
      setor++
      saldo += t.nominal
    } else {
      tarik++
      saldo -= t.nominal
    }
  }
  const dapat = new Set<IdLencana>()
  if (setor >= 1) dapat.add('langkah-pertama')
  if (setor >= 8) dapat.add('rajin')
  if (pekanBeruntunTerpanjang(transaksi) >= 4) dapat.add('beruntun')
  if (setor >= 4 && tarik === 0) dapat.add('tabungan-utuh')
  if (saldo >= 100_000) dapat.add('seratus-ribu')
  if (saldo >= 500_000) dapat.add('setengah-juta')
  return URUTAN_LENCANA.filter((id) => dapat.has(id))
}

// ---------------------------------------------------------------- papan penabung

export interface BarisPapan {
  id: string
  nama: string // sudah lewat namaPublik
  kelas: string
  saldo: number
  jumlahSetor: number
  lencana: IdLencana[]
}

/**
 * Papan penabung: nasabah aktif yang pernah bertransaksi, diurutkan dari saldo terbesar.
 * Saldo yang sama diurutkan dari setoran terbanyak, lalu nama, supaya urutannya stabil.
 */
export function susunPapan(nasabah: Nasabah[], transaksi: Transaksi[]): BarisPapan[] {
  const aktif = new Map(nasabah.filter((n) => n.status === 'aktif').map((n) => [n.id, n]))
  const perNasabah = new Map<string, Transaksi[]>()
  for (const t of transaksi) {
    if (!aktif.has(t.id_nasabah)) continue
    const daftar = perNasabah.get(t.id_nasabah)
    if (daftar) daftar.push(t)
    else perNasabah.set(t.id_nasabah, [t])
  }
  const saldo = saldoPerNasabah(transaksi.filter((t) => aktif.has(t.id_nasabah)))

  const papan: BarisPapan[] = []
  for (const [id, riwayat] of perNasabah) {
    const n = aktif.get(id)!
    papan.push({
      id,
      nama: namaPublik(n.nama_siswa),
      kelas: n.kelas,
      saldo: saldo[id] ?? 0,
      jumlahSetor: riwayat.filter((t) => t.jenis_transaksi === 'Setor').length,
      lencana: hitungLencana(riwayat),
    })
  }
  return papan.sort((a, b) => b.saldo - a.saldo || b.jumlahSetor - a.jumlahSetor || a.nama.localeCompare(b.nama, 'id'))
}

export interface BarisKelas {
  kelas: string
  total: number
  anggota: number
  rataRata: number
}

/**
 * Peringkat antar kelas berdasarkan rata-rata saldo per anggota (bukan total), supaya kelas yang
 * lebih kecil tetap punya peluang. Anggota yang belum menabung ikut dihitung.
 */
export function susunKelas(nasabah: Nasabah[], transaksi: Transaksi[]): BarisKelas[] {
  const aktif = nasabah.filter((n) => n.status === 'aktif')
  const saldo = saldoPerNasabah(transaksi)
  const kelompok = new Map<string, { total: number; anggota: number }>()
  for (const n of aktif) {
    const k = kelompok.get(n.kelas) ?? { total: 0, anggota: 0 }
    k.total += saldo[n.id] ?? 0
    k.anggota += 1
    kelompok.set(n.kelas, k)
  }
  return [...kelompok.entries()]
    .map(([kelas, k]) => ({ kelas, total: k.total, anggota: k.anggota, rataRata: Math.round(k.total / k.anggota) }))
    .sort((a, b) => b.rataRata - a.rataRata || a.kelas.localeCompare(b.kelas, 'id'))
}

export interface Aktivitas {
  id: string
  nama: string
  nominal: number
  tanggal: string
}

/** Setoran terbaru untuk ditampilkan sebagai kabar baik. Penarikan sengaja tidak ditampilkan ke Tamu. */
export function aktivitasTerbaru(nasabah: Nasabah[], transaksi: Transaksi[], jumlah = 6): Aktivitas[] {
  const aktif = new Map(nasabah.filter((n) => n.status === 'aktif').map((n) => [n.id, n]))
  return transaksi
    .filter((t) => t.jenis_transaksi === 'Setor' && aktif.has(t.id_nasabah))
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal) || b.created_at.localeCompare(a.created_at))
    .slice(0, jumlah)
    .map((t) => ({
      id: t.id,
      nama: namaPublik(aktif.get(t.id_nasabah)!.nama_siswa),
      nominal: t.nominal,
      tanggal: t.tanggal,
    }))
}

/** Jumlah setoran dalam 7 hari terakhir (termasuk hari ini). */
export function setoranPekanIni(transaksi: Baris[], hariIni: string): number {
  const batas = nomorHari(hariIni) - 6
  return transaksi.filter((t) => t.jenis_transaksi === 'Setor' && nomorHari(t.tanggal) >= batas).length
}

// ---------------------------------------------------------------- target sekolah

export interface ProgresTarget {
  persen: number // 0 sampai 100, dibulatkan
  sisa: number // rupiah yang masih kurang, tidak pernah negatif
  tercapai: boolean
  hariSisa: number | null // null bila tidak ada tenggat; 0 bila tenggat sudah lewat
}

export function progresTarget(total: number, target: number, tenggat: string | null, hariIni: string): ProgresTarget {
  const persen = target > 0 ? Math.min(100, Math.max(0, Math.floor((total / target) * 100))) : 0
  return {
    persen,
    sisa: Math.max(0, target - total),
    tercapai: target > 0 && total >= target,
    hariSisa: tenggat ? Math.max(0, nomorHari(tenggat) - nomorHari(hariIni)) : null,
  }
}

// ---------------------------------------------------------------- simulasi

export type Frekuensi = 'hari-sekolah' | 'pekan'

/** Perkiraan: satu bulan = 20 hari sekolah atau 4 pekan. */
export const KALI_PER_BULAN: Record<Frekuensi, number> = { 'hari-sekolah': 20, pekan: 4 }

export interface Proyeksi {
  total: number
  perBulan: number[] // total kumulatif di akhir tiap bulan, panjangnya sama dengan jumlah bulan
}

export function hitungProyeksi(nominal: number, frekuensi: Frekuensi, bulan: number): Proyeksi {
  const n = Math.max(0, Math.floor(nominal))
  const b = Math.max(0, Math.floor(bulan))
  const perBulan = Array.from({ length: b }, (_, i) => n * KALI_PER_BULAN[frekuensi] * (i + 1))
  return { total: perBulan[b - 1] ?? 0, perBulan }
}

// ---------------------------------------------------------------- kuis harian

/** Indeks 0 sampai jumlah-1 yang berganti setiap hari, sama untuk semua perangkat. */
export function indeksHarian(hariIni: string, jumlah: number): number {
  return jumlah > 0 ? nomorHari(hariIni) % jumlah : 0
}
