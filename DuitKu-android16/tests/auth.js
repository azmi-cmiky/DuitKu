// Uji alur login (mode Firebase) dengan Firebase Auth tiruan. Jalankan: node tests/auth.js
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert'), nc = require('crypto');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'js', 'auth.js'), 'utf8');
const tunggu = ms => new Promise(r => setTimeout(r, ms));

function fakeFirebase(akunDb, opt) {
  opt = opt || {};
  let current = opt.sudahMasuk || null, listeners = [];
  const jadiUser = (a, prov) => ({ uid: a.uid, email: a.email, displayName: a.nama || null, photoURL: null, providerData: prov.map(p => ({ providerId: p })), updateProfile: async function (o) { a.nama = o.displayName; this.displayName = o.displayName; } });
  const kode = c => { const e = new Error(c); e.code = c; return e; };
  const auth = {
    get currentUser() { return current; },
    onAuthStateChanged(f) { setTimeout(() => f(current), 0); listeners.push(f); return () => {}; },
    async createUserWithEmailAndPassword(email, sandi) {
      if (akunDb[email]) throw kode('auth/email-already-in-use');
      akunDb[email] = { uid: 'fb-' + email, email, sandi, prov: ['password'] };
      current = jadiUser(akunDb[email], ['password']); return { user: current };
    },
    async signInWithEmailAndPassword(email, sandi) {
      const a = akunDb[email];
      if (!a || a.sandi !== sandi) throw kode('auth/invalid-credential');
      current = jadiUser(a, a.prov); return { user: current };
    },
    async signInWithPopup() {
      if (opt.popupDitutup) throw kode('auth/popup-closed-by-user');
      const email = 'budi@mail.com';
      const a = akunDb[email] || (akunDb[email] = { uid: 'fb-' + email, email, nama: 'Budi Google', prov: ['google.com'] });
      if (!a.prov.includes('google.com')) a.prov.push('google.com');
      current = jadiUser(a, a.prov); return { user: current };
    },
    async getRedirectResult() { return { user: null }; },
    async sendPasswordResetEmail(e) { auth.dikirimKe = e; },
    async signOut() { current = null; }
  };
  const fb = { apps: [], initializeApp() { fb.apps.push(1); }, auth: Object.assign(() => auth, { GoogleAuthProvider: function () { this.setCustomParameters = () => {}; }, EmailAuthProvider: { credential: (e, p) => ({ e, p }) } }), firestore: () => ({ enablePersistence: () => Promise.resolve() }) };
  return { fb, auth };
}

function halaman(opt) {
  opt = opt || {};
  const ls = opt.ls || {}, akunDb = opt.akunDb || {}, F = fakeFirebase(akunDb, opt), dimuat = [];
  const mk = () => ({ value:'', textContent:'', hidden:false, disabled:false, type:'text', autocomplete:'', tabIndex:0, clientWidth:320, className:'', classList:{add(){},remove(){},toggle(){}},
    setAttribute(){}, getAttribute(){return null}, focus(){}, querySelectorAll: () => [] });
  const els = new Proxy({}, { get: (t, k) => t[k] || (t[k] = mk()) });
  const reloaded = { n: 0 };
  const ctx = {
    console, setTimeout, clearTimeout, Promise, JSON, Date, Math, Object, String, Array, Number, Uint8Array, TextEncoder, parseInt, encodeURIComponent, decodeURIComponent, atob: x => Buffer.from(x,'base64').toString('binary'),
    crypto: nc.webcrypto, location: { protocol: 'https:', reload() { reloaded.n++; } },
    localStorage: { getItem: k => (k in ls ? ls[k] : null), setItem: (k,v) => { ls[k] = String(v); }, removeItem: k => { delete ls[k]; }, key: i => Object.keys(ls)[i] || null, get length(){ return Object.keys(ls).length; } },
    document: {
      readyState: 'complete', addEventListener(){},
      getElementById: id => els[id],
      createElement: () => ({}),
      head: { appendChild(el) { if (/firebase-app-compat/.test(el.src)) ctx.firebase = F.fb; setTimeout(() => el.onload && el.onload(), 0); } },
      body: { classList: { remove(){}, add(){} }, appendChild(el) { dimuat.push(el.src); setTimeout(() => el.onload && el.onload(), 0); } }
    },
    DUITKU_AUTH: { firebase: opt.tanpaConfig ? {} : { apiKey: 'k', authDomain: 'd', projectId: 'p', appId: 'a' } }
  };
  ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(SRC, ctx, { filename: 'auth.js' });
  return { ctx, els, ls, akunDb, F, dimuat, reloaded };
}
const submit = async (h, o) => {
  const e = h.els;
  if (o.mode === 'daftar') e.tDaftar.onclick(); else e.tMasuk.onclick();
  e.aEmail.value = o.email || ''; e.aSandi.value = o.sandi || ''; e.aNama.value = o.nama || ''; e.aKonf.value = o.konf === undefined ? o.sandi : o.konf;
  await e.aForm.onsubmit({ preventDefault(){} }); await tunggu(50);
};
let ok = 0;
async function test(n, f) { try { await f(); ok++; console.log('  ok  ' + n); } catch (e) { console.error('  GAGAL  ' + n + '\n        ' + e.message); process.exitCode = 1; } }
const sesi = h => JSON.parse(h.ls['duitku-sesi-v1'] || 'null');

(async () => {
  console.log('DuitKu - uji alur login (Firebase tiruan)');
  await tunggu(0);
  let idEmail;

  await test('daftar dengan email: sesi dibuat dan aplikasi dimuat', async () => {
    const h = halaman(); await tunggu(50);
    await submit(h, { mode: 'daftar', email: 'Budi@Mail.com', nama: 'Budi Santoso', sandi: 'rahasia123' });
    const s = sesi(h); assert.ok(s && s.fb === 1 && s.sandi === 1 && s.email === 'budi@mail.com' && s.nama === 'Budi Santoso', JSON.stringify(s));
    assert.ok(h.dimuat.includes('js/sync.js') && h.dimuat.includes('js/app.js'));
    assert.strictEqual(h.ctx.UP, '@' + s.id); idEmail = s.id;
    assert.ok(h.F.auth.currentUser);
  });

  await test('daftar dengan email yang sama dua kali ditolak', async () => {
    const akunDb = { 'budi@mail.com': { uid: 'x', email: 'budi@mail.com', sandi: 'rahasia123', prov: ['password'] } };
    const h = halaman({ akunDb }); await tunggu(50);
    await submit(h, { mode: 'daftar', email: 'budi@mail.com', nama: 'Budi', sandi: 'rahasia123' });
    assert.ok(/sudah terdaftar/.test(h.els.aErr.textContent), h.els.aErr.textContent); assert.strictEqual(sesi(h), null);
  });

  await test('masuk dengan sandi salah ditolak, sandi benar berhasil', async () => {
    const akunDb = { 'budi@mail.com': { uid: 'x', email: 'budi@mail.com', sandi: 'rahasia123', prov: ['password'] } };
    const h = halaman({ akunDb }); await tunggu(50);
    await submit(h, { mode: 'masuk', email: 'budi@mail.com', sandi: 'salahsalah1' });
    assert.ok(/salah/.test(h.els.aErr.textContent)); assert.strictEqual(sesi(h), null);
    await submit(h, { mode: 'masuk', email: 'budi@mail.com', sandi: 'rahasia123' });
    assert.ok(sesi(h)); assert.strictEqual(sesi(h).id, idEmail, 'id data harus sama dengan saat daftar');
  });

  await test('masuk dengan Google: email sama = data sama dengan akun email', async () => {
    const h = halaman(); await tunggu(50);
    await h.els.gFake.onclick(); await tunggu(50);
    const s = sesi(h); assert.ok(s && s.via === 'google' && s.fb === 1 && s.sandi === 0, JSON.stringify(s));
    assert.strictEqual(s.id, idEmail);
  });

  await test('jendela Google ditutup: pesan jelas, tidak masuk', async () => {
    const h = halaman({ popupDitutup: true }); await tunggu(50);
    await h.els.gFake.onclick(); await tunggu(50);
    assert.ok(/ditutup/.test(h.els.aErr.textContent)); assert.strictEqual(sesi(h), null);
  });

  await test('lupa kata sandi mengirim email reset', async () => {
    const h = halaman(); await tunggu(50);
    h.els.tMasuk.onclick(); h.els.aEmail.value = 'budi@mail.com'; await h.els.aLupa.onclick(); await tunggu(20);
    assert.strictEqual(h.F.auth.dikirimKe, 'budi@mail.com'); assert.ok(/dikirim/.test(h.els.aInfo.textContent));
    assert.strictEqual(h.els.aLupa.hidden, false);
  });

  await test('sesi online berakhir: sesi lokal dihapus, diminta masuk lagi', async () => {
    const ls = { 'duitku-sesi-v1': JSON.stringify({ id: 'uabc', email: 'budi@mail.com', via: 'sandi', fb: 1, sandi: 1 }) };
    const h = halaman({ ls, sudahMasuk: null }); await tunggu(50);
    await h.ctx.DuitkuCloud.siap; await tunggu(20);
    assert.strictEqual(sesi(h), null); assert.ok(h.reloaded.n >= 1);
  });

  await test('sesi online masih ada: aplikasi terbuka langsung dan cloud siap', async () => {
    const ls = { 'duitku-sesi-v1': JSON.stringify({ id: 'uabc', email: 'budi@mail.com', via: 'sandi', fb: 1, sandi: 1 }) };
    const user = { uid: 'fb-1', email: 'budi@mail.com', providerData: [] };
    const h = halaman({ ls, sudahMasuk: user }); await tunggu(20);
    assert.ok(h.dimuat.includes('js/app.js'));
    const c = await h.ctx.DuitkuCloud.siap; assert.ok(c && c.uid === 'fb-1' && c.db);
    assert.ok(sesi(h));
  });

  await test('sesi mode lokal lama dibuang saat Firebase aktif, data tidak dihapus', async () => {
    const ls = { 'duitku-sesi-v1': JSON.stringify({ id: 'uabc', email: 'budi@mail.com', via: 'sandi' }), 'catatan-uang-v2@uabc': '[{"id":1}]' };
    const h = halaman({ ls }); await tunggu(20);
    assert.strictEqual(sesi(h), null); assert.ok(ls['catatan-uang-v2@uabc']);
  });

  await test('tanpa konfigurasi Firebase: mode lokal lama tetap jalan', async () => {
    const h = halaman({ tanpaConfig: true }); await tunggu(50);
    await submit(h, { mode: 'daftar', email: 'ani@mail.com', nama: 'Ani', sandi: 'rahasia123' });
    const s = sesi(h); assert.ok(s && !s.fb && s.via === 'sandi');
    assert.strictEqual(h.els.aLupa.hidden, true);
  });

  console.log(`\n${ok} lolos`);
})();
