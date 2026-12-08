-- GoSave, langkah 3: fitur Admin (pengumuman, target tabungan, log aktivitas).
-- Jalankan SETELAH 0001_skema.sql dan 0002_keamanan.sql. Aman bila dijalankan ulang.
-- Tidak mengubah tabel lama; hanya menambah tabel, trigger pencatat log, dan dua tampilan publik.

-- ---------------------------------------------------------------------------
-- Tabel
-- ---------------------------------------------------------------------------
create table if not exists public.pengumuman (
  id            uuid primary key default gen_random_uuid(),
  judul         varchar(120) not null check (length(btrim(judul)) > 0),
  isi           varchar(500) not null check (length(btrim(isi)) > 0),
  tampil_sampai date,
  aktif         boolean not null default true,
  dibuat_oleh   uuid references auth.users (id) on delete set null,
  created_at    timestamptz not null default now()
);

-- id_nasabah kosong = target seluruh sekolah (hanya boleh satu). Terisi = target pribadi nasabah.
create table if not exists public.target_tabungan (
  id         uuid primary key default gen_random_uuid(),
  id_nasabah uuid references public.nasabah (id) on delete cascade,
  nama       varchar(100) not null check (length(btrim(nama)) > 0),
  nominal    bigint not null check (nominal > 0),
  tenggat    date,
  created_at timestamptz not null default now()
);
create unique index if not exists target_sekolah_tunggal_idx
  on public.target_tabungan ((true)) where id_nasabah is null;
create index if not exists target_nasabah_idx on public.target_tabungan (id_nasabah);

create table if not exists public.log_aktivitas (
  id            uuid primary key default gen_random_uuid(),
  waktu         timestamptz not null default now(),
  id_pengguna   uuid,
  nama_pengguna varchar(100) not null,
  aksi          varchar(30)  not null,
  objek         varchar(30)  not null,
  rincian       varchar(300) not null default ''
);
create index if not exists log_waktu_idx on public.log_aktivitas (waktu desc);

-- ---------------------------------------------------------------------------
-- Pencatat log otomatis (tidak bisa dilewati lewat API, dan tidak bisa diubah/dihapus)
-- ---------------------------------------------------------------------------
create or replace function public.catat_log()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  pengguna uuid := (select auth.uid());
  nama     text;
  aksi     text;
  objek    text;
  rincian  text := '';
  baris    jsonb;
begin
  select p.nama into nama from public.profiles p where p.id = pengguna;
  nama := coalesce(nama, 'Sistem');
  baris := to_jsonb(case when tg_op = 'DELETE' then old else new end);

  if tg_table_name = 'transaksi_tabungan' then
    objek := 'transaksi';
    aksi := lower(baris ->> 'jenis_transaksi');
    rincian := 'Rp' || (baris ->> 'nominal') || ' - ' ||
      coalesce((select n.nama_siswa from public.nasabah n where n.id = (baris ->> 'id_nasabah')::uuid), '?');
  elsif tg_table_name = 'nasabah' then
    objek := 'nasabah';
    aksi := case tg_op when 'INSERT' then 'tambah' when 'UPDATE' then 'ubah' else 'hapus' end;
    rincian := (baris ->> 'nama_siswa') || ' (' || (baris ->> 'kelas') || ')';
    if tg_op = 'UPDATE' and old.status is distinct from new.status then
      aksi := case new.status when 'aktif' then 'aktifkan' else 'nonaktifkan' end;
    end if;
  elsif tg_table_name = 'pengumuman' then
    objek := 'pengumuman';
    aksi := case tg_op when 'INSERT' then 'tambah' when 'UPDATE' then 'ubah' else 'hapus' end;
    rincian := left(baris ->> 'judul', 120);
  else
    objek := 'target';
    aksi := case tg_op when 'INSERT' then 'tambah' when 'UPDATE' then 'ubah' else 'hapus' end;
    rincian := (baris ->> 'nama') || ' - Rp' || (baris ->> 'nominal');
  end if;

  insert into public.log_aktivitas (id_pengguna, nama_pengguna, aksi, objek, rincian)
  values (pengguna, left(nama, 100), aksi, objek, left(rincian, 300));
  return null;
end
$$;

revoke all on function public.catat_log() from public, anon, authenticated;

drop trigger if exists trg_log_transaksi  on public.transaksi_tabungan;
drop trigger if exists trg_log_nasabah    on public.nasabah;
drop trigger if exists trg_log_pengumuman on public.pengumuman;
drop trigger if exists trg_log_target     on public.target_tabungan;
create trigger trg_log_transaksi  after insert                  on public.transaksi_tabungan for each row execute function public.catat_log();
create trigger trg_log_nasabah    after insert or update or delete on public.nasabah          for each row execute function public.catat_log();
create trigger trg_log_pengumuman after insert or update or delete on public.pengumuman       for each row execute function public.catat_log();
create trigger trg_log_target     after insert or update or delete on public.target_tabungan  for each row execute function public.catat_log();

-- ---------------------------------------------------------------------------
-- Hak akses
-- ---------------------------------------------------------------------------
alter table public.pengumuman      enable row level security;
alter table public.target_tabungan enable row level security;
alter table public.log_aktivitas   enable row level security;

revoke all on public.pengumuman, public.target_tabungan, public.log_aktivitas from anon, authenticated;
grant select, insert, update, delete on public.pengumuman      to authenticated;
grant select, insert, update, delete on public.target_tabungan to authenticated;
grant select                         on public.log_aktivitas   to authenticated;

drop policy if exists pengumuman_baca  on public.pengumuman;
drop policy if exists pengumuman_kelola on public.pengumuman;
create policy pengumuman_baca on public.pengumuman for select to authenticated
  using ((select public.peran_saya()) in ('admin', 'petugas'));
create policy pengumuman_kelola on public.pengumuman for all to authenticated
  using ((select public.peran_saya()) = 'admin')
  with check ((select public.peran_saya()) = 'admin');

drop policy if exists target_baca   on public.target_tabungan;
drop policy if exists target_kelola on public.target_tabungan;
create policy target_baca on public.target_tabungan for select to authenticated
  using ((select public.peran_saya()) in ('admin', 'petugas'));
create policy target_kelola on public.target_tabungan for all to authenticated
  using ((select public.peran_saya()) = 'admin')
  with check ((select public.peran_saya()) = 'admin');

drop policy if exists log_baca on public.log_aktivitas;
create policy log_baca on public.log_aktivitas for select to authenticated
  using ((select public.peran_saya()) = 'admin');

-- ---------------------------------------------------------------------------
-- Tampilan publik untuk Tamu: pengumuman yang sedang tayang dan target sekolah
-- ---------------------------------------------------------------------------
create or replace view public.v_pengumuman_publik with (security_barrier = true) as
select id, judul, isi, tampil_sampai, created_at
from public.pengumuman
where aktif and (tampil_sampai is null or tampil_sampai >= current_date);

create or replace view public.v_target_sekolah with (security_barrier = true) as
select nama, nominal, tenggat
from public.target_tabungan
where id_nasabah is null;

revoke all on public.v_pengumuman_publik, public.v_target_sekolah from anon, authenticated;
grant select on public.v_pengumuman_publik, public.v_target_sekolah to anon, authenticated;
