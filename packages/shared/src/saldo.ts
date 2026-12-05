import { copy } from './brand'
import type { Ringkasan, Transaksi } from './types'

type BarisHitung = Pick<Transaksi, 'jenis_transaksi' | 'nominal'>

/** Total setoran, total penarikan, dan saldo mengendap (setor dikurangi tarik). */
export function hitungRingkasan(transaksi: BarisHitung[]): Ringkasan {
  let setor = 0
  let tarik = 0
  for (const t of transaksi) {
    if (t.jenis_transaksi === 'Setor') setor += t.nominal
    else tarik += t.nominal
  }
  return { setor, tarik, saldo: setor - tarik }
}

/** Saldo satu nasabah, atau seluruh nasabah bila idNasabah tidak diberikan. */
export function hitungSaldo(
  transaksi: Array<BarisHitung & Pick<Transaksi, 'id_nasabah'>>,
  idNasabah?: string,
): number {
  const baris = idNasabah ? transaksi.filter((t) => t.id_nasabah === idNasabah) : transaksi
  return hitungRingkasan(baris).saldo
}

export type HasilValidasi = { ok: true } | { ok: false; pesan: string }

/** Penarikan ditolak bila nominal melebihi saldo. */
export function validasiPenarikan(saldo: number, nominal: number): HasilValidasi {
  return nominal > saldo ? { ok: false, pesan: copy.saldoKurang(saldo) } : { ok: true }
}

/** Saldo setiap nasabah dalam satu kali jalan: { [id_nasabah]: saldo }. */
export function saldoPerNasabah(
  transaksi: Array<BarisHitung & Pick<Transaksi, 'id_nasabah'>>,
): Record<string, number> {
  const hasil: Record<string, number> = {}
  for (const t of transaksi) {
    hasil[t.id_nasabah] = (hasil[t.id_nasabah] ?? 0) + (t.jenis_transaksi === 'Setor' ? t.nominal : -t.nominal)
  }
  return hasil
}

export interface BarisMutasi<T> {
  transaksi: T
  saldo: number // saldo setelah transaksi ini
}

/** Menambahkan saldo berjalan. Masukan harus sudah berurutan dari yang terlama. */
export function mutasiDenganSaldo<T extends BarisHitung>(urutan: T[]): Array<BarisMutasi<T>> {
  let berjalan = 0
  return urutan.map((t) => {
    berjalan += t.jenis_transaksi === 'Setor' ? t.nominal : -t.nominal
    return { transaksi: t, saldo: berjalan }
  })
}
