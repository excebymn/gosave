// Isi tetap untuk tampilan Tamu. Mengubah target, tips, atau soal cukup di sini.
import type { IdLencana } from '@gosave/shared'
import type { NamaIkon } from './ikon'

/**
 * Target tabungan bersama seluruh sekolah. Nilainya contoh; ganti sesuai target sekolah.
 * (Rencana Tahap 4: admin bisa mengubahnya dari dalam aplikasi.)
 */
export const TARGET_SEKOLAH = {
  nama: 'Target tabungan semester ini',
  nominal: 1_000_000,
  tenggat: '2027-06-30' as string | null,
}

/** Pembanding di simulasi. Harga hanya perkiraan kasar untuk memberi gambaran. */
export const PEMBANDING = [
  { label: 'Satu lusin buku tulis', harga: 36_000 },
  { label: 'Tas sekolah baru', harga: 200_000 },
  { label: 'Sepatu sekolah', harga: 300_000 },
  { label: 'Sepeda', harga: 1_500_000 },
] as const

export const TIPS = [
  { judul: 'Sisihkan dulu, jajan belakangan', isi: 'Begitu dapat uang saku, pisahkan bagian untuk menabung sebelum dibelanjakan.' },
  { judul: 'Kecil tapi rutin', isi: 'Rp2.000 tiap hari sekolah jadi Rp40.000 sebulan. Yang penting tidak bolong.' },
  { judul: 'Punya tujuan, makin semangat', isi: 'Tulis barang yang ingin dibeli. Menabung terasa lebih seru kalau tahu untuk apa.' },
  { judul: 'Bedakan butuh dan ingin', isi: 'Tanya dulu: ini perlu sekarang, atau cuma lagi pengen? Selisihnya bisa masuk tabungan.' },
  { judul: 'Ajak teman', isi: 'Menabung bareng teman sekelas bikin saling mengingatkan, dan kelasmu bisa naik di papan.' },
] as const

/** Tampilan tiap lencana: ikon dan warna lingkarannya. Teksnya ada di LENCANA (packages/shared). */
export const TAMPIL_LENCANA: Record<IdLencana, { ikon: NamaIkon; latar: string }> = {
  'langkah-pertama': { ikon: 'centang', latar: 'bg-peran-600 text-white' },
  rajin: { ikon: 'bintang', latar: 'bg-koin-400 text-tinta' },
  beruntun: { ikon: 'bendera', latar: 'bg-peran-800 text-white' },
  'tabungan-utuh': { ikon: 'koin', latar: 'bg-setor-700 text-white' },
  'seratus-ribu': { ikon: 'koin', latar: 'bg-koin-400 text-tinta' },
  'setengah-juta': { ikon: 'bintang', latar: 'bg-peran-600 text-white' },
}

export interface SoalKuis {
  tanya: string
  pilihan: [string, string, string]
  benar: 0 | 1 | 2
  penjelasan: string
}

export const KUIS: SoalKuis[] = [
  {
    tanya: 'Kamu dapat uang saku Rp10.000. Mana yang paling bijak?',
    pilihan: ['Habiskan semuanya hari ini', 'Sisihkan sebagian dulu, sisanya dipakai', 'Pinjamkan ke teman semua'],
    benar: 1,
    penjelasan: 'Menyisihkan di awal membuat menabung jadi kebiasaan, bukan sisa-sisa.',
  },
  {
    tanya: 'Apa bedanya kebutuhan dan keinginan?',
    pilihan: ['Kebutuhan harus ada, keinginan boleh ditunda', 'Sama saja', 'Keinginan selalu lebih penting'],
    benar: 0,
    penjelasan: 'Buku pelajaran itu kebutuhan. Mainan baru itu keinginan, dan bisa menunggu sampai tabunganmu cukup.',
  },
  {
    tanya: 'Menabung Rp5.000 tiap pekan selama 4 pekan, jadi berapa?',
    pilihan: ['Rp10.000', 'Rp20.000', 'Rp25.000'],
    benar: 1,
    penjelasan: '5.000 dikali 4 pekan sama dengan 20.000. Kecil tapi pasti bertambah.',
  },
  {
    tanya: 'Kapan waktu terbaik mulai menabung?',
    pilihan: ['Nanti kalau sudah besar', 'Sekarang, berapa pun jumlahnya', 'Kalau sudah punya banyak uang'],
    benar: 1,
    penjelasan: 'Yang membuat tabungan tumbuh adalah kebiasaannya, bukan besar jumlah di awal.',
  },
  {
    tanya: 'Tabunganmu Rp50.000 dan kamu ingin menarik Rp70.000. Apa yang terjadi?',
    pilihan: ['Bisa, kurangnya dihutang', 'Tidak bisa, saldo belum cukup', 'Bisa, saldo jadi minus'],
    benar: 1,
    penjelasan: 'Di bank mini, saldo tidak boleh negatif. Penarikan hanya bisa sebesar saldo yang ada.',
  },
  {
    tanya: 'Apa gunanya dana darurat?',
    pilihan: ['Untuk jajan akhir pekan', 'Untuk keperluan mendadak yang tidak terduga', 'Untuk dipamerkan'],
    benar: 1,
    penjelasan: 'Sebagian tabungan sebaiknya tidak disentuh, supaya ada pegangan saat butuh mendadak.',
  },
  {
    tanya: 'Mana yang membantu mencapai target menabung?',
    pilihan: ['Menulis tujuan dan jumlahnya', 'Menunggu uang jatuh dari langit', 'Membeli dulu, menabung belakangan'],
    benar: 0,
    penjelasan: 'Tujuan yang jelas membuatmu tahu berapa yang perlu disisihkan tiap pekan.',
  },
  {
    tanya: 'Teman mengajak membeli barang yang sedang tren, tapi kamu belum butuh. Sebaiknya?',
    pilihan: ['Ikut membeli supaya tidak ketinggalan', 'Pikirkan dulu, tanya diri sendiri apakah perlu', 'Pinjam uang teman'],
    benar: 1,
    penjelasan: 'Memberi jeda sebelum membeli mencegah belanja yang disesali kemudian.',
  },
  {
    tanya: 'Rp2.000 tiap hari sekolah (20 hari), sebulan jadi berapa?',
    pilihan: ['Rp20.000', 'Rp40.000', 'Rp60.000'],
    benar: 1,
    penjelasan: '2.000 dikali 20 hari sama dengan 40.000. Setahun bisa lebih dari Rp400.000.',
  },
  {
    tanya: 'Kenapa penarikan tabungan sebaiknya untuk hal yang benar-benar perlu?',
    pilihan: ['Supaya saldo tetap tumbuh menuju tujuanmu', 'Supaya petugas tidak repot', 'Tidak ada alasannya'],
    benar: 0,
    penjelasan: 'Setiap penarikan memperlambat langkahmu menuju tujuan. Tarik saat memang perlu.',
  },
]
