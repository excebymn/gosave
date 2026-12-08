import {
  GoSaveError,
  buatId,
  parseOrThrow,
  pengumumanInputSchema,
  targetInputSchema,
  type LogAktivitas,
  type Pengumuman,
  type PengumumanInput,
  type TargetInput,
  type TargetTabungan,
} from '@gosave/shared'
import { db as dbBawaan, type GoSaveDb } from '../db'
import type { FiturRepo } from './FiturRepo'

/** Mencatat satu baris log. Dipakai LocalRepo dan LocalFitur; kegagalan mencatat tidak boleh menggagalkan operasi utama. */
export type Pencatat = (aksi: string, objek: string, rincian: string) => Promise<void>

const BATAS_LOG = 1000

// Waktu log dibuat naik sedikitnya 1 ms, supaya urutan tetap pasti walau dua aktivitas terjadi di milidetik yang sama
let waktuTerakhir = 0
function waktuBerikut(): string {
  waktuTerakhir = Math.max(Date.now(), waktuTerakhir + 1)
  return new Date(waktuTerakhir).toISOString()
}

export function buatPencatat(db: GoSaveDb, namaPengguna: () => string): Pencatat {
  return async (aksi, objek, rincian) => {
    try {
      const baris: LogAktivitas = {
        id: buatId(),
        waktu: waktuBerikut(),
        id_pengguna: null,
        nama_pengguna: namaPengguna() || 'Sistem',
        aksi,
        objek,
        rincian: rincian.slice(0, 300),
      }
      await db.log_aktivitas.add(baris)
      // Jaga ukuran: simpan 1000 terbaru saja, supaya penyimpanan perangkat tidak membengkak
      const jumlah = await db.log_aktivitas.count()
      if (jumlah > BATAS_LOG) {
        const lama = await db.log_aktivitas.orderBy('waktu').limit(jumlah - BATAS_LOG).primaryKeys()
        await db.log_aktivitas.bulkDelete(lama)
      }
    } catch (e) {
      console.warn('Log aktivitas gagal dicatat', e)
    }
  }
}

export class LocalFitur implements FiturRepo {
  private readonly catat: Pencatat

  constructor(
    private readonly db: GoSaveDb = dbBawaan,
    namaPengguna: () => string = () => 'Sistem',
  ) {
    this.catat = buatPencatat(db, namaPengguna)
  }

  async pengumumanTayang(hariIni: string): Promise<Pengumuman[]> {
    const semua = await this.semuaPengumuman()
    return semua.filter((p) => p.aktif && (!p.tampil_sampai || p.tampil_sampai >= hariIni))
  }

  async semuaPengumuman(): Promise<Pengumuman[]> {
    const semua = await this.db.pengumuman.toArray()
    return semua.sort((a, b) => b.created_at.localeCompare(a.created_at))
  }

  async simpanPengumuman(input: PengumumanInput): Promise<Pengumuman> {
    const data = parseOrThrow(pengumumanInputSchema, input)
    const lama = data.id ? await this.db.pengumuman.get(data.id) : undefined
    const baris: Pengumuman = {
      id: lama?.id ?? data.id ?? buatId(),
      judul: data.judul,
      isi: data.isi,
      tampil_sampai: data.tampil_sampai ?? null,
      aktif: data.aktif ?? lama?.aktif ?? true,
      created_at: lama?.created_at ?? new Date().toISOString(),
    }
    await this.db.pengumuman.put(baris)
    await this.catat(lama ? 'ubah' : 'tambah', 'pengumuman', baris.judul)
    return baris
  }

  async hapusPengumuman(id: string): Promise<void> {
    const lama = await this.db.pengumuman.get(id)
    await this.db.pengumuman.delete(id)
    if (lama) await this.catat('hapus', 'pengumuman', lama.judul)
  }

  async targetSekolah(): Promise<TargetTabungan | null> {
    return (await this.db.target_tabungan.toArray()).find((t) => t.id_nasabah === null) ?? null
  }

  async semuaTarget(): Promise<TargetTabungan[]> {
    const semua = await this.db.target_tabungan.toArray()
    // Target sekolah di atas, sisanya dari yang terbaru
    return semua.sort((a, b) => Number(b.id_nasabah === null) - Number(a.id_nasabah === null) || b.created_at.localeCompare(a.created_at))
  }

  async simpanTarget(input: TargetInput): Promise<TargetTabungan> {
    const data = parseOrThrow(targetInputSchema, input)
    const semua = await this.db.target_tabungan.toArray()
    const lama = data.id ? semua.find((t) => t.id === data.id) : undefined
    const idNasabah = data.id_nasabah ?? null
    if (idNasabah === null && semua.some((t) => t.id_nasabah === null && t.id !== lama?.id)) {
      throw new GoSaveError('validasi', 'Target sekolah hanya boleh satu. Ubah yang sudah ada.')
    }
    if (idNasabah !== null && !(await this.db.nasabah.get(idNasabah))) {
      throw new GoSaveError('nasabah_tidak_ada', 'Nasabah tidak ditemukan.')
    }
    const baris: TargetTabungan = {
      id: lama?.id ?? data.id ?? buatId(),
      id_nasabah: idNasabah,
      nama: data.nama,
      nominal: data.nominal,
      tenggat: data.tenggat ?? null,
      created_at: lama?.created_at ?? new Date().toISOString(),
    }
    await this.db.target_tabungan.put(baris)
    await this.catat(lama ? 'ubah' : 'tambah', 'target', `${baris.nama} - Rp${baris.nominal}`)
    return baris
  }

  async hapusTarget(id: string): Promise<void> {
    const lama = await this.db.target_tabungan.get(id)
    await this.db.target_tabungan.delete(id)
    if (lama) await this.catat('hapus', 'target', `${lama.nama} - Rp${lama.nominal}`)
  }

  async daftarLog(batas = 200): Promise<LogAktivitas[]> {
    return this.db.log_aktivitas.orderBy('waktu').reverse().limit(batas).toArray()
  }
}
