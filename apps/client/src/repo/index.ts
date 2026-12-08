import { db } from '../db'
import { getSupabase } from '../online/client'
import { useSesi } from '../stores/sesi'
import type { BankRepo } from './BankRepo'
import type { FiturRepo } from './FiturRepo'
import { buatPencatat, LocalFitur } from './LocalFitur'
import { LocalRepo } from './LocalRepo'
import { SupabaseFitur } from './SupabaseFitur'
import { SupabaseRepo } from './SupabaseRepo'

export type { BankRepo } from './BankRepo'
export type { FiturRepo } from './FiturRepo'

let lokal: LocalRepo | null = null
let online: SupabaseRepo | null = null
let fiturLokal: LocalFitur | null = null
let fiturOnline: SupabaseFitur | null = null

// Nama pada log diambil saat mencatat, bukan saat repo dibuat, supaya mengikuti akun yang sedang aktif
const namaPengguna = () => useSesi().namaPetugas

/** Repo mengikuti mode yang sedang aktif. Halaman tidak perlu tahu data berasal dari mana. */
export function getRepo(): BankRepo {
  const sesi = useSesi()
  if (sesi.mode === 'online') {
    return (online ??= new SupabaseRepo(getSupabase, () => useSesi().peran === 'tamu'))
  }
  // Mode Online mencatat log lewat trigger di database; Mode Demo mencatatnya sendiri
  return (lokal ??= new LocalRepo(db, buatPencatat(db, namaPengguna)))
}

/** Pengumuman, target, dan log. Mengikuti mode aktif seperti getRepo(). */
export function getFitur(): FiturRepo {
  const sesi = useSesi()
  if (sesi.mode === 'online') return (fiturOnline ??= new SupabaseFitur(getSupabase))
  return (fiturLokal ??= new LocalFitur(db, namaPengguna))
}
