-- Memberi peran kepada akun login. Dua langkah:
--   1. Buat akunnya di Supabase: Authentication > Users > Add user > Create new user
--      (isi email dan kata sandi, centang "Auto Confirm User").
--   2. Ubah email dan nama di bawah, lalu Run.
-- Akun tanpa peran bisa login tetapi tidak bisa melihat atau mengubah data apa pun.

-- ADMIN
insert into public.profiles (id, peran, nama)
select u.id, 'admin', 'Nama Admin'               -- ganti nama
from auth.users u
where u.email = 'admin@contoh.sch.id'            -- ganti email
on conflict (id) do update set peran = excluded.peran, nama = excluded.nama
returning id, peran, nama;

-- PETUGAS (hapus tanda -- pada baris di bawah bila diperlukan)
-- insert into public.profiles (id, peran, nama)
-- select u.id, 'petugas', 'Nama Petugas'
-- from auth.users u
-- where u.email = 'petugas@contoh.sch.id'
-- on conflict (id) do update set peran = excluded.peran, nama = excluded.nama
-- returning id, peran, nama;
