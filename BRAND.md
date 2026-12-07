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

## Halftone

Foto di aplikasi memakai efek halftone (titik-titik), bukan ilustrasi. Satu foto menghasilkan tiga gambar, satu per warna peran.

- Taruh foto asli di `fotos/` (jpg, png, atau webp), lebar minimal 1200 px, subjek jelas, latar polos terang (atau PNG dengan latar dihapus).
- Jalankan `npm run halftone`. Hasilnya `apps/client/public/halftone/<nama>-tamu.webp`, `-petugas.webp`, dan `-admin.webp` (latar transparan, titik berwarna peran).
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
- Tombol menekan sedikit saat diklik (`active:scale-[0.97]`), kartu terangkat saat disentuh (`.kartu-angkat`).
- Gerak hias yang berulang (`animate-melayang`, `animate-denyut`) hanya untuk satu atau dua elemen per layar.
