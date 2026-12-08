// Bentuk data. Nama kolom snake_case, sama dengan soal dan dengan skema SQL.

export type JenisTransaksi = 'Setor' | 'Tarik'
export type StatusNasabah = 'aktif' | 'nonaktif'
export type Peran = 'admin' | 'petugas' | 'tamu'

export interface Nasabah {
  id: string
  no_rekening: string
  nama_siswa: string
  kelas: string
  status: StatusNasabah
  created_at: string // ISO 8601
  updated_at: string
}

export interface Transaksi {
  id: string
  id_nasabah: string
  jenis_transaksi: JenisTransaksi
  nominal: number // rupiah, bilangan bulat > 0
  tanggal: string // YYYY-MM-DD
  petugas: string
  id_petugas: string | null
  keterangan: string | null
  created_at: string
}

export interface NasabahInput {
  id?: string // diisi saat mengubah
  no_rekening?: string // kosong = dibuat otomatis (REK-0001, dst.)
  nama_siswa: string
  kelas: string
  status?: StatusNasabah
}

export interface TransaksiInput {
  id_nasabah: string
  jenis_transaksi: JenisTransaksi
  nominal: number
  tanggal: string
  petugas: string
  id_petugas?: string | null
  keterangan?: string | null
}

export interface FilterTransaksi {
  jenis?: JenisTransaksi
  id_nasabah?: string
  dari?: string // YYYY-MM-DD, termasuk
  sampai?: string // YYYY-MM-DD, termasuk
}

export interface Ringkasan {
  setor: number
  tarik: number
  saldo: number // saldo mengendap = setor - tarik
}

export const PERAN_INFO: Record<Peran, { label: string; deskripsi: string }> = {
  admin: { label: 'Admin', deskripsi: 'Kelola nasabah, transaksi, dan pengguna' },
  petugas: { label: 'Petugas', deskripsi: 'Catat setoran dan penarikan' },
  tamu: { label: 'Tamu', deskripsi: 'Lihat saldo dan riwayat saja' },
}

// ---- Fitur Admin

export interface Pengumuman {
  id: string
  judul: string
  isi: string
  tampil_sampai: string | null // YYYY-MM-DD, kosong = tanpa batas
  aktif: boolean
  created_at: string
}

export interface PengumumanInput {
  id?: string
  judul: string
  isi: string
  tampil_sampai?: string | null
  aktif?: boolean
}

/** id_nasabah kosong = target seluruh sekolah (hanya satu). */
export interface TargetTabungan {
  id: string
  id_nasabah: string | null
  nama: string
  nominal: number
  tenggat: string | null
  created_at: string
}

export interface TargetInput {
  id?: string
  id_nasabah?: string | null
  nama: string
  nominal: number
  tenggat?: string | null
}

export interface LogAktivitas {
  id: string
  waktu: string // ISO 8601
  id_pengguna: string | null
  nama_pengguna: string
  aksi: string
  objek: string
  rincian: string
}
