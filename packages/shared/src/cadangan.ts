import { GoSaveError } from './errors'
import { saldoPerNasabah } from './saldo'
import { cadanganSchema, type Cadangan } from './schemas'

/**
 * Membaca dan memeriksa berkas cadangan GoSave. Selain bentuknya, keutuhan datanya juga
 * diperiksa, supaya impor tidak bisa memasukkan data yang merusak aturan (id ganda,
 * transaksi tanpa nasabah, saldo negatif).
 */
export function parseCadangan(teks: string): Cadangan {
  let mentah: unknown
  try {
    mentah = JSON.parse(teks)
  } catch {
    throw new GoSaveError('validasi', 'Berkas ini bukan JSON yang valid.')
  }

  const hasil = cadanganSchema.safeParse(mentah)
  if (!hasil.success) {
    const bagian = (hasil.error.issues[0]?.path ?? []).map(String).join('.')
    throw new GoSaveError(
      'validasi',
      `Berkas ini bukan cadangan GoSave yang valid${bagian ? ` (bagian: ${bagian})` : ''}.`,
      hasil.error.issues,
    )
  }

  const c = hasil.data
  const gagal = (pesan: string) => new GoSaveError('validasi', pesan)

  const idNasabah = new Set<string>()
  const noRekening = new Set<string>()
  for (const n of c.nasabah) {
    if (idNasabah.has(n.id)) throw gagal('Cadangan tidak konsisten: ada nasabah dengan id ganda.')
    if (noRekening.has(n.no_rekening)) {
      throw gagal(`Cadangan tidak konsisten: no. rekening ${n.no_rekening} muncul lebih dari sekali.`)
    }
    idNasabah.add(n.id)
    noRekening.add(n.no_rekening)
  }

  const idTransaksi = new Set<string>()
  for (const t of c.transaksi_tabungan) {
    if (idTransaksi.has(t.id)) throw gagal('Cadangan tidak konsisten: ada transaksi dengan id ganda.')
    if (!idNasabah.has(t.id_nasabah)) {
      throw gagal('Cadangan tidak konsisten: ada transaksi yang nasabahnya tidak ada di berkas.')
    }
    idTransaksi.add(t.id)
  }

  if (Object.values(saldoPerNasabah(c.transaksi_tabungan)).some((s) => s < 0)) {
    throw gagal('Cadangan tidak konsisten: ada nasabah dengan saldo negatif.')
  }

  return c
}
