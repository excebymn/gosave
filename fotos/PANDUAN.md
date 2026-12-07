# Foto untuk efek halftone

Taruh foto asli di folder ini, lalu jalankan `npm run halftone` dari akar proyek.

Nama berkas menentukan di mana foto dipakai (lihat tabel di `BRAND.md`):
`pilih-mode`, `hero-tamu`, `sukses`, `kosong`, `admin-dashboard`, `unduh`.
Contoh: `fotos/hero-tamu.jpg` menghasilkan `hero-tamu-tamu.webp`, `hero-tamu-petugas.webp`, dan `hero-tamu-admin.webp`.

Yang membuat hasilnya bagus:
- Lebar minimal 1200 px. Subjek jelas dan besar.
- Latar polos terang. Bagian yang putih tidak diberi titik, jadi foto tampak "terpotong" mengikuti subjeknya.
  Kalau latarnya ramai, hapus latar dulu dan simpan sebagai PNG transparan.
- Pencahayaan cukup kontras. Foto yang pucat bisa diatur dengan `--kontras=1.5`.

Foto orang: pastikan ada izin pemakaian, terutama kalau yang difoto siswa.
