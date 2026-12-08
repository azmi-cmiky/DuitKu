// Pengujian logika inti DuitKu tanpa browser. Jalankan: node tests/run.js
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
const ORDER = ['config','utils','sheet','struk','aggregate','render','dashboard','laporan','target','transaksi','anggaran','xlsx-writer','data-tools','ui','tentang','pengaturan','kalkulator','app','sync'];

function load(seed) {
  const els = {};
  const mk = () => ({ value:'', textContent:'', innerHTML:'', style:{}, hidden:false, className:'', placeholder:'',
    classList:{ add(){}, remove(){}, toggle(){} }, setAttribute(){}, removeAttribute(){}, getAttribute(){ return null; }, appendChild(){}, focus(){}, select(){}, click(){} });
  const doc = { addEventListener(){}, getElementById: id => els[id] || (els[id] = mk()), querySelectorAll: () => [], querySelector: () => mk(),
    createElement: () => { let t=''; return { set textContent(v){ t=String(v); }, get innerHTML(){ return t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); } }; },
    documentElement: mk(), body: mk() };
  const store = Object.assign({}, seed || {});
  const ctx = { document: doc, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k,v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; }, key: i => Object.keys(store)[i] || null, get length() { return Object.keys(store).length; } },
    Intl, Date, Math, JSON, Object, String, parseInt, console, setTimeout, clearTimeout, Array, Number, Promise,
    URLSearchParams, atob: (x) => Buffer.from(x, 'base64').toString('binary'), Uint8Array, unescape, encodeURIComponent, location: { search: '', protocol: 'file:' }, navigator: {}, performance: { now: () => 0 },
    cancelAnimationFrame(){}, requestAnimationFrame: () => 0, scrollTo(){}, matchMedia: () => ({ matches:false }) };
  ctx.window = ctx; vm.createContext(ctx);
  ORDER.forEach(f => vm.runInContext(fs.readFileSync(path.join(__dirname,'..','js',f+'.js'),'utf8'), ctx, { filename: f+'.js' }));
  return ctx;
}
const run = (c, code) => vm.runInContext(code, c);
let passed = 0;
function test(name, fn) { try { fn(); passed++; console.log('  ok  ' + name); } catch (e) { console.error('  GAGAL  ' + name + '\n        ' + e.message); process.exitCode = 1; } }

const TX = [
  { id:1, j:'in',  k:'Gaji',  n:5000000, c:'Gaji',  m:'Transfer', t:'2026-06-01' },
  { id:2, j:'out', k:'Makan', n:25000,   c:'Makan', m:'Tunai',    t:'2026-06-02' },
  { id:3, j:'out', k:'Buku',  n:150000,  c:'Pendidikan', m:'E-wallet', t:'2026-06-02' },
  { id:4, j:'out', k:'Bensin',n:50000,   c:'Transportasi', m:'Tunai', t:'2026-05-30' },
];
const withData = () => load({ 'catatan-uang-v2': JSON.stringify(TX) });

console.log('DuitKu - pengujian logika');

test('format Rupiah', () => { const c = load(); assert.strictEqual(run(c,'rp(1234567)'), 'Rp 1.234.567'); assert.strictEqual(run(c,'rp(-500)'), 'Rp 500'); });

test('saldo total = pemasukan - pengeluaran', () => { const c = withData(); assert.strictEqual(run(c,'buildIX().all'), 5000000-25000-150000-50000); });

test('ringkasan per bulan', () => {
  const c = withData(), m = JSON.parse(run(c,'JSON.stringify(buildIX().m["2026-06"])'));
  assert.strictEqual(m.i, 5000000); assert.strictEqual(m.o, 175000); assert.strictEqual(m.ni, 1); assert.strictEqual(m.no, 2);
  assert.strictEqual(m.co.Makan, 25000); assert.strictEqual(m.big.k, 'Buku');
  assert.strictEqual(m.dt['2026-06-02'], 175000);
});

test('daftar bulan terurut terbaru dulu', () => {
  const c = withData(); assert.deepStrictEqual(JSON.parse(run(c,'JSON.stringify(buildIX().m["2026-06"].list.map(function(x){return x.id}))')), [3,2,1]);
});

test('indeks dibangun ulang saat data berubah', () => {
  const c = withData(); run(c,'buildIX()'); run(c,'data.push({id:9,j:"in",k:"x",n:100,c:"Hadiah",m:"",t:"2026-06-03"});sv(KEY,data)');
  assert.strictEqual(run(c,'buildIX().m["2026-06"].i'), 5000100);
});

test('anggaran berlaku ke bulan berikutnya', () => {
  const c = load(); run(c,'budget={"2026-01":1000000,"2026-03":0}');
  assert.strictEqual(run(c,'getB("2026-02")'), 1000000); assert.strictEqual(run(c,'getB("2026-03")'), 0);
  assert.strictEqual(run(c,'getB("2026-05")'), 0); assert.strictEqual(run(c,'getB("2025-12")'), 0);
});

test('sinkron: versi terbaru menang, tombstone menghapus, data baru ditambah', () => {
  const c = withData(); run(c,'stamp()');
  const u = run(c,'data[0].u'), newer = u + 1000;
  run(c, `remote={"2026-06":{
    "1":{"j":"in","k":"Gaji revisi","n":5500000,"c":"Gaji","m":"Transfer","t":"2026-06-01","u":${newer}},
    "2":{"d":1,"u":${newer}},
    "7":{"j":"out","k":"Baru","n":1000,"c":"Lainnya","m":"Tunai","t":"2026-06-05","u":${newer}}}};applyRemote()`);
  const ids = JSON.parse(run(c,'JSON.stringify(data.map(function(x){return x.id}).sort())'));
  assert.deepStrictEqual(ids, [1,3,4,7]);
  assert.strictEqual(run(c,'data.filter(function(x){return x.id===1})[0].k'), 'Gaji revisi');
});

test('sinkron: versi lama dari server tidak menimpa data lokal', () => {
  const c = withData(); run(c,'stamp()');
  run(c,'remote={"2026-06":{"1":{"j":"in","k":"LAMA","n":1,"c":"Gaji","m":"","t":"2026-06-01","u":1}}};applyRemote()');
  assert.strictEqual(run(c,'data.filter(function(x){return x.id===1})[0].k'), 'Gaji');
});

test('stamp mencatat tombstone saat data dihapus', () => {
  const c = withData(); run(c,'stamp()'); run(c,'data=data.filter(function(x){return x.id!==2});stamp()');
  assert.strictEqual(run(c,'sy.tb["2"].m'), '2026-06');
  assert.strictEqual(run(c,'allDocs()["2026-06"]["2"].d'), 1);
});

test('data lama tanpa kolom metode tetap terbaca', () => {
  const c = load({ 'catatan-uang-v2': JSON.stringify([{ id:1, j:'out', k:'a', n:10, c:'Makan', t:'2026-06-01' }]) });
  assert.strictEqual(run(c,'buildIX().m["2026-06"].me["Tidak dicatat"]'), 10);
});

console.log(passed + ' pengujian lulus' + (process.exitCode ? ', ada yang gagal' : ''));

test('pengaturan: nilai tak dikenal kembali ke bawaan', () => {
  const c = load({ 'pengaturan-uang-v1': JSON.stringify({ nama: '  Sari  ', tema: 'ungu', tab: '9', met: 'Koin', des: 3, getar: 'ya' }) });
  const p = JSON.parse(run(c, 'JSON.stringify(pref)'));
  assert.strictEqual(p.nama, 'Sari'); assert.strictEqual(p.tema, 'sistem'); assert.strictEqual(p.tab, '1');
  assert.strictEqual(p.met, 'Tunai'); assert.strictEqual(p.des, -1); assert.strictEqual(p.getar, true);
});
test('pengaturan: nilai valid dipertahankan dan dipakai ulang', () => {
  const c = load({ 'pengaturan-uang-v1': JSON.stringify({ nama: 'Budi', tema: 'gelap', tab: '4', met: 'E-wallet', des: 2, getar: false, pindah: false, kalk: 'sci', sudut: 'rad', ukuran: 'besar' }) });
  const p = JSON.parse(run(c, 'JSON.stringify(pref)'));
  assert.deepStrictEqual(p, { nama: 'Budi', tema: 'gelap', ukuran: 'besar', tab: '4', met: 'E-wallet', des: 2, getar: false, pindah: false, kalk: 'sci', sudut: 'rad' });
});
test('pengaturan: pakaiPref menyimpan ke penyimpanan lokal', () => {
  const c = load(); run(c, 'pakaiPref({nama:"Ani",tab:"2"})');
  assert.strictEqual(JSON.parse(run(c, 'localStorage.getItem(SKEY)')).nama, 'Ani');
});

test('pengaturan: mode kalkulator, sudut, dan ukuran teks divalidasi', () => {
  const c = load({ 'pengaturan-uang-v1': JSON.stringify({ kalk: 'x', sudut: 'grad', ukuran: 'raksasa' }) });
  const p = JSON.parse(run(c, 'JSON.stringify(pref)'));
  assert.strictEqual(p.kalk, 'std'); assert.strictEqual(p.sudut, 'deg'); assert.strictEqual(p.ukuran, 'normal');
});

// ---- Kalkulator ----
const H = (c, e, o) => run(c, `DuitkuCalc.hitung(${JSON.stringify(e)}, ${JSON.stringify(o || {})})`);
const F = (c, n, d) => run(c, `DuitkuCalc.format(${n}, ${d})`);
test('kalkulator: urutan operasi dan tanda kurung', () => {
  const c = load();
  assert.strictEqual(H(c, '2+3*4'), 14); assert.strictEqual(H(c, '(2+3)*4'), 20);
  assert.strictEqual(H(c, '10-4-3'), 3); assert.strictEqual(H(c, '2^3^2'), 512);
  assert.strictEqual(H(c, '-2^2'), -4); assert.strictEqual(H(c, '5*-3'), -15); assert.strictEqual(H(c, '2(3+1)'), 8);
});
test('kalkulator: tanpa galat floating point', () => {
  const c = load(); assert.strictEqual(H(c, '0.1+0.2'), 0.3); assert.strictEqual(H(c, '1.1*3'), 3.3);
});
test('kalkulator: persen gaya belanja dan persen biasa', () => {
  const c = load();
  assert.strictEqual(H(c, '100000+10%'), 110000); assert.strictEqual(H(c, '200000-15%'), 170000);
  assert.strictEqual(H(c, '50%'), 0.5); assert.strictEqual(H(c, '200*10%'), 20); assert.strictEqual(H(c, '1000+10%+10%'), 1210);
});
test('kalkulator: fungsi ilmiah, derajat dan radian', () => {
  const c = load();
  assert.strictEqual(H(c, 'sin(30)'), 0.5); assert.strictEqual(H(c, 'cos(60)'), 0.5); assert.strictEqual(H(c, 'tan(45)'), 1);
  assert.strictEqual(H(c, 'sin(pi/2)', { derajat: false }), 1);
  assert.strictEqual(H(c, 'sqrt(144)'), 12); assert.strictEqual(H(c, 'log(1000)'), 3); assert.strictEqual(H(c, 'ln(euler)'), 1);
  assert.strictEqual(H(c, 'sqrt(16'), 4); // kurung kurang di akhir dimaafkan
});
test('kalkulator: galat dilaporkan, bukan dieksekusi', () => {
  const c = load();
  const kode = e => { try { H(c, e); return 'tidak galat'; } catch (x) { return x.kode; } };
  assert.strictEqual(kode('5/0'), 'nol'); assert.strictEqual(kode('sqrt(-1)'), 'domain'); assert.strictEqual(kode('ln(0)'), 'domain');
  assert.strictEqual(kode('tan(90)'), 'domain'); assert.strictEqual(kode('2+*3'), 'format');
  assert.strictEqual(kode('alert(1)'), 'format'); assert.strictEqual(kode('constructor'), 'format'); assert.strictEqual(kode('2)+('), 'format');
});
test('kalkulator: format angka Indonesia dan pembulatan', () => {
  const c = load();
  assert.strictEqual(F(c, 1234567.891, -1), '1.234.567,891'); assert.strictEqual(F(c, 1234567.891, 0), '1.234.568');
  assert.strictEqual(F(c, 2.5, 2), '2,50'); assert.strictEqual(F(c, -0.001, 2), '0,00'); assert.strictEqual(F(c, -1500, -1), '-1.500');
  assert.strictEqual(F(c, 1/3, -1), '0,33333333'); assert.strictEqual(F(c, 1e21, -1), '1E21');
});

// ---- Fitur v2.1: Lainnya, laporan sederhana, foto struk, profil ----
const TXL = TX.concat([
  { id:5, j:'out', k:'Parkir mal', n:10000, c:'Lainnya', cl:'Parkir', m:'Tunai', t:'2026-06-03' },
  { id:6, j:'out', k:'', n:5000, c:'Lainnya', cl:'parkir', m:'Tunai', t:'2026-06-04' },
]);
test('Lainnya: keterangan ditampilkan dan dirinci tanpa membedakan huruf besar/kecil', () => {
  const c = load({ 'catatan-uang-v2': JSON.stringify(TXL) });
  assert.strictEqual(run(c, 'katLabel(data[4])'), 'Lainnya: Parkir');
  assert.strictEqual(run(c, 'katLabel({c:"Makan"})'), 'Makan');
  const lo = JSON.parse(run(c, 'JSON.stringify(buildIX().m["2026-06"].lo)'));
  assert.strictEqual(Object.keys(lo).length, 1); assert.strictEqual(lo.parkir.n, 15000);
  assert.strictEqual(run(c, 'buildIX().m["2026-06"].co.Lainnya'), 15000);
  assert.ok(run(c, 'buildIX().m["2026-06"].s.some(function(s){return s.indexOf("parkir")>-1})'));
});

test('Lainnya: keterangan ikut disinkronkan', () => {
  const c = load({ 'catatan-uang-v2': JSON.stringify(TXL) }); run(c, 'stamp()');
  assert.strictEqual(run(c, 'allDocs()["2026-06"]["5"].cl'), 'Parkir');
  const u = run(c, 'data[0].u') + 1000;
  run(c, `remote={"2026-06":{"9":{"j":"out","k":"x","n":1,"c":"Lainnya","cl":"Donasi","m":"","t":"2026-06-07","u":${u}}}};applyRemote()`);
  assert.strictEqual(run(c, 'data.filter(function(x){return x.id===9})[0].cl'), 'Donasi');
});

test('laporan: status sehat, boros, dan belum ada data', () => {
  const c = load({ 'catatan-uang-v2': JSON.stringify(TX) }); run(c, 'ym="2026-06"');
  const html = () => c.document.getElementById('lapSum').innerHTML;
  run(c, 'laporan(buildIX().m["2026-06"],5000000,175000,0,30,30,5833,"2026-06")');
  assert.ok(html().indexOf('Keuanganmu sehat') > -1); assert.ok(html().indexOf('Sisa uangmu') > -1);
  run(c, 'laporan(buildIX().m["2026-06"],1000000,975000,0,30,30,1,"2026-06")');
  assert.ok(html().indexOf('Boros') > -1);
  run(c, 'laporan(buildIX().m["2026-06"],100,500,0,30,30,1,"2026-06")');
  assert.ok(html().indexOf('Kekurangan') > -1);
  run(c, 'laporan(EMPTY,0,0,0,30,0,0,"2026-06")');
  assert.ok(html().indexOf('Belum ada data') > -1);
  assert.ok(c.document.getElementById('tips').innerHTML.indexOf('menu Catat') > -1);
});

test('laporan: 5 belanja terbesar urut dari yang terbesar', () => {
  const c = load({ 'catatan-uang-v2': JSON.stringify(TX) }); run(c, 'ym="2026-06"');
  run(c, 'laporan(buildIX().m["2026-06"],5000000,175000,0,30,30,5833,"2026-06")');
  const h = c.document.getElementById('top5').innerHTML;
  assert.ok(h.indexOf('Buku') < h.indexOf('Makan'));
});

test('profil: nama dipangkas dan foto dari sumber luar ditolak', () => {
  const c = load({ 'profil-uang-v1': JSON.stringify({ nama: '  Budi Santoso  ', foto: 'http://situs-luar/foto.jpg' }) });
  assert.strictEqual(run(c, 'prof.nama'), 'Budi Santoso'); assert.strictEqual(run(c, 'prof.foto'), '');
  assert.strictEqual(run(c, 'namaTampil()'), 'Budi Santoso');
  const d = load({ 'profil-uang-v1': JSON.stringify({ nama: 'x'.repeat(100), foto: 'data:image/jpeg;base64,AAAA' }) });
  assert.strictEqual(run(d, 'prof.nama.length'), 40); assert.ok(run(d, 'prof.foto').indexOf('data:image/') === 0);
});

test('pengaturan: grup Pencatatan dan Kalkulator sudah dihapus dari halaman', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  ['Pencatatan</h3>', 'Kalkulator</h3>', 'id="sTab"', 'id="sMet"', 'id="sDes"', 'id="sGetar"', 'id="sPindah"'].forEach(s => assert.ok(html.indexOf(s) === -1, s));
  ['id="pNama"', 'id="profSimpan"', 'id="profFile"'].forEach(s => assert.ok(html.indexOf(s) > -1, s));
});

test('excel: saldo awal, total, dan sisa uang bulanan benar', () => {
  const c = withData(), m = JSON.parse(run(c, 'JSON.stringify(modelExcel("bulan","2026-06",{}))'));
  assert.strictEqual(m.awal, -50000);            // bulan sebelumnya: keluar 50.000
  assert.strictEqual(m.masuk, 5000000); assert.strictEqual(m.keluar, 175000);
  assert.strictEqual(m.sisa, 5000000 - 175000 - 50000);
  const all = JSON.parse(run(c, 'JSON.stringify(modelExcel("semua","2026-06",{}))'));
  assert.strictEqual(all.awal, 0); assert.strictEqual(all.sisa, run(c, 'buildIX().all'));
  assert.deepStrictEqual(all.sheets.map(s => s.name), ['Ringkasan', 'Semua Catatan', 'Pemasukan', 'Pengeluaran', 'Per Kategori']);
});

test('excel: foto struk menambah kolom, lembar Foto Struk, dan tautan', () => {
  const c = withData(), f = '{3:{i:0,w:800,h:1200}}';
  const m = JSON.parse(run(c, 'JSON.stringify(modelExcel("semua","2026-06",' + f + '))'));
  assert.strictEqual(m.nFoto, 1);
  const names = m.sheets.map(s => s.name); assert.ok(names.indexOf('Foto Struk') > -1);
  const sc = m.sheets.filter(s => s.name === 'Semua Catatan')[0];
  assert.strictEqual(sc.imgs.length, 1);
  const lk = [].concat.apply([], sc.rows.filter(Boolean).map(r => r.c)).filter(x => x && typeof x === 'object' && x.link);
  assert.strictEqual(lk.length, 1); assert.ok(/^'Foto Struk'!A\d+$/.test(lk[0].link));
  assert.ok(sc.imgs[0].w <= 105 && sc.imgs[0].h <= 80);
});

test('xlsx-writer: zip valid, JPEG terbaca, XML aman dari karakter khusus', () => {
  const c = load();
  const zipOk = run(c, `(function(){var z=XW.zip([{n:"a.txt",d:new Uint8Array([104,105])}]);return z[0]===0x50&&z[1]===0x4b&&z.length>40})()`);
  assert.ok(zipOk);
  // JPEG 1x1 minimal
  const jpg = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';
  const sz = JSON.parse(run(c, 'JSON.stringify(XW.dataUrl("' + jpg + '")&&{w:XW.dataUrl("' + jpg + '").w,h:XW.dataUrl("' + jpg + '").h})'));
  assert.deepStrictEqual(sz, { w: 1, h: 1 });
  assert.strictEqual(run(c, 'XW.dataUrl("data:image/png;base64,AAAA")'), null);
  const bytes = run(c, 'XW.build({sheets:[{name:"A/B:C",rows:[{c:["<x> & \\"q\\"",{v:5,s:"m"}]}]}]}).length');
  assert.ok(bytes > 500);
});

(async () => {
  try {
    const c = load();
    await run(c, 'Struk.init()');
    assert.strictEqual(run(c, 'Struk.has(7)'), false);
    await run(c, 'Struk.simpan(7,"data:image/jpeg;base64,AAAA")');
    assert.strictEqual(run(c, 'Struk.has(7)'), true);
    assert.strictEqual(await run(c, 'Struk.ambil(7)'), 'data:image/jpeg;base64,AAAA');
    await run(c, 'Struk.bersihkan([{id:1}])');           // foto yatim (id 7 tak punya catatan) dibersihkan
    assert.strictEqual(run(c, 'Struk.has(7)'), false);
    await run(c, 'Struk.simpan(1,"data:image/jpeg;base64,BBBB")'); await run(c, 'Struk.hapus(1)');
    assert.strictEqual(await run(c, 'Struk.ambil(1)'), null);
    passed++; console.log('  ok  foto struk: simpan, ambil, bersihkan foto yatim, hapus');
  } catch (e) { console.error('  GAGAL  foto struk\n        ' + e.message); process.exitCode = 1; }
})();
test('xlsx-writer: ukuran kertas dan arah masuk ke pageSetup', () => {
  const c = load();
  const xml = run(c, `(function(){var z=XW.build({paper:11,orient:"auto",sheets:[{name:"A",rows:[{c:["x"]}],land:true,freeze:1}]});return Array.prototype.map.call(z,function(b){return String.fromCharCode(b)}).join("")})()`);
  assert.ok(/paperSize="11" orientation="landscape" fitToWidth="1" fitToHeight="0"/.test(xml));
  assert.ok(/fitToPage="1"/.test(xml)); assert.ok(/Print_Titles/.test(xml));
  const p = run(c, `(function(){var z=XW.build({paper:9,orient:"portrait",sheets:[{name:"A",rows:[],land:true}]});return Array.prototype.map.call(z,function(b){return String.fromCharCode(b)}).join("")})()`);
  assert.ok(/paperSize="9" orientation="portrait"/.test(p));
});
