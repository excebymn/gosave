// Membuat semua ikon dari SATU berkas: apps/client/public/logo.svg
// Jalankan lagi (`npm run icons`) setiap kali logo diganti.
import { mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const akar = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const svg = await readFile(path.join(akar, 'apps/client/public/logo.svg'))

// Warna latar logo (biru tua). Dipakai sebagai latar di sekeliling logo yang diperkecil,
// jadi sambungannya tidak terlihat. Kalau latar logo diganti, ubah juga warna ini.
const LATAR_LOGO = '#21527A'

/** Menggambar logo pada kanvas persegi `ukuran`. */
async function gambarLogo(ukuran) {
  // density disesuaikan agar SVG digambar tajam pada ukuran akhir, bukan diperbesar dari 72 dpi
  return sharp(svg, { density: Math.max(72, Math.ceil((72 * ukuran) / 285.75) * 2) })
    .resize(ukuran, ukuran)
    .png()
    .toBuffer()
}

async function simpanBuffer(relatif, buffer) {
  const tujuan = path.join(akar, relatif)
  await mkdir(path.dirname(tujuan), { recursive: true })
  await sharp(buffer).png().toFile(tujuan)
  console.log('dibuat', relatif)
}

/** Logo penuh pada kanvas `ukuran`. */
async function simpan(relatif, ukuran) {
  await simpanBuffer(relatif, await gambarLogo(ukuran))
}

/**
 * Logo diperkecil menjadi `skala` dari kanvas dan diletakkan di tengah.
 * `latar`: warna di sekelilingnya, atau null untuk transparan.
 */
async function simpanDiperkecil(relatif, ukuran, skala, latar) {
  const isi = Math.round(ukuran * skala)
  const logo = await gambarLogo(isi)
  const kanvas = sharp({
    create: { width: ukuran, height: ukuran, channels: 4, background: latar ?? { r: 0, g: 0, b: 0, alpha: 0 } },
  })
  const buffer = await kanvas
    .composite([{ input: logo, left: Math.round((ukuran - isi) / 2), top: Math.round((ukuran - isi) / 2) }])
    .png()
    .toBuffer()
  await simpanBuffer(relatif, buffer)
}

// Web dan PWA
await simpan('apps/client/public/icons/icon-192.png', 192)
await simpan('apps/client/public/icons/icon-512.png', 512)
// Maskable: sistem boleh memotong ikon menjadi lingkaran atau kotak membulat. Zona aman sekitar 80% di tengah,
// jadi logo (yang hampir memenuhi kanvas) diperkecil dan dikelilingi warna latarnya.
await simpanDiperkecil('apps/client/public/icons/icon-maskable-512.png', 512, 0.78, LATAR_LOGO)

// Android (dibaca oleh @capacitor/assets)
// Ikon adaptif memotong sekitar sepertiga bagian tepi, jadi lapisan depan hanya memakai 62% di tengah
// di atas lapisan belakang berwarna sama dengan latar logo.
await simpan('apps/client/assets/icon-only.png', 1024)
await simpanDiperkecil('apps/client/assets/icon-foreground.png', 1024, 0.62, LATAR_LOGO)
await sharp({ create: { width: 1024, height: 1024, channels: 4, background: LATAR_LOGO } })
  .png()
  .toFile(path.join(akar, 'apps/client/assets/icon-background.png'))
console.log('dibuat apps/client/assets/icon-background.png')

// Desktop (electron-builder membuat .ico dan .icns dari PNG ini)
await simpan('apps/desktop/build/icon.png', 1024)
