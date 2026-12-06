-- GoSave, langkah 2 dari 2: hak akses (RLS) dan tampilan publik untuk tamu.
-- Jalankan SETELAH 0001_skema.sql. Aman bila dijalankan ulang.
--
-- Prinsip: semuanya ditolak kecuali yang diizinkan secara tegas di bawah ini.

alter table public.nasabah            enable row level security;
alter table public.transaksi_tabungan enable row level security;
alter table public.profiles           enable row level security;

-- Supabase memberi hak penuh ke anon dan authenticated secara bawaan. Cabut dulu, lalu beri seperlunya.
revoke all on public.nasabah, public.transaksi_tabungan, public.profiles from anon, authenticated;
revoke all on sequence public.seq_no_rekening from anon, authenticated;

grant select, insert, update, delete on public.nasabah            to authenticated;
grant select, insert                 on public.transaksi_tabungan to authenticated;  -- tidak ada update/delete: transaksi tidak bisa diubah
grant select                         on public.profiles           to authenticated;  -- peran hanya diubah lewat SQL Editor

-- Peran akun yang sedang login ('admin', 'petugas', atau null bila belum diberi peran)
create or replace function public.peran_saya()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.peran from public.profiles p where p.id = (select auth.uid())
$$;

revoke all on function public.peran_saya() from public, anon, authenticated;
grant execute on function public.peran_saya() to authenticated;

-- nasabah: admin dan petugas membaca, menambah, dan mengubah. Hanya admin yang menghapus.
drop policy if exists nasabah_baca  on public.nasabah;
drop policy if exists nasabah_tambah on public.nasabah;
drop policy if exists nasabah_ubah  on public.nasabah;
drop policy if exists nasabah_hapus on public.nasabah;

create policy nasabah_baca on public.nasabah for select to authenticated
  using ((select public.peran_saya()) in ('admin', 'petugas'));
create policy nasabah_tambah on public.nasabah for insert to authenticated
  with check ((select public.peran_saya()) in ('admin', 'petugas'));
create policy nasabah_ubah on public.nasabah for update to authenticated
  using ((select public.peran_saya()) in ('admin', 'petugas'))
  with check ((select public.peran_saya()) in ('admin', 'petugas'));
create policy nasabah_hapus on public.nasabah for delete to authenticated
  using ((select public.peran_saya()) = 'admin');

-- transaksi_tabungan: admin dan petugas membaca dan menambah. Tidak ada kebijakan ubah/hapus.
drop policy if exists transaksi_baca   on public.transaksi_tabungan;
drop policy if exists transaksi_tambah on public.transaksi_tabungan;

create policy transaksi_baca on public.transaksi_tabungan for select to authenticated
  using ((select public.peran_saya()) in ('admin', 'petugas'));
create policy transaksi_tambah on public.transaksi_tabungan for insert to authenticated
  with check ((select public.peran_saya()) in ('admin', 'petugas'));

-- profiles: setiap orang hanya melihat barisnya sendiri, admin melihat semuanya. Tidak ada tulis lewat API.
drop policy if exists profil_baca on public.profiles;
create policy profil_baca on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.peran_saya()) = 'admin');

-- ---------------------------------------------------------------------------
-- Tampilan publik untuk Tamu (tanpa login). Hanya kolom yang aman:
-- nomor rekening disamarkan, tanpa id_petugas dan keterangan, hanya nasabah aktif.
-- Tampilan ini sengaja berjalan dengan hak pemiliknya agar bisa membaca tabel yang tertutup untuk anon.
-- Peringatan "Security Definer View" di Supabase Advisor untuk tiga tampilan ini memang diharapkan.
-- Ingin menutup akses Tamu? Jalankan tutup-akses-tamu.sql.
-- ---------------------------------------------------------------------------
create or replace view public.v_nasabah_publik with (security_barrier = true) as
select
  n.id,
  n.nama_siswa,
  n.kelas,
  '••••' || right(n.no_rekening, 3) as no_rekening_samar,
  coalesce(sum(case t.jenis_transaksi when 'Setor' then t.nominal else -t.nominal end), 0) as saldo
from public.nasabah n
left join public.transaksi_tabungan t on t.id_nasabah = n.id
where n.status = 'aktif'
group by n.id, n.nama_siswa, n.kelas, n.no_rekening;

create or replace view public.v_transaksi_publik with (security_barrier = true) as
select
  t.id,
  t.id_nasabah,
  n.nama_siswa,
  t.jenis_transaksi,
  t.nominal,
  t.tanggal,
  t.petugas,
  t.created_at
from public.transaksi_tabungan t
join public.nasabah n on n.id = t.id_nasabah
where n.status = 'aktif';

create or replace view public.v_ringkasan_publik with (security_barrier = true) as
select
  coalesce(sum(nominal) filter (where jenis_transaksi = 'Setor'), 0) as total_setor,
  coalesce(sum(nominal) filter (where jenis_transaksi = 'Tarik'), 0) as total_tarik,
  coalesce(sum(nominal) filter (where jenis_transaksi = 'Setor'), 0)
    - coalesce(sum(nominal) filter (where jenis_transaksi = 'Tarik'), 0) as saldo_mengendap
from public.transaksi_tabungan;

revoke all on public.v_nasabah_publik, public.v_transaksi_publik, public.v_ringkasan_publik from anon, authenticated;
grant select on public.v_nasabah_publik, public.v_transaksi_publik, public.v_ringkasan_publik to anon, authenticated;
