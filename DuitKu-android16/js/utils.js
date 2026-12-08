/* utils.js - Fungsi bantu: penyimpanan lokal, format angka/tanggal, unduh file */
function ld(k, d) {
  try {
    var v = localStorage.getItem(k);
    return v ? JSON.parse(v) : d
  } catch (e) {
    return d
  }
}
function sv(k, v) {
  if (k === KEY) ixDirty = true;
  try {
    localStorage.setItem(k, JSON.stringify(v))
  } catch (e) { }
  if (window.syncHook) window.syncHook(k)
}
var NF = new Intl.NumberFormat('id-ID'), DF = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }), DC = {};
function rp(n) {
  return "Rp " + NF.format(Math.abs(n))
}
function fmtD(t) {
  return DC[t] || (DC[t] = DF.format(new Date(t + 'T00:00:00')))
}
function pad(n) {
  return String(n).padStart(2, "0")
}
function hariIni() {
  var d = new Date();
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate())
}
function esc(s) {
  var d = document.createElement("div");
  d.textContent = s;
  return d.innerHTML
}
/* Simpan file. Urutan: API unduhan Claude -> aplikasi Android (Capacitor Filesystem + Share) -> unduhan browser */
function toBase64(d) {
  if (typeof d === 'string') return btoa(unescape(encodeURIComponent(d)));
  var b = d instanceof ArrayBuffer ? new Uint8Array(d) : d, s = '', i;
  for (i = 0; i < b.length; i += 8192)s += String.fromCharCode.apply(null, b.subarray(i, i + 8192));
  return btoa(s);
}
async function saveFile(name, data, mime) {
  var dl = null;
  try {
    dl = await window.claude.use('downloads')
  } catch (e) { }
  if (dl) {
    await dl.save({ filename: name, data: data });
    return
  }
  var cap = window.Capacitor, P = cap && cap.Plugins;
  if (cap && cap.isNativePlatform && cap.isNativePlatform() && P && P.Filesystem && P.Share) {
    var r = await P.Filesystem.writeFile({ path: name, data: toBase64(data), directory: 'CACHE' });
    await P.Share.share({ title: name, url: r.uri, dialogTitle: 'Simpan atau bagikan file' });
    return;
  }
  var blob = new Blob([data], { type: mime || 'application/octet-stream' }), a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(function() {
    URL.revokeObjectURL(a.href)
  }, 1000);
}
