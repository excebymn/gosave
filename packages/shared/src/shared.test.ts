import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  GoSaveError,
  bacaNominal,
  buatId,
  buatNoRekening,
  can,
  colors,
  hitungRingkasan,
  hitungSaldo,
  mutasiDenganSaldo,
  nasabahInputSchema,
  parseCadangan,
  parseOrThrow,
  pesanGalat,
  saldoPerNasabah,
  samarkanRekening,
  transaksiInputSchema,
  validasiPenarikan,
  type Aksi,
  aktivitasTerbaru,
  aktivitasPetugas,
  arusHarian,
  arusMingguan,
  bandingkanPeriode,
  geserHari,
  keCsv,
  nasabahPasif,
  penabungTeratas,
  persenUbah,
  rupiahRingkas,
  batasBulat,
  pengumumanInputSchema,
  progresTargetAdmin,
  selCsv,
  targetInputSchema,
  cariNasabah,
  hapusDigit,
  nasabahSering,
  nominalDariDigit,
  ringkasanHari,
  tambahDigit,
  tambahNominal,
  hitungLencana,
  hitungProyeksi,
  indeksHarian,
  namaPublik,
  pekanBeruntunTerpanjang,
  progresTarget,
  setoranPekanIni,
  susunKelas,
  susunPapan,
  temaPeran,
  type Nasabah,
  type Peran,
  type Transaksi,
} from './index'

const t = (id_nasabah: string, jenis_transaksi: 'Setor' | 'Tarik', nominal: number) => ({
  id_nasabah,
  jenis_transaksi,
  nominal,
})

describe('hitung saldo dan ringkasan', () => {
  const data = [t('a', 'Setor', 50000), t('a', 'Tarik', 20000), t('b', 'Setor', 10000)]

  it('menghitung total setor, total tarik, dan saldo mengendap', () => {
    expect(hitungRingkasan(data)).toEqual({ setor: 60000, tarik: 20000, saldo: 40000 })
  })

  it('menghitung saldo per nasabah', () => {
    expect(hitungSaldo(data, 'a')).toBe(30000)
    expect(hitungSaldo(data, 'b')).toBe(10000)
    expect(hitungSaldo(data)).toBe(40000)
  })

  it('daftar kosong menghasilkan nol', () => {
    expect(hitungRingkasan([])).toEqual({ setor: 0, tarik: 0, saldo: 0 })
  })

  it('menghitung saldo semua nasabah sekaligus', () => {
    expect(saldoPerNasabah(data)).toEqual({ a: 30000, b: 10000 })
  })
})

describe('mutasi dengan saldo berjalan', () => {
  it('menghitung saldo setelah setiap transaksi', () => {
    const baris = mutasiDenganSaldo([t('a', 'Setor', 50000), t('a', 'Tarik', 20000), t('a', 'Setor', 5000)])
    expect(baris.map((b) => b.saldo)).toEqual([50000, 30000, 35000])
  })
})

describe('pesanGalat', () => {
  it('memakai pesan GoSaveError apa adanya', () => {
    expect(pesanGalat(new GoSaveError('validasi', 'Nama siswa wajib diisi.'))).toBe('Nama siswa wajib diisi.')
  })

  it('mengganti galat tak dikenal dengan pesan umum', () => {
    const asli = console.error
    console.error = () => {}
    try {
      expect(pesanGalat(new Error('rahasia teknis'))).toBe('Terjadi masalah. Coba lagi.')
    } finally {
      console.error = asli
    }
  })
})

describe('validasi penarikan', () => {
  it('menolak nominal yang melebihi saldo dan menyebut saldo saat ini', () => {
    const hasil = validasiPenarikan(5000, 7000)
    expect(hasil.ok).toBe(false)
    if (!hasil.ok) expect(hasil.pesan).toContain('Rp5.000')
  })

  it('menerima penarikan sebesar saldo', () => {
    expect(validasiPenarikan(5000, 5000).ok).toBe(true)
  })
})

describe('bacaNominal', () => {
  it('menerima angka (hasil v-model pada input type=number) maupun teks', () => {
    expect(bacaNominal(10000)).toBe(10000)
    expect(bacaNominal('10000')).toBe(10000)
    expect(bacaNominal(' 2500 ')).toBe(2500)
  })

  it('kosong atau bukan angka menjadi null', () => {
    expect(bacaNominal('')).toBeNull()
    expect(bacaNominal('   ')).toBeNull()
    expect(bacaNominal('abc')).toBeNull()
    expect(bacaNominal(Number.NaN)).toBeNull()
    expect(bacaNominal(undefined)).toBeNull()
    expect(bacaNominal(null)).toBeNull()
  })

  it('pecahan dikembalikan apa adanya agar ditolak oleh validasi', () => {
    expect(bacaNominal('10.5')).toBe(10.5)
  })
})

describe('nomor rekening', () => {
  it('dimulai dari REK-0001', () => {
    expect(buatNoRekening([])).toBe('REK-0001')
  })

  it('melanjutkan nomor tertinggi dan mengabaikan yang diubah manual', () => {
    expect(buatNoRekening(['REK-0001', 'REK-0009', 'ABC-123'])).toBe('REK-0010')
  })

  it('menyamarkan semua kecuali tiga digit terakhir', () => {
    expect(samarkanRekening('REK-0001')).toBe('••••001')
  })
})

describe('buatId', () => {
  it('menghasilkan UUID v4 yang berbeda setiap kali', () => {
    const a = buatId()
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    expect(buatId()).not.toBe(a)
  })
})

describe('hak akses can(peran, aksi)', () => {
  it('tamu hanya melihat', () => {
    expect(can('tamu', 'nasabah.lihat')).toBe(true)
    expect(can('tamu', 'rekening.lihat_penuh')).toBe(false)
    expect(can('tamu', 'transaksi.input')).toBe(false)
  })

  it('petugas boleh tambah, ubah, dan input transaksi, tetapi tidak hapus', () => {
    expect(can('petugas', 'nasabah.tambah')).toBe(true)
    expect(can('petugas', 'nasabah.ubah')).toBe(true)
    expect(can('petugas', 'transaksi.input')).toBe(true)
    expect(can('petugas', 'rekening.lihat_penuh')).toBe(true)
    expect(can('petugas', 'nasabah.hapus')).toBe(false)
    expect(can('petugas', 'pengguna.kelola')).toBe(false)
  })

  it('hanya admin yang boleh mengelola data demo', () => {
    expect(can('admin', 'demo.kelola')).toBe(true)
    expect(can('petugas', 'demo.kelola')).toBe(false)
    expect(can('tamu', 'demo.kelola')).toBe(false)
  })

  it('admin boleh semuanya', () => {
    const aksi = ['nasabah.hapus', 'pengguna.kelola', 'transaksi_ditolak.tinjau', 'transaksi.input'] as const
    for (const a of aksi) expect(can('admin', a)).toBe(true)
  })

  it('peran tak dikenal ditolak', () => {
    expect(can('hantu' as Peran, 'nasabah.lihat')).toBe(false)
  })
})

describe('tabel hak akses lengkap', () => {
  // Setiap kombinasi peran dan aksi ditulis tegas. Record<Aksi, ...> memaksa daftar ini diperbarui
  // (tes gagal dikompilasi) bila ada aksi baru, jadi hak akses tidak bisa berubah tanpa disadari.
  const Y = true
  const T = false
  const harapan: Record<Aksi, Record<Peran, boolean>> = {
    'nasabah.lihat': { admin: Y, petugas: Y, tamu: Y },
    'rekening.lihat_penuh': { admin: Y, petugas: Y, tamu: T },
    'nasabah.tambah': { admin: Y, petugas: Y, tamu: T },
    'nasabah.ubah': { admin: Y, petugas: Y, tamu: T },
    'nasabah.hapus': { admin: Y, petugas: T, tamu: T },
    'transaksi.lihat': { admin: Y, petugas: Y, tamu: Y },
    'transaksi.input': { admin: Y, petugas: Y, tamu: T },
    'pengguna.kelola': { admin: Y, petugas: T, tamu: T },
    'transaksi_ditolak.tinjau': { admin: Y, petugas: T, tamu: T },
    'demo.kelola': { admin: Y, petugas: T, tamu: T },
    'pengumuman.kelola': { admin: Y, petugas: T, tamu: T },
    'target.kelola': { admin: Y, petugas: T, tamu: T },
    'log.lihat': { admin: Y, petugas: T, tamu: T },
    'data.ekspor': { admin: Y, petugas: T, tamu: T },
  }

  it('cocok dengan tabel di rencana untuk semua 42 kombinasi', () => {
    for (const [aksi, perPeran] of Object.entries(harapan) as Array<[Aksi, Record<Peran, boolean>]>) {
      for (const [peran, boleh] of Object.entries(perPeran) as Array<[Peran, boolean]>) {
        expect(can(peran, aksi), `${peran} / ${aksi}`).toBe(boleh)
      }
    }
  })
})

describe('skema validasi', () => {
  const id = '3f1d6a52-7f0b-4c52-9d0e-0a1b2c3d4e5f'
  const dasar = { id_nasabah: id, jenis_transaksi: 'Setor', nominal: 1000, tanggal: '2026-12-05', petugas: 'Bu Rina' }

  it('menerima transaksi yang benar', () => {
    expect(parseOrThrow(transaksiInputSchema, dasar).nominal).toBe(1000)
  })

  it('menolak nominal nol, negatif, dan pecahan', () => {
    for (const nominal of [0, -5, 10.5]) {
      expect(() => parseOrThrow(transaksiInputSchema, { ...dasar, nominal })).toThrow(GoSaveError)
    }
  })

  it('menolak tanggal yang tidak ada di kalender', () => {
    expect(() => parseOrThrow(transaksiInputSchema, { ...dasar, tanggal: '2026-02-30' })).toThrow(GoSaveError)
  })

  it('nasabah: nama dirapikan dan no. rekening kosong menjadi tidak diisi', () => {
    const hasil = parseOrThrow(nasabahInputSchema, { nama_siswa: '  Budi ', kelas: '5A', no_rekening: '' })
    expect(hasil.nama_siswa).toBe('Budi')
    expect(hasil.no_rekening).toBeUndefined()
  })

  it('nasabah: nama dan kelas wajib diisi', () => {
    expect(() => parseOrThrow(nasabahInputSchema, { nama_siswa: ' ', kelas: '5A' })).toThrow(GoSaveError)
    expect(() => parseOrThrow(nasabahInputSchema, { nama_siswa: 'Budi', kelas: '' })).toThrow(GoSaveError)
  })
})

describe('parseCadangan', () => {
  const A = '3f1d6a52-7f0b-4c52-9d0e-0a1b2c3d4e5f'
  const B = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d'
  const T1 = 'b2c3d4e5-f6a7-4b8c-9d0e-1f2a3b4c5d6e'
  const T2 = 'c3d4e5f6-a7b8-4c9d-8e0f-2a3b4c5d6e7f'
  const waktu = '2026-12-05T10:00:00.000Z'
  const nasabah = (id: string, no: string) => ({
    id, no_rekening: no, nama_siswa: 'Ani', kelas: '5A', status: 'aktif', created_at: waktu, updated_at: waktu,
  })
  const trx = (id: string, id_nasabah: string, jenis: string, nominal: number) => ({
    id, id_nasabah, jenis_transaksi: jenis, nominal, tanggal: '2026-12-01', petugas: 'Bu Rina',
    id_petugas: null, keterangan: null, created_at: waktu,
  })
  const buat = (nas: unknown[], tr: unknown[]) =>
    JSON.stringify({ aplikasi: 'GoSave', versi: 1, diekspor: waktu, nasabah: nas, transaksi_tabungan: tr })

  it('menerima cadangan yang utuh', () => {
    const c = parseCadangan(buat([nasabah(A, 'REK-0001'), nasabah(B, 'REK-0002')], [trx(T1, A, 'Setor', 5000)]))
    expect(c.nasabah).toHaveLength(2)
    expect(c.transaksi_tabungan).toHaveLength(1)
  })

  it('menolak teks yang bukan JSON dan JSON yang bukan cadangan GoSave', () => {
    expect(() => parseCadangan('bukan json')).toThrow(GoSaveError)
    expect(() => parseCadangan('{"a":1}')).toThrow(GoSaveError)
  })

  it('menolak no. rekening ganda, transaksi yatim, dan saldo negatif', () => {
    expect(() => parseCadangan(buat([nasabah(A, 'REK-1'), nasabah(B, 'REK-1')], []))).toThrow(GoSaveError)
    expect(() => parseCadangan(buat([nasabah(A, 'REK-1')], [trx(T1, B, 'Setor', 5000)]))).toThrow(GoSaveError)
    expect(() =>
      parseCadangan(buat([nasabah(A, 'REK-1')], [trx(T1, A, 'Setor', 1000), trx(T2, A, 'Tarik', 5000)])),
    ).toThrow(GoSaveError)
  })
})

describe('theme.css sinkron dengan brand.colors', () => {
  const css = readFileSync(new URL('./theme.css', import.meta.url), 'utf8')
  const nilai = (nama: string) => new RegExp(`--color-${nama}:\\s*(#[0-9A-Fa-f]{6})`).exec(css)?.[1]?.toUpperCase()

  it('setiap warna di brand.ts ada di theme.css dengan nilai yang sama', () => {
    for (const [nama, v] of Object.entries(colors)) {
      if (typeof v === 'string') {
        expect(nilai(nama), nama).toBe(v.toUpperCase())
      } else {
        for (const [skala, hex] of Object.entries(v)) {
          expect(nilai(`${nama}-${skala}`), `${nama}-${skala}`).toBe(hex.toUpperCase())
        }
      }
    }
  })
})

describe('tema per peran', () => {
  const css = readFileSync(new URL('./theme.css', import.meta.url), 'utf8')
  const SKALA = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900']

  it('setiap peran punya blok [data-peran] yang menunjuk ke palet yang benar', () => {
    for (const [peran, { palet }] of Object.entries(temaPeran)) {
      const blok = new RegExp(`\\[data-peran='${peran}'\\]\\s*\\{([^}]*)\\}`).exec(css)?.[1]
      expect(blok, `blok ${peran}`).toBeTruthy()
      for (const s of SKALA) {
        expect(blok).toContain(`--peran-${s}: var(--color-${palet}-${s});`)
      }
    }
  })

  it('themeColor tiap peran adalah warna yang ada di paletnya', () => {
    for (const { palet, themeColor } of Object.values(temaPeran)) {
      expect(Object.values(colors[palet])).toContain(themeColor)
    }
  })

  it('kelas peran-* tersedia untuk seluruh skala', () => {
    for (const s of SKALA) {
      expect(css).toContain(`--color-peran-${s}: var(--peran-${s});`)
    }
  })

  it('merah admin tidak dipakai sebagai warna Tarik', () => {
    expect(colors.tarik[500]).not.toBe(colors.merah[500])
    expect(colors.tarik[700]).not.toBe(colors.merah[700])
  })
})

describe('logika tampilan Tamu', () => {
  const tr = (id: string, jenis: 'Setor' | 'Tarik', nominal: number, tanggal: string): Transaksi => ({
    id: id + tanggal + jenis + nominal,
    id_nasabah: id,
    jenis_transaksi: jenis,
    nominal,
    tanggal,
    petugas: 'x',
    id_petugas: null,
    keterangan: null,
    created_at: tanggal + 'T00:00:00Z',
  })
  const ns = (id: string, nama: string, kelas: string, status: 'aktif' | 'nonaktif' = 'aktif'): Nasabah => ({
    id,
    no_rekening: 'REK-' + id,
    nama_siswa: nama,
    kelas,
    status,
    created_at: '',
    updated_at: '',
  })

  const nasabah = [
    ns('1', 'Budi Santoso', '4A'),
    ns('2', 'Citra Lestari', '4A'),
    ns('3', 'Dimas Pratama', '5A'),
    ns('4', 'Eka Wulan', '5A'),
    ns('5', 'Fajar Nugroho', '6A', 'nonaktif'),
    ns('6', 'Gita M', '5A'),
  ]
  const transaksi = [
    tr('1', 'Setor', 50000, '2026-11-02'),
    tr('1', 'Setor', 10000, '2026-11-09'),
    tr('2', 'Setor', 60000, '2026-11-03'),
    tr('3', 'Setor', 20000, '2026-11-03'),
    tr('3', 'Tarik', 5000, '2026-11-04'),
    tr('5', 'Setor', 999999, '2026-11-04'), // nasabah nonaktif
  ]

  it('namaPublik: nama depan dan inisial kata terakhir', () => {
    expect(namaPublik('Budi Santoso')).toBe('Budi S.')
    expect(namaPublik('  siti   nur  aini ')).toBe('siti A.')
    expect(namaPublik('Cahya')).toBe('Cahya')
    expect(namaPublik('   ')).toBe('Siswa')
  })

  it('pekan beruntun dihitung per pekan Senin sampai Minggu', () => {
    const empat = ['2026-11-02', '2026-11-11', '2026-11-20', '2026-11-29'].map((d) => tr('a', 'Setor', 5000, d))
    expect(pekanBeruntunTerpanjang(empat)).toBe(4)
    expect(pekanBeruntunTerpanjang([...empat.slice(0, 2), tr('a', 'Setor', 5000, '2026-12-20')])).toBe(2)
    expect(pekanBeruntunTerpanjang([tr('a', 'Setor', 1, '2026-11-02'), tr('a', 'Setor', 1, '2026-11-03')])).toBe(1)
    expect(pekanBeruntunTerpanjang([tr('a', 'Setor', 1, '2026-11-08'), tr('a', 'Setor', 1, '2026-11-09')])).toBe(2)
    expect(pekanBeruntunTerpanjang([tr('a', 'Tarik', 1, '2026-11-08')])).toBe(0)
  })

  it('lencana mengikuti jumlah setoran, penarikan, dan saldo', () => {
    expect(hitungLencana([])).toEqual([])
    expect(hitungLencana([tr('a', 'Setor', 5000, '2026-11-02')])).toEqual(['langkah-pertama'])
    const rajin = Array.from({ length: 8 }, (_, i) => tr('a', 'Setor', 15000, `2026-11-${String(2 + i * 3).padStart(2, '0')}`))
    expect(hitungLencana(rajin)).toEqual(expect.arrayContaining(['rajin', 'tabungan-utuh', 'seratus-ribu']))
    const dgTarik = [...rajin, tr('a', 'Tarik', 100000, '2026-11-29')]
    expect(hitungLencana(dgTarik)).not.toContain('tabungan-utuh')
    expect(hitungLencana(dgTarik)).not.toContain('seratus-ribu')
    expect(hitungLencana([tr('a', 'Setor', 600000, '2026-11-02')])).toEqual([
      'langkah-pertama',
      'seratus-ribu',
      'setengah-juta',
    ])
  })

  it('papan: hanya nasabah aktif yang pernah bertransaksi, seri saldo dipecah oleh jumlah setoran', () => {
    const papan = susunPapan(nasabah, transaksi)
    expect(papan.map((p) => [p.nama, p.saldo])).toEqual([
      ['Budi S.', 60000],
      ['Citra L.', 60000],
      ['Dimas P.', 15000],
    ])
  })

  it('kelas diurutkan dari rata-rata saldo per anggota, anggota yang belum menabung ikut dihitung', () => {
    expect(susunKelas(nasabah, transaksi)).toEqual([
      { kelas: '4A', total: 120000, anggota: 2, rataRata: 60000 },
      { kelas: '5A', total: 15000, anggota: 3, rataRata: 5000 },
    ])
  })

  it('aktivitas terbaru hanya setoran nasabah aktif, terbaru dulu', () => {
    expect(aktivitasTerbaru(nasabah, transaksi, 2).map((a) => a.tanggal)).toEqual(['2026-11-09', '2026-11-03'])
    expect(aktivitasTerbaru(nasabah, transaksi, 10)).toHaveLength(4)
  })

  it('setoran pekan ini menghitung 7 hari terakhir', () => {
    expect(setoranPekanIni(transaksi, '2026-11-09')).toBe(4)
    expect(setoranPekanIni(transaksi, '2026-11-20')).toBe(0)
  })

  it('progres target', () => {
    expect(progresTarget(250000, 1000000, '2026-12-31', '2026-12-01')).toEqual({
      persen: 25,
      sisa: 750000,
      tercapai: false,
      hariSisa: 30,
    })
    expect(progresTarget(1200000, 1000000, null, '2026-12-01')).toEqual({
      persen: 100,
      sisa: 0,
      tercapai: true,
      hariSisa: null,
    })
    expect(progresTarget(1, 1000000, '2026-01-01', '2026-12-01').hariSisa).toBe(0)
    expect(progresTarget(999999, 1000000, null, '2026-12-01').persen).toBe(99)
    expect(progresTarget(5, 0, null, '2026-12-01').persen).toBe(0)
  })

  it('proyeksi tabungan', () => {
    expect(hitungProyeksi(5000, 'hari-sekolah', 3)).toEqual({ total: 300000, perBulan: [100000, 200000, 300000] })
    expect(hitungProyeksi(10000, 'pekan', 12).total).toBe(480000)
    expect(hitungProyeksi(5000, 'pekan', 0)).toEqual({ total: 0, perBulan: [] })
    expect(hitungProyeksi(-5, 'pekan', 2).total).toBe(0)
  })

  it('indeks harian berganti tiap hari dan aman untuk daftar kosong', () => {
    expect((indeksHarian('2026-12-08', 5) - indeksHarian('2026-12-07', 5) + 5) % 5).toBe(1)
    expect(indeksHarian('2026-12-07', 0)).toBe(0)
  })
})

describe('logika tampilan Petugas', () => {
  const t = (id: string, jenis: 'Setor' | 'Tarik', nominal: number, tanggal: string, petugas = 'Bu Rina') => ({
    id_nasabah: id,
    jenis_transaksi: jenis,
    nominal,
    tanggal,
    petugas,
  })
  const n = (id: string, nama: string, kelas: string, no: string, status: 'aktif' | 'nonaktif' = 'aktif'): Nasabah => ({
    id,
    nama_siswa: nama,
    kelas,
    no_rekening: no,
    status,
    created_at: '',
    updated_at: '',
  })

  it('ringkasan hari ini, semua petugas atau satu petugas', () => {
    const tr = [
      t('a', 'Setor', 5000, '2026-12-07'),
      t('a', 'Tarik', 2000, '2026-12-07', 'Pak Anton'),
      t('b', 'Setor', 10000, '2026-12-07'),
      t('b', 'Setor', 7000, '2026-12-06'),
    ]
    expect(ringkasanHari(tr, '2026-12-07')).toEqual({ setor: 15000, tarik: 2000, jumlah: 3, selisih: 13000 })
    expect(ringkasanHari(tr, '2026-12-07', 'Bu Rina')).toEqual({ setor: 15000, tarik: 0, jumlah: 2, selisih: 15000 })
    expect(ringkasanHari(tr, '2026-12-01')).toEqual({ setor: 0, tarik: 0, jumlah: 0, selisih: 0 })
  })

  it('nasabah yang sering dilayani: terbanyak dulu, hanya yang aktif dan dalam rentang hari', () => {
    const sr = [
      t('a', 'Setor', 1, '2026-12-07'),
      t('b', 'Setor', 1, '2026-12-06'),
      t('b', 'Setor', 1, '2026-12-05'),
      t('c', 'Setor', 1, '2026-12-07'),
      t('d', 'Setor', 1, '2026-11-01'),
      t('x', 'Setor', 1, '2026-12-07'),
    ]
    const aktif = new Set(['a', 'b', 'c', 'd'])
    expect(nasabahSering(sr, aktif, '2026-12-07')).toEqual(['b', 'a', 'c'])
    expect(nasabahSering(sr, aktif, '2026-12-07', 14, 1)).toEqual(['b'])
    expect(nasabahSering(sr, aktif, '2026-12-07', 1)).toEqual(['a', 'c'])
  })

  it('pencarian nasabah: semua kata cocok, awalan dulu, tanpa aksen, nonaktif tidak ikut', () => {
    const ns = [
      n('1', 'Budi Santoso', '4B', 'REK-0002'),
      n('2', 'Sinta Budiarti', '5A', 'REK-0003'),
      n('3', 'Citra Lestari', '5A', 'REK-0004'),
      n('4', 'Édo Putra', '6A', 'REK-0005'),
      n('5', 'Budi Lama', '4B', 'REK-0006', 'nonaktif'),
    ]
    expect(cariNasabah(ns, 'budi').map((x) => x.id)).toEqual(['1', '2'])
    expect(cariNasabah(ns, 'budi 5a').map((x) => x.id)).toEqual(['2'])
    expect(cariNasabah(ns, 'rek-0004').map((x) => x.id)).toEqual(['3'])
    expect(cariNasabah(ns, 'edo').map((x) => x.id)).toEqual(['4'])
    expect(cariNasabah(ns, '')).toHaveLength(4)
    expect(cariNasabah(ns, 'zzz')).toEqual([])
  })

  it('numpad: nol di depan dibuang, batas 9 digit, hapus, dan tombol cepat', () => {
    expect(tambahDigit('', '5')).toBe('5')
    expect(tambahDigit('', '0')).toBe('')
    expect(tambahDigit('', '000')).toBe('')
    expect(tambahDigit('5', '000')).toBe('5000')
    expect(tambahDigit('123456', '000')).toBe('123456000')
    expect(tambahDigit('1234567', '000')).toBe('1234567')
    expect(tambahDigit('123456789', '1')).toBe('123456789')
    expect(tambahDigit('5', 'x')).toBe('5')
    expect(hapusDigit('123')).toBe('12')
    expect(hapusDigit('')).toBe('')
    expect(tambahNominal('', 5000)).toBe('5000')
    expect(tambahNominal('2500', 2000)).toBe('4500')
    expect(tambahNominal('999999999', 1000)).toBe('999999999')
    expect(nominalDariDigit('')).toBe(0)
    expect(nominalDariDigit('15000')).toBe(15000)
  })
})

describe('Admin: tanggal dan arus kas', () => {
  const tx = (tanggal: string, jenis: 'Setor' | 'Tarik', nominal: number, petugas = 'Bu Rina') => ({
    jenis_transaksi: jenis,
    nominal,
    tanggal,
    petugas,
  })

  it('geserHari melewati batas bulan dan tahun', () => {
    expect(geserHari('2026-03-01', -1)).toBe('2026-02-28')
    expect(geserHari('2026-12-31', 1)).toBe('2027-01-01')
    expect(geserHari('2028-03-01', -1)).toBe('2028-02-29')
  })

  it('arusHarian mengisi hari kosong dan urut dari yang terlama', () => {
    const hasil = arusHarian([tx('2026-12-05', 'Setor', 5000), tx('2026-12-05', 'Tarik', 2000)], '2026-12-06', 3)
    expect(hasil.map((h) => h.mulai)).toEqual(['2026-12-04', '2026-12-05', '2026-12-06'])
    expect(hasil[1]).toMatchObject({ setor: 5000, tarik: 2000, bersih: 3000 })
    expect(hasil[0]).toMatchObject({ setor: 0, tarik: 0, bersih: 0 })
  })

  it('arusMingguan: blok terakhir berakhir hari ini dan tidak ada transaksi yang terhitung dua kali', () => {
    const data = [tx('2026-12-06', 'Setor', 100), tx('2026-11-30', 'Setor', 10), tx('2026-11-29', 'Setor', 1)]
    const hasil = arusMingguan(data, '2026-12-06', 2)
    expect(hasil[1]).toMatchObject({ mulai: '2026-11-30', akhir: '2026-12-06', setor: 110 })
    expect(hasil[0]).toMatchObject({ akhir: '2026-11-29', setor: 1 })
  })

  it('persenUbah: nol sebagai dasar tidak dibagi, dan arah tetap benar untuk dasar negatif', () => {
    expect(persenUbah(150, 100)).toBe(50)
    expect(persenUbah(50, 100)).toBe(-50)
    expect(persenUbah(10, 0)).toBeNull()
    expect(persenUbah(-50, -100)).toBe(50)
  })

  it('bandingkanPeriode membandingkan 7 hari terakhir dengan 7 hari sebelumnya', () => {
    const data = [tx('2026-12-06', 'Setor', 300), tx('2026-11-29', 'Setor', 100), tx('2026-11-29', 'Tarik', 50)]
    const b = bandingkanPeriode(data, '2026-12-06', 7)
    expect(b.sekarang).toMatchObject({ setor: 300, tarik: 0, bersih: 300, jumlah: 1 })
    expect(b.sebelumnya).toMatchObject({ setor: 100, tarik: 50, bersih: 50, jumlah: 2 })
    expect(b.delta.setor).toBe(200)
    expect(b.delta.tarik).toBe(-100)
    expect(b.delta.bersih).toBe(500)
    expect(bandingkanPeriode([], '2026-12-06').delta.setor).toBeNull()
  })

  it('aktivitasPetugas mengelompokkan per nama dan mengurutkan dari yang terbanyak', () => {
    const data = [
      tx('2026-12-06', 'Setor', 100, 'Pak Dedi'),
      tx('2026-12-05', 'Setor', 100, 'Bu Rina'),
      tx('2026-12-04', 'Tarik', 30, 'Bu Rina'),
      tx('2026-01-01', 'Setor', 999, 'Lama'),
    ]
    const hasil = aktivitasPetugas(data, '2026-12-06', 30)
    expect(hasil.map((h) => h.petugas)).toEqual(['Bu Rina', 'Pak Dedi'])
    expect(hasil[0]).toMatchObject({ jumlah: 2, setor: 100, tarik: 30, terakhir: '2026-12-05' })
  })
})

describe('Admin: nasabah dan target', () => {
  const nas = (id: string, nama: string, status: 'aktif' | 'nonaktif' = 'aktif') => ({ id, nama_siswa: nama, kelas: '5A', status })

  it('nasabahPasif: hanya yang aktif dan sunyi, yang belum pernah menabung di akhir', () => {
    const hasil = nasabahPasif(
      [nas('a', 'Ani'), nas('b', 'Budi'), nas('c', 'Citra'), nas('d', 'Dodi', 'nonaktif'), nas('e', 'Eka')],
      [
        { id_nasabah: 'a', tanggal: '2026-12-05' }, // baru menabung: bukan pasif
        { id_nasabah: 'b', tanggal: '2026-10-01' },
        { id_nasabah: 'c', tanggal: '2026-11-01' },
        { id_nasabah: 'd', tanggal: '2026-01-01' }, // nonaktif: diabaikan
      ],
      '2026-12-06',
      30,
    )
    expect(hasil.map((h) => h.id)).toEqual(['b', 'c', 'e'])
    expect(hasil[0]!.hariSunyi).toBe(66)
    expect(hasil[2]!.terakhir).toBeNull()
  })

  it('penabungTeratas memakai nama lengkap dan melewati saldo nol serta nasabah nonaktif', () => {
    const t = (id: string, jenis: 'Setor' | 'Tarik', nominal: number) => ({ id_nasabah: id, jenis_transaksi: jenis, nominal })
    const hasil = penabungTeratas(
      [nas('a', 'Ani Lestari'), nas('b', 'Budi'), nas('c', 'Citra', 'nonaktif')],
      [t('a', 'Setor', 500), t('b', 'Setor', 100), t('b', 'Tarik', 100), t('c', 'Setor', 9999)],
    )
    expect(hasil).toEqual([{ id: 'a', nama: 'Ani Lestari', kelas: '5A', saldo: 500 }])
  })

  it('progresTarget: dibulatkan ke bawah, dibatasi 100, dan tahu kapan terlambat', () => {
    expect(progresTargetAdmin(999, 1000, null, '2026-12-06')).toMatchObject({ persen: 99, tercapai: false, sisa: 1, hariSisa: null })
    expect(progresTargetAdmin(2000, 1000, null, '2026-12-06')).toMatchObject({ persen: 100, tercapai: true, sisa: 0 })
    expect(progresTargetAdmin(-5, 1000, '2026-12-10', '2026-12-06')).toMatchObject({ persen: 0, hariSisa: 4, terlambat: false })
    expect(progresTargetAdmin(100, 1000, '2026-12-01', '2026-12-06')).toMatchObject({ hariSisa: -5, terlambat: true })
    expect(progresTargetAdmin(1000, 1000, '2026-12-01', '2026-12-06').terlambat).toBe(false)
  })

  it('skema pengumuman dan target menolak isian yang salah', () => {
    expect(() => parseOrThrow(pengumumanInputSchema, { judul: ' ', isi: 'x' })).toThrow(GoSaveError)
    expect(() => parseOrThrow(pengumumanInputSchema, { judul: 'a', isi: 'x'.repeat(501) })).toThrow(GoSaveError)
    expect(() => parseOrThrow(targetInputSchema, { nama: 'T', nominal: 0 })).toThrow(GoSaveError)
    expect(() => parseOrThrow(targetInputSchema, { nama: 'T', nominal: 100, tenggat: '2026-02-30' })).toThrow(GoSaveError)
    expect(parseOrThrow(targetInputSchema, { nama: ' Tur ', nominal: 100 }).nama).toBe('Tur')
  })
})

describe('Admin: CSV', () => {
  it('sel yang bisa dibaca sebagai rumus diberi petik, angka tidak diubah', () => {
    expect(selCsv('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`)
    expect(selCsv('+62812')).toBe("'+62812")
    expect(selCsv('-1')).toBe("'-1")
    expect(selCsv('@a')).toBe("'@a")
    expect(selCsv(-500)).toBe('-500')
    expect(selCsv(null)).toBe('')
  })

  it('koma, kutip, dan baris baru dibungkus; baris dipisah CRLF', () => {
    const csv = keCsv([{ n: 'Budi, S.', k: 'Dia "bilang" ya\nok' }], [
      { judul: 'Nama', nilai: (b) => b.n },
      { judul: 'Catatan', nilai: (b) => b.k },
    ])
    expect(csv).toBe('Nama,Catatan\r\n"Budi, S.","Dia ""bilang"" ya\nok"\r\n')
  })
})

describe('Admin: label sumbu', () => {
  it('rupiahRingkas dan batasBulat', () => {
    expect(rupiahRingkas(0)).toBe('Rp0')
    expect(rupiahRingkas(1500)).toBe('Rp1,5 rb')
    expect(rupiahRingkas(2_000_000)).toBe('Rp2 jt')
    expect(rupiahRingkas(-25000)).toBe('-Rp25 rb')
    expect(batasBulat(0)).toBe(1000)
    expect(batasBulat(1)).toBe(1)
    expect(batasBulat(37000)).toBe(50000)
    expect(batasBulat(50000)).toBe(50000)
    expect(batasBulat(50001)).toBe(100000)
  })
})
