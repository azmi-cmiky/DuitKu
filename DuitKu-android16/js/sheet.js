/* sheet.js - Pop-up "Catat transaksi": muncul lembut dari bawah (HP) atau tengah (layar lebar).
   Ditutup lewat tombol ×, latar, tombol Esc, atau geser ke bawah. Tanpa pustaka. */
var Sheet = (function() {
  var S = {}, el = $('sheet'), bg = $('sheetBg'), box = $('sheetBox'), head = $('sheetHead'), terbuka = false, timer = 0, fokusLama = null, y0 = 0, dy = 0, drag = false;
  var DUR = 420;
  function fokusan() {
    return box ? box.querySelectorAll('button:not([hidden]):not([disabled]),input:not([hidden]):not([type=file]),select,textarea') : []
  }
  S.terbuka = function() {
    return terbuka
  };
  /* mode: 'ubah' mengganti judul. fokus: id elemen yang difokuskan setelah animasi */
  S.buka = function(mode, fokus) {
    if (!el) return;
    $('sheetT').textContent = mode === 'ubah' ? 'Ubah catatan' : 'Catat transaksi';
    clearTimeout(timer);
    if (!terbuka) {
      fokusLama = document.activeElement;
      el.hidden = false;
      box.style.transform = '';
      box.style.transition = '';
      void el.offsetWidth;                       /* paksa gambar awal sebelum transisi */
      el.classList.add('show');
      document.documentElement.classList.add('sheet-open');
      terbuka = true;
    }
    timer = setTimeout(function() {
      var f = $(fokus || 'jml');
      if (f && f.focus) {
        try {
          f.focus({ preventScroll: true })
        } catch (e) {
          f.focus()
        }
      }
    }, DUR - 120);
  };
  S.tutup = function() {
    if (!terbuka) return;
    terbuka = false;
    drag = false;
    el.classList.remove('show');
    box.style.transition = '';
    box.style.transform = '';
    document.documentElement.classList.remove('sheet-open');
    clearTimeout(timer);
    timer = setTimeout(function() {
      el.hidden = true
    }, DUR);
    if (fokusLama && fokusLama.focus && document.body.contains(fokusLama)) {
      try {
        fokusLama.focus({ preventScroll: true })
      } catch (e) { }
    }
  };
  /* Tombol × / latar / Esc: batalkan ubah bila sedang mengubah, draf catatan baru dibiarkan */
  function batalkan() {
    if (editId) selesaiEdit();
    S.tutup()
  }
  if (!el) return S;
  $('sheetX').onclick = batalkan;
  bg.onclick = batalkan;
  document.addEventListener('keydown', function(e) {
    if (!terbuka) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      batalkan();
      return
    }
    if (e.key === 'Tab') {
      var f = fokusan();
      if (!f.length) return;
      var a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) {
        e.preventDefault();
        z.focus()
      }
      else if (!e.shiftKey && document.activeElement === z) {
        e.preventDefault();
        a.focus()
      }
    }
  });
  /* Geser ke bawah pada kepala pop-up untuk menutup (HP) */
  function mulai(e) {
    if (!terbuka || e.target.closest('.sheet-x')) return;
    var t = e.touches ? e.touches[0] : e;
    drag = true;
    y0 = t.clientY;
    dy = 0;
    box.style.transition = 'none'
  }
  function gerak(e) {
    if (!drag) return;
    var t = e.touches ? e.touches[0] : e;
    dy = Math.max(0, t.clientY - y0);
    box.style.transform = 'translate3d(0,' + dy + 'px,0)';
    bg.style.opacity = String(Math.max(0, 1 - dy / 420))
  }
  function lepas() {
    if (!drag) return;
    drag = false;
    bg.style.opacity = '';
    box.style.transition = '';
    if (dy > 110) {
      batalkan()
    } else box.style.transform = '';
  }
  if (!head.addEventListener) return S;
  head.addEventListener('touchstart', mulai, { passive: true });
  head.addEventListener('touchmove', gerak, { passive: true });
  head.addEventListener('touchend', lepas);
  head.addEventListener('touchcancel', lepas);
  return S;
})();
