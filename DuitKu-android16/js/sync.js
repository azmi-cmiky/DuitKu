/* sync.js - Sinkronisasi online antar perangkat (opsional) */
/* ===== Sinkronisasi online (db) ===== */
function lsave(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v))
  } catch (e) { }
}
var SYK = 'sync-v1' + UP, sy = ld(SYK, null) || {}, mref = null, mdoc = null, uid = null, sdb = null, remote = {}, metaR = null, applying = false, pushing = false, again = false, pushT = null, loaded = false;
sy.sh = sy.sh || {};
sy.tb = sy.tb || {};
sy.mu = sy.mu || 0;
if (!sy.mu && (Object.keys(budget).length || tgs.length)) sy.mu = 1;
function svs() {
  lsave(SYK, sy)
}
function cont(x) {
  return JSON.stringify([x.j, x.k, x.n, x.c, x.m || '', x.t, x.cl || ''])
}
function sig(tx) {
  return Object.keys(tx).sort().map(function(i) {
    return i + ':' + tx[i].u + (tx[i].d ? 'd' : '')
  }).join(',')
}
function setCloud(s, e) {
  var T = { ok: 'Tersinkron pukul ' + new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + '. Data sama di semua perangkatmu.', busy: 'Menyinkronkan...', off: 'Mode lokal: data hanya tersimpan di browser ini. Aktifkan akun online (Firebase, lihat docs/LOGIN-GOOGLE.md) agar catatan tersimpan di cloud dan ikut ke perangkat lain.', offline: 'Tidak ada koneksi atau layanan online belum bisa dijangkau. Data tetap aman di perangkat dan akan disinkronkan otomatis saat online.', slow: 'Server belum merespons. Data tetap aman di perangkat dan akan disinkronkan nanti.', perm: 'Akses ditolak oleh Firebase. Pasang aturan Firestore agar akunmu boleh menyimpan data (docs/LOGIN-GOOGLE.md, langkah 6).', ro: 'Akunmu hanya punya akses lihat, jadi data tidak bisa disimpan online.', err: 'Gagal menyinkronkan' + (e && e.code ? ' (' + e.code + ')' : '') + '. Data aman di perangkat; akan dicoba lagi sebentar lagi.' };
  $('cloud').className = 'cloud ' + (s === 'offline' ? 'slow' : s === 'perm' ? 'err' : s);
  $('cstat').textContent = T[s] || '';
}
function stamp() {
  var now = Date.now(), seen = {};
  data.forEach(function(x) {
    seen[x.id] = 1;
    var c = cont(x);
    if (sy.sh[x.id] !== c) {
      x.u = now;
      sy.sh[x.id] = c;
      delete sy.tb[x.id]
    }
  });
  Object.keys(sy.sh).forEach(function(id) {
    if (!seen[id]) {
      var m = JSON.parse(sy.sh[id])[5].slice(0, 7);
      sy.tb[id] = { m: m, u: now };
      delete sy.sh[id]
    }
  });
  lsave(KEY, data);
  svs();
}
function allDocs() {
  var D = {};
  data.forEach(function(x) {
    var m = x.t.slice(0, 7);
    (D[m] || (D[m] = {}))[x.id] = { j: x.j, k: x.k, n: x.n, c: x.c, m: x.m || '', t: x.t, cl: x.cl || '', u: x.u || 0 }
  });
  Object.keys(sy.tb).forEach(function(id) {
    var m = sy.tb[id].m;
    (D[m] || (D[m] = {}))[id] = { d: 1, u: sy.tb[id].u }
  });
  return D;
}
function applyRemote() {
  var ch = false, idx = {}, rm = {}, n = 0;
  applying = true;
  data.forEach(function(x, k) {
    idx[x.id] = k
  });
  Object.keys(remote).forEach(function(m) {
    var tx = remote[m];
    Object.keys(tx).forEach(function(id) {
      var r = tx[id], k = idx[id], l = k === undefined ? null : data[k];
      var lu = l ? (l.u || 0) : (sy.tb[id] ? sy.tb[id].u : 0);
      if ((r.u || 0) <= lu) return;
      if (r.d) {
        if (l) {
          rm[k] = 1;
          n++;
          ch = true
        }
        delete sy.sh[id];
        sy.tb[id] = { m: m, u: r.u }
      }
      else {
        var rec = { id: +id, j: r.j, k: r.k, n: r.n, c: r.c, m: r.m, t: r.t, cl: r.cl || '', u: r.u };
        if (l) data[k] = rec; else {
          idx[id] = data.length;
          data.push(rec)
        }
        sy.sh[id] = cont(rec);
        delete sy.tb[id];
        ch = true
      }
    })
  });
  if (n) data = data.filter(function(x, k) {
    return !rm[k]
  });
  if (ch) {
    ixDirty = true;
    lsave(KEY, data);
    svs();
    render()
  }
  applying = false;
}
async function push() {
  if (!sdb || !uid) return;
  if (pushing) {
    again = true;
    return
  }
  pushing = true;
  setCloud('busy');
  try {
    stamp();
    var D = allDocs(), ks = Object.keys(D);
    for (var i = 0; i < ks.length; i++) {
      var d = D[ks[i]];
      if (sig(d) !== sig(remote[ks[i]] || {})) {
        await mref.doc(ks[i]).set({ tx: d });
        remote[ks[i]] = d
      }
    }
    if (sy.mu > ((metaR && metaR.u) || 0)) {
      await mdoc.set({ u: sy.mu, budget: budget, tgs: tgs });
      metaR = { u: sy.mu }
    }
    setCloud('ok');
  } catch (e) {
    if (e && e.code === 'permission-denied') setCloud('perm');
    else if (e && e.code === 'invalid_argument') setCloud('ro');
    else {
      setCloud('err', e);
      setTimeout(schedPush, 15000)
    }
  }
  pushing = false;
  if (again) {
    again = false;
    schedPush()
  }
}
function schedPush() {
  clearTimeout(pushT);
  pushT = setTimeout(push, 800)
}
window.syncHook = function(k) {
  if (applying) return;
  if (k === BKEY || k === TKEY3) {
    sy.mu = Date.now();
    svs()
  }
  if (k === KEY || k === BKEY || k === TKEY3) schedPush();
};
$('cnow').onclick = function() {
  if (!sdb) {
    setCloud('off');
    return
  }
  push()
};
(async function() {
  setCloud('busy');
  var u = null, d = null, fbMode = !!(window.DuitkuAuth && window.DuitkuAuth.sesi && window.DuitkuAuth.sesi.fb);
  if (window.DuitkuCloud) {
    try {
      var cl = await window.DuitkuCloud.siap;
      if (cl) {
        d = cl.db;
        uid = cl.uid
      }
    } catch (e) { }
  }
  if (!d) {
    try {
      u = await window.claude.use('user');
      d = await window.claude.use('db')
    } catch (e) { }
    if (u && d) {
      try {
        uid = await u.id()
      } catch (e) { }
    }
  }
  if (!d || !uid) {
    setCloud(fbMode ? 'offline' : 'off');
    return
  }
  sdb = d;
  var base = 'data/users/' + uid;
  mref = d.doc(base + '/ledger').collection('months');
  mdoc = d.doc(base + '/meta');
  stamp();
  var slow = setTimeout(function() {
    if (!loaded) setCloud('slow')
  }, 10000);
  mref.onSnapshot(function(q) {
    q.docs.forEach(function(s) {
      var v = s.data();
      remote[s.id] = (v && v.tx) || {}
    });
    loaded = true;
    clearTimeout(slow);
    applyRemote();
    schedPush();
  }, function(e) {
    setCloud('err', e)
  });
  mdoc.onSnapshot(function(s) {
    var v = s.exists ? s.data() : null;
    metaR = v;
    if (v && v.u > sy.mu) {
      applying = true;
      budget = v.budget || {};
      tgs = v.tgs || [];
      lsave(BKEY, budget);
      lsave(TKEY3, tgs);
      sy.mu = v.u;
      svs();
      applying = false;
      render()
    }
    else schedPush();
  }, function(e) {
    setCloud('err', e)
  });
})();
