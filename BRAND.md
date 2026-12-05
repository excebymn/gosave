# GoSave: panduan identitas

**Nama:** GoSave
**Tagline:** Nabung jadi gampang
**Karakter:** ramah dan ceria untuk siswa, tetap rapi karena mengurus uang.

## Logo

- Satu berkas untuk semua: `apps/client/public/logo.svg` (saat ini **placeholder**).
- Saat logo asli siap, cukup timpa berkas itu dengan nama dan ukuran kanvas yang sama (512 x 512).
- Buat kanvas penuh tanpa sudut membulat. Pembulatan dilakukan aplikasi lewat CSS, dan Android atau PWA memotongnya sendiri.
- Taruh isi logo di area tengah (sekitar 60%) supaya tidak terpotong pada ikon adaptif Android.
- Di header, logo dipasang berdampingan dengan teks "GoSave" (font Nunito, tebal), jadi logo tidak perlu memuat tulisan.
- Android, PWA, dan Electron butuh PNG. Semuanya dibuat otomatis dari `logo.svg` oleh `npm run icons` (dan oleh CI saat rilis), jadi tidak ada berkas logo kedua yang dirawat manual.

## Warna

| Peran | Nama | Hex | Pakai untuk |
|---|---|---|---|
| Utama | `biru-500` | `#2F6BFF` | Logo, sorotan, tautan |
| Utama (tombol) | `biru-600` | `#1F52E0` | Tombol dengan teks putih |
| Aksen | `koin-400` | `#FFC83D` | Sorotan kecil, lencana |
| Setor | `setor-700` / `setor-50` | `#0E7C3F` / `#E7F7EE` | Teks dan latar untuk setoran |
| Tarik | `tarik-700` / `tarik-50` | `#C93A3F` / `#FDECEC` | Teks dan latar untuk penarikan |
| Teks | `tinta` | `#14213D` | Teks utama |
| Teks sekunder | `redup` | `#5B6B8C` | Keterangan |
| Latar | `latar` / `permukaan` | `#F5F8FF` / `#FFFFFF` | Halaman / kartu |

Token Tailwind ada di `packages/shared/src/theme.css` (kelas seperti `bg-biru-600`, `text-setor-700`, `rounded-kartu`). Nilainya harus sama dengan `colors` di `brand.ts`; sebuah tes menjaganya.

Aturan: hijau selalu berarti Setor dan koral selalu berarti Tarik. Jangan dipakai untuk makna lain, dan makna transaksi tidak boleh hanya mengandalkan warna (selalu sertakan tulisan atau tanda + dan -).

## Huruf

**Nunito**, satu keluarga saja. Judul memakai bobot 700 sampai 800, isi 400 sampai 500. Karena Mode Demo harus jalan tanpa internet, font dipasang lewat paket `@fontsource-variable/nunito`, bukan Google Fonts.

## Bentuk

- Kartu: `rounded-kartu` (20px), bayangan `shadow-kartu`.
- Tombol dan input: `rounded-kontrol` (12px).
- Ikon sederhana dengan garis tebal dan ujung membulat, senada dengan panah di logo.

## Gaya bahasa

- Sapaan santai, kalimat biasa (huruf besar hanya di awal kalimat), tanpa label KAPITAL.
- Tombol memakai kata kerja yang jelas: "Setor", "Tarik", "Simpan". Nama aksi sama di seluruh alur.
- Pesan gagal menjelaskan apa yang terjadi dan apa yang bisa dilakukan, tanpa kode teknis dan tanpa minta maaf berlebihan.
- Kosong adalah ajakan: "Belum ada nasabah. Yuk, tambah yang pertama."
- Daftar teks lengkap ada di `packages/shared/src/brand.ts` (`copy`).
