/* ===== 最終關卡：台北車站大廳的塔防波次（企劃：docs/最終關卡企劃.md 的階段 A）=====
   2026-12-06 nakedwind 改成「7 顆核心＝7 波」，玩家主要守營地，不用一直往外跑：
   - 一進地圖先有一段準備時間（prepTime 秒），之後開始第 1 波。
   - 7 顆異質核心一開始都是「暗的」：不冒怪、打不破（打中只閃一下防護罩，提示「受時間迴圈保護中」）。
   - 每一波點亮一顆（順序隨機）：亮的核心會甦醒、朝營地冒怪，血量是平常的 litHpMul 倍。
     亮的核心的能量（血）會自己慢慢耗掉，waveTime 秒耗完；頭上顯示還剩幾秒，打它的血可以讓時間變少。
     亮的核心超級硬（litHpMul 很大），打它只能讓時間少一點點，玩家主要還是回營地防守；
     核心冒出來的怪物不會回去守核心，一律往營地打（js/core-frenzy.js 的 frenzyCoreGoal）；
     其中 campRush 成（預設一半）優先衝營地、不太理路上的人，其他的照原本看到人就先打人。
     能量耗完（不管是時間到還是被打破）→ 核心碎掉、提示「此顆異質核心的能量已耗盡」，不會長回來、不掉異質鑰匙；
     被玩家打破的才有結晶獎勵（平常核心的 litReward 倍），時間到自己碎掉的沒有。
     碎掉後休息 waveGap 秒，再點亮下一顆。
   - 核心柱的防護罩靠還沒耗盡的核心撐著（能量線、提示剩幾顆在 js/final-pillar.js）；
     7 顆都耗盡 → 防護罩碎掉，開始打核心柱（js/final-fight.js 的 finalFightWake → js/final-pillar.js）。
   - 出怪口＝亮著的那顆核心：怪物從核心旁邊冒出來；不出 BOSS（虱目魚王）；水中怪物（魚頭君、虱目魚小子、比基尼小丑魚…）照樣出，大廳沒水時牠們在陸地上走。
   - 冒出來的怪物都加強：體型 sizeMul 倍、攻擊力 atkMul 倍（跟難度倍率疊在一起）。
   - 越後面冒得越快：從第 1 波的 spawnStart 倍慢慢變成最後一波的 spawnEnd 倍。
   - 場上怪物滿了（maxEnemies）的時候，核心照樣重新計時，清掉之後照正常速度慢慢補（js/anomalous-core.js 的 updateCores）。
   - 失敗照原本的規則：溫特陣亡、營地被打爆。
*/
// 數字以 data/monsters.js 的 BOSS_SETTINGS_DEFAULT 為準（怪物編輯器「👑 BOSS 數值」）；這裡的數字只在那邊沒有這一格時才用。
// 新增或刪掉數字欄位、改了註解之後，要跑一次 tools/build-boss-fields.py（編輯器的欄位和說明才會跟著更新）
const FINAL_STAGE = applyBossSettings('FINAL_STAGE', {
  thumb: 'images/background/Anomalous-Core.png',   // 怪物編輯器列表用的小圖
  maps: { 'map_f839e4e7-8234-4eed-9e74-8816d546689c': true },   // 哪張地圖是最終關卡（「03. 台北車站大廳」（原本叫「裂開2」））
  prepTime: 45,      // 一開場的準備時間（秒）：這段時間核心不冒怪，可以先擺建築
  waveTime: 120,     // 一波幾秒：亮起來的核心能量（血）自己耗完要幾秒（打它的血可以讓時間變少）
  waveGap: 8,        // 一顆核心耗盡後，休息幾秒才點亮下一顆
  litHpMul: 20,      // 亮起來的核心血量是平常核心的幾倍（越大越硬：能量耗完的秒數不變，但開槍打它扣得越慢）
  litReward: 3,      // 亮起來的核心被打破時，結晶獎勵是平常核心的幾倍（時間到自己碎掉的沒有獎勵）
  sizeMul: 1.2,      // 冒出來的怪物體型倍率
  atkMul: 1.3,       // 冒出來的怪物攻擊力倍率（打溫特、打隊員、打建築都算；再乘難度）
  spawnStart: .5,    // 第 1 波的冒怪速度倍率（1＝核心原本的速度）
  spawnEnd: 1.5,     // 最後一波快結束時的冒怪速度倍率（中間慢慢變快）
  maxEnemies: 50,    // 場上怪物上限（再乘難度的出現量）
  eliteChance: .1,   // 冒出來的怪物有幾成是菁英體（js/elite-mob.js；0.1＝大約每 10 隻 1 隻；平常地圖照怪物編輯器「⭐ 菁英體」的機率）
  campRush: .5,      // 冒出來的怪物有幾成「優先衝營地」（0.5＝每兩隻有一隻；0＝全部照原本看到人就打人；金蕉王不算，牠只補血、逃跑）
  campRushNear: 3,   // 優先衝營地的怪物：人（或燈、建築）靠近到幾格內才順手打（已經貼到營地旁邊的，改成 1 格內才分心，不然隊伍守在營地時牠就不打營地了）
  campRushChase: 3,  // 優先衝營地的怪物：被打中後回頭追打牠的人幾秒
  campRushRest: 8,   // 優先衝營地的怪物：追完之後幾秒內再被打也不回頭，繼續往營地走
  spawnRadius: [1, 3],   // 怪物冒在核心旁邊幾格內（最近～最遠）
  litLight: 1.44,     // 亮著的核心照亮的範圍是平常甦醒核心的幾倍（越大照得越遠、越亮）
  litGlow: .8,       // 亮著的核心身上的紫色光暈有多濃（畫在黑暗上面，暗處也看得到；0＝不要）
  edgeGlow: .55,     // 亮著的核心不在畫面裡時，畫面邊緣朝它方向的紫光最濃處（0＝不要；紫色在黑底上比較暗，所以比隊友暴走的紅光 0.3 濃）
  edgeSize: 320,     // 畫面邊緣紫光的半徑（像素）
});
const FS_NO_EARLY = ['milkfish_king'];   // 塔防波次不出的 BOSS
const fsOn = () => typeof MAP !== 'undefined' && MAP && !MAP_SAFE && !!FINAL_STAGE.maps[MAP.id] && !(typeof practiceOn === 'function' && practiceOn());

// 換地圖、開新局時（js/game.js 在 seedCores 之後呼叫）
function seedFinalStage() {
  G.finalStage = null;
  if (!fsOn()) return;
  const order = G.cores.map((c, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }   // 點亮的順序：隨機
  G.finalStage = { t: 0, started: false, woke: false, wave: 0, order, lit: null, gapT: 0 };
  for (const c of G.cores) { c.fsState = 'dark'; c.fsBaseHp = c.maxhp; }   // dark＝還沒輪到（打不破）、lit＝這一波亮著、done＝能量耗盡
  coreBannerSafe('最終防線', '異質體即將從核心大舉湧出——守住營地！', '#c78bff');
}
const coreBannerSafe = (a, b, col) => { if (typeof coreBanner === 'function') coreBanner(a, b, col); };
const fsWaves = () => (G.cores || []).length;
const fsLeftCores = () => (G.cores || []).filter(c => c.fsState !== 'done').length;   // 還沒耗盡的核心（核心柱的防護罩靠它們撐）

// 每幀（js/game.js 在 updateCores 之後呼叫）
function updateFinalStage(dt) {
  const S = G.finalStage; if (!S || G.over) return;
  S.t += dt;
  for (const c of G.cores) if (c.fsShieldT > 0) c.fsShieldT -= dt;
  if (!S.started) {
    if (S.t < FINAL_STAGE.prepTime) return;
    S.started = true;
    coreBannerSafe('異質體開始進攻', '', '#ff5a6e');   // 只顯示大標，不要小標
    if (typeof systemNotice === 'function') systemNotice('異質體開始從核心湧出，守住營地！', true);
    fsLightNext();
    return;
  }
  if (S.woke) return;
  const lit = S.lit;
  if (lit && !lit.dead) {   // 亮著的核心：能量（血）自己慢慢耗掉
    if (lit.hp > 0) {   // 已經被打到 0 的不算時間到（這一幀是玩家打破的，要給獎勵）
      lit.hp -= lit.maxhp / Math.max(1, FINAL_STAGE.waveTime) * dt;
      if (lit.hp <= 0) { lit.hp = 0; lit.fsExpired = true; }   // 時間到自己碎掉（js/game.js 判定碎掉、沒有結晶獎勵）
      lit.lastHp = lit.hp;   // 不算被打到（不閃）
    }
  } else if (S.gapT > 0 && (S.gapT -= dt) <= 0) fsLightNext();
}
// 點亮下一顆核心＝下一波開始；沒有了就讓核心柱的防護罩碎掉
function fsLightNext() {
  const S = G.finalStage; if (!S || S.woke) return;
  const next = S.order.map(i => G.cores[i]).find(c => c && !c.dead && c.fsState === 'dark');
  if (!next) { fsWake(); return; }
  S.wave++; S.lit = next; S.gapT = 0;
  next.fsState = 'lit';
  const hp = Math.round((next.fsBaseHp || next.maxhp) * FINAL_STAGE.litHpMul);
  next.hp = next.maxhp = next.lastHp = hp;
  if (typeof wakeCore === 'function') wakeCore(next, true);   // 甦醒、浮起來、開始冒怪（安靜版：不跳平常的「核心甦醒」橫幅）
  G.effects.push({ ring: true, x: next.x, y: next.y - 30, r: 6, r2: 120, life: .6, life0: .6, color: '#d69bff' });
  coreBannerSafe('第 ' + S.wave + ' / ' + fsWaves() + ' 波', '一顆異質核心甦醒了，撐到他能量耗盡', '#c78bff');
  if (typeof systemNotice === 'function') systemNotice('第 ' + S.wave + ' 波：異質核心啟動了！打它可以讓能量更快耗盡', true);
}
// 核心碎掉（js/anomalous-core.js 的 breakCore 呼叫）：能量耗盡，休息一下再點亮下一顆
function finalStageCoreBroken(core) {
  const S = G.finalStage; if (!S || S.woke) return;
  core.fsState = 'done';
  if (S.lit === core) S.lit = null;
  const left = fsLeftCores();
  if (typeof flash === 'function') flash('此顆異質核心的能量已耗盡', core.x, core.y - 90, '#e3c8ff', 2);
  if (G.finalPillar) { G.finalPillar.shieldFlashT = .6; G.finalPillar.shieldHit = null; }   // 核心柱的防護罩跟著閃一下（少了一顆撐著）
  if (!left) fsWake(); else S.gapT = FINAL_STAGE.waveGap;
}
// 這顆核心現在打不破、不會醒嗎：還沒輪到的暗核心（js/anomalous-core.js 的 wakeCore、js/game.js 的 playerShootCore 問這裡）
function finalStageCoreLocked(core) {
  const S = G && G.finalStage;
  return !!(S && !S.woke && core && core.fsState === 'dark');
}
// 這顆核心這時候不冒怪嗎：最終關卡只有亮著的那顆會冒（js/anomalous-core.js 的 updateCores 問這裡）
function finalStageCoreQuiet(core) {
  const S = G && G.finalStage;
  return !!(S && !S.woke && core && core.fsState !== 'lit');
}
// 打中暗核心：閃一下防護罩、提示「受時間迴圈保護中」（不扣血、不跳數字）
const FS_LOCK_TIP = '受時間迴圈保護中';
function finalStageShieldHit(core) {
  core.fsShieldT = .6;
  const now = performance.now() / 1000;
  if (!(now - (core.fsTipAt || -99) < 1.2)) {   // 連射時提示字最快 1.2 秒冒一次
    core.fsTipAt = now;
    if (typeof flash === 'function') flash(FS_LOCK_TIP, core.x, core.y - 90, '#e3c8ff', 1.2);
  }
  if (typeof sfxAt === 'function') sfxAt('glassKnock', core.x, core.y, .5, 'fs-lock-hit');   // 先借敲玻璃的聲音（跟核心柱的防護罩一樣）
}
// 核心被打破的獎勵（js/game.js 問這裡）：null＝不是最終關卡照平常；0＝時間到自己碎掉、沒有獎勵
function finalStageCoreReward(core) {
  if (!G.finalStage) return null;
  if (core.fsExpired) return 0;
  return Math.round(core.reward * FINAL_STAGE.litReward);
}
// 核心被打破的獎勵：異質碎片掉在地上，跟打碎礦石一樣要走過去撿（js/ore.js 的 G.oreShards；不跳提示、不直接進背包）
// 核心破掉時把碎片噴在地上（最終關卡和一般核心都用這個，js/game.js；撿的規則在 js/ore.js）
function finalStageCoreLoot(core, amount) {
  G.oreShards = G.oreShards || [];
  const n = Math.max(1, Math.min(10, Math.ceil(amount / 40)));   // 碎片數：大約每 40 一塊，最多 10 塊
  for (let i = 0; i < n; i++) {
    const value = Math.floor(amount / n) + (i < amount % n ? 1 : 0); if (!value) continue;
    const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 90;
    G.oreShards.push({ x: core.x, y: core.y, z: 30, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .7, vz: 150 + Math.random() * 120,
      value, t: 0, spin: Math.random() * 6, floor: hasFloors ? core.floor || 0 : 0 });
  }
}
// 測試用（js/final-pillar.js 的 pillarDemo）：跳過全部波次
function finalStageSkipWaves() {
  const S = G.finalStage; if (!S || S.woke) return;
  S.started = true;
  for (const c of G.cores) if (!c.dead) { c.dead = true; c.fsState = 'done'; if (c.pool) c.pool.t = 1.5; }
  S.lit = null; fsWake();
}

// 7 顆核心都耗盡：核心柱的防護罩碎掉（js/final-fight.js）
function fsWake() {
  const S = G.finalStage; S.woke = true; S.lit = null;
  if (typeof finalFightWake === 'function' && finalFightWake(false)) return;   // 防護罩碎掉、打核心柱、蛇王（js/final-fight.js）
  coreBannerSafe('核心能量全數耗盡', '', '#c78bff');   // 只有大標，不要下面的紅色小字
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
// 這波可以出哪些怪：只拿掉 BOSS（水中怪物照樣出，照地圖的怪物比例）
function finalStageCatalog(catalog) {
  if (!G.finalStage) return catalog;
  const list = catalog.filter(m => !FS_NO_EARLY.includes(m.id));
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
  if (!noElite) campRushPick(m);
  if (!noElite && typeof makeEliteMob === 'function' && Math.random() < FINAL_STAGE.eliteChance) makeEliteMob(m);   // 最終關卡：菁英體比較多
}
// ---- 優先衝營地的怪物（2026-12-18 nakedwind：一半優先衝營地，另一半照原本看到人就打人）----
// 怪物挑目標時（js/enemy-ai.js 的 enemySeeks）問 campRushIgnores：太遠的人當作沒看到，就會直直往營地走。
// 輪流分配而不是每隻擲骰子：campRush 是 .5 就剛好一隻衝、一隻照舊，不會運氣不好整批都在衝
function campRushPick(m) {
  const S = G.finalStage; if (!S || S.woke || m.behavior === 'healer') return;
  S.rushAcc = (S.rushAcc ?? Math.random()) + Math.max(0, Math.min(1, FINAL_STAGE.campRush));
  if (S.rushAcc >= 1) { S.rushAcc -= 1; m.campRush = true; }
}
// 現在要不要照「優先衝營地」的規則：波次結束（打核心柱、蛇王）就恢復原本的打法；路擠不過去、暫時走不到營地的時候也照原本的打法
function campRushOn(e) {
  const S = G.finalStage; if (!S || S.woke) return false;
  if (e.seekRestUntil > ((G && G.navClock) || 0) || (e.gm && e.gm.baseRest > 0)) return false;
  return true;
}
// 這個人要不要當作沒看到
function campRushIgnores(e, a) {
  if (!campRushOn(e) || Math.hypot(a.x - e.x, a.y - e.y) <= (e.rushAtCamp ? Math.min(1, FINAL_STAGE.campRushNear) : FINAL_STAGE.campRushNear) * CELL) return false;
  const hitMe = a === G.player ? e.playerAggroT > 0 : a === e.sentryAggro && e.sentryAggroT > 0;
  return !(e.rushChaseT > 0 && hitMe);   // 剛被他打中：回頭追
}
// 每幀：被打中開始追 campRushChase 秒，追完 campRushRest 秒內不再回頭；正在追的人變成「不理」時馬上放掉
function campRushTick(e, dt) {
  if (!campRushOn(e)) return;
  const base = G.obstacles.find(o => o.isBase && o.hp > 0);
  e.rushAtCamp = !!base && enemyObstacleDistance(e, base) <= CELL * 2;   // 已經貼到營地旁邊
  if (e.rushRestT > 0) { e.rushRestT -= dt; e.playerAggroT = 0; e.sentryAggroT = 0; }
  else if (e.rushChaseT > 0) {
    e.rushChaseT -= dt;
    if (e.rushChaseT <= 0) { e.rushRestT = FINAL_STAGE.campRushRest; e.playerAggroT = 0; e.sentryAggroT = 0; }
  } else if (e.playerAggroT > 0 || e.sentryAggroT > 0) e.rushChaseT = FINAL_STAGE.campRushChase;
  for (const s of [e.pk, e.hb, e.ll, e.cf, e.fh, e.gm, e.mo]) if (s && s.target && campRushIgnores(e, s.target)) s.target = null;   // 各種怪物記著「正在追誰」的地方
  if (e.ch && e.ch.target && e.ch.state !== 'charge' && campRushIgnores(e, e.ch.target)) {   // 鳥頭人：已經衝出去就讓牠衝完
    e.ch.target = null;
    if (e.ch.state === 'notice' || e.ch.state === 'hunt') chargerIdle(e);
  }
}
// 冒怪速度：越後面越快（回傳間隔要乘的數字，越小越快）
function finalStageSpawnScale() {
  const S = G.finalStage; if (!S) return 1;
  const n = Math.max(1, fsWaves()), lit = S.lit;
  const inWave = lit && !lit.dead && lit.maxhp ? 1 - lit.hp / lit.maxhp : 0;   // 這一波進行到幾成
  const p = Math.max(0, Math.min(1, (Math.max(0, S.wave - 1) + inWave) / n));
  return 1 / Math.max(.05, FINAL_STAGE.spawnStart + (FINAL_STAGE.spawnEnd - FINAL_STAGE.spawnStart) * p);
}
const finalStageMaxEnemies = () => G.finalStage ? Math.max(4, Math.round(FINAL_STAGE.maxEnemies * difficultyOf('spawnRate'))) : null;

// ---- 畫面 ----
const fsMmss = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
// 亮著的核心還剩幾秒（能量÷每秒耗掉的量）
const fsLitSecs = c => c.hp / (c.maxhp / Math.max(1, FINAL_STAGE.waveTime));
// 亮著的核心照亮範圍要乘幾倍（js/anomalous-core.js 的 coreGlowLights 問這裡）；不是亮著的那顆就是 1
function finalStageLitLight(c) {
  const S = G && G.finalStage;
  return S && !S.woke && c && c.fsState === 'lit' ? Math.max(0, FINAL_STAGE.litLight) : 1;
}
// 亮著的核心身上的紫色光暈（畫在黑幕上面，暗處也看得到；一明一暗慢慢脈動）
function fsDrawLitGlow(ctx, c, now) {
  const k = Math.max(0, FINAL_STAGE.litGlow); if (!k) return;
  const lift = typeof coreLift === 'function' ? coreLift(c) : 0, bottom = c.y + 20;
  const dx = Math.round(c.x - CORE.w / 2), dy = Math.round(bottom - CORE.h - lift), cy = dy + CORE.h * .45;
  const pulse = .75 + .25 * Math.sin(now * 3 + (c.seed || 0));
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const R = 95 * (.92 + .08 * pulse), g = ctx.createRadialGradient(c.x, cy, 0, c.x, cy, R);
  g.addColorStop(0, `rgba(200,140,255,${(.5 * k * pulse).toFixed(3)})`);
  g.addColorStop(.45, `rgba(170,100,255,${(.2 * k * pulse).toFixed(3)})`);
  g.addColorStop(1, 'rgba(150,80,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c.x, cy, R, 0, Math.PI * 2); ctx.fill();
  const glow = typeof flashSprite === 'function' && typeof coreImg !== 'undefined' && coreImg.complete && coreImg.naturalWidth ? flashSprite(coreImg, '#d9b8ff') : null;
  if (glow) { ctx.globalAlpha = Math.min(1, k * (.35 + .25 * pulse)); ctx.imageSmoothingEnabled = false; ctx.drawImage(glow, dx, dy, CORE.w, CORE.h); ctx.imageSmoothingEnabled = true; }   // 核心本體也亮起來
  ctx.restore();
}
// 世界裡（js/render.js 呼叫，畫在黑幕上面）：亮核心的光暈、頭上的剩餘時間、暗核心被打中時的防護罩
function drawFinalStageClocks(ctx) {
  const S = G && G.finalStage; if (!S || S.woke) return;
  const now = performance.now() / 1000;
  for (const c of G.cores) {
    if (c.dead) continue;
    if (c.fsState === 'lit') fsDrawLitGlow(ctx, c, now);
    if (c.fsState === 'lit') {   // 頭上：⏳ 剩幾秒（血條上面）
      const lift = typeof coreLift === 'function' ? coreLift(c) : 0, y = c.y + 20 - lift - CORE.h - 24, secs = fsLitSecs(c);
      ctx.save();
      ctx.font = 'bold 14px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,4,18,.9)'; ctx.fillStyle = secs < 15 ? '#ff9ab0' : '#f1e4ff';
      const t = '⏳ ' + fsMmss(secs); ctx.strokeText(t, c.x, y); ctx.fillText(t, c.x, y);
      ctx.restore();
    } else if (c.fsState === 'dark' && c.fsShieldT > 0) {   // 防護罩：一打到馬上亮、再慢慢淡掉
      const age = .6 - c.fsShieldT, vis = Math.min(1, age / .06) * Math.min(1, c.fsShieldT / .42), cx = c.x, cy = c.y - 40, rx = 48, ry = 72;
      ctx.save(); ctx.globalAlpha = vis;
      const g = ctx.createRadialGradient(cx, cy, 20, cx, cy, ry);
      g.addColorStop(0, 'rgba(150,90,255,0)'); g.addColorStop(.8, 'rgba(160,100,255,.14)'); g.addColorStop(1, 'rgba(210,170,255,.34)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(225,200,255,.75)'; ctx.lineWidth = 2; ctx.shadowColor = '#b57bff'; ctx.shadowBlur = 12; ctx.stroke();
      ctx.shadowBlur = 0; ctx.lineWidth = 1.2;
      for (let i = 0; i < 3; i++) {   // 繞著轉的光紋
        const a = now * (.8 + i * .2) + i * 2;
        ctx.strokeStyle = 'rgba(235,215,255,.4)'; ctx.beginPath(); ctx.ellipse(cx, cy, rx * (.9 - i * .12), ry * (.92 - i * .1), 0, a, a + .7); ctx.stroke();
      }
      ctx.restore();
    }
  }
}
// 亮著的核心不在畫面裡：畫面邊緣朝它的方向亮紫光＋小箭頭（跟隊友暴走的紅光同一種做法，js/berserk-fx.js 的 drawSentryEdgeAlerts）
function fsDrawEdgeHint(ctx, cv) {
  const S = G && G.finalStage, c = S && !S.woke && S.lit && !S.lit.dead ? S.lit : null;
  const A = Math.max(0, FINAL_STAGE.edgeGlow); if (!c || !A) return;
  const W = cv.width, H = cv.height, now = performance.now() / 1000;
  const lift = typeof coreLift === 'function' ? coreLift(c) : 0;
  const sx = (c.x - cam.x) * VIEW_SCALE, sy = (c.y - 30 - lift - cam.y) * VIEW_SCALE, m = 10;
  if (sx > m && sx < W - m && sy > m && sy < H - m) return;   // 核心就在畫面裡：看得到它在發光，不用提示
  // 從畫面中心往核心的方向，找到碰到畫面邊緣的那一點
  const dx = sx - W / 2, dy = sy - H / 2, ang = Math.atan2(dy, dx);
  const k = Math.min(Math.abs(dx) > 1e-6 ? (W / 2) / Math.abs(dx) : Infinity, Math.abs(dy) > 1e-6 ? (H / 2) / Math.abs(dy) : Infinity);
  const ex = W / 2 + dx * k, ey = H / 2 + dy * k;
  const blink = .5 + .5 * Math.sin(now / 1.4 * Math.PI * 2);   // 慢慢一明一暗（約 1.4 秒一次）
  const R = Math.max(40, FINAL_STAGE.edgeSize), g = ctx.createRadialGradient(ex, ey, 0, ex, ey, R);
  g.addColorStop(0, `rgba(185,110,255,${(A * (.65 + .35 * blink)).toFixed(3)})`);
  g.addColorStop(.5, `rgba(160,90,255,${(A * (.25 + .2 * blink)).toFixed(3)})`);
  g.addColorStop(1, 'rgba(150,80,255,0)');
  ctx.save(); ctx.fillStyle = g; ctx.fillRect(ex - R, ey - R, R * 2, R * 2);
  // 小箭頭＋「異質核心」（往內縮一點，才不會貼在邊上被切掉）
  const inset = 26, ax = Math.max(inset, Math.min(W - inset, ex)), ay = Math.max(inset, Math.min(H - inset, ey));
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang); ctx.globalAlpha = .75 + .25 * blink;
  ctx.fillStyle = '#c99bff'; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-6, -9); ctx.lineTo(-2, 0); ctx.lineTo(-6, 9); ctx.closePath(); ctx.stroke(); ctx.fill();
  ctx.restore();
  const lx = ax - Math.cos(ang) * 40, ly = ay - Math.sin(ang) * 24;
  ctx.font = 'bold 13px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.9)'; ctx.strokeText('異質核心', lx, ly); ctx.fillStyle = '#e3c8ff'; ctx.fillText('異質核心', lx, ly);
  ctx.restore();
}
// 畫面上方：倒數和核心狀態（螢幕座標；js/render.js 在基地血條後面呼叫）
function drawFinalStageHud(ctx, cv) {
  const S = G && G.finalStage; if (!S) return;
  fsDrawEdgeHint(ctx, cv);
  if (S.woke && G.finalFight && G.finalFight.phase !== 'wait') return;   // BOSS 戰開始：改顯示 BOSS 血條（js/final-fight.js）
  const lit = S.lit && !S.lit.dead ? S.lit : null;
  const text = S.woke ? '⚠ 核心能量全數耗盡'
    : !S.started ? '準備時間 ' + fsMmss(FINAL_STAGE.prepTime - S.t) + '　｜　快擺好建築'
    : lit ? '守住營地　第 ' + S.wave + ' / ' + fsWaves() + ' 波　｜　核心能量剩 ' + fsMmss(fsLitSecs(lit))
    : '下一波 ' + fsMmss(S.gapT) + '　｜　剩 ' + fsLeftCores() + ' 顆核心';
  ctx.save();
  ctx.font = 'bold 13px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(text).width + 24, x = cv.width / 2, y = 31;
  ctx.fillStyle = 'rgba(14,8,22,.85)'; roundRect(x - w / 2, y - 9, w, 18, 9); ctx.fill();
  ctx.strokeStyle = S.woke ? '#ff7ae0' : lit && fsLitSecs(lit) < 15 ? '#ff5a6e' : '#a970ff'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#f1e4ff'; ctx.fillText(text, x, y + 1);
  ctx.restore();
}
