/* struk.js - Foto struk (opsional) dan foto profil: kompres, simpan di IndexedDB per akun, tampilkan */
var Struk = (function() {
  var DBN = 'duitku-struk-v1', ST = 'f', dbp = null, ids = {}, lsPrefix = 'struk:' + UP + ':', S = {};
  var foto = null, hapusFoto = false;
  function buka() {
    if (dbp) return dbp;
    dbp = new Promise(function(res) {
      if (typeof indexedDB === 'undefined' || !indexedDB) {
        res(null);
        return
      }
      try {
        var r = indexedDB.open(DBN, 1);
        r.onupgradeneeded = function() {
          r.result.createObjectStore(ST)
        };
        r.onsuccess = function() {
          res(r.result)
        };
        r.onerror = function() {
          res(null)
        };
      } catch (e) {
        res(null)
      }
    });
    return dbp;
  }
  function kunci(id) {
    return UP + ':' + id
  }
  function req(d, mode, fn) {
    return new Promise(function(res) {
      try {
        var t = d.transaction(ST, mode), q = fn(t.objectStore(ST));
        t.oncomplete = function() {
          res(q ? q.result : undefined)
        };
        t.onerror = function() {
          res(undefined)
        }
      } catch (e) {
        res(undefined)
      }
    })
  }
  S.has = function(id) {
    return !!ids[id]
  };
  S.init = function() {
    return buka().then(function(d) {
      ids = {};
      if (!d) {
        try {
          for (var i = 0; i < localStorage.length; i++) {
            var k = localStorage.key(i);
            if (k && k.indexOf(lsPrefix) === 0) ids[k.slice(lsPrefix.length)] = 1
          }
        } catch (e) { }
        return;
      }
      return req(d, 'readonly', function(s) {
        return s.getAllKeys()
      }).then(function(ks) {
        (ks || []).forEach(function(k) {
          k = String(k);
          if (k.indexOf(UP + ':') === 0) ids[k.slice(UP.length + 1)] = 1
        });
      });
    });
  };
  S.simpan = function(id, url) {
    return buka().then(function(d) {
      if (!d) {
        try {
          localStorage.setItem(lsPrefix + id, url)
        } catch (e) {
          return false
        }
        ids[id] = 1;
        return true
      }
      return req(d, 'readwrite', function(s) {
        return s.put(url, kunci(id))
      }).then(function() {
        ids[id] = 1;
        return true
      });
    });
  };
  S.ambil = function(id) {
    return buka().then(function(d) {
      if (!d) {
        try {
          return localStorage.getItem(lsPrefix + id)
        } catch (e) {
          return null
        }
      }
      return req(d, 'readonly', function(s) {
        return s.get(kunci(id))
      });
    });
  };
  S.hapus = function(id) {
    delete ids[id];
    return buka().then(function(d) {
      if (!d) {
        try {
          localStorage.removeItem(lsPrefix + id)
        } catch (e) { }
        return
      }
      return req(d, 'readwrite', function(s) {
        return s.delete(kunci(id))
      });
    });
  };
  /* Hapus foto yatim (catatannya sudah tidak ada) */
  S.bersihkan = function(valid) {
    var ok = {};
    valid.forEach(function(x) {
      ok[x.id] = 1
    });
    return Promise.all(Object.keys(ids).filter(function(id) {
      return !ok[id]
    }).map(S.hapus));
  };
  /* Kompres gambar ke JPEG. opsi: {sisi:1280, mutu:.72, kotak:false} */
  S.kompres = function(file, o) {
    o = o || {};
    var sisi = o.sisi || 1280, mutu = o.mutu || .72;
    return new Promise(function(res, rej) {
      if (!file || !/^image\//.test(file.type)) {
        rej(new Error('Pilih file gambar.'));
        return
      }
      if (file.size > 20 * 1024 * 1024) {
        rej(new Error('Gambar terlalu besar (maks. 20 MB).'));
        return
      }
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function() {
        var w = im.naturalWidth, h = im.naturalHeight, sx = 0, sy = 0, sw = w, sh = h, cw, ch;
        if (o.kotak) {
          var m = Math.min(w, h);
          sx = (w - m) / 2;
          sy = (h - m) / 2;
          sw = sh = m;
          cw = ch = Math.min(sisi, m)
        }
        else {
          var k = Math.min(1, sisi / Math.max(w, h));
          cw = Math.round(w * k);
          ch = Math.round(h * k)
        }
        var c = document.createElement('canvas');
        c.width = cw;
        c.height = ch;
        var g = c.getContext('2d');
        g.fillStyle = '#fff';
        g.fillRect(0, 0, cw, ch);
        g.imageSmoothingQuality = 'high';
        g.drawImage(im, sx, sy, sw, sh, 0, 0, cw, ch);
        URL.revokeObjectURL(url);
        res(c.toDataURL('image/jpeg', mutu));
      };
      im.onerror = function() {
        URL.revokeObjectURL(url);
        rej(new Error('Gambar tidak bisa dibaca.'))
      };
      im.src = url;
    });
  };
  /* ----- form Catat ----- */
  function tampilPrev(url) {
    $('fotoImg').src = url || '';
    $('fotoPrev').hidden = !url;
    $('fotoBtn').textContent = url ? 'Ganti foto struk' : 'Tambah foto struk (opsional)';
  }
  S.reset = function() {
    foto = null;
    hapusFoto = false;
    tampilPrev('');
    $('foto').value = ''
  };
  S.muat = function(id) {
    foto = null;
    hapusFoto = false;
    tampilPrev('');
    if (S.has(id)) S.ambil(id).then(function(u) {
      if (u && editId === +id || u && String(editId) === String(id)) tampilPrev(u)
    });
  };
  S.selesai = function(id) {
    var p = Promise.resolve();
    if (foto) p = S.simpan(id, foto); else if (hapusFoto) p = S.hapus(id);
    return p.then(function() {
      S.reset()
    });
  };
  /* ----- penampil (dengan keterangan, geser antar struk, simpan foto) ----- */
  var vList = [], vIdx = 0, vUrl = '';
  function cari(id) {
    for (var i = 0; i < data.length; i++)if (String(data[i].id) === String(id)) return data[i];
    return null
  }
  function tampil(i) {
    vIdx = i;
    var id = vList[i], x = cari(id);
    $('viewerP').hidden = $('viewerN').hidden = vList.length < 2;
    $('viewerT').textContent = x ? (x.k || katLabel(x)) : 'Foto struk';
    $('viewerS').textContent = (x ? fmtD(x.t) + ' \u00b7 ' + katLabel(x) + ' \u00b7 ' + (x.j === 'in' ? '+' : '-') + rp(x.n) : '') + (vList.length > 1 ? '  (' + (i + 1) + '/' + vList.length + ')' : '');
    S.ambil(id).then(function(u) {
      if (vList[vIdx] !== id) return;
      if (!u) {
        toast('Foto tidak ditemukan');
        return
      }
      vUrl = u;
      $('viewerImg').src = u;
    });
  }
  S.lihat = function(id, list) {
    vList = (list && list.length ? list : [id]).map(String);
    var i = vList.indexOf(String(id));
    if (i < 0) {
      vList = [String(id)];
      i = 0
    }
    var v = $('viewer');
    tampil(i);
    v.hidden = false;
    void v.offsetWidth;
    v.classList.add('show');
  };
  function geserFoto(d) {
    if (vList.length < 2) return;
    tampil((vIdx + d + vList.length) % vList.length)
  }
  function tutup() {
    var v = $('viewer');
    v.classList.remove('show');
    setTimeout(function() {
      v.hidden = true;
      $('viewerImg').removeAttribute('src')
    }, 280)
  }
  $('viewerP').onclick = function() {
    geserFoto(-1)
  };
  $('viewerN').onclick = function() {
    geserFoto(1)
  };
  $('viewerSave').onclick = function() {
    if (!vUrl) return;
    var x = cari(vList[vIdx]), raw = atob(vUrl.split(',')[1] || ''), b = new Uint8Array(raw.length), i;
    for (i = 0; i < raw.length; i++)b[i] = raw.charCodeAt(i);
    saveFile('struk-' + (x ? x.t : 'foto') + '-' + vList[vIdx] + '.jpg', b, 'image/jpeg').then(function() {
      toast('Foto disimpan')
    }).catch(function(e) {
      toast(e && e.code === 'declined' ? 'Dibatalkan' : 'Foto gagal disimpan')
    });
  };
  var tx0 = null;
  $('viewer').addEventListener && $('viewer').addEventListener('touchstart', function(e) {
    tx0 = e.touches && e.touches[0] ? e.touches[0].clientX : null
  }, { passive: true });
  $('viewer').addEventListener && $('viewer').addEventListener('touchend', function(e) {
    if (tx0 === null) return;
    var t = e.changedTouches && e.changedTouches[0];
    if (!t) return;
    var dx = t.clientX - tx0;
    tx0 = null;
    if (Math.abs(dx) > 60) geserFoto(dx < 0 ? 1 : -1);
  }, { passive: true });
  /* ----- galeri semua foto struk ----- */
  var galTok = 0;
  function isiGaleri() {
    var sc = $('galeriSc').value, tok = ++galTok, g = $('galeriG');
    var arr = data.filter(function(x) {
      return S.has(x.id) && (sc === 'semua' || x.t.slice(0, 7) === ym)
    }).sort(function(a, c) {
      return c.t.localeCompare(a.t) || c.id - a.id
    });
    $('galeriN').textContent = arr.length ? String(arr.length) : '';
    if (!arr.length) {
      g.innerHTML = '<p class="empty">Belum ada foto struk' + (sc === 'bulan' ? ' di bulan ini' : '') + '. Foto ditambahkan lewat tombol "Tambah foto struk" di halaman Catat.</p>';
      return
    }
    g.innerHTML = arr.map(function(x) {
      return '<button type="button" class="gal-it" data-id="' + x.id + '"><span class="gal-img"></span><b>' + esc(x.k || katLabel(x)) + '</b><span>' + fmtD(x.t) + ' \u00b7 <em class="' + x.j + '">' + (x.j === 'in' ? '+' : '-') + rp(x.n) + '</em></span></button>';
    }).join('');
    var ids = arr.map(function(x) {
      return String(x.id)
    }), its = g.querySelectorAll('.gal-it');
    g.onclick = function(e) {
      var b = e.target.closest('.gal-it');
      if (b) S.lihat(b.getAttribute('data-id'), ids)
    };
    arr.forEach(function(x, i) {
      S.ambil(x.id).then(function(u) {
        if (!u || tok !== galTok || !its[i]) return;
        var im = new Image();
        im.alt = 'Foto struk';
        im.loading = 'lazy';
        im.src = u;
        its[i].firstChild.appendChild(im);
      })
    });
  }
  function bukaGaleri() {
    var v = $('galeri');
    isiGaleri();
    v.hidden = false;
    void v.offsetWidth;
    v.classList.add('show')
  }
  function tutupGaleri() {
    var v = $('galeri');
    v.classList.remove('show');
    setTimeout(function() {
      v.hidden = true;
      $('galeriG').innerHTML = '';
      galTok++
    }, 280)
  }
  S.galeri = bukaGaleri;
  $('galBtn').onclick = bukaGaleri;
  $('galeriX').onclick = tutupGaleri;
  $('galeriSc').onchange = isiGaleri;
  $('galeri').onclick = function(e) {
    if (e.target === this) tutupGaleri()
  };
  $('fotoBtn').onclick = function() {
    $('foto').click()
  };
  $('foto').onchange = function() {
    var f = this.files && this.files[0];
    if (!f) return;
    toast('Memproses foto...');
    S.kompres(f, { sisi: 1280, mutu: .72 }).then(function(u) {
      foto = u;
      hapusFoto = false;
      tampilPrev(u);
      toast('Foto siap disimpan bersama catatan')
    })
      .catch(function(e) {
        toast(e.message || 'Foto gagal diproses')
      });
    this.value = '';
  };
  $('fotoDel').onclick = function() {
    foto = null;
    hapusFoto = !!editId;
    tampilPrev('')
  };
  $('viewerX').onclick = tutup;
  $('viewer').onclick = function(e) {
    if (e.target === this) tutup()
  };
  if (document.addEventListener) document.addEventListener('keydown', function(e) {
    if (!$('viewer').hidden) {
      if (e.key === 'Escape') tutup(); else if (e.key === 'ArrowLeft') geserFoto(-1); else if (e.key === 'ArrowRight') geserFoto(1);
    } else if (e.key === 'Escape' && !$('galeri').hidden) tutupGaleri();
  });
  return S;
})();
