import type { LogAktivitas, Pengumuman, PengumumanInput, TargetInput, TargetTabungan } from '@gosave/shared'

/**
 * Fitur tambahan Tahap 4 (pengumuman, target, log). Dipisah dari BankRepo supaya halaman lama tidak terpengaruh.
 * Izin tetap dijaga RLS di database (Mode Online) dan `can()` di antarmuka (Mode Demo).
 */
export interface FiturRepo {
  /** Pengumuman yang sedang tayang (aktif dan belum lewat tanggalnya): dibaca semua peran, termasuk Tamu. */
  pengumumanTayang(hariIni: string): Promise<Pengumuman[]>
  /** Semua pengumuman, termasuk yang mati atau sudah lewat (khusus Admin). */
  semuaPengumuman(): Promise<Pengumuman[]>
  simpanPengumuman(input: PengumumanInput): Promise<Pengumuman>
  hapusPengumuman(id: string): Promise<void>

  /** Target seluruh sekolah, atau null bila belum diatur: dibaca semua peran, termasuk Tamu. */
  targetSekolah(): Promise<TargetTabungan | null>
  /** Semua target (sekolah dan pribadi) untuk Admin dan Petugas. */
  semuaTarget(): Promise<TargetTabungan[]>
  simpanTarget(input: TargetInput): Promise<TargetTabungan>
  hapusTarget(id: string): Promise<void>

  /** Log terbaru lebih dulu (khusus Admin). */
  daftarLog(batas?: number): Promise<LogAktivitas[]>
}
