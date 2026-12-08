# Membuat APK Android 16 dari DuitKu

Proyek sudah disiapkan untuk **Android 16 (API 36)** memakai Capacitor 8 (minSdk 24, jadi tetap jalan
di Android 7 ke atas). Layout sudah memakai `safe-area-inset`, sehingga tampilan edge-to-edge Android 15/16 aman.

> Catatan jujur: langkah ini belum diuji di perangkat sungguhan. Build dibuat di komputer/cloud lain
> karena butuh Android SDK.

## Jalur 1: GitHub Actions (tanpa install apa pun di komputer)
1. Buat repositori GitHub (boleh privat), unggah seluruh isi folder ini.
2. Buka tab **Actions**, pilih **Build APK Android 16**, klik **Run workflow**.
3. Tunggu sekitar 5-10 menit, lalu unduh **DuitKu-android16-debug-apk** dari bagian Artifacts
   (isinya zip berisi `app-debug.apk`).
4. Kirim `app-debug.apk` ke HP, buka, izinkan "Pasang dari sumber ini". Selesai.

## Jalur 2: Build di komputer sendiri
Syarat: Node.js 22+, JDK 21, Android SDK (paling mudah lewat Android Studio Otter 2025.2.1 atau lebih baru,
pasang platform "Android 16 / API 36").

```bash
npm install
npm run android:apk
```
Hasil: `android/app/build/outputs/apk/debug/app-debug.apk`.

Atau buka di Android Studio: `npm run android:setup` lalu `npm run cap:open`, kemudian
Build > Build APK(s).

## Rilis ke Play Store
APK debug cukup untuk dipakai pribadi. Untuk Play Store buat AAB bertanda tangan di Android Studio
(Build > Generate Signed Bundle / APK). Simpan keystore dengan aman; jika hilang, aplikasi tidak bisa diperbarui.

## Catatan
- Ekspor Excel/cadangan memakai plugin Filesystem + Share (sudah ada di `package.json`), file muncul lewat menu berbagi Android.
- Font dimuat dari Google Fonts (perlu internet); fitur lain jalan offline.
- Sinkronisasi online tidak aktif di APK.
- Android 16 mengabaikan kunci orientasi di layar besar (tablet/lipat); di HP tidak berpengaruh.
