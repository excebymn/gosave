# Mengaktifkan Mode Online (Supabase)

Tanpa langkah ini GoSave tetap berjalan penuh dalam Mode Demo. Mode Online menambahkan database bersama
yang dipakai banyak perangkat, login admin dan petugas, dan tampilan baca-saja untuk tamu.

Seluruh langkah dilakukan lewat dashboard Supabase di browser. Tidak ada yang perlu dipasang.

## 1. Buat proyek

1. Daftar di <https://supabase.com>, lalu **New project**.
2. **Region**: pilih *Southeast Asia (Singapore)*, yang terdekat dengan Indonesia.
3. Catat kata sandi database yang kamu buat. Aplikasi tidak memakainya, tetapi kamu mungkin membutuhkannya nanti.

> Proyek gratis **dijeda otomatis setelah sekitar seminggu tanpa aktivitas**. Aplikasi akan menampilkan
> "Tidak bisa menghubungi server" sampai kamu menekan *Restore* di dashboard. Untuk dipakai rutin di sekolah,
> pertimbangkan paket berbayar, atau buka aplikasinya minimal seminggu sekali.

## 2. Buat tabel dan aturan akses

Di dashboard buka **SQL Editor**, lalu jalankan tiga berkas ini **berurutan** (tempel isinya, tekan Run):

1. `0001_skema.sql`: tabel, penomoran rekening otomatis, dan penjaga aturan bisnis (saldo tidak boleh negatif, nasabah nonaktif tidak bisa bertransaksi).
2. `0002_keamanan.sql`: hak akses per peran (RLS) dan tiga tampilan publik untuk tamu.
3. `0003_fitur_admin.sql`: tabel pengumuman, target tabungan, dan log aktivitas (log terisi otomatis oleh database), plus dua tampilan publik untuk tamu (pengumuman yang tayang dan target sekolah). Sudah punya database dari tahap sebelumnya? Cukup jalankan berkas ini saja.

Ketiganya aman dijalankan ulang.

## 3. Atur login

Buka **Authentication**.

- **Sign In / Providers**: pastikan *Email* aktif. **Matikan "Allow new users to sign up"**, supaya tidak ada orang asing yang bisa mendaftar sendiri. Akun hanya dibuat olehmu.
- Opsional: matikan *Confirm email*, atau centang *Auto Confirm User* saat membuat akun (langkah berikut).

## 4. Buat admin pertama

1. **Authentication, Users, Add user, Create new user**: isi email dan kata sandi, centang *Auto Confirm User*.
2. Buka `pengguna.sql`, ganti email dan nama, lalu jalankan di SQL Editor. Hasilnya satu baris berisi peran `admin`.
3. Untuk petugas: ulangi langkah 1, lalu pakai bagian PETUGAS di `pengguna.sql`.

Akun yang tidak punya baris di tabel `profiles` bisa login, tetapi tidak bisa melihat atau mengubah apa pun.

## 5. Uji keamanannya

Jalankan `uji-keamanan.sql` di SQL Editor. Skrip ini berpura-pura menjadi tamu, akun tanpa peran, admin, dan petugas
secara bergantian, mencoba hal yang seharusnya ditolak, lalu membatalkan seluruh perubahannya.

1. Buat query baru, tempel **seluruh isi berkas**, jangan ada teks yang disorot, lalu Run.
2. Hasilnya berupa tabel satu kolom.
   - **Benar**: baris `OK 1`, `OK 2`, dan seterusnya, ditutup `SEMUA PEMERIKSAAN LOLOS`.
   - **Ada baris `GAGAL ...`**: jangan lanjut memakai Mode Online. Kirim isi tabelnya ke pengembang.
   - **Hanya "Success. No rows returned"**: yang dijalankan bukan skrip ini secara utuh. Ulangi dari langkah 1.

## 6. Hubungkan aplikasi

Buka **Settings, API Keys**. Kamu butuh dua nilai:

| Nilai | Dari mana |
|---|---|
| `VITE_SUPABASE_URL` | *Project URL* (bentuknya `https://xxxx.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | *Publishable key* (`sb_publishable_...`), atau *anon key* versi lama |

Keduanya memang dirancang publik dan boleh ada di aplikasi. **Jangan pernah memakai *secret key* atau `service_role`**
di mana pun di proyek ini: kunci itu melewati seluruh aturan akses.

Isi di tiga tempat:

1. **Lokal**: salin `apps/client/.env.example` menjadi `apps/client/.env.local`, isi dua nilai itu.
2. **Vercel**: Project, Settings, Environment Variables. Lalu *Redeploy*.
3. **APK dan desktop**: GitHub, Settings, Secrets and variables, Actions, tab **Variables** (bukan Secrets), tambahkan
   `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`. Berlaku untuk rilis berikutnya (buat tag baru).

## Privasi: tentang akses Tamu

Tamu (tanpa login) bisa melihat nama siswa, kelas, saldo, dan riwayat transaksi lewat tiga tampilan publik. Nomor rekening
disamarkan, dan kolom internal (`id_petugas`, `keterangan`) tidak ikut. Karena kunci publik ada di dalam aplikasi,
**siapa pun yang memilikinya bisa membaca tampilan itu**.

Data ini menyangkut anak-anak. Bila sekolah tidak ingin data siswa terbuka tanpa login, jalankan `tutup-akses-tamu.sql`
dan isi `VITE_ONLINE_TAMU=false` agar tombol "Lihat sebagai tamu" hilang. Mode Online lalu hanya bisa dipakai setelah login.

## Catatan teknis

- **Penjaga ada di database**, bukan hanya di tampilan. Tombol yang disembunyikan di aplikasi tidak cukup, karena API bisa dipanggil langsung.
- **Transaksi tidak bisa diubah atau dihapus** lewat API. Koreksi dilakukan dengan transaksi baru.
- **Nama petugas** pada transaksi diisi database dari akun yang login. Klien tidak bisa memalsukannya.
- **Penarikan bersamaan**: baris nasabah dikunci saat transaksi masuk, jadi dua penarikan yang tiba bersamaan tidak bisa sama-sama lolos.
- Peringatan *Security Definer View* di Supabase Advisor untuk tiga tampilan `v_*_publik` memang diharapkan.
- **Belum ada** halaman kelola pengguna di aplikasi. Akun dibuat lewat dashboard dan diberi peran lewat `pengguna.sql`.
- **Belum ada** log transaksi yang ditolak. Izin `transaksi_ditolak.tinjau` sudah ada di rancangan peran, tetapi tampilannya belum dibuat.
