import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { GoSaveError, PERAN_INFO, can, type Aksi, type Peran } from '@gosave/shared'
import { getSupabase, supabaseTersedia } from '../online/client'

type Mode = 'demo' | 'online'

const KUNCI_MODE = 'gosave_mode'
const KUNCI_PERAN = 'gosave_peran'
const PERAN_VALID: Peran[] = ['admin', 'petugas', 'tamu']
const BATAS_PULIH_MS = 5000

function bacaPenyimpanan(kunci: string): string | null {
  try {
    return localStorage.getItem(kunci)
  } catch {
    return null
  }
}

function tulisPenyimpanan(kunci: string, nilai: string | null) {
  try {
    if (nilai === null) localStorage.removeItem(kunci)
    else localStorage.setItem(kunci, nilai)
  } catch {
    // penyimpanan tidak tersedia: pilihan hanya berlaku selama aplikasi terbuka
  }
}

const bacaPeran = (): Peran | null => {
  const v = bacaPenyimpanan(KUNCI_PERAN)
  return PERAN_VALID.includes(v as Peran) ? (v as Peran) : null
}

function batasWaktu(ms: number): Promise<never> {
  return new Promise((_, tolak) => window.setTimeout(() => tolak(new Error('Waktu habis')), ms))
}

// Pemulihan sesi cukup dijalankan sekali per pemuatan aplikasi
let promesaSiap: Promise<void> | null = null
let pendengarAuthTerpasang = false

export const useSesi = defineStore('sesi', () => {
  const mode = ref<Mode>('demo')
  const peran = ref<Peran | null>(null)
  const namaOnline = ref('')

  const namaPetugas = computed(() => {
    if (!peran.value) return ''
    return mode.value === 'online' ? namaOnline.value : `${PERAN_INFO[peran.value].label} (demo)`
  })

  function simpan() {
    tulisPenyimpanan(KUNCI_MODE, mode.value)
    // Peran online (admin, petugas) tidak disimpan: pulih dari sesi login. Hanya Tamu yang diingat.
    const ingat = mode.value === 'demo' || peran.value === 'tamu' ? peran.value : null
    tulisPenyimpanan(KUNCI_PERAN, ingat)
  }

  /** Membaca peran akun dari tabel profiles. Akun tanpa peran ditolak. */
  async function muatProfil(idPengguna: string) {
    const klien = await getSupabase()
    const { data, error } = await klien.from('profiles').select('peran, nama').eq('id', idPengguna).maybeSingle()
    if (error) throw error
    if (!data) {
      throw new GoSaveError('tidak_berwenang', 'Akun ini belum diberi peran. Hubungi admin sekolah.')
    }
    peran.value = data.peran as Peran
    namaOnline.value = data.nama as string
  }

  function pasangPendengarAuth(klien: Awaited<ReturnType<typeof getSupabase>>) {
    if (pendengarAuthTerpasang) return
    pendengarAuthTerpasang = true
    // Sesi dicabut atau kedaluwarsa: peran dikosongkan, navigasi berikutnya kembali ke halaman awal
    klien.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT' && mode.value === 'online' && peran.value && peran.value !== 'tamu') {
        peran.value = null
        namaOnline.value = ''
      }
    })
  }

  async function pulihkan() {
    const modeTersimpan = bacaPenyimpanan(KUNCI_MODE)
    const peranTersimpan = bacaPeran()

    if (modeTersimpan === 'online' && supabaseTersedia) {
      mode.value = 'online'
      if (peranTersimpan === 'tamu') {
        peran.value = 'tamu'
        return
      }
      try {
        const klien = await getSupabase()
        pasangPendengarAuth(klien)
        const { data } = await Promise.race([klien.auth.getSession(), batasWaktu(BATAS_PULIH_MS)])
        if (data.session) await Promise.race([muatProfil(data.session.user.id), batasWaktu(BATAS_PULIH_MS)])
      } catch (e) {
        console.warn('Sesi online tidak bisa dipulihkan', e)
      }
      return
    }

    mode.value = 'demo'
    peran.value = peranTersimpan
  }

  /** Dipanggil router sebelum halaman yang butuh peran, agar sesi yang tersimpan sempat dipulihkan. */
  function pastikanSiap(): Promise<void> {
    return (promesaSiap ??= pulihkan())
  }

  // ---- Mode Demo
  function pilihPeran(p: Peran) {
    mode.value = 'demo'
    peran.value = p
    namaOnline.value = ''
    simpan()
  }

  // ---- Mode Online
  function masukTamuOnline() {
    mode.value = 'online'
    peran.value = 'tamu'
    namaOnline.value = ''
    simpan()
  }

  async function masukOnline(email: string, kataSandi: string) {
    const klien = await getSupabase()
    pasangPendengarAuth(klien)
    const { data, error } = await klien.auth.signInWithPassword({ email: email.trim(), password: kataSandi })
    if (error) {
      if (/invalid login credentials|invalid_credentials/i.test(`${error.code ?? ''} ${error.message}`)) {
        throw new GoSaveError('validasi', 'Email atau kata sandi salah.')
      }
      if (/failed to fetch|network|timeout/i.test(error.message)) {
        throw new GoSaveError('jaringan', 'Tidak bisa menghubungi server. Periksa koneksi internetmu.')
      }
      throw error
    }
    try {
      await muatProfil(data.user.id)
    } catch (e) {
      await klien.auth.signOut() // jangan biarkan akun tanpa peran tetap login
      throw e
    }
    mode.value = 'online'
    simpan()
  }

  async function keluar() {
    const online = mode.value === 'online' && peran.value !== null && peran.value !== 'tamu'
    peran.value = null
    namaOnline.value = ''
    tulisPenyimpanan(KUNCI_PERAN, null)
    if (online) {
      try {
        await (await getSupabase()).auth.signOut()
      } catch (e) {
        console.warn('Keluar dari server gagal, sesi lokal sudah dibersihkan', e)
      }
    }
  }

  function boleh(aksi: Aksi): boolean {
    if (!peran.value) return false
    if (aksi === 'demo.kelola' && mode.value !== 'demo') return false // data online tidak boleh disentuh dari menu demo
    return can(peran.value, aksi)
  }

  return { mode, peran, namaPetugas, namaOnline, pastikanSiap, pilihPeran, masukTamuOnline, masukOnline, keluar, boleh }
})
