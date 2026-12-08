/* xlsx-writer.js - Pembuat file .xlsx kecil (tanpa pustaka luar) yang bisa menyisipkan gambar.
   Dipakai untuk ekspor Excel supaya foto struk ikut tampil di dalam sel. Berjalan offline.
   Pemakaian: XW.build({sheets:[...], images:[Uint8Array JPEG, ...]}) -> Uint8Array (isi file .xlsx)
   o.paper : kode ukuran kertas Excel (9=A4, 11=A5, 14=Folio/F4, 1=Letter, 5=Legal); bila diisi, tiap lembar dicetak muat selebar kertas
   o.orient: 'auto' (lanskap untuk lembar yang lebar) | 'portrait' | 'landscape'
   sheet : {name, cols:[lebar], rows:[null | {h:tinggiPt, c:[sel,...]}], freeze:jumlahBaris, grid:false, land:true, imgs:[...]}
   sel   : teks | angka | null | {v, s:gaya, f:rumus, link:"'Lembar'!A1"}   (v = nilai tersimpan untuk rumus)
   imgs  : {i:indeksGambar, col, row, w, h, dx, dy}   (col/row mulai dari 0, w/h/dx/dy dalam piksel) */
var XW = (function() {
  var X = {}, T = [];
  (function() {
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++)c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      T[n] = c >>> 0
    }
  })();
  function crc(b) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < b.length; i++)c = T[(c ^ b[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0
  }
  function u8(s) {
    var t = unescape(encodeURIComponent(s)), b = new Uint8Array(t.length);
    for (var i = 0; i < t.length; i++)b[i] = t.charCodeAt(i);
    return b
  }
  function esc(s) {
    return String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  }
  function colL(n) {
    var s = '';
    n++;
    while (n > 0) {
      var m = (n - 1) % 26;
      s = String.fromCharCode(65 + m) + s;
      n = Math.floor((n - 1) / 26)
    }
    return s
  }
  X.colL = colL;
  /* ZIP tanpa kompresi (method 0). files: [{n:nama, d:Uint8Array}] */
  function zip(files) {
    var parts = [], cd = [], off = 0, i;
    function u16(v, a, o) {
      a[o] = v & 255;
      a[o + 1] = (v >>> 8) & 255
    }
    function u32(v, a, o) {
      a[o] = v & 255;
      a[o + 1] = (v >>> 8) & 255;
      a[o + 2] = (v >>> 16) & 255;
      a[o + 3] = (v >>> 24) & 255
    }
    for (i = 0; i < files.length; i++) {
      var nm = u8(files[i].n), d = files[i].d, c = crc(d), h = new Uint8Array(30);
      u32(0x04034b50, h, 0);
      u16(20, h, 4);
      u16(0x0800, h, 6);
      u16(0, h, 8);
      u16(0, h, 10);
      u16(0x21, h, 12);
      u32(c, h, 14);
      u32(d.length, h, 18);
      u32(d.length, h, 22);
      u16(nm.length, h, 26);
      u16(0, h, 28);
      parts.push(h, nm, d);
      var e = new Uint8Array(46);
      u32(0x02014b50, e, 0);
      u16(20, e, 4);
      u16(20, e, 6);
      u16(0x0800, e, 8);
      u16(0, e, 10);
      u16(0, e, 12);
      u16(0x21, e, 14);
      u32(c, e, 16);
      u32(d.length, e, 20);
      u32(d.length, e, 24);
      u16(nm.length, e, 28);
      u32(off, e, 42);
      cd.push(e, nm);
      off += 30 + nm.length + d.length;
    }
    var cl = 0;
    for (i = 0; i < cd.length; i++)cl += cd[i].length;
    var z = new Uint8Array(22);
    u32(0x06054b50, z, 0);
    u16(files.length, z, 8);
    u16(files.length, z, 10);
    u32(cl, z, 12);
    u32(off, z, 16);
    var all = parts.concat(cd, [z]), tot = 0;
    for (i = 0; i < all.length; i++)tot += all[i].length;
    var out = new Uint8Array(tot), p = 0;
    for (i = 0; i < all.length; i++) {
      out.set(all[i], p);
      p += all[i].length
    }
    return out;
  }
  X.zip = zip;
  /* Ukuran (lebar, tinggi) gambar JPEG dari byte-nya; null bila bukan JPEG yang valid */
  X.jpegSize = function(b) {
    if (!b || b.length < 4 || b[0] !== 0xFF || b[1] !== 0xD8) return null;
    var i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xFF) {
        i++;
        continue
      }
      var m = b[i + 1];
      if (m === 0xFF) {
        i++;
        continue
      }
      if (m === 0x01 || (m >= 0xD0 && m <= 0xD9)) {
        i += 2;
        continue
      }
      if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) {
        var h = (b[i + 5] << 8) | b[i + 6], w = (b[i + 7] << 8) | b[i + 8];
        return w > 0 && h > 0 ? { w: w, h: h } : null;
      }
      i += 2 + ((b[i + 2] << 8) | b[i + 3]);
    }
    return null;
  };
  /* data URL JPEG -> {b:Uint8Array, w, h}; null bila bukan JPEG */
  X.dataUrl = function(u) {
    if (typeof u !== 'string' || u.indexOf('data:image/jpeg;base64,') !== 0) return null;
    var s = atob(u.slice(23)), b = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++)b[i] = s.charCodeAt(i);
    var z = X.jpegSize(b);
    return z ? { b: b, w: z.w, h: z.h } : null;
  };
  /* Gaya sel (nama -> nomor xf di styles.xml) */
  var ST = { base: 16, h: 1, m: 2, mb: 3, b: 4, ti: 5, pct: 6, wrap: 7, d: 8, 'in': 9, out: 10, lk: 11, nt: 12, tb: 13, c: 14, n: 15 };
  var STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
    + '<numFmts count="2"><numFmt numFmtId="164" formatCode="&quot;Rp &quot;#,##0;[Red]\\-&quot;Rp &quot;#,##0"/><numFmt numFmtId="165" formatCode="dd\\ mmm\\ yyyy"/></numFmts>'
    + '<fonts count="8">'
    + '<font><sz val="11"/><color rgb="FF1D2B24"/><name val="Calibri"/><family val="2"/></font>'
    + '<font><b/><sz val="11"/><color rgb="FF1D2B24"/><name val="Calibri"/><family val="2"/></font>'
    + '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font>'
    + '<font><b/><sz val="16"/><color rgb="FF1F7A4D"/><name val="Calibri"/><family val="2"/></font>'
    + '<font><sz val="11"/><color rgb="FF1F7A4D"/><name val="Calibri"/><family val="2"/></font>'
    + '<font><sz val="11"/><color rgb="FFC4452F"/><name val="Calibri"/><family val="2"/></font>'
    + '<font><u/><sz val="11"/><color rgb="FF0563C1"/><name val="Calibri"/><family val="2"/></font>'
    + '<font><i/><sz val="10"/><color rgb="FF6B7A72"/><name val="Calibri"/><family val="2"/></font>'
    + '</fonts>'
    + '<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>'
    + '<fill><patternFill patternType="solid"><fgColor rgb="FF1F7A4D"/><bgColor indexed="64"/></patternFill></fill>'
    + '<fill><patternFill patternType="solid"><fgColor rgb="FFE8F3EC"/><bgColor indexed="64"/></patternFill></fill></fills>'
    + '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>'
    + '<border><left/><right/><top style="thin"><color rgb="FF8A9A90"/></top><bottom/><diagonal/></border></borders>'
    + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
    + '<cellXfs count="17">'
    + '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center"/></xf>'
    + '<xf numFmtId="0" fontId="2" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>'
    + '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment vertical="center"/></xf>'
    + '<xf numFmtId="164" fontId="1" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>'
    + '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center"/></xf>'
    + '<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center"/></xf>'
    + '<xf numFmtId="9" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment vertical="center"/></xf>'
    + '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>'
    + '<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>'
    + '<xf numFmtId="164" fontId="4" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyAlignment="1"><alignment vertical="center"/></xf>'
    + '<xf numFmtId="164" fontId="5" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyAlignment="1"><alignment vertical="center"/></xf>'
    + '<xf numFmtId="0" fontId="6" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>'
    + '<xf numFmtId="0" fontId="7" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center"/></xf>'
    + '<xf numFmtId="0" fontId="1" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>'
    + '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>'
    + '<xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment vertical="center"/></xf>'
    + '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center"/></xf>'
    + '</cellXfs>'
    + '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  var NS = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  var HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  var RELNS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  function safeName(n, used) {
    n = String(n).replace(/[\[\]:*?\/\\]/g, ' ').trim().slice(0, 31) || 'Lembar';
    var b = n, k = 2;
    while (used[n.toLowerCase()]) {
      n = b.slice(0, 28) + ' ' + k++
    }
    used[n.toLowerCase()] = 1;
    return n;
  }
  X.build = function(o) {
    var sst = [], sidx = {}, files = [], sheets = o.sheets, images = o.images || [], names = {}, si, i, j;
    function S(s) {
      if (sidx[s] === undefined) {
        sidx[s] = sst.length;
        sst.push(s)
      }
      return sidx[s]
    }
    var titles = '', wbSheets = '', wbRels = '', ctSheets = '', ctDraw = '', anyImg = false;
    for (si = 0; si < sheets.length; si++) {
      var sh = sheets[si], nm = safeName(sh.name, names);
      sh._n = nm;
    }
    for (si = 0; si < sheets.length; si++) {
      sh = sheets[si];
      var rows = sh.rows || [], xml = '', links = '', maxC = 0;
      for (i = 0; i < rows.length; i++) {
        var r = rows[i];
        if (!r) continue;
        var cs = '';
        for (j = 0; j < r.c.length; j++) {
          var c = r.c[j];
          if (c === null || c === undefined || c === '') continue;
          if (typeof c !== 'object') c = { v: c };
          var ref = colL(j) + (i + 1), sa = ' s="' + (ST[c.s || 'base'] || 16) + '"';
          if (j + 1 > maxC) maxC = j + 1;
          if (c.f !== undefined) {
            var fv = typeof c.v === 'number' ? '<v>' + c.v + '</v>' : (c.v !== undefined ? '<v>' + esc(c.v) + '</v>' : '');
            cs += '<c r="' + ref + '"' + sa + (typeof c.v === 'string' ? ' t="str"' : '') + '><f>' + esc(c.f) + '</f>' + fv + '</c>';
          } else if (typeof c.v === 'number' && isFinite(c.v)) {
            cs += '<c r="' + ref + '"' + sa + '><v>' + c.v + '</v></c>';
          } else {
            cs += '<c r="' + ref + '"' + sa + ' t="s"><v>' + S(c.v) + '</v></c>';
          }
          if (c.link) links += '<hyperlink ref="' + ref + '" location="' + esc(c.link) + '" display="' + esc(c.v) + '"/>';
        }
        xml += '<row r="' + (i + 1) + '"' + (r.h ? ' ht="' + r.h + '" customHeight="1"' : '') + '>' + cs + '</row>';
      }
      var cols = '';
      (sh.cols || []).forEach(function(w, k) {
        cols += '<col min="' + (k + 1) + '" max="' + (k + 1) + '" width="' + w + '" customWidth="1"/>'
      });
      var pane = sh.freeze ? '<pane ySplit="' + sh.freeze + '" topLeftCell="A' + (sh.freeze + 1) + '" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A' + (sh.freeze + 1) + '" sqref="A' + (sh.freeze + 1) + '"/>' : '';
      var imgs = sh.imgs || [], drawRef = '';
      if (imgs.length) {
        anyImg = true;
        var dx = '', drel = '', used = {}, rid = 0, k;
        for (k = 0; k < imgs.length; k++) {
          var im = imgs[k], rr = used[im.i];
          if (!rr) {
            rr = used[im.i] = 'rId' + (++rid);
            drel += '<Relationship Id="' + rr + '" Type="' + RELNS + '/image" Target="../media/image' + (im.i + 1) + '.jpeg"/>'
          }
          var cx = Math.round(im.w * 9525), cy = Math.round(im.h * 9525);
          dx += '<xdr:oneCellAnchor><xdr:from><xdr:col>' + im.col + '</xdr:col><xdr:colOff>' + Math.round((im.dx || 0) * 9525) + '</xdr:colOff><xdr:row>' + im.row + '</xdr:row><xdr:rowOff>' + Math.round((im.dy || 0) * 9525) + '</xdr:rowOff></xdr:from>'
            + '<xdr:ext cx="' + cx + '" cy="' + cy + '"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="' + (k + 2) + '" name="Struk ' + (k + 1) + '" descr="Foto struk"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr>'
            + '<xdr:blipFill><a:blip r:embed="' + rr + '"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill>'
            + '<xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>';
        }
        files.push({ n: 'xl/drawings/drawing' + (si + 1) + '.xml', d: u8(HEAD + '<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="' + RELNS + '">' + dx + '</xdr:wsDr>') });
        files.push({ n: 'xl/drawings/_rels/drawing' + (si + 1) + '.xml.rels', d: u8(HEAD + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + drel + '</Relationships>') });
        files.push({ n: 'xl/worksheets/_rels/sheet' + (si + 1) + '.xml.rels', d: u8(HEAD + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + RELNS + '/drawing" Target="../drawings/drawing' + (si + 1) + '.xml"/></Relationships>') });
        ctDraw += '<Override PartName="/xl/drawings/drawing' + (si + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>';
        drawRef = '<drawing r:id="rId1"/>';
      }
      var land = o.orient === 'landscape' || (o.orient !== 'portrait' && !!sh.land);
      var pg = o.paper ? '<printOptions horizontalCentered="1"/>' : '';
      var sx = HEAD + '<worksheet ' + NS + '>' + (o.paper ? '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>' : '') + '<sheetViews><sheetView workbookViewId="0"' + (sh.grid === false ? ' showGridLines="0"' : '') + (si === 0 ? ' tabSelected="1"' : '') + '>' + pane + '</sheetView></sheetViews>'
        + '<sheetFormatPr defaultRowHeight="15"/>' + (cols ? '<cols>' + cols + '</cols>' : '') + '<sheetData>' + xml + '</sheetData>'
        + (links ? '<hyperlinks>' + links + '</hyperlinks>' : '') + pg + '<pageMargins left="' + (o.paper ? '0.4' : '0.7') + '" right="' + (o.paper ? '0.4' : '0.7') + '" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>'
        + (o.paper ? '<pageSetup paperSize="' + o.paper + '" orientation="' + (land ? 'landscape' : 'portrait') + '" fitToWidth="1" fitToHeight="0"/>' : '') + drawRef + '</worksheet>';
      files.push({ n: 'xl/worksheets/sheet' + (si + 1) + '.xml', d: u8(sx) });
      if (sh.freeze) titles += '<definedName name="_xlnm.Print_Titles" localSheetId="' + si + '">\'' + sh._n.replace(/'/g, "''") + '\'!$1:$' + sh.freeze + '</definedName>';
      wbSheets += '<sheet name="' + esc(sh._n) + '" sheetId="' + (si + 1) + '" r:id="rId' + (si + 1) + '"/>';
      wbRels += '<Relationship Id="rId' + (si + 1) + '" Type="' + RELNS + '/worksheet" Target="worksheets/sheet' + (si + 1) + '.xml"/>';
      ctSheets += '<Override PartName="/xl/worksheets/sheet' + (si + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
    }
    var n = sheets.length;
    wbRels += '<Relationship Id="rId' + (n + 1) + '" Type="' + RELNS + '/styles" Target="styles.xml"/><Relationship Id="rId' + (n + 2) + '" Type="' + RELNS + '/sharedStrings" Target="sharedStrings.xml"/>';
    var ss = HEAD + '<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="' + sst.length + '" uniqueCount="' + sst.length + '">';
    for (i = 0; i < sst.length; i++)ss += '<si><t xml:space="preserve">' + esc(sst[i]) + '</t></si>';
    ss += '</sst>';
    var out = [
      {        
n: '[Content_Types].xml', d: u8(HEAD + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' + (anyImg ? '<Default Extension="jpeg" ContentType="image/jpeg"/>' : '')
          + '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' + ctSheets + ctDraw
          + '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/></Types>')      
},
      { n: '_rels/.rels', d: u8(HEAD + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + RELNS + '/officeDocument" Target="xl/workbook.xml"/></Relationships>') },
      { n: 'xl/workbook.xml', d: u8(HEAD + '<workbook ' + NS + '><bookViews><workbookView xWindow="0" yWindow="0" windowWidth="24000" windowHeight="12000"/></bookViews><sheets>' + wbSheets + '</sheets>' + (titles ? '<definedNames>' + titles + '</definedNames>' : '') + '</workbook>') },
      { n: 'xl/_rels/workbook.xml.rels', d: u8(HEAD + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + wbRels + '</Relationships>') },
      { n: 'xl/styles.xml', d: u8(STYLES) },
      { n: 'xl/sharedStrings.xml', d: u8(ss) }
    ].concat(files);
    if (anyImg) for (i = 0; i < images.length; i++)out.push({ n: 'xl/media/image' + (i + 1) + '.jpeg', d: images[i] });
    return zip(out);
  };
  return X;
})();
