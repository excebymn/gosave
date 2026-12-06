// Koneksi ke Supabase. Bila VITE_SUPABASE_URL belum diisi, aplikasi hanya punya Mode Demo.
import type { SupabaseClient } from '@supabase/supabase-js'

const URL_SERVER = String(import.meta.env.VITE_SUPABASE_URL ?? '').trim().replace(/\/+$/, '')
const KUNCI_PUBLIK = String(import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim()

export const supabaseTersedia = Boolean(URL_SERVER && KUNCI_PUBLIK)

/** Akses Tamu di Mode Online. Matikan dengan VITE_ONLINE_TAMU=false bila tampilan publik ditutup. */
export const tamuOnlineAktif = String(import.meta.env.VITE_ONLINE_TAMU ?? 'true').trim().toLowerCase() !== 'false'

let klien: Promise<SupabaseClient> | null = null

/** Pustaka Supabase dimuat saat pertama dibutuhkan, jadi pengguna Mode Demo tidak mengunduhnya. */
export function getSupabase(): Promise<SupabaseClient> {
  if (!supabaseTersedia) return Promise.reject(new Error('Supabase belum dikonfigurasi'))
  return (klien ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(URL_SERVER, KUNCI_PUBLIK, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false, // kita tidak memakai tautan ajaib atau OAuth, dan router hash tidak boleh terganggu
      },
    }),
  ))
}

/** Menguji apakah server terjangkau, dengan batas waktu. Alasan teknisnya hanya dicatat ke konsol. */
export async function pingServer(batasMs = 5000): Promise<boolean> {
  if (!supabaseTersedia) return false
  const kontrol = new AbortController()
  const timer = window.setTimeout(() => kontrol.abort(), batasMs)
  try {
    const r = await fetch(`${URL_SERVER}/auth/v1/health`, {
      headers: { apikey: KUNCI_PUBLIK },
      signal: kontrol.signal,
    })
    if (!r.ok) console.warn('Server membalas', r.status)
    return r.ok
  } catch (e) {
    console.warn('Server tidak terjangkau', e)
    return false
  } finally {
    clearTimeout(timer)
  }
}
