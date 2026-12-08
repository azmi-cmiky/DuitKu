/* transaksi.js - Form transaksi, ubah/hapus, navigasi bulan, pencarian */
function isiKat(sel) {
  $("kat").innerHTML = KAT[jenis].map(function(k) {
    return "<option>" + k + "</option>"
  }).join("");
  if (sel) $("kat").value = sel;
  lainToggle()
}
function lainToggle() {
  $("lainWrap").hidden = $("kat").value !== "Lainnya";
  if ($("lainWrap").hidden) $("lain").value = ""
}
$("kat").onchange = lainToggle;
function setJenis(j, sel) {
  jenis = j;
  $("bOut").className = j === "out" ? "on out" : "out";
  $("bIn").className = j === "in" ? "on in" : "in";
  isiKat(sel)
}
function geser(d) {
  lim = 50;
  var p = ym.split("-"), dt = new Date(+p[0], +p[1] - 1 + d, 1);
  ym = dt.getFullYear() + "-" + pad(dt.getMonth() + 1);
  render()
}
$("bOut").onclick = function() {
  setJenis("out")
};
$("bIn").onclick = function() {
  setJenis("in")
};
function selesaiEdit() {
  editId = null;
  $("simpan").textContent = "Simpan catatan";
  $("batal").hidden = true;
  $("ket").value = "";
  $("jml").value = "";
  $("lain").value = "";
  lainToggle();
  Struk.reset();
  $("tglIn").value = hariIni()
}
$("batal").onclick = function() {
  selesaiEdit();
  Sheet.tutup()
};
$("simpan").onclick = function() {
  var n = parseInt($("jml").value, 10);
  if (!n || n < 1 || n > 1e12) {
    $("jml").focus();
    $("jml").classList.add("bad");
    toast("Isi jumlah yang valid dulu");
    return
  }
  var r = { j: jenis, k: $("ket").value.trim(), n: n, c: $("kat").value, cl: $("kat").value === "Lainnya" ? $("lain").value.trim().slice(0, 40) : "", m: $("met").value, t: $("tglIn").value || hariIni() };
  if (editId) {
    data = data.map(function(x) {
      return x.id === editId ? Object.assign({ id: editId }, r) : x
    })
  }
  else {
    r.id = Date.now();
    data.push(r)
  }
  var rid = editId || r.id;
  sv(KEY, data);
  ym = r.t.slice(0, 7);
  Struk.selesai(rid).then(function() {
    render()
  });
  selesaiEdit();
  Sheet.tutup();
  render();
  toast('Catatan tersimpan');
};
$("list").onclick = function(e) {
  var el = e.target.closest("button");
  if (!el) return;
  var d = el.getAttribute("data-d"), ed = el.getAttribute("data-e"), sf = el.getAttribute("data-s");
  if (sf) {
    var ls = [].map.call($("list").querySelectorAll("button[data-s]"), function(b) {
      return b.getAttribute("data-s")
    });
    Struk.lihat(sf, ls);
    return
  }
  if (d) {
    var gone = data.filter(function(x) {
      return String(x.id) === d
    })[0];
    data = data.filter(function(x) {
      return String(x.id) !== d
    });
    sv(KEY, data);
    render();
    toast('Catatan dihapus', 'Urungkan', function() {
      if (gone) {
        data.push(gone);
        sv(KEY, data);
        render()
      }
    })
  }
  if (ed) {
    var x = data.filter(function(y) {
      return String(y.id) === ed
    })[0];
    if (!x) return;
    editId = x.id;
    setJenis(x.j, x.c);
    $("met").value = x.m || "Tunai";
    $("lain").value = x.cl || "";
    lainToggle();
    Struk.muat(x.id);
    $("ket").value = x.k;
    $("jml").value = x.n;
    $("tglIn").value = x.t;
    $("simpan").textContent = "Simpan perubahan";
    $("batal").hidden = false;
    Sheet.buka("ubah", "ket")
  }
};
$("prev").onclick = function() {
  geser(-1)
};
$("next").onclick = function() {
  geser(1)
};
var cariT;
$("cari").oninput = function() {
  clearTimeout(cariT);
  cariT = setTimeout(function() {
    lim = 50;
    render()
  }, 150)
};
$("fj").onchange = function() {
  lim = 50;
  render()
};
