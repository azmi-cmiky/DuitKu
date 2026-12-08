// Membuat semua ikon PNG dari icons/favicon.svg (butuh: npm install sharp).
// Jalankan dari folder proyek: node scripts/make-icons.js
const sharp = require('sharp'), fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'icons');
const svg = fs.readFileSync(path.join(dir, 'favicon.svg'), 'utf8');
// Versi penuh tanpa sudut bulat, gambar diperkecil agar aman dipotong (maskable)
const full = svg.replace('rx="14" fill="url(#g)"/>', 'fill="url(#g)"/><g transform="translate(6.4 6.4) scale(.8)">').replace('</svg>', '</g></svg>');
const buat = (s, n, nama) => sharp(Buffer.from(s), { density: 1200 }).resize(n, n).png().toFile(path.join(dir, nama));
Promise.all([
  buat(svg, 1024, 'logo-1024.png'), buat(svg, 512, 'icon-512.png'), buat(svg, 192, 'icon-192.png'),
  buat(svg, 32, 'favicon-32.png'), buat(full, 512, 'icon-maskable-512.png'), buat(full, 180, 'apple-touch-icon.png')
]).then(() => console.log('Ikon selesai dibuat'));
