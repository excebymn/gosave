# Skenario latihan demo (sekitar 7 menit)

Urutannya dibuat agar fitur yang paling kuat tampil lebih dulu, dan bagian yang bergantung pada internet ada di akhir
supaya tidak merusak alur bila koneksi bermasalah.

## Sebelum mulai (lakukan 30 menit sebelumnya)

- [ ] Proyek Supabase **aktif** (buka dashboard-nya, tekan Restore bila dijeda) dan sudah dicoba login hari ini
- [ ] Web di Vercel terbuka di jendela pribadi, Mode Demo sudah dihapus lalu **Isi data contoh** (supaya mulai dari angka yang diketahui: Rp724.000, Rp237.000, Rp487.000)
- [ ] APK terpasang di HP dan sudah dibuka sekali
- [ ] Satu tab Supabase (Table Editor, tabel `transaksi_tabungan`) siap untuk ditunjukkan
- [ ] Hotspot HP sebagai cadangan internet
- [ ] Zoom browser 125 persen agar terbaca dari jauh

## Alur

| Menit | Yang dilakukan | Yang dikatakan |
|---|---|---|
| 0:00 | Tampilkan halaman awal | Bank mini sekolah mencatat tabungan siswa. GoSave satu aplikasi yang sama untuk web, Android, dan desktop. |
| 0:30 | Tunjuk dua kartu mode | Mode Online untuk pemakaian sungguhan, Mode Demo untuk mencoba tanpa akun. Kita mulai dari Demo. |
| 1:00 | Coba Mode Demo, Admin, Dashboard | Tiga angka utama: total setoran, total penarikan, dan saldo mengendap. Saldo tidak disimpan, selalu dihitung dari transaksi. |
| 1:45 | Nasabah, cari `aisyah`, klik namanya | Mutasi lengkap dengan saldo setelah tiap transaksi, seperti buku tabungan. |
| 2:30 | Transaksi: Tarik Rp200.000 untuk Aisyah | Penarikan melebihi saldo ditolak, dan pesannya menyebut saldo saat ini. Ini aturan inti soal. |
| 3:00 | Setor Rp5.000, tunjukkan saldo naik | Pesan konfirmasi muncul, riwayat dan dashboard langsung berubah. |
| 3:30 | Filter Jenis = Setor, tunjuk subtotal | Subtotal mengikuti saringan, supaya petugas bisa rekap per jenis, siswa, atau tanggal. |
| 4:00 | Ganti ke Petugas, lalu Tamu | Petugas tidak bisa menghapus. Tamu hanya melihat, dan no. rekening disamarkan. |
| 4:45 | Keluar, lalu Mode Online, login admin | Sekarang data di server. Siapa yang login ditentukan akun, bukan pilihan di layar. |
| 5:15 | Catat setoran, buka tab Supabase | Di database, nama petugas diisi server dari akun yang login. Aplikasi tidak bisa memalsukannya. Transaksi juga tidak bisa diubah atau dihapus. |
| 5:45 | Tunjukkan di HP (APK) | Akun sama, data sama. Di HP, pindah menu untuk memuat data terbaru. |
| 6:15 | `/unduh` dan PWA | Bisa diunduh untuk empat platform, dan versi web bisa dipasang serta tetap terbuka tanpa internet. |
| 6:45 | Penutup | Logika saldo dan hak akses diuji otomatis, dan hak akses database diuji dengan skrip tersendiri. |

## Pertanyaan yang mungkin muncul

| Pertanyaan | Jawaban singkat |
|---|---|
| Kenapa saldo tidak disimpan di tabel? | Supaya tidak pernah bisa tidak cocok dengan transaksi. Satu sumber kebenaran: transaksi. |
| Bagaimana kalau dua petugas menarik bersamaan? | Database mengunci baris nasabah saat transaksi masuk, jadi keduanya tidak bisa sama-sama lolos melebihi saldo. |
| Bagaimana kalau petugas salah input? | Transaksi tidak bisa diubah, jadi dikoreksi dengan transaksi lawan dan keterangan. Jejaknya tetap utuh. |
| Siapa yang bisa melihat data anak-anak? | Hanya akun yang diberi peran. Tamu hanya melihat nama, kelas, dan saldo, dengan rekening disamarkan, dan akses itu bisa ditutup sepenuhnya. |
| Kalau internet mati? | Mode Demo tetap jalan penuh, dan Mode Online menampilkan halaman koneksi dengan jalan keluar ke Demo. |
| Kenapa bukan dari Play Store? | APK dibagikan langsung lewat GitHub Releases, tanpa biaya akun pengembang. Pemasangan perlu izin sumber tidak dikenal. |
| Bagaimana kalau server Supabase gratis dijeda? | Datanya aman. Tinggal Restore di dashboard. Mode Demo tidak terpengaruh. |

## Rencana cadangan

| Bila | Maka |
|---|---|
| Internet mati | Pakai hotspot. Bila tetap gagal, lanjutkan seluruh demo di Mode Demo, lalu tunjukkan halaman "Tidak bisa menghubungi server" sebagai bukti penanganan galat. |
| Server Supabase dijeda | Sama seperti di atas, dan ceritakan bahwa ini risiko paket gratis yang sudah diantisipasi. |
| Web menampilkan versi lama | Buka jendela pribadi, atau F12, Application, Service Workers, Unregister. |
| APK bermasalah | Pakai versi web di HP, yang berjalan di browser yang sama. |
| Data demo berantakan | Pengaturan, Hapus semua data, lalu Isi data contoh (10 detik). |
