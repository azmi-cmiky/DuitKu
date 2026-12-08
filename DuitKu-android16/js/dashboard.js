/* dashboard.js - Dashboard & laporan: donat, tren 6 bulan, KPI, sparkline, statistik */
function rpk(n) {
  return 'Rp ' + (n >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' jt' : n >= 1e3 ? Math.round(n / 1e3) + ' rb' : n)
}
function donut(co, tot) {
  var ks = Object.keys(co).sort(function(a, c) {
    return co[c] - co[a]
  }), C = 251.33, acc = 0, s = '', lg = '';
  var P = ['#1f7a4d', '#2b7fb8', '#d89a1c', '#c4452f', '#7a5bb5', '#2aa198', '#b5568a', '#6b7a72'];
  if (!ks.length) s = '<circle cx="60" cy="60" r="40" fill="none" stroke="var(--line)" stroke-width="16"/>';
  ks.forEach(function(k, i) {
    var l = co[k] / tot * C, col = P[i % 8];
    s += '<circle cx="60" cy="60" r="40" fill="none" stroke="' + col + '" stroke-width="16" stroke-dasharray="' + l + ' ' + (C - l) + '" stroke-dashoffset="' + (-acc) + '" transform="rotate(-90 60 60)"><title>' + esc(k) + '</title></circle>';
    acc += l;
    lg += '<span class="lg"><i style="background:' + col + '"></i>' + esc(k) + '</span>'
  });
  s += '<text x="60" y="58" text-anchor="middle" font-size="8" fill="var(--mute)">Total keluar</text><text x="60" y="71" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--ink)">' + rpk(tot) + '</text>';
  $('donut').innerHTML = s;
  $('leg').innerHTML = lg;
}
function tren() {
  var p = ym.split('-'), m = [], mx = 1, s = '';
  for (var i = 5; i >= 0; i--) {
    var d = new Date(+p[0], +p[1] - 1 - i, 1), k = d.getFullYear() + '-' + pad(d.getMonth() + 1), B = IX.m[k] || EMPTY;
    m.push({ l: d.toLocaleDateString('id-ID', { month: 'short' }), i: B.i, o: B.o });
    mx = Math.max(mx, B.i, B.o)
  }
  m.forEach(function(r, i) {
    var x0 = i * 50 + 9, hi = r.i / mx * 80, ho = r.o / mx * 80;
    s += '<rect x="' + x0 + '" y="' + (90 - hi) + '" width="15" height="' + Math.max(hi, .8) + '" rx="2" style="animation-delay:' + (i * 70) + 'ms" fill="var(--in)"><title>' + r.l + ' masuk: ' + rp(r.i) + '</title></rect><rect x="' + (x0 + 17) + '" y="' + (90 - ho) + '" width="15" height="' + Math.max(ho, .8) + '" rx="2" style="animation-delay:' + (i * 70 + 60) + 'ms" fill="var(--out)"><title>' + r.l + ' keluar: ' + rp(r.o) + '</title></rect><text x="' + (x0 + 16) + '" y="105" font-size="8" text-anchor="middle" fill="var(--mute)">' + r.l + '</text>'
  });
  $('tren').innerHTML = s;
}
function kpis(tin, tout, nt, ni, no, avg, days, jalan) {
  var cur = hariIni().slice(0, 7), n = tin - tout, b = getB(ym);
  var c = $('net');
  c.textContent = (n >= 0 ? 'Surplus ' : 'Defisit ') + rp(n) + ' bulan ini';
  c.className = 'chip' + (n < 0 ? ' neg' : '');
  $('k1').textContent = rp(Math.round(avg));
  $('k1s').textContent = ym === cur ? 'Proyeksi ' + rp(Math.round(avg * days)) : 'per hari';
  $('k2').textContent = nt;
  $('k2s').textContent = ni + ' masuk · ' + no + ' keluar';
  $('k3').textContent = tin ? Math.round(n / tin * 100) + '%' : '-';
  $('k3s').textContent = 'dari pemasukan';
  if (!b) {
    $('k4').textContent = '-';
    $('k4s').textContent = 'Atur anggaran dulu'
  }
  else if (ym === cur && jalan <= days) {
    var sh = (b - tout) / (days - jalan + 1);
    $('k4').textContent = sh > 0 ? rp(Math.round(sh)) : 'Rp 0';
    $('k4s').textContent = 'boleh dipakai per hari'
  }
  else {
    $('k4').textContent = rp(Math.max(b - tout, 0));
    $('k4s').textContent = 'sisa anggaran'
  }
}
function spark() {
  var p = ym.split('-'), days = new Date(+p[0], +p[1], 0).getDate(), now = hariIni(), cur = now.slice(0, 7), B = IX.m[ym] || EMPTY, base = baseBefore(ym), i;
  var n = ym === cur ? +now.slice(8) : (ym < cur ? days : 1), pts = [], c = base, mn = base, mx = base;
  for (i = 1; i <= n; i++) {
    c += B.dn[ym + '-' + pad(i)] || 0;
    pts.push(c);
    mn = Math.min(mn, c);
    mx = Math.max(mx, c)
  }
  if (pts.length < 2) pts.push(pts[0]);
  var r = (mx - mn) || 1, xy = pts.map(function(v, k) {
    return (k / (pts.length - 1) * 300).toFixed(1) + ',' + (44 - (v - mn) / r * 38).toFixed(1)
  }).join(' ');
  $('spark').innerHTML = '<defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><polygon points="0,50 ' + xy + ' 300,50" fill="url(#sg)"/><polyline points="' + xy + '" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>';
}
function recent() {
  $('onb').hidden = data.length > 0;
  var arr = [], ks = IX.keys;
  for (var i = ks.length - 1; i >= 0 && arr.length < 5; i--) {
    var L = IX.m[ks[i]].list;
    for (var j = 0; j < L.length && arr.length < 5; j++)arr.push(L[j])
  }
  $('recent').innerHTML = arr.length ? arr.map(function(x) {
    return '<li><div class="av ' + x.j + '">' + ic(x.c) + '</div><div class="t"><b>' + esc(x.k || katLabel(x)) + '</b><span>' + fmtD(x.t) + ' · ' + esc(katLabel(x)) + '</span></div><div class="amt ' + x.j + '">' + (x.j === 'in' ? '+' : '-') + rp(x.n) + '</div></li>'
  }).join('') : '<li class="empty" style="border:0">Belum ada transaksi. Buka menu Catat untuk mulai.</li>';
}
function getB(m) {
  var best = '';
  for (var k in budget) {
    if (k <= m && k > best) best = k
  }
  return best ? (+budget[best] || 0) : 0
}
function extra(B, tin, tout) {
  function bars(o, total, cls) {
    var ks = Object.keys(o).sort(function(a, c) {
      return o[c] - o[a]
    });
    return ks.length ? ks.map(function(k) {
      var pc = o[k] / total * 100;
      return '<div class="cat ' + cls + '"><div class="lbl"><span>' + esc(k) + '</span><span>' + rp(o[k]) + ' · ' + Math.round(pc) + '%</span></div><div class="prog"><i style="width:' + pc + '%"></i></div></div>'
    }).join('') : '<span class="empty">Belum ada data bulan ini.</span>'
  }
  $('catsIn').innerHTML = bars(B.ci, tin, 'inn');
  $('mets').innerHTML = bars(B.me, tout, '');
  var p = ym.split('-'), days = new Date(+p[0], +p[1], 0).getDate(), now = hariIni(), cur = now.slice(0, 7), jalan = ym === cur ? +now.slice(8) : (ym < cur ? days : 0);
  var avg = jalan ? tout / jalan : 0, big = B.big, dt = B.dt, td = null, tv = 0;
  Object.keys(dt).forEach(function(d) {
    if (dt[d] > tv) {
      tv = dt[d];
      td = d
    }
  });
  var pk = new Date(+p[0], +p[1] - 2, 1), po = (IX.m[pk.getFullYear() + '-' + pad(pk.getMonth() + 1)] || EMPTY).o;
  var rows = [
    ['Jumlah transaksi', (B.ni + B.no) + ' (' + B.ni + ' masuk, ' + B.no + ' keluar)'],
    ['Rata-rata belanja per hari', rp(Math.round(avg))],
    ['Perkiraan total belanja bulan ini', ym === cur ? rp(Math.round(avg * days)) : '-'],
    ['Belanja terbesar', big ? esc(big.k || katLabel(big)) + ' · ' + rp(big.n) : '-'],
    ['Hari paling boros', td ? new Date(td + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' }) + ' · ' + rp(tv) : '-'],
    ['Belanja dibanding bulan lalu', po ? (tout >= po ? 'Naik ' : 'Turun ') + Math.round(Math.abs(tout - po) / po * 100) + '%' : 'Belum ada data'],
    ['Uang yang tersisa', tin ? Math.round((tin - tout) / tin * 100) + '% dari pemasukan' : '-']
  ];
  donut(B.co, tout);
  laporan(B, tin, tout, po, days, jalan, avg, cur);
  tren();
  targetUI();
  recent();
  spark();
  kpis(tin, tout, B.ni + B.no, B.ni, B.no, avg, days, jalan);
  $('stat').innerHTML = rows.map(function(r) {
    return '<div class="st"><span>' + r[0] + '</span><b>' + r[1] + '</b></div>'
  }).join('');
}
