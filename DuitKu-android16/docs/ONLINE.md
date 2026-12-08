# Menaruh DuitKu di internet

DuitKu hanya terdiri dari file statis, jadi cukup di-hosting sebagai situs statis. Tidak ada server
atau database yang perlu disiapkan. Syarat dan batas gratis tiap layanan bisa berubah, cek halaman resminya.

PWA (pemasangan ke layar utama dan mode offline) hanya bekerja lewat **HTTPS**. Semua layanan di bawah
sudah menyediakan HTTPS otomatis.

## Netlify (paling cepat)
1. Buka netlify.com/drop.
2. Seret folder `duitku` ke halaman itu.
3. Link langsung jadi. File `_headers` sudah disiapkan agar `sw.js` tidak tersimpan lama di cache.

## GitHub Pages
1. Buat repository baru dan unggah seluruh isi folder.
2. Settings, Pages, pilih branch `main` dan folder `/ (root)`.
3. File `.nojekyll` sudah ada supaya semua file ditayangkan apa adanya.

## Cloudflare Pages / Vercel
Hubungkan repository, biarkan perintah build kosong, dan isi folder output dengan `/` (root).

## Setelah online
- Buka link di Chrome Android. Di menu Laporan akan muncul kartu **Pasang aplikasi**.
- Kalau kamu mengubah file aplikasi, naikkan `VERSION` di `sw.js` (misalnya `duitku-v2`) supaya
  pengguna mendapat versi baru.
- Untuk akun online, Masuk dengan Google, dan sinkronisasi antar perangkat, ikuti `docs/LOGIN-GOOGLE.md` (Firebase). Tanpa itu aplikasi berjalan dalam mode lokal.
