/** Menyimpan teks sebagai berkas lewat peramban. CSV diberi BOM agar Excel membaca UTF-8 (nama berhuruf aksen). */
export function unduhTeks(nama: string, teks: string, jenis = 'text/csv;charset=utf-8') {
  const isi = jenis.startsWith('text/csv') ? '﻿' + teks : teks
  const url = URL.createObjectURL(new Blob([isi], { type: jenis }))
  const a = document.createElement('a')
  a.href = url
  a.download = nama
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
