// Membuat semua ikon dari SATU berkas: apps/client/public/logo.svg
// Jalankan lagi (`npm run icons`) setiap kali logo diganti.
import { mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const akar = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const svg = await readFile(path.join(akar, 'apps/client/public/logo.svg'))
const BIRU = '#2F6BFF' // sama dengan colors.biru[500] di packages/shared/src/brand.ts

async function simpan(relatif, ukuran) {
  const tujuan = path.join(akar, relatif)
  await mkdir(path.dirname(tujuan), { recursive: true })
  // density disesuaikan agar SVG digambar tajam pada ukuran akhir, bukan diperbesar dari 72 dpi
  await sharp(svg, { density: Math.ceil((72 * ukuran) / 512) })
    .resize(ukuran, ukuran)
    .png()
    .toFile(tujuan)
  console.log('dibuat', relatif)
}

// Web dan PWA
await simpan('apps/client/public/icons/icon-192.png', 192)
await simpan('apps/client/public/icons/icon-512.png', 512)

// Android (dibaca oleh @capacitor/assets)
await simpan('apps/client/assets/icon-only.png', 1024)
await simpan('apps/client/assets/icon-foreground.png', 1024)
const latar = path.join(akar, 'apps/client/assets/icon-background.png')
await sharp({ create: { width: 1024, height: 1024, channels: 4, background: BIRU } }).png().toFile(latar)
console.log('dibuat apps/client/assets/icon-background.png')

// Desktop (electron-builder membuat .ico dan .icns dari PNG ini)
await simpan('apps/desktop/build/icon.png', 1024)
