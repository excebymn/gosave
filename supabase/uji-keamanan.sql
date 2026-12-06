-- Uji otomatis untuk hak akses dan aturan bisnis di database.
-- Jalankan SETELAH 0001, 0002, dan pengguna.sql (butuh minimal satu admin).
--
-- Skrip ini berupa satu blok yang sengaja berakhir dengan galat, supaya SEMUA perubahannya dibatalkan.
-- Cara membaca hasil:
--   * Jika berhasil, kamu melihat galat "UJI SELESAI ..." yang berisi daftar baris OK. Itu hasil yang diharapkan.
--   * Jika ada yang salah, galatnya berbunyi "GAGAL <nomor>: ...". Kirim teks itu ke pengembang.
do $uji$
declare
  admin_id uuid;
  nas_id   uuid;
  n        integer;
  pesan    text;
  detail   text;
  hasil    text := '';
  nama_adm text;
begin
  select p.id, p.nama into admin_id, nama_adm from public.profiles p where p.peran = 'admin' limit 1;
  if admin_id is null then
    raise exception 'Belum ada admin. Jalankan pengguna.sql dulu.';
  end if;

  -- ===== Tamu (anon) =====
  set local role anon;

  begin
    perform 1 from public.nasabah limit 1;
    raise exception 'GAGAL 1: tamu bisa membaca tabel nasabah';
  exception when insufficient_privilege then
    hasil := hasil || E'OK 1: tamu ditolak membaca tabel nasabah\n';
  end;

  begin
    perform 1 from public.transaksi_tabungan limit 1;
    raise exception 'GAGAL 2: tamu bisa membaca tabel transaksi_tabungan';
  exception when insufficient_privilege then
    hasil := hasil || E'OK 2: tamu ditolak membaca tabel transaksi_tabungan\n';
  end;

  begin
    perform 1 from public.profiles limit 1;
    raise exception 'GAGAL 3: tamu bisa membaca tabel profiles';
  exception when insufficient_privilege then
    hasil := hasil || E'OK 3: tamu ditolak membaca tabel profiles\n';
  end;

  perform 1 from public.v_nasabah_publik limit 1;
  perform 1 from public.v_transaksi_publik limit 1;
  perform 1 from public.v_ringkasan_publik;
  hasil := hasil || E'OK 4: tamu bisa membaca tiga tampilan publik\n';

  begin
    insert into public.nasabah (nama_siswa, kelas) values ('Penyusup', '1A');
    raise exception 'GAGAL 5: tamu bisa menambah nasabah';
  exception when insufficient_privilege then
    hasil := hasil || E'OK 5: tamu ditolak menambah nasabah\n';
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
    hasil := hasil || E'OK 6-7: akun tanpa peran tidak melihat dan tidak bisa menambah nasabah\n';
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
  hasil := hasil || E'OK 8: admin menambah nasabah, no. rekening otomatis terbentuk\n';

  insert into public.transaksi_tabungan (id_nasabah, jenis_transaksi, nominal, tanggal, petugas)
  values (nas_id, 'Setor', 10000, current_date, 'Nama Palsu');

  select count(*) into n from public.transaksi_tabungan
  where id_nasabah = nas_id and petugas = nama_adm and id_petugas = admin_id;
  if n <> 1 then
    raise exception 'GAGAL 9: nama petugas masih bisa dipalsukan oleh klien';
  end if;
  hasil := hasil || E'OK 9: nama dan id petugas diisi dari akun yang login\n';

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
  hasil := hasil || E'OK 10: penarikan melebihi saldo ditolak, saldo saat ini ikut dilaporkan\n';

  insert into public.transaksi_tabungan (id_nasabah, jenis_transaksi, nominal, tanggal, petugas)
  values (nas_id, 'Tarik', 10000, current_date, 'x');
  hasil := hasil || E'OK 11: penarikan sebesar saldo diterima\n';

  begin
    update public.transaksi_tabungan set nominal = 1 where id_nasabah = nas_id;
    raise exception 'GAGAL 12: transaksi bisa diubah';
  exception when insufficient_privilege then
    hasil := hasil || E'OK 12: transaksi tidak bisa diubah\n';
  end;

  begin
    delete from public.transaksi_tabungan where id_nasabah = nas_id;
    raise exception 'GAGAL 13: transaksi bisa dihapus';
  exception when insufficient_privilege then
    hasil := hasil || E'OK 13: transaksi tidak bisa dihapus\n';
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
  hasil := hasil || E'OK 14: nasabah yang sudah punya transaksi tidak bisa dihapus\n';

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
  hasil := hasil || E'OK 15: nasabah nonaktif tidak bisa bertransaksi\n';
  update public.nasabah set status = 'aktif' where id = nas_id;

  perform 1 from public.profiles;  -- admin boleh membaca profiles
  hasil := hasil || E'OK 16: admin bisa membaca profiles\n';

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
  hasil := hasil || E'OK 17: petugas tidak bisa menghapus nasabah\n';

  insert into public.nasabah (nama_siswa, kelas) values ('Siswa Uji 2', '9Y');
  insert into public.transaksi_tabungan (id_nasabah, jenis_transaksi, nominal, tanggal, petugas)
  values (nas_id, 'Setor', 2000, current_date, 'x');
  hasil := hasil || E'OK 18: petugas bisa menambah nasabah dan mencatat transaksi\n';

  reset role;
  raise exception E'UJI SELESAI. Semua pemeriksaan lolos, dan semua data uji sudah dibatalkan:\n%', hasil;
end
$uji$;
