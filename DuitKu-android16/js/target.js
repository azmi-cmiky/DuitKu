/* target.js - Target tabungan: daftar target, setor dan tarik */
var TKEY3 = 'target-uang-v3' + UP, tgs = ld(TKEY3, null);
if (!tgs) {
  var oldT = ld(TKEY, null);
  tgs = oldT && oldT.n ? [{ id: Date.now(), k: oldT.k, n: oldT.n, s: 0, d: '' }] : []
}
function targetUI() {
  var h = '', sel = $('dSel'), cur = sel.value, now = hariIni();
  tgs.forEach(function(t) {
    var pc = Math.min(100, t.s / t.n * 100), sub = '';
    if (t.s >= t.n) sub = 'Target tercapai!';
    else if (t.d) {
      var dl = Math.ceil((new Date(t.d + 'T00:00:00') - new Date(now + 'T00:00:00')) / 864e5);
      if (dl < 0) sub = 'Lewat tenggat ' + (-dl) + ' hari. Kurang ' + rp(t.n - t.s);
      else sub = dl + ' hari lagi · perlu ' + rp(Math.ceil((t.n - t.s) / Math.max(1, Math.ceil(dl / 30)))) + ' per bulan'
    }
    else sub = 'Kurang ' + rp(t.n - t.s);
    h += '<div class="tgi"><div class="top"><b>' + esc(t.k) + '</b><button class="ic" data-td="' + t.id + '" aria-label="Hapus target">×</button></div><div class="lbl"><span>' + rp(t.s) + ' dari ' + rp(t.n) + '</span><span>' + Math.round(pc) + '%</span></div><div class="prog"><i style="width:' + pc + '%"></i></div><small>' + sub + '</small></div>'
  });
  $('tList').innerHTML = h || '<span class="empty">Belum ada target. Tambahkan di bawah.</span>';
  sel.innerHTML = tgs.map(function(t) {
    return '<option value="' + t.id + '">' + esc(t.k) + '</option>'
  }).join('');
  if (cur) sel.value = cur;
}
$('tList').onclick = function(e) {
  var b = e.target.closest('button');
  if (!b) return;
  var id = b.getAttribute('data-td');
  tgs = tgs.filter(function(t) {
    return String(t.id) !== id
  });
  sv(TKEY3, tgs);
  targetUI()
};
$('tSet').onclick = function() {
  var n = parseInt($('tJml').value, 10);
  if (!(n > 0)) {
    $('tJml').focus();
    return
  }
  tgs.push({ id: Date.now(), k: $('tNama').value.trim() || 'Target tabungan', n: n, s: 0, d: $('tTgl').value || '' });
  sv(TKEY3, tgs);
  $('tNama').value = '';
  $('tJml').value = '';
  $('tTgl').value = '';
  targetUI();
  toast('Target ditambahkan')
};
function setor(sg) {
  var id = $('dSel').value, n = parseInt($('dJml').value, 10);
  if (!id) {
    toast('Buat target dulu');
    return
  }
  if (!(n > 0)) {
    $('dJml').focus();
    return
  }
  var t = tgs.filter(function(x) {
    return String(x.id) === id
  })[0];
  if (!t) return;
  if (sg < 0 && n > t.s) {
    toast('Saldo tabungan tidak cukup');
    return
  }
  t.s += sg * n;
  sv(TKEY3, tgs);
  if ($('dCat').checked) {
    data.push({ id: Date.now(), j: sg > 0 ? 'out' : 'in', k: (sg > 0 ? 'Setor: ' : 'Tarik: ') + t.k, n: n, c: 'Tabungan', m: 'Transfer', t: hariIni() });
    sv(KEY, data);
    render()
  }
  $('dJml').value = '';
  targetUI();
  toast(sg > 0 ? 'Setoran dicatat' : 'Penarikan dicatat');
}
$('dIn').onclick = function() {
  setor(1)
};
$('dOut').onclick = function() {
  setor(-1)
};
