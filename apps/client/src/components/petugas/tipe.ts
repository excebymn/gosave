import type { JenisTransaksi } from '@gosave/shared'

/** Isi struk yang ditampilkan setelah transaksi tersimpan. */
export interface DataStruk {
  jenis: JenisTransaksi
  nominal: number
  nama: string
  kelas: string
  tanggal: string
  petugas: string
  keterangan: string | null
  saldoBaru: number
  idTransaksi: string
}
