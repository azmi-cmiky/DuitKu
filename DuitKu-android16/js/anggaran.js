/* anggaran.js - Anggaran bulanan */
$("bInput").onkeydown = function(e) {
  if (e.key !== "Enter") return;
  var v = parseInt(this.value, 10);
  if (v > 0) budget[ym] = v; else return;
  sv(BKEY, budget);
  this.value = "";
  render()
};
$('bSet').onclick = function() {
  var n = parseInt($('bInput').value, 10);
  if (!(n > 0)) {
    $('bInput').focus();
    toast('Isi jumlah anggaran dulu');
    return
  }
  budget[ym] = n;
  sv(BKEY, budget);
  $('bInput').value = '';
  render();
  toast('Anggaran disimpan')
};
$('bDel').onclick = function() {
  budget[ym] = 0;
  sv(BKEY, budget);
  $('bInput').value = '';
  render();
  toast('Anggaran dihapus')
};
