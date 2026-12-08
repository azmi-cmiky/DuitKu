// Menyiapkan proyek Android untuk Android 16 (API 36): salin web, buat proyek bila belum ada,
// pastikan targetSdk/compileSdk 36, lalu pasang ikon peluncur. Butuh Node 22+.
const fs = require('fs'), path = require('path'), cp = require('child_process');
const root = path.join(__dirname, '..');
const run = function(c) { cp.execSync(c, { cwd: root, stdio: 'inherit' }); };

run('node scripts/build-www.js');
if (!fs.existsSync(path.join(root, 'android'))) run('npx cap add android');
run('npx cap sync android');

// Android 16 = API 36
const vars = path.join(root, 'android', 'variables.gradle');
if (fs.existsSync(vars)) {
  let t = fs.readFileSync(vars, 'utf8');
  t = t.replace(/compileSdkVersion\s*=\s*\d+/, 'compileSdkVersion = 36')
       .replace(/targetSdkVersion\s*=\s*\d+/, 'targetSdkVersion = 36');
  fs.writeFileSync(vars, t);
  console.log('targetSdk/compileSdk = 36 (Android 16)');
}

// Ikon peluncur (dibuat dari logo DuitKu, tersimpan di icons/android)
const res = path.join(root, 'android', 'app', 'src', 'main', 'res');
const ik = path.join(root, 'icons', 'android');
if (fs.existsSync(res) && fs.existsSync(ik)) {
  fs.readdirSync(ik).forEach(function(d) {
    const dst = path.join(res, d);
    fs.mkdirSync(dst, { recursive: true });
    fs.readdirSync(path.join(ik, d)).forEach(function(f) {
      fs.copyFileSync(path.join(ik, d, f), path.join(dst, f));
    });
  });
  const bg = path.join(res, 'values', 'ic_launcher_background.xml');
  if (fs.existsSync(bg)) {
    fs.writeFileSync(bg, '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#06AA42</color>\n</resources>\n');
  }
  console.log('Ikon DuitKu terpasang');
}
