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
