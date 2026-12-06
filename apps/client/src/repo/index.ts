import { getSupabase } from '../online/client'
import { useSesi } from '../stores/sesi'
import type { BankRepo } from './BankRepo'
import { LocalRepo } from './LocalRepo'
import { SupabaseRepo } from './SupabaseRepo'

export type { BankRepo } from './BankRepo'

let lokal: LocalRepo | null = null
let online: SupabaseRepo | null = null

/** Repo mengikuti mode yang sedang aktif. Halaman tidak perlu tahu data berasal dari mana. */
export function getRepo(): BankRepo {
  const sesi = useSesi()
  if (sesi.mode === 'online') {
    return (online ??= new SupabaseRepo(getSupabase, () => useSesi().peran === 'tamu'))
  }
  return (lokal ??= new LocalRepo())
}
