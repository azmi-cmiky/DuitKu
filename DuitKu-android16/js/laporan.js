/* laporan.js - Ringkasan laporan dengan bahasa sederhana: status, kalimat ringkas, belanja terbesar, saran */
function laporan(B, tin, tout, po, days, jalan, avg, cur) {
  var sisa = tin - tout, cls, msg, h, r, u, d, i;
  if (!tin && !tout) {
    cls = 'mute';
    msg = 'Belum ada data bulan ini'
  }
  else if (!tin) {
    cls = 'warn';
    msg = 'Belum ada pemasukan tercatat'
  }
  else {
    r = tout / tin;
    cls = r <= .7 ? 'ok' : r <= .9 ? 'warn' : 'bad';
    msg = r <= .7 ? 'Keuanganmu sehat' : r <= .9 ? 'Hati-hati, uangmu mulai menipis' : 'Boros, pengeluaran hampir atau sudah melebihi pemasukan'
  }
  h = '<div class="lap-chip lap-' + cls + '">' + ({ ok: '\u2714', warn: '!', bad: '\u2716', mute: '\u2022' })[cls] + ' ' + msg + '</div>';
  if (tin || tout) {
    h += '<p class="lap-big">Uang yang masuk: <b>' + rp(tin) + '</b></p><p class="lap-big">Uang yang keluar: <b>' + rp(tout) + '</b></p>';
    h += '<p class="lap-big">' + (sisa >= 0 ? 'Sisa uangmu: <b class="pos">' + rp(sisa) + '</b>' : 'Kekurangan: <b class="neg">' + rp(-sisa) + '</b> (pengeluaran lebih besar dari pemasukan)') + '</p>';
    if (tin) {
      u = Math.min(100, Math.round(tout / tin * 100));
      h += '<div class="lap-split" aria-hidden="true"><i class="u" style="width:' + u + '%"></i><i class="l" style="width:' + (100 - u) + '%"></i></div><div class="lap-key"><span><i class="u"></i>Terpakai ' + u + '%</span><span><i class="l"></i>Tersisa ' + (100 - u) + '%</span></div>'
    }
  }
  if (po && tout) {
    d = Math.round(Math.abs(tout - po) / po * 100);
    h += '<div class="lap-cmp">Dibanding bulan lalu, belanjamu ' + (tout > po ? '<b class="neg">naik ' + d + '%</b>' : '<b class="pos">turun ' + d + '%</b>') + ' (bulan lalu ' + rp(po) + ').</div>'
  }
  $('lapSum').innerHTML = h;

  var ks = Object.keys(B.co).sort(function(a, c) {
    return B.co[c] - B.co[a]
  });
  $('catSay').innerHTML = ks.length ? 'Uangmu paling banyak habis untuk <b>' + esc(ks[0]) + '</b> (' + Math.round(B.co[ks[0]] / tout * 100) + '%, ' + rp(B.co[ks[0]]) + ').' : 'Belum ada pengeluaran bulan ini.';
  var lk = Object.keys(B.lo || {}).sort(function(a, c) {
    return B.lo[c].n - B.lo[a].n
  });
  $('lainInfo').innerHTML = lk.length ? '<div class="lain-info"><b>Rincian "Lainnya":</b> ' + lk.slice(0, 6).map(function(k) {
    return esc(B.lo[k].l) + ' (' + rp(B.lo[k].n) + ')'
  }).join(', ') + '</div>' : '';

  var out = B.list.filter(function(x) {
    return x.j === 'out'
  }).sort(function(a, c) {
    return c.n - a.n
  }).slice(0, 5);
  $('top5').innerHTML = out.length ? out.map(function(x, n) {
    return '<li><div class="rank">' + (n + 1) + '</div><div class="t"><b>' + esc(x.k || katLabel(x)) + '</b><span>' + fmtD(x.t) + ' \u00b7 ' + esc(katLabel(x)) + '</span></div><div class="amt out">-' + rp(x.n) + '</div></li>'
  }).join('') : '<li class="empty" style="border:0">Belum ada pengeluaran bulan ini.</li>';

  var T = [], b = getB(ym);
  if (!tin && !tout) T.push(['\ud83d\udcdd', 'Mulai dengan mencatat transaksi pertamamu di menu Catat.']);
  else {
    if (!tin) T.push(['\ud83d\udcbc', 'Kamu belum mencatat pemasukan bulan ini. Catat gaji atau uang saku agar laporan lebih akurat.']);
    if (ks.length && tout && ks[0] !== 'Tabungan' && B.co[ks[0]] / tout >= .4) T.push(['\ud83c\udfaf', esc(ks[0]) + ' memakai ' + Math.round(B.co[ks[0]] / tout * 100) + '% dari pengeluaranmu. Coba kurangi di sini dulu.']);
    if (b && tout > b) T.push(['\u26a0\ufe0f', 'Pengeluaranmu sudah melewati anggaran (' + rp(b) + '). Tahan dulu belanja yang tidak penting.']);
    else if (b && tout >= b * .8) T.push(['\u23f3', 'Sudah ' + Math.round(tout / b * 100) + '% anggaran terpakai. Atur sisa belanja dengan hati-hati.']);
    if (po && tout > po * 1.2) T.push(['\ud83d\udcc8', 'Belanja bulan ini naik lebih dari 20% dari bulan lalu. Cek 5 belanja terbesar di atas.']);
    if (B.co.Lainnya && tout && B.co.Lainnya / tout >= .2) T.push(['\ud83c\udff7\ufe0f', 'Pengeluaran "Lainnya" cukup besar. Tulis keterangannya agar mudah dilacak.']);
    if (ym === cur && tin && avg * days > tin) T.push(['\ud83d\udd2e', 'Dengan kecepatan belanja sekarang, pengeluaranmu bisa melebihi pemasukan sebelum bulan berakhir.']);
    if (tin && sisa / tin >= .2) T.push(['\ud83c\udf31', 'Bagus! Uangmu masih banyak tersisa. Sisihkan sebagian ke target tabungan.']);
    if (!T.length) T.push(['\ud83d\udc4d', 'Pengeluaranmu terkendali. Pertahankan kebiasaan ini!']);
  }
  $('tips').innerHTML = T.slice(0, 4).map(function(t) {
    return '<div class="tip"><span>' + t[0] + '</span><div>' + t[1] + '</div></div>'
  }).join('');
}
