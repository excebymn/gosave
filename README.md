# GoSave

Aplikasi tabungan siswa untuk unit bank mini sekolah. Satu kode untuk web, Android, dan desktop.
Tagline: *Nabung jadi gampang.*

- Rencana lengkap: [`docs/rencana-gosave.md`](docs/rencana-gosave.md)
- Identitas visual: [`BRAND.md`](BRAND.md)

## Isi repo

```
apps/client      Vue 3 + Vite + TypeScript + Tailwind v4 + Pinia (web, dan dasar untuk Android)
apps/desktop     Pembungkus Electron
packages/shared  Tipe, validasi Zod, hitung saldo, hak akses, identitas, tema
supabase/        Dikerjakan di Hari 5
.github/         CI dan rilis otomatis
scripts/         make-icons.mjs: semua ikon dibuat dari satu logo.svg
```

## Mulai

Butuh Node 24 LTS (minimal 22.22) dan Git.

```bash
npm install
npm run icons      # membuat ikon PNG dari apps/client/public/logo.svg
npm run dev        # buka alamat yang muncul, pilih peran, masuk dashboard
```

Perintah lain:

| Perintah | Fungsi |
|---|---|
| `npm test` | Tes `shared` dan `LocalRepo` |
| `npm run typecheck` | Pengecekan tipe seluruh workspace |
| `npm run build` | Build web (hasil di `apps/client/dist`) |
| `npm run desktop` | Build versi native lalu buka di Electron |

## Pertama kali ke GitHub

```bash
git init -b main
git add .
git commit -m "Hari 1: kerangka GoSave"
git remote add origin https://github.com/excebymn/gosave.git
git push -u origin main
```

Pastikan `package-lock.json` (dibuat oleh `npm install`) ikut di-commit. CI memakai `npm ci`, yang butuh berkas itu.

## Deploy web ke Vercel

1. Import repo `excebymn/gosave` di Vercel.
2. **Root Directory**: `apps/client`. Biarkan opsi "Include source files outside of the Root Directory" aktif, karena `packages/shared` ada di luar folder itu.
3. Deploy. `vercel.json` sudah berisi rewrite untuk SPA.

## Uji build APK dan desktop (Hari 1)

Buat tag untuk menjalankan `release.yml`:

```bash
git tag v0.0.1 && git push origin v0.0.1
```

Hasilnya muncul di halaman Releases: `gosave-android.apk`, `gosave-windows.exe`, `gosave-mac.dmg`, `gosave-linux.AppImage`.

Hal yang perlu diketahui:

- **APK yang dihasilkan adalah APK debug.** APK release tanpa tanda tangan tidak bisa dipasang di HP sama sekali, sedangkan APK debug otomatis bertanda tangan debug dan bisa dipasang setelah mengizinkan instal dari sumber tidak dikenal. Untuk rilis yang lebih rapi nanti, tandatangani dengan keystore sendiri.
- **Build mac boleh gagal** tanpa menghentikan rilis (`continue-on-error`). Bila gagal, build di Mac lalu unggah manual: `gh release upload v0.0.1 gosave-mac.dmg`. macOS akan memperingatkan aplikasi dari pengembang tak dikenal: klik kanan, Buka.
- **Windows** menampilkan SmartScreen untuk aplikasi tanpa tanda tangan: "More info", lalu "Run anyway".
- Proyek `apps/client/android` dibuat otomatis oleh CI bila belum ada. Untuk membukanya di Android Studio: `cd apps/client && npx cap add android`, lalu commit foldernya.

## Bila npm 12 memblokir skrip instalasi

npm 12 tidak lagi menjalankan skrip instalasi dependensi secara otomatis. Paket yang butuh itu di sini: `electron`, `sharp`, `esbuild`. Tandanya `npm run dev`, `npm run icons`, atau `npm run desktop` gagal. Jalankan `npx cap doctor` di `apps/client` untuk melihat daftarnya, setujui tiap paket dengan `npm install-scripts approve <paket>`, lalu `npm rebuild`.

## Mode Online (Supabase)

Opsional. Tanpa konfigurasi, aplikasi berjalan dalam Mode Demo (data di perangkat). Dengan konfigurasi, aplikasi
menawarkan Mode Online: database bersama, login admin dan petugas, dan tampilan baca-saja untuk tamu.
Langkah lengkapnya ada di [`supabase/README.md`](supabase/README.md). Ringkasnya:

1. Buat proyek Supabase (region Singapore), jalankan `supabase/0001_skema.sql` lalu `0002_keamanan.sql`, buat admin lewat `pengguna.sql`.
2. Jalankan `supabase/uji-keamanan.sql` dan pastikan hasilnya `UJI SELESAI`.
3. Isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` (kunci publik) di `apps/client/.env.local`, Vercel, dan GitHub Variables.

Hak akses dijaga oleh database (RLS dan trigger), bukan hanya oleh tampilan. **Jangan pernah memakai kunci `service_role` atau secret di aplikasi.**

## PWA (web)

Versi web bisa dipasang dari browser dan dipakai offline. Service worker dan manifest dibuat oleh `vite-plugin-pwa`
hanya pada build web. Build Android dan desktop (`--mode native`) tidak memakainya.

- **Pembaruan** tidak memuat ulang sendiri. Saat ada versi baru, muncul pemberitahuan di bawah layar dan pengguna yang
  memilih kapan memuat ulang, supaya isian yang belum disimpan tidak hilang.
- **Mencoba secara lokal**: `npm run build && npm run preview -w @gosave/client`, buka alamatnya, lalu di DevTools
  tab Application cek Manifest dan Service Workers. Mode dev (`npm run dev`) sengaja tidak mendaftarkan service worker.
- **Mengganti logo** otomatis ikut mengganti ikon PWA lewat `npm run icons`.

## Catatan

- Mode Demo menyimpan data di IndexedDB perangkat (`gosave_demo`). Mode Online (Supabase) dikerjakan di Hari 5.
- `packages/shared/src/theme.css` dan `colors` di `brand.ts` harus sama. Tes di `shared.test.ts` menjaganya.
- Logo: timpa `apps/client/public/logo.svg` (kanvas 512 x 512), jalankan `npm run icons`, selesai.
