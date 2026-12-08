/* aggregate.js - Indeks agregasi per bulan (satu kali hitung, dipakai semua tampilan) */
var IX = null, ixDirty = true, lim = 50, EMPTY = { i: 0, o: 0, ni: 0, no: 0, co: {}, ci: {}, me: {}, dt: {}, dn: {}, lo: {}, big: null, list: [], s: [] };
function bucket(m) {
  return IX.m[m] || (IX.m[m] = { i: 0, o: 0, ni: 0, no: 0, co: {}, ci: {}, me: {}, dt: {}, dn: {}, lo: {}, big: null, list: [], s: [] })
}
function buildIX() {
  if (IX && !ixDirty && IX.ref === data && IX.len === data.length) return IX;
  IX = { ref: data, len: data.length, all: 0, m: {}, keys: [] };
  for (var k = 0; k < data.length; k++) {
    var x = data[k], b = bucket(x.t.slice(0, 7));
    if (x.j === 'in') {
      b.i += x.n;
      b.ni++;
      b.ci[x.c] = (b.ci[x.c] || 0) + x.n;
      IX.all += x.n;
      b.dn[x.t] = (b.dn[x.t] || 0) + x.n
    }
    else {
      b.o += x.n;
      b.no++;
      b.co[x.c] = (b.co[x.c] || 0) + x.n;
      if (x.c === 'Lainnya' && x.cl) {
        var lk = x.cl.toLowerCase(), lo = b.lo[lk] || (b.lo[lk] = { l: x.cl, n: 0 });
        lo.n += x.n
      }
      var mm = x.m || 'Tidak dicatat';
      b.me[mm] = (b.me[mm] || 0) + x.n;
      b.dt[x.t] = (b.dt[x.t] || 0) + x.n;
      b.dn[x.t] = (b.dn[x.t] || 0) - x.n;
      if (!b.big || x.n > b.big.n) b.big = x;
      IX.all -= x.n
    }
    b.list.push(x);
  }
  IX.keys = Object.keys(IX.m).sort();
  IX.keys.forEach(function(m) {
    var b = IX.m[m];
    b.list.sort(function(a, c) {
      return a.t < c.t ? 1 : a.t > c.t ? -1 : c.id - a.id
    });
    b.s = b.list.map(function(x) {
      return (x.k + ' ' + x.c + ' ' + (x.cl || '') + ' ' + (x.m || '')).toLowerCase()
    });
  });
  ixDirty = false;
  return IX;
}
function baseBefore(m) {
  var s = 0;
  IX.keys.forEach(function(k) {
    if (k < m) {
      var b = IX.m[k];
      s += b.i - b.o
    }
  });
  return s
}
