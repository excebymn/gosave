-- OPSIONAL. Menutup akses Tamu (tanpa login): nama siswa, kelas, dan saldo tidak lagi bisa dibaca siapa pun
-- yang tidak login. Berguna bila sekolah menganggap data siswa tidak boleh terbuka sama sekali.
-- Setelah ini, set VITE_ONLINE_TAMU=false agar tombol "Lihat sebagai tamu" tidak tampil di Mode Online.
revoke select on public.v_nasabah_publik, public.v_transaksi_publik, public.v_ringkasan_publik from anon;
-- Pengumuman dan target sekolah (0003) tidak memuat data siswa; tutup juga bila ingin Tamu tanpa login tidak melihat apa pun:
-- revoke select on public.v_pengumuman_publik, public.v_target_sekolah from anon;

-- Untuk membukanya lagi:
-- grant select on public.v_nasabah_publik, public.v_transaksi_publik, public.v_ringkasan_publik to anon;
