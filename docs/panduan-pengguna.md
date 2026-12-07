# Panduan pengguna GoSave

Untuk admin dan petugas sekolah. Tidak perlu paham teknis.

## Membuka GoSave

GoSave bisa dipakai di mana saja, dengan data dan tampilan yang sama:

- **Di browser**: buka alamat web GoSave dari sekolahmu.
- **Di HP Android**: unduh dari halaman **Unduh aplikasinya** (ada di halaman awal), buka berkasnya, dan izinkan pemasangan dari sumber tidak dikenal bila diminta.
- **Di Windows, Mac, atau Linux**: unduh dari halaman yang sama.

Halaman unduh juga menjelaskan peringatan yang mungkin muncul saat pertama kali membuka (misalnya peringatan Windows
untuk aplikasi yang belum bertanda tangan). Itu normal untuk aplikasi sekolah.

## Memasang di Android, khususnya Samsung

GoSave belum ada di Play Store, jadi APK-nya dipasang manual. Ada dua jalan. Pilih yang lebih mudah:

**Jalan 1: lewat browser (paling mudah, tanpa APK).** Buka alamat web GoSave di Chrome, buka menu titik tiga, lalu pilih
**Instal aplikasi** atau **Tambahkan ke layar utama**. Hasilnya seperti aplikasi biasa dan tidak melewati pemeriksaan
keamanan pemasangan APK. Catatan: data Mode Demo di jalan ini tersimpan di browser, terpisah dari versi APK.

**Jalan 2: APK.**
1. Unduh berkasnya dari halaman **Unduh aplikasinya**, lalu buka dari notifikasi unduhan atau aplikasi **Berkas Saya**.
2. Bila diminta, izinkan **Pasang aplikasi tidak dikenal** untuk browser atau Berkas Saya.
3. **Samsung**: bila pemasangan ditolak atau diblokir, matikan **Auto Blocker** di Pengaturan, **Keamanan dan privasi**,
   **Auto Blocker**. Nyalakan lagi setelah selesai. Nama menu bisa sedikit berbeda di tiap versi One UI.
4. Bila muncul peringatan **Play Protect**, pilih **Detail lainnya**, lalu **Tetap instal**.

| Pesan di HP | Penyebab dan jalan keluar |
|---|---|
| Diblokir oleh Auto Blocker / pemasangan dari sumber tidak dikenal tidak diizinkan | Matikan Auto Blocker (langkah 3), dan izinkan aplikasi sumber unduhannya (langkah 2). |
| Diblokir oleh Play Protect | Pilih Detail lainnya, lalu Tetap instal (langkah 4). |
| Aplikasi tidak terpasang karena konflik dengan paket yang sudah ada | Versi lama punya tanda tangan berbeda. Cadangkan data Mode Demo (Pengaturan, Salin cadangan), hapus GoSave lama, lalu pasang lagi. Pemasangan berikutnya akan mulus bila kunci penandatangan sudah diatur (`docs/penandatanganan-android.md`). |
| Aplikasi tidak terpasang / paket tidak valid | Unduhan terpotong. Unduh ulang dengan koneksi yang stabil. |

## Dua mode

| | **Mode Online** | **Mode Demo** |
|---|---|---|
| Data tersimpan | Di server, dipakai bersama semua perangkat | Hanya di perangkat itu |
| Perlu internet | Ya | Tidak |
| Perlu akun | Ya (untuk admin dan petugas) | Tidak |
| Untuk | Pemakaian sehari-hari | Mencoba dan latihan |

Mode Demo aman untuk dicoba: tidak ada yang dikirim ke mana pun, dan data bisa dihapus kapan saja dari **Pengaturan**.

## Peran

- **Admin**: semua yang bisa dilakukan petugas, ditambah menghapus nasabah.
- **Petugas**: menambah dan mengubah nasabah, serta mencatat setor dan tarik.
- **Tamu**: hanya melihat saldo dan riwayat, dengan nomor rekening yang disamarkan. Tidak perlu akun.

## Tugas harian

**Masuk (Mode Online).** Pilih **Masuk (admin atau petugas)**, isi email dan kata sandi dari admin sekolah, lalu **Masuk**.
Untuk berhenti, tekan **Keluar** di kanan atas.

**Menambah nasabah.** Menu **Nasabah**, lalu **Tambah nasabah**. Isi nama dan kelas. Kolom **No. rekening** boleh
dikosongkan: nomornya dibuat otomatis (REK-0001, REK-0002, dst.). Tekan **Simpan**.

**Mencatat setoran atau penarikan.** Menu **Transaksi**.
1. Pilih **Setor** atau **Tarik**.
2. Pilih nasabah. Saldonya tampil di bawah pilihan itu.
3. Isi nominal. Tanggal otomatis hari ini, bisa diubah. Keterangan boleh kosong.
4. Tekan **Simpan**. Pesan hijau akan muncul, dan riwayat di bawahnya langsung bertambah.

Penarikan yang melebihi saldo akan ditolak, dengan pesan yang menyebut saldo saat ini.

**Melihat saldo dan mutasi.** Di menu **Nasabah**, kolom Saldo menunjukkan saldo tiap siswa. Klik **nama siswa**
untuk melihat seluruh mutasinya beserta saldo setelah tiap transaksi.

**Mencari dan menyaring.** Di **Nasabah**, ketik nama, kelas, atau nomor rekening di kolom cari. Di **Transaksi**,
bagian Riwayat bisa disaring menurut jenis, nasabah, dan rentang tanggal. Angka setor, tarik, dan selisih di atas tabel
mengikuti saringan itu. Tombol **Reset filter** mengembalikan ke semua transaksi.

**Mengubah data nasabah.** Di tabel **Nasabah**, tekan **Ubah** pada barisnya. Nasabah yang tidak lagi menabung sebaiknya
diubah statusnya menjadi **Nonaktif** (tidak bisa bertransaksi, tetapi riwayatnya tetap tersimpan).

**Menghapus nasabah** (hanya Admin). Tekan **Hapus**, lalu **Yakin?**. Nasabah yang sudah punya transaksi tidak bisa
dihapus. Gunakan status Nonaktif.

## Kalau salah catat

Transaksi yang sudah tersimpan **tidak bisa diubah atau dihapus**. Ini disengaja agar catatan tabungan tidak bisa
diutak-atik. Untuk memperbaiki, catat transaksi lawannya dan tulis di **Keterangan**, misalnya:

- Salah setor Rp50.000 yang seharusnya Rp5.000: catat **Tarik Rp45.000** dengan keterangan "Koreksi salah input".
- Salah tarik Rp20.000: catat **Setor Rp20.000** dengan keterangan "Koreksi salah input".

Perhatikan bahwa koreksi ikut masuk ke total setoran atau penarikan. Keterangannya yang menjelaskan alasannya.

## Pesan yang mungkin muncul

| Pesan | Artinya dan yang dilakukan |
|---|---|
| Saldo belum cukup untuk penarikan ini. Saldo saat ini Rp… | Nominal tarik lebih besar dari saldo. Kurangi nominalnya. |
| Nasabah ini nonaktif, jadi belum bisa bertransaksi | Ubah statusnya menjadi Aktif lebih dulu di menu Nasabah. |
| Nasabah ini sudah punya transaksi, jadi tidak bisa dihapus | Ubah statusnya menjadi Nonaktif. |
| Email atau kata sandi salah | Periksa ejaannya. Kata sandi diatur ulang oleh orang yang menyiapkan sistem, lewat dashboard Supabase. |
| Akun ini belum diberi peran | Akun sudah ada, tetapi belum diberi peran admin atau petugas. Hubungi admin sekolah. |
| Tidak bisa menghubungi server | Periksa internet. Bila internet normal, server mungkin sedang dijeda (lihat di bawah). Mode Demo tetap bisa dipakai. |
| Kamu tidak punya izin untuk ini, atau sesi loginmu sudah habis | Tekan **Keluar**, lalu masuk lagi. |

**Server dijeda.** Paket gratis Supabase menjeda proyek yang tidak dipakai sekitar seminggu. Orang yang menyiapkan sistem
perlu membuka dashboard Supabase dan menekan **Restore**. Datanya tidak hilang.

## Khusus Mode Demo

Menu **Pengaturan** (hanya untuk peran Admin di Mode Demo):

- **Isi data contoh**: mengisi 8 nasabah dan 77 transaksi untuk latihan. Hanya bisa saat data masih kosong.
- **Unduh cadangan** atau **Salin cadangan**: menyimpan seluruh data demo. Di aplikasi Android, pakai **Salin cadangan**
  lalu tempel ke catatan atau pesan, karena unduhan berkas di Android belum tentu tersimpan.
- **Pulihkan cadangan**: mengganti seluruh data dengan isi cadangan. Berkasnya diperiksa dulu, dan bila rusak data lama tidak disentuh.
- **Hapus semua data**: mengosongkan semuanya. Tidak bisa dibatalkan.

## Memasang di layar utama (web)

Di Chrome atau Edge, halaman **Unduh** atau **Pengaturan** menampilkan tombol **Pasang GoSave** bila browser mengizinkan.
Setelah terpasang, GoSave terbuka seperti aplikasi biasa dan tampilannya tetap bisa dibuka tanpa internet. Di Mode Online,
mencatat transaksi tetap butuh internet.

## Privasi

Data siswa (nama, kelas, saldo) bersifat sensitif. Di Mode Online, nomor rekening disamarkan untuk Tamu dan hanya
admin serta petugas yang bisa mengubah data. Bila sekolah tidak ingin data terlihat tanpa login sama sekali, akses
Tamu bisa ditutup oleh orang yang menyiapkan sistem (lihat `supabase/README.md`).
