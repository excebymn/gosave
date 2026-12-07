# Daftar centang uji manual

Tes otomatis (`npm test`) menguji logika. Daftar ini menguji yang tidak bisa diuji otomatis: tampilan, perangkat nyata,
dan alur dari sudut pandang pengguna. Kerjakan berurutan, centang yang lolos, dan catat yang gagal di bagian akhir.

Angka di bawah berasal dari tombol **Isi data contoh**, yang selalu menghasilkan data yang sama: **8 nasabah, 77 transaksi,
total setoran Rp724.000, total penarikan Rp237.000, saldo mengendap Rp487.000**.

## A. Persiapan

- [ ] `npm test` dan `npm run typecheck` hijau
- [ ] Workflow **CI** dan **Release** terakhir hijau di tab Actions
- [ ] Halaman Releases memuat empat berkas: `gosave-android.apk`, `gosave-windows.exe`, `gosave-mac.dmg`, `gosave-linux.AppImage`
- [ ] Tautan `https://github.com/excebymn/gosave/releases/latest/download/gosave-android.apk` mengunduh APK
- [ ] Halaman `/unduh` di web menampilkan versi terbaru, dan kartu platform perangkatmu tersorot

## B. Alur inti (Mode Demo, di browser)

Mulai dari data kosong: Pengaturan, **Hapus semua data**, lalu **Isi data contoh**.

- [ ] Dashboard menampilkan Rp724.000, Rp237.000, dan Rp487.000
- [ ] Nasabah: ada 8 baris. Fajar Nugroho berstatus **Nonaktif**. Aisyah Putri bersaldo Rp125.000
- [ ] Ketik `aisyah` di kolom cari: tersisa satu baris. Ketik `zzz`: muncul "Tidak ada nasabah yang cocok."
- [ ] Klik **Aisyah Putri**: tabel mutasi muncul, baris teratas adalah yang terbaru, dan kolom Saldo di baris paling bawah cocok dengan awal riwayat
- [ ] Transaksi: **Tarik Rp200.000** untuk Aisyah ditolak dengan pesan "Saldo belum cukup untuk penarikan ini. Saldo saat ini Rp125.000."
- [ ] **Setor Rp5.000** berhasil: pesan hijau "Setor Rp5.000 tersimpan", saldo di bawah pilihan nasabah menjadi Rp130.000, dan riwayat bertambah satu
- [ ] **Tarik Rp130.000** berhasil, saldo Aisyah menjadi Rp0
- [ ] Dashboard sekarang: setoran Rp729.000, penarikan Rp367.000, saldo Rp362.000
- [ ] Kolom nominal dikosongkan lalu Simpan: muncul "Nominal harus lebih dari 0." (tidak diam saja)
- [ ] Fajar Nugroho **tidak** muncul di pilihan nasabah pada form transaksi
- [ ] Filter **Jenis = Setor**: angka Tarik di atas tabel menjadi Rp0. **Reset filter** mengembalikan semuanya
- [ ] Isi **Dari tanggal** lebih akhir daripada **Sampai tanggal**: muncul keterangan bahwa tidak ada hasil
- [ ] Nasabah: **Tambah nasabah** tanpa no. rekening, nomor otomatis menjadi **REK-0009**. Memakai no. rekening yang sudah ada menghasilkan "No. rekening … sudah dipakai."
- [ ] **Hendra Saputra** (tanpa transaksi): Hapus, lalu Yakin?, baris hilang
- [ ] **Aisyah Putri**: Hapus, lalu Yakin?, ditolak dengan "…sudah punya transaksi, jadi tidak bisa dihapus. Nonaktifkan saja."
- [ ] Klik Hapus lalu diamkan 4 detik: tombol kembali menjadi "Hapus" tanpa menghapus apa pun

## C. Peran (Mode Demo)

Ganti peran lewat tombol di kanan atas.

- [ ] **Petugas**: bisa Tambah nasabah, Ubah, dan mencatat transaksi. **Tidak ada** tombol Hapus. Pengaturan menampilkan "Data demo hanya bisa dikelola oleh Admin."
- [ ] **Tamu**: tidak ada form transaksi, tidak ada tombol Tambah atau Ubah, dan no. rekening tampil seperti `••••001`
- [ ] Muat ulang halaman: peran yang tadi dipilih masih tersimpan

## D. Cadangan dan pemulihan (Mode Demo, Admin)

Setelah langkah B, datanya 8 nasabah dan 79 transaksi.

- [ ] **Unduh cadangan** menghasilkan berkas `gosave-cadangan-<tanggal>.json`
- [ ] **Hapus semua data**: dashboard kembali Rp0
- [ ] Pilih berkas tadi di **Impor cadangan**, lalu **Pulihkan cadangan**, Yakin?: muncul "Cadangan dipulihkan: 8 nasabah dan 79 transaksi."
- [ ] Impor teks asal-asalan (misalnya `halo`): ditolak dengan "Berkas ini bukan JSON yang valid.", dan data lama tidak berubah
- [ ] **Isi data contoh** saat data sudah ada: tombolnya nonaktif

## E. Mode Online (butuh Supabase dan akun admin)

- [ ] Halaman awal menawarkan **Mode Online** dan **Mode Demo** (bukan langsung peran Demo)
- [ ] Login dengan kata sandi salah: "Email atau kata sandi salah."
- [ ] Login benar: header menampilkan "Admin · Online" dan tombol **Keluar**
- [ ] Tambah nasabah: barisnya muncul di Supabase (`select * from public.nasabah;`) dengan no. rekening otomatis
- [ ] Setor Rp10.000 lalu Tarik Rp15.000: yang kedua ditolak dengan saldo Rp10.000 di pesan
- [ ] Di Supabase, kolom `petugas` pada transaksi berisi **nama dari `profiles`**, bukan "Admin (demo)", dan `id_petugas` terisi
- [ ] Tutup tab lalu buka lagi: langsung masuk dashboard tanpa login ulang
- [ ] **Keluar**: kembali ke pilihan mode
- [ ] **Lihat sebagai tamu**: tidak ada form, no. rekening tersamarkan, angka sama dengan yang dilihat admin
- [ ] Matikan internet lalu buka ulang aplikasi: muncul "Tidak bisa menghubungi server" dengan tombol **Coba lagi** dan **Lanjut ke Mode Demo**. Lanjut ke Mode Demo berfungsi
- [ ] Nyalakan internet, **Coba lagi**: kembali ke pilihan mode
- [ ] Pengaturan, **Pindah ke Mode Demo** dan sebaliknya berfungsi, dan data kedua mode tidak tercampur

## F. PWA dan offline (web)

Jalankan `npm run build && npm run preview -w @gosave/client`, atau uji di alamat Vercel.

- [ ] DevTools, Application, Manifest: tanpa peringatan, ikon 192 dan 512 tampil
- [ ] Service Workers: status *activated*, dan sempat muncul "GoSave siap dipakai tanpa internet."
- [ ] Centang **Offline**, muat ulang, pindah antarmenu di Mode Demo: aplikasi tetap berjalan
- [ ] Tombol **Pasang GoSave** muncul di `/unduh` (Chrome atau Edge), dan setelah dipasang aplikasi terbuka sendiri tanpa bilah alamat
- [ ] Setelah deploy baru: pemberitahuan "Versi baru GoSave tersedia" muncul, dan **Muat ulang** memuat versi baru

## G. Android (APK)

Pemasangan di Samsung punya langkah tambahan (Auto Blocker dan Play Protect), lihat `docs/panduan-pengguna.md`.
Bila APK terlalu merepotkan, versi web yang dipasang lewat Chrome (**Instal aplikasi**) bisa dipakai untuk uji alur.

- [ ] Pemasangan berhasil, dan catat langkah yang menghambat (Auto Blocker, Play Protect, atau konflik paket)
- [ ] Ringkasan job `android` di Actions bertuliskan **"APK ditandatangani dengan kunci sendiri"** (lihat `docs/penandatanganan-android.md`)
- [ ] Setelah kunci sendiri aktif: APK versi berikutnya terpasang **di atas** yang lama tanpa uninstall

- [ ] APK terpasang dan ikon GoSave tampil
- [ ] Banner tidak tertimpa status bar, tidak ada teks terpotong, dan semua tombol mudah ditekan
- [ ] Ulangi alur B (singkat): tambah nasabah, setor, tarik melebihi saldo
- [ ] Tutup aplikasi sepenuhnya, buka lagi: data Mode Demo masih ada
- [ ] Mode Online: login berhasil di HP
- [ ] **Salin cadangan** berhasil dan isinya bisa ditempel. (**Unduh cadangan** di Android belum dijamin tersimpan: tercatat sebagai keterbatasan.)

## H. Desktop

Windows dan macOS diuji otomatis di CI lewat **smoke test**: aplikasi hasil kemasan dijalankan di mesin Windows, macOS, dan
Linux sungguhan, lalu diperiksa bahwa jendelanya tampil dan IndexedDB berfungsi. Cek di tab Actions (workflow Release,
tombol **Run workflow** bisa dipakai kapan saja tanpa menerbitkan rilis) bahwa langkah **Uji jalan (smoke test)** hijau di
tiga job itu. Smoke test **tidak** menguji installer Windows maupun peringatan SmartScreen dan Gatekeeper, jadi bila ada
teman yang memakai Windows atau Mac, minta dia mencoba bagian di bawah.

- [ ] Langkah **Uji jalan (smoke test)** hijau di job windows, linux, dan mac (mac boleh gagal tanpa menghentikan rilis)

- [ ] Installer atau AppImage berjalan, dan jendelanya membuka GoSave
- [ ] Linux: bila muncul galat FUSE, `--appimage-extract-and-run` atau memasang `fuse2` mengatasinya
- [ ] Pindah menu berfungsi (hash router), dan data masih ada setelah aplikasi ditutup lalu dibuka lagi
- [ ] Tautan eksternal (misalnya "Lihat semua versi") terbuka di browser, bukan di dalam jendela
- [ ] Mode Online: login dan catat transaksi berfungsi

## I. Keamanan dan pengaturan

- [ ] `supabase/uji-keamanan.sql` berakhir dengan baris `SEMUA PEMERIKSAAN LOLOS`
- [ ] Supabase, Authentication: **Allow new users to sign up** dimatikan
- [ ] Tidak ada kunci rahasia di repo. Perintah ini harus **tidak menampilkan apa pun**:
  ```bash
  git grep -nE "sb_secret_|service_role" -- . ':!*.md' ':!*.sql' ':!apps/client/.env.example'
  ```
- [ ] Berkas `.env.local` tidak ikut ter-commit: `git ls-files | grep -E "\.env($|\.local)"` tidak menampilkan apa pun
- [ ] Vercel dan GitHub hanya berisi URL dan publishable/anon key (bukan secret key)
- [ ] Putusan soal akses Tamu sudah diambil (dibiarkan terbuka, atau ditutup dengan `tutup-akses-tamu.sql`)

## Catatan hasil

| Bagian | Perangkat | Yang gagal | Pesan atau bukti | Status |
|---|---|---|---|---|
|  |  |  |  |  |
