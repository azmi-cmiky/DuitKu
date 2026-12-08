// Menyalin file aplikasi ke folder www/ (dipakai Capacitor). Tanpa dependensi, butuh Node 16.7+.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = path.join(root, 'www');
const items = ['index.html', 'manifest.json', 'sw.js', 'css', 'js', 'icons'];
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
items.forEach(function(i) {
  fs.cpSync(path.join(root, i), path.join(out, i), { recursive: true });
});
console.log('Selesai: ' + out);
