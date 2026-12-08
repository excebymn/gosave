import {
  GoSaveError,
  parseOrThrow,
  pengumumanInputSchema,
  targetInputSchema,
  type LogAktivitas,
  type Pengumuman,
  type PengumumanInput,
  type TargetInput,
  type TargetTabungan,
} from '@gosave/shared'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { FiturRepo } from './FiturRepo'
import { petakanGalat } from './SupabaseRepo'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Baris = Record<string, any>

const petaPengumuman = (r: Baris): Pengumuman => ({
  id: r.id,
  judul: r.judul,
  isi: r.isi,
  tampil_sampai: r.tampil_sampai ?? null,
  aktif: r.aktif ?? true, // tampilan publik hanya memuat yang aktif
  created_at: r.created_at,
})

const petaTarget = (r: Baris): TargetTabungan => ({
  id: r.id ?? 'sekolah', // tampilan publik tidak punya id
  id_nasabah: r.id_nasabah ?? null,
  nama: r.nama,
  nominal: Number(r.nominal),
  tenggat: r.tenggat ?? null,
  created_at: r.created_at ?? '',
})

const petaLog = (r: Baris): LogAktivitas => ({
  id: r.id,
  waktu: r.waktu,
  id_pengguna: r.id_pengguna ?? null,
  nama_pengguna: r.nama_pengguna,
  aksi: r.aksi,
  objek: r.objek,
  rincian: r.rincian ?? '',
})

export class SupabaseFitur implements FiturRepo {
  constructor(private readonly ambilKlien: () => Promise<SupabaseClient>) {}

  async pengumumanTayang(): Promise<Pengumuman[]> {
    const klien = await this.ambilKlien()
    // Penyaringan tanggal dilakukan di database (current_date), bukan di perangkat
    const { data, error } = await klien.from('v_pengumuman_publik').select('*').order('created_at', { ascending: false })
    if (error) throw petakanGalat(error)
    return (data ?? []).map(petaPengumuman)
  }

  async semuaPengumuman(): Promise<Pengumuman[]> {
    const klien = await this.ambilKlien()
    const { data, error } = await klien.from('pengumuman').select('*').order('created_at', { ascending: false })
    if (error) throw petakanGalat(error)
    return (data ?? []).map(petaPengumuman)
  }

  async simpanPengumuman(input: PengumumanInput): Promise<Pengumuman> {
    const d = parseOrThrow(pengumumanInputSchema, input)
    const klien = await this.ambilKlien()
    const isi: Baris = { judul: d.judul, isi: d.isi, tampil_sampai: d.tampil_sampai ?? null }
    if (d.aktif !== undefined) isi.aktif = d.aktif
    const hasil = d.id
      ? await klien.from('pengumuman').update(isi).eq('id', d.id).select().maybeSingle()
      : await klien.from('pengumuman').insert(isi).select().single()
    if (hasil.error) throw petakanGalat(hasil.error)
    if (!hasil.data) throw new GoSaveError('tidak_berwenang', 'Pengumuman tidak ditemukan, atau kamu tidak punya izin mengubahnya.')
    return petaPengumuman(hasil.data)
  }

  async hapusPengumuman(id: string): Promise<void> {
    const klien = await this.ambilKlien()
    const { data, error } = await klien.from('pengumuman').delete().eq('id', id).select('id')
    if (error) throw petakanGalat(error)
    if (!data?.length) throw new GoSaveError('tidak_berwenang', 'Pengumuman tidak ditemukan, atau kamu tidak punya izin menghapusnya.')
  }

  async targetSekolah(): Promise<TargetTabungan | null> {
    const klien = await this.ambilKlien()
    const { data, error } = await klien.from('v_target_sekolah').select('*').maybeSingle()
    if (error) throw petakanGalat(error)
    return data ? petaTarget(data) : null
  }

  async semuaTarget(): Promise<TargetTabungan[]> {
    const klien = await this.ambilKlien()
    const { data, error } = await klien.from('target_tabungan').select('*').order('created_at', { ascending: false })
    if (error) throw petakanGalat(error)
    return (data ?? []).map(petaTarget).sort((a, b) => Number(b.id_nasabah === null) - Number(a.id_nasabah === null))
  }

  async simpanTarget(input: TargetInput): Promise<TargetTabungan> {
    const d = parseOrThrow(targetInputSchema, input)
    const klien = await this.ambilKlien()
    const isi: Baris = { id_nasabah: d.id_nasabah ?? null, nama: d.nama, nominal: d.nominal, tenggat: d.tenggat ?? null }
    const hasil = d.id
      ? await klien.from('target_tabungan').update(isi).eq('id', d.id).select().maybeSingle()
      : await klien.from('target_tabungan').insert(isi).select().single()
    if (hasil.error) {
      if (hasil.error.code === '23505') throw new GoSaveError('validasi', 'Target sekolah hanya boleh satu. Ubah yang sudah ada.')
      throw petakanGalat(hasil.error)
    }
    if (!hasil.data) throw new GoSaveError('tidak_berwenang', 'Target tidak ditemukan, atau kamu tidak punya izin mengubahnya.')
    return petaTarget(hasil.data)
  }

  async hapusTarget(id: string): Promise<void> {
    const klien = await this.ambilKlien()
    const { data, error } = await klien.from('target_tabungan').delete().eq('id', id).select('id')
    if (error) throw petakanGalat(error)
    if (!data?.length) throw new GoSaveError('tidak_berwenang', 'Target tidak ditemukan, atau kamu tidak punya izin menghapusnya.')
  }

  async daftarLog(batas = 200): Promise<LogAktivitas[]> {
    const klien = await this.ambilKlien()
    const { data, error } = await klien.from('log_aktivitas').select('*').order('waktu', { ascending: false }).limit(batas)
    if (error) throw petakanGalat(error)
    return (data ?? []).map(petaLog)
  }
}
