# Rancangan data (ERD)

Bentuk data sama di Mode Demo (IndexedDB lewat Dexie) dan Mode Online (Postgres di Supabase): nama tabel dan kolomnya
identik, sehingga `LocalRepo` dan `SupabaseRepo` mengembalikan bentuk yang sama ke seluruh halaman.

```mermaid
erDiagram
    AUTH_USERS ||--o| PROFILES : "punya peran"
    AUTH_USERS |o--o{ TRANSAKSI_TABUNGAN : "mencatat"
    NASABAH ||--o{ TRANSAKSI_TABUNGAN : "memiliki"

    AUTH_USERS {
        uuid id PK "dikelola Supabase Auth"
    }
    PROFILES {
        uuid id PK, FK
        text peran "admin atau petugas"
        text nama
    }
    NASABAH {
        uuid id PK
        varchar no_rekening UK "REK-0001, dibuat database"
        varchar nama_siswa
        varchar kelas
        varchar status "aktif atau nonaktif"
        timestamptz created_at
        timestamptz updated_at
    }
    TRANSAKSI_TABUNGAN {
        uuid id PK
        uuid id_nasabah FK
        enum jenis_transaksi "Setor atau Tarik"
        integer nominal "lebih dari 0"
        date tanggal
        varchar petugas "diisi database"
        uuid id_petugas FK "diisi database"
        text keterangan
        timestamptz created_at
    }
```

Gambar yang sama ada di [`erd.png`](erd.png) untuk aplikasi yang tidak menampilkan Mermaid.

`AUTH_USERS` adalah tabel akun bawaan Supabase Auth, bukan tabel buatan kita. Mode Demo tidak memiliki `profiles`
dan `auth.users`: perannya hanya pilihan di layar.

## Aturan yang melekat pada data

| Aturan | Ditegakkan oleh |
|---|---|
| Saldo **tidak disimpan**, selalu dihitung: setoran dikurangi penarikan | `hitungSaldo` di `shared`, dan di database lewat trigger |
| Penarikan tidak boleh melebihi saldo | Trigger `transaksi_sebelum_simpan` (Online), `LocalRepo` (Demo), keduanya memakai pesan yang sama |
| Dua penarikan yang tiba bersamaan tidak boleh sama-sama lolos | Baris nasabah dikunci (`for update`) di trigger |
| Nasabah nonaktif tidak bisa bertransaksi | Trigger dan `LocalRepo` |
| Nasabah yang sudah punya transaksi tidak bisa dihapus | Kunci asing (Online), pemeriksaan di `LocalRepo` (Demo). Nonaktifkan saja |
| Transaksi tidak bisa diubah atau dihapus | Tidak ada izin UPDATE dan DELETE untuk pengguna API. Koreksi dilakukan dengan transaksi baru |
| Nama petugas tidak bisa dipalsukan | Trigger mengisi `petugas` dan `id_petugas` dari akun yang login |
| No. rekening unik dan otomatis | Kolom `unique` dan sequence di database (Online), `buatNoRekening` (Demo) |

## Tampilan untuk Tamu (hanya Mode Online)

Tamu tidak punya akses ke tabel. Mereka hanya membaca tiga tampilan:

| Tampilan | Isi | Yang sengaja dibuang |
|---|---|---|
| `v_nasabah_publik` | id, nama, kelas, no. rekening disamarkan (`••••001`), saldo | Nasabah nonaktif, tanggal dibuat |
| `v_transaksi_publik` | transaksi milik nasabah aktif | `id_petugas`, `keterangan` |
| `v_ringkasan_publik` | total setoran, total penarikan, saldo mengendap | Semua yang bersifat pribadi |

## Hak akses per peran

| Aksi | Admin | Petugas | Tamu |
|---|:-:|:-:|:-:|
| Melihat nasabah, saldo, dan riwayat | ✓ | ✓ | ✓ |
| Melihat no. rekening lengkap | ✓ | ✓ |  |
| Menambah dan mengubah nasabah | ✓ | ✓ |  |
| Mencatat setor dan tarik | ✓ | ✓ |  |
| Menghapus nasabah | ✓ |  |  |
| Mengelola data demo (isi contoh, impor, reset) | ✓ (hanya Mode Demo) |  |  |

Tabel ini dikunci oleh tes di `packages/shared/src/shared.test.ts`, dan di Mode Online ditegakkan lagi oleh
kebijakan RLS di `supabase/0002_keamanan.sql`, yang diuji oleh `supabase/uji-keamanan.sql`.
