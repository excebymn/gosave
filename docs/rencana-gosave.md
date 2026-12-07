# Rencana Proyek: Bank Mini Sekolah

Dokumen ini merangkum seluruh hasil perencanaan. Prinsip utama: **fungsional dulu, tampilan sederhana**. Poles visual dikerjakan setelah semua fitur berjalan.

---

## 1. Ringkasan Soal

Aplikasi pencatatan tabungan siswa pada unit layanan perbankan sekolah.

- **Tabel master `nasabah`**: `id` (PK), `no_rekening` (Varchar), `nama_siswa` (Varchar), `kelas` (Varchar).
- **Tabel `transaksi_tabungan`**: `id` (PK), `id_nasabah` (FK), `jenis_transaksi` (Enum: Setor/Tarik), `nominal` (Integer), `tanggal` (Date), `petugas` (Varchar).
- **Kalkulasi wajib**: Total Setoran, Total Penarikan, Total Saldo Mengendap (Total Setor dikurangi Total Tarik).

Kedua tabel dipertahankan persis sesuai soal. Kolom tambahan hanya untuk nilai lebih.

---

## 2. Keputusan Utama

| Aspek | Keputusan |
|---|---|
| Frontend | Vue 3 + Vite + TypeScript + Pinia + Vue Router + Tailwind |
| Satu codebase untuk | Web (PWA), Android (APK via Capacitor), Desktop (Electron) |
| Backend online | Supabase (Postgres, Auth, RLS). Tanpa server sendiri |
| Penyimpanan lokal | IndexedDB via Dexie, untuk Mode Demo |
| Hosting web | Vercel (deploy otomatis dari branch `main`) |
| Distribusi APK dan desktop | GitHub Releases, dibangun dengan GitHub Actions |
| Tampilan awal | Sederhana dan fungsional, poles visual ditunda |

---

## 3. Dua Mode Aplikasi

### Mode Online
- Data di Supabase (database pusat, bisa diakses banyak perangkat).
- Admin dan petugas login dengan akun Supabase Auth (email + password).
- Tamu (tanpa login) hanya bisa membaca lewat view publik.
- Membutuhkan internet.

### Mode Demo (offline)
- Data di IndexedDB pada perangkat (`bankmini_demo`), tidak perlu akun maupun internet.
- Pengguna memilih peran (Admin, Petugas, Tamu) dengan satu tap. Ini hanya simulasi, datanya lokal.
- Banner permanen: "MODE DEMO: data hanya ada di perangkat ini".
- Tersedia tombol reset dan isi data contoh, serta ekspor/impor JSON untuk cadangan.
- Tidak pernah memegang token Supabase, sehingga tidak bisa menyentuh data online.

### Pemilih Mode dan Halaman Gagal Koneksi
Saat aplikasi dibuka (mode online):
1. Jika `VITE_SUPABASE_URL` belum diisi, langsung masuk Mode Demo.
2. Jika diisi, coba hubungi Supabase dengan batas waktu sekitar 5 detik.
3. Jika berhasil, masuk Mode Online.
4. Jika gagal, tampilkan halaman **"Tidak bisa menghubungi server"** dengan pilihan:
   - **Coba lagi** (manual, tidak otomatis berulang)
   - **Lanjut ke Mode Demo**

Pesan teknis (URL, kode error) tidak ditampilkan ke pengguna, cukup dicatat di konsol.

Contoh teks:
> **Tidak bisa menghubungi server**
> Aplikasi tidak dapat terhubung ke database online saat ini. Kamu bisa mencoba lagi, atau lanjut menggunakan **Mode Demo (offline)**. Data di Mode Demo hanya tersimpan di perangkat ini.

Mode Demo juga bisa dipilih manual dari pengaturan.

---

## 4. Peran dan Hak Akses

| Aksi | Admin | Petugas | Tamu (tanpa login) |
|---|---|---|---|
| Login | Ya | Ya | Tidak |
| Lihat data nasabah | Semua | Semua | Daftar, saldo, dan riwayat transaksi (nomor rekening disamarkan) |
| Tambah dan ubah nasabah | Ya | Ya | Tidak |
| Hapus nasabah | Ya | Tidak | Tidak |
| Input setor/tarik | Ya | Ya | Tidak |
| Kelola pengguna | Ya | Tidak | Tidak |
| Tinjau transaksi ditolak | Ya | Tidak | Tidak |

**Catatan:** Tamu tidak mendapat kolom internal seperti `id_petugas` dan `keterangan`.

### Penegakan hak akses
- **Mode Online**: dijaga **RLS di database**, bukan hanya di tampilan. Tombol yang disembunyikan di UI tidak cukup, karena API bisa dipanggil langsung.
- **Mode Demo**: dijaga oleh fungsi `can(peran, aksi)` di `packages/shared`, cukup untuk simulasi lokal.

---

## 5. Rancangan Data

### Tabel sesuai soal (dengan penyesuaian)

```sql
create type jenis_transaksi_enum as enum ('Setor','Tarik');

create table nasabah (
  id uuid primary key default gen_random_uuid(),
  no_rekening varchar(20) not null unique,
  nama_siswa varchar(100) not null,
  kelas varchar(20) not null,
  status varchar(10) not null default 'aktif',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table transaksi_tabungan (
  id uuid primary key default gen_random_uuid(),
  id_nasabah uuid not null references nasabah(id),
  jenis_transaksi jenis_transaksi_enum not null,
  nominal integer not null check (nominal > 0),
  tanggal date not null,
  petugas varchar(100) not null,
  id_petugas uuid references auth.users(id),
  keterangan text,
  created_at timestamptz not null default now()
);

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  peran text not null check (peran in ('admin','petugas')),
  nama text not null
);
```

### Prinsip data
- **ID UUID** dibuat di perangkat maupun server, bentuk data lokal dan di Supabase identik.
- **Nama kolom snake_case** sama persis dengan soal.
- **Saldo tidak disimpan**, selalu dihitung dari transaksi.
- **Transaksi append-only**: koreksi dilakukan dengan transaksi pembalik, bukan edit atau hapus. Ini opsional, dilakukan jika waktu cukup.
- **Penarikan divalidasi** di Mode Demo oleh logika bersama, dan di Mode Online oleh trigger database.
- **Hapus nasabah** hanya boleh jika belum punya transaksi (atau memakai soft delete lewat `status`).

### Rumus kalkulasi

```sql
select
  sum(case when jenis_transaksi='Setor' then nominal else 0 end) as total_setor,
  sum(case when jenis_transaksi='Tarik' then nominal else 0 end) as total_tarik,
  sum(case when jenis_transaksi='Setor' then nominal else -nominal end) as saldo_mengendap
from transaksi_tabungan;
```

### View publik untuk tamu (Mode Online)

```sql
create view v_nasabah_publik as
select n.id, n.nama_siswa, n.kelas,
       '••••' || right(n.no_rekening, 3) as no_rekening_samar,
       coalesce(sum(case t.jenis_transaksi when 'Setor' then t.nominal else -t.nominal end),0) as saldo
from nasabah n left join transaksi_tabungan t on t.id_nasabah = n.id
where n.status = 'aktif'
group by n.id, n.nama_siswa, n.kelas, n.no_rekening;

create view v_transaksi_publik as
select t.id, t.id_nasabah, n.nama_siswa, t.jenis_transaksi,
       t.nominal, t.tanggal, t.petugas
from transaksi_tabungan t join nasabah n on n.id = t.id_nasabah;

create view v_ringkasan_publik as
select
  coalesce(sum(nominal) filter (where jenis_transaksi='Setor'),0) as total_setor,
  coalesce(sum(nominal) filter (where jenis_transaksi='Tarik'),0) as total_tarik,
  coalesce(sum(nominal) filter (where jenis_transaksi='Setor'),0)
   - coalesce(sum(nominal) filter (where jenis_transaksi='Tarik'),0) as saldo_mengendap
from transaksi_tabungan;

revoke all on nasabah, transaksi_tabungan from anon;
grant select on v_nasabah_publik, v_transaksi_publik, v_ringkasan_publik to anon;
```

### Pertimbangan privasi
Data siswa (nama, kelas, saldo) bersifat sensitif dan sebagian anak di bawah umur. Karena itu nomor rekening disamarkan untuk tamu, dan kolom internal tidak ditampilkan. Ini bisa dijelaskan di README sebagai pertimbangan privasi.

---

## 6. Arsitektur Kode

Semua halaman membaca data lewat satu antarmuka, sehingga halaman tidak perlu tahu sumber datanya.

```ts
interface BankRepo {
  listNasabah(q?: string): Promise<Nasabah[]>
  saveNasabah(n: NasabahInput): Promise<Nasabah>
  deleteNasabah(id: string): Promise<void>
  listTransaksi(filter: FilterTransaksi): Promise<Transaksi[]>
  addTransaksi(t: TransaksiInput): Promise<Transaksi>
  mutasi(idNasabah: string): Promise<Transaksi[]>
  ringkasan(): Promise<{ setor: number; tarik: number; saldo: number }>
}
// LocalRepo     → Dexie (Mode Demo)        ← dibuat lebih dulu
// SupabaseRepo  → Supabase (Mode Online)   ← ditambahkan kemudian
```

### Logika bersama (`packages/shared`)
- Hitung saldo dan ringkasan dari daftar transaksi.
- Validasi penarikan (tidak boleh melebihi saldo).
- Validasi input (wajib diisi, nominal lebih dari 0, no. rekening unik).
- Fungsi `can(peran, aksi)` untuk hak akses.
- Skema validasi dengan Zod.

Karena logika ini dipakai kedua mode, aturan di Mode Demo identik dengan Mode Online. Tes otomatis bisa dijalankan terhadap kedua implementasi sekaligus.

### Struktur monorepo

```
bank-mini/
├─ apps/
│  ├─ client/                  # Vue 3 + Vite + TS + Tailwind + Pinia + Router
│  │  ├─ src/
│  │  │  ├─ views/             # halaman
│  │  │  ├─ repo/              # BankRepo, LocalRepo, SupabaseRepo
│  │  │  ├─ db/                # skema Dexie
│  │  │  ├─ stores/            # Pinia (sesi, mode, peran)
│  │  │  ├─ config/            # downloads.ts
│  │  │  └─ router.ts
│  │  ├─ public/               # ikon, manifest PWA
│  │  ├─ android/              # dibuat Capacitor (npx cap add android)
│  │  └─ vercel.json           # rewrite SPA
│  └─ desktop/                 # Electron: main.js + konfigurasi electron-builder
├─ packages/
│  └─ shared/                  # tipe, Zod, hitung saldo, can(peran, aksi)
├─ supabase/                   # migrasi SQL, RLS, view publik, seed
├─ .github/workflows/
│  ├─ ci.yml                   # tes dan type-check setiap push
│  └─ release.yml              # build APK dan desktop saat tag v*
├─ package.json                # npm workspaces
└─ README.md
```

---

## 7. Halaman dan Fitur

| Halaman | Isi minimal |
|---|---|
| `/` | Pilih mode (Demo / Online). Di Mode Demo, pilih peran |
| `/tidak-terhubung` | Halaman "Tidak bisa menghubungi server" (Hari 5) |
| `/login` | Login admin dan petugas (Hari 5) |
| `/dashboard` | Tiga kartu total (Setor, Tarik, Saldo Mengendap), tabel transaksi terbaru |
| `/nasabah` | Tabel nasabah, form tambah dan ubah, hapus dengan konfirmasi, pencarian, saldo per nasabah |
| `/nasabah/:id` | Detail nasabah dan mutasi transaksinya |
| `/transaksi` | Form setor/tarik, tabel riwayat, filter jenis, nasabah, dan tanggal, subtotal sesuai filter |
| `/unduh` | Empat tombol unduh, versi terbaru, tautan halaman Releases |
| `/pengaturan` | Reset data demo, isi data contoh, ekspor/impor JSON, ganti peran, pilih mode |

### Validasi dan aturan bisnis
- No. rekening dibuat otomatis (`REK-0001`, dst.), unik, dan bisa diubah manual.
- Penarikan ditolak jika nominal melebihi saldo, dengan pesan yang menyebut saldo saat ini.
- Nasabah yang sudah punya transaksi tidak bisa dihapus.
- Hapus memakai konfirmasi dua langkah (tombol berubah menjadi "Yakin?").
- Nominal wajib lebih dari 0.

### Yang belum dipoles (ditunda)
Animasi, grafik yang rapi, ikon kustom, tema warna, dan tampilan mobile yang detail. Layout tetap responsif dasar.

### Fitur bonus (jika waktu cukup)
- Grafik setor vs tarik per bulan
- Ekspor laporan PDF atau Excel
- Log audit (siapa mengubah apa)
- Transaksi pembalik
- Unggah data demo ke online (khusus admin)

---

## 8. Deploy dan Distribusi

### Web di Vercel
1. Hubungkan repo GitHub ke Vercel, *Root Directory* `apps/client`.
2. Framework Vite, build `npm run build`, output `dist`.
3. Environment variables: `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`. Boleh dikosongkan sampai Supabase siap, aplikasi otomatis masuk Mode Demo.
4. Setiap push ke `main` di-deploy otomatis. Pull request mendapat preview URL.

Rewrite SPA di `vercel.json`:
```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

**Aturan keamanan:** anon key boleh ada di frontend karena dijaga RLS. `service_role` tidak boleh masuk ke Vercel atau kode aplikasi.

### APK dan desktop di GitHub Releases

Nama file dibuat tetap agar link `releases/latest/download/...` selalu valid:

| Platform | Nama file di Release |
|---|---|
| Android | `bank-mini-android.apk` |
| Windows | `bank-mini-windows.exe` |
| macOS | `bank-mini-mac.dmg` |
| Linux | `bank-mini-linux.AppImage` |

Konstanta di web (`src/config/downloads.ts`):
```ts
const REPO = 'USERNAME/bank-mini'
const base = `https://github.com/${REPO}/releases/latest/download`

export const DOWNLOADS = {
  android: `${base}/bank-mini-android.apk`,
  windows: `${base}/bank-mini-windows.exe`,
  mac:     `${base}/bank-mini-mac.dmg`,
  linux:   `${base}/bank-mini-linux.AppImage`,
}
export const RELEASES_PAGE = `https://github.com/${REPO}/releases`
```

Halaman `/unduh`:
- Empat tombol, dengan tombol sesuai platform pengguna disorot (deteksi sederhana dari `navigator.userAgent`). Semua tombol tetap terlihat.
- Versi terbaru diambil dari `https://api.github.com/repos/USERNAME/bank-mini/releases/latest`. Jika gagal, halaman tetap menampilkan tombol.

### Pipeline rilis (`release.yml`)
Dipicu saat tag `v*` dibuat (misalnya `git tag v1.0.0 && git push --tags`):
- `android`: ubuntu, setup Java dan Android SDK, `npx cap sync`, `gradlew assembleRelease`, ganti nama ke `bank-mini-android.apk`
- `windows`: windows-latest, `electron-builder --win`
- `mac`: macos-latest, `electron-builder --mac`
- `linux`: ubuntu-latest, `electron-builder --linux`
- `publish`: setelah semua job selesai, unggah keempat file dengan `softprops/action-gh-release`

Di `electron-builder`, nama file diatur dengan `artifactName`, misalnya `"bank-mini-windows.${ext}"`.

### Catatan keamanan rilis
- **APK** belum ditandatangani, pengguna perlu mengizinkan instal dari sumber tidak dikenal. Penandatanganan bisa ditambahkan nanti dengan *secret* GitHub.
- **Windows** akan memunculkan peringatan SmartScreen. Dijelaskan di halaman unduh.
- **macOS** perlu klik kanan lalu *Open* pada pertama kali.

---

## 9. Jadwal Kerja (7 hari termasuk cadangan)

| Hari | Fokus | Hasil yang bisa dicek |
|---|---|---|
| **1** | Monorepo, Vite + Vue + TS + Tailwind + Pinia + Router, `shared`, skema Dexie, `BankRepo` + `LocalRepo`. Deploy kosong ke Vercel, uji build APK dan Electron dari kode kosong, pipeline `release.yml` pertama dengan tag uji | Web online di Vercel, satu APK dan satu installer uji di Releases |
| **2** | Nasabah (CRUD), transaksi setor/tarik, tiga total, validasi saldo, pemilih peran | Fitur inti soal jalan di Mode Demo |
| **3** | Dashboard, filter, mutasi per nasabah, halaman `/unduh` dengan versi dari API, pengaturan demo (reset, isi contoh, ekspor/impor) | Semua halaman terhubung |
| **4** | PWA (manifest, ikon, service worker), rilis v1.0, uji APK di HP, uji installer di laptop | **Checkpoint: versi lengkap siap dikumpulkan** |
| **5** | Supabase: skema, trigger saldo, view publik, RLS, `SupabaseRepo`, login admin/petugas, halaman "tidak bisa menghubungi server", pemilih Mode Online/Demo | Mode online berjalan |
| **6** | Tes (logika saldo dan `can`), README, ERD, rilis v1.1, latihan demo | Dokumentasi dan tes lengkap |
| **7** | Cadangan dan perbaikan | |

**Alasan Hari 1 mencakup uji rilis:** bagian yang paling sering gagal adalah build APK dan installer. Jika ketahuan di awal, ada waktu untuk memperbaikinya.

**Titik aman:** di akhir Hari 4 aplikasi sudah lengkap dan bisa dikumpulkan. Hari 5 hanya menambah Supabase di atasnya, tanpa mengubah halaman.

---

## 10. Risiko dan Antisipasi

| Risiko | Antisipasi |
|---|---|
| Setup Android SDK memakan waktu | Dicoba di Hari 1 dengan aplikasi kosong |
| Build macOS di runner GitHub gagal | Build manual di Mac, lalu unggah dengan `gh release upload` |
| Link `latest/download` 404 | Nama aset konsisten, rilis tidak berstatus pre-release |
| Proyek Supabase dijeda karena tidak aktif | Mode Demo tetap jalan, halaman koneksi memberi jalan keluar. Aktifkan lagi sebelum demo |
| Batas API GitHub | Tombol unduh tidak bergantung pada API |
| Waktu mepet | Fitur bonus dipangkas lebih dulu, fitur wajib tidak |

---

## 11. Yang Dibutuhkan dari Pemilik Proyek

1. **Username GitHub dan nama repo** (misalnya `username/bank-mini`), untuk menulis link unduhan.
2. **Repo bersifat publik**, agar link `releases/latest/download` dan API GitHub berjalan tanpa token.
3. **Akun Vercel** yang terhubung ke GitHub.
4. **Konfirmasi cakupan**: apakah Supabase (Mode Online) wajib, atau cukup Mode Demo jika waktu tidak memungkinkan.

---

## 12. Batasan Peran Asisten

- Asisten menulis kode, SQL, dan konfigurasi, tetapi **tidak bisa menjalankan build APK, installer, atau deploy** dari lingkungannya. Pemilik proyek menjalankan perintah di laptopnya.
- Setiap langkah disertai perintah yang tepat untuk dijalankan.

---

## 13. Daftar Keputusan yang Sudah Disepakati

- [x] Vue 3 + Vite + TS + Pinia + Router + Tailwind, satu codebase untuk web, Android, dan desktop
- [x] Supabase sebagai backend online, tanpa server sendiri
- [x] Dua mode: Online dan Demo (offline), dengan pemilih mode dan halaman "tidak bisa menghubungi server"
- [x] Tiga peran: Admin, Petugas, Tamu (tanpa login)
- [x] Tamu melihat daftar nasabah, saldo, dan riwayat transaksi, dengan nomor rekening disamarkan
- [x] Login nasabah ditiadakan
- [x] Offline tanpa sinkronisasi dua arah, Mode Demo berdiri sendiri
- [x] Vercel untuk web, GitHub Releases untuk APK dan desktop
- [x] Tampilan sederhana dan fungsional dulu, poles visual belakangan
- [x] Jadwal 7 hari dengan checkpoint di Hari 4

---

*Dokumen ini hidup dan bisa direvisi. Setiap perubahan keputusan sebaiknya dicatat di bagian 13.*

---

## Catatan revisi (5 Desember 2026)

Keputusan setelah rencana ini ditulis. Bagian di atas belum diubah, jadi bila ada yang berbeda, catatan ini yang berlaku.

| Sebelumnya | Sekarang |
|---|---|
| Nama proyek "Bank Mini", repo `bank-mini` | **GoSave**, repo `excebymn/gosave` |
| `bank-mini-android.apk`, `-windows.exe`, `-mac.dmg`, `-linux.AppImage` | `gosave-android.apk`, `gosave-windows.exe`, `gosave-mac.dmg`, `gosave-linux.AppImage` |
| Database lokal `bankmini_demo` | `gosave_demo` |
| Banner "MODE DEMO: ..." | "Mode demo: ..." (kalimat biasa) |
| Tailwind (versi tidak disebut) | Tailwind v4, token di `packages/shared/src/theme.css` |
| APK rilis "belum ditandatangani", pengguna izinkan instal dari sumber tidak dikenal | APK **debug** (bertanda tangan debug). APK release tanpa tanda tangan tidak bisa dipasang sama sekali. Tanda tangan sendiri bisa menyusul. |
| Hash router tidak disebut | Android dan desktop memakai hash router dan `base: './'` (build `--mode native`); web memakai alamat biasa |
| Struktur `apps/client/src/config/downloads.ts` memakai `USERNAME` | Sudah diisi `excebymn/gosave` |

## Catatan revisi Hari 3

| Topik | Keputusan |
|---|---|
| Data demo (isi contoh, reset, ekspor, impor) | Hanya **Admin** (`demo.kelola`). Fungsinya ada di `repo/demo.ts`, di luar `BankRepo`, karena `SupabaseRepo` tidak boleh punya fungsi ini. |
| Data contoh | Hanya bisa diisi saat data kosong. 8 nasabah, riwayat 12 pekan, selalu sama (benih tetap). Satu nasabah nonaktif dan satu tanpa transaksi, untuk mencoba semua fitur. |
| Impor cadangan | Berkas diperiksa penuh sebelum apa pun dihapus: bentuk, id ganda, no. rekening ganda, transaksi tanpa nasabah, saldo negatif. Impor **mengganti** seluruh data. |
| Ekspor di Android | Unduhan berkas lewat WebView belum dijamin tersimpan. Tersedia "Salin cadangan" sebagai gantinya. Penyimpanan berkas native (plugin Filesystem dan Share) dicatat sebagai pekerjaan lanjutan. |
| Subtotal di `/transaksi` | Dihitung dari seluruh hasil filter, bukan dari 100 baris yang tampil. |
| `/unduh` | Terbuka tanpa memilih peran. Versi terbaru dari API GitHub hanya pelengkap, tombol tidak bergantung padanya. |

## Catatan revisi Hari 4

| Topik | Keputusan |
|---|---|
| PWA | `vite-plugin-pwa` 1.3 (sudah mendukung Vite 8). Hanya aktif di build web; build `--mode native` memakai `disable: true`. |
| Pendaftaran service worker | Manual di `src/pwa.ts` (`injectRegister: false`), tanpa modul virtual, sehingga build native tidak terpengaruh. |
| Pembaruan | Mode `prompt`: pengguna memilih kapan memuat ulang. Pemeriksaan pembaruan tiap jam saat aplikasi dibiarkan terbuka. |
| Offline | Seluruh berkas aplikasi (termasuk font) di-precache. Semua alamat dilayani dari `index.html` saat offline. Panggilan API GitHub di `/unduh` tidak di-cache. |
| Pasang dari browser | Tombol "Pasang GoSave" muncul di `/unduh` dan `/pengaturan` hanya bila browser mengizinkan (`beforeinstallprompt`). |

## Catatan revisi Hari 5

| Topik | Keputusan |
|---|---|
| Berkas SQL | `supabase/0001_skema.sql`, `0002_keamanan.sql`, `pengguna.sql`, `tutup-akses-tamu.sql`, dan `uji-keamanan.sql`. Dijalankan lewat SQL Editor, tanpa CLI. |
| Penegak aturan | Trigger `transaksi_sebelum_simpan` menolak penarikan melebihi saldo (dengan penguncian baris nasabah), nasabah nonaktif, dan mengisi nama dan `id_petugas` dari akun yang login. Kode galat pendek (`saldo_kurang`, `nasabah_nonaktif`, `nasabah_tidak_ada`) diterjemahkan oleh `SupabaseRepo`. |
| Nomor rekening | Dibuat database (sequence), bukan klien, agar tidak bentrok antar perangkat. |
| Transaksi | Append-only: tidak ada izin ubah atau hapus lewat API. `id_petugas` memakai `on delete set null`. |
| Akses | RLS menolak semuanya kecuali yang diizinkan. Akun tanpa baris di `profiles` tidak punya akses. Pendaftaran mandiri harus dimatikan di dashboard. |
| Tamu | Tiga tampilan publik (`v_nasabah_publik`, `v_transaksi_publik`, `v_ringkasan_publik`), hanya nasabah aktif, tanpa `id_petugas` dan `keterangan`. Dapat ditutup dengan `tutup-akses-tamu.sql` dan `VITE_ONLINE_TAMU=false`. |
| Pembacaan data | `SupabaseRepo` membaca semua halaman (bukan hanya 1000 baris pertama), karena saldo dihitung dari seluruh transaksi. |
| Alur awal | Tanpa URL Supabase: langsung Mode Demo. Dengan URL: uji koneksi (5 detik), lalu pilihan mode, atau halaman "Tidak bisa menghubungi server" (coba lagi manual, atau lanjut Demo). Mode dan sesi diingat. |
| Belum dikerjakan | Halaman kelola pengguna, dan log transaksi yang ditolak (izin `transaksi_ditolak.tinjau` sudah ada, tampilannya belum). Pengguna dibuat lewat dashboard Supabase. |

## Catatan revisi Hari 6

| Topik | Keputusan |
|---|---|
| Dokumentasi | `panduan-pengguna.md` (bahasa awam), `erd.md` (diagram Mermaid dan `erd.png`), `uji-manual.md` (daftar centang dengan angka pasti dari data contoh), `skenario-demo.md`. |
| Tes | Tabel hak akses dikunci penuh: 10 aksi dikali 3 peran. Menambah aksi baru memaksa tabel tes diperbarui. |
| Data contoh | Deterministik: 8 nasabah, 77 transaksi, setoran Rp724.000, penarikan Rp237.000, saldo Rp487.000. Dipakai sebagai angka acuan di daftar uji. |
| Rilis v1.1 | Sudah dibuat sebagai `v1.1.0`. Hari 6 tidak mengubah perilaku aplikasi, jadi tidak ada rilis baru. |
| Keterbatasan yang diketahui | Unduh cadangan di Android belum dijamin tersimpan (ada "Salin cadangan"). Belum ada pembaruan langsung antarperangkat. Belum ada halaman kelola pengguna dan log transaksi ditolak. |

## Catatan revisi setelah uji perangkat

| Topik | Keputusan |
|---|---|
| Windows dan macOS tidak bisa diuji manual | `main.js` punya mode `--smoke-test`. Workflow Release menjalankan aplikasi hasil kemasan di runner Windows, macOS, dan Linux, memeriksa bahwa halaman tampil dan IndexedDB berfungsi. Hasilnya lewat kode keluar dan berkas laporan. Tidak menguji installer, SmartScreen, atau Gatekeeper. |
| Menguji tanpa rilis | Workflow Release bisa dijalankan dengan tombol Run workflow. Job `publish` hanya berjalan untuk tag. |
| Konflik pembaruan APK | Kunci debug berganti di setiap rilis CI, jadi APK baru tidak bisa memperbarui yang lama. Penandatanganan dengan kunci tetap (Secrets) ditambahkan, dengan cadangan APK debug bila kunci belum diatur atau langkahnya gagal. Ringkasan job menyebut jenis tanda tangan yang dipakai. |
| Pemasangan di Samsung | Langkah Auto Blocker dan Play Protect dimasukkan ke halaman `/unduh` dan panduan, plus jalan alternatif lewat PWA (Chrome, Instal aplikasi) tanpa APK. |
