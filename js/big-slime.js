/* ===== 大史萊姆（Y25 地下街的 BOSS）=====
   - 待機：一隻巨大的史萊姆，肚子裡包著一顆異質核心（看得到核心在裡面慢慢飄），待在原地不會移動、推不動。
   - 觸發：溫特走到 wakeRange 格內（看得到）、或打中牠 → BOSS 戰開始（畫面上方 BOSS 血條＋中BOSS 音樂），核心跟著甦醒。
   - 分階段縮小：身體的血量分成 stages 個階段。每掉一個階段，身體「噗」一下縮小，往四周噴出 split.count 隻小史萊姆。
     （是用血量門檻切階段，不是每打一下就分裂，才不會一次冒出一大堆怪）
   - 核心露出：縮到最後一個階段（身體的血打光）時，核心從頭頂冒出來。這時候身體不會再扣血，打在牠身上的傷害全部改打核心。
     核心打破＝大史萊姆倒下，場上牠分裂出來的小史萊姆一起爆掉。
   - 核心在肚子裡時：打不到、炸不到（carried），只能先把身體打小。
   - 攻擊（不會移動，但不是沙包）：
       壓扁震地：有人靠近到 slam.reach 格內 → 壓扁蓄力（地上出現紅圈）→ 彈起來，紅圈裡的人受傷、被彈開。身體越小，紅圈越小。
       吐酸球：每隔幾秒朝遠處的人吐一團酸液（跟吐酸史萊姆同一套，落地留一灘會傷人的酸液）。身體越小吐得越快。
   - 碰到身體會被輕輕彈開（touch）。
   出現在哪張地圖、生在哪一格：BIG_SLIME.maps（地圖 id → 欄、列）；牠自己帶一顆核心，地圖上原本的核心照樣留著（全部打破才過關）。
   數值都在下面的 BIG_SLIME。必須在 combat-feel.js、anomalous-core.js 之後、game.js 之前載入。
*/
// 數字以 data/monsters.js 的 BOSS_SETTINGS_DEFAULT 為準（怪物編輯器「👑 BOSS 數值」）；這裡的數字只在那邊沒有這一格時才用。
// 新增或刪掉數字欄位、改了註解之後，要跑一次 tools/build-boss-fields.py（編輯器的欄位和說明才會跟著更新）
const BIG_SLIME = applyBossSettings('BIG_SLIME', {
  name: '大史萊姆',
  maps: { map_mvtnqrs7: { c: 58, r: 60 } },   // 出現在哪幾張地圖、生在哪一格（Y25區-地下街：中間手扶梯下方的廣場）
  hp: 3000, rewardMul: 6, crystalMul: 6,   // 以史萊姆（data/monsters.js）的數值為基準；hp：身體的血量（再乘整體難度）
  scale: 4,                      // 一開始的體型（一般史萊姆的幾倍大）
  hue: 40,                       // 顏色（換色角度，0＝原本的顏色）
  stages: 5,                     // 身體分成幾個階段（最後一個階段＝核心露出來）
  minSize: .42,                  // 最後一個階段的大小（一開始的幾倍）；中間的階段平均分配
  wakeRange: 6,                  // 溫特走到幾格內（看得到）就觸發 BOSS 戰
  coreHp: 1000,                  // 牠包著的核心血量（地圖難度 1；難度越高照比例加）
  coreMul: 1,                    // 核心露出來之後，打在牠身上的傷害有幾倍算到核心上
  split: {                       // 每掉一個階段噴出來的小史萊姆
    count: 3,                    // 一次幾隻
    speed: 160,                  // 噴出去的速度（像素／秒）
    max: 12,                     // 場上牠分裂出來的小史萊姆最多同時幾隻（超過就不再噴）
  },
  slam: {                        // 壓扁震地：有人靠近就用
    reach: 2,                    // 離身體邊緣幾格內的人會觸發、會被打到
    windup: 1,                   // 壓扁蓄力幾秒（地上出現紅圈）
    cooldown: 3,                 // 震完之後幾秒才會再震
    dmg: 18,                     // 打到溫特的傷害（隊員一樣，再扣防禦）
    knock: 1.6,                  // 把人彈開幾格
  },
  spit: {                        // 吐酸球：朝遠處的人吐（酸液池的大小、傷害照吐酸史萊姆）
    range: 9,                    // 在幾格內會吐
    minRange: 2,                 // 太近就不吐（改用震地）
    windup: .8,                  // 蓄力幾秒（地上出現落點警示）
    cdBig: 5,                    // 一開始（最大）每隔幾秒吐一次
    cdSmall: 2.5,                // 最小的時候每隔幾秒吐一次（中間的階段平均分配）
  },
  touch: {                       // 碰到身體
    dmg: 6,                      // 被彈開時的傷害（0＝只彈開不扣血）
    knock: 1,                    // 彈開幾格
    cooldown: .8,                // 同一個人幾秒內只會被彈一次
  },
  shake: { wake: 7, slam: 9, split: 6, down: 11 },   // 畫面震動（貼身時；越遠越小）：甦醒、震地、分裂、倒下
});

const bigSlimeSpot = () => typeof MAP !== 'undefined' && MAP ? BIG_SLIME.maps[MAP.id] || null : null;
const bigSlimes = () => (G && G.enemies ? G.enemies.filter(e => e.bigSlime && !e.dead && e.hp > 0) : []);
const bsDist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// 第幾個階段的大小（0＝最大；最後一個＝minSize）
function bigSlimeStageSize(stage) {
  const P = BIG_SLIME, n = Math.max(2, Math.round(P.stages));
  return 1 - (1 - P.minSize) * Math.min(1, stage / (n - 1));
}
// 身體的半徑（像素）：碰撞、震地範圍用
const bigSlimeBodyR = e => (e.drawWidth || 42) * .4;
// 現在這個階段越小，數值越接近「小」的那個（0＝最大、1＝最小）
const bigSlimeSmallK = e => Math.min(1, e.bs.stage / Math.max(1, Math.round(BIG_SLIME.stages) - 1));

// ---- 開場：生在地圖指定的格子，肚子裡包著自己的核心（game.js 在 seedCores 之後呼叫）----
function seedBigSlime() {
  const spot = bigSlimeSpot();
  if (!spot || MAP_SAFE || (typeof practiceOn === 'function' && practiceOn())) return;
  const base = ACTIVE_MONSTERS.find(m => m.id === 'slime');
  if (!base || !inGrid(spot.c, spot.r) || isWall(spot.c, spot.r)) return;
  const [x, y] = center(spot.c, spot.r);
  const P = BIG_SLIME;
  // 核心：大史萊姆自己帶一顆（地圖上原本的核心照樣留在原位，要另外打破）
  const difficulty = Math.max(1, Math.min(5, Number(MAP.difficulty) || 1));
  const hp = Math.round(P.coreHp * difficulty);
  const core = { x, y, hp, maxhp: hp, lastHp: hp, dead: false, awake: false, phase: 0, awakeT: 0,
    timer: 2 + Math.random() * 2.4, reward: CORE.reward * difficulty, moteT: 0, hitT: 0, seed: Math.random() * 10 };
  core.carried = true;   // carried：打不到、炸不到、阿瓦倫靠近也不會醒（js/game.js、js/anomalous-core.js）
  G.cores.push(core);
  const e = createMonster(base, x, y, 'normal');
  e.bigSlime = true; e.eliteName = P.name;
  e.tint = P.hue || null; e.sizeMul = P.scale;
  e.hp = e.maxhp = Math.max(2, Math.round(e.maxhp / base.hp * P.hp));   // createMonster 給的是史萊姆血量 × 整體難度：換成大史萊姆的血量，難度照樣乘
  e.reward = Math.round((e.reward || 0) * P.rewardMul); e.crystals = Math.round((e.crystals ?? 3) * P.crystalMul);
  e.speed = 0;
  e.knockMul = 0; e.staggerTime = 0; e.unpushable = true; e.wide = true; e.noStun = false;   // 推不動、不會被重擊打斷
  e.deathSound = 'monsterDown';
  e.hideBar = true;   // 頭上的小血條不畫（畫面上方有 BOSS 血條；核心露出來時才不會被擋住）
  e.baseW = base.width || 42; e.baseH = base.height || 33;
  e.bs = { stage: 0, scale: 1, t: 0, home: { x, y }, core, kids: [], hp0: e.hp, expose: 0,
    slamCd: 1.5, slamT: 0, spitCd: 2, spitT: 0, spitGoal: null, recoverT: 0, touchCd: new Map() };
  bigSlimeApplySize(e, 1);
  G.enemies.push(e);
}
// 照現在的大小設定圖的寬高、影子
function bigSlimeApplySize(e, scale) {
  const s = BIG_SLIME.scale * scale;
  e.drawWidth = e.baseW * s; e.drawHeight = e.baseH * s; e.sizeMul = s;
}

// ---- 觸發 BOSS 戰 ----
function bigSlimeWake(e) {
  if (e.eliteAwake) return;
  e.eliteAwake = true;
  e.alertT = ENEMY_ALERT_TIME;
  const core = e.bs.core;   // 核心跟著甦醒：異質體狂暴化、核心音樂（還是打不到）
  if (core && !core.dead && !core.awake) { wakeCore(core); core.lastHp = core.hp; bigSlimeCorePool(core); }
  if (typeof coreBanner === 'function') coreBanner(BIG_SLIME.name + '醒過來了', '', '#cfe4ff');
  systemNotice(BIG_SLIME.name + '醒過來了！', true);
  const top = e.y - e.drawHeight * .6;
  for (let i = 0; i < 3; i++) G.effects.push({ ring: true, x: e.x, y: top, r: 8 + i * 6, r2: 100 + i * 36, life: .45 + i * .15, life0: .45 + i * .15, color: i ? '#d6e9ff' : '#ffffff' });
  bossImpact(e.x, e.y, BIG_SLIME.shake.wake, .05);
  if (typeof sfxAt === 'function') { sfxAt('knock2', e.x, e.y, 1.2, 'big-slime-wake'); bossSfxAtK('BIG_SLIME', 'monsterDown', e.x, e.y, 1.4, 'big-slime-wake2'); }
}
// 核心包在肚子裡：地上不要有核心的腐蝕痕跡（甦醒時 wakeCore 會鋪一個，拿掉）
function bigSlimeCorePool(core) {
  if (core.pool) G.acidPools = (G.acidPools || []).filter(p => p !== core.pool);
  if (core.scorch) { G.scorchMarks = (G.scorchMarks || []).filter(s => s !== core.scorch); core.scorch = null; }
}

// ---- 受傷：每幀檢查這幀少了多少血（game.js 在結算死亡前呼叫）----
function bigSlimeArmor() {
  for (const e of G.enemies || []) {
    if (!e.bigSlime || e.dead) continue;
    const bs = e.bs, P = BIG_SLIME, n = Math.max(2, Math.round(P.stages));
    if (e.hp > bs.hp0) { bs.hp0 = e.hp; continue; }   // 被補血：照樣記下來
    const lost = bs.hp0 - e.hp;
    if (lost <= 0) continue;
    if (!e.eliteAwake) bigSlimeWake(e);
    const core = bs.core;
    if (bs.stage >= n - 1) {   // 核心已經露出來：身體不再扣血，傷害全部改打核心
      e.hp = bs.hp0;
      if (core && !core.dead) bigSlimeHitCore(e, lost * P.coreMul);
      continue;
    }
    // 身體的血打光：留 1 滴血，多出來的傷害打到核心
    let spill = 0;
    if (e.hp < 1) { spill = 1 - e.hp; e.hp = 1; }
    bs.hp0 = e.hp;
    // 照剩下的血量算現在是第幾個階段（血打光＝最後一個階段）
    const ratio = Math.max(0, (e.hp - 1) / Math.max(1, e.maxhp - 1));
    const want = e.hp <= 1 ? n - 1 : Math.min(n - 2, Math.floor((1 - ratio) * (n - 1)));
    while (bs.stage < want) bigSlimeShrink(e);
    if (spill > 0 && bs.stage >= n - 1 && core && !core.dead) bigSlimeHitCore(e, spill * P.coreMul);
  }
}
// 打到露出來的核心；打破就讓大史萊姆倒下
function bigSlimeHitCore(e, dmg) {
  const core = e.bs.core;
  core.hp = Math.max(0, core.hp - dmg);
  core.lastHp = core.hp; core.hitT = .16;   // lastHp 一起改：carried 的核心不會把血補回去（js/anomalous-core.js 的 updateCores）
  if (core.hp <= 0) {   // 核心打破：放到頭頂露出來的位置，交給 game.js 照一般核心的流程碎掉；大史萊姆跟著倒下
    core.carried = false;
    core.x = e.x; core.y = e.y;
    e.hp = 0;
  }
}
// ---- 縮小一個階段：噴出小史萊姆 ----
function bigSlimeShrink(e) {
  const bs = e.bs, P = BIG_SLIME, n = Math.max(2, Math.round(P.stages));
  bs.stage++;
  const last = bs.stage >= n - 1;
  bs.slamT = 0; bs.spitT = 0; bs.spitGoal = null; e.spitWindT = 0; e.spitGoal = null;   // 縮小時打斷蓄力
  bs.recoverT = .35;
  // 小史萊姆：往四周噴出去（最後一個階段一樣會噴）
  bs.kids = bs.kids.filter(k => !k.dead && k.hp > 0);
  const spec = ACTIVE_MONSTERS.find(m => m.id === 'slime');
  const room = Math.max(0, Math.round(P.split.max) - bs.kids.length);
  const count = Math.min(room, Math.round(P.split.count));
  const r = bigSlimeBodyR(e) * .6, a0 = Math.random() * Math.PI * 2;
  for (let i = 0; i < count && spec; i++) {
    const a = a0 + i * Math.PI * 2 / count + (Math.random() * 2 - 1) * .3;
    let x = e.x + Math.cos(a) * r, y = e.y + Math.sin(a) * r * .6;
    if (enemyBlocked(x, y)) { x = e.x; y = e.y; }
    const mini = createMonster(spec, x, y, 'mini');
    mini.knockT = .35; mini.knockVX = Math.cos(a) * P.split.speed; mini.knockVY = Math.sin(a) * P.split.speed * .6;
    mini.slimeClock = 0; mini.hitSquashT = .16; mini.slimeLift = 0;
    mini.bsParent = e;
    G.enemies.push(mini); bs.kids.push(mini);
  }
  // 表演：黏液噴出、圈圈、震一下
  const goo = '#8fc4ff';
  if (typeof spawnGoo === 'function') spawnGoo(e.x, e.y - e.drawHeight * .4, goo, 16, 1.6);
  G.effects.push({ ring: true, x: e.x, y: e.y + 6, r: 10, r2: bigSlimeBodyR(e) * 1.8, life: .35, life0: .35, color: goo });
  bossImpact(e.x, e.y, P.shake.split, .05);
  flash(last ? '核心露出來了！' : '分裂！', e.x, e.y - e.drawHeight - 10, last ? '#e3b8ff' : goo, last ? 1.6 : undefined);
  if (typeof sfxAt === 'function') { sfxAt('corrosionImpact', e.x, e.y, .8, 'big-slime-split'); bossSfxAtK('BIG_SLIME', 'monsterDown', e.x, e.y, .9, 'big-slime-split2'); }
  if (last && typeof coreBanner === 'function') coreBanner('核心露出來了', '', '#e3b8ff');
}

// ---- 每幀（enemy-ai.js 的 stepEnemy 呼叫）：不會移動，只管表情、蓄力和出招 ----
function stepBigSlime(e, dt) {
  const bs = e.bs, P = BIG_SLIME;
  e.moving = false; e.knockT = 0; e.staggerT = 0; e.target = null;
  e.x = bs.home.x; e.y = bs.home.y;   // 釘在原地（被推、被撞都不會動）
  e.hitSquashT = Math.max(0, (e.hitSquashT || 0) - dt);
  bs.t += dt;
  // 大小：慢慢縮到這個階段的大小（Q 彈一下）
  const want = bigSlimeStageSize(bs.stage);
  bs.scale += (want - bs.scale) * Math.min(1, dt * 5);
  bigSlimeApplySize(e, bs.scale);
  const n = Math.max(2, Math.round(P.stages));
  bs.expose += ((bs.stage >= n - 1 ? 1 : 0) - bs.expose) * Math.min(1, dt * 3);   // 核心從頭頂冒出來的動畫
  const core = bs.core;
  if (core && !core.dead && core.carried) { core.x = e.x; core.y = e.y; }
  e.slimeLift = 0;
  // 平常：原地 Q 彈呼吸
  let sx = 1 + Math.sin(bs.t * 2.2) * .04, sy = 1 - Math.sin(bs.t * 2.2) * .04;
  bigSlimeTouch(e, dt);
  if (!e.eliteAwake) {
    const p = G.player;
    if (p && p.hp > 0 && bsDist(p, e) <= P.wakeRange * CELL && hasLineOfSight(e.x, e.y, p.x, p.y)) bigSlimeWake(e);
    e.slimeScaleX = sx; e.slimeScaleY = sy;
    return;
  }
  bs.slamCd = Math.max(0, bs.slamCd - dt);
  bs.spitCd = Math.max(0, bs.spitCd - dt);
  if (bs.recoverT > 0) {   // 剛出完招、剛縮小：往上拉長再回彈
    bs.recoverT -= dt;
    const k = Math.max(0, bs.recoverT) / .35;
    sx = 1 - .18 * k; sy = 1 + .25 * k;
  } else if (bs.slamT > 0) {   // 壓扁蓄力
    bs.slamT -= dt;
    const k = 1 - Math.max(0, bs.slamT) / P.slam.windup;
    sx = 1 + .25 * k; sy = 1 - .3 * k;
    if (bs.slamT <= 0) bigSlimeSlam(e);
  } else if (bs.spitT > 0) {   // 吐酸蓄力
    bs.spitT -= dt;
    const k = 1 - Math.max(0, bs.spitT) / P.spit.windup;
    sx = 1 + .12 * k; sy = 1 - .15 * k;
    e.spitWindT = Math.max(.01, bs.spitT / P.spit.windup * SLIME_SPIT.windup);   // 給吐酸史萊姆的落點警示用（js/combat-feel.js 的 drawAcidGround）
    e.spitGoal = bs.spitGoal;
    if (bs.spitT <= 0) {
      e.spitGoal = bs.spitGoal; e.spitWindT = 0;
      if (e.spitGoal) launchAcidSpit(e);   // 跟吐酸史萊姆同一套：拋物線飛過去，落地留一灘酸液
      bs.spitGoal = null;
      const k2 = bigSlimeSmallK(e);
      bs.spitCd = P.spit.cdBig + (P.spit.cdSmall - P.spit.cdBig) * k2;
      bs.recoverT = .35;
    }
  } else if (!(e.stunT > 0)) {
    bigSlimePickMove(e);
  }
  e.slimeScaleX = sx; e.slimeScaleY = sy;
}
// 震地的範圍（像素）：身體邊緣再往外 reach 格
const bigSlimeSlamR = e => bigSlimeBodyR(e) + BIG_SLIME.slam.reach * CELL;
// 這個人在不在震地範圍裡（地上的橢圓，上下扁一點）
function bigSlimeInSlam(e, o) {
  const R = bigSlimeSlamR(e), dx = o.x - e.x, dy = (o.y - e.y) / .6;
  return dx * dx + dy * dy <= R * R;
}
// 能打的人：溫特、還站著的隊員（沒惹牠的阿瓦倫不打）
function bigSlimeFoes(e) {
  const out = [];
  if (G.player && G.player.hp > 0) out.push(G.player);
  for (const t of G.towers || []) if (t.hp > 0 && !t.berserk && enemyNoticesSentry(e, t)) out.push(t);
  return out;
}
// 選下一招：有人貼近就震地，不然朝遠處的人吐酸
function bigSlimePickMove(e) {
  const bs = e.bs, P = BIG_SLIME, foes = bigSlimeFoes(e);
  if (bs.slamCd <= 0 && foes.some(o => bigSlimeInSlam(e, o))) {
    bs.slamT = P.slam.windup;
    if (typeof sfxAt === 'function') sfxAt('knock2', e.x, e.y, .6, 'big-slime-windup');
    return;
  }
  if (bs.spitCd > 0) return;
  let best = null, bestD = P.spit.range * CELL;
  for (const o of foes) {
    const d = bsDist(o, e);
    if (d >= P.spit.minRange * CELL + bigSlimeBodyR(e) && d <= bestD && isLit(o.x, o.y) && hasLineOfSight(e.x, e.y, o.x, o.y)) { best = o; bestD = d; }   // 目標站的地方要亮（看得到地上的落點警示才閃得掉）
  }
  if (!best) return;
  bs.spitT = P.spit.windup;
  bs.spitGoal = { x: best.x, y: best.y + 6 };   // 鎖定蓄力開始當下的位置，看到警示就能閃開
}
// 震地：紅圈裡的人受傷、被彈開
function bigSlimeSlam(e) {
  const bs = e.bs, P = BIG_SLIME, S = P.slam;
  bs.slamCd = S.cooldown; bs.recoverT = .35;
  for (const o of bigSlimeFoes(e)) {
    if (!bigSlimeInSlam(e, o)) continue;
    const d = bsDist(o, e) || 1, ux = (o.x - e.x) / d, uy = (o.y - e.y) / d;
    if (o === G.player) bigSlimeHitPlayer(o, S.dmg, '被' + P.name + '震飛');
    else bigSlimeHitSentry(o, S.dmg, '被' + P.name + '震飛');
    knockActor(o, ux, uy, S.knock * CELL, .3);
    if (o !== G.player) { o.navPath = null; o.navGoal = null; }
  }
  const R = bigSlimeSlamR(e);
  G.effects.push({ ring: true, x: e.x, y: e.y + 8, r: bigSlimeBodyR(e), r2: R, life: .35, life0: .35, color: '#9fd0ff' });
  G.effects.push({ ring: true, x: e.x, y: e.y + 8, r: bigSlimeBodyR(e) * .6, r2: R * .8, life: .25, life0: .25, color: '#ffffff' });
  if (typeof spawnGoo === 'function') spawnGoo(e.x, e.y - 6, '#8fc4ff', 10, 1.4);
  bossImpact(e.x, e.y, P.shake.slam, .06);
  if (typeof sfxAt === 'function') { sfxAt('gourdSlam', e.x, e.y, .8, 'big-slime-slam'); sfxAt('knock2', e.x, e.y, 1, 'big-slime-slam2'); }
}
// 碰到身體：輕輕彈開（每個人有自己的冷卻）
function bigSlimeTouch(e, dt) {
  const bs = e.bs, T = BIG_SLIME.touch, R = bigSlimeBodyR(e);
  for (const [o, t] of bs.touchCd) { if (t - dt <= 0) bs.touchCd.delete(o); else bs.touchCd.set(o, t - dt); }
  const list = [];
  if (G.player && G.player.hp > 0) list.push(G.player);
  for (const t of G.towers || []) if (t.hp > 0) list.push(t);
  for (const o of list) {
    if (bs.touchCd.has(o)) continue;
    const dx = o.x - e.x, dy = (o.y - e.y) / .6, d = Math.hypot(dx, dy);
    if (d > R) continue;
    bs.touchCd.set(o, T.cooldown);
    const ux = d > .01 ? dx / d : 0, uy = d > .01 ? dy / d : 1;
    if (!e.eliteAwake) bigSlimeWake(e);
    if (T.dmg > 0) { if (o === G.player) bigSlimeHitPlayer(o, T.dmg, '撞上' + BIG_SLIME.name); else bigSlimeHitSentry(o, T.dmg, '撞上' + BIG_SLIME.name); }
    knockActor(o, ux, uy, T.knock * CELL, .22);
    e.hitSquashT = .12;
  }
}
function bigSlimeHitPlayer(p, dmg, cause) {
  if (typeof hurtGraceBlocked === 'function' && hurtGraceBlocked(p)) return;   // 剛被打過：短暫無敵（js/combat-feel.js）
  const d = Math.round(typeof equipPlayerDamage === 'function' ? equipPlayerDamage(dmg) : dmg);
  p.hp = Math.max(0, p.hp - d);
  p.hitT = .35; p.underAttackT = 5;
  G.damageVignetteT = .35;
  flashDmg('-' + d, p.x, p.y - 46, '#ff6b6b'); addShake(3);
  playPlayerHit(1, true);
  if (p.hp <= 0 && !G.over) { flash('部隊長失去戰鬥能力', p.x, p.y - 58, '#ff5b6e'); lose('player', cause); }
}
function bigSlimeHitSentry(t, dmg, cause) {
  if (parryMiss(t, false)) return;   // 柯林的劍舞架勢：打空
  if (typeof hurtGraceBlocked === 'function' && hurtGraceBlocked(t)) return;
  const d = dmg * (1 - sentryDefense(t));
  t.hp = Math.max(0, t.hp - d);
  t.hitT = Math.max(t.hitT || 0, .2);
  flash('-' + Math.round(d), t.x, t.y - 30, '#ff8f8f');
  if (t.hp <= 0) { t.target = null; sentryStatus(t, '失去戰鬥能力', '#ff5b6e', true, cause); }
}

// ---- 倒下（combat-feel.js 的 onEnemyDeath 呼叫）：分裂出來的小史萊姆一起爆掉 ----
function bigSlimeDown(e) {
  const bs = e.bs;
  for (const k of bs.kids) if (!k.dead && k.hp > 0) { k.hp = 0; k.hitT = .16; }
  bs.kids = [];
  if (typeof spawnGoo === 'function') spawnGoo(e.x, e.y - e.drawHeight * .4, '#8fc4ff', 30, 2.2);
  if (typeof addSlimeSplat === 'function') addSlimeSplat(e.x, e.y, '#8fc4ff', e.drawWidth * .6);
  G.effects.push({ ring: true, x: e.x, y: e.y + 6, r: 10, r2: e.drawWidth * 1.4, life: .5, life0: .5, color: '#d6e9ff' });
  systemNotice(e.eliteName + '倒下了！', true);
  if (typeof coreBanner === 'function') coreBanner(e.eliteName + '倒下了', '', '#cfe4ff');
  bossImpact(e.x, e.y, BIG_SLIME.shake.down, .08);
}

// ---- 畫面上方的 BOSS 血條（core-frenzy.js 的 drawCoreBossUI 呼叫）：身體＋肚子裡的核心 ----
function bigSlimeBars() {
  const out = [];
  for (const e of bigSlimes()) {
    if (!e.eliteAwake) continue;
    out.push({ label: e.eliteName, ratio: Math.max(0, (e.hp - 1) / Math.max(1, e.maxhp - 1)), hit: e.hitT > 0, colors: ['#3f74d6', '#c4dcff'], frame: '#8fc4ff', text: '#e2eeff' });
    const core = e.bs.core, open = e.bs.stage >= Math.max(2, Math.round(BIG_SLIME.stages)) - 1;
    if (core && !core.dead) out.push({ label: open ? '異質核心（露出來了）' : '異質核心（在' + e.eliteName + '肚子裡）', ratio: core.hp / core.maxhp, hit: core.hitT > 0, colors: ['#7b3cff', '#c78bff'], frame: '#a970ff', text: '#e3b8ff' });
  }
  return out;
}
// 中BOSS 音樂：BOSS 戰中（js/boss-music.js）
const bigSlimeHunting = () => bigSlimes().some(e => e.eliteAwake);

// ---- 畫面 ----
// 核心：在肚子裡時半透明地飄（看得到但打不到）；最後一個階段從頭頂冒出來（render.js 畫完身體後呼叫，dx～dh＝身體實際畫的位置）
function drawBigSlimeCore(ctx, e, dx, dy, dw, dh) {
  const core = e.bs && e.bs.core;
  if (!core || core.dead || !coreImg.complete || !coreImg.naturalWidth) return;
  const k = e.bs.expose, now = performance.now() / 1000;
  const len = Math.min(CORE.h, dh * .5 + (Math.max(dh * .8, CORE.h * .62) - dh * .5) * k), w = CORE.w * len / CORE.h;   // 露出來時放大一點，比較好瞄準
  const inY = dy + dh * .68 + Math.sin(now * 1.3 + core.seed) * dh * .05;   // 肚子裡：在身體中間偏下慢慢上下飄
  const outY = dy - len * .15;                                            // 露出來：大半截冒出頭頂
  const cx = dx + dw / 2 + Math.sin(now * .9 + core.seed) * dw * .04 * (1 - k), cy = inY + (outY - inY) * k;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = .45 + .55 * k;   // 在肚子裡：透過果凍看到的樣子
  ctx.drawImage(coreImg, cx - w / 2, cy - len / 2, w, len);
  const glow = flashSprite(coreImg, '#c99bff');   // 核心微微發紫光，一明一暗
  if (glow) {
    ctx.globalAlpha = (.1 + .12 * (.5 + .5 * Math.sin(now * 3 + core.seed))) * (.5 + .5 * k);
    ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(glow, cx - w / 2, cy - len / 2, w, len);
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.globalAlpha = 1;
  if (core.hitT > 0 && k > .5) drawHitFlash(coreImg, Math.min(1, core.hitT / .16), '#d69bff', cx - w / 2, cy - len / 2, w, len);
  ctx.restore();
}
// 地面：震地蓄力的紅圈（combat-feel.js 的 drawCombatFeelGround 呼叫）
function drawBigSlimeGround(ctx) {
  for (const e of bigSlimes()) {
    const bs = e.bs;
    if (!(bs.slamT > 0)) continue;
    const k = 1 - bs.slamT / BIG_SLIME.slam.windup, R = bigSlimeSlamR(e), y = e.y + 8;
    ctx.save();
    ctx.globalAlpha = .15 + .22 * k; ctx.fillStyle = '#ff4b3a';
    ctx.beginPath(); ctx.ellipse(e.x, y, R * k, R * .6 * k, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = .55 + .4 * k; ctx.strokeStyle = '#ff8665'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.ellipse(e.x, y, R, R * .6, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
}
