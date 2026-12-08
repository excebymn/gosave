// Operasi khusus Mode Demo: isi data contoh, reset, ekspor, dan impor.
// Sengaja terpisah dari BankRepo, karena SupabaseRepo tidak boleh punya fungsi-fungsi ini.
import {
  GoSaveError,
  parseCadangan,
  tanggalLokal,
  hitungSaldo,
  type Cadangan,
  type Transaksi,
} from '@gosave/shared'
import { db as dbBawaan, type GoSaveDb } from '../db'
import { LocalFitur } from './LocalFitur'
import { LocalRepo } from './LocalRepo'

export interface JumlahData {
  nasabah: number
  transaksi: number
}

export async function hitungData(db: GoSaveDb = dbBawaan): Promise<JumlahData> {
  const [nasabah, transaksi] = await Promise.all([db.nasabah.count(), db.transaksi_tabungan.count()])
  return { nasabah, transaksi }
}

export async function resetDemo(db: GoSaveDb = dbBawaan): Promise<void> {
  await db.transaction('rw', db.nasabah, db.transaksi_tabungan, db.pengumuman, db.target_tabungan, db.log_aktivitas, async () => {
    await db.nasabah.clear()
    await db.transaksi_tabungan.clear()
    await db.pengumuman.clear()
    await db.target_tabungan.clear()
    await db.log_aktivitas.clear()
  })
}

/** Pengacak kecil dengan benih tetap, supaya data contoh selalu sama dan bisa diuji. */
function pengacak(benih: number) {
  let a = benih
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const CONTOH: Array<{ nama: string; kelas: string }> = [
  { nama: 'Aisyah Putri', kelas: '4A' },
  { nama: 'Budi Santoso', kelas: '4B' },
  { nama: 'Citra Lestari', kelas: '5A' },
  { nama: 'Dimas Pratama', kelas: '5A' },
  { nama: 'Eka Wulandari', kelas: '5B' },
  { nama: 'Fajar Nugroho', kelas: '6A' },
  { nama: 'Gita Maharani', kelas: '6A' },
  { nama: 'Hendra Saputra', kelas: '6B' },
]
const SETORAN = [2000, 5000, 5000, 10000, 10000, 15000, 20000]
const PETUGAS = ['Bu Rina (demo)', 'Pak Anton (demo)']

/**
 * Mengisi delapan nasabah dengan riwayat sekitar tiga bulan. Hanya boleh saat data masih
 * kosong. Transaksi dibuat berurutan lewat LocalRepo, jadi semua aturan (saldo tidak
 * pernah negatif) tetap berlaku. Nasabah terakhir sengaja tanpa transaksi agar bisa dicoba
 * dihapus, dan satu nasabah dibuat nonaktif.
 */
export async function isiDataContoh(db: GoSaveDb = dbBawaan, sekarang: Date = new Date()): Promise<JumlahData> {
  const { nasabah: ada } = await hitungData(db)
  if (ada > 0) {
    throw new GoSaveError(
      'validasi',
      'Data contoh hanya bisa diisi saat data masih kosong. Hapus semua data dulu bila ingin mengisi ulang.',
    )
  }

  const repo = new LocalRepo(db)
  const acak = pengacak(2026)
  function pilih<T>(daftar: T[]): T {
    return daftar[Math.floor(acak() * daftar.length)]
  }
  const hariLalu = (n: number) => {
    const d = new Date(sekarang)
    d.setDate(d.getDate() - n)
    return tanggalLokal(d)
  }

  let jumlahTransaksi = 0
  for (const [i, contoh] of CONTOH.entries()) {
    const n = await repo.saveNasabah({ nama_siswa: contoh.nama, kelas: contoh.kelas })
    if (i === CONTOH.length - 1) continue // tanpa transaksi

    // Rencanakan 12 pekan ke belakang, lalu urutkan dari yang terlama
    const rencana: Array<{ lalu: number; jenis: 'Setor' | 'Tarik' }> = []
    for (let pekan = 11; pekan >= 0; pekan--) {
      const lalu = Math.max(0, pekan * 7 + Math.floor(acak() * 5))
      if (acak() < 0.8) rencana.push({ lalu, jenis: 'Setor' })
      if (pekan < 9 && acak() < 0.15) rencana.push({ lalu: Math.max(0, lalu - 1), jenis: 'Tarik' })
    }
    rencana.sort((a, b) => b.lalu - a.lalu)

    const riwayat: Transaksi[] = []
    for (const r of rencana) {
      let nominal = r.jenis === 'Setor' ? pilih(SETORAN) : 0
      if (r.jenis === 'Tarik') {
        const saldo = hitungSaldo(riwayat)
        if (saldo < 5000) continue
        nominal = Math.floor((saldo * (0.3 + acak() * 0.5)) / 1000) * 1000
        if (nominal <= 0) continue
      }
      riwayat.push(
        await repo.addTransaksi({
          id_nasabah: n.id,
          jenis_transaksi: r.jenis,
          nominal,
          tanggal: hariLalu(r.lalu),
          petugas: pilih(PETUGAS),
          keterangan: r.jenis === 'Setor' ? (acak() < 0.5 ? 'Tabungan mingguan' : null) : 'Keperluan sekolah',
        }),
      )
    }
    jumlahTransaksi += riwayat.length

    if (contoh.nama === 'Fajar Nugroho') {
      await repo.saveNasabah({ id: n.id, nama_siswa: n.nama_siswa, kelas: n.kelas, status: 'nonaktif' })
    }
  }

  // Contoh fitur Admin supaya dasbor tidak kosong. Tanpa pencatat, jadi log tidak dipenuhi data contoh.
  const fitur = new LocalFitur(db)
  await fitur.simpanTarget({ nama: 'Study tour kelas 6', nominal: 5_000_000, tenggat: tanggalLokal(new Date(sekarang.getTime() + 90 * 86_400_000)) })
  await fitur.simpanPengumuman({ judul: 'Hari menabung tiap Jumat', isi: 'Bawa tabunganmu ke pos GoSave sebelum istirahat pertama. Petugas siap melayani.' })
  await fitur.simpanPengumuman({ judul: 'Lomba kelas penabung teladan', isi: 'Kelas dengan rata-rata saldo tertinggi bulan ini mendapat piala bergilir.', tampil_sampai: tanggalLokal(new Date(sekarang.getTime() + 30 * 86_400_000)) })

  return { nasabah: CONTOH.length, transaksi: jumlahTransaksi }
}

export async function buatCadangan(db: GoSaveDb = dbBawaan): Promise<Cadangan> {
  const [nasabah, transaksi_tabungan] = await Promise.all([db.nasabah.toArray(), db.transaksi_tabungan.toArray()])
  return { aplikasi: 'GoSave', versi: 1, diekspor: new Date().toISOString(), nasabah, transaksi_tabungan }
}

/** Mengganti seluruh data dengan isi cadangan. Berkas diperiksa penuh sebelum apa pun dihapus. */
export async function pulihkanCadangan(teks: string, db: GoSaveDb = dbBawaan): Promise<JumlahData> {
  const c = parseCadangan(teks)
  // Cadangan hanya memuat nasabah dan transaksi. Target pribadi bisa menunjuk nasabah yang tidak ada lagi,
  // jadi pengumuman, target, dan log ikut dikosongkan supaya tidak ada data yatim.
  await db.transaction('rw', db.nasabah, db.transaksi_tabungan, db.pengumuman, db.target_tabungan, db.log_aktivitas, async () => {
    await db.pengumuman.clear()
    await db.target_tabungan.clear()
    await db.log_aktivitas.clear()
    await db.nasabah.clear()
    await db.transaksi_tabungan.clear()
    await db.nasabah.bulkAdd(c.nasabah)
    await db.transaksi_tabungan.bulkAdd(c.transaksi_tabungan)
  })
  return { nasabah: c.nasabah.length, transaksi: c.transaksi_tabungan.length }
}
