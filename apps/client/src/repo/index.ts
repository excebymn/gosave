import type { BankRepo } from './BankRepo'
import { LocalRepo } from './LocalRepo'

export type { BankRepo } from './BankRepo'

let instansi: BankRepo | null = null

/** Hari 5: pilih SupabaseRepo bila mode online aktif. Untuk sekarang selalu Mode Demo. */
export function getRepo(): BankRepo {
  return (instansi ??= new LocalRepo())
}
