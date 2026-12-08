/* pengaturan.js - Halaman Pengaturan: profil, tampilan, keamanan, cadangan */
var SKEY = 'pengaturan-uang-v1' + UP;
var PDEF = { nama: '', tema: 'sistem', ukuran: 'normal', tab: '1', met: 'Tunai', des: -1, getar: true, pindah: true, kalk: 'std', sudut: 'deg' };
var METODE = ['Tunai', 'Transfer', 'E-wallet', 'Kartu'];
/* Validasi: hanya nilai yang dikenal yang diterima, sisanya kembali ke bawaan */
function normPref(o) {
  var p = Object.assign({}, PDEF);
  if (!o || typeof o !== 'object') return p;
  if (typeof o.nama === 'string') p.nama = o.nama.trim().slice(0, 24);
  if (['sistem', 'terang', 'gelap'].indexOf(o.tema) >= 0) p.tema = o.tema;
  if (['kecil', 'normal', 'besar'].indexOf(o.ukuran) >= 0) p.ukuran = o.ukuran;
  if (['1', '2', '3', '4'].indexOf(String(o.tab)) >= 0) p.tab = String(o.tab);
  if (METODE.indexOf(o.met) >= 0) p.met = o.met;
  if ([-1, 0, 2, 4].indexOf(+o.des) >= 0) p.des = +o.des;
  if (typeof o.getar === 'boolean') p.getar = o.getar;
  if (typeof o.pindah === 'boolean') p.pindah = o.pindah;
  if (['std', 'sci'].indexOf(o.kalk) >= 0) p.kalk = o.kalk;
  if (['deg', 'rad'].indexOf(o.sudut) >= 0) p.sudut = o.sudut;
  return p;
}
var pref = normPref(ld(SKEY, null));
function simpanPref() {
  sv(SKEY, pref)
}
function salam() {
  var j = new Date().getHours();
  var s = j < 11 ? 'Selamat pagi' : j < 15 ? 'Selamat siang' : j < 18 ? 'Selamat sore' : 'Selamat malam';
  $('hi').textContent = s + (pref.nama ? ', ' + pref.nama : '') + '! Ini ringkasan keuanganmu.';
}
function terapkanTema() {
  var d = document.documentElement;
  if (pref.tema === 'sistem') d.removeAttribute('data-theme');
  else d.setAttribute('data-theme', pref.tema === 'gelap' ? 'dark' : 'light');
}
function terapkanUkuran() {
  var d = document.documentElement;
  if (pref.ukuran === 'normal') d.removeAttribute('data-ukuran'); else d.setAttribute('data-ukuran', pref.ukuran);
}
/* Kontrol segmen: <div class="seg" data-pref="tema"> dengan tombol data-v */
function tandaiSeg() {
  document.querySelectorAll('.seg[data-pref]').forEach(function(s) {
    var k = s.getAttribute('data-pref');
    s.querySelectorAll('button').forEach(function(b) {
      var on = b.getAttribute('data-v') === String(pref[k]);
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  });
}
function isiForm() {
  $('sNama').value = pref.nama;
  tandaiSeg();
}
function terapkanPref() {
  terapkanTema();
  terapkanUkuran();
  tandaiSeg();
  salam();
  $('met').value = pref.met;
  if (window.DuitkuCalc && window.DuitkuCalc.refresh) window.DuitkuCalc.refresh();
}
document.querySelectorAll('.seg[data-pref]').forEach(function(s) {
  s.onclick = function(e) {
    var b = e.target.closest('button[data-v]');
    if (!b) return;
    pref[s.getAttribute('data-pref')] = b.getAttribute('data-v');
    pref = normPref(pref);
    simpanPref();
    terapkanPref();
  };
});
/* Tombol tema di kepala halaman ikut tersimpan */
$('tema').onclick = function() {
  var gelap = document.documentElement.getAttribute('data-theme') === 'dark' || (pref.tema === 'sistem' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  pref.tema = gelap ? 'terang' : 'gelap';
  simpanPref();
  terapkanPref();
};
$('sReset').onclick = function() {
  pref = Object.assign({}, PDEF);
  simpanPref();
  isiForm();
  terapkanPref();
  toast('Pengaturan dikembalikan ke bawaan')
};
/* Dipakai oleh pemulihan cadangan */
function pakaiPref(o) {
  pref = normPref(o);
  simpanPref();
  isiForm();
  terapkanPref()
}

/* ===== Profil (nama lengkap, foto, nama panggilan) - tersimpan per akun, bisa diubah dengan atau tanpa login ===== */
var PRKEY = 'profil-uang-v1' + UP;
var prof = (function() {
  var o = ld(PRKEY, null) || {};
  return { nama: typeof o.nama === 'string' ? o.nama.trim().slice(0, 40) : '', foto: (typeof o.foto === 'string' && o.foto.indexOf('data:image/') === 0 && o.foto.length < 400000) ? o.foto : '' };
})();
function sesiAkun() {
  return window.DuitkuAuth && window.DuitkuAuth.sesi || null
}
function namaTampil() {
  var s = sesiAkun();
  return prof.nama || (s && (s.nama || (s.email || '').split('@')[0])) || pref.nama || 'Pengguna'
}
function fotoTampil() {
  var s = sesiAkun();
  return prof.foto || ((s && s.foto && /^https:\/\//.test(s.foto)) ? s.foto : '')
}
function setAvatar(el) {
  var f = fotoTampil();
  el.textContent = '';
  if (f) {
    var im = document.createElement('img');
    im.alt = '';
    im.referrerPolicy = 'no-referrer';
    im.src = f;
    el.appendChild(im)
  }
  else el.textContent = (namaTampil().trim().charAt(0) || 'D').toUpperCase();
}
function tampilProfil() {
  $('acNama').textContent = namaTampil();
  setAvatar($('acAv'));
  setAvatar($('hiAv'));
  $('pNama').value = prof.nama || (sesiAkun() && sesiAkun().nama) || '';
  $('sNama').value = pref.nama;
  $('profFotoDel').hidden = !prof.foto;
  salam();
}
$('acAv').onclick = $('profFoto').onclick = function() {
  $('profFile').click()
};
$('profFile').onchange = function() {
  var f = this.files && this.files[0];
  if (!f) return;
  var m = $('profMsg');
  m.className = 'note';
  m.textContent = 'Memproses foto...';
  Struk.kompres(f, { sisi: 256, mutu: .85, kotak: true }).then(function(u) {
    prof.foto = u;
    sv(PRKEY, prof);
    tampilProfil();
    m.textContent = 'Foto profil diperbarui.';
    toast('Foto profil diperbarui')
  })
    .catch(function(e) {
      m.className = 'note bad-t';
      m.textContent = e.message || 'Foto gagal diproses.'
    });
  this.value = '';
};
$('profFotoDel').onclick = function() {
  prof.foto = '';
  sv(PRKEY, prof);
  tampilProfil();
  $('profMsg').textContent = 'Foto profil dihapus.'
};
$('profSimpan').onclick = function() {
  var nl = $('pNama').value.trim().slice(0, 40), np = $('sNama').value.trim().slice(0, 24), m = $('profMsg');
  if (!nl && !np && !sesiAkun()) {
    m.className = 'note bad-t';
    m.textContent = 'Isi minimal satu nama dulu.';
    return
  }
  prof.nama = nl;
  if (!np && nl) np = nl.split(/\s+/)[0].slice(0, 24);
  pref.nama = np;
  simpanPref();
  sv(PRKEY, prof);
  tampilProfil();
  m.className = 'note';
  m.textContent = 'Profil disimpan.';
  toast('Profil disimpan');
};

/* ===== Akun dan keamanan (hanya aktif bila auth.js sudah memuat sesi) ===== */
(function() {
  var A = window.DuitkuAuth, s = A && A.sesi;
  tampilProfil();
  if (!A || !s) {
    ['keluar', 'acEmail', 'acVia', 'grpAkun', 'cardAman'].forEach(function(id) {
      var e = $(id);
      if (e) e.hidden = true
    });
    return
  }
  if (!pref.nama && s.nama) {
    pref.nama = s.nama.trim().split(/\s+/)[0].slice(0, 24);
    simpanPref();
    tampilProfil()
  }
  $('acEmail').textContent = s.email;
  $('acVia').textContent = s.via === 'google' ? 'Masuk dengan Google' : 'Masuk dengan email';
  $('keluar').onclick = function() {
    A.keluar()
  };

  /* Ubah kata sandi: hanya untuk akun yang punya kata sandi di perangkat ini */
  var punya = A.punyaSandi();
  $('rowSandi').hidden = !punya;
  $('pwOpen').onclick = function() {
    var b = $('pwBox');
    b.hidden = !b.hidden;
    this.setAttribute('aria-expanded', b.hidden ? 'false' : 'true');
    if (!b.hidden) $('pwLama').focus()
  };
  $('pwSimpan').onclick = async function() {
    var m = $('pwMsg');
    m.className = 'note';
    m.textContent = '';
    if ($('pwBaru').value !== $('pwKonf').value) {
      m.className = 'note bad-t';
      m.textContent = 'Ulangi kata sandi baru tidak sama.';
      return
    }
    this.disabled = true;
    try {
      var r = await A.ubahSandi($('pwLama').value, $('pwBaru').value);
      if (r.ok) {
        $('pwLama').value = $('pwBaru').value = $('pwKonf').value = '';
        $('pwBox').hidden = true;
        $('pwOpen').setAttribute('aria-expanded', 'false');
        toast('Kata sandi diperbarui')
      }
      else {
        m.className = 'note bad-t';
        m.textContent = r.pesan
      }
    } catch (e) {
      m.className = 'note bad-t';
      m.textContent = 'Gagal memperbarui kata sandi.'
    }
    this.disabled = false;
  };

  /* Hapus akun: wajib mengetik HAPUS */
  $('delOpen').onclick = function() {
    var b = $('delBox');
    b.hidden = !b.hidden;
    this.setAttribute('aria-expanded', b.hidden ? 'false' : 'true');
    if (!b.hidden) $('delKonf').focus()
  };
  $('delKonf').oninput = function() {
    $('delGo').disabled = this.value.trim().toUpperCase() !== 'HAPUS'
  };
  $('delGo').onclick = async function() {
    if ($('delKonf').value.trim().toUpperCase() !== 'HAPUS') return;
    this.disabled = true;
    var r = await A.hapusAkun();
    if (r && !r.ok) {
      toast(r.pesan || 'Akun gagal dihapus.');
      this.disabled = false
    }
  };
})();
isiForm();
terapkanPref();
