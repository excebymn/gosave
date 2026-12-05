import { ref } from 'vue'
import { defineStore } from 'pinia'
import { can, type Aksi, type Peran } from '@gosave/shared'

const KUNCI = 'gosave_peran'
const PERAN_VALID: Peran[] = ['admin', 'petugas', 'tamu']

function baca(): Peran | null {
  try {
    const v = localStorage.getItem(KUNCI)
    return PERAN_VALID.includes(v as Peran) ? (v as Peran) : null
  } catch {
    return null
  }
}

function simpan(p: Peran | null) {
  try {
    if (p) localStorage.setItem(KUNCI, p)
    else localStorage.removeItem(KUNCI)
  } catch {
    // penyimpanan tidak tersedia: peran hanya berlaku selama aplikasi terbuka
  }
}

export const useSesi = defineStore('sesi', () => {
  const mode = ref<'demo' | 'online'>('demo')
  const peran = ref<Peran | null>(baca())

  function pilihPeran(p: Peran) {
    peran.value = p
    simpan(p)
  }

  function keluar() {
    peran.value = null
    simpan(null)
  }

  function boleh(aksi: Aksi): boolean {
    return peran.value ? can(peran.value, aksi) : false
  }

  return { mode, peran, pilihPeran, keluar, boleh }
})
