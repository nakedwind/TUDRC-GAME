/* ===== 地圖飄黑霧 =====
   地圖編輯器／劇情地圖編輯器的地圖設定勾「🌑 整張地圖飄黑霧」（地圖資料 miasma: true）：
   畫面裡走得到的地方不時冒出一團黑霧，慢慢長大、往上飄、再散掉，整張地圖一直有黑霧飄來飄去（例如 F307 的月湖、德林小屋）。
   只是氣氛：不擋路、不擋視線、不扣血。
   黑霧的樣子跟劇情裡的黑霧是同一套畫法（js/story-fx.js 的 StoryFx.makePuff／drawPuffs），改那邊兩邊都會變。
   多少、多大在下面的 MAP_MIASMA 調。 */
const MAP_MIASMA = {
  rate: 1.4,     // 每秒冒幾團
  size: 2.4,     // 一團多大（格）
  max: 16,       // 畫面上最多幾團
  far: 1.5,      // 離溫特至少幾格才冒（不要冒在臉上）
};
const mapMiasma = { map: null, puffs: [], t: 0, next: 0 };
const mapMiasmaOn = () => typeof StoryFx !== 'undefined' && typeof MAP !== 'undefined' && MAP && !!MAP.miasma && !window.STORY_MODE;

// 每一幀（js/game.js 的 update）：冒新的霧團、讓霧團長大飄走
function updateMapMiasma(dt) {
  if (!mapMiasmaOn()) { mapMiasma.puffs = []; mapMiasma.map = null; return; }
  if (mapMiasma.map !== MAP) { mapMiasma.map = MAP; mapMiasma.puffs = []; mapMiasma.next = .3; }   // 換地圖：重新開始
  mapMiasma.t += dt;
  if ((mapMiasma.next -= dt) <= 0) {
    mapMiasma.next = (.5 + Math.random()) / MAP_MIASMA.rate;
    if (mapMiasma.puffs.length < MAP_MIASMA.max) {
      const vx = cam.x, vy = cam.y, vw = viewW(), vh = viewH(), p = G && G.player;
      const floor = typeof mapFloorCells === 'function' ? mapFloorCells() : null;   // 有鋪地板的格子（js/anomalous-core.js）
      for (let i = 0; i < 12; i++) {   // 在畫面裡隨機挑一格走得到的地方
        const [c, r] = cellAt(vx + Math.random() * vw, vy + Math.random() * vh);
        if (!inGrid(c, r) || isWall(c, r) || (floor && !floor.has(c + ',' + r))) continue;
        const [x, y] = center(c, r);
        if (p && Math.hypot(p.x - x, p.y - y) < MAP_MIASMA.far * CELL) continue;
        mapMiasma.puffs.push(StoryFx.makePuff(x, y, MAP_MIASMA.size * (.7 + Math.random() * .45)));
        break;
      }
    }
  }
  for (const q of mapMiasma.puffs) q.t += dt;
  mapMiasma.puffs = mapMiasma.puffs.filter(q => q.t < q.life);
}
// 畫在黑幕上面（js/render.js）：暗的地方也看得到黑霧在飄
function drawMapMiasma(g) {
  if (!mapMiasmaOn() || !mapMiasma.puffs.length) return;
  StoryFx.drawPuffs(g, mapMiasma.puffs, mapMiasma.t);
}
