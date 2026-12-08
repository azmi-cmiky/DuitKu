/* tentang.js - Pop-up "Tentang DuitKu". Isinya belum tampil sampai digeser ke bawah:
   tiap bagian muncul satu per satu begitu masuk layar (IntersectionObserver, tanpa pustaka). */
var Tentang = (function() {
  var T = {}, el = $('tentang');
  if (!el || !el.addEventListener) return T;
  var sc = $('ttScroll'), bar = $('ttBar'), io = null, buka = false, timer = 0, fokusLama = null;
  function item() {
    return sc.querySelectorAll('.tt-r,.tt-hero')
  }
  function hitung(box) {
    var n = +box.getAttribute('data-n'), t0 = performance.now(), dur = 1400;
    if (box._r) cancelAnimationFrame(box._r);
    (function f(t) {
      var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      box.textContent = Math.round(n * e);
      if (k < 1) box._r = requestAnimationFrame(f)
    })(t0);
  }
  function tampil(e, i) {
    e.style.transitionDelay = Math.min(i, 6) * 90 + 'ms';
    e.classList.add('in');
    var c = e.querySelectorAll('[data-n]');
    for (var k = 0; k < c.length; k++)hitung(c[k]);
    setTimeout(function() {
      e.style.transitionDelay = ''
    }, 1400);
  }
  function siap() {
    var els = item(), i;
    if (io) {
      io.disconnect();
      io = null
    }
    for (i = 0; i < els.length; i++) {
      els[i].classList.remove('in');
      els[i].style.transitionDelay = ''
    }
    var cn = sc.querySelectorAll('[data-n]');
    for (i = 0; i < cn.length; i++)cn[i].textContent = '0';
    sc.scrollTop = 0;
    bar.style.transform = 'scaleX(0)';
    if (typeof IntersectionObserver === 'undefined') {
      for (i = 0; i < els.length; i++)els[i].classList.add('in');
      return
    }
    io = new IntersectionObserver(function(es) {
      var baru = [];
      es.forEach(function(x) {
        var el = x.target;
        if (x.isIntersecting) {
          if (!el.classList.contains('in')) baru.push(x)
        }
        else if (el.classList.contains('in')) {                 /* keluar layar: sembunyikan lagi agar animasi main ulang */
          el.style.transitionDelay = '';
          el.classList.remove('in');
          var c = el.querySelectorAll('[data-n]');
          for (var k = 0; k < c.length; k++) {
            if (c[k]._r) cancelAnimationFrame(c[k]._r);
            c[k].textContent = '0'
          }
        }
      });
      baru.sort(function(a, b) {
        return a.boundingClientRect.top - b.boundingClientRect.top
      }).forEach(function(x, k) {
        tampil(x.target, k)
      });
    }, { root: sc, threshold: .18, rootMargin: '0px 0px -8% 0px' });
    for (i = 0; i < els.length; i++)io.observe(els[i]);
  }
  T.buka = function() {
    if (buka) return;
    buka = true;
    fokusLama = document.activeElement;
    clearTimeout(timer);
    el.hidden = false;
    siap();
    void el.offsetWidth;
    el.classList.add('show');
    document.documentElement.classList.add('sheet-open');
    timer = setTimeout(function() {
      try {
        $('ttX').focus({ preventScroll: true })
      } catch (e) { }
    }, 400);
  };
  T.tutup = function() {
    if (!buka) return;
    buka = false;
    el.classList.remove('show');
    document.documentElement.classList.remove('sheet-open');
    clearTimeout(timer);
    timer = setTimeout(function() {
      el.hidden = true;
      if (io) {
        io.disconnect();
        io = null
      }
    }, 480);
    if (fokusLama && fokusLama.focus && document.body.contains(fokusLama)) {
      try {
        fokusLama.focus({ preventScroll: true })
      } catch (e) { }
    }
  };
  sc.addEventListener('scroll', function() {
    var m = sc.scrollHeight - sc.clientHeight;
    bar.style.transform = 'scaleX(' + (m > 0 ? Math.min(1, sc.scrollTop / m) : 0) + ')';
    var h = $('ttHint');
    if (h) h.classList.toggle('off', sc.scrollTop > 40);
  }, { passive: true });
  $('ttX').onclick = T.tutup;
  $('ttGo').onclick = function() {
    T.tutup();
    setTimeout(function() {
      if (typeof Sheet !== 'undefined') Sheet.buka('baru', 'jml')
    }, 300)
  };
  $('tentangBtn').onclick = T.buka;
  document.addEventListener('keydown', function(e) {
    if (buka && e.key === 'Escape') {
      e.preventDefault();
      T.tutup()
    }
  });
  return T;
})();
