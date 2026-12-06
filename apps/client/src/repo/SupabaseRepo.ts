import {
  GoSaveError,
  copy,
  nasabahInputSchema,
  parseOrThrow,
  transaksiInputSchema,
  type FilterTransaksi,
  type Nasabah,
  type NasabahInput,
  type Ringkasan,
  type Transaksi,
  type TransaksiInput,
} from '@gosave/shared'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { BankRepo } from './BankRepo'

const UKURAN_HALAMAN = 1000 // batas bawaan baris per permintaan di Supabase

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Baris = Record<string, any>

interface GalatPostgrest {
  message?: string
  details?: string | null
  hint?: string | null
  code?: string
}

interface Konteks {
  aksi?: 'hapus' | 'transaksi'
  noRekening?: string
}

/**
 * Mengubah galat dari Supabase menjadi GoSaveError dengan pesan yang aman ditampilkan.
 * Kode pendek (saldo_kurang dst.) berasal dari trigger di supabase/0001_skema.sql.
 * Galat yang tidak dikenal dikembalikan apa adanya, supaya pesanGalat() mencatatnya ke konsol.
 */
export function petakanGalat(e: GalatPostgrest, konteks: Konteks = {}): Error {
  const pesan = e.message ?? ''
  switch (pesan) {
    case 'saldo_kurang':
      return new GoSaveError('saldo_kurang', copy.saldoKurang(Number(e.details ?? 0)))
    case 'nasabah_nonaktif':
      return new GoSaveError('nasabah_nonaktif', 'Nasabah ini nonaktif, jadi belum bisa bertransaksi.')
    case 'nasabah_tidak_ada':
      return new GoSaveError('nasabah_tidak_ada', 'Nasabah tidak ditemukan.')
  }

  if (e.code === '23505') {
    return new GoSaveError(
      'no_rekening_duplikat',
      konteks.noRekening ? `No. rekening ${konteks.noRekening} sudah dipakai.` : 'No. rekening sudah dipakai.',
    )
  }
  if (e.code === '23503') {
    return konteks.aksi === 'hapus'
      ? new GoSaveError(
          'nasabah_punya_transaksi',
          'Nasabah ini sudah punya transaksi, jadi tidak bisa dihapus. Nonaktifkan saja.',
        )
      : new GoSaveError('nasabah_tidak_ada', 'Nasabah tidak ditemukan.')
  }
  if (e.code === '42501' || e.code === 'PGRST301' || e.code === 'PGRST303' || /jwt/i.test(pesan)) {
    return new GoSaveError(
      'tidak_berwenang',
      'Kamu tidak punya izin untuk ini, atau sesi loginmu sudah habis. Coba masuk lagi.',
    )
  }
  if (/failed to fetch|networkerror|network request failed|load failed|timeout|abort/i.test(pesan)) {
    return new GoSaveError('jaringan', 'Tidak bisa menghubungi server. Periksa koneksi internetmu.')
  }
  return new Error(pesan || 'Galat tidak dikenal dari server')
}

/**
 * Membaca semua baris, halaman demi halaman. Supabase membatasi jumlah baris per permintaan
 * (bawaan 1000), dan membaca sebagian saja akan membuat saldo salah hitung tanpa ada tanda apa pun.
 */
async function semuaBaris(
  buat: (dari: number, sampai: number) => PromiseLike<{ data: Baris[] | null; count: number | null; error: GalatPostgrest | null }>,
): Promise<Baris[]> {
  const hasil: Baris[] = []
  for (let dari = 0; ; dari += UKURAN_HALAMAN) {
    const { data, count, error } = await buat(dari, dari + UKURAN_HALAMAN - 1)
    if (error) throw petakanGalat(error)
    const baris = data ?? []
    hasil.push(...baris)
    if (baris.length === 0 || (count !== null && hasil.length >= count)) return hasil
  }
}

/** Membuang karakter yang punya arti khusus di filter PostgREST, supaya kata cari tidak bisa merusak kueri. */
export function bersihkanCari(q?: string): string {
  return (q ?? '').replace(/[,()"'\\%_*:]/g, ' ').replace(/\s+/g, ' ').trim()
}

const petaNasabah = (r: Baris): Nasabah => ({
  id: r.id,
  no_rekening: r.no_rekening,
  nama_siswa: r.nama_siswa,
  kelas: r.kelas,
  status: r.status,
  created_at: r.created_at,
  updated_at: r.updated_at,
})

// Tamu membaca dari tampilan publik: nomor rekening sudah disamarkan oleh database
const petaNasabahPublik = (r: Baris): Nasabah => ({
  id: r.id,
  no_rekening: r.no_rekening_samar,
  nama_siswa: r.nama_siswa,
  kelas: r.kelas,
  status: 'aktif',
  created_at: '',
  updated_at: '',
})

const petaTransaksi = (r: Baris): Transaksi => ({
  id: r.id,
  id_nasabah: r.id_nasabah,
  jenis_transaksi: r.jenis_transaksi,
  nominal: Number(r.nominal),
  tanggal: r.tanggal,
  petugas: r.petugas,
  id_petugas: r.id_petugas ?? null, // tidak ada di tampilan publik
  keterangan: r.keterangan ?? null, // tidak ada di tampilan publik
  created_at: r.created_at ?? `${r.tanggal}T00:00:00.000Z`,
})

export class SupabaseRepo implements BankRepo {
  /**
   * @param ambilKlien mengambil klien Supabase (dimuat saat pertama dibutuhkan)
   * @param adalahTamu true bila pengguna belum login, jadi hanya boleh membaca tampilan publik
   */
  constructor(
    private readonly ambilKlien: () => Promise<SupabaseClient>,
    private readonly adalahTamu: () => boolean,
  ) {}

  async listNasabah(q?: string): Promise<Nasabah[]> {
    const klien = await this.ambilKlien()
    const tamu = this.adalahTamu()
    const kata = bersihkanCari(q)
    // Tamu tidak bisa mencari lewat no. rekening, karena yang tampil sudah disamarkan
    const filter = tamu
      ? `nama_siswa.ilike.*${kata}*,kelas.ilike.*${kata}*`
      : `nama_siswa.ilike.*${kata}*,no_rekening.ilike.*${kata}*,kelas.ilike.*${kata}*`

    const baris = await semuaBaris((dari, sampai) => {
      let kueri = klien.from(tamu ? 'v_nasabah_publik' : 'nasabah').select('*', { count: 'exact' })
      if (kata) kueri = kueri.or(filter)
      return kueri.order('nama_siswa', { ascending: true }).order('id', { ascending: true }).range(dari, sampai)
    })
    return baris.map(tamu ? petaNasabahPublik : petaNasabah)
  }

  async saveNasabah(input: NasabahInput): Promise<Nasabah> {
    const data = parseOrThrow(nasabahInputSchema, input)
    const klien = await this.ambilKlien()

    if (data.id) {
      const ubah: Baris = { nama_siswa: data.nama_siswa, kelas: data.kelas }
      if (data.no_rekening) ubah.no_rekening = data.no_rekening
      if (data.status) ubah.status = data.status
      const hasil = await klien.from('nasabah').update(ubah).eq('id', data.id).select().maybeSingle()
      if (hasil.error) throw petakanGalat(hasil.error, { noRekening: data.no_rekening })
      if (hasil.data) return petaNasabah(hasil.data)
      // Tidak ada baris yang berubah: id belum ada (misalnya hasil impor), jadi dibuat baru.
      // Bila penyebabnya izin, penambahan di bawah juga ditolak oleh RLS.
    }

    const baru: Baris = {
      id: data.id,
      nama_siswa: data.nama_siswa,
      kelas: data.kelas,
      no_rekening: data.no_rekening, // kosong = dibuat otomatis oleh database
      status: data.status ?? 'aktif',
    }
    const hasil = await klien.from('nasabah').insert(baru).select().single()
    if (hasil.error) throw petakanGalat(hasil.error, { noRekening: data.no_rekening })
    return petaNasabah(hasil.data)
  }

  async deleteNasabah(id: string): Promise<void> {
    const klien = await this.ambilKlien()
    const hasil = await klien.from('nasabah').delete().eq('id', id).select('id')
    if (hasil.error) throw petakanGalat(hasil.error, { aksi: 'hapus' })
    // RLS yang menolak penghapusan tidak menimbulkan galat, hanya nol baris
    if (!hasil.data?.length) {
      throw new GoSaveError('tidak_berwenang', 'Nasabah tidak ditemukan, atau kamu tidak punya izin untuk menghapusnya.')
    }
  }

  async listTransaksi(filter: FilterTransaksi): Promise<Transaksi[]> {
    const klien = await this.ambilKlien()
    const tabel = this.adalahTamu() ? 'v_transaksi_publik' : 'transaksi_tabungan'

    const baris = await semuaBaris((dari, sampai) => {
      let kueri = klien.from(tabel).select('*', { count: 'exact' })
      if (filter.jenis) kueri = kueri.eq('jenis_transaksi', filter.jenis)
      if (filter.id_nasabah) kueri = kueri.eq('id_nasabah', filter.id_nasabah)
      if (filter.dari) kueri = kueri.gte('tanggal', filter.dari)
      if (filter.sampai) kueri = kueri.lte('tanggal', filter.sampai)
      return kueri
        .order('tanggal', { ascending: false })
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .range(dari, sampai)
    })
    return baris.map(petaTransaksi)
  }

  async addTransaksi(input: TransaksiInput): Promise<Transaksi> {
    const data = parseOrThrow(transaksiInputSchema, input)
    const klien = await this.ambilKlien()
    // id_petugas dan nama petugas sengaja tidak dikirim: trigger mengisinya dari akun yang login
    const hasil = await klien
      .from('transaksi_tabungan')
      .insert({
        id_nasabah: data.id_nasabah,
        jenis_transaksi: data.jenis_transaksi,
        nominal: data.nominal,
        tanggal: data.tanggal,
        petugas: data.petugas,
        keterangan: data.keterangan ?? null,
      })
      .select()
      .single()
    if (hasil.error) throw petakanGalat(hasil.error, { aksi: 'transaksi' })
    return petaTransaksi(hasil.data)
  }

  async mutasi(idNasabah: string): Promise<Transaksi[]> {
    const klien = await this.ambilKlien()
    const tabel = this.adalahTamu() ? 'v_transaksi_publik' : 'transaksi_tabungan'
    const baris = await semuaBaris((dari, sampai) =>
      klien
        .from(tabel)
        .select('*', { count: 'exact' })
        .eq('id_nasabah', idNasabah)
        .order('tanggal', { ascending: true })
        .order('created_at', { ascending: true })
        .order('id', { ascending: true })
        .range(dari, sampai),
    )
    return baris.map(petaTransaksi)
  }

  async ringkasan(): Promise<Ringkasan> {
    const klien = await this.ambilKlien()
    const hasil = await klien.from('v_ringkasan_publik').select('*').single()
    if (hasil.error) throw petakanGalat(hasil.error)
    return {
      setor: Number(hasil.data.total_setor),
      tarik: Number(hasil.data.total_tarik),
      saldo: Number(hasil.data.saldo_mengendap),
    }
  }
}
