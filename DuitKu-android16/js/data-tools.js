/* data-tools.js - Ekspor Excel (dengan foto struk)/CSV, cadangan JSON, pemulihan, hapus semua */
$("exp").onclick = function() {
  var t = $("csv"), rows = ["tanggal,jenis,kategori,metode,keterangan,jumlah"].concat(data.slice().sort(function(a, c) {
    return a.t.localeCompare(c.t)
  }).map(function(x) {
    return [x.t, x.j === "in" ? "masuk" : "keluar", katLabel(x), x.m || "-", '"' + x.k.replace(/"/g, '""') + '"', x.n].join(",")
  }));
  t.value = rows.join("\n");
  t.style.display = "block";
  t.select();
  try {
    navigator.clipboard.writeText(t.value)
  } catch (e) { }
};
$("bak").onclick = async function() {
  try {
    await saveFile("cadangan-catatan-uang.json", JSON.stringify({ data: data, budget: budget, pengaturan: pref }), "application/json");
    $("xnote").textContent = "Cadangan tersimpan."
  }
  catch (e) {
    $("xnote").textContent = "Cadangan dibatalkan atau gagal."
  }
};
$("pul").onclick = function() {
  $("rst").click()
};
$("rst").onchange = function() {
  var f = this.files[0], inp = this;
  if (!f) return;
  var rd = new FileReader();
  rd.onload = function() {
    try {
      var o = JSON.parse(rd.result);
      if (!Array.isArray(o.data)) throw 0;
      var ids = {};
      data.forEach(function(x) {
        ids[x.id] = 1
      });
      o.data.forEach(function(x, i) {
        if (x && typeof x.t === "string" && x.t.length === 10 && x.n > 0 && (x.j === "in" || x.j === "out") && !ids[x.id]) data.push({ id: x.id || Date.now() + i, j: x.j, k: String(x.k || ""), n: +x.n, c: String(x.c || "Lainnya"), cl: x.cl ? String(x.cl).slice(0, 40) : "", m: x.m ? String(x.m) : "", t: x.t })
      });
      var bo = o.budget || {};
      Object.keys(bo).forEach(function(k) {
        if (k.length === 7 && +bo[k] > 0) budget[k] = +bo[k]
      });
      if (o.pengaturan && typeof pakaiPref === "function") pakaiPref(o.pengaturan);
      sv(KEY, data);
      sv(BKEY, budget);
      render();
      $("xnote").textContent = "Data berhasil dipulihkan.";
    } catch (e) {
      $("xnote").textContent = "File cadangan tidak valid."
    }
  };
  rd.readAsText(f);
  inp.value = "";
};
/* ----- Ekspor Excel: ringkasan saldo, catatan dengan saldo berjalan, dan foto struk ----- */
function serialTgl(t) {
  return Date.UTC(+t.slice(0, 4), +t.slice(5, 7) - 1, +t.slice(8, 10)) / 86400000 + 25569
}
function namaBulan(m) {
  return new Date(+m.slice(0, 4), +m.slice(5) - 1, 1).toLocaleDateString("id-ID", { month: "long", year: "numeric" })
}
function tglPanjang(t) {
  return new Date(t + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })
}
function fitFoto(w, h, mw, mh) {
  var k = Math.min(1, mw / w, mh / h);
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) }
}
/* Menyusun isi semua lembar Excel (data murni, tanpa browser). foto: {idCatatan:{i,w,h}} */
function modelExcel(scope, bulan, foto) {
  foto = foto || {};
  var all = data.slice().sort(function(a, c) {
    return a.t.localeCompare(c.t) || a.id - c.id
  }), awal = 0, rows = [];
  if (scope === "semua") rows = all;
  else all.forEach(function(x) {
    var m = x.t.slice(0, 7);
    if (m < bulan) awal += x.j === "in" ? x.n : -x.n; else if (m === bulan) rows.push(x)
  });
  var ti = 0, to = 0, nF = 0;
  rows.forEach(function(x) {
    if (x.j === "in") ti += x.n; else to += x.n;
    if (foto[x.id]) nF++
  });
  var sisa = awal + ti - to, withF = nF > 0;
  var periode = scope === "semua" ? (rows.length ? tglPanjang(rows[0].t) + " sampai " + tglPanjang(rows[rows.length - 1].t) : "-") : namaBulan(bulan);
  /* posisi tiap foto besar di lembar "Foto Struk" (baris Excel, mulai 1) */
  var gal = [{ c: [{ v: "Foto Struk", s: "ti" }], h: 26 }, { c: [{ v: "Urut dari tanggal terlama. Di lembar catatan, klik \"Lihat\" untuk melompat ke foto di sini.", s: "nt" }] }, null], gimg = [], gpos = {}, gi = 0, gr = 3;
  rows.forEach(function(x) {
    var f = foto[x.id];
    if (!f) return;
    gi++;
    gpos[x.id] = gr + 1;
    gal.push({ c: [{ v: "#" + gi + "   " + tglPanjang(x.t) + "  ·  " + (x.k || "-") + "  ·  " + katLabel(x) + "  ·  " + (x.j === "in" ? "+" : "-") + rp(x.n), s: "b" }], h: 20 });
    var z = fitFoto(f.w, f.h, 420, 560), n = Math.ceil(z.h / 20);
    gimg.push({ i: f.i, col: 0, row: gr + 1, w: z.w, h: z.h, dx: 0, dy: 2 });
    for (var q = 0; q < n + 1; q++)gal.push(null);
    gr += n + 2;
  });
  function thumb(x, rowIdx, col, imgs) {
    var f = foto[x.id];
    if (!f) return;
    var z = fitFoto(f.w, f.h, 105, 80);
    imgs.push({ i: f.i, col: col, row: rowIdx, w: z.w, h: z.h, dx: Math.round((117 - z.w) / 2), dy: Math.round((91 - z.h) / 2) });
  }
  function link(x) {
    return foto[x.id] ? { v: "Lihat", s: "lk", link: "'Foto Struk'!A" + gpos[x.id] } : null
  }
  /* Ringkasan */
  var R = [{ c: [{ v: "DuitKu - Ringkasan Keuangan", s: "ti" }], h: 26 }, { c: [{ v: "Periode: " + periode, s: "nt" }] }, { c: [{ v: "Dibuat: " + tglPanjang(hariIni()), s: "nt" }] }, null,
  { c: [{ v: "Ringkasan", s: "h" }, { v: "Jumlah (Rp)", s: "h" }], h: 22 },
  { c: ["Saldo awal periode", { v: awal, s: "m" }] },
  { c: ["Total pemasukan", { v: ti, s: "in" }] },
  { c: ["Total pengeluaran", { v: to, s: "out" }] },
  { c: [{ v: "SISA UANG (saldo akhir)", s: "tb" }, { f: "B6+B7-B8", v: sisa, s: "mb" }], h: 22 },
    null,
  { c: ["Jumlah catatan", { v: rows.length, s: "n" }] },
  { c: ["Jumlah foto struk", { v: nF, s: "n" }] }, null,
  { c: [{ v: "Bulan", s: "h" }, { v: "Pemasukan (Rp)", s: "h" }, { v: "Pengeluaran (Rp)", s: "h" }, { v: "Selisih (Rp)", s: "h" }, { v: "Sisa uang akhir bulan (Rp)", s: "h" }], h: 30 }];
  var bl = {}, ks;
  rows.forEach(function(x) {
    var m = x.t.slice(0, 7);
    bl[m] = bl[m] || { i: 0, o: 0 };
    if (x.j === "in") bl[m].i += x.n; else bl[m].o += x.n
  });
  ks = Object.keys(bl).sort();
  var r0 = R.length + 1, run = awal;
  ks.forEach(function(m, ix) {
    var v = bl[m], er = r0 + ix;
    run += v.i - v.o;
    R.push({ c: [namaBulan(m), { v: v.i, s: "in" }, { v: v.o, s: "out" }, { f: "B" + er + "-C" + er, v: v.i - v.o, s: "m" }, { f: (ix ? "E" + (er - 1) : "$B$6") + "+D" + er, v: run, s: "m" }] });
  });
  if (ks.length) {
    var a = r0, b = r0 + ks.length - 1;
    R.push({ c: [{ v: "Total", s: "tb" }, { f: "SUM(B" + a + ":B" + b + ")", v: ti, s: "mb" }, { f: "SUM(C" + a + ":C" + b + ")", v: to, s: "mb" }, { f: "SUM(D" + a + ":D" + b + ")", v: ti - to, s: "mb" }, { f: "E" + b, v: sisa, s: "mb" }] })
  }
  var sheets = [{ name: "Ringkasan", cols: [34, 20, 20, 20, 26], rows: R, grid: false }];
  /* Semua catatan dengan saldo berjalan */
  var A = [{ c: [{ v: "No", s: "h" }, { v: "Tanggal", s: "h" }, { v: "Jenis", s: "h" }, { v: "Kategori", s: "h" }, { v: "Keterangan", s: "h" }, { v: "Metode", s: "h" }, { v: "Masuk (Rp)", s: "h" }, { v: "Keluar (Rp)", s: "h" }, { v: "Sisa uang (Rp)", s: "h" }].concat(withF ? [{ v: "Struk", s: "h" }, { v: "Foto besar", s: "h" }] : []), h: 24 },
  { c: [null, null, null, null, { v: "Saldo awal", s: "b" }, null, null, null, { v: awal, s: "m" }] }], aimg = [], sal = awal;
  rows.forEach(function(x, ix) {
    var idx = A.length, er = idx + 1;
    sal += x.j === "in" ? x.n : -x.n;
    var c = [{ v: ix + 1, s: "c" }, { v: serialTgl(x.t), s: "d" }, x.j === "in" ? "Pemasukan" : "Pengeluaran", katLabel(x), { v: x.k || "-", s: "wrap" }, x.m || "-",
    x.j === "in" ? { v: x.n, s: "in" } : null, x.j === "out" ? { v: x.n, s: "out" } : null, { f: "I" + (er - 1) + "+G" + er + "-H" + er, v: sal, s: "m" }];
    if (withF) {
      c.push(null, link(x));
      thumb(x, idx, 9, aimg)
    }
    A.push({ c: c, h: foto[x.id] ? 68 : 0 });
  });
  var le = A.length + 1;
  A.push({    
c: [{ v: " ", s: "tb" }, { v: " ", s: "tb" }, { v: " ", s: "tb" }, { v: " ", s: "tb" }, { v: "Total", s: "tb" }, { v: " ", s: "tb" },
    rows.length ? { f: "SUM(G3:G" + (le - 1) + ")", v: ti, s: "mb" } : { v: 0, s: "mb" }, rows.length ? { f: "SUM(H3:H" + (le - 1) + ")", v: to, s: "mb" } : { v: 0, s: "mb" }, { f: "I" + (le - 1), v: sisa, s: "mb" }]  
});
  sheets.push({ name: "Semua Catatan", cols: [6, 13, 13, 20, 30, 12, 16, 16, 18].concat(withF ? [16, 12] : []), rows: A, freeze: 1, imgs: aimg, land: true });
  /* Pemasukan dan Pengeluaran */
  function daftar(nama, jenis) {
    var list = rows.filter(function(x) {
      return x.j === jenis
    }), L = [{ c: [{ v: "Tanggal", s: "h" }, { v: "Kategori", s: "h" }, { v: "Keterangan", s: "h" }, { v: "Metode", s: "h" }, { v: "Jumlah (Rp)", s: "h" }].concat(withF ? [{ v: "Struk", s: "h" }, { v: "Foto besar", s: "h" }] : []), h: 24 }], im = [], sum = 0;
    list.forEach(function(x) {
      var idx = L.length;
      sum += x.n;
      var c = [{ v: serialTgl(x.t), s: "d" }, katLabel(x), { v: x.k || "-", s: "wrap" }, x.m || "-", { v: x.n, s: jenis === "in" ? "in" : "out" }];
      if (withF) {
        c.push(null, link(x));
        thumb(x, idx, 5, im)
      }
      L.push({ c: c, h: foto[x.id] ? 68 : 0 });
    });
    L.push({ c: [{ v: " ", s: "tb" }, { v: " ", s: "tb" }, { v: " ", s: "tb" }, { v: "Total", s: "tb" }, list.length ? { f: "SUM(E2:E" + (L.length) + ")", v: sum, s: "mb" } : { v: 0, s: "mb" }] });
    return { name: nama, cols: [13, 20, 30, 12, 18].concat(withF ? [16, 12] : []), rows: L, freeze: 1, imgs: im };
  }
  sheets.push(daftar("Pemasukan", "in"), daftar("Pengeluaran", "out"));
  /* Per kategori */
  var kc = {};
  rows.forEach(function(x) {
    var key = x.j + "|" + x.c;
    kc[key] = kc[key] || { j: x.j, c: x.c, t: 0, n: 0 };
    kc[key].t++;
    kc[key].n += x.n
  });
  var K = [{ c: [{ v: "Jenis", s: "h" }, { v: "Kategori", s: "h" }, { v: "Jumlah transaksi", s: "h" }, { v: "Total (Rp)", s: "h" }, { v: "Persen dari jenisnya", s: "h" }], h: 24 }];
  Object.keys(kc).sort(function(a, b) {
    return kc[a].j === kc[b].j ? kc[b].n - kc[a].n : (kc[a].j === "in" ? -1 : 1)
  }).forEach(function(key) {
    var v = kc[key], tt = v.j === "in" ? ti : to;
    K.push({ c: [v.j === "in" ? "Pemasukan" : "Pengeluaran", v.c, { v: v.t, s: "n" }, { v: v.n, s: v.j === "in" ? "in" : "out" }, { v: tt ? v.n / tt : 0, s: "pct" }] });
  });
  sheets.push({ name: "Per Kategori", cols: [14, 20, 18, 18, 22], rows: K, freeze: 1 });
  if (withF) sheets.push({ name: "Foto Struk", cols: [70], rows: gal, imgs: gimg, grid: false });
  return { sheets: sheets, sisa: sisa, awal: awal, masuk: ti, keluar: to, nFoto: nF };
}
/* Ukuran kertas untuk cetak: kode paperSize Excel */
var KERTAS = { A4: 9, A5: 11, F4: 14, Letter: 1, Legal: 5 };
(function() {
  var k = "duitku-kertas-v1", s = ld(k, {});
  if (s.k && KERTAS[s.k]) $("xkertas").value = s.k;
  if (s.o === "portrait" || s.o === "landscape" || s.o === "auto") $("xorient").value = s.o;
  function simpan() {
    sv(k, { k: $("xkertas").value, o: $("xorient").value })
  }
  $("xkertas").onchange = simpan;
  $("xorient").onchange = simpan;
})();
$("xl").onclick = async function() {
  var note = $("xnote"), scope = $("xsc").value, btn = $("xl");
  var rows = data.filter(function(x) {
    return scope === "semua" || x.t.slice(0, 7) === ym
  });
  if (!rows.length) {
    note.textContent = "Tidak ada catatan untuk diekspor.";
    return
  }
  btn.disabled = true;
  note.textContent = "Menyiapkan file Excel...";
  try {
    var foto = {}, images = [], gagal = 0, i, x, d;
    for (i = 0; i < rows.length; i++) {
      x = rows[i];
      if (!Struk.has(x.id)) continue;
      d = XW.dataUrl(await Struk.ambil(x.id));
      if (d) {
        foto[x.id] = { i: images.length, w: d.w, h: d.h };
        images.push(d.b)
      } else gagal++;
    }
    var m = modelExcel(scope, ym, foto), buf = XW.build({ sheets: m.sheets, images: images, paper: KERTAS[$("xkertas").value] || 9, orient: $("xorient").value || "auto" });
    await saveFile("catatan-uang-" + (scope === "semua" ? "semua-data" : ym) + ".xlsx", buf, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    note.textContent = "File Excel siap. Sisa uang: " + (m.sisa < 0 ? "-" : "") + rp(m.sisa) + (m.nFoto ? " · " + m.nFoto + " foto struk disertakan." : ".") + (gagal ? " " + gagal + " foto tidak bisa dibaca." : "");
  } catch (e) {
    note.textContent = e && e.code === "declined" ? "Unduhan dibatalkan." : "Gagal membuat file Excel" + (e && (e.code || e.message) ? " (" + (e.code || e.message) + ")" : "") + ". Coba lagi atau gunakan 'Salin data (CSV)'."
  }
  btn.disabled = false;
};
$("reset").onclick = function() {
  if (!konf) {
    konf = true;
    $("reset").textContent = "Tekan lagi untuk menghapus semua";
    setTimeout(function() {
      konf = false;
      $("reset").textContent = "Hapus semua catatan"
    }, 3000);
    return
  }
  data = [];
  budget = {};
  sv(KEY, data);
  sv(BKEY, budget);
  konf = false;
  $("reset").textContent = "Hapus semua catatan";
  render();
};
$("tgl").textContent = new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
$("tglIn").value = hariIni();
ym = hariIni().slice(0, 7);
