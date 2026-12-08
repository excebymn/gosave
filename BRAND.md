# GoSave: panduan identitas

**Nama:** GoSave
**Tagline:** Nabung jadi gampang
**Karakter:** ramah dan ceria untuk siswa, tetap rapi karena mengurus uang.

## Logo

Logo: kantong uang berwarna hijau dengan tanda dolar kuning, bergaya halftone, di atas latar biru tua `#21527A`.

- Satu berkas untuk semua: `apps/client/public/logo.svg` (kanvas persegi penuh tanpa sudut membulat; pembulatan dilakukan aplikasi lewat CSS).
- Berkasnya sudah dioptimalkan (sekitar 330 KB, dari 740 KB) supaya ringan dipakai sebagai favicon dan di header. Bila logo diganti lagi dari Inkscape, rapikan dulu: `npx svgo --precision=2 -i logo-baru.svg -o apps/client/public/logo.svg`.
- Di header, logo dipasang berdampingan dengan teks "GoSave" (font Hanken Grotesk, tebal) lewat `LogoGoSave.vue`, jadi logo tidak perlu memuat tulisan. Komponen ini dipakai di semua layar, termasuk splashscreen.
- Android, PWA, dan Electron butuh PNG. Semuanya dibuat otomatis dari `logo.svg` oleh `npm run icons` (dan oleh CI saat rilis), jadi tidak ada berkas logo kedua yang dirawat manual.
  - `icon-192.png` dan `icon-512.png`: logo penuh (ikon biasa dan apple-touch-icon).
  - `icon-maskable-512.png`: logo diperkecil ke zona aman 78% dan dikelilingi warna latar, supaya tidak terpotong saat sistem membulatkan ikon.
  - Android adaptif: lapisan depan memakai 62% di tengah di atas lapisan belakang `#21527A`. Kalau warna latar logo diganti, ubah `LATAR_LOGO` di `scripts/make-icons.mjs`.

## Warna

Aplikasi punya **tiga tema**, satu per peran. Latar dan teksnya sama; yang berganti hanya palet utama.

| Peran | Palet | Kesan | Warna utama (500) | Tombol (600) |
|---|---|---|---|---|
| Tamu | `langit` | biru muda, pastel, ceria | `#3A9BE0` | `#1D75B5` |
| Petugas | `biru` | biru tua, fokus, bekerja | `#2F6BFF` | `#1F52E0` |
| Admin | `merah` | tegas, ruang kerja penuh | `#E0444D` | `#C22A35` |

Komponen **tidak menulis nama palet**. Mereka memakai kelas `peran-*` (`bg-peran-600`, `text-peran-700`, `bg-peran-100`),
dan warnanya mengikuti atribut `data-peran` di `<html>`, yang dipasang `App.vue` dari peran yang sedang aktif.
Tanpa peran (halaman pilih mode dan login), yang dipakai palet Petugas.

Warna lain berlaku untuk semua peran:

| Peran warna | Nama | Hex | Pakai untuk |
|---|---|---|---|
| Aksen | `koin-400` | `#FFC83D` | Sorotan kecil, lencana, tombol Catat transaksi |
| Setor | `setor-700` / `setor-50` | `#0E7C3F` / `#E7F7EE` | Teks dan latar untuk setoran |
| Tarik | `tarik-700` / `tarik-50` | `#A84300` / `#FFF0E0` | Teks dan latar untuk penarikan (oranye) |
| Galat | `galat-700` / `galat-50` | `#B3202F` / `#FDECEE` | Pesan kesalahan |
| Teks | `tinta` | `#14213D` | Teks utama |
| Teks sekunder | `redup` | `#5B6B8C` | Keterangan |
| Garis | `garis` | `#E8E0D3` | Pemisah dan border |
| Latar / kartu | `latar` / `permukaan` | `#FBF7F1` / `#FFFFFF` | Halaman (krem hangat) / kartu |

Token ada di `packages/shared/src/theme.css`. Nilainya harus sama dengan `colors` di `brand.ts`, dan pemetaan peran ke palet
sama dengan `temaPeran`; tes di `shared.test.ts` menjaga keduanya.

Aturan:
- Hijau selalu berarti Setor dan **oranye selalu berarti Tarik**. Jangan dipakai untuk makna lain.
- **Merah adalah identitas admin**, bukan makna transaksi. Pesan kesalahan memakai `galat` (merah pekat dengan latar muda), dan konfirmasi hapus memakai tombol gelap.
- Makna transaksi tidak boleh hanya mengandalkan warna (selalu sertakan tulisan atau tanda + dan -).
- Teks putih hanya di atas palet 600 atau lebih gelap (kontras minimal 4,9:1).

## Huruf

Gaya **Swiss editorial**: grotesk bersih, judul besar dan rapat, label kecil monospasi. Font dipasang lewat paket npm (bukan Google Fonts) supaya Mode Demo tetap jalan offline.

- **Hanken Grotesk** (`@fontsource-variable/hanken-grotesk`): teks dan judul. Judul bobot 800 dengan `tracking` rapat (`.judul-besar`, `-0.045em`, tinggi baris 0,92).
- **JetBrains Mono** (`@fontsource-variable/jetbrains-mono`): label kecil `.label` (huruf kapital, 11 px, renggang), indeks bernomor (01, 02, 03), tanggal, dan `.angka`.
- Kalimat di antarmuka tetap sentence case. Huruf kapital hanya muncul lewat gaya `.label` dan `.lencana`, bukan di teks sumber.

## Bentuk

- Sudut **tajam** (radius 0) dan **tanpa bayangan lembut**. Kedalaman datang dari garis dan blok warna solid.
- Kartu: `.kartu` (garis 1 px warna `tinta`). Kepala bagian: garis tebal 3 px di atas (`.bagian`). Kelompok utama (hero, struk): garis 3 px.
- Tombol: blok warna solid, bingkai 2 px. Hover membalik ke `tinta`. Tekan menggeser 1 px.
- Bayangan hanya satu: bayangan keras `shadow-angkat` (6 px, warna `tinta`) untuk benda yang melayang (panel notifikasi, struk, tombol Catat transaksi).
- Tata letak berbasis grid: poster dua kolom (blok biru + panel krem berisi foto halftone) di halaman awal, login, dan splash.
- Ikon memakai koleksi Hugeicons animasi dari Animate UI (garis, ujung membulat). Pemakaian lewat `<Ikon nama="..." />`; daftar nama ada di `config/ikon.ts`, berkas ikonnya di `components/animate-ui/icons/hugeicons/`.

## Splashscreen

Tampil setiap aplikasi atau situs dibuka (`SplashScreen.vue`, dipasang di `App.vue`): "GoSave, let's save!" bertingkat tiga baris, foto halftone di panel krem, garis kemajuan kuning. Ketuk, Enter, Spasi, atau Esc untuk melewati; otomatis selesai sekitar 2,7 detik (1,2 detik bila `prefers-reduced-motion`).

## Pusat notifikasi

Semua pemberitahuan berkumpul di satu kotak masuk yang dibuka dari ikon lonceng di header tiap peran, bukan lagi banner di atas halaman.

- Store: `stores/notifikasi.ts`. Panel: `components/notifikasi/PusatNotifikasi.vue` (lembar dari bawah di HP, kotak di bawah lonceng pada layar lebar). Toast sesaat: `TumpukanToast.vue`.
- Jenis: **pengumuman** (dari Admin), **transaksi** (dicatat petugas atau perangkat lain; tidak untuk Tamu), **target** (50, 75, 100 persen), **sistem** (versi baru, siap offline, Mode Demo).
- Disimpan di perangkat per mode dan peran, disegarkan tiap menit dan saat aplikasi dibuka lagi. Id yang tetap mencegah duplikat.
- Banner pengumuman di dashboard dan bilah kuning Mode Demo dihapus. Mode Demo kini ditandai tag "Demo" di header.
- Kejadian dari dalam aplikasi: `notif.catat({...})`.

## Gaya bahasa

- Sapaan santai, kalimat biasa (huruf besar hanya di awal kalimat), tanpa label KAPITAL.
- Tombol memakai kata kerja yang jelas: "Setor", "Tarik", "Simpan". Nama aksi sama di seluruh alur.
- Pesan gagal menjelaskan apa yang terjadi dan apa yang bisa dilakukan, tanpa kode teknis dan tanpa minta maaf berlebihan.
- Kosong adalah ajakan: "Belum ada nasabah. Yuk, tambah yang pertama."
- Daftar teks lengkap ada di `packages/shared/src/brand.ts` (`copy`).

## Halftone

Foto di aplikasi memakai efek halftone (titik-titik), bukan ilustrasi. Satu foto menghasilkan tiga gambar, satu per warna peran.

- Taruh foto asli di `fotos/` (jpg, png, atau webp), lebar minimal 1200 px, subjek jelas, latar polos terang (atau PNG dengan latar dihapus).
- Jalankan `npm run halftone -- --warna=peran` (tanpa `--warna=peran` hasilnya satu berkas hitam). Hasilnya `apps/client/public/halftone/<nama>-tamu.webp`, `-petugas.webp`, dan `-admin.webp` (latar transparan, titik berwarna peran).
- Pengaturan titik (`--sel`, `--kontras`) dan pengaturan per foto (`fotos/halftone.json`) dijelaskan di kepala `scripts/make-halftone.mjs`.
- Dipakai lewat komponen `<HalftoneImg nama="hero-tamu" alt="..." />`. Peran diambil dari sesi. Selama berkasnya belum ada, yang tampil pola titik CSS sebagai pengganti.
- Foto orang: pastikan ada izin pemakaian, terutama untuk siswa.

Nama foto yang dipakai aplikasi:

| Nama | Dipakai di |
|---|---|
| `pilih-mode` | Halaman awal |
| `hero-tamu` | Bagian atas tampilan Tamu |
| `sukses` | Layar struk setelah transaksi tersimpan |
| `kosong` | Keadaan kosong (belum ada nasabah atau transaksi) |
| `admin-dashboard` | Sambutan di dashboard admin |
| `unduh` | Halaman unduh |

## Gerak

Gerak harus ringan dan punya fungsi: menunjukkan sesuatu muncul, berubah, atau berhasil. Semuanya mati otomatis untuk
pengguna yang memilih `prefers-reduced-motion`.

- Pindah halaman: halaman lama memudar cepat (120 ms), halaman baru naik pelan (280 ms). Komponen `HalamanView`.
- Isi masuk saat di-scroll: `<Muncul :tunda="80">`. Beri `tunda` bertambah per item supaya daftar muncul bergiliran.
- Angka uang naik dari nol: `<AngkaNaik :nilai="saldo" />`.
- Momen berhasil (transaksi tersimpan, lencana baru): `<Konfeti ref="konfeti" />` lalu `konfeti.tembak()`.
- Ikon bergerak saat tombol atau tautan yang memuatnya disorot (hover atau fokus keyboard). Ikon judul kartu bergerak sekali saat pertama terlihat (`saat-terlihat`). Pilihan (dropdown) memakai Select dari Animate UI lewat `<Pilihan>`.
- Tombol menekan sedikit saat diklik (`active:scale-[0.97]`), kartu terangkat saat disentuh (`.kartu-angkat`).
- Gerak hias yang berulang (`animate-melayang`, `animate-denyut`) hanya untuk satu atau dua elemen per layar.
