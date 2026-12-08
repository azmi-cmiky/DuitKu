/* app.js - Titik masuk: memuat data lalu render pertama */
data = ld(KEY, []);
budget = ld(BKEY, {});
setJenis("out");
render();
Struk.init().then(function() {
  return Struk.bersihkan(data)
}).then(function() {
  render()
});
setTab(pref.tab || '1');
var qt = new URLSearchParams(location.search).get('tab');
if (qt === '1' || qt === '2' || qt === '3' || qt === '4' || qt === '5') setTab(qt);
moveInd(true);
