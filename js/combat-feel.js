// ============================================================
//  戰鬥表演：史萊姆變體、受擊回饋、死亡表演
//  （數值都集中在最上面的表格，想調整改這裡就好）
// ============================================================

// ---- 史萊姆變體 ----
// chance：每隻史萊姆生成時變成這種的機率；unlockAt：開戰幾秒後才會出現
// hue：顏色偏移（度）；hpMul / speedMul / dmgMul / rewardMul：相對於基本史萊姆的倍率
// scale：體型；knockResist：擊退抗性（1 = 完全不會被推、不會硬直）
const SLIME_VARIANTS = {
  normal:   { name: '史萊姆', goo: '#62d3df' },
  splitter: { name: '分裂史萊姆', chance: .14, unlockAt: 15, hue: -75, hpMul: 1.25, goo: '#a4e35c' },
  bomber:   { name: '自爆史萊姆', chance: .11, unlockAt: 30, hue: 170, hpMul: .7, speedMul: 1.3, goo: '#ff6d4f' },
  // 巨型不靠機率，改由下方 GIANT_EVENT 固定時間登場
  giant:    { name: '巨型史萊姆', maxAlive: 1, hue: 95, hpMul: 4, speedMul: .7,
              dmgMul: 2, rewardMul: 4, scale: 1.65, knockResist: 1, wide: true, goo: '#b983ff' },   // wide：一格的門口擠不過去
  spitter:  { name: '吐酸史萊姆', chance: .12, unlockAt: 40, hue: -130, hpMul: .9, speedMul: .85, goo: '#d4e04a' },
  mini:     { name: '小史萊姆', hue: -75, hpMul: .3, speedMul: 1.35, dmgMul: .5, rewardMul: .25, scale: .6, goo: '#a4e35c' },
};
// 機率、出現時間、各項倍率、顏色與巨型登場時間改由怪物編輯器設定（data/monsters.js 的 SLIME_SETTINGS_DEFAULT），
// 這裡的數字只在設定檔缺少時當備用；顏色的黏液（goo）、擊退抗性仍寫在上面。
function applySlimeSettings() {
  if (typeof slimeSettings !== 'function') return;
  const s = slimeSettings(/[?&](preview|previewMonsters)=1(&|$)/.test(location.search));   // 預覽模式用編輯器暫存
  for (const v of s.variants) {
    const t = SLIME_VARIANTS[v.id]; if (!t) continue;
    t.name = v.name; t.hpMul = v.hpMul; t.speedMul = v.speedMul; t.dmgMul = v.dmgMul;
    t.rewardMul = v.rewardMul; t.scale = v.scale; t.hue = v.hue || null;
    if (v.id !== 'normal' && v.id !== 'giant' && v.id !== 'mini') { t.chance = v.chance; t.unlockAt = v.unlockAt; }
  }
  GIANT_EVENT.first = s.giant.first; GIANT_EVENT.every = s.giant.every;
}
// 自爆史萊姆：靠近目標後引爆的距離、引信秒數、爆炸半徑與各對象傷害
// 數字以 data/monsters.js 的 BOSS_SETTINGS_DEFAULT 為準（怪物編輯器「👑 BOSS 數值」）；這裡的數字只在那邊沒有這一格時才用。
// 新增或刪掉數字欄位、改了註解之後，要跑一次 tools/build-boss-fields.py（編輯器的欄位和說明才會跟著更新）
const SLIME_BOMB = applyBossSettings('SLIME_BOMB', {
  trigger: CELL * 1.25,   // 離目標多近開始引爆
  fuse: 1.1,              // 引信幾秒才爆
  radius: CELL * 1.6,     // 爆炸範圍
  player: 24,             // 炸到溫特的傷害（再乘難度的怪物攻擊力）
  sentry: 30,             // 炸到隊員的傷害（再乘難度的怪物攻擊力，依防禦減少）
  building: 60,           // 炸到建築的傷害（再乘難度的怪物攻擊力）
  monster: 20,            // 炸到其他怪物的傷害
  killedMul: .6,          // 還沒引爆就被打死：爆炸威力 ×幾倍
});
// 巨型史萊姆登場事件：開戰 first 秒後第一次出現，之後每 every 秒再來一隻（場上同時最多 1 隻）
const GIANT_EVENT = { first: 45, every: 75 };
applySlimeSettings();
// 吐酸史萊姆：吐酸液攻擊，地上留一灘酸液
// 數字以 data/monsters.js 的 BOSS_SETTINGS_DEFAULT 為準（怪物編輯器「👑 BOSS 數值」）；這裡的數字只在那邊沒有這一格時才用。
// 新增或刪掉數字欄位、改了註解之後，要跑一次 tools/build-boss-fields.py（編輯器的欄位和說明才會跟著更新）
const SLIME_SPIT = applyBossSettings('SLIME_SPIT', {
  range: 5,               // 在多遠內會吐（格）
  minRange: 1.5,          // 太近就不吐（格）
  windup: .75,            // 蓄力幾秒（地上出現落點警示）
  flySpeed: 6.5,          // 酸液飛行速度（格／秒）
  cooldown: 3.8,          // 吐完冷卻幾秒
  pool: {                 // 地上的酸液
    radius: .75,          // 半徑（格）
    life: 4.5,            // 存在幾秒
    playerDps: 9,         // 溫特站在裡面每秒扣多少（再乘難度的怪物攻擊力）
    sentryDps: 10,        // 隊員站在裡面每秒扣多少（再乘難度的怪物攻擊力）
  },
});
// 受擊回饋：擊退距離（一般／重擊）、重擊硬直秒數
const HIT_FEEL = { knock: 5, heavyKnock: 16, stagger: .3 };
// 畫面震動只在玩家附近發生：range 格以內才震，越近越強
const SHAKE_FEEL = { range: 6 };
// BOSS 的震動（走路、敲地、砸地、倒下……）：溫特在 range 格內都感覺得到，越近越大。所有 BOSS 共用這一個數字，要調遠近改這裡
const BOSS_SHAKE = { range: 30 };
const bossShakeRange = () => BOSS_SHAKE.range;
// BOSS 用的大型衝擊：跟 nearbyImpact 一樣的強度算法，只是傳得比較遠；頓格只在很近（3 格內）才有
function bossImpact(x, y, shake, stop) {
  if (!G.player) return;
  const d = Math.hypot(G.player.x - x, G.player.y - y) / CELL, R = BOSS_SHAKE.range;
  if (d > R) return;
  addShake(shake * (.25 + .75 * Math.pow(1 - d / R, 2)));   // 平方衰減：貼身最大，越遠越小
  if (stop && d < SHAKE_FEEL.range * .5) addHitstop(stop);
}

// 大型衝擊（巨型倒下、自爆）：依玩家距離決定震動強度，太遠就完全不震、不頓格
function nearbyImpact(x, y, shake, stop) {
  if (!G.player) return;
  const d = Math.hypot(G.player.x - x, G.player.y - y) / CELL;
  if (d > SHAKE_FEEL.range) return;
  const k = 1 - d / SHAKE_FEEL.range;
  addShake(shake * (.35 + .65 * k));
  if (stop && k > .5) addHitstop(stop);
}

// ---- 地面裂痕（素材圖）：BOSS 踩地、砸地、敲地、倒下、藤蔓鑽地都用這一套 ----
// 從 images/破損建築/ 的裂痕圖隨機挑；破壞越大（power 0～1）疊越多張、放越大，大破壞再蓋一層碎土灰（debris-dust）
const CRACK_ART = {
  files: ['crack04', 'crack05', 'crack06', 'crack07', 'floor-crack-cross', 'floor-crack-fork'].map(n => 'images/破損建築/' + n + '.png'),
  dust: 'images/破損建築/debris-dust.png',
  spread: 30,   // 疊上去的小裂痕離中心多遠（像素，再乘 size）
};
// 落石的圖（tools/draw-falling-rocks.py 畫的）：小顆＝絲瓜女王重踏震下來的碎石（不擋路）；大顆＝葫蘆猴王震下來的大石頭（落地擋路）
const ROCK_ART = {
  small: [1, 2, 3].map(i => 'images/破損建築/falling-rock-small-0' + i + '.png'),
  big: [1, 2].map(i => 'images/破損建築/falling-rock-big-0' + i + '.png'),
};
// 先載好裂痕圖、落石圖：等所有程式載完（monsterImage 在別的檔案）才開始載，第一次裂開才不會閃空白
window.addEventListener('load', () => { if (typeof monsterImage === 'function') CRACK_ART.files.concat(CRACK_ART.dust, ROCK_ART.small, ROCK_ART.big).forEach(f => monsterImage(f)); });
// 畫一顆落石的圖：x, y＝石頭底部中央；s＝放大倍率（點陣圖照原本像素畫）；rot＝旋轉
function drawRockArt(ctx, file, x, y, s = 1, rot = 0, alpha = 1) {
  const img = monsterImage(file);
  if (!img.complete || !img.naturalWidth || alpha <= 0) return false;
  const w = img.naturalWidth * s, h = img.naturalHeight * s, prev = ctx.imageSmoothingEnabled;
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha *= alpha;
  ctx.translate(x, y - h / 2); ctx.rotate(rot); ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore(); ctx.imageSmoothingEnabled = prev;
  return true;
}
// 做一組裂痕：size＝大小（1＝原圖大小，大約 80～120 像素寬），power＝破壞多大（0＝一張，1＝三張再加碎土灰）
function makeCrackArt(size = 1, power = 0) {
  const P = Math.max(0, Math.min(1, power)), pick = () => CRACK_ART.files[Math.floor(Math.random() * CRACK_ART.files.length)];
  const rot = () => (Math.random() * 2 - 1) * .35;
  const out = [{ file: pick(), dx: 0, dy: 0, s: size * (1 + P * .35), rot: rot(), flip: Math.random() < .5 }];
  for (let i = 1, n = 1 + Math.round(P * 2); i < n; i++) {
    const a = Math.random() * Math.PI * 2, d = CRACK_ART.spread * size * (.5 + Math.random() * .6);
    out.push({ file: pick(), dx: Math.cos(a) * d, dy: Math.sin(a) * d * .55, s: size * (.55 + Math.random() * .3), rot: rot(), flip: Math.random() < .5 });
  }
  if (P >= .5) out.push({ file: CRACK_ART.dust, dx: 0, dy: 0, s: size * (1.2 + P), rot: 0, flip: Math.random() < .5 });
  return out;
}
// 畫一組裂痕；tint／tintA：裂縫透出的光（例如金蕉大王的法術顏色）
function drawCrackArt(ctx, x, y, art, alpha = 1, tint = null, tintA = 0) {
  if (!art || alpha <= 0) return;
  const prev = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  for (const p of art) {
    const img = monsterImage(p.file);
    if (!img.complete || !img.naturalWidth) continue;
    const w = img.naturalWidth * p.s, h = img.naturalHeight * p.s;
    ctx.save(); ctx.translate(x + p.dx, y + p.dy); ctx.rotate(p.rot); if (p.flip) ctx.scale(-1, 1);
    ctx.globalAlpha = alpha; ctx.drawImage(img, -w / 2, -h / 2, w, h);
    if (tint && tintA > 0 && p.file !== CRACK_ART.dust) {
      const glow = flashSprite(img, tint);
      if (glow) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = alpha * tintA; ctx.drawImage(glow, -w / 2, -h / 2, w, h); }
    }
    ctx.restore();
  }
  ctx.imageSmoothingEnabled = prev;
}

function rollSlimeVariant() {
  const t = G.battleTime || 0;
  for (const [id, v] of Object.entries(SLIME_VARIANTS)) {
    if (!v.chance || t < (v.unlockAt || 0)) continue;
    if (v.maxAlive && G.enemies.filter(e => e.variant === id && !e.dead).length >= v.maxAlive) continue;
    if (Math.random() < v.chance) return id;
  }
  return 'normal';
}
function applySlimeVariant(e, id) {
  const v = SLIME_VARIANTS[id] || SLIME_VARIANTS.normal;
  e.variant = id; e.tint = v.hue ?? null; e.sizeMul = v.scale || 1;
  if (v.wide) e.wide = true;
  e.hp = e.maxhp = Math.max(1, Math.round(e.hp * (v.hpMul || 1)));
  e.speed *= v.speedMul || 1;
  const dmg = v.dmgMul || 1;
  if (e.playerDamage != null) e.playerDamage = Math.round(e.playerDamage * dmg);
  if (e.sentryDamage != null) e.sentryDamage = Math.round(e.sentryDamage * dmg);
  if (e.buildingDamage != null) e.buildingDamage = Math.round(e.buildingDamage * dmg);
  const reward = v.rewardMul || 1;
  e.reward = Math.round((e.reward || 0) * reward);
  if (e.crystals != null) e.crystals = Math.round(e.crystals * reward);
  e.drawWidth = (e.drawWidth || 42) * e.sizeMul;
  e.drawHeight = (e.drawHeight || 33) * e.sizeMul;
  return e;
}

// 換色後的史萊姆圖：只在第一次用到時算一次，之後直接拿快取
const tintedSpriteCache = new Map();
function tintedSprite(img, hue) {
  if (hue == null || !img.complete || !img.naturalWidth) return img;
  const key = img.src + '|' + hue;
  if (!tintedSpriteCache.has(key)) {
    const cv = document.createElement('canvas');
    cv.width = img.naturalWidth; cv.height = img.naturalHeight;
    const c = cv.getContext('2d');
    const mul = typeof hue === 'string' && hue.startsWith('multiply:') ? hue.slice(9) : null;
    if (mul) {   // 'multiply:#色碼'：色彩增值疊一層顏色（例如順順宮主稍微偏紅，js/elite-cap-king.js），再用原圖的透明度剪回形狀
      c.drawImage(img, 0, 0);
      c.globalCompositeOperation = 'multiply'; c.fillStyle = mul; c.fillRect(0, 0, cv.width, cv.height);
      c.globalCompositeOperation = 'destination-in'; c.drawImage(img, 0, 0);
    } else {
      c.filter = `hue-rotate(${hue}deg) saturate(1.35)`;
      c.drawImage(img, 0, 0);
    }
    tintedSpriteCache.set(key, cv);
  }
  return tintedSpriteCache.get(key);
}

// 受擊閃光用的「純色剪影」：把圖片形狀塗成單一顏色，第一次用到時算一次就快取。
// （取代每幀用 ctx.filter 即時算色；怪物一多時 filter 很吃效能）
const flashSpriteCache = new WeakMap();
function flashSprite(img, color) {
  const w = img && (img.naturalWidth || img.width), h = img && (img.naturalHeight || img.height);
  if (!w || !h) return null;
  let byColor = flashSpriteCache.get(img);
  if (!byColor) { byColor = new Map(); flashSpriteCache.set(img, byColor); }
  let cv = byColor.get(color);
  if (!cv) {
    cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const c = cv.getContext('2d');
    c.drawImage(img, 0, 0);
    c.globalCompositeOperation = 'source-in';   // 只保留圖片形狀，塗滿指定顏色
    c.fillStyle = color; c.fillRect(0, 0, w, h);
    byColor.set(color, cv);
  }
  return cv;
}
// 受擊閃光：剛被打中先「閃白」，接著轉成攻擊者的屬性色並淡出。
// white＝閃白佔整段的比例；whiteAlpha／colorAlpha＝閃白、屬性色最濃時的不透明度
const HIT_FLASH = { white: .3, whiteAlpha: .9, colorAlpha: .65 };
function drawHitFlash(img, k, color, dx, dy, dw, dh) {   // k＝剩餘比例（1 剛被打 → 0 結束）
  if (!(k > 0)) return;
  const white = k > 1 - HIT_FLASH.white;
  const sil = flashSprite(img, white ? '#ffffff' : (color || '#ff5b5b'));
  if (!sil) return;
  const a = ctx.globalAlpha;
  ctx.globalAlpha = a * (white ? HIT_FLASH.whiteAlpha : HIT_FLASH.colorAlpha * k / (1 - HIT_FLASH.white));
  ctx.drawImage(sil, dx, dy, dw, dh);
  ctx.globalAlpha = a;
}

// ---- 受擊回饋：往後滑、壓扁回彈、重擊硬直 ----
function enemyHitReact(e, fromX, fromY, heavy) {
  if (!e || e.dead) return;
  e.hitSquashT = e.noHitSquash ? 0 : .16;   // 生命體之類：被打中不壓扁回彈
  e.hitSquashMul = 1;   // 壓扁幾倍：狙擊槍打中時再改大（js/player-attack.js 的 gunHitEnemy）
  e.lastHitHeavy = !!heavy;
  if (e.playerPounceT > 0) return;   // 空中不受擊退
  const resist = SLIME_VARIANTS[e.variant]?.knockResist || 0;
  const dist = (heavy ? HIT_FEEL.heavyKnock : HIT_FEEL.knock) * (1 - resist) * (e.knockMul ?? 1);   // knockMul：生命體只微微後退
  const dx = e.x - fromX, dy = e.y - fromY, d = Math.hypot(dx, dy);
  if (dist > .5 && d > 0) { e.knockT = .12; e.knockVX = dx / d * dist / .12; e.knockVY = dy / d * dist / .12; }
  if (heavy && resist < 1 && !e.superArmor && (e.staggerTime ?? HIT_FEEL.stagger) > 0) {   // stagger 設成 0 的怪物（生命體）被重擊也不會硬直、不會被打斷；superArmor＝霸體中（菁英鳥頭人蓄力、衝撞時）
    e.staggerT = e.staggerTime ?? HIT_FEEL.stagger;   // 硬直時間：怪物資料的 stagger（生命體比較短）
    if (e.swing && typeof MONSTER_SWING !== 'undefined' && performance.now() / 1000 - e.swing.at < MONSTER_SWING.windup) e.swing = null;   // 舉手蓄力時被重擊：打斷這次揮手
    e.playerWindupT = 0; e.playerPounceGoal = null;   // 重擊可以打斷撲擊蓄力
    e.spitWindT = 0; e.spitGoal = null;                // 也能打斷吐酸蓄力
  }
}

// 每隻怪物每幀先跑這裡；回傳 true 代表這幀不再執行 AI（硬直、引信中）
function updateEnemyFeel(e, dt) {
  e.hitSquashT = Math.max(0, (e.hitSquashT || 0) - dt);
  if (e.poolMFall && typeof poolMonsterFallStep === 'function' && poolMonsterFallStep(e, dt)) return true;   // 被推下深水：掉下去、掙扎、往岸邊游（js/pool-monster-fall.js）
  if (e.playerPounceT > 0) return false;
  if (e.knockT > 0) {
    const step = Math.min(dt, e.knockT); e.knockT -= step;
    const want = Math.hypot(e.knockVX, e.knockVY) * step, x0 = e.x, y0 = e.y;
    displaceEnemy(e, e.knockVX, e.knockVY, want, false);
    // 滑到一半被擋住、擋住的是深水：掉下去（js/pool-monster-fall.js）
    if (Math.hypot(e.x - x0, e.y - y0) < want * .9 && typeof poolMonsterKnockIn === 'function' && poolMonsterKnockIn(e, e.knockVX, e.knockVY)) return true;
  }
  if (e.variant === 'bomber') {
    if (e.fuseT > 0) {
      e.fuseT -= dt;
      const p = 1 - Math.max(0, e.fuseT) / SLIME_BOMB.fuse;
      e.slimeLift = 0; e.slimeScaleX = 1 + .3 * p; e.slimeScaleY = 1 + .22 * p;
      e.beepT = (e.beepT || 0) - dt;
      if (e.beepT <= 0) {
        e.beepT = .32 - .24 * p;
        if (typeof sfxAt === 'function') sfxAt('blip', e.x, e.y, .45, 'bomber');
      }
      if (e.fuseT <= 0) { slimeExplode(e, 1); e.hp = 0; e.exploded = true; }
      return true;
    }
    if (bomberShouldArm(e)) { e.fuseT = SLIME_BOMB.fuse; e.playerWindupT = 0; e.playerPounceGoal = null; return true; }
  }
  if (e.staggerT > 0) {
    e.staggerT -= dt;
    if (!e.mo) e.slimeLift = 0;   // 人面蝶被打到硬直：還是停在空中，不要掉到地上（js/human-face-butterfly.js）
    e.slimeScaleX = 1.12; e.slimeScaleY = .88;
    return true;
  }
  if (e.variant === 'spitter' && updateSpitter(e, dt)) return true;   // 吐酸蓄力／吐完的後座
  return false;
}
function bomberShouldArm(e) {
  const r = SLIME_BOMB.trigger;
  if (G.player && G.player.hp > 0 && Math.hypot(G.player.x - e.x, G.player.y - e.y) <= r) return true;
  if (G.towers.some(t => t.hp > 0 && Math.hypot(t.x - e.x, t.y - e.y) <= r)) return true;
  return G.obstacles.some(o => o.playerBuilt && !o.slow && o.hp > 0 && enemyObstacleDistance(e, o) <= r * .8);
}

// ---- 自爆 ----
function slimeExplode(e, mul) { withBlastFloor(actorFloor(e), () => slimeExplodeNow(e, mul)); }   // 史萊姆在幾樓就只炸那一層（js/pathfinding.js）
function slimeExplodeNow(e, mul) {
  const R = SLIME_BOMB.radius, x = e.x, y = e.y;
  const dmul = mul * difficultyDmgMul(false) * (e.eliteAtk || 1);   // 炸到溫特、隊員、建築：× 難度的怪物攻擊力（js/monster-data.js）；菁英體再 × 菁英攻擊力（js/elite-mob.js）
  if (typeof blastWalls === 'function') blastWalls(x, y, R);   // 自爆史萊姆也炸得開可炸開的牆（js/breakable-walls.js）
  if (typeof pearlBossBlast === 'function') pearlBossBlast(x, y, R);   // 炸開珍珠大童的貝殼（js/pearl-elder.js）
  if (typeof hitHangiCapsAt === 'function') hitHangiCapsAt(x, y, R);   // 自爆史萊姆的爆炸波及順順宮帽：打開帽子
  const p = G.player;
  if (p && p.hp > 0 && blastHits(p) && Math.hypot(p.x - x, p.y - y) <= R) {
    const dmg = Math.round((typeof equipPlayerDamage === 'function' ? equipPlayerDamage(SLIME_BOMB.player * dmul) : SLIME_BOMB.player * dmul));
    p.hp = Math.max(0, p.hp - dmg);
    p.hitT = .45; p.underAttackT = 5; G.damageVignetteT = .5;
    playPlayerHit(1, true);   // 溫特被自爆史萊姆炸到
    const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy) || 1;
    for (let push = 30; push >= 2; push -= 4) {
      const nx = p.x + dx / d * push, ny = p.y + dy / d * push;
      if (!playerBlocked(nx, ny)) { p.x = nx; p.y = ny; break; }
    }
    flashDmg('-' + dmg, p.x, p.y - 46, '#ff6b6b');
    if (p.hp <= 0 && !G.over) { flash('部隊長失去戰鬥能力', p.x, p.y - 58, '#ff5b6e'); lose('player', '被自爆史萊姆的爆炸波及'); }
  }
  for (const t of G.towers) {
    if (t.hp <= 0 || !blastHits(t) || Math.hypot(t.x - x, t.y - y) > R) continue;
    const defense = sentryDefense(t);
    const dmg = SLIME_BOMB.sentry * dmul * (1 - defense);
    t.hp = Math.max(0, t.hp - dmg); t.hitT = Math.max(t.hitT || 0, .25);
    flashDmg('-' + Math.round(dmg), t.x, t.y - 30, '#ff8f8f');
    if (t.hp <= 0) { t.target = null; sentryStatus(t, '失去戰鬥能力', '#ff5b6e', true, '被自爆史萊姆的爆炸波及'); }
  }
  for (const o of [...G.obstacles]) {
    if (!blastHits(o)) continue;   // 不同樓層的建築炸不到
    if (o.trap) {   // 地雷：被炸到會跟著爆（連鎖）
      if (o.hp > 0 && !(o.fuseT > 0) && (() => { const m = mineCenter(o); return Math.hypot(m.x - x, m.y - y); })() <= R) o.fuseT = .15;
      continue;
    }
    if (typeof oilItem === 'function' && oilItem(o)) {   // 油桶：被炸到會跟著爆（連鎖）
      if (o.hp > 0 && enemyObstacleDistance(e, o) <= R) damageOil(o, SLIME_BOMB.building * mul, 'explosion');
      continue;
    }
    if (!o.playerBuilt || o.isBase || o.hp <= 0 || enemyObstacleDistance(e, o) > R) continue;
    o.hp -= SLIME_BOMB.building * dmul; o.hitT = HIT_DUR;
    if (o.hp <= 0) removeBarrier(o);
  }
  for (const other of G.enemies) {   // 炸到其他怪物（可以引發連鎖爆炸）
    if (other === e || other.dead || other.hp <= 0 || !blastHits(other) || Math.hypot(other.x - x, other.y - y) > R) continue;
    other.hp -= SLIME_BOMB.monster * mul; other.hitT = .16; other.hitColor = '#ffb37a';
    enemyHitReact(other, x, y, true);
  }
  // 畫面：爆閃、雙層衝擊環、火星與黏液四濺
  if (typeof BLAST_FX_VERSION !== 'undefined' && BLAST_FX_VERSION === 2) blastFxV2(x, y, 'slime', { scale: R / BLAST_FX_V2.slime.R, ringColor: '#ffb08a' });   // 特效 V2（js/blast-fx-v2.js）
  else {   // 原本畫法（V1）
  G.effects.push({ fglow: true, x, y: y - 6, r0: 16, r1: R * 1.1, life: .35, life0: .35 });
  G.effects.push({ ring: true, x, y, r: 10, r2: R, life: .4, life0: .4, color: '#ff7b4a' });
  G.effects.push({ ring: true, x, y, r: 6, r2: R * .65, life: .28, life0: .28, color: '#ffe2b8' });
  for (let i = 0; i < 16; i++) {
    const a = Math.random() * Math.PI * 2, sp = 90 + Math.random() * 140;
    G.effects.push({ ember: true, spark: true, x, y: y - 6, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .6 - 30,
      r: 1.5 + Math.random() * 2.5, life: .35 + Math.random() * .3, life0: .65 });
  }
  }
  spawnGoo(x, y, SLIME_VARIANTS.bomber.goo, 14, 1.3);
  addSlimeSplat(x, y, SLIME_VARIANTS.bomber.goo, 30);
  if (typeof rockBurstFx === 'function') rockBurstFx(x, y, 'bomber');   // 炸飛的石礫、灰塵（js/gourd-monkey.js）
  nearbyImpact(x, y, 12, .07);
  if (typeof sfxAt === 'function') { sfxAt('fireImpact', x, y, .8, 'bomber-boom'); sfxAt('smallBoom', x, y, .7, 'bomber-boom2'); }
}

// ---- 死亡表演 ----
// 怪物死掉＋（狙擊槍一槍打死的）屍體往後滑：死掉的動畫照常播，這次新做出來的屍體一邊倒一邊滑（e.deathKick，js/player-attack.js 的 sniperKnock）
function enemyDeathKick(e) {
  const n0 = (G.fxCorpses || []).length;
  if (e.deathKick) e.lastHitHeavy = true;   // 史萊姆：照重擊打死的樣子被打飛（不是原地爆開）
  onEnemyDeath(e);
  if (!e.deathKick || !G.fxCorpses) return;
  for (const c of G.fxCorpses.slice(n0)) {
    if (c.giant) continue;   // 巨物倒下（BOSS）不滑
    c.kick = { ...e.deathKick, who: e };   // who：照這隻怪物在幾樓判斷牆
    if (c.fly) c.vx = 0;   // 被打飛的史萊姆：左右亂飛改成順著子彈方向飛（由 kick 帶著走）
  }
}
// 屍體滑行：一開始最快、慢慢停下；碰到牆就停
function corpseKickStep(c, dt) {
  const k = c.kick, f = Math.max(0, k.t / k.t0), nx = c.x + k.vx * f * dt, ny = c.y + k.vy * f * dt;
  if (onFloorDo(k.who, () => solidBlocksPoint(nx, ny))) { c.kick = null; return; }
  c.x = nx; c.y = ny;
  if ((k.t -= dt) <= 0) c.kick = null;
}
function onEnemyDeath(e) {
  campRaidEnemyDown(e);   // 定時突襲的菁英隊長：一定掉一樣好東西（js/camp-raid.js）
  if (typeof corelessEnemyKilled === 'function') corelessEnemyKilled(e);   // 打完不再補的地圖（例如 F307 的月湖）：記下少了一隻（js/anomalous-core.js）
  if (typeof bestiaryRecordKill === 'function') bestiaryRecordKill(e);   // 怪物圖鑑的消滅次數（js/bestiary.js）
  if (typeof battleKillCredit === 'function') battleKillCredit(e);   // T-Pad 作戰紀錄的戰績：算給最後打中牠的人（js/tpad-battle-log.js）
  trackKillAchievements(e);   // 成就計數（js/achievements.js；「擊倒某一種怪物」用上面圖鑑的消滅次數，所以放在後面）
  if (typeof foodDeathDrop === 'function') foodDeathDrop(e);   // 虱目魚小子、魚頭君：掉魚肚、生魚片（js/food.js）
  if (typeof recordBossBounty === 'function') recordBossBounty(e);   // 討伐 BOSS：回應變中心由艾德林報告特別獎金（js/missions.js）
  if (e.ratKing && typeof ratKingDown === 'function') { ratKingDown(e); return; }   // 花蓮老鼠王被列車撞飛（js/rat-king.js）
  if (e.behavior === 'burrow') { burrowingMouseDeath(e); return; }   // 沉回洞口，取消尚未命中的地底手
  if (e.undying && typeof lifeformBurnAway === 'function') { lifeformBurnAway(e); return; }   // 生命體被燒死：碎塊著火四散（js/lifeform.js）
  if (e.elite && typeof eliteBirdDown === 'function') eliteBirdDown(e);   // 菁英鳥頭人：橫幅提示核心護盾消失（js/elite-bird-head.js）
  if (e.capKing && typeof capKingBigDown === 'function') capKingBigDown(e);   // 大夯吉寶：橫幅提示核心護盾消失（js/elite-cap-king.js）
  if (e.behavior === 'charger') { pushFallCorpse(e); return; }   // 鳥頭大隊長（elite）：巨物倒下（js/bird-head.js 的 isGiantFallBoss 決定哪些 BOSS 用巨物倒下）   // 鳥頭人：倒下變黑（js/bird-head.js），不爆黏液（腎上腺素改成只在後室商店、置物櫃、地上的拾取亮點拿得到）
  if (e.mothBoss && typeof mothBossDown === 'function') mothBossDown(e);   // 人面蝶后：抱著的核心掉在原地（js/moth-boss.js）
  if (e.behavior === 'moth' && typeof mothDeathBurst === 'function') { mothDeathBurst(e); return; }   // 人面蝶：炸出一大團鱗粉，從空中掉下來化成灰（js/human-face-butterfly.js）
  if (e.bigSlime && typeof bigSlimeDown === 'function') { bigSlimeDown(e); return; }   // 大史萊姆：太小包不住核心，分裂成兩隻、核心掉出來（js/big-slime.js；不爆成一般史萊姆的屍體）
  if (e.pearlBoss && typeof pearlBossDown === 'function') pearlBossDown(e);   // 珍珠大童：核心掉在原地、大珍珠碎掉（js/pearl-elder.js）
  if (e.loofahQueen && typeof loofahQueenDown === 'function') loofahQueenDown(e);   // 絲瓜女王：核心留在半空中，要用火燒斷藤蔓（js/loofah-queen.js）
  if (e.bananaEmperor && typeof bananaEmperorDown === 'function') bananaEmperorDown(e);
  if (e.gourdKing && typeof gourdKingDown === 'function') gourdKingDown(e);   // 葫蘆猴王（js/gourd-king.js）   // 金蕉大王（js/banana-emperor.js）
  if (e.behavior === 'shooter') { pushDropCorpse(e); return; }   // 珍珠小童
  if (e.behavior === 'gourd') {   // 葫蘆猴：變黑倒下；葫蘆猴王：巨物倒下（先搖晃、再重重倒下、落地大震動，跟虱目魚王一樣；js/bird-head.js）
    if (e.frames && e.frames.front) { e.lastFrameFile = e.frames.front; e.lastFrameFlip = false; }   // 死在跳起來、壓頂的瞬間：改用站姿圖倒下才不會變形
    pushFallCorpse(e, { giant: !!e.gourdKing }); return;
  }   // 葫蘆猴：不倒下，原地閉眼變黑、碎成灰燼飄散（跟珍珠小童一樣；js/gourd-monkey.js）   // 珍珠小童：掉到地上、珍珠滾出來（js/pearl-kid.js）
  if (e.behavior === 'fishhead' && typeof fishDeathPuddle === 'function') fishDeathPuddle(e);   // 魚頭君：死掉留下一大攤水（js/fish-head.js）
  if (e.behavior === 'milkfish' || e.behavior === 'milkfishSmall' || e.behavior === 'milkfishKing') {   // 虱目魚小子：倒下變黑（跟鳥頭人一樣）；虱目魚王：巨物倒下（王冠跟著倒）
    if (e.forceAttack && e.frames) { e.lastFrameFile = e.frames.front; e.lastFrameFlip = false; }   // 死在撲咬的瞬間：攻擊圖尺寸不同，改用站姿圖倒下才不會變形
    const king = e.behavior === 'milkfishKing';
    pushFallCorpse(e, king ? { giant: true, extra: typeof milkfishKingCorpseCrown === 'function' ? milkfishKingCorpseCrown : null } : {}); return;
  }
  if (e.behavior === 'healer') { if (typeof bananaKingDeath === 'function') bananaKingDeath(e); pushFallCorpse(e); return; }   // 金蕉王：倒下、掉香蕉（js/golden-banana-king.js）
  if (e.behavior === 'boomerang' || e.behavior === 'fishhead' || e.behavior === 'vine' || e.behavior === 'clownfish') { pushFallCorpse(e); return; }   // 比基尼小丑魚也跟絲瓜小姐一樣倒下（js/clownfish.js）   // 魚頭君也倒下   // 夯吉寶：倒下變黑（跟鳥頭人一樣）
  const v = SLIME_VARIANTS[e.variant] || SLIME_VARIANTS.normal;
  const size = e.sizeMul || 1;
  if (e.variant === 'bomber') {   // 自爆型：被打死也會爆（威力較小），不留屍體
    if (!e.exploded) slimeExplode(e, SLIME_BOMB.killedMul);
    return;
  }
  const base = monsterImage(e.sprite || 'images/monster/Monster_Slime.png');
  const heavy = !!e.lastHitHeavy;
  (G.fxCorpses = G.fxCorpses || []).push({
    floor: actorFloor(e),   // 死在幾樓（陸橋上的屍體才不會被橋面蓋住）
    img: tintedSprite(base, e.tint), x: e.x, y: e.y, z: e.slimeLift || 0,
    w: e.drawWidth || 42, h: e.drawHeight || 33, t: 0,
    // 重擊打死：被打飛旋轉再爆開；一般：原地閃白膨脹後爆開
    fly: heavy, vx: heavy ? (Math.random() < .5 ? -1 : 1) * (70 + Math.random() * 50) : 0,
    vz: heavy ? 150 : 0, spin: heavy ? (Math.random() * 2 - 1) * 14 : 0, rot: 0,
    life: heavy ? .5 : .22, goo: v.goo, size,
  });
  if (!heavy) popCorpse(e.x, e.y, v.goo, size);
  // 一般史萊姆死亡不震動（怪一多會頭暈）；只有巨型倒下、且玩家在附近才震
  if (e.variant === 'giant') nearbyImpact(e.x, e.y, 8, .09);
  if (e.variant === 'splitter') {
    for (const side of [-1, 1]) {
      const spec = ACTIVE_MONSTERS.find(m => m.id === e.type) || ACTIVE_MONSTERS[0];
      const mini = createMonster(spec, e.x + side * 8, e.y, 'mini');
      if (enemyBlocked(mini.x, mini.y)) { mini.x = e.x; mini.y = e.y; }
      mini.knockT = .2; mini.knockVX = side * 110; mini.knockVY = (Math.random() * 2 - 1) * 40;
      mini.slimeClock = 0; mini.hitSquashT = .16;
      G.enemies.push(mini);
    }
    flash('分裂！', e.x, e.y - 30, v.goo);
  }
  if (e.variant === 'giant') flash(v.name + ' 倒下！', e.x, e.y - 50, '#e3c8ff');
}
function popCorpse(x, y, color, size) {
  spawnGoo(x, y, color, Math.round(9 * size), size);
  addSlimeSplat(x, y, color, 16 * size);
  G.effects.push({ ring: true, x, y: y + 6, r: 4, r2: 24 * size, life: .22, life0: .22, color });
}
// 黏液滴：往外噴、受重力落地，落地時在地上留下小污漬
function spawnGoo(x, y, color, count, power = 1) {
  G.fxGoo = G.fxGoo || [];
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, sp = (40 + Math.random() * 80) * power;
    G.fxGoo.push({ x, y: y + 8, z: 10, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .5,
      vz: 90 + Math.random() * 110 * power, r: 2 + Math.random() * 2.5, color });
  }
}
// 地上的黏液痕跡：幾秒後慢慢淡掉
function addSlimeSplat(x, y, color, r) {
  G.slimeSplats = G.slimeSplats || [];
  const blobs = [];
  const n = 3 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, d = Math.random() * r * .55;
    blobs.push({ dx: Math.cos(a) * d, dy: Math.sin(a) * d * .55, rr: r * (.35 + Math.random() * .4) });
  }
  G.slimeSplats.push({ x, y: y + 10, floor: floorAtPoint(x, y), color, blobs, t: 7, t0: 7 });
  if (G.slimeSplats.length > 80) G.slimeSplats.shift();
}

// 巨型史萊姆每次落地：地面震動＋塵環
function onGiantLand(e) {
  nearbyImpact(e.x, e.y, 3.5, 0);
  G.effects.push({ ring: true, x: e.x, y: e.y + 12, r: 10, r2: 34, life: .3, life0: .3, color: '#c9b6e8' });
}

// 巨型史萊姆登場：從黑暗處悄悄出現
function updateGiantEvent() {
  if (MAP_SAFE || G.over) return;
  if (!G.cores.some(c => !c.dead)) return;   // 戰鬥已結束（核心都打掉了）
  if (G.nextGiantAt == null) G.nextGiantAt = GIANT_EVENT.first / difficultyOf('spawnRate');
  if (G.battleTime < G.nextGiantAt) return;
  if (G.enemies.some(e => e.variant === 'giant' && !e.dead)) return;   // 上一隻還沒倒就先等
  const cells = darkMonsterSpawnCells();
  if (!cells.length) return;
  const [c, r] = cells[Math.floor(Math.random() * cells.length)];
  const [x, y] = center(c, r);
  const spec = ACTIVE_MONSTERS.find(m => m.id === 'slime');
  if (!spec) return;
  G.enemies.push(createMonster(spec, x, y, 'giant'));
  G.nextGiantAt = G.battleTime + GIANT_EVENT.every / difficultyOf('spawnRate');
}

// ---- 每幀更新（在 update 裡呼叫）----
function updateCombatFeel(dt) {
  G.battleTime = (G.battleTime || 0) + dt;
  updateGiantEvent();
  updateAcidSpit(dt);
  if (G.fxCorpses) {
    for (const c of G.fxCorpses) {
      c.t += dt; c.life -= dt;
      if (c.kick) corpseKickStep(c, dt);   // 狙擊槍一槍打死：屍體往後滑
      if (c.fall) { updateFallCorpse(c); continue; }
      if (c.drop) { updateDropCorpse(c, dt); continue; }
      if (c.fly) {
        c.x += c.vx * dt; c.z += c.vz * dt; c.vz -= 520 * dt; c.rot += c.spin * dt;
        if (c.life <= 0 || c.z < 0) { c.life = 0; popCorpse(c.x, c.y, c.goo, c.size); }
      }
    }
    G.fxCorpses = G.fxCorpses.filter(c => c.life > 0);
  }
  if (G.fxGoo) {
    for (const g of G.fxGoo) {
      g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt; g.vz -= 420 * dt;
      g.vx *= 1 - 1.2 * dt; g.vy *= 1 - 1.2 * dt;
      if (g.z <= 0) { g.dead = true; if (Math.random() < .35) addSlimeSplat(g.x, g.y - 10, g.color, 5 + g.r); }
    }
    G.fxGoo = G.fxGoo.filter(g => !g.dead);
  }
  if (G.slimeSplats) {
    for (const s of G.slimeSplats) s.t -= dt;
    G.slimeSplats = G.slimeSplats.filter(s => s.t > 0);
  }
}

// ---- 繪製 ----
// 地面層（角色腳下）：黏液痕跡＋自爆範圍警示
function drawCombatFeelGround(ctx) {
  drawAcidGround(ctx);   // 吐酸：酸液池、落點警示
  if (typeof drawBigSlimeGround === 'function') drawBigSlimeGround(ctx);   // 大史萊姆震地蓄力的紅圈（js/big-slime.js）
  // （倒下的鳥頭人、珍珠小童的屍體改由 render.js 依位置排序畫，見 drawCorpseSorted）
  if (G.slimeSplats) for (const s of G.slimeSplats) {
    if (fxSkip(s.floor)) continue;   // 另一層的黏液這一輪不畫
    const a = Math.min(1, s.t / 2) * .55;   // 最後 2 秒淡出
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = s.color;
    for (const b of s.blobs) {
      ctx.beginPath(); ctx.ellipse(s.x + b.dx, s.y + b.dy, b.rr, b.rr * .5, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  for (const e of G.enemies) {
    if (!(e.fuseT > 0) || !isLit(e.x, e.y) || fxSkip(actorFloor(e))) continue;
    const p = 1 - e.fuseT / SLIME_BOMB.fuse, R = SLIME_BOMB.radius;
    ctx.save();
    ctx.globalAlpha = .12 + .2 * p; ctx.fillStyle = '#ff3b2a';
    ctx.beginPath(); ctx.ellipse(e.x, e.y + 10, R * p, R * .5 * p, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = .5 + .45 * Math.abs(Math.sin(p * 14)); ctx.strokeStyle = '#ff7b4a'; ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.ellipse(e.x, e.y + 10, R, R * .5, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
}
// 倒下的鳥頭人／珍珠小童屍體：由 render.js 的排序呼叫（跟牆、角色依位置排前後）
function drawCorpseSorted(c) {
  ctx.save(); ctx.imageSmoothingEnabled = false;
  try { if (c.fall) drawFallCorpse(ctx, c); else drawDropCorpse(ctx, c); }
  catch (err) { c.life = 0; console.warn('屍體動畫出錯，已略過', err); }   // 畫不出來就直接移除這具屍體
  finally { ctx.restore(); }
}
// 角色上層：被打飛的屍體與飛濺的黏液
function drawCombatFeelTop(ctx) {
  drawAcidTop(ctx);      // 吐酸：飛行中的酸液球
  if (G.fxCorpses) for (const c of G.fxCorpses) {
    if (c.fall || c.drop || !isLit(c.x, c.y)) continue;   // 倒下的屍體畫在地面層
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (c.fly) {
      ctx.translate(c.x, c.y + 13 - c.z - c.h / 2); ctx.rotate(c.rot);
      ctx.globalAlpha = Math.min(1, c.life / .15);
      if (c.img.width) ctx.drawImage(c.img, -c.w / 2, -c.h / 2, c.w, c.h);
    } else {
      // 閃白＋膨脹後消失
      const p = Math.min(1, c.t / .22), s = 1 + .35 * p;
      ctx.translate(c.x, c.y + 13 - c.z);
      ctx.globalAlpha = 1 - p * .8;
      if (c.img.width) {
        ctx.drawImage(c.img, -c.w * s / 2, -c.h * s, c.w * s, c.h * s);
        const white = flashSprite(c.img, '#ffffff');
        if (white) { ctx.globalAlpha = (1 - p) * .9; ctx.drawImage(white, -c.w * s / 2, -c.h * s, c.w * s, c.h * s); }
      }
    }
    ctx.restore();
  }
  if (G.fxGoo) for (const g of G.fxGoo) {
    ctx.fillStyle = g.color; ctx.globalAlpha = .9;
    ctx.beginPath(); ctx.arc(g.x, g.y - g.z, g.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ============================================================
//  爆擊
// ============================================================
// 爆擊：chance 機率、mul 傷害倍率（哨兵一般攻擊與玩家開槍才會爆擊；大招不會）
const CRIT = { sentry: { chance: .12, mul: 1.8 }, player: { chance: .1, mul: 2 } };
function rollCrit(kind, chance) {   // chance：這一下自己的爆擊率（狙擊槍每級不同）；沒給＝CRIT 裡的
  const c = CRIT[kind] || CRIT.sentry;
  return Math.random() < (chance ?? c.chance) ? c.mul : 0;
}
// 爆擊傷害數字：金色大字＋「爆擊」小標，停留比較久
// byPlayer＝溫特自己開槍打出的爆擊：只有這種才算進成就（隊員的爆擊太常發生，算進去成就太好拿）
function flashCrit(text, x, y, byPlayer = false) {
  if (byPlayer) addStat('crits');   // 成就計數（js/achievements.js 的「打出 N 次爆擊」）
  G.effects.push({ dmg: true, crit: true, text, x, y, vy: -40, life: .95, life0: .95, color: '#ffd84a' });
  G.effects.push({ ring: true, x, y: y + 18, r: 6, r2: 30, life: .25, life0: .25, color: '#ffe27a' });
  if (G.player && Math.hypot(G.player.x - x, G.player.y - y) <= SHAKE_FEEL.range * CELL) addHitstop(.04);
}

// ============================================================
//  吐酸史萊姆：蓄力（地上出現落點警示）→ 吐出拋物線酸液 → 落地留下一灘會傷人的酸液
// ============================================================
// 每幀在 updateEnemyFeel 呼叫；回傳 true 代表正在蓄力或剛吐完，這幀不移動
function updateSpitter(e, dt) {
  e.spitCd = Math.max(0, (e.spitCd || 0) - dt);
  if (e.spitWindT > 0 && e.spitGoal) {   // 蓄力：先壓扁鼓起
    e.spitWindT -= dt;
    const p = 1 - Math.max(0, e.spitWindT) / SLIME_SPIT.windup;
    e.slimeLift = 0; e.slimeScaleX = 1 + .16 * p; e.slimeScaleY = 1 - .2 * p;
    if (e.spitWindT <= 0) launchAcidSpit(e);
    return true;
  }
  if (e.spitRecoverT > 0) {   // 吐完：往上拉長再回彈
    e.spitRecoverT -= dt;
    e.slimeLift = 0; e.slimeScaleX = .86; e.slimeScaleY = 1.2;
    return true;
  }
  if (e.spitCd > 0 || e.stunT > 0 || e.confuseT > 0 || !isLit(e.x, e.y)) return false;   // 在黑暗裡不吐（玩家看不到蓄力就太不公平）
  // 目標：射程內最近的玩家或哨兵
  let best = null, bestD = SLIME_SPIT.range * CELL;
  const consider = o => {
    const d = Math.hypot(o.x - e.x, o.y - e.y);
    if (d >= SLIME_SPIT.minRange * CELL && d <= bestD && hasLineOfSight(e.x, e.y, o.x, o.y)) { best = o; bestD = d; }   // 隔著牆不吐
  };
  if (G.player && G.player.hp > 0) consider(G.player);
  for (const t of G.towers) if (t.hp > 0 && enemyNoticesSentry(e, t)) consider(t);   // 吐酸也不會瞄準沒惹牠的阿瓦倫
  if (!best) return false;
  e.spitWindT = SLIME_SPIT.windup;
  e.spitGoal = { x: best.x, y: best.y + 6 };   // 鎖定蓄力開始當下的位置，看到警示就能閃開
  e.playerWindupT = 0; e.playerPounceGoal = null;
  return true;
}
function launchAcidSpit(e) {
  const g = e.spitGoal; e.spitGoal = null;
  const d = Math.hypot(g.x - e.x, g.y - e.y);
  (G.acidShots = G.acidShots || []).push({
    x0: e.x, y0: e.y - 8, x1: g.x, y1: g.y, t: 0, floor: actorFloor(e),   // floor：吐酸的史萊姆在幾樓，酸液就落在那層
    dur: Math.max(.4, Math.min(.9, d / (SLIME_SPIT.flySpeed * CELL))), h: 34 + d * .18, trailT: 0,
  });
  e.spitCd = SLIME_SPIT.cooldown; e.spitRecoverT = .22;
  if (typeof sfxAt === 'function') sfxAt('knock2', e.x, e.y, .35, 'spitter');
}
function updateAcidSpit(dt) {
  if (G.acidShots) {
    for (const s of G.acidShots) {
      s.t += dt;
      s.trailT -= dt;
      if (s.trailT <= 0 && s.t < s.dur) {   // 飛行中滴落的小酸滴
        s.trailT = .05;
        const [x, y, z] = acidShotPos(s);
        (G.fxGoo = G.fxGoo || []).push({ x, y: y + 8, z: z + 2, vx: (Math.random() * 2 - 1) * 15, vy: 0, vz: -10, r: 1.5 + Math.random(), color: SLIME_VARIANTS.spitter.goo });
      }
      if (s.t >= s.dur) { s.done = true; withBlastFloor(s.floor, () => addSpitPool(s.x1, s.y1)); }
    }
    G.acidShots = G.acidShots.filter(s => !s.done);
  }
  if (G.spitPools) {
    const P = SLIME_SPIT.pool, am = difficultyDmgMul(false);   // am：酸液傷害 × 難度的怪物攻擊力（js/monster-data.js）
    for (const pool of G.spitPools) {
      pool.t -= dt;
      if (pool.t <= 0) continue;
      const inPool = o => { const dx = o.x - pool.x, dy = (o.y - pool.y) / .6; return dx * dx + dy * dy <= pool.r * pool.r; };
      const p = G.player;
      if (p && p.hp > 0 && fieldHits(pool.floor, p) && inPool(p)) {
        p.hp = Math.max(0, p.hp - (typeof equipPlayerDamage === 'function' ? equipPlayerDamage(P.playerDps * am * dt * (typeof equipAcidMul === 'function' ? equipAcidMul() : 1)) : P.playerDps * am * dt));   // 防毒面具也減少酸液傷害
        p.hitT = Math.max(p.hitT || 0, .15); G.damageVignetteT = Math.max(G.damageVignetteT || 0, .25);
        p.acidTick = (p.acidTick || 0) - dt;
        if (p.acidTick <= 0) { p.acidTick = .5; flashDmg('-' + Math.round(P.playerDps * am * .5), p.x, p.y - 46, '#d4e04a'); playPlayerHit(.55, true); }   // 踩在吐酸史萊姆的酸液裡：每次燙傷小聲響一下
        if (p.hp <= 0 && !G.over) { flash('部隊長失去戰鬥能力', p.x, p.y - 58, '#ff5b6e'); lose('player', '踩進吐酸史萊姆的酸液'); }
      }
      for (const t of G.towers) {
        if (t.hp <= 0 || !fieldHits(pool.floor, t) || !inPool(t)) continue;
        const def = sentryDefense(t);
        t.hp = Math.max(0, t.hp - P.sentryDps * am * (1 - def) * dt * (typeof squadAcidMul === 'function' ? squadAcidMul(t) : 1));   // 隊員戴防毒面具也減傷（js/equipment.js）
        t.hitT = Math.max(t.hitT || 0, .12); t.hitColor = '#d4e04a';
        if (t.hp <= 0) { t.target = null; sentryStatus(t, '失去戰鬥能力', '#ff5b6e', true, '踩進吐酸史萊姆的酸液'); }
      }
      pool.fizzT -= dt;   // 冒泡
      if (pool.fizzT <= 0) {
        pool.fizzT = .12 + Math.random() * .15;
        const a = Math.random() * Math.PI * 2, rr = Math.random() * pool.r * .8;
        pool.bubbles.push({ x: Math.cos(a) * rr, y: Math.sin(a) * rr * .6, t: 0, life: .5 + Math.random() * .4, r: 1.5 + Math.random() * 2.5 });
      }
      for (const b of pool.bubbles) b.t += dt;
      pool.bubbles = pool.bubbles.filter(b => b.t < b.life);
    }
    G.spitPools = G.spitPools.filter(pool => pool.t > 0);
  }
}
function acidShotPos(s) {
  const p = Math.min(1, s.t / s.dur);
  return [s.x0 + (s.x1 - s.x0) * p, s.y0 + (s.y1 - s.y0) * p, 4 * s.h * p * (1 - p)];
}
function addSpitPool(x, y) {
  const P = SLIME_SPIT.pool, r = P.radius * CELL;
  (G.spitPools = G.spitPools || []).push({ x, y, floor: floorAtPoint(x, y), r, t: P.life, t0: P.life, shape: scorchShape(r, 18), bubbles: [], fizzT: 0 });
  spawnGoo(x, y - 8, SLIME_VARIANTS.spitter.goo, 8, .9);
  G.effects.push({ ring: true, x, y, r: 4, r2: r * 1.1, life: .25, life0: .25, color: '#e6f06a' });
  if (typeof mfxOn === 'function' && mfxOn('acid')) acidSpitLandV2(x, y);   // V2：黃綠色液體皇冠、拋出去的酸液（js/misc-fx-v2.js）
  if (typeof sfxAt === 'function') sfxAt('corrosionImpact', x, y, .45, 'spitter-land');
}
// 地面層：酸液池＋落點警示（蓄力中、飛行中）
function drawAcidGround(ctx) {
  if (G.spitPools) for (const pool of G.spitPools) {
    if (fxSkip(pool.floor)) continue;   // 另一層的酸液這一輪不畫
    const a = Math.min(1, (pool.t0 - pool.t) / .2, pool.t / 1);   // 0.2 秒擴散開、最後 1 秒淡掉
    const grow = Math.min(1, (pool.t0 - pool.t) / .2);
    ctx.save(); ctx.translate(pool.x, pool.y); ctx.scale(1, .6);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, pool.r);
    g.addColorStop(0, `rgba(196,220,60,${(.75 * a).toFixed(3)})`);
    g.addColorStop(.7, `rgba(140,175,30,${(.6 * a).toFixed(3)})`);
    g.addColorStop(1, `rgba(90,120,20,${(.45 * a).toFixed(3)})`);
    ctx.fillStyle = g; scorchPath(ctx, pool.shape, .4 + .6 * grow); ctx.fill();
    ctx.globalAlpha = .5 * a; ctx.strokeStyle = '#f0ff8a'; ctx.lineWidth = 1.5;   // 亮綠邊緣，提醒會受傷
    scorchPath(ctx, pool.shape, .4 + .6 * grow); ctx.stroke();
    for (const b of pool.bubbles) {   // 泡泡：長大後破掉
      const k = b.t / b.life;
      ctx.globalAlpha = a * (k < .8 ? .85 : (1 - k) * 4);
      ctx.strokeStyle = '#f4ffa0'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(b.x, b.y / .6, b.r * (.4 + k), 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }
  const warn = (x, y, k) => {   // 落點警示：黃綠色虛線圈，越接近落地越滿
    const R = SLIME_SPIT.pool.radius * CELL;
    ctx.save();
    ctx.globalAlpha = .15 + .2 * k; ctx.fillStyle = '#c8e040';
    ctx.beginPath(); ctx.ellipse(x, y, R * k, R * .6 * k, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = .7; ctx.strokeStyle = '#e6f06a'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.ellipse(x, y, R, R * .6, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  };
  for (const e of G.enemies) if (e.spitWindT > 0 && e.spitGoal && isLit(e.x, e.y)) warn(e.spitGoal.x, e.spitGoal.y, .4 * (1 - e.spitWindT / SLIME_SPIT.windup));
  if (G.acidShots) for (const s of G.acidShots) if (!fxSkip(s.floor)) warn(s.x1, s.y1, .4 + .6 * Math.min(1, s.t / s.dur));   // 只在落點那一層畫警示
}
// 角色上層：飛行中的酸液球（地上有影子）
function drawAcidTop(ctx) {
  if (!G.acidShots) return;
  for (const s of G.acidShots) {
    const [x, y, z] = acidShotPos(s);
    ctx.save();
    ctx.globalAlpha = .3; ctx.fillStyle = '#0a1005';
    ctx.beginPath(); ctx.ellipse(x, y + 8, 6, 2.5, 0, 0, Math.PI * 2); ctx.fill();
    const by = y - z;
    if (typeof mfxOn === 'function' && mfxOn('acid')) { drawAcidShotV2(ctx, s, x, by); ctx.restore(); continue; }   // V2：會晃動變形、有反光的酸液球（js/misc-fx-v2.js）
    const g = ctx.createRadialGradient(x - 1.5, by - 1.5, 0, x, by, 9);
    g.addColorStop(0, 'rgba(250,255,190,1)'); g.addColorStop(.45, 'rgba(210,230,70,.95)'); g.addColorStop(1, 'rgba(150,190,30,0)');
    ctx.globalAlpha = 1; ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, by, 9, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

// ---- 受傷後的短暫無敵（溫特和隊友共用）----
// 被怪物「直接打中」（近戰、丟帽子、噴珍珠、水柱、砸地、藤蔓、咬人…）之後 HURT_GRACE 秒內，其他怪物的直接攻擊都不扣血（不閃爍，看不出來）。
// 爆炸（自爆史萊姆、油桶、地雷、粉塵爆炸、魚卵）和持續傷害（腐蝕、火、消化）不算，照舊扣。
const HURT_GRACE = 0.4;
// 回傳 true＝還在無敵中、這一下不算；false＝可以扣血，並從現在開始無敵（各怪物的攻擊在扣血前呼叫）
function hurtGraceBlocked(o) {
  if (!o) return false;
  if ((o.hurtGraceT || 0) > 0) return true;
  o.hurtGraceT = HURT_GRACE;
  return false;
}
function updateHurtGrace(dt) {   // game.js 的 update 呼叫
  if (!G) return;
  for (const o of [G.player, ...(G.towers || [])]) if (o && o.hurtGraceT > 0) o.hurtGraceT = Math.max(0, o.hurtGraceT - dt);
  if (G.player && G.player.reviveShieldT > 0) G.player.reviveShieldT = Math.max(0, G.player.reviveShieldT - dt);   // 寶寶／簡單難度復活後的無敵（js/difficulty.js）
}
