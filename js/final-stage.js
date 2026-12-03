/* ===== 最終關卡：台北車站大廳的塔防波次（企劃：docs/最終關卡企劃.md 的階段 A）=====
   - 一進地圖先有一段準備時間（prepTime 秒），之後核心開始冒怪，怪物一路往營地打（地圖勾了「怪物沒目標時去打基地」）。
   - 出怪口＝異質核心：怪物從核心旁邊冒出來（不是平常的「地圖上隨便一個暗處」）。
   - 前面的波次不出 BOSS（虱目魚王），也不出水中怪物（留到 BOSS 戰淹水時）；其他種類照地圖的怪物比例出。
   - 冒出來的怪物都加強：體型 sizeMul 倍、攻擊力 atkMul 倍（跟難度倍率疊在一起）。
   - 越後面冒得越快：從 spawnStart 倍慢慢變成 spawnEnd 倍。
   - 場上怪物滿了（maxEnemies）的時候，核心照樣重新計時，不會排隊等空位：清掉怪物之後照正常速度慢慢補，
     不會打死一隻馬上補一隻（js/anomalous-core.js 的 updateCores）。
   - 核心被打破：
       · 倒數減少 breakCut 秒（積極出去拆核心，可以早點打到 BOSS）
       · 過 regrow 秒（最短～最長）被雙蛇「倒帶」長回來：原地一個時鐘倒轉，核心再出現；每長回來一次血量乘 regrowHp
       · 全部核心同時都是破的 → 最終 BOSS 立刻提早甦醒
   - 倒數到 0（或全破提早）→ 最終 BOSS 甦醒：登場表演、BOSS 戰、地板裂開都在 js/final-fight.js。
     打倒 BOSS 才結算（剩下的核心在登場表演時會碎掉）。
   - 失敗照原本的規則：溫特陣亡、營地被打爆。
*/
// 數字以 data/monsters.js 的 BOSS_SETTINGS_DEFAULT 為準（怪物編輯器「👑 BOSS 數值」）；這裡的數字只在那邊沒有這一格時才用。
// 新增或刪掉數字欄位、改了註解之後，要跑一次 tools/build-boss-fields.py（編輯器的欄位和說明才會跟著更新）
const FINAL_STAGE = applyBossSettings('FINAL_STAGE', {
  thumb: 'images/background/Anomalous-Core.png',   // 怪物編輯器列表用的小圖
  maps: { 'map_f839e4e7-8234-4eed-9e74-8816d546689c': true },   // 哪張地圖是最終關卡（「03. 台北車站大廳（裂開2）」）
  prepTime: 45,      // 一開場的準備時間（秒）：這段時間核心不冒怪，可以先擺建築
  duration: 900,     // 塔防波次總長（秒）：900＝15 分鐘，倒數到 0 最終 BOSS 甦醒
  breakCut: 30,      // 每打破一顆核心，倒數減少幾秒
  regrow: [60, 90],  // 打破的核心過幾秒長回來（最短～最長，秒）
  regrowHp: 1.25,    // 每長回來一次，核心血量變成上一次的幾倍
  regrowAnim: 1.6,   // 長回來之前，時鐘倒轉的表演幾秒
  sizeMul: 1.2,      // 冒出來的怪物體型倍率
  atkMul: 1.3,       // 冒出來的怪物攻擊力倍率（打溫特、打隊員、打建築都算；再乘難度）
  spawnStart: .5,    // 剛開始的冒怪速度倍率（1＝核心原本的速度）
  spawnEnd: 1.5,     // 倒數快結束時的冒怪速度倍率（中間慢慢變快）
  maxEnemies: 50,    // 場上怪物上限（再乘難度的出現量）
  eliteChance: .1,   // 冒出來的怪物有幾成是菁英體（js/elite-mob.js；0.1＝大約每 10 隻 1 隻；平常地圖照怪物編輯器「⭐ 菁英體」的機率）
  spawnRadius: [1, 3],   // 怪物冒在核心旁邊幾格內（最近～最遠）
});
const FS_NO_EARLY = ['milkfish_king'];   // 塔防波次不出的 BOSS
const fsOn = () => typeof MAP !== 'undefined' && MAP && !MAP_SAFE && !!FINAL_STAGE.maps[MAP.id] && !(typeof practiceOn === 'function' && practiceOn());

// 換地圖、開新局時（js/game.js 在 seedCores 之後呼叫）
function seedFinalStage() {
  G.finalStage = null;
  if (!fsOn()) return;
  G.finalStage = { t: 0, left: FINAL_STAGE.duration, started: false, woke: false, breaks: 0 };
  for (const c of G.cores) { c.fsBaseHp = c.maxhp; c.fsRegrows = 0; }
  coreBannerSafe('最終防線', '異質體即將從核心大舉湧出——守住營地！', '#c78bff');
}
const coreBannerSafe = (a, b, col) => { if (typeof coreBanner === 'function') coreBanner(a, b, col); };

// 每幀（js/game.js 在 updateCores 之後呼叫）
function updateFinalStage(dt) {
  const S = G.finalStage; if (!S || G.over) return;
  S.t += dt;
  if (!S.started) {
    if (S.t < FINAL_STAGE.prepTime) return;
    S.started = true;
    // 每顆核心的第一批錯開：隨機排在「開場冒怪速度」的一個召喚間隔裡。
    // 不然準備時間一結束，7 顆核心會在幾秒內一起冒第一批（開場冒怪速度 spawnStart 對第一批沒作用）
    for (const c of G.cores) if (!c.dead) c.timer = Math.random() * randRange(coreSpawnRule(c).every) * finalStageSpawnScale();
    coreBannerSafe('異質體開始進攻', '', '#ff5a6e');   // 只顯示大標，不要小標
    if (typeof systemNotice === 'function') systemNotice('異質體開始從核心湧出，守住營地！', true);
  }
  if (!S.woke) {
    S.left -= dt;
    // 打破的核心：時間到就倒帶長回來
    for (const c of G.cores) {
      if (!c.dead || c.fsRegrowAt == null) continue;
      c.fsRegrowAt -= dt;
      if (c.fsRegrowAt <= 0) fsRegrowCore(c);
    }
    const allDead = G.cores.length && G.cores.every(c => c.dead);
    if (S.left <= 0 || allDead) fsWake(allDead && S.left > 0);
  }
}

// 核心被打破（js/anomalous-core.js 的 breakCore 呼叫）
function finalStageCoreBroken(core) {
  const S = G.finalStage; if (!S || S.woke) return;
  S.breaks++;
  S.left = Math.max(0, S.left - FINAL_STAGE.breakCut);
  const [lo, hi] = FINAL_STAGE.regrow;
  core.fsRegrowAt = lo + Math.random() * Math.max(0, hi - lo);
  if (typeof flash === 'function') flash('倒數 −' + FINAL_STAGE.breakCut + ' 秒', core.x, core.y - 70, '#ffd36b');
}

// 倒帶長回來：先放時鐘倒轉的表演，表演完核心才出現
function fsRegrowCore(core) {
  const [c, r] = [Math.floor(core.x / CELL), Math.floor(core.y / CELL)];
  if (G.grid[c + ',' + r]) { core.fsRegrowAt = 3; return; }   // 有建築擋在原地：等一下再試
  if (!core.fsClock) { core.fsClock = FINAL_STAGE.regrowAnim; core.fsRegrowAt = FINAL_STAGE.regrowAnim; return; }
  core.fsClock = 0; core.fsRegrowAt = null;
  core.fsRegrows = (core.fsRegrows || 0) + 1;
  const hp = Math.round((core.fsBaseHp || core.maxhp) * Math.pow(FINAL_STAGE.regrowHp, core.fsRegrows));
  Object.assign(core, { dead: false, hp, maxhp: hp, lastHp: hp, awake: false, phase: 0, awakeT: 0, hitT: 0, pool: null, scorch: null,
    timer: 1 + Math.random() * 1.5, struck: false, fsRegrown: true });
  G.effects.push({ ring: true, x: core.x, y: core.y - 30, r: 70, r2: 6, life: .45, life0: .45, color: '#c78bff' });   // 往內縮的光圈：像被吸回來
  if (typeof nearbyImpact === 'function') nearbyImpact(core.x, core.y, 5, 0);
  if (typeof sfxAt === 'function') sfxAt('corrosionImpact', core.x, core.y, .6, 'fs-regrow');
  if (typeof flash === 'function') flash('核心被倒帶回來了！', core.x, core.y - 80, '#d69bff');
}

// 最終 BOSS 甦醒（階段 B 再接上真正的 BOSS 戰）
function fsWake(early) {
  const S = G.finalStage; S.woke = true; S.left = 0;
  for (const c of G.cores) { c.fsRegrowAt = null; c.fsClock = 0; }   // 不再長回來
  if (typeof finalFightWake === 'function' && finalFightWake(early)) return;   // 登場表演、BOSS 戰（js/final-fight.js）
  coreBannerSafe(early ? '核心全數破碎——時間被逼快轉！' : '時間到了', '雙蛇甦醒……', '#c78bff');
  if (typeof systemNotice === 'function') systemNotice('最終 BOSS 甦醒了！', true);
}

// 擋住提早結算：波次還沒結束前，核心全破也不算過關（js/core-clear.js 呼叫）
function finalStageHoldsClear() { return !!(G.finalStage && !G.finalStage.woke) || (typeof finalFightHoldsClear === 'function' && finalFightHoldsClear()); }   // BOSS 打倒前也不算（js/final-fight.js）
// 準備時間內核心不冒怪（js/anomalous-core.js 呼叫）
function finalStageHoldsSpawns() { return !!(G.finalStage && !G.finalStage.started); }

// ---- 冒怪（js/anomalous-core.js 的 spawnCoreGroup 呼叫）----
// 怪物冒在核心旁邊：核心周圍 spawnRadius 格內、走得過去、沒有建築的格子
function finalStageSpawnCells(core) {
  if (!G.finalStage) return null;
  const c0 = Math.floor(core.x / CELL), r0 = Math.floor(core.y / CELL), [lo, hi] = FINAL_STAGE.spawnRadius, out = [];
  for (let dr = -hi; dr <= hi; dr++) for (let dc = -hi; dc <= hi; dc++) {
    const d = Math.max(Math.abs(dc), Math.abs(dr)); if (d < lo || d > hi) continue;
    const c = c0 + dc, r = r0 + dr;
    if (!inGrid(c, r) || spawnWallAt(c, r) || G.grid[c + ',' + r] || spawnInDeepWater(c, r)) continue;
    const [x, y] = center(c, r);
    if (G.player && Math.hypot(x - G.player.x, y - G.player.y) < CELL * 2) continue;   // 不要直接冒在溫特身上
    out.push([c, r]);
  }
  return out.length ? out : null;
}
// 這波可以出哪些怪：不出 BOSS、不出水中怪物
function finalStageCatalog(catalog) {
  if (!G.finalStage) return catalog;
  const water = typeof WATER_MONSTER_IDS !== 'undefined' ? WATER_MONSTER_IDS : [];
  const list = catalog.filter(m => !FS_NO_EARLY.includes(m.id) && !water.includes(m.id) && m.id !== 'clownfish_small');
  return list.length ? list : catalog;
}
// 冒出來的怪物加強：體型、攻擊力
function finalStageBuff(m, noElite) {   // noElite：蛇王叫出來的菁英體自己會變菁英，這裡不用再抽
  if (!G.finalStage || !m) return;
  const k = FINAL_STAGE.sizeMul;
  m.drawWidth = Math.round((m.drawWidth || 42) * k); m.drawHeight = Math.round((m.drawHeight || 33) * k);
  if (m.sizeMul) m.sizeMul *= k;   // 史萊姆：影子跟著變大
  for (const key of ['playerDamage', 'sentryDamage', 'buildingDamage']) if (typeof m[key] === 'number') m[key] = Math.round(m[key] * FINAL_STAGE.atkMul);
  m.fsBuffed = true;
  if (!noElite && typeof makeEliteMob === 'function' && Math.random() < FINAL_STAGE.eliteChance) makeEliteMob(m);   // 最終關卡：菁英體比較多
}
// 冒怪速度：越後面越快（回傳間隔要乘的數字，越小越快）
function finalStageSpawnScale() {
  const S = G.finalStage; if (!S) return 1;
  const p = Math.max(0, Math.min(1, 1 - S.left / Math.max(1, FINAL_STAGE.duration)));
  return 1 / Math.max(.05, FINAL_STAGE.spawnStart + (FINAL_STAGE.spawnEnd - FINAL_STAGE.spawnStart) * p);
}
const finalStageMaxEnemies = () => G.finalStage ? Math.max(4, Math.round(FINAL_STAGE.maxEnemies * difficultyOf('spawnRate'))) : null;

// ---- 畫面 ----
// 長回來前的時鐘倒轉（世界座標；js/render.js 呼叫，畫在黑幕上面）
function drawFinalStageClocks(ctx) {
  if (!G.finalStage) return;
  for (const c of G.cores) {
    if (!c.dead || !(c.fsClock > 0) || c.fsRegrowAt == null) continue;
    const p = 1 - Math.max(0, c.fsRegrowAt) / Math.max(.1, FINAL_STAGE.regrowAnim);   // 0→1
    const x = c.x, y = c.y - 40, R = 22 + 6 * Math.sin(p * Math.PI);
    ctx.save();
    ctx.globalAlpha = Math.min(1, p * 4, (1 - p) * 6 + .3);
    ctx.fillStyle = 'rgba(30,10,50,.65)'; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d6a8ff'; ctx.lineWidth = 2; ctx.stroke();
    for (let i = 0; i < 12; i++) {   // 刻度
      const a = i / 12 * Math.PI * 2; ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * R * .78, y + Math.sin(a) * R * .78); ctx.lineTo(x + Math.cos(a) * R * .92, y + Math.sin(a) * R * .92); ctx.stroke();
    }
    const a1 = -Math.PI / 2 - p * Math.PI * 6, a2 = -Math.PI / 2 - p * Math.PI * .5;   // 長針、短針倒著轉
    ctx.lineCap = 'round';
    ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a1) * R * .75, y + Math.sin(a1) * R * .75); ctx.stroke();
    ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a2) * R * .45, y + Math.sin(a2) * R * .45); ctx.stroke();
    ctx.restore();
  }
}
// 畫面上方：倒數和核心狀態（螢幕座標；js/render.js 在基地血條後面呼叫）
function drawFinalStageHud(ctx, cv) {
  const S = G && G.finalStage; if (!S) return;
  if (S.woke && G.finalFight && G.finalFight.phase !== 'wait') return;   // BOSS 戰開始：改顯示 BOSS 血條（js/final-fight.js）
  const mmss = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const broken = G.cores.filter(c => c.dead).length;
  const text = S.woke ? '⚠ 最終 BOSS 甦醒'
    : !S.started ? '準備時間 ' + mmss(FINAL_STAGE.prepTime - S.t) + '　｜　快擺好建築'
    : '守住營地　剩 ' + mmss(S.left) + '　｜　核心已破 ' + broken + ' / ' + G.cores.length;
  ctx.save();
  ctx.font = 'bold 13px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(text).width + 24, x = cv.width / 2, y = 31;
  ctx.fillStyle = 'rgba(14,8,22,.85)'; roundRect(x - w / 2, y - 9, w, 18, 9); ctx.fill();
  ctx.strokeStyle = S.woke ? '#ff7ae0' : S.started && S.left < 60 ? '#ff5a6e' : '#a970ff'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#f1e4ff'; ctx.fillText(text, x, y + 1);
  ctx.restore();
}
