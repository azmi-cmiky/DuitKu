/* kalkulator.js - Kalkulator standar + ilmiah.
   Mesin hitung memakai parser sendiri (tanpa eval): urutan operasi, tanda kurung, pangkat, persen,
   fungsi ilmiah, derajat/radian. Ada memori (MC MR M+ M- MS), riwayat per akun, dan dukungan keyboard. */
(function() {
  'use strict';

  /* ================= Mesin hitung (murni, bisa diuji tanpa DOM) ================= */
  var FUNGSI = { sqrt: 1, sin: 1, cos: 1, tan: 1, ln: 1, log: 1 };
  var KONSTANTA = { pi: Math.PI, euler: Math.E };

  function galat(kode) {
    var e = new Error(kode);
    e.kode = kode;
    return e;
  }

  function tokenisasi(s) {
    var t = [], i = 0, m;
    while (i < s.length) {
      var c = s.charAt(i);
      if (c === ' ') {
        i++;
        continue;
      }
      var sisa = s.slice(i);
      if ((m = /^(?:\d+\.?\d*|\.\d+)(?:e[+\-]?\d+)?/.exec(sisa))) {
        t.push({ k: 'n', v: parseFloat(m[0]) });
        i += m[0].length;
        continue;
      }
      if ((m = /^[a-z]+/.exec(sisa))) {
        if (KONSTANTA.hasOwnProperty(m[0])) t.push({ k: 'n', v: KONSTANTA[m[0]] });
        else if (FUNGSI.hasOwnProperty(m[0])) t.push({ k: 'f', v: m[0] });
        else throw galat('format');
        i += m[0].length;
        continue;
      }
      if ('+-*/^%()'.indexOf(c) >= 0) {
        t.push({ k: 'o', v: c });
        i++;
        continue;
      }
      throw galat('format');
    }
    return t;
  }

  function bersih(v) {
    return Math.abs(v) < 1e-12 ? 0 : +v.toPrecision(14);
  }

  /* hitung("100000+10%") = 110000. opsi.derajat: sudut dalam derajat (bawaan true) */
  function hitung(src, opsi) {
    var derajat = !opsi || opsi.derajat !== false;
    var T = tokenisasi(String(src)), p = 0;
    if (!T.length) return 0;
    function adaOp(o) {
      var t = T[p];
      return !!t && t.k === 'o' && t.v === o;
    }
    function mulaiPrimer() {
      var t = T[p];
      return !!t && (t.k === 'n' || t.k === 'f' || (t.k === 'o' && t.v === '('));
    }

    function ekspresi() {
      var kiri = suku();
      while (adaOp('+') || adaOp('-')) {
        var o = T[p++].v, kanan = suku();
        /* Gaya kalkulator belanja: 200000-15% = 200000 - (15% dari 200000) */
        var rv = kanan.pct ? kiri.v * kanan.v : kanan.v;
        kiri = { v: o === '+' ? kiri.v + rv : kiri.v - rv, pct: false };
      }
      return kiri;
    }
    function suku() {
      var kiri = unari();
      for (; ;) {
        if (adaOp('*') || adaOp('/')) {
          var o = T[p++].v, kanan = unari();
          if (o === '/' && kanan.v === 0) throw galat('nol');
          kiri = { v: o === '*' ? kiri.v * kanan.v : kiri.v / kanan.v, pct: false };
        } else if (mulaiPrimer()) {            /* perkalian tersirat: 2π, 3(4+1), (2)(3) */
          kiri = { v: kiri.v * unari().v, pct: false };
        } else break;
      }
      return kiri;
    }
    function unari() {
      if (adaOp('-')) {
        p++;
        var x = unari();
        return { v: -x.v, pct: x.pct };
      }
      if (adaOp('+')) {
        p++;
        return unari();
      }
      return pangkat();
    }
    function pangkat() {
      var dasar = pasca();
      if (adaOp('^')) {
        p++;
        var e = unari();
        return { v: Math.pow(dasar.v, e.v), pct: false };
      }
      return dasar;
    }
    function pasca() {
      var x = primer(), pct = false;
      while (adaOp('%')) {
        p++;
        x = x / 100;
        pct = true;
      }
      return { v: x, pct: pct };
    }
    function tutup() {
      if (adaOp(')')) p++; else if (p < T.length) throw galat('format');
    }  /* ")" yang kurang di akhir dimaafkan */
    function primer() {
      var t = T[p];
      if (!t) throw galat('format');
      if (t.k === 'n') {
        p++;
        return t.v;
      }
      if (t.k === 'f') {
        p++;
        if (!adaOp('(')) throw galat('format');
        p++;
        var a = ekspresi().v;
        tutup();
        return terapkan(t.v, a);
      }
      if (adaOp('(')) {
        p++;
        var v = ekspresi().v;
        tutup();
        return v;
      }
      throw galat('format');
    }
    function terapkan(nama, a) {
      var r;
      switch (nama) {
        case 'sqrt':
          if (a < 0) throw galat('domain');
          return Math.sqrt(a);
        case 'ln':
          if (a <= 0) throw galat('domain');
          return Math.log(a);
        case 'log':
          if (a <= 0) throw galat('domain');
          return bersih(Math.log10(a));
        default:
          r = derajat ? a * Math.PI / 180 : a;
          if (nama === 'sin') return bersih(Math.sin(r));
          if (nama === 'cos') return bersih(Math.cos(r));
          if (Math.abs(Math.cos(r)) < 1e-12) throw galat('domain');
          return bersih(Math.tan(r));
      }
    }

    var hasil = ekspresi();
    if (p < T.length) throw galat('format');
    if (!isFinite(hasil.v)) throw galat('domain');
    return hasil.v === 0 ? 0 : +hasil.v.toPrecision(15);
  }

  /* des: -1 = otomatis (hingga 8 desimal), 0/2/4 = tetap */
  function format(n, des) {
    if (typeof n !== 'number' || !isFinite(n)) return 'Error';
    var a = Math.abs(n), s;
    if (a >= 1e15 || (a > 0 && a < 1e-9)) {
      s = n.toExponential(des >= 0 ? des : 6);
      if (des < 0) s = s.replace(/\.?0+e/, 'e');
      return s.replace('.', ',').replace('e+', 'E').replace('e', 'E');
    }
    s = n.toFixed(des >= 0 ? des : 8);
    if (des < 0 && s.indexOf('.') >= 0) s = s.replace(/\.?0+$/, '');
    var neg = s.charAt(0) === '-';
    if (neg) s = s.slice(1);
    var bag = s.split('.');
    bag[0] = bag[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    var out = bag.join(',');
    if (neg && /[1-9]/.test(out)) out = '-' + out;
    return out;
  }

  var PESAN = { nol: 'Tidak dapat dibagi nol', domain: 'Input tidak valid', format: 'Format tidak valid' };

  window.DuitkuCalc = window.DuitkuCalc || {};
  window.DuitkuCalc.hitung = hitung;
  window.DuitkuCalc.format = format;

  /* ================= Antarmuka ================= */
  var elExpr = $('calcExpr'), elRes = $('calcRes'), grid = $('calcGrid');
  if (!elExpr || !elRes || !grid) return;

  var HKEY = 'kalkulator-riwayat-v1' + UP, MKEY = 'kalkulator-memori-v1' + UP;
  var expr = '', lastAns = 0, justEval = false, galatAktif = false;
  var memori = +ld(MKEY, 0) || 0;
  var riwayat = ld(HKEY, []);
  if (!Array.isArray(riwayat)) riwayat = [];

  function pf() {
    return (typeof pref !== 'undefined' && pref) ? pref : { des: -1, sudut: 'deg', kalk: 'std', getar: true, pindah: true };
  }
  function derajat() {
    return pf().sudut !== 'rad';
  }
  function fmt(n) {
    return format(n, pf().des);
  }
  function hit(s) {
    return hitung(s, { derajat: derajat() });
  }

  /* Tampilan ekspresi: ASCII internal -> simbol yang enak dibaca */
  function cantik(s) {
    if (!s) return '0';
    return s.replace(/\d+(?:\.\d*)?|\.\d+/g, function(n) {
      var b = n.split('.');
      b[0] = b[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
      return b.join(',');
    }).replace(/euler/g, 'e').replace(/pi/g, 'π').replace(/sqrt\(/g, '√(')
      .replace(/\*/g, '×').replace(/\//g, '÷').replace(/-/g, '−');
  }

  /* Untuk pratinjau: buang operator/fungsi menggantung, tutup kurung yang kurang */
  function siapHitung(s) {
    var prev;
    do {
      prev = s;
      s = s.replace(/[+\-*/^]+$/, '').replace(/(?:sqrt|sin|cos|tan|ln|log)?\($/, '');
    } while (s !== prev);
    var buka = (s.match(/\(/g) || []).length - (s.match(/\)/g) || []).length;
    while (buka-- > 0) s += ')';
    return s;
  }

  function ukuranHasil(teks) {
    elRes.classList.toggle('sm', teks.length > 11 && teks.length <= 16);
    elRes.classList.toggle('xs', teks.length > 16);
  }
  function tampilHasil(teks, err) {
    elRes.textContent = teks;
    ukuranHasil(teks);
    elRes.classList.toggle('err', !!err);
    galatAktif = !!err;
  }
  function perbarui() {
    elExpr.textContent = cantik(expr);
    if (!expr) {
      lastAns = 0;
      tampilHasil('0');
      return;
    }
    try {
      lastAns = hit(siapHitung(expr));
      tampilHasil(fmt(lastAns));
    }
    catch (e) {
      if (elRes.classList.contains('err')) tampilHasil(fmt(lastAns));
    }
  }

  /* ----- memori & riwayat ----- */
  function simpanMemori() {
    sv(MKEY, memori);
    lencanaMemori();
  }
  function lencanaMemori() {
    var m = $('calcMem');
    if (m) m.hidden = !memori;
    var mr = document.querySelector('[data-c="MR"]');
    if (mr) mr.title = memori ? 'Memori: ' + fmt(memori) : 'Memori kosong';
  }
  function tambahRiwayat(e, r, v) {
    riwayat.unshift({ e: e, r: r, v: v });
    if (riwayat.length > 30) riwayat.length = 30;
    sv(HKEY, riwayat);
    gambarRiwayat();
  }
  function gambarRiwayat() {
    var box = $('calcHist'), cnt = $('calcHistN');
    if (cnt) cnt.textContent = riwayat.length ? String(riwayat.length) : '';
    if (!box) return;
    box.textContent = '';
    if (!riwayat.length) {
      var kosong = document.createElement('p');
      kosong.className = 'note';
      kosong.textContent = 'Belum ada perhitungan.';
      box.appendChild(kosong);
      return;
    }
    riwayat.forEach(function(h, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'hrow';
      b.setAttribute('data-i', i);
      var a = document.createElement('span');
      a.className = 'he';
      a.textContent = h.e;
      var c = document.createElement('b');
      c.className = 'hr';
      c.textContent = '= ' + h.r;
      b.appendChild(a);
      b.appendChild(c);
      box.appendChild(b);
    });
    var hp = document.createElement('button');
    hp.type = 'button';
    hp.className = 'btn ghost';
    hp.id = 'calcHistClr';
    hp.textContent = 'Hapus riwayat';
    box.appendChild(hp);
  }

  /* ----- input ----- */
  function akhir(s) {
    return s.charAt(s.length - 1);
  }
  function mulaiBaru() {
    if (justEval) {
      expr = '';
      justEval = false;
    }
  }
  function tambah(teks) {
    if (expr.length + teks.length > 120) return;
    expr += teks;
  }

  function tekanDigit(k) {
    mulaiBaru();
    var seg = (/(?:\d+\.?\d*|\.\d*)$/.exec(expr) || [''])[0];
    if (/[a-z]$/.test(expr)) {
      tambah('*');
      seg = '';
    }    /* setelah π atau e */
    if (seg.replace('.', '').length >= 15) return;
    if (seg === '0' && (k === '0' || k === '000')) return;
    if (seg === '0') {
      expr = expr.slice(0, -1) + (k === '000' ? '0' : k);
      return;
    }
    if (seg === '' && k === '000') {
      tambah('0');
      return;
    }
    tambah(k);
  }
  function tekanOperator(k) {
    justEval = false;
    if (!expr) {
      if (k === '-') tambah('-');
      return;
    }
    if (akhir(expr) === '(') {
      if (k === '-') tambah('-');
      return;
    }
    if (/[+\-*/^]$/.test(expr)) {
      if (k === '-' && /[*/^]$/.test(expr)) {
        tambah('-');
        return;
      }
      expr = expr.replace(/[+\-*/^]+$/, '');
      if (!expr) {
        if (k === '-') tambah('-');
        return;
      }
    }
    tambah(k);
  }
  function tekanTitik() {
    mulaiBaru();
    var seg = (/(?:\d+\.?\d*|\.\d*)$/.exec(expr) || [''])[0];
    if (seg.indexOf('.') >= 0) return;
    if (seg) tambah('.'); else {
      if (/[a-z)]$/.test(expr)) tambah('*');
      tambah('0.');
    }
  }
  function ubahTanda() {
    if (!expr) return;
    var m = /(^|[+\-*/^(])(-?)(\d+\.?\d*(?:e[+\-]?\d+)?|\.\d+)$/.exec(expr);
    if (!m) return;
    var awal = m.index + m[1].length;
    expr = expr.slice(0, awal) + (m[2] ? '' : '-') + m[3];
    justEval = false;
  }
  function hapusSatu() {
    if (justEval) {
      expr = '';
      justEval = false;
      return;
    }
    expr = expr.replace(/(?:sqrt\(|sin\(|cos\(|tan\(|ln\(|log\(|euler|pi|[\s\S])$/, '');
  }
  function samaDengan() {
    if (!expr) return;
    var sumber = siapHitung(expr);
    if (!sumber) return;
    try {
      var v = hit(sumber), tampil = fmt(v);
      tambahRiwayat(cantik(sumber), tampil, v);
      elExpr.textContent = cantik(sumber) + ' =';
      lastAns = v;
      expr = String(v);
      justEval = true;
      tampilHasil(tampil);
    } catch (e) {
      tampilHasil(PESAN[e && e.kode] || PESAN.format, true);
    }
  }
  function sisipNilai(v) {   /* untuk MR dan Ans */
    mulaiBaru();
    if (/[\d.)]$|[a-z]$/.test(expr)) tambah('*');
    tambah(String(v));
  }

  function tekan(k) {
    if (galatAktif && k !== 'AC' && k !== 'DEL') {
      galatAktif = false;
    }
    switch (k) {
      case 'AC':
        expr = '';
        justEval = false;
        lastAns = 0;
        galatAktif = false;
        break;
      case 'DEL':
        hapusSatu();
        break;
      case '=':
        samaDengan();
        return;
      case '+': case '-': case '*': case '/': case '^':
        tekanOperator(k);
        break;
      case '%':
        if (/[\d)%]$/.test(expr)) {
          justEval = false;
          tambah('%');
        }
        break;
      case '.':
        tekanTitik();
        break;
      case 'NEG':
        ubahTanda();
        break;
      case '(':
        mulaiBaru();
        if (/[\d.)%]$|[a-z]$/.test(expr)) tambah('*');
        tambah('(');
        break;
      case ')':
        if ((expr.match(/\(/g) || []).length > (expr.match(/\)/g) || []).length && !/[+\-*/^(]$/.test(expr)) tambah(')');
        break;
      case 'pi': case 'euler':
        mulaiBaru();
        if (/[\d.)%]$|[a-z]$/.test(expr)) tambah('*');
        tambah(k);
        break;
      case 'sqrt(': case 'sin(': case 'cos(': case 'tan(': case 'ln(': case 'log(':
        mulaiBaru();
        if (/[\d.)%]$|[a-z]$/.test(expr)) tambah('*');
        tambah(k);
        break;
      case 'SQ':
        if (/[\d)]$|[a-z]$/.test(expr)) {
          justEval = false;
          tambah('^2');
        }
        break;
      case 'INV':
        if (expr && !/[+\-*/^(]$/.test(expr)) {
          expr = '1/(' + expr + ')';
          justEval = false;
        }
        break;
      case 'ANS':
        sisipNilai(lastAns);
        break;
      case 'DEG':
        pf().sudut = derajat() ? 'rad' : 'deg';
        if (typeof simpanPref === 'function') simpanPref();
        atur();
        break;
      case 'MC':
        memori = 0;
        simpanMemori();
        toast('Memori dikosongkan');
        return;
      case 'MR':
        if (!memori) {
          toast('Memori kosong');
          return;
        }
        sisipNilai(memori);
        break;
      case 'MS':
        if (isFinite(lastAns) && expr) {
          memori = lastAns;
          simpanMemori();
          toast('Disimpan ke memori');
        }
        return;
      case 'M+':
        if (expr) {
          memori += lastAns;
          simpanMemori();
          toast('Ditambahkan ke memori');
        }
        return;
      case 'M-':
        if (expr) {
          memori -= lastAns;
          simpanMemori();
          toast('Dikurangi dari memori');
        }
        return;
      default:
        if (/^\d+$/.test(k)) tekanDigit(k);
    }
    if (k === 'AC') {
      elExpr.textContent = '0';
      tampilHasil('0');
      return;
    }
    perbarui();
  }

  /* ----- mode & pengaturan ----- */
  function atur() {
    var sci = pf().kalk === 'sci';
    var panel = $('calcSci');
    if (panel) panel.hidden = !sci;
    document.querySelectorAll('#calcMode button').forEach(function(b) {
      var on = b.getAttribute('data-m') === (sci ? 'sci' : 'std');
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var ang = $('calcAng');
    if (ang) {
      ang.hidden = !sci;
      ang.textContent = derajat() ? 'DEG' : 'RAD';
    }
    var tb = document.querySelector('[data-c="DEG"]');
    if (tb) tb.textContent = derajat() ? 'DEG' : 'RAD';
    lencanaMemori();
    if (expr && !justEval) perbarui();
    else if (justEval && isFinite(lastAns)) tampilHasil(fmt(lastAns));
  }
  var modeBox = $('calcMode');
  if (modeBox) modeBox.onclick = function(e) {
    var b = e.target.closest('button[data-m]');
    if (!b) return;
    pf().kalk = b.getAttribute('data-m');
    if (typeof simpanPref === 'function') simpanPref();
    if (typeof isiForm === 'function') isiForm();
    if (typeof tandaiSeg === 'function') tandaiSeg();
    atur();
  };

  grid.onclick = function(e) {
    var b = e.target.closest('button[data-c]');
    if (!b) return;
    if (pf().getar && navigator.vibrate) navigator.vibrate(8);
    tekan(b.getAttribute('data-c'));
  };
  var panelSci = $('calcSci'), panelMem = $('calcMemRow'), panelUtil = $('calcUtil');
  [panelSci, panelMem, panelUtil].forEach(function(el) {
    if (el) el.onclick = grid.onclick;
  });

  var btnUse = $('calcUse');
  if (btnUse) btnUse.onclick = function() {
    var nominal = Math.round(Math.abs(lastAns));
    if (!nominal || nominal < 1) {
      toast('Hitung nominal dulu di kalkulator');
      return;
    }
    var pindah = pf().pindah !== false;
    if (pindah && typeof Sheet !== 'undefined') Sheet.buka('baru', 'ket');
    var jml = $('jml');
    if (jml) {
      jml.value = nominal;
      jml.classList.remove('bad');
    }
    toast('Nominal Rp ' + format(nominal, 0) + ' dimasukkan ke Catat');
  };

  elRes.onclick = function() {
    if (galatAktif || !expr) return;
    var teks = String(+lastAns.toFixed(10));
    var ok = function() {
      toast('Hasil disalin');
    };
    try {
      navigator.clipboard.writeText(teks).then(ok, function() {
        toast('Tidak dapat menyalin');
      });
    } catch (e) {
      toast('Tidak dapat menyalin');
    }
  };

  var tombolRiwayat = $('calcHistBtn');
  if (tombolRiwayat) tombolRiwayat.onclick = function() {
    var box = $('calcHist'), buka = box.hidden;
    box.hidden = !buka;
    this.setAttribute('aria-expanded', buka ? 'true' : 'false');
  };
  var boxRiwayat = $('calcHist');
  if (boxRiwayat) boxRiwayat.onclick = function(e) {
    if (e.target.closest('#calcHistClr')) {
      riwayat = [];
      sv(HKEY, riwayat);
      gambarRiwayat();
      return;
    }
    var b = e.target.closest('button[data-i]');
    if (!b) return;
    var h = riwayat[+b.getAttribute('data-i')];
    if (!h) return;
    expr = String(h.v);
    lastAns = h.v;
    justEval = true;
    elExpr.textContent = h.e + ' =';
    tampilHasil(h.r);
  };

  /* ----- keyboard fisik ----- */
  var PETA = { Enter: '=', '=': '=', Backspace: 'DEL', Escape: 'AC', Delete: 'AC', ',': '.', '.': '.', '%': '%', '(': '(', ')': ')', '^': '^', '+': '+', '-': '-', '*': '*', '/': '/' };
  document.addEventListener('keydown', function(e) {
    var kartu = document.querySelector('.calc-card');
    if (!kartu || kartu.classList.contains('off')) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    var k = /^[0-9]$/.test(e.key) ? e.key : PETA[e.key];
    if (!k) return;
    e.preventDefault();
    if (pf().getar && navigator.vibrate) navigator.vibrate(5);
    tekan(k);
    var tb = grid.querySelector('[data-c="' + k + '"]');
    if (tb) {
      tb.classList.add('press');
      setTimeout(function() {
        tb.classList.remove('press');
      }, 110);
    }
  });

  window.DuitkuCalc.refresh = atur;
  gambarRiwayat();
  atur();
})();
