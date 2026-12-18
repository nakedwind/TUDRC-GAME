/* ===== 📌 貼附在後面的東西上（地圖編輯器、基地編輯器、劇情地圖編輯器共用）=====
   遊戲裡人跟物件排前後，是看「腳底線」：腳比物件的線低（比較靠前）就畫在物件前面。
   牆上的海報、桌上的杯子自己很矮，線比牆／桌子高，只看自己的線會被後畫的牆／桌子蓋掉，
   所以這種東西要「借」後面那張圖的線（遊戲裡的判斷在 js/maploader.js 的 stampAttaches）。
   以前是程式自己猜「有重疊就借」，常常猜錯（站在樹前面的路燈、礦石也借了樹的線，把人蓋住），
   2026-12-18 起改成只有這裡勾了才借：
     素材「貼附在後面的東西上」勾選框（選素材時出現）：整個素材都算，存在 data/tiles.js 的 attach
     選取物件後的「貼附」選單：只改這一個物件（照素材／貼附／站在地上），存在地圖的 s.attach */

// 選到素材時：勾選框跟著素材（updateFlatUI 會呼叫）
function refreshTileAttachUI(t) {
  const cb = document.getElementById('tileAttach'); if (!cb) return;
  cb.checked = !!(t && t.attach);
}
// 選取物件時：選單顯示這個物件自己的設定（refreshSelPanel 會呼叫）
function refreshSelAttachUI() {
  const sel = document.getElementById('selAttach'); if (!sel) return;
  const one = selections.length === 1 && selections[0].type === 'stamp' ? curMap().stamps[selections[0].index] : null;
  const t = one && tileById(one.id);
  sel.disabled = !one;
  sel.value = one && typeof one.attach === 'boolean' ? (one.attach ? '1' : '0') : '';
  const def = sel.querySelector('option[value=""]');
  if (def) def.textContent = '照素材（' + (t && t.attach ? '貼附' : '站在地上') + '）';
}
document.getElementById('tileAttach')?.addEventListener('change', e => {
  const t = brushTile(); if (!t || t.builtin) return;
  if (e.target.checked) t.attach = true; else delete t.attach;
  saveTiles(); draw(); refreshSelAttachUI();
  setStatus('「' + t.name + '」' + (t.attach ? '已設為貼附在後面的東西上（借後面那張圖的遮擋線，例如牆上的海報）' : '已設為站在地上（只看自己的遮擋線）'), '#8fd3ff');
});
document.getElementById('selAttach')?.addEventListener('change', e => {
  const one = selections.length === 1 && selections[0].type === 'stamp' ? curMap().stamps[selections[0].index] : null;
  if (!one) return;
  pushUndo();
  if (e.target.value === '') delete one.attach; else one.attach = e.target.value === '1';
  saveMaps(); draw(); refreshSelPanel();
  setStatus(e.target.value === '' ? '這個物件改回照素材的設定' : e.target.value === '1' ? '這個物件設為貼附在後面的東西上' : '這個物件設為站在地上（不借後面的遮擋線）', '#8fd3ff');
});
