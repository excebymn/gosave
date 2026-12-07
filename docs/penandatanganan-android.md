# Menandatangani APK dengan kunci sendiri

## Kenapa perlu

Setiap APK harus bertanda tangan. Selama kunci belum diatur, workflow rilis memakai **kunci debug yang dibuat baru di
setiap rilis**. Akibatnya:

- APK versi baru **tidak bisa memperbarui** versi lama di HP. Pemasangan gagal dengan pesan *"Aplikasi tidak terpasang
  karena konflik dengan paket yang sudah ada"*, dan satu-satunya jalan adalah uninstall (data Mode Demo ikut hilang).
- Android dan Play Protect lebih curiga pada APK debug, jadi peringatannya lebih galak.

Dengan kunci sendiri yang tetap, tanda tangannya sama di setiap rilis, jadi pembaruan berjalan mulus, dan APK-nya
adalah APK release biasa.

Ini dilakukan **sekali saja**.

## Langkah 1: buat kunci (di komputermu)

Butuh `keytool` (bagian dari JDK). Di Arch: `sudo pacman -S jdk-openjdk`.

```bash
keytool -genkeypair -v -keystore gosave-release.jks -alias gosave \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -dname "CN=GoSave, OU=Sekolah, O=GoSave, C=ID"
```

Kamu akan diminta membuat kata sandi dua kali (sandi keystore dan sandi kunci). Pakai **kata sandi yang kuat** dan
catat. Bila diminta sandi kunci terpisah, menekan Enter berarti sama dengan sandi keystore.

## Langkah 2: simpan cadangannya, jangan sampai hilang

**Berkas `gosave-release.jks` dan kata sandinya harus disimpan di tempat yang aman** (pengelola kata sandi, atau
penyimpanan terenkripsi) **di luar repo**. Bila hilang, kamu tidak bisa lagi menerbitkan pembaruan yang bisa dipasang di
atas aplikasi yang sudah terpasang, dan semua pengguna harus uninstall dulu.

`.gitignore` sudah menolak `*.jks`, `*.keystore`, dan `keystore.b64`. Jangan pernah mengubahnya.

## Langkah 3: pasang ke GitHub sebagai *Secrets*

Ubah berkasnya menjadi teks:

```bash
base64 -w0 gosave-release.jks > keystore.b64
```

Di GitHub: repo, **Settings, Secrets and variables, Actions, tab Secrets, New repository secret**. Buat empat:

| Nama | Isi |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | seluruh isi `keystore.b64` |
| `ANDROID_KEYSTORE_PASSWORD` | sandi keystore |
| `ANDROID_KEY_ALIAS` | `gosave` |
| `ANDROID_KEY_PASSWORD` | sandi kunci (sama dengan sandi keystore bila tadi menekan Enter) |

Ini **Secrets**, bukan Variables, karena isinya benar-benar rahasia. Setelah selesai, hapus `keystore.b64` dari
komputermu: `rm keystore.b64`.

## Langkah 4: rilis dan periksa

Buat tag baru (misalnya `git tag v1.1.1 && git push origin v1.1.1`), atau jalankan workflow Release lewat tombol
**Run workflow**. Setelah job `android` selesai, buka ringkasan job-nya. Harus tertulis:

> **APK ditandatangani dengan kunci sendiri**

Bila tertulis "tanda tangan DEBUG", langkah penandatanganan gagal dan APK debug yang dipakai. Rilis tidak terhenti, tetapi
APK-nya belum stabil. Buka log langkah "Tandatangani APK dengan kunci sendiri" untuk melihat sebabnya, dan kirim ke
pengembang.

## Pemasangan pertama setelah ini

APK bertanda tangan baru ini berbeda dari APK debug yang mungkin sudah terpasang di HP-mu, jadi **pemasangan pertama
tetap perlu uninstall versi lama** (cadangkan data Mode Demo dulu lewat Pengaturan, **Salin cadangan**). Setelah itu,
semua rilis berikutnya bisa dipasang langsung di atas yang lama.

## Bila HP Samsung tetap menolak

Penandatanganan menyelesaikan konflik pembaruan, tetapi **Auto Blocker** Samsung memblokir pemasangan dari luar toko
aplikasi terlepas dari tanda tangan APK. Matikan sementara di Pengaturan, Keamanan dan privasi, Auto Blocker. Nama menu
bisa sedikit berbeda antar versi One UI. Bila itu tetap merepotkan, versi web bisa dipasang sebagai aplikasi lewat
Chrome ("Instal aplikasi") tanpa APK sama sekali.
