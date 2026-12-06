export type KodeError =
  | 'validasi'
  | 'no_rekening_duplikat'
  | 'nasabah_tidak_ada'
  | 'nasabah_nonaktif'
  | 'nasabah_punya_transaksi'
  | 'saldo_kurang'
  | 'jaringan' // tidak bisa menghubungi server
  | 'tidak_berwenang' // tidak punya izin, atau sesi login habis

/** Galat yang pesannya aman ditampilkan langsung ke pengguna. */
export class GoSaveError extends Error {
  readonly kode: KodeError
  readonly detail?: unknown

  constructor(kode: KodeError, pesan: string, detail?: unknown) {
    super(pesan)
    this.name = 'GoSaveError'
    this.kode = kode
    this.detail = detail
  }
}

/** Pesan yang aman ditampilkan. Galat tak dikenal dicatat ke konsol dan diganti pesan umum. */
export function pesanGalat(e: unknown): string {
  if (e instanceof GoSaveError) return e.message
  console.error(e)
  return 'Terjadi masalah. Coba lagi.'
}
