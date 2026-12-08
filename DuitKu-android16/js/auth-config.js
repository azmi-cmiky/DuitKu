/* auth-config.js - Pengaturan login dan penyimpanan online (Firebase).
   Isi blok `firebase` dengan konfigurasi proyekmu agar:
   - akun tersimpan online (bisa masuk dari perangkat/browser mana pun),
   - tombol "Lanjutkan dengan Google" aktif,
   - catatan tersinkron ke cloud dan tidak hilang saat masuk lagi.
   Langkah lengkap: docs/LOGIN-GOOGLE.md. Nilai-nilai ini bukan rahasia, aman ada di sini.
   Dibiarkan kosong = mode lokal lama (akun dan data hanya di browser perangkat ini). */
window.DUITKU_AUTH = {
  firebase: {
    apiKey: '',            // contoh: 'AIzaSy...'
    authDomain: '',        // contoh: 'duitku-123.firebaseapp.com'
    projectId: '',         // contoh: 'duitku-123'
    appId: ''              // contoh: '1:1234567890:web:abcdef'
  }
}
;const firebaseConfig = {
  apiKey: "...",
  authDomain: "...",
  projectId: "...",
  appId: "..."
};
