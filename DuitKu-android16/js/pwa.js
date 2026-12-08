/* pwa.js - Pendaftaran service worker dan tombol "Pasang aplikasi" */
(function() {
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    var daftarSW = function() {
      navigator.serviceWorker.register('sw.js').catch(function() { });
    };
    if (document.readyState === 'complete') daftarSW(); else window.addEventListener('load', daftarSW);
  }
  var card = $('pwaCard'), btn = $('pwaBtn'), txt = $('pwaTxt'), deferred = null;
  var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone;
  if (standalone) return;
  window.addEventListener('beforeinstallprompt', function(e) {
    e.preventDefault();
    deferred = e;
    btn.hidden = false;
    card.hidden = false;
  });
  window.addEventListener('appinstalled', function() {
    card.hidden = true;
    deferred = null;
  });
  btn.onclick = async function() {
    if (!deferred) return;
    deferred.prompt();
    try {
      await deferred.userChoice;
    } catch (e) { }
    deferred = null;
    card.hidden = true;
  };
  if (/iphone|ipad|ipod/i.test(navigator.userAgent)) {
    txt.textContent = 'Di Safari, ketuk tombol Bagikan lalu pilih "Tambah ke Layar Utama".';
    btn.hidden = true;
    card.hidden = false;
  }
})();
