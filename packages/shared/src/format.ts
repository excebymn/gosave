export const rupiah = (n: number): string => 'Rp' + n.toLocaleString('id-ID')

/** Tanggal lokal perangkat sebagai YYYY-MM-DD (bukan UTC, agar tidak geser hari). */
export function tanggalLokal(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** '2026-12-05' menjadi '5 Des 2026'. */
export function formatTanggal(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

/**
 * Membaca nominal dari isian formulir. Isian <input type="number"> yang diikat dengan v-model
 * menghasilkan ANGKA (bukan teks) bila terisi dan teks kosong bila kosong, jadi keduanya harus ditangani.
 * Mengembalikan null bila kosong atau bukan angka.
 */
export function bacaNominal(masukan: unknown): number | null {
  if (typeof masukan === 'number') return Number.isFinite(masukan) ? masukan : null
  if (typeof masukan !== 'string') return null
  const teks = masukan.trim()
  if (teks === '') return null
  const n = Number(teks)
  return Number.isFinite(n) ? n : null
}
