-- Uji otomatis untuk hak akses dan aturan bisnis di database.
-- Jalankan SETELAH 0001, 0002, 0003, dan pengguna.sql (butuh minimal satu admin).
--
-- CARA PAKAI
--   1. Buka SQL Editor, buat query baru, tempel ISI BERKAS INI SELURUHNYA (dari baris pertama sampai terakhir).
--   2. Pastikan tidak ada teks yang disorot, lalu tekan Run.
--
-- CARA MEMBACA HASIL: sebuah tabel satu kolom.
--   * Baris-baris "OK nomor: ..." lalu baris terakhir "SEMUA PEMERIKSAAN LOLOS": database aman.
--   * Ada baris "GAGAL ...": kirim isi tabelnya ke pengembang, dan jangan pakai Mode Online dulu.
--   * Hanya muncul "Success. No rows returned": yang dijalankan bukan skrip ini secara utuh. Ulangi dari langkah 1.
--
-- Semua data uji dibatalkan otomatis, jadi tidak ada yang berubah di databasemu.
create or replace function pg_temp.uji_keamanan_gosave()
returns setof text
language plpgsql
as $uji$
declare
  admin_id uuid;
  nama_adm text;
  nas_id   uuid;
  n        integer;
  pesan    text;
  detail   text;
  kode     text;
  baris    text;
  hasil    text[] := array[]::text[];
begin
  select p.id, p.nama into admin_id, nama_adm from public.profiles p where p.peran = 'admin' limit 1;
  if admin_id is null then
    return next 'GAGAL: belum ada admin. Jalankan pengguna.sql dulu.';
    return;
  end if;

  -- Seluruh pengujian ada di blok ini. Di akhir blok sengaja dilempar sinyal khusus (P0099)
  -- agar semua perubahan data di dalamnya dibatalkan. Isi variabel "hasil" tetap tersimpan.
  begin
    -- ===== Tamu (anon) =====
    set local role anon;

    begin
      perform 1 from public.nasabah limit 1;
      raise exception 'GAGAL 1: tamu bisa membaca tabel nasabah';
    exception when insufficient_privilege then
      hasil := array_append(hasil, 'OK 1: tamu ditolak membaca tabel nasabah');
    end;

    begin
      perform 1 from public.transaksi_tabungan limit 1;
      raise exception 'GAGAL 2: tamu bisa membaca tabel transaksi_tabungan';
    exception when insufficient_privilege then
      hasil := array_append(hasil, 'OK 2: tamu ditolak membaca tabel transaksi_tabungan');
    end;

    begin
      perform 1 from public.profiles limit 1;
      raise exception 'GAGAL 3: tamu bisa membaca tabel profiles';
    exception when insufficient_privilege then
      hasil := array_append(hasil, 'OK 3: tamu ditolak membaca tabel profiles');
    end;

    perform 1 from public.v_nasabah_publik limit 1;
    perform 1 from public.v_transaksi_publik limit 1;
    perform 1 from public.v_ringkasan_publik;
    hasil := array_append(hasil, 'OK 4: tamu bisa membaca tiga tampilan publik');

    begin
      insert into public.nasabah (nama_siswa, kelas) values ('Penyusup', '1A');
      raise exception 'GAGAL 5: tamu bisa menambah nasabah';
    exception when insufficient_privilege then
      hasil := array_append(hasil, 'OK 5: tamu ditolak menambah nasabah');
    end;

    -- ===== Akun login tanpa peran =====
    reset role;
    perform set_config('request.jwt.claims', json_build_object('sub', gen_random_uuid(), 'role', 'authenticated')::text, true);
    set local role authenticated;

    select count(*) into n from public.nasabah;
    if n <> 0 then
      raise exception 'GAGAL 6: akun tanpa peran bisa melihat % baris nasabah', n;
    end if;

    begin
      insert into public.nasabah (nama_siswa, kelas) values ('Penyusup', '1A');
      raise exception 'GAGAL 7: akun tanpa peran bisa menambah nasabah';
    exception when insufficient_privilege then
      hasil := array_append(hasil, 'OK 6-7: akun tanpa peran tidak melihat dan tidak bisa menambah nasabah');
    end;

    -- ===== Admin =====
    reset role;
    perform set_config('request.jwt.claims', json_build_object('sub', admin_id, 'role', 'authenticated')::text, true);
    set local role authenticated;

    insert into public.nasabah (nama_siswa, kelas) values ('Siswa Uji', '9Z') returning id into nas_id;
    select count(*) into n from public.nasabah where id = nas_id and no_rekening like 'REK-%';
    if n <> 1 then
      raise exception 'GAGAL 8: no. rekening otomatis tidak terbentuk';
    end if;
    hasil := array_append(hasil, 'OK 8: admin menambah nasabah, no. rekening otomatis terbentuk');

    insert into public.transaksi_tabungan (id_nasabah, jenis_transaksi, nominal, tanggal, petugas)
    values (nas_id, 'Setor', 10000, current_date, 'Nama Palsu');

    select count(*) into n from public.transaksi_tabungan
    where id_nasabah = nas_id and petugas = nama_adm and id_petugas = admin_id;
    if n <> 1 then
      raise exception 'GAGAL 9: nama petugas masih bisa dipalsukan oleh klien';
    end if;
    hasil := array_append(hasil, 'OK 9: nama dan id petugas diisi dari akun yang login');

    pesan := 'lolos';
    detail := null;
    begin
      insert into public.transaksi_tabungan (id_nasabah, jenis_transaksi, nominal, tanggal, petugas)
      values (nas_id, 'Tarik', 15000, current_date, 'x');
    exception when raise_exception then
      get stacked diagnostics pesan = message_text, detail = pg_exception_detail;
    end;
    if pesan <> 'saldo_kurang' or detail is distinct from '10000' then
      raise exception 'GAGAL 10: penarikan melebihi saldo tidak ditolak dengan benar (pesan=%, detail=%)', pesan, detail;
    end if;
    hasil := array_append(hasil, 'OK 10: penarikan melebihi saldo ditolak, saldo saat ini ikut dilaporkan');

    insert into public.transaksi_tabungan (id_nasabah, jenis_transaksi, nominal, tanggal, petugas)
    values (nas_id, 'Tarik', 10000, current_date, 'x');
    hasil := array_append(hasil, 'OK 11: penarikan sebesar saldo diterima');

    begin
      update public.transaksi_tabungan set nominal = 1 where id_nasabah = nas_id;
      raise exception 'GAGAL 12: transaksi bisa diubah';
    exception when insufficient_privilege then
      hasil := array_append(hasil, 'OK 12: transaksi tidak bisa diubah');
    end;

    begin
      delete from public.transaksi_tabungan where id_nasabah = nas_id;
      raise exception 'GAGAL 13: transaksi bisa dihapus';
    exception when insufficient_privilege then
      hasil := array_append(hasil, 'OK 13: transaksi tidak bisa dihapus');
    end;

    pesan := 'lolos';
    begin
      delete from public.nasabah where id = nas_id;
    exception when foreign_key_violation then
      pesan := 'ditolak';
    end;
    if pesan <> 'ditolak' then
      raise exception 'GAGAL 14: nasabah yang sudah punya transaksi bisa dihapus';
    end if;
    hasil := array_append(hasil, 'OK 14: nasabah yang sudah punya transaksi tidak bisa dihapus');

    update public.nasabah set status = 'nonaktif' where id = nas_id;
    pesan := 'lolos';
    begin
      insert into public.transaksi_tabungan (id_nasabah, jenis_transaksi, nominal, tanggal, petugas)
      values (nas_id, 'Setor', 1000, current_date, 'x');
    exception when raise_exception then
      get stacked diagnostics pesan = message_text;
    end;
    if pesan <> 'nasabah_nonaktif' then
      raise exception 'GAGAL 15: nasabah nonaktif masih bisa bertransaksi (pesan=%)', pesan;
    end if;
    hasil := array_append(hasil, 'OK 15: nasabah nonaktif tidak bisa bertransaksi');
    update public.nasabah set status = 'aktif' where id = nas_id;

    perform 1 from public.profiles;
    hasil := array_append(hasil, 'OK 16: admin bisa membaca profiles');

    -- ===== Petugas (admin tadi diturunkan sementara; semuanya dibatalkan di akhir) =====
    reset role;
    update public.profiles set peran = 'petugas' where id = admin_id;
    perform set_config('request.jwt.claims', json_build_object('sub', admin_id, 'role', 'authenticated')::text, true);
    set local role authenticated;

    delete from public.nasabah where id = nas_id;
    get diagnostics n = row_count;
    if n <> 0 then
      raise exception 'GAGAL 17: petugas bisa menghapus nasabah';
    end if;
    hasil := array_append(hasil, 'OK 17: petugas tidak bisa menghapus nasabah');

    insert into public.nasabah (nama_siswa, kelas) values ('Siswa Uji 2', '9Y');
    insert into public.transaksi_tabungan (id_nasabah, jenis_transaksi, nominal, tanggal, petugas)
    values (nas_id, 'Setor', 2000, current_date, 'x');
    hasil := array_append(hasil, 'OK 18: petugas bisa menambah nasabah dan mencatat transaksi');

    -- ===== Fitur Admin (0003_fitur_admin.sql) =====
    -- Masih sebagai petugas
    select count(*) into n from public.log_aktivitas;
    if n <> 0 then
      raise exception 'GAGAL 19: petugas bisa membaca log aktivitas';
    end if;

    begin
      insert into public.pengumuman (judul, isi) values ('Palsu', 'Petugas tidak boleh');
      raise exception 'GAGAL 20: petugas bisa menambah pengumuman';
    exception when insufficient_privilege then
      hasil := array_append(hasil, 'OK 19-20: petugas tidak bisa membaca log dan tidak bisa menambah pengumuman');
    end;

    begin
      insert into public.target_tabungan (nama, nominal) values ('Palsu', 1000);
      raise exception 'GAGAL 21: petugas bisa menambah target';
    exception when insufficient_privilege then
      hasil := array_append(hasil, 'OK 21: petugas tidak bisa menambah target');
    end;

    -- Admin (peran dikembalikan dulu: uji 17 menurunkannya jadi petugas; dibatalkan juga di akhir)
    reset role;
    update public.profiles set peran = 'admin' where id = admin_id;
    perform set_config('request.jwt.claims', json_build_object('sub', admin_id, 'role', 'authenticated')::text, true);
    set local role authenticated;

    insert into public.pengumuman (judul, isi) values ('Aktif', 'Tampil untuk tamu');
    insert into public.pengumuman (judul, isi, tampil_sampai) values ('Kedaluwarsa', 'Tidak tampil', current_date - 1);
    insert into public.pengumuman (judul, isi, aktif) values ('Dimatikan', 'Tidak tampil', false);
    insert into public.target_tabungan (nama, nominal) values ('Target Sekolah', 50000000);
    hasil := array_append(hasil, 'OK 22: admin menambah pengumuman dan target sekolah');

    begin
      insert into public.target_tabungan (nama, nominal) values ('Target Kedua', 1);
      raise exception 'GAGAL 23: target sekolah bisa lebih dari satu';
    exception when unique_violation then
      hasil := array_append(hasil, 'OK 23: target sekolah hanya boleh satu');
    end;

    select count(*) into n from public.log_aktivitas where nama_pengguna = nama_adm and objek in ('transaksi', 'nasabah', 'pengumuman', 'target');
    if n < 4 then
      raise exception 'GAGAL 24: log aktivitas tidak tercatat otomatis (hanya % baris)', n;
    end if;
    hasil := array_append(hasil, 'OK 24: log aktivitas tercatat otomatis atas nama pengguna');

    begin
      update public.log_aktivitas set rincian = 'dipalsukan';
      raise exception 'GAGAL 25: log bisa diubah';
    exception when insufficient_privilege then null;
    end;
    begin
      delete from public.log_aktivitas;
      raise exception 'GAGAL 26: log bisa dihapus';
    exception when insufficient_privilege then null;
    end;
    begin
      insert into public.log_aktivitas (nama_pengguna, aksi, objek) values ('Palsu', 'x', 'x');
      raise exception 'GAGAL 27: log bisa ditulis langsung dari klien';
    exception when insufficient_privilege then
      hasil := array_append(hasil, 'OK 25-27: log tidak bisa diubah, dihapus, atau ditulis langsung (bahkan oleh admin)');
    end;

    -- Tamu
    reset role;
    set local role anon;

    begin
      perform 1 from public.pengumuman limit 1;
      raise exception 'GAGAL 28: tamu bisa membaca tabel pengumuman';
    exception when insufficient_privilege then null;
    end;
    begin
      perform 1 from public.log_aktivitas limit 1;
      raise exception 'GAGAL 29: tamu bisa membaca log';
    exception when insufficient_privilege then null;
    end;

    select count(*) into n from public.v_pengumuman_publik;
    if n <> 1 then
      raise exception 'GAGAL 30: tampilan pengumuman publik memuat % baris, seharusnya 1 (yang aktif dan belum kedaluwarsa)', n;
    end if;
    select count(*) into n from public.v_target_sekolah where nominal = 50000000;
    if n <> 1 then
      raise exception 'GAGAL 31: target sekolah tidak terbaca tamu';
    end if;
    hasil := array_append(hasil, 'OK 28-31: tamu hanya melihat pengumuman yang tayang dan target sekolah, bukan tabel/log');

    reset role;
    hasil := array_append(hasil, 'SEMUA PEMERIKSAAN LOLOS. Semua data uji sudah dibatalkan.');
    raise exception 'selesai' using errcode = 'P0099';
  exception
    when sqlstate 'P0099' then
      null; -- sinyal selesai: perubahan data dalam blok ini sudah dibatalkan
    when others then
      get stacked diagnostics pesan = message_text, kode = returned_sqlstate;
      hasil := array_append(
        hasil,
        case when pesan like 'GAGAL%' then pesan
             else 'GAGAL (galat tak terduga): ' || pesan || ' [' || kode || ']' end
      );
  end;

  foreach baris in array hasil loop
    return next baris;
  end loop;
  return;
end
$uji$;

select * from pg_temp.uji_keamanan_gosave();
