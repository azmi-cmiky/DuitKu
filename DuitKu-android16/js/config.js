/* config.js - Konfigurasi, kunci penyimpanan, dan state global aplikasi */
var KAT = { out: ["Makan", "Transportasi", "Belanja", "Tagihan", "Hiburan", "Kesehatan", "Pendidikan", "Tabungan", "Lainnya"], in: ["Gaji", "Uang saku", "Usaha", "Hadiah", "Tabungan", "Lainnya"] };
/* UP = akhiran per akun ("@id"), diisi auth.js sebelum file ini dimuat. Kosong = tanpa akun (mis. saat pengujian). */
var UP = (typeof window !== "undefined" && window.UP) || "";
var KEY = "catatan-uang-v2" + UP, BKEY = "anggaran-uang-v2" + UP;
var jenis = "out", data = [], budget = {}, editId = null, konf = false, ym = "";
var $ = function(i) {
  return document.getElementById(i)
};
var TKEY = 'target-uang-v2' + UP;
