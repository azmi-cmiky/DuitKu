/* sw.js - Service worker DuitKu: aplikasi bisa dibuka tanpa internet.
   Naikkan VERSION setiap kali file aplikasi diubah agar cache lama diganti. */
const VERSION = 'duitku-v11';
const SHELL = [
  "./",
  "index.html",
  "manifest.json",
  "css/style.css",
  "js/auth-config.js",
  "js/auth.js",
  "js/config.js",
  "js/utils.js",
  "js/sheet.js",
  "js/struk.js",
  "js/aggregate.js",
  "js/render.js",
  "js/dashboard.js",
  "js/laporan.js",
  "js/target.js",
  "js/transaksi.js",
  "js/anggaran.js",
  "js/xlsx-writer.js",
  "js/data-tools.js",
  "js/ui.js",
  "js/tentang.js",
  "js/pengaturan.js",
  "js/kalkulator.js",
  "js/app.js",
  "js/sync.js",
  "js/pwa.js",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "icons/apple-touch-icon.png",
  "icons/logo-256.png",
  "icons/favicon-32.png"
];

self.addEventListener('install', function(e) {
  e.waitUntil(caches.open(VERSION).then(function(c) {
    return c.addAll(SHELL);
  }).then(function() {
    return self.skipWaiting();
  }));
});

self.addEventListener('activate', function(e) {
  e.waitUntil(
    caches.keys()
      .then(function(ks) {
        return Promise.all(ks.filter(function(k) {
          return k !== VERSION;
        }).map(function(k) {
          return caches.delete(k);
        }));
      })
      .then(function() {
        return self.clients.claim();
      })
  );
});

self.addEventListener('fetch', function(e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // Halaman: coba jaringan dulu, jika gagal pakai cache (supaya update cepat terlihat)
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function(res) {
        var cp = res.clone();
        caches.open(VERSION).then(function(c) {
          c.put('index.html', cp);
        });
        return res;
      })
        .catch(function() {
          return caches.match('index.html');
        })
    );
    return;
  }

  // File sendiri dan pustaka/font luar: cache dulu, perbarui di latar belakang
  e.respondWith(
    caches.match(req).then(function(hit) {
      var net = fetch(req).then(function(res) {
        if (res && (res.ok || res.type === 'opaque')) {
          var cp = res.clone();
          caches.open(VERSION).then(function(c) {
            c.put(req, cp);
          });
        }
        return res;
      }).catch(function() {
        return hit;
      });
      return hit || net;
    })
  );
});
