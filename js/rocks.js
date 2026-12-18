/* ===== 地圖上擺的石頭（data/objects.js 的 rock_*：小石頭、中石頭、大石頭）=====
   ・在地圖編輯器擺（格子素材或圖章），血量、碰撞在物件編輯器調；不能蓋（data/balance.js 的 DISABLED_BUILD_IDS）。
   ・溫特開槍：游標點在石頭的圖上才打石頭（不搶怪物的子彈；點在怪物身上還是打怪物）。
     每一發扣血、石頭閃白、噴碎石；血量打完就碎成好幾塊飛出去（借虱目魚王吐建築落地的碎掉動畫，js/milkfish-king.js 的 mkShatter）。
   ・碎掉後就跟被怪物打掉一樣：擋路格拿掉、這場戰鬥裡這顆石頭不會再出現（js/build.js 的 removeBarrier）。
   ・虱目魚王會把石頭吞下去再吐出來砸人（js/milkfish-king.js）。
   js/game.js 開槍時呼叫 rockShotTarget／damageRock；js/render.js 畫障礙物時呼叫 drawRockFlash。
*/
const ROCK_FX = {
  flashTime: .12,    // 被打中閃白幾秒
};
// ---- 小石片（異質礦、普通礦石、地圖石頭、落石變成的擋路大石頭，被打中時都用這個）----
// 薄薄的尖角石片從被打中的地方噴出去（大多往攻擊者那邊彈回來），翻滾、落地彈一下、慢慢淡掉
const STONE_CHIP = {
  hit: 1.5,          // 小的石頭／礦（一格寬）每被打一下平均噴幾片（1.5＝有時 1 片、有時 2 片）
  hitBig: 2.5,       // 大的（兩格寬以上）每被打一下平均噴幾片
  break: 6,         // 碎掉時噴幾片
  size: [.65, 1.3],  // 石片大小（像素）
  speed: [70, 190],  // 往外飛的速度
  up: [90, 230],     // 往上彈的速度
  life: [.7, 1.2],   // 幾秒後消失
  spread: 1.1,       // 噴的方向張多開（弧度，往攻擊者那邊為中心）
  gap: .05,          // 同一顆石頭最快幾秒噴一次（射速很快的槍才不會噴太多）
  max: 260,          // 畫面上石片、石礫總共最多幾顆（太多會卡）
};
// 石片顏色：[裡面, 邊框]。異質礦會混幾片紫色結晶
const STONE_CHIP_GREY = [['#9a8c78', '#2e2820'], ['#d8ccb4', '#4a4034'], ['#6f6454', '#221d17']];
const STONE_CHIP_CRYSTAL = [['#c47dff', '#6a2fa8'], ['#e3b8ff', '#8a4fd0']];
// o：被打的石頭；x、y：打中的位置；from：攻擊者（沒有就往四面八方噴）；broke：true＝碎掉那一下
// 石片跟葫蘆猴的石礫放同一組陣列（G.gourdRocks），更新、繪製都由 js/gourd-monkey.js 處理
function stoneChipFx(o, x, y, from, broke) {
  const S = STONE_CHIP, now = performance.now() / 1000, R = (a, b) => a + Math.random() * (b - a);
  if (!broke && now - (o.chipAt || 0) < S.gap) return;
  o.chipAt = now;
  const list = G.gourdRocks = G.gourdRocks || [], big = (o.w || 1) >= 2, crystal = !!o.ore && oreHasCrystals(o);
  const n = Math.min(Math.floor((broke ? S.break : big ? S.hitBig : S.hit) + Math.random()), S.max - list.length);
  const back = from && !broke ? Math.atan2(from.y - y, from.x - x) : null, floor = floorAtPoint(x, y);
  const wide = Math.max(0, (o.w || 1) - 1) * CELL * .3;   // 越寬的石頭：越靠近攻擊者那一側噴出來，不然都被石頭自己擋在中間
  if (back != null) { x += Math.cos(back) * wide; y += Math.sin(back) * wide * .4; }
  for (let i = 0; i < n; i++) {
    const a = back == null || Math.random() < .25 ? Math.random() * Math.PI * 2 : back + R(-S.spread, S.spread);   // 四分之一亂噴，其他往攻擊者那邊
    const sp = R(S.speed[0], S.speed[1]), len = R(S.size[0], S.size[1]) * (big ? 1.2 : 1), thin = len * R(.35, .6);
    const cols = crystal && Math.random() < .35 ? STONE_CHIP_CRYSTAL : STONE_CHIP_GREY;
    list.push({ floor, x: x + R(-6, 6) * (big ? 1.6 : 1) + (back == null ? R(-wide, wide) : 0), y: y + R(-2, 4), z: R(4, 16), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .5, vz: R(S.up[0], S.up[1]),
      spin: R(-18, 18), rot: Math.random() * 6, pts: [[-len, R(-.3, .3) * thin], [R(-.3, .3) * len, -thin], [len, R(-.5, .5) * thin], [R(-.4, .4) * len, thin]],   // 扁扁的尖角四邊形
      col: cols[Math.floor(Math.random() * cols.length)], life: R(S.life[0], S.life[1]), bounces: 0, chip: true });
  }
}
// 怪物打擋路的石頭（地圖石頭、葫蘆猴王和蛇王震下來的大石頭 gkBoulder）：一樣噴石片（js/enemy-ai.js、js/gourd-monkey.js 呼叫）
const isStoneBlock = o => isRock(o) || !!(o && /^gkBoulder/.test(String(o.type || '')));
function stoneBlockHitFx(o, from) {
  if (!isStoneBlock(o)) return;
  const c = rockCenter(o);
  stoneChipFx(o, c.x, c.y, from, o.hp <= 0);
}
const isRock = o => !!(o && o.kind === 'obstacle' && /^rock_/.test(String(o.type || '')));
// 石頭的圖在畫面上的範圍（瞄準、閃白用）：圖章照圖章的位置和大小；格子素材固定一格（跟地圖畫的一樣）
function rockArtBox(o) {
  const s = o.mapSource && typeof o.mapSource === 'object' ? o.mapSource : null;
  if (s && typeof mapStampW === 'function') {
    const t = o.mapTileId && typeof mapTileById === 'function' ? mapTileById(o.mapTileId) : null;
    return { x: OX + s.c * CELL + (s.ox || 0), y: OY + s.r * CELL + (s.oy || 0), w: mapStampW(s, t) * CELL, h: mapStampH(s, t) * CELL };
  }
  const off = typeof obstacleOff === 'function' ? obstacleOff(o) : [0, 0];
  return { x: OX + o.c * CELL + off[0], y: OY + o.r * CELL + off[1], w: (o.w || 1) * CELL, h: (o.h || 1) * CELL };
}
const rockCenter = o => { const b = rockArtBox(o); return { x: b.x + b.w / 2, y: b.y + b.h * .6 }; };
// 給溫特瞄準用的「假目標」（跟油桶、異質礦一樣）
function rockProxy(o) {
  if (!o.rockProxy) { const c = rockCenter(o); o.rockProxy = { x: c.x, y: c.y, hp: 1, maxhp: 1, rockRef: o }; }
  return o.rockProxy;
}
// 溫特開槍：游標點在哪顆石頭的圖上（射程內、照得到、中間沒有牆）→ 回傳 { proxy, d }；沒有就 null
function rockShotTarget(p, aim, range) {
  let best = null;
  for (const o of G.obstacles) {
    if (!isRock(o) || o.hp <= 0) continue;
    const b = rockArtBox(o), pad = 4;
    if (aim.x < b.x - pad || aim.x > b.x + b.w + pad || aim.y < b.y - pad || aim.y > b.y + b.h + pad) continue;
    const c = rockCenter(o), d = Math.hypot(c.x - p.x, c.y - p.y);
    if (d > range || (typeof shotLit === 'function' && !shotLit(c.x, c.y)) || !hasLineOfSight(p.x, p.y, c.x, c.y)) continue;
    if (!best || d < best.d) best = { proxy: rockProxy(o), d };
  }
  return best;
}
// 扣石頭的血（source：'player'…）；打完就碎掉
function damageRock(o, amount, source) {
  if (!isRock(o) || o.hp <= 0 || !G.obstacles.includes(o)) return;
  const c = rockCenter(o);
  o.hp -= amount; o.lastHitBy = source; o.rockFlashT = ROCK_FX.flashTime;
  flashDmg('-' + Math.round(amount), c.x, c.y - 26, '#d8cfc0', { small: true });
  stoneChipFx(o, c.x, c.y, source === 'player' ? G.player : null);
  if (o.hp > 0) { if (typeof sfxAt === 'function') sfxAt('knock2', c.x, c.y, .5, 'rock-hit'); return; }
  breakRock(o);
}
// 碎掉：切成好幾塊飛出去、噴一大把碎石和灰、震一下，再把石頭拿掉
function breakRock(o) {
  const c = rockCenter(o), b = rockArtBox(o);
  if (typeof mkShatter === 'function') mkShatter(o, b.x + b.w / 2, b.y + b.h);   // 用石頭的圖切成好幾塊（js/milkfish-king.js）
  stoneChipFx(o, c.x, c.y, null, true);
  if (typeof rockBurstFx === 'function' && typeof ELITE_BIRD !== 'undefined') rockBurstFx(c.x, b.y + b.h - 4, ELITE_BIRD.runDust);   // 一團灰（js/gourd-monkey.js）
  if (typeof nearbyImpact === 'function') nearbyImpact(c.x, c.y, 3 + Math.min(4, (o.maxhp || o.hp || 150) / 100), 0);
  if (typeof sfxAt === 'function') { sfxAt('knock2', c.x, c.y, 1, 'rock-break'); sfxAt('storySandbagBreak', c.x, c.y, .6, 'rock-break-2'); }
  o.hp = 0;
  if (typeof destroyObstacleNow === 'function') destroyObstacleNow(o); else removeBarrier(o);   // 擋路格拿掉、大家重新找路
}
// 被打中時整顆石頭閃白（js/render.js 的 drawObstacle 呼叫；地圖上的石頭是地圖自己畫的，這裡只蓋一層白色）
const rockWhiteCache = new Map();
function drawRockFlash(ctx, o, dt) {
  if (!(o.rockFlashT > 0)) return;
  const img = typeof mkItemImage === 'function' ? mkItemImage(o) : null;
  if (!img || !img.naturalWidth) return;
  let white = rockWhiteCache.get(img);
  if (!white) {   // 把石頭的圖做成一張純白剪影（只做一次）
    white = document.createElement('canvas'); white.width = img.naturalWidth; white.height = img.naturalHeight;
    const g = white.getContext('2d'); g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#ffffff'; g.fillRect(0, 0, white.width, white.height);
    rockWhiteCache.set(img, white);
  }
  const b = rockArtBox(o);
  ctx.save(); ctx.globalAlpha = .75 * Math.min(1, o.rockFlashT / ROCK_FX.flashTime); ctx.drawImage(white, b.x, b.y, b.w, b.h); ctx.restore();
}
// 每幀倒數閃白（js/game.js 的 update 呼叫）
function updateRocks(dt) {
  if (!G || !G.obstacles) return;
  for (const o of G.obstacles) if (o.rockFlashT > 0) o.rockFlashT -= dt;
}
