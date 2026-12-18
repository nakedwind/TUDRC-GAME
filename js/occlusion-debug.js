/* ===== 開發用：顯示遮擋線（F7 開關；只有自己的電腦上能用，線上版沒有）=====
   人物和物件排前後，是比「腳底線」：線越下面越晚畫、越蓋在上面。這裡把每條線畫出來，
   哪個物件突然蓋住人，打開看一眼就知道是哪條線不對：
     青色實線＝物件自己的線（圖片底部）
     綠色實線＝物件有設遮擋線（編輯器「人物遮擋線」、物件編輯器的碰撞方框、椅子）
     黃色粗線＋「借」＝勾了「貼附在後面的東西上」，借了後面那張圖的線（js/maploader.js 的 stampAttaches）
     紅色短線＝人物、怪物的腳底線：紅線在物件的線下面＝人畫在物件前面
   只畫 1 樓、照底部排前後的那些（地板、上層這些不跟人排前後的不畫）。 */
const OccDebug = (() => {
  let on = false;
  window.addEventListener('keydown', e => {
    if (e.key !== 'F7' || e.repeat || !ON_DEV_PC) return;
    e.preventDefault(); on = !on;
  });
  return { get on() { return on; } };
})();
// render.js 畫完所有東西之後呼叫（世界座標）；sortables＝這一幀排好前後的清單（拿人物的腳底線）
function drawOcclusionDebug(ctx, sortables) {
  if (!OccDebug.on || !MAP) return;
  const v = mapDrawRect;
  ctx.save();
  ctx.font = 'bold 10px sans-serif'; ctx.textBaseline = 'bottom'; ctx.textAlign = 'left';
  for (const it of mapOccluders()) {
    if (it.floor !== 1 || it.band !== DRAW_BAND.obj || it.part) continue;
    const x0 = OX + it.x0, x1 = OX + it.x1, y = OY + it.y;
    if (v && (x1 < v.x0 || x0 > v.x1 || y < v.y0 || y > v.y1 + CELL)) continue;
    const borrowed = !it.fixedDepth && it.y !== it.y1;
    ctx.strokeStyle = borrowed ? '#ffd23f' : it.fixedDepth ? '#4dff88' : '#3ee0ff';
    ctx.lineWidth = borrowed ? 3 : 1.5;
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
    if (borrowed) {
      ctx.setLineDash([3, 3]); ctx.lineWidth = 1;   // 虛線連回自己原本的底部
      ctx.beginPath(); ctx.moveTo(x0 + 2, OY + it.y1); ctx.lineTo(x0 + 2, y); ctx.stroke(); ctx.setLineDash([]);
      const name = it.kind === 'stamp' ? (mapTileById(it.stamp.id) || {}).name || it.stamp.id : (mapTileById(it.id) || {}).name || it.id;
      ctx.fillStyle = '#000'; ctx.fillText('借 ' + name, x0 + 5, y - 1); ctx.fillStyle = '#ffd23f'; ctx.fillText('借 ' + name, x0 + 4, y - 2);
    }
  }
  ctx.strokeStyle = '#ff3b3b'; ctx.lineWidth = 3;
  for (const s of sortables) {
    const a = s.who; if (!a || !Number.isFinite(a.x) || !Number.isFinite(s.y) || !('hp' in a || 'name' in a)) continue;
    ctx.beginPath(); ctx.moveTo(a.x - 14, s.y); ctx.lineTo(a.x + 14, s.y); ctx.stroke();
  }
  ctx.restore();
}
