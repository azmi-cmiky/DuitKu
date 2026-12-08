/* auth.js - Gerbang masuk DuitKu: daftar akun, masuk dengan email, masuk dengan Google.
   Dimuat PERTAMA. Kode aplikasi baru dimuat setelah ada sesi, dan seluruh data disimpan
   terpisah per akun (kunci penyimpanan diberi akhiran window.UP = "@id-akun"). */
(function() {
  'use strict';
  var K = { sesi: 'duitku-sesi-v1', akun: 'duitku-akun-v1', klaim: 'duitku-data-lama-diklaim', kunci: 'duitku-kunci-v1' };
  var KUNCI_LAMA = ['catatan-uang-v2', 'anggaran-uang-v2', 'target-uang-v2', 'target-uang-v3', 'pengaturan-uang-v1', 'sync-v1'];
  var APP = ['config', 'utils', 'sheet', 'struk', 'aggregate', 'render', 'dashboard', 'laporan', 'target', 'transaksi', 'anggaran', 'xlsx-writer', 'data-tools', 'ui', 'tentang', 'pengaturan', 'kalkulator', 'app', 'sync', 'pwa'];
  var ITER = 210000;
  var cfg = window.DUITKU_AUTH || {};
  var fbCfg = cfg.firebase || {};
  var FB = !!(fbCfg.apiKey && fbCfg.projectId && fbCfg.appId);   /* true = akun online lewat Firebase */
  var $ = function(i) {
    return document.getElementById(i);
  };
  var mode = 'masuk';
  var SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  var fbAuth = null, fbDb = null, fbSiap = null;

  /* ---------- Firebase: muat SDK, Auth, Firestore ---------- */
  function muatSkrip(src) {
    return new Promise(function(ok, gagal) {
      var e = document.createElement('script');
      e.src = src;
      e.async = true;
      e.onload = ok;
      e.onerror = function() {
        gagal(new Error('muat'));
      };
      document.head.appendChild(e);
    });
  }
  function siapkanFirebase() {
    if (fbSiap) return fbSiap;
    fbSiap = (async function() {
      await muatSkrip(SDK + 'firebase-app-compat.js');
      await Promise.all([muatSkrip(SDK + 'firebase-auth-compat.js'), muatSkrip(SDK + 'firebase-firestore-compat.js')]);
      if (!firebase.apps.length) firebase.initializeApp(fbCfg);
      fbAuth = firebase.auth();
      fbDb = firebase.firestore();
      try {
        fbDb.enablePersistence({ synchronizeTabs: true }).catch(function() { });
      } catch (e) { }
      return true;
    })();
    fbSiap.catch(function() {
      fbSiap = null;
    });
    return fbSiap;
  }
  function pesanFb(e) {
    var c = e && e.code || '';
    var T = {
      'auth/invalid-email': 'Alamat email tidak valid.',
      'auth/user-not-found': 'Email atau kata sandi salah.',
      'auth/wrong-password': 'Email atau kata sandi salah.',
      'auth/invalid-credential': 'Email atau kata sandi salah.',
      'auth/invalid-login-credentials': 'Email atau kata sandi salah.',
      'auth/email-already-in-use': 'Email ini sudah terdaftar. Silakan masuk (atau pakai Google bila dulu daftar dengan Google).',
      'auth/weak-password': PESAN_SANDI,
      'auth/too-many-requests': 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.',
      'auth/network-request-failed': 'Tidak ada koneksi internet. Periksa jaringan lalu coba lagi.',
      'auth/popup-closed-by-user': 'Jendela Google ditutup sebelum selesai.',
      'auth/cancelled-popup-request': 'Jendela Google ditutup sebelum selesai.',
      'auth/unauthorized-domain': 'Alamat situs ini belum didaftarkan di Firebase (Authentication, Settings, Authorized domains).',
      'auth/operation-not-allowed': 'Metode masuk ini belum diaktifkan di Firebase (Authentication, Sign-in method).',
      'auth/requires-recent-login': 'Demi keamanan, keluar lalu masuk lagi, kemudian ulangi.',
      'auth/user-disabled': 'Akun ini dinonaktifkan.'
    };
    return T[c] || 'Terjadi kesalahan. Muat ulang halaman lalu coba lagi.';
  }

  /* ---------- penyimpanan ---------- */
  function baca(k, d) {
    try {
      var v = localStorage.getItem(k);
      return v ? JSON.parse(v) : d;
    } catch (e) {
      return d;
    }
  }
  function tulis(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
      return true;
    } catch (e) {
      return false;
    }
  }
  function hapus(k) {
    try {
      localStorage.removeItem(k);
    } catch (e) { }
  }

  /* ---------- kriptografi (WebCrypto) ---------- */
  function adaCrypto() {
    return !!(window.crypto && crypto.subtle && window.TextEncoder);
  }
  function hex(buf) {
    return Array.prototype.map.call(new Uint8Array(buf), function(b) {
      return ('0' + b.toString(16)).slice(-2);
    }).join('');
  }
  function dariHex(h) {
    var a = new Uint8Array(h.length / 2), i;
    for (i = 0; i < a.length; i++) a[i] = parseInt(h.substr(i * 2, 2), 16);
    return a;
  }
  async function sha(teks) {
    return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(teks)));
  }
  async function turunkan(sandi, garamHex, iter) {
    var kunci = await crypto.subtle.importKey('raw', new TextEncoder().encode(sandi), 'PBKDF2', false, ['deriveBits']);
    return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: dariHex(garamHex), iterations: iter, hash: 'SHA-256' }, kunci, 256));
  }
  function sama(a, b) {
    if (a.length !== b.length) return false;
    var r = 0, i;
    for (i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return r === 0;
  }
  async function idDariEmail(email) {
    return 'u' + (await sha(email)).slice(0, 16);
  }

  /* ---------- validasi ---------- */
  function emailOk(e) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
  }
  function kekuatan(p) {
    var s = 0;
    if (p.length >= 8) s++;
    if (p.length >= 12) s++;
    if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++;
    if (/\d/.test(p) && /[^A-Za-z0-9]/.test(p)) s++;
    if (p.length < 8) s = Math.min(s, 1);
    return s;
  }
  function sandiOk(p) {
    return p.length >= 8 && /[A-Za-z]/.test(p) && /\d/.test(p);
  }
  var PESAN_SANDI = 'Kata sandi minimal 8 karakter dan memuat huruf serta angka.';

  /* ---------- batas percobaan ---------- */
  function sisaKunci() {
    var k = baca(K.kunci, null);
    return k && k.sampai > Date.now() ? Math.ceil((k.sampai - Date.now()) / 1000) : 0;
  }
  function gagalMasuk() {
    var k = baca(K.kunci, { n: 0, sampai: 0 });
    k.n = (k.n || 0) + 1;
    if (k.n >= 5) k.sampai = Date.now() + Math.min(300, 15 * Math.pow(2, k.n - 5)) * 1000;
    tulis(K.kunci, k);
  }
  function berhasilMasuk() {
    hapus(K.kunci);
  }

  /* ---------- sesi ---------- */
  function sesiAktif() {
    var s = baca(K.sesi, null);
    return s && typeof s.id === 'string' && /^[A-Za-z0-9]+$/.test(s.id) ? s : null;
  }
  function klaimDataLama(id) {
    /* Data dari versi sebelum ada akun diberikan ke akun pertama yang masuk di perangkat ini. */
    try {
      if (localStorage.getItem(K.klaim)) return;
      var ada = KUNCI_LAMA.some(function(k) {
        return localStorage.getItem(k) !== null;
      });
      if (!ada) return;
      KUNCI_LAMA.forEach(function(k) {
        var v = localStorage.getItem(k);
        if (v !== null && localStorage.getItem(k + '@' + id) === null) localStorage.setItem(k + '@' + id, v);
      });
      localStorage.setItem(K.klaim, id);
    } catch (e) { }
  }
  function namaDepan(n) {
    return String(n || '').trim().split(/\s+/)[0] || '';
  }

  function api(s) {
    return {
      sesi: s,
      punyaSandi: function() {
        if (s.fb) return !!s.sandi;
        var a = baca(K.akun, {});
        return !!a[s.email];
      },
      keluar: async function() {
        if (s.fb) {
          try {
            if (fbAuth) await Promise.race([fbAuth.signOut(), new Promise(function(r) {
              setTimeout(r, 2500);
            })]);
          } catch (e) { }
        }
        hapus(K.sesi);
        location.reload();
      },
      ubahSandi: async function(lama, baru) {
        if (s.fb) {
          if (!s.sandi) return { ok: false, pesan: 'Akun ini masuk lewat Google, tidak memakai kata sandi.' };
          if (!sandiOk(baru)) return { ok: false, pesan: PESAN_SANDI };
          try {
            await siapkanFirebase();
            var u = fbAuth.currentUser || await tungguUser();
            if (!u) return { ok: false, pesan: 'Sesi online berakhir. Keluar lalu masuk lagi.' };
            await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email, lama));
            await u.updatePassword(baru);
            return { ok: true };
          } catch (e) {
            return { ok: false, pesan: (e && /wrong-password|invalid-credential|invalid-login/.test(e.code || '')) ? 'Kata sandi lama salah.' : pesanFb(e) };
          }
        }
        var a = baca(K.akun, {}), r = a[s.email];
        if (!r) return { ok: false, pesan: 'Akun ini masuk lewat Google, tidak memakai kata sandi.' };
        if (!sandiOk(baru)) return { ok: false, pesan: PESAN_SANDI };
        var h = await turunkan(lama, r.garam, r.iter);
        if (!sama(h, r.hash)) return { ok: false, pesan: 'Kata sandi lama salah.' };
        var garam = hex(crypto.getRandomValues(new Uint8Array(16)));
        a[s.email] = Object.assign({}, r, { garam: garam, iter: ITER, hash: await turunkan(baru, garam, ITER) });
        if (!tulis(K.akun, a)) return { ok: false, pesan: 'Penyimpanan browser penuh atau dinonaktifkan.' };
        return { ok: true };
      },
      hapusAkun: async function() {
        if (s.fb) {
          try {
            await siapkanFirebase();
            var u = fbAuth.currentUser || await tungguUser();
            if (u) {
              var base = fbDb.doc('data/users/' + u.uid + '/ledger');
              var snap = await base.collection('months').get();
              await Promise.all(snap.docs.map(function(d) {
                return d.ref.delete();
              }));
              await fbDb.doc('data/users/' + u.uid + '/meta').delete().catch(function() { });
              await u.delete();
            }
          } catch (e) {
            return { ok: false, pesan: pesanFb(e) };
          }
        }
        var akhir = '@' + s.id, hapusKunci = [], i;
        try {
          for (i = 0; i < localStorage.length; i++) {
            var k = localStorage.key(i);
            if (k && k.slice(-akhir.length) === akhir) hapusKunci.push(k);
          }
        } catch (e) { }
        hapusKunci.forEach(hapus);
        var a = baca(K.akun, {});
        delete a[s.email];
        tulis(K.akun, a);
        hapus(K.sesi);
        location.reload();
        return { ok: true };
      }
    };
  }

  function tungguUser() {
    return new Promise(function(ok) {
      var off = fbAuth.onAuthStateChanged(function(u) {
        off();
        ok(u);
      });
    });
  }

  /* ---------- memuat aplikasi ---------- */
  function muatAplikasi(s) {
    window.UP = '@' + s.id;
    window.DuitkuAuth = api(s);
    /* Jembatan ke sync.js: Firestore + uid Firebase. null = tidak ada cloud (offline / mode lokal). */
    window.DuitkuCloud = {
      siap: s.fb ? (async function() {
        try {
          await siapkanFirebase();
          var u = await tungguUser();
          if (!u) {
            hapus(K.sesi);
            location.reload();
            return null;
          }   /* sesi online sudah berakhir: minta masuk lagi */
          return { db: fbDb, uid: u.uid };
        } catch (e) {
          return null;
        }
      })() : Promise.resolve(null)
    };
    $('boot').hidden = false;
    $('auth').hidden = true;
    var terakhir = APP.length - 1;
    APP.forEach(function(f, i) {
      var el = document.createElement('script');
      el.src = 'js/' + f + '.js';
      el.async = false;
      el.onerror = function() {
        var p = $('bootTxt');
        if (p) p.textContent = 'Gagal memuat ' + f + '.js. Periksa koneksi lalu muat ulang halaman.';
      };
      if (i === terakhir) el.onload = function() {
        document.body.classList.remove('locked');
      };
      document.body.appendChild(el);
    });
  }
  async function mulaiSesi(u) {
    var s = { id: u.id, email: u.email, nama: u.nama || '', foto: u.foto || '', via: u.via, t: Date.now() };
    if (u.fb) {
      s.fb = 1;
      s.sandi = u.sandi ? 1 : 0;
    }
    if (!tulis(K.sesi, s)) throw new Error('simpan');
    klaimDataLama(s.id);
    muatAplikasi(s);
  }

  /* ---------- tampilan ---------- */
  function pesan(teks, jenis) {
    var e = $('aErr'), i = $('aInfo');
    e.hidden = jenis !== 'err';
    i.hidden = jenis !== 'info';
    (jenis === 'err' ? e : i).textContent = teks || '';
  }
  function sibuk(b) {
    var t = $('aKirim');
    t.disabled = b;
    t.classList.toggle('busy', b);
  }
  function setMode(m) {
    mode = m;
    pesan('');
    var daftar = m === 'daftar';
    $('tMasuk').setAttribute('aria-selected', String(!daftar));
    $('tDaftar').setAttribute('aria-selected', String(daftar));
    $('tMasuk').tabIndex = daftar ? -1 : 0;
    $('tDaftar').tabIndex = daftar ? 0 : -1;
    $('aNamaW').hidden = !daftar;
    $('aKonfW').hidden = !daftar;
    $('aStr').hidden = !daftar;
    $('aJudul').textContent = daftar ? 'Buat akun DuitKu' : 'Selamat datang kembali';
    $('aSub').textContent = daftar ? 'Daftar gratis dan mulai mencatat keuanganmu.' : 'Masuk untuk melanjutkan ke catatan keuanganmu.';
    $('aKirim').textContent = daftar ? 'Buat akun' : 'Masuk';
    $('aSandi').autocomplete = daftar ? 'new-password' : 'current-password';
    $('aForm').setAttribute('aria-labelledby', 'aJudul');
    $('aLupa').hidden = daftar || !FB;
  }
  function perbaruiKekuatan() {
    var p = $('aSandi').value, s = p ? kekuatan(p) : 0, bar = $('aStr').querySelectorAll('i'), i;
    for (i = 0; i < bar.length; i++) bar[i].className = i < s ? 's' + s : '';
    $('aStrT').textContent = p ? ['Terlalu lemah', 'Lemah', 'Cukup', 'Kuat', 'Sangat kuat'][s] : '';
  }

  /* ---------- aksi: daftar & masuk ---------- */
  async function kirim(ev) {
    ev.preventDefault();
    pesan('');
    if (!adaCrypto()) {
      pesan('Browser ini tidak mendukung penyimpanan sandi yang aman. Buka lewat HTTPS atau localhost.', 'err');
      return;
    }
    var email = $('aEmail').value.trim().toLowerCase(), sandi = $('aSandi').value;
    if (!emailOk(email)) {
      pesan('Masukkan alamat email yang valid.', 'err');
      $('aEmail').focus();
      return;
    }
    sibuk(true);
    try {
      if (FB) {
        if (!await kirimFb(email, sandi)) return;
        return;
      }
      var akun = baca(K.akun, {});
      if (mode === 'daftar') {
        var nama = $('aNama').value.trim();
        if (nama.length < 2) {
          pesan('Isi nama lengkap (minimal 2 huruf).', 'err');
          $('aNama').focus();
          return;
        }
        if (!sandiOk(sandi)) {
          pesan(PESAN_SANDI, 'err');
          $('aSandi').focus();
          return;
        }
        if (sandi !== $('aKonf').value) {
          pesan('Ulangi kata sandi tidak sama.', 'err');
          $('aKonf').focus();
          return;
        }
        if (akun[email]) {
          pesan('Email ini sudah terdaftar. Silakan masuk.', 'err');
          return;
        }
        var garam = hex(crypto.getRandomValues(new Uint8Array(16)));
        var id = await idDariEmail(email);
        akun[email] = { id: id, nama: nama, garam: garam, iter: ITER, hash: await turunkan(sandi, garam, ITER), dibuat: Date.now() };
        if (!tulis(K.akun, akun)) {
          pesan('Penyimpanan browser dinonaktifkan atau penuh, akun tidak bisa dibuat.', 'err');
          return;
        }
        await mulaiSesi({ id: id, email: email, nama: nama, via: 'sandi' });
      } else {
        var sisa = sisaKunci();
        if (sisa) {
          pesan('Terlalu banyak percobaan. Coba lagi dalam ' + sisa + ' detik.', 'err');
          return;
        }
        if (!sandi) {
          pesan('Masukkan kata sandi.', 'err');
          $('aSandi').focus();
          return;
        }
        var r = akun[email];
        /* Selalu menghitung hash agar waktu respons sama, baik akun ada maupun tidak */
        var h = await turunkan(sandi, r ? r.garam : '00'.repeat(16), r ? r.iter : ITER);
        if (!r || !sama(h, r.hash)) {
          gagalMasuk();
          pesan('Email atau kata sandi salah.', 'err');
          return;
        }
        berhasilMasuk();
        await mulaiSesi({ id: r.id, email: email, nama: r.nama, via: 'sandi' });
      }
    } catch (e) {
      pesan('Terjadi kesalahan. Muat ulang halaman lalu coba lagi.', 'err');
    } finally {
      if (!$('auth').hidden) sibuk(false);
    }
  }

  /* ---------- Firebase: daftar, masuk, Google, lupa sandi ---------- */
  async function sesiDariUser(u, namaCadangan) {
    var email = String(u.email || '').toLowerCase();
    if (!email) throw new Error('email');
    var punyaSandiFb = (u.providerData || []).some(function(p) {
      return p.providerId === 'password';
    });
    await mulaiSesi({
      id: await idDariEmail(email), email: email,
      nama: u.displayName || namaCadangan || email.split('@')[0],
      foto: /^https:\/\//.test(u.photoURL || '') ? u.photoURL : '',
      via: punyaSandiFb ? 'sandi' : 'google', fb: true, sandi: punyaSandiFb
    });
  }
  async function kirimFb(email, sandi) {
    try {
      await siapkanFirebase();
      if (mode === 'daftar') {
        var nama = $('aNama').value.trim();
        if (nama.length < 2) {
          pesan('Isi nama lengkap (minimal 2 huruf).', 'err');
          $('aNama').focus();
          return false;
        }
        if (!sandiOk(sandi)) {
          pesan(PESAN_SANDI, 'err');
          $('aSandi').focus();
          return false;
        }
        if (sandi !== $('aKonf').value) {
          pesan('Ulangi kata sandi tidak sama.', 'err');
          $('aKonf').focus();
          return false;
        }
        var c = await fbAuth.createUserWithEmailAndPassword(email, sandi);
        try {
          await c.user.updateProfile({ displayName: nama });
        } catch (e) { }
        await sesiDariUser(c.user, nama);
      } else {
        if (!sandi) {
          pesan('Masukkan kata sandi.', 'err');
          $('aSandi').focus();
          return false;
        }
        var r = await fbAuth.signInWithEmailAndPassword(email, sandi);
        await sesiDariUser(r.user);
      }
      return true;
    } catch (e) {
      pesan(e && e.message === 'muat' ? 'Layanan akun online tidak dapat dimuat. Periksa koneksi internet lalu coba lagi.' : pesanFb(e), 'err');
      return false;
    }
  }
  async function masukGoogle() {
    pesan('');
    sibuk(true);
    try {
      await siapkanFirebase();
      var prov = new firebase.auth.GoogleAuthProvider();
      prov.setCustomParameters({ prompt: 'select_account' });
      try {
        var r = await fbAuth.signInWithPopup(prov);
        await sesiDariUser(r.user);
      } catch (e) {
        if (e && /popup-blocked|operation-not-supported/.test(e.code || '')) {
          await fbAuth.signInWithRedirect(prov);
          return;
        }
        throw e;
      }
    } catch (e) {
      pesan(e && e.message === 'muat' ? 'Google tidak dapat dimuat. Periksa koneksi internet lalu coba lagi.' : pesanFb(e), 'err');
    } finally {
      if (!$('auth').hidden) sibuk(false);
    }
  }
  async function lupaSandi() {
    pesan('');
    var email = $('aEmail').value.trim().toLowerCase();
    if (!emailOk(email)) {
      pesan('Isi alamat email di atas dulu, lalu ketuk "Lupa kata sandi?".', 'err');
      $('aEmail').focus();
      return;
    }
    try {
      await siapkanFirebase();
      await fbAuth.sendPasswordResetEmail(email);
      pesan('Jika email itu terdaftar, tautan untuk membuat kata sandi baru sudah dikirim ke ' + email + '. Periksa juga folder spam.', 'info');
    } catch (e) {
      pesan(pesanFb(e), 'err');
    }
  }
  async function lanjutkanRedirect() {
    /* Kembali dari halaman Google (cara cadangan bila pop-up diblokir) */
    try {
      await siapkanFirebase();
      var r = await fbAuth.getRedirectResult();
      if (r && r.user) {
        await sesiDariUser(r.user);
        return;
      }
      if (fbAuth.currentUser) await fbAuth.signOut();   /* sisa sesi online tanpa sesi aplikasi: bersihkan */
    } catch (e) {
      if (e && e.code && e.code !== 'auth/no-auth-event') pesan(pesanFb(e), 'err');
    }
  }
  function siapkanGoogle() {
    $('gBtn').hidden = true;
    $('gFake').hidden = false;
    if (FB) {
      $('gFake').onclick = masukGoogle;
      lanjutkanRedirect();
      return;
    }
    $('gFake').onclick = function() {
      pesan('Penyimpanan online belum diaktifkan oleh pemilik aplikasi, jadi akun dan catatan hanya ada di browser ini. Isi konfigurasi Firebase di js/auth-config.js (langkah lengkap di docs/LOGIN-GOOGLE.md) agar Google dan sinkronisasi aktif.', 'info');
    };
  }

  /* ---------- mulai ---------- */
  function pasang() {
    $('tMasuk').onclick = function() {
      setMode('masuk');
    };
    $('tDaftar').onclick = function() {
      setMode('daftar');
    };
    ['tMasuk', 'tDaftar'].forEach(function(id) {
      $(id).onkeydown = function(e) {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          var m = mode === 'masuk' ? 'daftar' : 'masuk';
          setMode(m);
          $(m === 'masuk' ? 'tMasuk' : 'tDaftar').focus();
        }
      };
    });
    $('aForm').onsubmit = kirim;
    $('aLupa').onclick = lupaSandi;
    if (FB) $('aFoot').textContent = 'Akunmu tersimpan online. Catatan tersinkron otomatis, jadi tetap ada saat kamu masuk lagi dari perangkat atau browser mana pun.';
    $('aSandi').oninput = perbaruiKekuatan;
    $('aMata').onclick = function() {
      var t = $('aSandi').type === 'password';
      $('aSandi').type = t ? 'text' : 'password';
      $('aKonf').type = t ? 'text' : 'password';
      this.setAttribute('aria-pressed', String(t));
      this.setAttribute('aria-label', t ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
      this.classList.toggle('on', t);
    };
    setMode('masuk');
    siapkanGoogle();
  }
  function start() {
    /* Mode langsung: tidak meminta login dan tidak mengaktifkan profil/akun online.
       ID lokal yang sama menjaga data tetap tersimpan pada browser/perangkat ini. */
    var s = sesiAktif();
    if (!s) {
      s = { id: 'lokal', email: '', nama: '', foto: '', via: 'lokal', t: Date.now() };
      tulis(K.sesi, s);
    } else {
      /* Abaikan sesi Firebase lama agar aplikasi tetap terbuka tanpa login. */
      delete s.fb;
      s.email = '';
      s.via = 'lokal';
      tulis(K.sesi, s);
    }
    muatAplikasi(s);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
