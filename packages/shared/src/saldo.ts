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
