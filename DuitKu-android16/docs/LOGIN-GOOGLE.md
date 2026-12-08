# Akun online + Masuk dengan Google (Firebase)

Dengan Firebase, akun dan catatan tersimpan di cloud. Hasilnya:
- Catatan **tidak hilang** setelah keluar lalu masuk lagi, ganti browser, ganti HP, atau bersihkan data browser.
- Bisa masuk dengan **email + kata sandi** atau **Google** (email yang sama = data yang sama).
- Ada **Lupa kata sandi** lewat email.

Gratis di paket Spark untuk pemakaian pribadi. Semua langkah di bawah dilakukan sekali.

## Langkah
1. Buka **console.firebase.google.com**, Add project (nama bebas, mis. `duitku`). Google Analytics boleh dimatikan.
2. Di proyek: ikon **Web `</>`** (Add app), beri nama, daftarkan. Salin blok `firebaseConfig` yang muncul.
3. **Authentication** > Get started > tab **Sign-in method**: aktifkan **Email/Password** dan **Google** (isi email dukungan, simpan).
4. **Authentication** > **Settings** > **Authorized domains**: tambahkan alamat situsmu tanpa `https://`
   (mis. `duitku.netlify.app`). `localhost` sudah ada untuk uji lokal.
5. **Firestore Database** > Create database > pilih lokasi terdekat (mis. `asia-southeast2` Jakarta) > mulai mode **production**.
6. Di tab **Rules** Firestore, ganti dengan aturan ini lalu **Publish** (tiap akun hanya boleh membaca/menulis datanya sendiri):
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /data/users/{uid}/{document=**} {
         allow read, write: if request.auth != null && request.auth.uid == uid;
       }
     }
   }
   ```
7. Isi `js/auth-config.js` dengan nilai dari langkah 2:
   ```js
   firebase: { apiKey: '...', authDomain: '...', projectId: '...', appId: '...' }
   ```
8. Unggah ulang seluruh file. (`VERSION` di `sw.js` sudah dinaikkan; naikkan lagi setiap kali kamu mengubah file.)

Uji lokal: `python3 -m http.server 8123` lalu buka http://localhost:8123. Google tidak berfungsi dari `file://`.

## Cara kerja
- Daftar atau masuk membuat sesi di perangkat. Catatan tetap dibuka dari penyimpanan lokal (cepat dan bisa offline), lalu disinkronkan ke Firestore: perubahan di satu perangkat muncul di perangkat lain.
- Di perangkat baru, setelah masuk, catatan di cloud otomatis diunduh.
- **Data lama** yang sudah ada di browser (dibuat sebelum versi 2.7) tetap dipakai: masuk/daftar dengan **email yang sama** lalu datanya terunggah ke cloud. Kata sandi lama lokal tidak berlaku lagi, buat akun online dengan email yang sama.
- Foto struk **belum** ikut cloud (hanya di perangkat). Cadangan `.json` lewat Pengaturan tetap dianjurkan.
- Bila `auth-config.js` dibiarkan kosong, aplikasi berjalan dalam mode lokal lama (data hanya di browser itu).
- Jika kamu mendaftar dengan email lalu masuk dengan Google memakai email yang sama, Firebase menggabungkannya menjadi satu akun.
