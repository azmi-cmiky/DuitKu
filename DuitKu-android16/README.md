# DuitKu - Aplikasi Web Pencatatan Keuangan Harian

Aplikasi web untuk mencatat pemasukan dan pengeluaran harian, dilengkapi anggaran bulanan,
target tabungan, laporan grafik, dan ekspor ke Excel. Dibuat dengan HTML, CSS, dan JavaScript
biasa (tanpa framework dan tanpa proses build).

## Versi 2.7 (terbaru)
- **Akun online dengan Firebase**: daftar/masuk dengan email atau **Google**, plus **Lupa kata sandi** lewat email. Catatan, anggaran, dan target tersimpan di cloud per akun dan tersinkron otomatis, jadi **tidak hilang** saat keluar lalu masuk lagi, ganti browser, atau ganti HP.
- Data lama di perangkat tetap terbaca: setelah masuk dengan email yang sama, otomatis ikut terunggah ke cloud.
- Aktifkan dengan mengisi `firebase` di `js/auth-config.js` (langkah lengkap: `docs/LOGIN-GOOGLE.md`). Kosong = mode lokal lama.
- Foto struk tetap hanya di perangkat (belum ikut cloud).

## Versi 2.6
- **Animasi main lagi dua arah**: saat menggeser kembali ke atas (atau ke bawah), bagian yang sudah lewat disembunyikan lagi dengan cepat dan muncul satu per satu lagi begitu masuk layar. Berlaku di semua halaman dan di Tentang (angka berhitung ulang). Baris yang dibuat ulang saat sedang terlihat (mis. mengetik di pencarian riwayat) tidak berkedip.

## Versi 2.5
- **Gerak seragam di seluruh aplikasi**: satu bahasa gerak yang sama dengan halaman Tentang. Kartu, kartu angka (KPI), baris riwayat, rincian laporan, baris Pengaturan, dan kelompok pengaturan baru muncul **satu per satu saat digeser ke bawah** (naik pelan, sedikit kabur lalu jernih). Pindah halaman, halaman login, tombol kalkulator, dan galeri struk memakai gerak berurutan yang sama. Nilai gerak diatur dari satu tempat (`--m-dur`, `--m-move`, `--m-blur`, `--m-step` di `css/style.css`) dan otomatis mati bila perangkat memakai "kurangi gerakan".

## Versi 2.4
- **Tentang DuitKu** (Pengaturan > Aplikasi > Tentang DuitKu): pop-up layar penuh. Isinya belum tampil sampai digeser ke bawah, lalu tiap bagian muncul satu per satu: kemampuan aplikasi, tiga langkah pakai, angka yang berhitung naik, privasi, dan perjalanan versi. Ada garis kemajuan di atas dan tombol "Mulai mencatat". Kode: `js/tentang.js`.

## Versi 2.3
- **Catat transaksi sebagai pop-up**: form muncul lembut dari bawah (HP) atau tengah (layar lebar), isinya masuk berurutan, latar memudar dan sedikit kabur. Tutup dengan ×, ketuk latar, Esc, atau geser ke bawah. Draf catatan baru tidak hilang saat ditutup. Dibuka dari tombol +, menu Catat, tombol "+ Catat transaksi" di Riwayat, ikon ubah, dan tombol "Gunakan ke Catat" di kalkulator. Kode: `js/sheet.js`.

## Versi 2.2
- **Excel lengkap dengan foto struk**: file .xlsx kini berisi lembar Ringkasan (saldo awal, total pemasukan, total pengeluaran, **sisa uang**, rekap per bulan), Semua Catatan (kolom Masuk, Keluar, dan **sisa uang berjalan** per baris), Pemasukan, Pengeluaran, Per Kategori, dan Foto Struk.
  Foto struk tampil langsung di dalam sel (kolom "Struk"). Klik "Lihat" untuk melompat ke foto besar di lembar Foto Struk.
- Excel dibuat oleh `js/xlsx-writer.js` (tanpa pustaka luar), jadi tidak lagi butuh internet dan SheetJS.
- **Galeri foto struk** (Pengaturan > Data dan cadangan > "Lihat semua foto struk"): kotak-kotak foto per bulan atau semua data.
- **Penampil struk** menampilkan keterangan, tanggal, kategori, dan jumlah; bisa digeser (tombol, panah keyboard, geser jari) dan **disimpan** sebagai .jpg.
- Filter riwayat baru: **Ada struk**.
- **Muncul bertahap saat digeser**: kartu dan baris riwayat yang masih di bawah layar tampil satu per satu dengan halus saat digulir ke bawah (`Reveal` di `js/ui.js`).
- Pilihan **ukuran kertas** saat unduh Excel (A4, A5, F4/Folio, Letter, Legal) dan arah kertas; setiap lembar otomatis dimuat selebar kertas dan baris judul diulang di tiap halaman.

## Versi 2.1
- **Gerak lebih halus**: easing pegas, kartu muncul bertahap, batang grafik tumbuh, angka menghitung naik, indikator menu bawah meluncur.
- **Kategori "Lainnya"**: muncul kolom untuk menulis keterangannya (mis. parkir, donasi). Dirinci di Laporan dan ikut sinkronisasi.
- **Foto struk (opsional)**: lampirkan foto saat mencatat. Dikompres otomatis, disimpan di perangkat (IndexedDB), dan bisa dibuka lewat ikon klip di riwayat.
- **Laporan lebih mudah dipahami**: status keuangan (sehat/hati-hati/boros), kalimat ringkas, 5 belanja terbesar, dan saran otomatis.
- **Edit profil di Pengaturan**: nama lengkap, nama panggilan, dan foto profil (berlaku juga tanpa login).
- Grup "Pencatatan" dan "Kalkulator" dihapus dari Pengaturan (kalkulator tetap ada di menu bawah).

## Versi 2.0
- Halaman masuk/daftar (email + Google, lihat `docs/LOGIN-GOOGLE.md`); data tiap akun terpisah.
- Kalkulator standar dan ilmiah (parser sendiri tanpa eval, memori, riwayat, keyboard).
- Pengaturan dirapikan per kelompok: profil, tampilan, keamanan, data.
- Untuk dicoba lokal: `python3 -m http.server 8123` lalu buka http://localhost:8123.

## Cara menjalankan

1. Ekstrak zip ini.
2. Buka `index.html` di browser (klik dua kali).
3. Perlu internet saat pertama dibuka hanya untuk font Google (tampilan tetap berfungsi tanpanya).

Untuk memakai fitur pasang aplikasi dan mode offline (PWA), file harus dibuka lewat **HTTPS**
(lihat `docs/ONLINE.md`). Membuka `index.html` langsung dari folder tetap berfungsi, tanpa fitur PWA.

Menjalankan pengujian: `node tests/run.js` (butuh Node.js, tanpa instalasi paket).

Data tersimpan di `localStorage` browser, jadi tetap ada saat halaman ditutup.

## Struktur folder

```
duitku/
├── index.html            Kerangka halaman (markup saja)
├── manifest.json         Data aplikasi untuk PWA (nama, ikon, warna, pintasan)
├── sw.js                 Service worker: cache agar bisa dipakai offline
├── css/
│   └── style.css         Seluruh gaya tampilan, tema terang/gelap, animasi
├── js/                   Dimuat berurutan oleh index.html
│   ├── config.js         Konfigurasi, kunci penyimpanan, state global
│   ├── utils.js          Penyimpanan lokal, format angka/tanggal, unduh file
│   ├── aggregate.js      Indeks agregasi per bulan (satu kali hitung)
│   ├── render.js         Render utama: saldo, anggaran, kategori, riwayat
│   ├── dashboard.js      Donat, tren 6 bulan, KPI, sparkline, statistik
│   ├── laporan.js        Ringkasan laporan berbahasa sederhana, belanja terbesar, saran
│   ├── struk.js          Foto struk dan foto profil: kompres, simpan (IndexedDB), penampil
│   ├── target.js         Target tabungan: setor dan tarik
│   ├── transaksi.js      Form transaksi, ubah/hapus, navigasi bulan, pencarian
│   ├── anggaran.js       Anggaran bulanan
│   ├── xlsx-writer.js    Pembuat file .xlsx sendiri (gaya, rumus, gambar, tautan)
│   ├── data-tools.js     Ekspor Excel (dengan foto struk)/CSV, cadangan JSON, pemulihan
│   ├── ui.js             Notifikasi, menu bawah, tema, sapaan
│   ├── kalkulator.js     Kalkulator (persen gaya belanja, keyboard, kirim ke Catat)
│   ├── pengaturan.js     Halaman Pengaturan: profil (nama, foto), tema, ukuran teks, keamanan, cadangan
│   ├── app.js            Titik masuk: muat data lalu render pertama
│   ├── sync.js           Sinkronisasi online (opsional, platform Claude)
│   └── pwa.js            Daftar service worker dan tombol "Pasang aplikasi"
├── icons/                Ikon aplikasi (PNG, maskable, favicon SVG)
├── tests/run.js          Pengujian logika inti (31 pengujian)
├── scripts/
│   ├── build-www.js      Menyalin file ke www/ untuk Capacitor
│   └── make-icons.js
├── docs/
│   ├── ONLINE.md         Cara menaruh di internet (Netlify, GitHub Pages, dll.)
│   └── APK.md            Cara membuat APK (PWABuilder atau Capacitor)
├── capacitor.config.json Konfigurasi untuk membungkus jadi aplikasi Android
├── package.json          Skrip npm (test, build:www, cap:*)
├── _headers              Aturan cache untuk Netlify/Cloudflare Pages
├── .nojekyll             Agar GitHub Pages menayangkan semua file
└── .gitignore
```

Catatan: semua file JS berbagi scope global dan urutan `<script>` di `index.html` penting.
Jangan ubah urutannya tanpa memeriksa ketergantungannya.

## Fitur

- Catat pemasukan dan pengeluaran per kategori dan metode pembayaran.
- Anggaran bulanan yang berlaku untuk bulan berikutnya sampai diubah.
- Beberapa target tabungan dengan tenggat dan perkiraan setoran per bulan.
- Dashboard: saldo, ringkasan (KPI), grafik harian, tren 6 bulan, diagram kategori.
- Pencarian dan filter riwayat, dengan paging 50 baris.
- Ekspor Excel 5 lembar, salin CSV, cadangan dan pemulihan JSON.
- Kalkulator: `100000+10%` = 110.000, pembulatan bisa diatur, hasil dikirim ke form Catat.
- Pengaturan: edit profil (nama lengkap, panggilan, foto), tema (sistem/terang/gelap), ukuran teks, kata sandi, cadangan.
- Kategori "Lainnya" dengan keterangan, foto struk opsional, dan laporan dengan bahasa sederhana.
  Ekspor, cadangan, sinkronisasi, dan pasang aplikasi ada di halaman ini. Pengaturan ikut dicadangkan.
- Urungkan hapus, validasi form, panduan untuk pengguna baru, tema terang/gelap.
- PWA: bisa dipasang ke layar utama, dipakai offline, dan dibungkus jadi APK (lihat `docs/APK.md`).

## Catatan teknis

**Indeks agregasi (`aggregate.js`).** Semua data dipindai satu kali untuk membuat ringkasan per
bulan (total, per kategori, per metode, per hari, daftar terurut). Seluruh tampilan membaca
ringkasan itu, bukan memindai ulang data. Indeks hanya dibangun ulang saat data berubah.

**Sinkronisasi (`sync.js`).** Offline-first. Setiap transaksi punya waktu ubah `u`; penghapusan
dicatat sebagai tombstone. Saat menggabungkan data dari dua perangkat, versi dengan `u` terbaru
yang menang. Fitur ini memakai API database khusus platform artifact Claude. Saat `index.html`
dibuka biasa di browser, sinkronisasi otomatis nonaktif dan aplikasi berjalan penuh dalam mode lokal.

**Unduhan (`utils.js`, `saveFile`).** Urutannya: API unduhan Claude, lalu plugin Filesystem + Share
bila berjalan sebagai aplikasi Android (Capacitor), lalu unduhan browser biasa (Blob + tautan `download`).

## Pustaka luar

- Font Fraunces dan Nunito Sans dari Google Fonts

## Catatan fitur v2.1
- Foto struk tersimpan hanya di perangkat tempat foto diambil. Foto **tidak ikut** sinkronisasi dan cadangan JSON.
  Foto yang catatannya sudah dihapus dibersihkan otomatis saat aplikasi dibuka berikutnya.
- Foto profil dikompres menjadi 256x256 piksel dan disimpan di penyimpanan lokal per akun.
- Setelah memperbarui dari versi 2.0, catatan lama akan diberi waktu ubah baru satu kali saat sinkronisasi pertama (tidak ada data yang hilang).
- Pengujian: `node tests/run.js` (31 pengujian).
- Foto struk di Excel berasal dari foto di perangkat yang sama; pada perangkat lain yang tidak punya fotonya, kolom Struk kosong.
