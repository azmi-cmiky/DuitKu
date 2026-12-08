/* render.js - Render utama: saldo, anggaran, kategori, grafik harian, riwayat */
var PAL = ['#1f7a4d', '#2b7fb8', '#d89a1c', '#c4452f', '#7a5bb5', '#2aa198', '#b5568a', '#6b7a72'];
var CI = { Makan: '🍜', Transportasi: '🚌', Belanja: '🛍️', Tagihan: '🧾', Hiburan: '🎬', Kesehatan: '💊', Pendidikan: '📚', Tabungan: '💵', Gaji: '💼', 'Uang saku': '👛', Usaha: '🏪', Hadiah: '🎁', Lainnya: '✨' };
function ic(c) {
  return CI[c] || '💰'
}
var cu = { v: 0, raf: 0 };
function countTo(el, to) {
  var from = cu.v;
  cu.v = to;
  cancelAnimationFrame(cu.raf);
  if (from === to || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
    el.textContent = (to < 0 ? '-' : '') + rp(to);
    return
  }
  var t0 = performance.now();
  (function f(t) {
    var k = Math.min(1, (t - t0) / 800), e = 1 - Math.pow(1 - k, 3), v = Math.round(from + (to - from) * e);
    el.textContent = (v < 0 ? '-' : '') + rp(v);
    if (k < 1) cu.raf = requestAnimationFrame(f)
  })(t0);
}
function katLabel(x) {
  return x.c === 'Lainnya' && x.cl ? 'Lainnya: ' + x.cl : x.c
}
function animNum(el, to) {
  var from = el._v || 0;
  el._v = to;
  if (el._r && window.cancelAnimationFrame) cancelAnimationFrame(el._r);
  if (from === to || !window.requestAnimationFrame || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
    el.textContent = rp(to);
    return
  }
  var t0 = performance.now();
  (function f(t) {
    var k = Math.min(1, (t - t0) / 750), e = 1 - Math.pow(1 - k, 4), v = Math.round(from + (to - from) * e);
    el.textContent = rp(v);
    if (k < 1) el._r = requestAnimationFrame(f)
  })(t0);
}
function rowHTML(x) {
  var f = (window.Struk && Struk.has(x.id)) ? '<button class="ic ic-s" data-s="' + x.id + '" aria-label="Lihat foto struk">\ud83d\udcce</button>' : '';
  return '<li><div class="av ' + x.j + '">' + ic(x.c) + '</div><div class="t"><b>' + esc(x.k || katLabel(x)) + '</b><span>' + fmtD(x.t) + ' \u00b7 ' + esc(katLabel(x)) + (x.m ? ' \u00b7 ' + esc(x.m) : '') + '</span></div><div class="amt ' + x.j + '">' + (x.j === "in" ? "+" : "-") + rp(x.n) + '</div>' + f + '<button class="ic" data-e="' + x.id + '" aria-label="Ubah catatan">\u270e</button><button class="ic" data-d="' + x.id + '" aria-label="Hapus catatan">\u00d7</button></li>'
}
function render() {
  var X = buildIX(), B = X.m[ym] || EMPTY, tin = B.i, tout = B.o, days = new Date(+ym.slice(0, 4), +ym.slice(5), 0).getDate(), hr = [], i;
  for (i = 1; i <= days; i++)hr.push(B.dt[ym + "-" + pad(i)] || 0);
  countTo($("saldo"), X.all);
  animNum($("tin"), tin);
  animNum($("tout"), tout);
  $("bln").textContent = new Date(+ym.slice(0, 4), +ym.slice(5) - 1, 1).toLocaleDateString("id-ID", { month: "long", year: "numeric" });
  var b = getB(ym), bar = $("bBar");
  $("bInput").placeholder = b ? "Ubah anggaran (sekarang " + rp(b) + ")" : "Atur anggaran bulanan (Rp)";
  if (b > 0) {
    var p = tout / b * 100;
    bar.style.width = Math.min(p, 100) + "%";
    bar.style.background = p >= 100 ? "var(--out)" : p >= 80 ? "var(--warn)" : "var(--in)";
    $("bTxt").textContent = rp(tout) + " dari " + rp(b) + " (" + Math.round(p) + "%)";
    $("bSisa").textContent = tout > b ? "Lebih " + rp(tout - b) : "Sisa " + rp(b - tout);
    $("bNote").textContent = p >= 100 ? "Anggaran terlampaui. Kurangi pengeluaran atau naikkan anggaran." : p >= 80 ? "Waspada: " + Math.round(p) + "% anggaran sudah terpakai." : "Aman: pengeluaran masih terkendali."
  }
  else {
    bar.style.width = "0";
    $("bTxt").textContent = "Belum diatur";
    $("bSisa").textContent = "";
    $("bNote").textContent = "Isi nominal lalu tekan Simpan anggaran. Berlaku untuk bulan ini dan bulan-bulan berikutnya."
  }
  var cat = B.co, ks = Object.keys(cat).sort(function(a, c) {
    return cat[c] - cat[a]
  });
  $("cats").innerHTML = ks.length ? ks.map(function(k, ix) {
    var pc = cat[k] / tout * 100;
    return '<div class="cat"><div class="lbl"><span><i class="dot" style="background:' + PAL[ix % 8] + '"></i>' + esc(k) + '</span><span>' + rp(cat[k]) + ' · ' + Math.round(pc) + '%</span></div><div class="prog"><i style="width:' + pc + '%"></i></div></div>'
  }).join("")
    : '<span class="empty">Belum ada pengeluaran bulan ini.</span>';
  var mx = Math.max.apply(null, hr) || 1, w = 300 / days, s = "";
  hr.forEach(function(v, i) {
    var h = v / mx * 62;
    s += '<rect x="' + (i * w + w * 0.15) + '" y="' + (70 - h) + '" width="' + (w * 0.7) + '" height="' + Math.max(h, v ? 1.5 : 0.8) + '" rx="1.5" style="animation-delay:' + Math.min(i * 14, 420) + 'ms" fill="' + (v ? "var(--out)" : "var(--line)") + '"><title>Tgl ' + (i + 1) + ': ' + rp(v) + '</title></rect>'
  });
  if (tout > 0) s += '<line x1="0" x2="300" y1="' + (70 - tout / days / mx * 62) + '" y2="' + (70 - tout / days / mx * 62) + '" stroke="var(--warn)" stroke-width="1" stroke-dasharray="3 3"/>';
  s += '<text x="0" y="86" font-size="8" fill="var(--mute)">1</text><text x="150" y="86" font-size="8" fill="var(--mute)" text-anchor="middle">' + Math.ceil(days / 2) + '</text><text x="300" y="86" font-size="8" fill="var(--mute)" text-anchor="end">' + days + '</text>';
  $("harian").innerHTML = s;
  extra(B, tin, tout);
  var q = $("cari").value.toLowerCase(), fj = $("fj").value, arr = [], L = B.list, S = B.s;
  for (i = 0; i < L.length; i++) {
    if ((!fj || (fj === "struk" ? Struk.has(L[i].id) : L[i].j === fj)) && (!q || S[i].indexOf(q) > -1)) arr.push(L[i])
  }
  var more = arr.length > lim ? '<li class="empty" style="border:0"><button class="btn ghost" id="more" type="button">Tampilkan lebih banyak (' + (arr.length - lim) + ')</button></li>' : "";
  $("list").innerHTML = arr.length ? arr.slice(0, lim).map(rowHTML).join("") + more : '<li class="empty" style="border:0">Tidak ada catatan yang cocok.</li>';
  var mb = $("more");
  if (mb) mb.onclick = function() {
    lim += 50;
    render()
  };
}
