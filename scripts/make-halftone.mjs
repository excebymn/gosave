// Mengubah foto biasa menjadi gambar halftone (titik-titik) dalam tiga warna peran.
//
//   npm run halftone                      semua foto di fotos/
//   npm run halftone -- hero-tamu         satu foto saja (nama tanpa ekstensi)
//   npm run halftone -- --sel=8           titik lebih rapat (bawaan 10)
//   npm run halftone -- --kontras=1.4     lebih tegas (bawaan 1.2)
//
// Masukan : fotos/<nama>.jpg|jpeg|png|webp
// Keluaran: apps/client/public/halftone/<nama>-tamu.webp, -petugas.webp, -admin.webp
//
// Latar foto yang terang (putih) otomatis kosong tanpa titik, dan latar webp-nya transparan,
// jadi hasilnya menyatu dengan latar krem aplikasi. Foto dengan latar polos terang paling bagus.
// Untuk hasil terbaik, hapus latar foto dulu dan simpan sebagai PNG transparan.
//
// Pengaturan per foto (opsional): fotos/halftone.json, misalnya
//   { "hero-tamu": { "sel": 8, "kontras": 1.4, "lebar": 1400 } }
import { mkdir, readdir, readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const akar = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

// ---- Argumen
const argumen = process.argv.slice(2)
const bendera = Object.fromEntries(
  argumen.filter((a) => a.startsWith('--')).map((a) => {
    const [k, v] = a.slice(2).split('=')
    return [k, v ?? 'true']
  }),
)
const hanya = argumen.filter((a) => !a.startsWith('--'))
const folderMasuk = path.resolve(bendera.masuk ?? path.join(akar, 'fotos'))
const folderKeluar = path.resolve(bendera.keluar ?? path.join(akar, 'apps/client/public/halftone'))

const BAWAAN = {
  lebar: Number(bendera.lebar ?? 1200), // lebar keluaran (px)
  sel: Number(bendera.sel ?? 10), // jarak antar titik (px)
  kontras: Number(bendera.kontras ?? 1.2),
  sudut: Number(bendera.sudut ?? 45), // kemiringan kisi, 45 derajat seperti cetakan klasik
}

// ---- Warna peran, dibaca dari theme.css supaya tidak ada salinan yang bisa tidak sinkron
const css = await readFile(path.join(akar, 'packages/shared/src/theme.css'), 'utf8')
const hex = (nama) => {
  const m = new RegExp(`--color-${nama}:\\s*(#[0-9A-Fa-f]{6})`).exec(css)
  if (!m) throw new Error(`Warna ${nama} tidak ditemukan di theme.css`)
  return m[1]
}
const WARNA_PERAN = {
  tamu: hex('langit-500'),
  petugas: hex('biru-700'),
  admin: hex('merah-600'),
}

// ---- Pengaturan per foto
let perFoto = {}
try {
  perFoto = JSON.parse(await readFile(path.join(folderMasuk, 'halftone.json'), 'utf8'))
} catch {
  // tidak ada berkas pengaturan: pakai bawaan
}

/** Mengembalikan elemen <circle> untuk satu gambar keabuan (0 = hitam, 255 = putih). */
function titikHalftone(abu, lebar, tinggi, { sel, kontras, sudut }, warna) {
  const rad = (sudut * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  // Kisi diputar mengelilingi pusat gambar; jelajahi cukup luas agar sudut-sudutnya tertutup
  const cx = lebar / 2
  const cy = tinggi / 2
  const jari = Math.ceil(Math.hypot(lebar, tinggi) / 2 / sel) + 1
  const lingkaran = []
  let jumlah = 0

  for (let i = -jari; i <= jari; i++) {
    for (let j = -jari; j <= jari; j++) {
      const x = cx + (i * cos - j * sin) * sel
      const y = cy + (i * sin + j * cos) * sel
      if (x < 0 || y < 0 || x >= lebar || y >= tinggi) continue

      const terang = abu[Math.floor(y) * lebar + Math.floor(x)] / 255
      // Kontras di sekitar abu-abu tengah, lalu diubah menjadi "kegelapan"
      const diatur = Math.min(1, Math.max(0, (terang - 0.5) * kontras + 0.5))
      const gelap = 1 - diatur
      const r = sel * 0.68 * Math.sqrt(gelap) // luas titik sebanding dengan kegelapan
      if (r < 0.45) continue // titik terlalu kecil: biarkan kosong

      lingkaran.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}"/>`)
      jumlah++
    }
  }
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${lebar}" height="${tinggi}" viewBox="0 0 ${lebar} ${tinggi}">` +
    `<g fill="${warna}">${lingkaran.join('')}</g></svg>`
  return { svg, jumlah }
}

async function proses(berkas) {
  const nama = path.parse(berkas).name
  const opsi = { ...BAWAAN, ...(perFoto[nama] ?? {}) }

  // Latar transparan jadi putih (tanpa titik), keabuan, lalu sedikit diburamkan
  // supaya satu titik mewakili rata-rata sekelilingnya, bukan satu piksel yang berisik.
  const dasar = sharp(path.join(folderMasuk, berkas))
    .rotate() // hormati orientasi EXIF dari kamera HP
    .resize({ width: opsi.lebar, withoutEnlargement: false })
    .flatten({ background: '#ffffff' })
    .greyscale()
    .normalise()
    .blur(Math.max(0.5, opsi.sel / 3))
  const { data, info } = await dasar.raw().toBuffer({ resolveWithObject: true })

  await mkdir(folderKeluar, { recursive: true })
  for (const [peran, warna] of Object.entries(WARNA_PERAN)) {
    const { svg, jumlah } = titikHalftone(data, info.width, info.height, opsi, warna)
    const tujuan = path.join(folderKeluar, `${nama}-${peran}.webp`)
    await sharp(Buffer.from(svg)).webp({ quality: 88, alphaQuality: 100, effort: 5 }).toFile(tujuan)
    const { size } = await stat(tujuan)
    console.log(`dibuat ${path.relative(akar, tujuan)}  (${jumlah} titik, ${(size / 1024).toFixed(0)} KB)`)
  }
}

let daftar
try {
  daftar = (await readdir(folderMasuk)).filter((f) => /\.(jpe?g|png|webp)$/i.test(f))
} catch {
  console.error(`Folder foto tidak ada: ${folderMasuk}\nBuat folder fotos/ di akar proyek dan taruh foto di dalamnya.`)
  process.exit(1)
}
if (hanya.length) daftar = daftar.filter((f) => hanya.includes(path.parse(f).name))
if (!daftar.length) {
  console.error('Tidak ada foto yang cocok. Taruh berkas .jpg, .png, atau .webp di folder fotos/.')
  process.exit(1)
}
for (const f of daftar) await proses(f)
