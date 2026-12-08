/* ui.js - Notifikasi, menu bawah, tema, sapaan */
/* Muncul bertahap saat digeser, dua arah: tiap bagian tampil satu per satu begitu masuk layar,
   disembunyikan lagi begitu keluar layar, sehingga animasinya main lagi saat kembali ke atas atau ke bawah.
   Memakai IntersectionObserver (tanpa pustaka). Elemen yang dibuat ulang saat sedang terlihat
   (mis. baris riwayat saat mengetik pencarian) langsung tampil tanpa animasi agar tidak berkedip. */
var Reveal = (function() {
  var R = {}, SEL = '.wrap>[data-pg],.kpi,.cat,.st,.tgi,.srow,#list li,#recent li,#top5 li,.set-grp,.set-card', io = null, tracked = [];
  function vh() {
    return window.innerHeight || document.documentElement.clientHeight || 800
  }
  function masuk(es) {
    var baru = [], i;
    for (i = 0; i < es.length; i++) {
      var e = es[i], el = e.target;
      if (e.isIntersecting) {
        if (!el.classList.contains('rv-in')) baru.push({ el: el, top: e.boundingClientRect.top })
      }
      else if (el.classList.contains('rv-in')) {
        el.style.transitionDelay = '';
        el.classList.remove('rv-in')
      }
    }
    baru.sort(function(a, b) {
      return a.top - b.top
    }).forEach(function(o, k) {
      o.el.style.transitionDelay = Math.min(k, 8) * 90 + 'ms';
      o.el.classList.add('rv-in');
      setTimeout(function() {
        o.el.style.transitionDelay = ''
      }, 1400);
    });
  }
  function buatIO() {
    if (io || typeof IntersectionObserver === 'undefined') return;
    io = new IntersectionObserver(masuk, { rootMargin: '0px 0px -6% 0px', threshold: 0 });
  }
  /* reset=true: dipakai saat pindah halaman, supaya semua bagian di halaman itu muncul lagi dari awal */
  R.scan = function(reset) {
    var els = document.querySelectorAll(SEL), i, el, r;
    if (typeof IntersectionObserver === 'undefined') {
      for (i = 0; i < els.length; i++)els[i].classList.add('rv', 'rv-in');
      return
    }
    buatIO();
    for (i = 0; i < els.length; i++) {
      el = els[i];
      if (reset) {
        el.classList.add('rv');
        el.classList.remove('rv-in', 'pg-enter');
        el.style.transitionDelay = '';
        io.unobserve(el);
        io.observe(el);              /* observe ulang memicu pengecekan awal */
      } else if (!el.classList.contains('rv')) {
        r = el.getBoundingClientRect();
        el.classList.add('rv');
        el.classList.remove('pg-enter');
        if (r.height > 0 && r.bottom > 0 && r.top < vh() * 0.94) el.classList.add('rv-in');
        io.observe(el);
      }
    }
  };
  return R;
})();
var tt;
function toast(m, act, fn) {
  var e = $('toast');
  e.textContent = m;
  e.classList.toggle('act', !!act);
  if (act) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'tundo';
    b.textContent = act;
    b.onclick = function() {
      fn();
      e.classList.remove('show')
    };
    e.appendChild(b)
  }
  e.classList.add('show');
  clearTimeout(tt);
  tt = setTimeout(function() {
    e.classList.remove('show')
  }, act ? 5000 : 1800);
}
$('jml').oninput = function() {
  this.classList.remove('bad')
};
$('onbGo').onclick = function() {
  Sheet.buka('baru', 'ket')
};
$('fab').onclick = function() {
  Sheet.buka('baru', 'jml')
};
$('addBtn').onclick = function() {
  Sheet.buka('baru', 'jml')
};
var curTab = '1', indTry = 0;
function moveInd(first) {
  var b = document.querySelector('.bar button.on'), i = $('barInd');
  if (!b || !i) return;
  if (!b.offsetWidth) {
    if (indTry++ < 25) setTimeout(function() {
      moveInd(first)
    }, 120);
    return
  }
  indTry = 0;
  if (first) i.style.transition = 'none';
  i.style.width = b.offsetWidth + 'px';
  i.style.transform = 'translateX(' + b.offsetLeft + 'px)';
  if (first) {
    void i.offsetWidth;
    i.style.transition = ''
  }
}
function setTab(t) {
  var changed = curTab !== t, n = 0;
  curTab = t;
  document.querySelectorAll('[data-pg]').forEach(function(e) {
    var show = e.getAttribute('data-pg').split(' ').indexOf(t) >= 0;
    var wasOff = e.classList.contains('off');
    e.classList.toggle('off', !show);
    if (show) {
      if (wasOff || changed) {
        e.style.setProperty('--i', n);
        e.classList.remove('pg-enter');
        void e.offsetWidth;
        e.classList.add('pg-enter')
      }
      n++;
    }
  });
  document.querySelectorAll('.bar button').forEach(function(b) {
    b.classList.toggle('on', b.getAttribute('data-t') === t)
  });
  moveInd();
  if (changed) {
    try {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      window.scrollTo(0, 0)
    }
  }
  Reveal.scan(true);
}
if (window.addEventListener) {
  window.addEventListener('resize', function() {
    moveInd()
  });
  window.addEventListener('load', function() {
    moveInd()
  })
}
document.querySelector('.bar').onclick = function(e) {
  var b = e.target.closest('button');
  if (!b) return;
  var t = b.getAttribute('data-t');
  setTab(t);
  if (t === '2') Sheet.buka('baru', 'jml')
};
$('tema').onclick = function() {
  var d = document.documentElement, c = d.getAttribute('data-theme') || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  d.setAttribute('data-theme', c === 'dark' ? 'light' : 'dark')
};
var jam = new Date().getHours();
$('hi').textContent = (jam < 11 ? 'Selamat pagi' : jam < 15 ? 'Selamat siang' : jam < 18 ? 'Selamat sore' : 'Selamat malam') + '! Ini ringkasan keuanganmu.';
$('hiAv').onclick = function() {
  setTab('5')
};
var _renderAsli = render;
render = function() {
  var r = _renderAsli.apply(this, arguments);
  Reveal.scan();
  return r
};
