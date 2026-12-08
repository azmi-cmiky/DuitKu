// Uji sinkronisasi cloud dengan Firestore tiruan: dua "perangkat" memakai satu akun.
// Jalankan: node tests/cloud.js
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
const ORDER = ['config','utils','sheet','struk','aggregate','render','dashboard','laporan','target','transaksi','anggaran','xlsx-writer','data-tools','ui','tentang','pengaturan','kalkulator','app','sync'];

/* ---- Firestore tiruan (API compat yang dipakai sync.js) ---- */
function fakeFirestore(store, listeners, opts) {
  opts = opts || {};
  const clone = o => JSON.parse(JSON.stringify(o));
  const notify = p => (listeners[p] || []).forEach(f => setTimeout(f, 0));
  const parent = p => p.split('/').slice(0, -1).join('/');
  const docSnap = p => ({ id: p.split('/').pop(), exists: p in store, data: () => (p in store ? clone(store[p]) : undefined), ref: mkDoc(p) });
  const collSnap = p => ({ docs: Object.keys(store).filter(k => parent(k) === p).map(docSnap) });
  const mkColl = p => ({
    doc: id => mkDoc(p + '/' + id), get: async () => collSnap(p),
    onSnapshot(ok) { (listeners[p] = listeners[p] || []).push(() => ok(collSnap(p))); setTimeout(() => ok(collSnap(p)), 0); }
  });
  function mkDoc(p) {
    return {
      collection: n => mkColl(p + '/' + n),
      set: async v => { if (opts.denied) { const e = new Error('denied'); e.code = 'permission-denied'; throw e; } store[p] = clone(v); notify(p); notify(parent(p)); },
      delete: async () => { delete store[p]; notify(p); notify(parent(p)); },
      get: async () => docSnap(p),
      onSnapshot(ok) { (listeners[p] = listeners[p] || []).push(() => ok(docSnap(p))); setTimeout(() => ok(docSnap(p)), 0); }
    };
  }
  return { doc: mkDoc };
}

/* ---- satu perangkat = localStorage sendiri ---- */
function device(ls, db, uid, up) {
  const els = {};
  const mk = () => ({ value:'', textContent:'', innerHTML:'', style:{}, hidden:false, className:'', placeholder:'', classList:{add(){},remove(){},toggle(){}}, setAttribute(){}, removeAttribute(){}, getAttribute(){return null}, appendChild(){}, focus(){}, select(){}, click(){} });
  const doc = { addEventListener(){}, getElementById: id => els[id] || (els[id] = mk()), querySelectorAll: () => [], querySelector: () => mk(),
    createElement: () => { let t=''; return { set textContent(v){ t=String(v); }, get innerHTML(){ return t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); } }; }, documentElement: mk(), body: mk() };
  const ctx = { document: doc, localStorage: { getItem: k => (k in ls ? ls[k] : null), setItem: (k,v) => { ls[k] = String(v); }, removeItem: k => { delete ls[k]; }, key: i => Object.keys(ls)[i] || null, get length(){ return Object.keys(ls).length; } },
    Intl, Date, Math, JSON, Object, String, parseInt, console, setTimeout, clearTimeout, Array, Number, Promise, URLSearchParams,
    atob: x => Buffer.from(x,'base64').toString('binary'), Uint8Array, unescape, encodeURIComponent, location: { search:'', protocol:'https:' }, navigator: {}, performance: { now: () => 0 },
    cancelAnimationFrame(){}, requestAnimationFrame: () => 0, scrollTo(){}, matchMedia: () => ({ matches:false }) };
  ctx.window = ctx; ctx.UP = up;
  ctx.DuitkuAuth = { sesi: { fb: 1, id: up.slice(1), email: 'budi@mail.com', nama: 'Budi', via: 'google' }, punyaSandi: () => false, keluar(){}, ubahSandi: async () => ({ ok: true }), hapusAkun: async () => ({ ok: true }) };
  ctx.DuitkuCloud = { siap: Promise.resolve({ db, uid }) };
  vm.createContext(ctx);
  ORDER.forEach(f => vm.runInContext(fs.readFileSync(path.join(__dirname,'..','js',f+'.js'),'utf8'), ctx, { filename: f+'.js' }));
  return ctx;
}
const run = (c, code) => vm.runInContext(code, c);
const tunggu = ms => new Promise(r => setTimeout(r, ms));
let ok = 0;
async function test(nama, fn) { try { await fn(); ok++; console.log('  ok  ' + nama); } catch (e) { console.error('  GAGAL  ' + nama + '\n        ' + e.message); process.exitCode = 1; } }

(async () => {
  console.log('DuitKu - uji sinkronisasi cloud (Firestore tiruan)');
  const cloud = {}, ls = {}, listeners = {};
  const db = fakeFirestore(cloud, listeners), UP = '@ubudi123';
  const tambah = (c, id, k, n, t, j) => run(c, `data.push({id:${id},j:"${j||'out'}",k:"${k}",n:${n},c:"Makan",m:"",t:"${t}"});sv(KEY,data)`);
  let A;

  await test('perangkat 1: catatan baru terkirim ke cloud', async () => {
    A = device(ls, db, 'fb-uid-1', UP); await tunggu(100);
    tambah(A, 1, 'Nasi goreng', 25000, '2026-12-01'); tambah(A, 2, 'Gaji', 5000000, '2026-12-02', 'in'); tambah(A, 3, 'Bensin', 50000, '2025-11-30');
    await tunggu(1500);
    const bulan = Object.keys(cloud).filter(k => k.includes('/months/'));
    assert.deepStrictEqual(bulan.sort(), ['data/users/fb-uid-1/ledger/months/2025-11','data/users/fb-uid-1/ledger/months/2026-12']);
    assert.strictEqual(Object.keys(cloud['data/users/fb-uid-1/ledger/months/2026-12'].tx).length, 2);
  });

  await test('perangkat 2 (kosong, browser baru): catatan muncul setelah masuk', async () => {
    const B = device({}, db, 'fb-uid-1', UP); await tunggu(500);
    assert.strictEqual(run(B, 'data.length'), 3);
    assert.strictEqual(run(B, 'buildIX().all'), 5000000 - 25000 - 50000);
  });

  await test('keluar lalu masuk lagi, data lokal terhapus: catatan kembali dari cloud', async () => {
    const C = device({}, db, 'fb-uid-1', UP); await tunggu(500);
    assert.deepStrictEqual(JSON.parse(run(C, 'JSON.stringify(data.map(function(x){return x.k}).sort())')), ['Bensin','Gaji','Nasi goreng']);
  });

  await test('keluar lalu masuk lagi, data lokal masih ada: tidak ada duplikat atau hilang', async () => {
    const D = device(ls, db, 'fb-uid-1', UP); await tunggu(500);
    assert.strictEqual(run(D, 'data.length'), 3);
  });

  await test('hapus di perangkat 2 ikut terhapus di perangkat 1', async () => {
    const B = device({}, db, 'fb-uid-1', UP); await tunggu(500);
    run(B, 'data=data.filter(function(x){return x.id!==1});sv(KEY,data)'); await tunggu(1500);
    await tunggu(500);
    assert.strictEqual(run(A, 'data.length'), 2);
    assert.ok(!JSON.parse(run(A, 'JSON.stringify(data.map(function(x){return x.id}))')).includes(1));
  });

  await test('anggaran dan target ikut tersinkron', async () => {
    run(A, 'budget["2026-12"]=3000000;sv(BKEY,budget);tgs.push({id:77,k:"Laptop",n:9000000,s:0,d:""});sv(TKEY3,tgs)'); await tunggu(1500);
    const E = device({}, db, 'fb-uid-1', UP); await tunggu(500);
    assert.strictEqual(run(E, 'budget["2026-12"]'), 3000000);
    assert.strictEqual(run(E, 'tgs.length'), 1);
  });

  await test('akun lain (uid berbeda) tidak melihat catatan ini', async () => {
    const X = device({}, db, 'fb-uid-LAIN', '@ulain'); await tunggu(500);
    assert.strictEqual(run(X, 'data.length'), 0);
  });

  await test('aturan Firestore menolak: status "perm", data lokal tetap aman', async () => {
    const dbTolak = fakeFirestore({}, {}, { denied: true });
    const Y = device({}, dbTolak, 'u9', '@u9'); await tunggu(100);
    tambah(Y, 1, 'Kopi', 15000, '2026-12-03'); await tunggu(1500);
    assert.strictEqual(run(Y, 'data.length'), 1);
    assert.ok(/Akses ditolak/.test(run(Y, "$('cstat').textContent")), run(Y, "$('cstat').textContent"));
  });

  console.log(`\n${ok} lolos`);
})();
