-- GoSave, langkah 1 dari 2: tabel, trigger, dan aturan bisnis di database.
-- Jalankan di Supabase: SQL Editor, tempel, Run. Aman bila terpaksa dijalankan ulang.

-- Jenis transaksi
do $$
begin
  create type public.jenis_transaksi_enum as enum ('Setor', 'Tarik');
exception when duplicate_object then null;
end $$;

-- Penomoran rekening otomatis (REK-0001, REK-0002, dst.). Sequence menghindari bentrok antar perangkat.
create sequence if not exists public.seq_no_rekening;

create table if not exists public.nasabah (
  id          uuid primary key default gen_random_uuid(),
  no_rekening varchar(20)  not null unique,
  nama_siswa  varchar(100) not null check (length(btrim(nama_siswa)) > 0),
  kelas       varchar(20)  not null check (length(btrim(kelas)) > 0),
  status      varchar(10)  not null default 'aktif' check (status in ('aktif', 'nonaktif')),
  created_at  timestamptz  not null default now(),
  updated_at  timestamptz  not null default now()
);

-- Peran pengguna yang login. Pengguna tanpa baris di sini tidak punya akses apa pun.
create table if not exists public.profiles (
  id    uuid primary key references auth.users (id) on delete cascade,
  peran text not null check (peran in ('admin', 'petugas')),
  nama  text not null check (length(btrim(nama)) > 0)
);

-- Transaksi hanya bertambah (tidak ada ubah atau hapus lewat API). Saldo tidak disimpan, selalu dihitung.
create table if not exists public.transaksi_tabungan (
  id              uuid primary key default gen_random_uuid(),
  id_nasabah      uuid not null references public.nasabah (id),
  jenis_transaksi public.jenis_transaksi_enum not null,
  nominal         integer not null check (nominal > 0),
  tanggal         date not null,
  petugas         varchar(100) not null,
  id_petugas      uuid references auth.users (id) on delete set null,
  keterangan      text check (keterangan is null or length(keterangan) <= 500),
  created_at      timestamptz not null default now()
);

create index if not exists transaksi_nasabah_tanggal_idx on public.transaksi_tabungan (id_nasabah, tanggal desc);
create index if not exists transaksi_tanggal_idx on public.transaksi_tabungan (tanggal desc, created_at desc);

-- ---------------------------------------------------------------------------
-- Nasabah: nomor rekening otomatis, dan waktu ubah terisi sendiri
-- ---------------------------------------------------------------------------
create or replace function public.nasabah_sebelum_simpan()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  calon text;
begin
  if tg_op = 'INSERT' then
    new.no_rekening := nullif(btrim(coalesce(new.no_rekening, '')), '');
    if new.no_rekening is null then
      loop
        calon := 'REK-' || lpad(nextval('public.seq_no_rekening')::text, 4, '0');
        exit when not exists (select 1 from public.nasabah n where n.no_rekening = calon);
      end loop;
      new.no_rekening := calon;
    end if;
  else
    new.created_at := old.created_at;
    new.updated_at := now();
    new.no_rekening := coalesce(nullif(btrim(new.no_rekening), ''), old.no_rekening);
  end if;
  return new;
end
$$;

drop trigger if exists trg_nasabah_simpan on public.nasabah;
create trigger trg_nasabah_simpan
  before insert or update on public.nasabah
  for each row execute function public.nasabah_sebelum_simpan();

-- ---------------------------------------------------------------------------
-- Transaksi: penjaga terakhir aturan bisnis, berlaku untuk siapa pun yang menulis
--   - nasabah harus ada dan aktif
--   - penarikan tidak boleh melebihi saldo (baris nasabah dikunci agar dua penarikan
--     bersamaan tidak bisa sama-sama lolos)
--   - petugas dan id_petugas diisi dari akun yang login, bukan dari kiriman klien
-- Galat memakai kode pendek yang dibaca oleh aplikasi: saldo_kurang, nasabah_nonaktif, nasabah_tidak_ada.
-- ---------------------------------------------------------------------------
create or replace function public.transaksi_sebelum_simpan()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status text;
  v_saldo  bigint;
  v_nama   text;
begin
  select n.status into v_status
  from public.nasabah n
  where n.id = new.id_nasabah
  for update;

  if not found then
    raise exception 'nasabah_tidak_ada' using errcode = 'P0001';
  end if;
  if v_status <> 'aktif' then
    raise exception 'nasabah_nonaktif' using errcode = 'P0001';
  end if;

  if new.jenis_transaksi = 'Tarik' then
    select coalesce(sum(case t.jenis_transaksi when 'Setor' then t.nominal else -t.nominal end), 0)
      into v_saldo
    from public.transaksi_tabungan t
    where t.id_nasabah = new.id_nasabah;

    if new.nominal > v_saldo then
      raise exception 'saldo_kurang' using errcode = 'P0001', detail = v_saldo::text;
    end if;
  end if;

  if auth.uid() is not null then
    new.id_petugas := auth.uid();
    select p.nama into v_nama from public.profiles p where p.id = auth.uid();
    if v_nama is not null then
      new.petugas := v_nama;
    end if;
  end if;

  return new;
end
$$;

drop trigger if exists trg_transaksi_simpan on public.transaksi_tabungan;
create trigger trg_transaksi_simpan
  before insert on public.transaksi_tabungan
  for each row execute function public.transaksi_sebelum_simpan();
