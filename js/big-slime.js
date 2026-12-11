/* ===== 大史萊姆（Y25 地下街的 BOSS）=====
   - 位置：包住這張地圖上「沒有 BOSS 守」的那顆異質核心（地下街有兩顆核心，鳥頭大隊長守一顆，另一顆位置每次隨機；牠就生在另一顆那裡）。
   - 待機：一隻紫黑色的巨大史萊姆（專用圖 BIG_SLIME.art，用 tools/draw-big-slime.py 畫的），核心照原本的大小包在半透明的身體裡，
     平常待在原地，BOSS 戰開始後會慢慢一跳一跳地朝最近的人移動（move.speed），但不會離開出生點 move.leash 格；推不動。核心在肚子裡時打不到、炸不到（carried），只能先打身體。
   - 觸發：溫特走到 wakeRange 格內（看得到）、或打中牠 → BOSS 戰開始（畫面上方 BOSS 血條＋中BOSS 音樂），核心跟著甦醒。
   - 分階段縮小：身體有 stages 種大小，血量照比例切開。每掉一段，身體「噗」一下縮小，往四周噴出 split.count 隻小史萊姆。
     （是用血量門檻切階段，不是每打一下就分裂，才不會一次冒出一大堆怪）
   - 太小了包不住核心（身體的血打光）：分裂成兩隻史萊姆（half）往左右彈開、會到處追人，核心掉在原地，這時候才打得到。
     分裂那一刻就算打倒 BOSS（特別獎金、圖鑑照算）。核心打破時，牠分裂出來的小史萊姆和兩隻分身一起爆掉。
   - 攻擊：
       壓扁震地：有人靠近到 slam.reach 格內 → 壓扁蓄力（地上出現紅圈）→ 彈起來，紅圈裡的人受傷、被彈開。身體越小，紅圈越小。
       吐酸球：每隔幾秒朝遠處的人吐一團酸液（跟吐酸史萊姆同一套，落地留一灘會傷人的酸液）。身體越小吐得越快。
   - 碰到身體會被輕輕彈開（touch）。
   出現在哪張地圖：BIG_SLIME.maps。數值都在下面的 BIG_SLIME。必須在 combat-feel.js、anomalous-core.js 之後、game.js 之前載入。
*/
// 數字以 data/monsters.js 的 BOSS_SETTINGS_DEFAULT 為準（怪物編輯器「👑 BOSS 數值」）；這裡的數字只在那邊沒有這一格時才用。
// 新增或刪掉數字欄位、改了註解之後，要跑一次 tools/build-boss-fields.py（編輯器的欄位和說明才會跟著更新）
const BIG_SLIME = applyBossSettings('BIG_SLIME', {
  name: '大史萊姆',
  maps: { map_mvtnqrs7: true },   // 出現在哪幾張地圖（Y25區-地下街）：生在那張地圖上沒有 BOSS 守的核心那裡
  art: 'images/monster/big-slime/big_slime.png',   // 專用的圖（紫黑色；tools/draw-big-slime.py 畫的）
  hp: 3000, rewardMul: 6, crystalMul: 6,   // 以史萊姆（data/monsters.js）的數值為基準；hp：身體的血量（再乘整體難度）
  width: 152,                    // 一開始的寬度（像素；一格＝40）
  stages: 4,                     // 身體有幾種大小（血量照比例切開；最小那種再被打光就分裂成兩隻、核心掉出來）
  minSize: .72,                  // 最小那種的大小（一開始的幾倍）；中間的平均分配。核心照原本大小畫，身體越小核心越從頭頂露出來
  bossMusic: 0,                  // 1＝打牠時播 BOSS 戰鬥音樂；0＝不播（核心醒來的音樂照常）
  move: {                        // 移動：BOSS 戰開始後慢慢朝最近的人移動（核心包在肚子裡一起走）
    speed: 22,                   // 速度（像素／秒；一格＝40，一般史萊姆大約 60）
    leash: 8,                    // 最多離開出生點幾格（目標跑出這個範圍就走回出生點）
    hop: 6,                      // 走路時一跳一跳的高度（像素）
  },
  wakeRange: 6,                  // 溫特走到幾格內（看得到）就觸發 BOSS 戰
  coreHp: 1000,                  // 牠包著的核心血量（地圖難度 1；難度越高照比例加）
  half: {                        // 太小時分裂成的兩隻史萊姆（會到處追人）
    size: .6,                    // 大小（一開始的幾倍）
    hp: 400,                     // 血量（再乘整體難度）
    speedMul: .8,                // 速度（一般史萊姆的幾倍）
    dmgMul: 1.5,                 // 攻擊力（一般史萊姆的幾倍）
    speed: 220,                  // 分裂時往左右彈開的速度（像素／秒）
  },
  split: {                       // 每掉一個階段噴出來的小史萊姆
    count: 3,                    // 一次幾隻
    size: 1,                     // 大小（一般史萊姆的幾倍；血量、攻擊照一般史萊姆）
    speed: 220,                  // 噴出去的速度（像素／秒）
    max: 12,                     // 場上牠分裂出來的小史萊姆最多同時幾隻（超過就不再噴）
  },
  slam: {                        // 壓扁震地：有人靠近就用
    reach: 2,                    // 離身體邊緣幾格內的人會觸發、會被打到
    windup: 1,                   // 壓扁蓄力幾秒（地上出現紅圈）
    jumpTime: .5,                // 蓄力完跳起來、在空中幾秒（落地才震）
    jumpHeight: 70,              // 跳多高（像素）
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

// 黏液的顏色（紫）
const BIG_SLIME_GOO = '#9b5cd6';
const bigSlimeOnMap = () => typeof MAP !== 'undefined' && MAP && !!BIG_SLIME.maps[MAP.id];
const bigSlimes = () => (G && G.enemies ? G.enemies.filter(e => e.bigSlime && !e.dead && e.hp > 0) : []);
const bsDist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const bigSlimeStageCount = () => Math.max(1, Math.round(BIG_SLIME.stages));
// 第幾個階段的大小（0＝最大；最後一個＝minSize）
function bigSlimeStageSize(stage) {
  const n = bigSlimeStageCount();
  return n <= 1 ? 1 : 1 - (1 - BIG_SLIME.minSize) * Math.min(1, stage / (n - 1));
}
// 身體的半徑（像素）：碰撞、震地範圍用
const bigSlimeBodyR = e => (e.drawWidth || 42) * .4;
// 現在這個階段越小，數值越接近「小」的那個（0＝最大、1＝最小）
const bigSlimeSmallK = e => Math.min(1, e.bs.stage / Math.max(1, bigSlimeStageCount() - 1));

// ---- 開場：生在沒有 BOSS 守的核心那裡，把核心包進肚子裡（game.js 在 seedCores、各 BOSS 之後呼叫）----
function seedBigSlime() {
  G.bigSlimeRec = null;
  if (!bigSlimeOnMap() || MAP_SAFE || (typeof practiceOn === 'function' && practiceOn())) return;
  const base = ACTIVE_MONSTERS.find(m => m.id === 'slime');
  if (!base) return;
  const guarded = new Set(typeof bossCoreGuards === 'function' ? bossCoreGuards().flatMap(g => g.cores) : []);   // 已經有 BOSS 守的（鳥頭大隊長…）
  const core = (G.cores || []).find(c => !c.dead && !c.carried && !c.hidden && !guarded.has(c));
  if (!core) return;
  const P = BIG_SLIME, x = core.x, y = core.y;
  core.hp = core.maxhp = core.lastHp = Math.round(P.coreHp * core.maxhp / CORE.hp);   // 照地圖難度的比例（seedCores 給的是 CORE.hp × 難度）
  core.bossKind = 'bigSlime';   // 這顆核心是大史萊姆的（破掉時要不要掉異質鑰匙：data/core-keys.js）
  core.carried = true;   // carried：打不到、炸不到、阿瓦倫靠近也不會醒（js/game.js、js/anomalous-core.js）
  const e = createMonster(base, x, y, 'normal');
  e.bigSlime = true; e.eliteName = P.name;
  e.sprite = P.art; e.tint = null; monsterImage(P.art);
  e.hp = e.maxhp = Math.max(2, Math.round(e.maxhp / base.hp * P.hp));   // createMonster 給的是史萊姆血量 × 整體難度：換成大史萊姆的血量，難度照樣乘
  e.reward = Math.round((e.reward || 0) * P.rewardMul); e.crystals = Math.round((e.crystals ?? 3) * P.crystalMul);
  e.speed = 0;
  e.knockMul = 0; e.staggerTime = 0; e.unpushable = true; e.wide = true;   // 推不動、不會被重擊打斷
  e.deathSound = 'monsterDown';
  e.hideBar = true;   // 頭上的小血條不畫（畫面上方有 BOSS 血條）
  e.bs = { stage: 0, scale: 1, t: 0, home: { x, y }, core, hp0: e.hp,
    slamCd: 1.5, slamT: 0, jumpT: 0, spitCd: 2, spitT: 0, spitGoal: null, recoverT: 0, touchCd: new Map() };
  G.bigSlimeRec = { core, kids: [] };   // 牠分裂出來的史萊姆：核心破掉時一起爆掉（BOSS 本體分裂後就不在了，所以另外記）
  bigSlimeApplySize(e, 1);
  G.enemies.push(e);
}
// 照現在的大小設定圖的寬高、影子
// 圖的長寬比：照專用圖（28×22，原本史萊姆圖改色）；圖還沒載好時先用這個比例
const BIG_SLIME_ASPECT = 22 / 28;
function bigSlimeApplySize(e, scale) {
  const img = monsterImage(BIG_SLIME.art), aspect = img && img.naturalWidth ? img.naturalHeight / img.naturalWidth : BIG_SLIME_ASPECT;
  e.drawWidth = BIG_SLIME.width * scale; e.drawHeight = e.drawWidth * aspect;
  e.sizeMul = e.drawWidth / 42;   // 影子跟著大小（一般史萊姆寬 42）
}

// ---- 觸發 BOSS 戰 ----
function bigSlimeWake(e) {
  if (e.eliteAwake) return;
  e.eliteAwake = true;
  e.alertT = ENEMY_ALERT_TIME;
  const core = e.bs.core;   // 核心跟著甦醒：異質體狂暴化、核心音樂（還是打不到）
  if (core && !core.dead && !core.awake) { wakeCore(core); core.lastHp = core.hp; bigSlimeCorePool(core); }
  if (typeof coreBanner === 'function') coreBanner(BIG_SLIME.name + '醒過來了', '', '#e0c4ff');
  systemNotice(BIG_SLIME.name + '醒過來了！', true);
  const top = e.y - e.drawHeight * .6;
  for (let i = 0; i < 3; i++) G.effects.push({ ring: true, x: e.x, y: top, r: 8 + i * 6, r2: 100 + i * 36, life: .45 + i * .15, life0: .45 + i * .15, color: i ? '#e6d0ff' : '#ffffff' });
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
  const rec = G.bigSlimeRec;   // 核心破了：牠分裂出來的史萊姆一起爆掉
  if (rec && rec.core.dead && rec.kids.length) {
    for (const k of rec.kids) if (!k.dead && k.hp > 0) { k.hp = 0; k.hitT = .16; }
    rec.kids = [];
  }
  for (const e of G.enemies || []) {
    if (!e.bigSlime || e.dead) continue;
    const bs = e.bs, n = bigSlimeStageCount();
    if (e.hp > bs.hp0) { bs.hp0 = e.hp; continue; }   // 被補血：照樣記下來
    const lost = bs.hp0 - e.hp;
    bs.hp0 = e.hp;
    if (lost <= 0) continue;
    if (!e.eliteAwake) bigSlimeWake(e);
    if (e.hp <= 0) continue;   // 血打光：交給 game.js 結算死亡 → bigSlimeDown 分裂成兩隻、核心掉出來
    // 照剩下的血量算現在是第幾個階段
    const want = Math.min(n - 1, Math.floor((1 - e.hp / e.maxhp) * n));
    while (bs.stage < want) bigSlimeShrink(e);
  }
}
// 打牠時要不要播 BOSS 戰鬥音樂（js/boss-music.js 看這個）
const bigSlimeMusicOn = () => !!BIG_SLIME.bossMusic;
// 分裂出來的史萊姆記下來（核心破掉時一起爆掉）
function bigSlimeAddKid(k) { if (G.bigSlimeRec) G.bigSlimeRec.kids.push(k); }
// ---- 縮小一個階段：噴出小史萊姆 ----
function bigSlimeShrink(e) {
  const bs = e.bs, P = BIG_SLIME;
  bs.stage++;
  bs.slamT = 0; bs.jumpT = 0; bs.spitT = 0; bs.spitGoal = null; e.spitWindT = 0; e.spitGoal = null;   // 縮小時打斷蓄力
  bs.recoverT = .35;
  // 小史萊姆：往四周噴出去
  const rec = G.bigSlimeRec;
  if (rec) rec.kids = rec.kids.filter(k => !k.dead && k.hp > 0);
  const spec = ACTIVE_MONSTERS.find(m => m.id === 'slime');
  const room = Math.max(0, Math.round(P.split.max) - (rec ? rec.kids.filter(k => !k.bsHalf).length : 0));
  const count = Math.min(room, Math.round(P.split.count));
  const r = bigSlimeBodyR(e) * .6, a0 = Math.random() * Math.PI * 2;
  for (let i = 0; i < count && spec; i++) {
    const a = a0 + i * Math.PI * 2 / count + (Math.random() * 2 - 1) * .3;
    let x = e.x + Math.cos(a) * r, y = e.y + Math.sin(a) * r * .6;
    if (enemyBlocked(x, y)) { x = e.x; y = e.y; }
    const mini = createMonster(spec, x, y, 'normal');   // 一般史萊姆的血量和大小（太小在暗處看不到、一下就被打掉）
    const ks = Math.max(.3, P.split.size || 1); mini.drawWidth *= ks; if (mini.drawHeight) mini.drawHeight *= ks; mini.sizeMul = (mini.sizeMul || 1) * ks;
    mini.knockT = .35; mini.knockVX = Math.cos(a) * P.split.speed; mini.knockVY = Math.sin(a) * P.split.speed * .6;
    mini.slimeClock = 0; mini.hitSquashT = .16; mini.slimeLift = 0;
    mini.bsParent = e;
    mini.sprite = P.art; mini.tint = null;   // 跟大史萊姆一樣紫黑色（同一張圖，大小照小史萊姆）
    G.enemies.push(mini); bigSlimeAddKid(mini);
  }
  // 表演：黏液噴出、圈圈、震一下
  const goo = BIG_SLIME_GOO;
  if (typeof spawnGoo === 'function') spawnGoo(e.x, e.y - e.drawHeight * .4, goo, 16, 1.6);
  G.effects.push({ ring: true, x: e.x, y: e.y + 6, r: 10, r2: bigSlimeBodyR(e) * 1.8, life: .35, life0: .35, color: goo });
  bossImpact(e.x, e.y, P.shake.split, .05);
  flash('分裂！', e.x, e.y - e.drawHeight - 10, goo);
  if (typeof sfxAt === 'function') { sfxAt('corrosionImpact', e.x, e.y, .8, 'big-slime-split'); bossSfxAtK('BIG_SLIME', 'monsterDown', e.x, e.y, .9, 'big-slime-split2'); }
}

// ---- 每幀（enemy-ai.js 的 stepEnemy 呼叫）：不會移動，只管表情、蓄力和出招 ----
function stepBigSlime(e, dt) {
  const bs = e.bs, P = BIG_SLIME;
  e.moving = false; e.knockT = 0; e.staggerT = 0; e.target = null;
  e.hitSquashT = Math.max(0, (e.hitSquashT || 0) - dt);
  bs.t += dt;
  // 大小：慢慢縮到這個階段的大小（Q 彈一下）
  const want = bigSlimeStageSize(bs.stage);
  bs.scale += (want - bs.scale) * Math.min(1, dt * 5);
  bigSlimeApplySize(e, bs.scale);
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
  } else if (bs.jumpT > 0) {   // 跳在空中：往上拉長，落地時壓扁震地
    bs.jumpT -= dt;
    const T = Math.max(.05, P.slam.jumpTime), p = 1 - Math.max(0, bs.jumpT) / T;
    e.slimeLift = Math.sin(Math.PI * p) * P.slam.jumpHeight * bs.scale;
    const up = Math.cos(Math.PI * p);   // 往上時拉長、往下時也拉長一點，最高點最圓
    sx = 1 - .12 * Math.abs(up); sy = 1 + .18 * Math.abs(up);
    if (bs.jumpT <= 0) { e.slimeLift = 0; bigSlimeSlam(e); }
  } else if (bs.slamT > 0) {   // 壓扁蓄力
    bs.slamT -= dt;
    const k = 1 - Math.max(0, bs.slamT) / P.slam.windup;
    sx = 1 + .25 * k; sy = 1 - .3 * k;
    if (bs.slamT <= 0) { bs.jumpT = Math.max(.05, P.slam.jumpTime); if (typeof sfxAt === 'function') sfxAt('knock2', e.x, e.y, .5, 'big-slime-jump'); }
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
    if (!(bs.slamT > 0) && !(bs.spitT > 0) && bigSlimeWalk(e, dt)) {   // 沒在出招：慢慢一跳一跳往前移動
      bs.hopT = (bs.hopT || 0) + dt;
      const h = Math.abs(Math.sin(bs.hopT * Math.PI * 1.4));
      e.slimeLift = h * P.move.hop * bs.scale;
      sx = 1 + .08 * (1 - h); sy = 1 - .08 * (1 - h);   // 落地時扁一點，跳起來時圓
    }
  }
  e.slimeScaleX = sx; e.slimeScaleY = sy;
}
// 移動：朝最近的人走；目標離出生點太遠就走回出生點。回傳 true＝這一幀有在走
function bigSlimeWalk(e, dt) {
  const bs = e.bs, M = BIG_SLIME.move;
  if (!M || !(M.speed > 0)) return false;
  const leash = M.leash * CELL;
  let best = null, bestD = Infinity;
  for (const o of bigSlimeFoes(e)) {
    const d = bsDist(o, e);
    if (d < bestD && bsDist(o, bs.home) <= leash) { best = o; bestD = d; }
  }
  let goal = null;
  if (best) { if (!bigSlimeInSlam(e, best)) goal = best; }   // 已經在震地範圍裡就不用再靠近
  else if (bsDist(e, bs.home) > CELL * .6) goal = bs.home;   // 沒有目標：走回出生點
  if (!goal) return false;
  e.speed = M.speed;
  const x0 = e.x, y0 = e.y, [c, r] = cellAt(goal.x, goal.y);
  enemyNavigate(e, c, r, dt, 'big-slime', false);
  if (bsDist(e, bs.home) > leash) { const k = leash / bsDist(e, bs.home); e.x = bs.home.x + (e.x - bs.home.x) * k; e.y = bs.home.y + (e.y - bs.home.y) * k; }   // 不離開活動範圍
  const moved = Math.hypot(e.x - x0, e.y - y0) > .01;
  e.moving = moved;
  return moved;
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
  bs.slamCd = S.cooldown; bs.recoverT = .35; bs.jumpT = 0;
  for (const o of bigSlimeFoes(e)) {
    if (!bigSlimeInSlam(e, o)) continue;
    const d = bsDist(o, e) || 1, ux = (o.x - e.x) / d, uy = (o.y - e.y) / d;
    if (o === G.player) bigSlimeHitPlayer(o, S.dmg, '被' + P.name + '震飛');
    else bigSlimeHitSentry(o, S.dmg, '被' + P.name + '震飛');
    knockActor(o, ux, uy, S.knock * CELL, .3);
    if (o !== G.player) { o.navPath = null; o.navGoal = null; }
  }
  const R = bigSlimeSlamR(e);
  G.effects.push({ ring: true, x: e.x, y: e.y + 8, r: bigSlimeBodyR(e), r2: R, life: .35, life0: .35, color: '#c58cff' });
  G.effects.push({ ring: true, x: e.x, y: e.y + 8, r: bigSlimeBodyR(e) * .6, r2: R * .8, life: .25, life0: .25, color: '#ffffff' });
  if (typeof spawnGoo === 'function') spawnGoo(e.x, e.y - 6, BIG_SLIME_GOO, 10, 1.4);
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

// ---- 倒下（combat-feel.js 的 onEnemyDeath 呼叫）：太小包不住核心 → 分裂成兩隻、核心掉在原地 ----
function bigSlimeDown(e) {
  const P = BIG_SLIME, H = P.half, core = e.bs.core;
  // 核心掉出來：打得到了，地上鋪回腐蝕痕跡
  if (core && !core.dead) {
    core.carried = false; core.x = e.x; core.y = e.y; core.lastHp = core.hp; core.hitT = .2;
    if (core.awake && core.pool) {
      core.pool.x = core.x; core.pool.y = core.y + 8; core.pool.t = 999;
      G.acidPools = (G.acidPools || []).filter(p => p !== core.pool); G.acidPools.push(core.pool);
      if (typeof keepCoreScorch === 'function') keepCoreScorch(core);
    }
    G.effects.push({ ring: true, x: core.x, y: core.y, r: 8, r2: 90, life: .45, life0: .45, color: '#b56bff' });
    if (typeof pushCorrosionMist === 'function') for (let i = 0; i < 6; i++) {
      const a = Math.random() * Math.PI * 2, sp = 8 + Math.random() * 16;
      pushCorrosionMist(core.x + Math.cos(a) * 12, core.y + 4 + Math.sin(a) * 8, Math.cos(a) * sp, Math.sin(a) * sp);
    }
  }
  // 分裂成兩隻：往左右彈開，之後照一般史萊姆到處追人
  const base = ACTIVE_MONSTERS.find(m => m.id === 'slime');
  for (const side of base ? [-1, 1] : []) {
    let x = e.x + side * e.drawWidth * .2, y = e.y;
    if (enemyBlocked(x, y)) { x = e.x; y = e.y; }
    const h = createMonster(base, x, y, 'normal');
    h.bsHalf = true; h.sprite = P.art; h.tint = null;
    h.drawWidth = P.width * H.size; h.drawHeight = h.drawWidth * BIG_SLIME_ASPECT; h.sizeMul = h.drawWidth / 42;
    h.hp = h.maxhp = Math.max(1, Math.round(h.maxhp / base.hp * H.hp));
    h.speed = base.speed * H.speedMul;
    for (const k of ['playerDamage', 'sentryDamage', 'buildingDamage']) if (h[k] != null) h[k] = Math.round(h[k] * H.dmgMul);
    h.wide = true; h.alertT = ENEMY_ALERT_TIME;
    h.knockT = .4; h.knockVX = side * H.speed; h.knockVY = (Math.random() * 2 - 1) * 40; h.hitSquashT = .16; h.slimeClock = 0;
    G.enemies.push(h); bigSlimeAddKid(h);
  }
  if (typeof spawnGoo === 'function') spawnGoo(e.x, e.y - e.drawHeight * .4, BIG_SLIME_GOO, 30, 2.2);
  if (typeof addSlimeSplat === 'function') addSlimeSplat(e.x, e.y, BIG_SLIME_GOO, e.drawWidth * .6);
  G.effects.push({ ring: true, x: e.x, y: e.y + 6, r: 10, r2: e.drawWidth * 1.4, life: .5, life0: .5, color: '#e6d0ff' });
  flash('分裂成兩隻！核心掉出來了！', e.x, e.y - e.drawHeight - 10, '#e3b8ff', 1.8);
  systemNotice(e.eliteName + '分裂了！核心掉出來了', true);
  if (typeof coreBanner === 'function') coreBanner('核心掉出來了', '', '#e3b8ff');
  bossImpact(e.x, e.y, P.shake.down, .08);
}

// ---- 畫面上方的 BOSS 血條（core-frenzy.js 的 drawCoreBossUI 呼叫）：身體＋肚子裡的核心 ----
function bigSlimeBars() {
  const out = [];
  for (const e of bigSlimes()) {
    if (!e.eliteAwake) continue;
    out.push({ label: e.eliteName, ratio: Math.max(0, e.hp / e.maxhp), hit: e.hitT > 0, colors: ['#3a1658', '#a46ad8'], frame: '#9b5cd6', text: '#ecdcff' });
    const core = e.bs.core;
    if (core && !core.dead && core.carried) out.push({ label: '異質核心（在' + e.eliteName + '肚子裡）', ratio: core.hp / core.maxhp, hit: core.hitT > 0, colors: ['#7b3cff', '#c78bff'], frame: '#a970ff', text: '#e3b8ff' });
  }
  return out;
}
// 中BOSS 音樂：BOSS 戰中（js/boss-music.js）
const bigSlimeHunting = () => bigSlimes().some(e => e.eliteAwake) || !!(G.bigSlimeRec && G.bigSlimeRec.kids.some(k => k.bsHalf && !k.dead && k.hp > 0));   // 分裂成兩隻之後，兩隻都還在也算

// ---- 畫面 ----
// 核心：照原本的大小包在身體裡（render.js 在畫身體「之前」呼叫，身體是半透明的果凍，蓋在核心上面；dx～dh＝身體這一幀畫的位置）
function drawBigSlimeCore(ctx, e, dx, dy, dw, dh) {
  const core = e.bs && e.bs.core;
  if (!core || core.dead || !core.carried || !coreImg.complete || !coreImg.naturalWidth) return;
  const now = performance.now() / 1000, w = CORE.w, h = CORE.h;
  const cx = dx + dw / 2, bottom = dy + dh - dh * .06 + Math.sin(now * 1.3 + core.seed) * 3;   // 坐在肚子底部，慢慢上下飄
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(coreImg, cx - w / 2, bottom - h, w, h);
  const glow = flashSprite(coreImg, '#c99bff');   // 核心微微發紫光，一明一暗
  if (glow) {
    ctx.globalAlpha = .12 + .14 * (.5 + .5 * Math.sin(now * 3 + core.seed));
    ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(glow, cx - w / 2, bottom - h, w, h);
  }
  ctx.restore();
}
// 地面：震地蓄力的紅圈（combat-feel.js 的 drawCombatFeelGround 呼叫）
function drawBigSlimeGround(ctx) {
  for (const e of bigSlimes()) {
    const bs = e.bs;
    if (!(bs.slamT > 0) && !(bs.jumpT > 0)) continue;
    const k = bs.jumpT > 0 ? 1 : 1 - bs.slamT / BIG_SLIME.slam.windup, R = bigSlimeSlamR(e), y = e.y + 8;
    ctx.save();
    ctx.globalAlpha = .15 + .22 * k; ctx.fillStyle = '#ff4b3a';
    ctx.beginPath(); ctx.ellipse(e.x, y, R * k, R * .6 * k, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = .55 + .4 * k; ctx.strokeStyle = '#ff8665'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.ellipse(e.x, y, R, R * .6, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
}
