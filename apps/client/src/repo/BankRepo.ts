import type {
  FilterTransaksi,
  Nasabah,
  NasabahInput,
  Ringkasan,
  Transaksi,
  TransaksiInput,
} from '@gosave/shared'

/**
 * Satu-satunya pintu data untuk semua halaman.
 * LocalRepo (Dexie) untuk Mode Demo. SupabaseRepo untuk Mode Online ditambahkan di Hari 5.
 * Keduanya melempar GoSaveError dengan pesan yang aman ditampilkan.
 */
export interface BankRepo {
  listNasabah(q?: string): Promise<Nasabah[]>
  saveNasabah(n: NasabahInput): Promise<Nasabah>
  deleteNasabah(id: string): Promise<void>
  listTransaksi(filter: FilterTransaksi): Promise<Transaksi[]>
  addTransaksi(t: TransaksiInput): Promise<Transaksi>
  mutasi(idNasabah: string): Promise<Transaksi[]>
  ringkasan(): Promise<Ringkasan>
}
