/* ===== 攻擊特效 =====
   從 game.js 拆出來的「看得到、聽得到」的攻擊表演：
   - 打擊感：畫面震動、命中頓格、彈出傷害數字
   - 疏導光環、大招蓄力與衝擊波
   - 各能力的命中特效：火焰、雷電、近戰揮砍、腐蝕（含地上焦痕與黑霧）、槍擊
   - 攻擊閃光：槍口火光、火焰、雷擊、腐蝕、核心摧毀會短暫照亮黑暗（LIGHT_FLASH）
   - spawnAttackVisual：依哨兵能力挑選要播哪一種特效＋音效
   只負責「產生特效」；特效每幀的移動在 game.js 的 update()，畫出來在 draw()。
   必須在 game.js 之前載入。
*/
// ---- 打擊感：畫面震動、命中頓格、彈出傷害數字 ----
let shakeAmt = 0, hitstop = 0;
// ---- 攻擊閃光：在黑暗中短暫照亮周圍（只影響畫面，不影響遊戲的「亮處」判定）----
// r：光圈半徑（像素）；life：持續秒數；power：最亮時的亮度 0～1；color：附帶的色光 [紅,綠,藍]
const LIGHT_FLASH = {
  muzzle:    { r: 110, life: .09, power: .75, color: [255, 214, 140] },   // 槍口火光
  flame:     { r: 170, life: .40, power: .85, color: [255, 140, 60] },    // 希奧妮 火焰
  lightning: { r: 300, life: .22, power: 1,   color: [190, 225, 255] },   // 安柏 雷擊（最大、最亮）
  corrosion: { r: 60,  life: .45, power: .23, color: [170, 90, 230] },    // 阿瓦倫 腐蝕（暗紫、微光）
  core:      { r: 420, life: 1.1, power: 1,   color: [220, 160, 255] },   // 異質核心被摧毀
  explosion: { r: 380, life: .6,  power: 1,   color: [255, 170, 80] },    // 油桶爆炸
  soothe:    { r: 150, life: .70, power: .55, color: [140, 220, 160] },   // 疏導（顏色跟著施術者）
  heal:      { r: 260, life: 1.0, power: .4,  color: [110, 255, 130] },   // 金蕉王補血（綠光，js/golden-banana-king.js）
};
const LIGHT_FLASH_MAX = 14;   // 同時最多幾個閃光（太多會拖慢畫面；超過就擠掉最快熄的）
function addLightFlash(kind, x, y, scale = 1, color) {
  if (!G || typeof LIGHT === 'undefined' || !LIGHT.enabled) return;
  const spec = LIGHT_FLASH[kind];
  if (!spec) return;
  const list = G.lightFlashes || (G.lightFlashes = []);
  if (list.length >= LIGHT_FLASH_MAX) {
    let weakest = 0;
    for (let i = 1; i < list.length; i++) if (list[i].life < list[weakest].life) weakest = i;
    list.splice(weakest, 1);
  }
  list.push({ x, y, r: spec.r * scale, life: spec.life, life0: spec.life, power: spec.power, color: color || spec.color });
}
function updateLightFlashes(dt) {
  if (!G.lightFlashes || !G.lightFlashes.length) return;
  for (const f of G.lightFlashes) f.life -= dt;
  G.lightFlashes = G.lightFlashes.filter(f => f.life > 0);
}

function addShake(a) { shakeAmt = Math.min(16, Math.max(shakeAmt, a)); }
function addHitstop(t) { hitstop = Math.min(0.09, Math.max(hitstop, t)); }
// 傷害數字：短時間內打在同一處（同一隻怪）、同顏色的數字會合併成總和，畫面才不會滿天飛。
// time＝多少秒內的命中算同一串；dist＝距離多近算同一處（像素）
const DMG_MERGE = { time: .35, dist: 26 };
function flashDmg(text, x, y, color, opts) {
  color = color || '#fff';
  const size = (opts && opts.size) || 1;   // size：數字放大幾倍（狙擊槍）
  const small = !!(opts && opts.small);   // small：燒傷這類持續傷害，用小字、比較淡
  if (/^-?\d+(?:\.\d+)?$/.test(String(text))) text = String(Math.round(Number(text)));
  const m = /^-(\d+)$/.exec(text);
  if (m) {
    const n = +m[1];
    for (const f of G.effects) {
      if (!f.dmg || f.crit || f.sum == null || f.small !== small || f.color !== color) continue;
      if (f.life0 - f.life > DMG_MERGE.time) continue;
      if (Math.abs(f.x - x) > DMG_MERGE.dist || Math.abs(f.y0 - y) > DMG_MERGE.dist) continue;
      f.sum += n; f.text = '-' + f.sum;   // 累加，並重新彈一下
      f.x = x; f.y = f.y0 = y; f.life = f.life0; f.size = Math.max(f.size || 1, size);
      return;
    }
    G.effects.push({ dmg: true, text, sum: n, x, y, y0: y, vy: -34, life: .7, life0: .7, color, small, size });
    return;
  }
  G.effects.push({ dmg: true, text, x, y, vy: -34, life: .7, life0: .7, color, small });
}

// ---- 開槍手感：彈殼、準星命中標記、怪物被吸引的「！」（開槍不震畫面，避免頭暈）----
// hitMarkTime＝命中標記顯示秒數
const GUN_FEEL = { hitMarkTime: .15 };
const ENEMY_ALERT_TIME = .9;   // 怪物頭上「！」顯示秒數
function spawnShellCasing(x, y, angle) {   // 往槍身側後方拋出一顆彈殼
  const side = Math.cos(angle) >= 0 ? -1 : 1;
  const a = angle + Math.PI + side * (.9 + Math.random() * .5), sp = 35 + Math.random() * 30;
  G.effects.push({ shell: true, x, y, z: 8, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .5, vz: 70 + Math.random() * 40,
    rot: Math.random() * Math.PI, spin: (Math.random() * 2 - 1) * 20, life: 1.3, life0: 1.3 });
}
// 準心旁的進度圈（狙擊槍；槍的 feel.ring＝半徑，0＝不畫）：拉槍機、裝填、換槍時慢慢轉滿，滿了亮一下＝可以開槍
const shotRing = { left: 0, total: 0, readyAt: -Infinity };
const SHOT_RING_READY = .18;   // 轉滿後亮幾秒
function drawShotRing() {
  const p = G.player, r = gunFeel().ring;
  if (!(r > 0) || !p || !(p.hp > 0) || !aimClient || !cv.classList.contains('cursor-crosshair')) { shotRing.left = 0; return; }
  const left = Math.max(0, p.atkCd || 0, playerWeapon(p).id === 'pistol' ? p.reloadT || 0 : 0), now = performance.now();   // 特殊子彈不用等裝填
  if (left > shotRing.left + .001) shotRing.total = left;   // 又開了一槍（或開始裝填）：從頭轉
  if (left <= 0 && shotRing.left > 0) shotRing.readyAt = now;
  shotRing.left = left;
  const ready = 1 - (now - shotRing.readyAt) / 1000 / SHOT_RING_READY;
  if (left <= 0 && ready <= 0) return;
  const { x, y } = clientToWorld(aimClient.x, aimClient.y), k = left > 0 ? 1 - left / shotRing.total : 1, R = r / VIEW_SCALE, top = -Math.PI / 2;
  ctx.save(); ctx.lineCap = 'round';
  ctx.globalAlpha = left > 0 ? .55 : ready; ctx.lineWidth = 3.4; ctx.strokeStyle = 'rgba(0,0,0,.75)';
  ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = left > 0 ? .95 : ready; ctx.lineWidth = left > 0 ? 1.8 : 2.4; ctx.strokeStyle = left > 0 ? '#ffd479' : '#ffffff';
  ctx.beginPath(); ctx.arc(x, y, R, top, top + Math.PI * 2 * k); ctx.stroke();
  ctx.restore();
}
// 狙擊槍的瞄準雷射：從槍口到準心拉一條細細的紅線，看得出子彈會往哪裡飛（只有拿狙擊槍、游標是準心時畫）
const SNIPER_LASER = { on: false, color: '255,40,40', alpha: .7, glow: .18, width: 1, glowWidth: 3, gap: 4 };   // on：要不要畫（2026-12-18 先關掉，改 true 就會出現）；width、glowWidth、gap 是螢幕像素；gap＝線停在準心前幾像素
function drawSniperLaser() {
  const p = G.player, L = SNIPER_LASER;
  if (!L.on || !p || !(p.hp > 0) || !aimClient || playerGun().gun !== 'sniper' || !cv.classList.contains('cursor-crosshair')) return;
  const aim = clientToWorld(aimClient.x, aimClient.y), ang = Math.atan2(aim.y - p.y, aim.x - p.x), m = gunMuzzleAt(p, ang);
  const len = Math.hypot(aim.x - m.x, aim.y - m.y) - L.gap / VIEW_SCALE;
  if (len <= 0) return;
  const a = Math.atan2(aim.y - m.y, aim.x - m.x), ex = m.x + Math.cos(a) * len, ey = m.y + Math.sin(a) * len;
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = `rgba(${L.color},${L.glow})`; ctx.lineWidth = L.glowWidth / VIEW_SCALE;
  ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(ex, ey); ctx.stroke();
  ctx.strokeStyle = `rgba(${L.color},${L.alpha})`; ctx.lineWidth = L.width / VIEW_SCALE;
  ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(ex, ey); ctx.stroke();
  ctx.restore();
}
function markHit(crit) { G.hitMarker = { at: performance.now(), crit: !!crit }; }
function drawHitMarker() {
  const m = G.hitMarker;
  if (!m || !aimClient) return;
  const age = (performance.now() - m.at) / 1000;
  if (age > GUN_FEEL.hitMarkTime) return;
  const { x, y } = clientToWorld(aimClient.x, aimClient.y);
  const p = 1 - age / GUN_FEEL.hitMarkTime, gap = 4 + (1 - p) * 3, len = m.crit ? 8 : 6;
  ctx.save(); ctx.lineCap = 'round'; ctx.globalAlpha = p;
  for (const [w, color] of [[m.crit ? 4.5 : 4, 'rgba(0,0,0,.7)'], [m.crit ? 2.5 : 2, m.crit ? '#ffd84a' : '#ffffff']]) {
    ctx.lineWidth = w; ctx.strokeStyle = color; ctx.beginPath();
    for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      ctx.moveTo(x + sx * gap, y + sy * gap); ctx.lineTo(x + sx * (gap + len), y + sy * (gap + len));
    }
    ctx.stroke();
  }
  ctx.restore();
}
// 疏導特效：柔和光環＋上升的療癒光點，顏色依施術者（溫特藍／艾德林草綠／克莉思白）
const SOOTHE_COLORS = { winter: [96, 170, 255], eldrin: [128, 222, 112], chris: [238, 246, 255] };
// 疏導期間身邊飄的小光點（比上面的疏導色更鮮豔）：溫特＝亮藍、艾德林＝亮綠、克莉思＝亮白
const SOOTHE_MOTE_COLORS = { winter: [0, 115, 255], eldrin: [10, 255, 55], chris: [255, 255, 255] };
// 上面沒寫的嚮導（例如塔納）：疏導顏色用角色資料頁的「特效顏色」（data/characters.js 的 combat.color）；光點用更鮮豔的同色
const hexRgb = h => { const m = /^#?([0-9a-f]{6})$/i.exec(String(h || '')); const n = m ? parseInt(m[1], 16) : 0xffffff; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
for (const [id, spec] of Object.entries(typeof TYPES !== 'undefined' ? TYPES : {})) {
  if (!spec.guide || SOOTHE_COLORS[id]) continue;
  const col = hexRgb(spec.color), mid = (col[0] + col[1] + col[2]) / 3;
  SOOTHE_COLORS[id] = col; SOOTHE_MOTE_COLORS[id] = col.map(v => Math.max(0, Math.min(255, Math.round(mid + (v - mid) * 1.6))));
}
const SOOTHE_MOTES = { perSec: 14, rise: [14, 30], life: [1, 1.6], size: [1.44, 2.72] };   // 每秒幾顆、往上飄的速度、飄幾秒、大小
// 在這些人身邊冒出光點（每幀呼叫）；holder 用來記累積的數量（溫特用一個物件，嚮導用自己）
function spawnSootheMotes(who, col, dt, holder) {
  holder.moteAcc = (holder.moteAcc || 0) + dt * SOOTHE_MOTES.perSec;
  const rnd = ([a, b]) => a + Math.random() * (b - a), list = who.filter(Boolean);
  while (holder.moteAcc >= 1 && list.length) {
    holder.moteAcc -= 1;
    const o = list[Math.floor(Math.random() * list.length)], L = rnd(SOOTHE_MOTES.life);
    G.effects.push({ mote: true, vivid: true, x: o.x + (Math.random() * 2 - 1) * 16, y: o.y - 4 - Math.random() * 30, vx: (Math.random() * 2 - 1) * 5, vy: -rnd(SOOTHE_MOTES.rise),
      r: rnd(SOOTHE_MOTES.size), seed: Math.random() * 99, wob: 4 + Math.random() * 6, life: L, life0: L, col });
  }
}

const ULT_CHARGE_COLOR = { theonie: '#ff8a3a', amber: '#aee9ff', avaren: '#b060ff', red: '#bfe0ff', luther: '#ffd0d5' };   // 沒寫的（柯林）：用角色的特效顏色
function spawnChargeFx(x, y, color) {   // 大招蓄力telegraph：收束的光圈＋漸亮的核心
  G.effects.push({ charge: true, x, y, color, life: ULT_SWING.impact, life0: ULT_SWING.impact });
}
function spawnUltShockwave(x, y, r, color) {   // 近戰大招：大範圍衝擊波（雙圈擴張＋四濺）
  if (typeof MELEE_FX_VERSION !== 'undefined' && MELEE_FX_VERSION === 2) { meleeV2Shockwave(x, y, r, color); return; }   // 近戰 V2：貼地雙圈、灰塵、裂紋光（js/melee-fx-v2.js）
  G.effects.push({ ring: true, x, y, r: 10, r2: r, life: .38, life0: .38, color });
  G.effects.push({ ring: true, x, y, r: 5, r2: r * 0.65, life: .26, life0: .26, color });
  for (let i = 0; i < 16; i++) {
    const a = Math.random() * Math.PI * 2, sp = 70 + Math.random() * 130;
    G.effects.push({ particle: true, kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      r: 2 + Math.random() * 2.6, life: .2 + Math.random() * .22, life0: .42, color });
  }
}
function spawnSootheEffect(x, y, color, follow) {
  const col = color || SOOTHE_COLORS.winter;
  if (follow) { follow.lastSootheColor = col; follow.lastSootheAt = performance.now(); }   // 記下誰疏導的（暴走恢復時用同色吹散黑霧）
  // 疏導成功的光圈波紋：用更鮮豔的顏色（跟疏導期間的光點同一套，SOOTHE_MOTE_COLORS）
  const key = Object.keys(SOOTHE_COLORS).find(k => SOOTHE_COLORS[k] === col), vivid = key && SOOTHE_MOTE_COLORS[key];
  G.effects.push({ sootheGlow: true, vivid: !!vivid, x, y, r0: 10, r1: 52, life: 1.5, life0: 1.5, col: vivid || col, follow, foy: y - (follow ? follow.y : y) });   // 大、久、明顯；可跟隨哨兵
  for (let i = 0; i < 14; i++) {
    const a = -Math.PI / 2 + (Math.random() * 2 - 1) * 1.0, sp = 16 + Math.random() * 30, L = 1.0 + Math.random() * .8;
    G.effects.push({ mote: true, x: x + (Math.random() * 2 - 1) * 18, y: y + (Math.random() * 2 - 1) * 11,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 2.2 + Math.random() * 2.8, seed: Math.random() * 99, wob: 5 + Math.random() * 7, life: L, life0: L, col });
  }
  if (typeof SOOTHE_FX_VERSION !== 'undefined' && SOOTHE_FX_VERSION === 2) sootheV2Bless(x, y, vivid || col, follow);   // 疏導 V2：光柱、螺旋光帶、星光、頭上光暈（js/soothe-fx-v2.js）
}
// ---- 疏導表演（嚮導施放疏導＝大招等級的演出）----
// 施術者腳下展開法陣 → 光波擴散到疏導範圍 → 隊友身上的光環與療癒光點（spawnSootheEffect）。
// radius＝光波擴到多遠（像素，0＝不放光波）
// dur：腳下法陣留多久（秒；沒給＝1.1 秒）。溫特疏導時會給整段進度條的時間，法陣一直轉到疏導結束
function spawnSootheCast(caster, col, radius, dur = 1.1) {
  if (!caster) return null;
  const sigil = { sootheSigil: true, follow: caster, floor: actorFloor(caster), col, life: dur, life0: dur, spin: Math.random() * Math.PI };
  G.effects.push(sigil);
  if (radius > 0) G.effects.push({ sootheWave: true, x: caster.x, y: caster.y, r: radius, col, life: .7, life0: .7 });
  addLightFlash('soothe', caster.x, caster.y - 10, 1, col);
  if (typeof SOOTHE_FX_VERSION !== 'undefined' && SOOTHE_FX_VERSION === 2) sootheV2Cast(caster, col, radius, dur);   // 疏導 V2：法陣光柱、波前星光（js/soothe-fx-v2.js）
  return sigil;
}

// 火焰命中特效：程式即時繪製（取代 PNG 序列圖）。畫成一叢會扭動竄升的火舌。
function drawFlameShape(ctx, cx, baseY, h, w, tipSway, color) {   // 尖端向上的水滴狀火舌
  const tipX = cx + tipSway, tipY = baseY - h;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, baseY);
  ctx.quadraticCurveTo(cx - w * 0.62, baseY - h * 0.5, tipX, tipY);   // 左側鼓出→尖端
  ctx.quadraticCurveTo(cx + w * 0.62, baseY - h * 0.5, cx + w / 2, baseY);   // 尖端→右側落下
  ctx.quadraticCurveTo(cx, baseY + h * 0.08, cx - w / 2, baseY);      // 圓底
  ctx.closePath();
  ctx.fill();
}
// 雷電命中特效：從上方劈下的鋸齒閃電（帶分岔）＋青白爆閃＋電火花。
function makeBolt(x0, y0, x1, y1, segs, jit) {
  const pts = [[x0, y0]];
  for (let i = 1; i < segs; i++) {
    const t = i / segs, bx = x0 + (x1 - x0) * t, by = y0 + (y1 - y0) * t, j = jit * (1 - t * 0.6);
    pts.push([bx + (Math.random() * 2 - 1) * j, by + (Math.random() * 2 - 1) * j * 0.4]);
  }
  pts.push([x1, y1]);
  return pts;
}
function spawnLightningBolt(x, y, scale = 1) {
  addLightFlash('lightning', x, y, scale);
  if (typeof LIGHTNING_FX_VERSION !== 'undefined' && LIGHTNING_FX_VERSION === 2) { lightningV2(x, y, scale); return; }   // 雷電 V2（js/lightning-fx-v2.js）；下面是原本畫法（V1）
  const top = y - (95 + Math.random() * 30) * scale;
  const main = makeBolt(x + (Math.random() * 2 - 1) * 10 * scale, top, x, y, 8, 16 * scale);
  const branches = [];
  for (let b = 0; b < 2 + (scale > 1.5 ? 2 : 0); b++) {   // 大招多幾條分岔
    const i = 2 + Math.floor(Math.random() * (main.length - 4));
    const [bx, by] = main[i];
    branches.push(makeBolt(bx, by, bx + (Math.random() * 2 - 1) * 34 * scale, by + (10 + Math.random() * 22) * scale, 4, 12 * scale));
  }
  G.effects.push({ bolt: true, x, y, main, branches, lw: scale, life: .26, life0: .26 });
  G.effects.push({ ring: true, x, y, r: 5, r2: 30 * scale, life: .2, life0: .2, color: '#bfefff' });   // 命中閃光環
  for (let i = 0; i < Math.round(7 * scale); i++) {                                            // 電火花四濺
    const a = Math.random() * Math.PI * 2, sp = (40 + Math.random() * 80) * scale;
    G.effects.push({ particle: true, kind: 'lightning', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 10,
      r: (2 + Math.random() * 3) * scale, life: .2 + Math.random() * .18, life0: .38, color: '#cbf2ff' });
  }
}
// 近戰命中特效：揮砍弧光（月牙斬）＋迸擊火花。
const SLASH_PALETTES = {
  blue:   { after: '#3f8bff', outer: '#4a9cff', glow: '#6ab4ff', core: '#eef8ff', edge: '#ffffff' },
  purple: { after: '#8a3fff', outer: '#a860ff', glow: '#c77bff', core: '#f1e2ff', edge: '#ffffff' },
  dark:   { after: '#3a0a14', outer: '#7a1428', glow: '#ff2d4a', core: '#ffd3da', edge: '#ffffff' },   // 生命體：暗紅黑
};
function spawnMeleeSlash(x, y, angle, heavy, pal, style) {   // style：角色種類（colyn／red／luther），近戰 V2 用來分不同揮法
  if (typeof MELEE_FX_VERSION !== 'undefined' && MELEE_FX_VERSION === 2) { meleeV2Slash(x, y, angle, heavy, pal, style); return; }   // 近戰 V2（js/melee-fx-v2.js）；下面是原本畫法（V1）
  G.effects.push({ slash: true, x, y, angle, heavy, pal: SLASH_PALETTES[pal] || SLASH_PALETTES.blue, life: heavy ? .26 : .2, life0: heavy ? .26 : .2 });
}
function spawnMeleeImpact(x, y, heavy, style) {
  if (typeof MELEE_FX_VERSION !== 'undefined' && MELEE_FX_VERSION === 2) { meleeV2Impact(x, y, heavy, style); return; }   // 近戰 V2：星芒＋拉長的火花，重擊加衝擊環和灰塵（js/melee-fx-v2.js）
  G.effects.push({ ring: true, x, y, r: 5, r2: heavy ? 34 : 26, life: .2, life0: .2, color: '#dceaff' });
  for (let i = 0; i < (heavy ? 12 : 8); i++) {
    const a = Math.random() * Math.PI * 2, sp = 90 + Math.random() * 110;
    G.effects.push({ particle: true, kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      r: 2 + Math.random() * 2.6, life: .18 + Math.random() * .14, life0: .32, color: '#eaf4ff' });
  }
}
// 一團扭曲、濃稠的紫黑霧：由多個不規則裂片組成，會很緩慢地churn扭動；大片、停留久。
function pushCorrosionMist(x, y, vx, vy) {
  const nl = 4 + Math.floor(Math.random() * 4), lobes = [];   // 4~7 片，更不規則
  for (let j = 0; j < nl; j++) lobes.push({
    ox: (Math.random() * 2 - 1) * 16, oy: (Math.random() * 2 - 1) * 16,
    rr: 8 + Math.random() * 9, ph: Math.random() * 6.28, wob: 2 + Math.random() * 4,
    ang: Math.random() * 6.28, sx: 1.1 + Math.random() * 1.2, sy: 0.5 + Math.random() * 0.4   // 拉長的捲鬚
  });
  const L = 1.6 + Math.random() * 1.1;   // 停留更久
  G.effects.push({ cmist: true, x, y, vx, vy, r0: 0.8, rMax: 1.7, lobes, spin: (Math.random() * 2 - 1) * 0.3, life: L, life0: L });
}
// 地上焦痕：腐蝕（阿瓦倫）、火焰（希奧妮）、雷電（安柏）三種樣式，只是畫面效果。
// 腐蝕焦痕在扣血期間透出紫光；火焰／雷電焦痕剛落下時有一小段餘熱發光，之後只剩焦黑，時間到慢慢淡掉。
// life：留在地上幾秒；fade：最後幾秒淡出；size：外觀大小倍率（不影響扣血範圍）
// cracks：主裂紋條數；rays：雷擊放射狀焦紋條數；heat：剛落下時餘熱發光的秒數
// halo／c0～c2／crack／fleck：外圈、主體（中心→邊緣）、裂紋、碎屑顏色；glow：發光顏色
const SCORCH = {
  max: 80,   // 地上同時最多幾個焦痕（超過就先移除最舊的）
  styles: {
    corrosion: { life: 14, fade: 3, size: .8, cracks: 7, halo: '#2b1236',
                 c0: [10, 4, 14], c1: [24, 10, 32], c2: [58, 26, 74], crack: '#07020a', fleck: '#1a0b22', glow: [155, 79, 208] },
    flame:     { life: 5, fade: 1.5, size: 1, cracks: 3, heat: 1.2, halo: '#3a2619',
                 c0: [8, 6, 5], c1: [24, 15, 10], c2: [62, 38, 22], crack: '#050302', fleck: '#18100b', glow: [255, 122, 42] },
    lightning: { life: 5, fade: 1.5, size: 1, cracks: 0, rays: 8, heat: .45, halo: '#26262c',
                 c0: [6, 6, 8], c1: [18, 18, 22], c2: [50, 48, 54], crack: '#030304', fleck: '#121214', glow: [170, 225, 255] },
  },
};
// ===== 彈痕：手槍、狙擊槍的一般子彈打到地面、牆、障礙物、礦石，留下小小的焦黑痕（怪物身上不留）=====
// 彈孔大小、留多久、紅熱多久：每把槍不一樣，在槍的射擊手感裡（data/equipment.js 的 feel.markR／markLife／markHot，開發工坊編輯器可以調）
// 這裡只放共用的：fade＝最後幾秒淡掉、max＝同時最多幾個（超過先移除最舊的）
const BULLET_MARK = { fade: 3, max: 60 };
// F：開槍那把槍的手感（gunFeel()）。onObj：打在牆、障礙物、礦石上（畫在物件上面）；不然是地上（畫在地板上、壓扁一點）。delay：子彈還在飛，幾秒後才出現
function addBulletMark(x, y, F, onObj, floor, delay = 0) {
  const r = F.markR * (.85 + Math.random() * .3), rays = [], life = Math.max(.1, F.markLife);
  for (let i = 0, n = 5 + Math.floor(Math.random() * 3); i < n; i++) rays.push({ a: Math.random() * Math.PI * 2, l: r * (1.4 + Math.random() * 1.2) });
  G.bulletMarks = G.bulletMarks || [];
  G.bulletMarks.push({ x, y, r, rays, onObj: !!onObj, floor, life, hot: Math.max(0, F.markHot), t: life + delay });
  if (G.bulletMarks.length > BULLET_MARK.max) G.bulletMarks.shift();
}
function updateBulletMarks(dt) {
  if (!G.bulletMarks) return;
  for (const m of G.bulletMarks) m.t -= dt;
  G.bulletMarks = G.bulletMarks.filter(m => m.t > 0);
}
function drawBulletMarks(ctx, onObj) {
  if (!G.bulletMarks) return;
  for (const m of G.bulletMarks) {
    if (m.onObj !== onObj || fxSkip(m.floor) || m.t > m.life) continue;   // m.t 比 life 大＝子彈還沒飛到
    const age = m.life - m.t, a = Math.min(1, m.t / BULLET_MARK.fade);
    ctx.save(); ctx.translate(m.x, m.y); if (!onObj) ctx.scale(1, .65);   // 地上的壓扁一點（斜斜看下去）
    ctx.globalAlpha = a;
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, m.r * 2.6);   // 外圈煙燻
    g.addColorStop(0, 'rgba(18,14,12,.6)'); g.addColorStop(.45, 'rgba(24,19,16,.3)'); g.addColorStop(1, 'rgba(24,19,16,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, m.r * 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(14,11,9,.55)'; ctx.lineWidth = .8; ctx.beginPath();   // 往外炸開的細焦紋
    for (const q of m.rays) { ctx.moveTo(Math.cos(q.a) * m.r * .5, Math.sin(q.a) * m.r * .5); ctx.lineTo(Math.cos(q.a) * q.l, Math.sin(q.a) * q.l); }
    ctx.stroke();
    if (age < m.hot) {   // 剛打到：彈孔邊緣紅熱，慢慢變暗
      ctx.fillStyle = `rgba(255,140,60,${(.85 * (1 - age / m.hot)).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(0, 0, m.r * .9, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#0b0908'; ctx.beginPath(); ctx.arc(0, 0, m.r * .55, 0, Math.PI * 2); ctx.fill();   // 中間的彈孔
    ctx.restore();
  }
}
function addScorchMark(x, y, R0, pool, styleId = 'corrosion') {
  G.scorchMarks = G.scorchMarks || [];
  G.scorchMarks.push(makeScorchMark(x, y, R0, pool, styleId));
  if (G.scorchMarks.length > SCORCH.max) G.scorchMarks.shift();
}
// 做出一個焦痕的形狀（還沒放到地上）；回憶劇情裡阿瓦倫腳底的腐蝕也用這個（js/story-fx.js）
function makeScorchMark(x, y, R0, pool, styleId = 'corrosion') {
  const st = SCORCH.styles[styleId] || SCORCH.styles.corrosion;
  const R = R0 * st.size;
  const flecks = [], cracks = [];
  // 雷擊焦痕中心比較小、放射紋比較長；其他是一整片不規則焦黑
  const body = st.rays ? .55 : 1;
  const radii = scorchShape(R * body), haloRadii = radii.map(r => r * (1.08 + Math.random() * .28));
  // 主體旁邊噴濺出去的小焦斑
  const splats = [];
  for (let i = 0, ns = 2 + Math.floor(Math.random() * 3); i < ns; i++) {
    const a = Math.random() * Math.PI * 2, d = R * body * (1.05 + Math.random() * .45);
    splats.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, radii: scorchShape(R * body * (.16 + Math.random() * .16), 10) });
  }
  for (let i = 0; i < 8; i++) {
    const a = Math.random() * Math.PI * 2, d = R * (.95 + Math.random() * .5);
    flecks.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, r: .7 + Math.random() * 1.5 });
  }
  // 由中心往外的主裂紋（每條 3～4 折，平均分散在各方向），部分會在中段再岔出細裂紋
  const a0 = Math.random() * Math.PI * 2;
  for (let i = 0; i < st.cracks; i++) {
    const pts = [[0, 0]];
    let a = a0 + i / st.cracks * Math.PI * 2 + (Math.random() * 2 - 1) * .35, d = 0;
    const segs = 3 + Math.floor(Math.random() * 2);
    for (let k = 0; k < segs; k++) { d += R * (.16 + Math.random() * .14); a += (Math.random() * 2 - 1) * .5; pts.push([Math.cos(a) * d, Math.sin(a) * d]); }
    cracks.push({ pts, w: 1.3 });
    if (Math.random() < .6) {   // 細岔裂
      const [bx, by] = pts[1 + Math.floor(Math.random() * (pts.length - 2))];
      let ba = a + (Math.random() < .5 ? -1 : 1) * (.6 + Math.random() * .5), bd = 0;
      const branch = [[bx, by]];
      for (let k = 0; k < 2; k++) { bd += R * (.1 + Math.random() * .1); ba += (Math.random() * 2 - 1) * .4; branch.push([bx + Math.cos(ba) * bd, by + Math.sin(ba) * bd]); }
      cracks.push({ pts: branch, w: .8 });
    }
  }
  // 雷擊：從中心向外炸開的鋸齒狀放射焦紋，長短不一
  for (let i = 0; i < (st.rays || 0); i++) {
    const pts = [[0, 0]];
    const a = a0 + i / st.rays * Math.PI * 2 + (Math.random() * 2 - 1) * .3;
    const len = R * (.8 + Math.random() * .6);
    for (let k = 1; k <= 4; k++) {
      const d = len * k / 4, zig = (k < 4 ? (Math.random() * 2 - 1) * R * .12 : 0);
      pts.push([Math.cos(a) * d - Math.sin(a) * zig, Math.sin(a) * d + Math.cos(a) * zig]);
    }
    cracks.push({ pts, w: 1.6 - Math.random() * .6 });
  }
  return { x, y, floor: typeof blastFloor !== 'undefined' ? blastFloor : 0, R, radii,   // floor：爆炸、火海在幾樓留下的（0＝不分，js/pathfinding.js）
    haloRadii, splats, flecks, cracks, st, t: st.life, pool, ph: Math.random() * 6.28,
    rot: Math.random() * Math.PI, stretch: 1 + Math.random() * .45 };   // 隨機轉向、拉長，不會每個都一樣圓
}
// 不規則外形：大塊凸起＋細碎鋸齒＋隨機噴濺尖角與缺口（n＝外形點數）
function scorchShape(R, n = 24) {
  const k1 = 2 + Math.floor(Math.random() * 2), p1 = Math.random() * 6.28;   // 2～3 個大塊凸起
  const k2 = 5 + Math.floor(Math.random() * 3), p2 = Math.random() * 6.28;   // 5～7 個中等起伏
  const radii = [];
  for (let i = 0; i < n; i++) {
    const t = i / n * Math.PI * 2;
    radii.push(R * (.8 + .2 * Math.sin(k1 * t + p1) + .1 * Math.sin(k2 * t + p2) + (Math.random() - .5) * .3));
  }
  for (let s = 0, ns = 2 + Math.floor(Math.random() * 2); s < ns; s++) radii[Math.floor(Math.random() * n)] *= 1.3 + Math.random() * .35;   // 往外噴的尖角
  for (let s = 0, ns = 1 + Math.floor(Math.random() * 2); s < ns; s++) radii[Math.floor(Math.random() * n)] *= .55 + Math.random() * .15;   // 往內缺的缺口
  return radii.map(r => Math.max(R * .35, r));
}
function scorchPath(ctx, radii, k = 1) {   // 用各點中點做二次曲線，畫出圓滑但不規則的外形
  const n = radii.length, pt = i => {
    const a = (i % n) / n * Math.PI * 2, r = radii[i % n] * k;
    return [Math.cos(a) * r, Math.sin(a) * r];
  };
  ctx.beginPath();
  let [px, py] = pt(0), [qx, qy] = pt(1);
  ctx.moveTo((px + qx) / 2, (py + qy) / 2);
  for (let i = 1; i <= n; i++) {
    [px, py] = pt(i); [qx, qy] = pt(i + 1);
    ctx.quadraticCurveTo(px, py, (px + qx) / 2, (py + qy) / 2);
  }
  ctx.closePath();
}
// 焦痕目前的發光強度（0～1）：腐蝕看扣血區域是否還在；火焰／雷電看剛落下的餘熱
function scorchGlow(m) {
  if (m.pool) return m.pool.t > 0 ? Math.min(1, m.pool.t) * (.65 + .35 * Math.sin(performance.now() / 260 + m.ph)) : 0;
  const age = m.st.life - m.t;
  return m.st.heat ? Math.max(0, 1 - age / m.st.heat) : 0;
}
function drawScorchMarks(ctx) {
  if (!G.scorchMarks) return;
  for (const m of G.scorchMarks) {
    if (fxSkip(m.floor)) continue;   // 陸橋補畫時跳過橋下的焦痕
    const st = m.st;
    const a = Math.min(1, (st.life - m.t) / .25, m.t / st.fade);   // 0.25 秒浮現、最後幾秒淡出
    if (a <= 0) continue;
    drawScorchMark(ctx, m, a);
  }
}
// 畫一個焦痕（a＝整體透明度 0～1）；回憶劇情裡阿瓦倫腳底的腐蝕也用這個（js/story-fx.js）
function drawScorchMark(ctx, m, a) {
  const rgba = (c, al) => `rgba(${c[0]},${c[1]},${c[2]},${al.toFixed(3)})`;
  const st = m.st;
  {
    ctx.save(); ctx.translate(m.x, m.y); ctx.scale(1, .6);   // 壓扁貼地
    ctx.rotate(m.rot || 0); ctx.scale(m.stretch || 1, 1 / Math.sqrt(m.stretch || 1));   // 隨機轉向＋拉長
    // 外圈燒灼暈（有自己的不規則外形）＋旁邊噴濺的小焦斑
    ctx.globalAlpha = .34 * a; ctx.fillStyle = st.halo;
    scorchPath(ctx, m.haloRadii || m.radii.map(r => r * 1.18)); ctx.fill();
    if (m.splats) {
      ctx.globalAlpha = .7 * a; ctx.fillStyle = rgba(st.c1, 1);
      for (const s of m.splats) { ctx.save(); ctx.translate(s.x, s.y); scorchPath(ctx, s.radii); ctx.fill(); ctx.restore(); }
    }
    // 主體：中心最深 → 邊緣較淡
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, m.R * 1.1);
    g.addColorStop(0, rgba(st.c0, .9 * a));
    g.addColorStop(.62, rgba(st.c1, .8 * a));
    g.addColorStop(1, rgba(st.c2, .55 * a));
    ctx.globalAlpha = 1; ctx.fillStyle = g;
    scorchPath(ctx, m.radii); ctx.fill();
    // 發光：腐蝕中透紫光（提醒別踩）、火焰餘燼橘光、雷擊殘電青白光
    const glow = scorchGlow(m);
    if (glow > 0) {
      const pg = ctx.createRadialGradient(0, 0, 0, 0, 0, m.R * .85);
      pg.addColorStop(0, rgba(st.glow, (m.pool ? .3 : .55) * glow));
      pg.addColorStop(1, rgba(st.glow, 0));
      ctx.fillStyle = pg; scorchPath(ctx, m.radii, .85); ctx.fill();
    }
    // 裂紋：發光期間裂縫透出光，之後只剩深色裂痕
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const pass of glow > 0 ? ['glow', 'line'] : ['line']) {
      ctx.globalAlpha = (pass === 'glow' ? .55 * glow : .75) * a;
      ctx.strokeStyle = pass === 'glow' ? rgba(st.glow, 1) : st.crack;
      for (const c of m.cracks) {
        ctx.lineWidth = pass === 'glow' ? c.w + 2 : c.w;
        ctx.beginPath(); ctx.moveTo(c.pts[0][0], c.pts[0][1]);
        for (let i = 1; i < c.pts.length; i++) ctx.lineTo(c.pts[i][0], c.pts[i][1]);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = .75 * a; ctx.fillStyle = st.fleck;
    for (const f of m.flecks) { ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
}
// 腐蝕池的危險範圍：照實際扣血範圍（貼地橢圓）畫紫色底＋鮮豔的外圈光暈，脈動提醒別踩；最後 1 秒淡出。
// 焦痕本身是壓扁、隨機轉向的裝飾，而且比池子留得久，看不出哪裡會扣血，所以另外畫這圈。
function drawAcidWarnings(ctx) {
  if (!G.acidPools || !G.acidPools.length) return;
  const now = performance.now() / 1000;
  ctx.save();
  for (const p of G.acidPools) {
    if (fxSkip(p.floor)) continue;   // 另一層的池子這一輪不畫
    if (!(p.t > 0)) continue;
    const a = Math.min(1, (p.t0 - p.t) / .25, p.t);   // 0.25 秒浮現、最後 1 秒淡出
    if (a <= 0) continue;
    const pulse = .5 + .5 * Math.sin(now * 5 + p.x * .05);
    ctx.globalAlpha = a;
    const ry = p.r * ACID_SQUASH;   // 貼地的橢圓，跟扣血範圍一樣（js/ground-menu.js 的 acidPoolDist）
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(1, ACID_SQUASH);   // 漸層跟著壓扁
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.r);   // 中間淡、靠邊緣越亮
    // 顏色 #180061（深靛紫）
    g.addColorStop(0, `rgba(24,0,97,${(.1 + .06 * pulse).toFixed(3)})`);
    g.addColorStop(.7, `rgba(24,0,97,${(.18 + .08 * pulse).toFixed(3)})`);
    g.addColorStop(1, `rgba(24,0,97,${(.45 + .15 * pulse).toFixed(3)})`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // 外圈光暈：鮮豔的紫色亮邊，往內外各暈開一點（不在壓扁的座標裡畫，線才不會上下變細）
    ctx.shadowColor = 'rgba(24,0,97,1)'; ctx.shadowBlur = 14 + 8 * pulse;
    ctx.lineWidth = 4; ctx.strokeStyle = `rgba(24,0,97,${(.75 + .25 * pulse).toFixed(3)})`;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r, ry, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}
// 黑霧：從焦痕緩緩往上飄、邊飄邊左右搖擺並擴散變淡（像燒焦冒出的黑煙）
function pushBlackSmoke(x, y, big = false) {
  const L = 1.7 + Math.random() * 1;
  G.effects.push({ smoke: true, x, y, vx: (Math.random() * 2 - 1) * 6, vy: -(24 + Math.random() * 18),
    r0: 3 + Math.random() * 3, r1: (13 + Math.random() * 9) * (big ? 1.4 : 1),
    ph: Math.random() * 6.28, shade: Math.random(), life: L, life0: L });
}
// 腐蝕命中特效：濃稠扭曲的紫黑霧＋暗紫液滴，並在地上留下 6 秒的腐蝕焦痕（碰到會扣血），焦痕上持續冒黑霧。
function spawnCorrosionSplash(x, y, splash, dmg, scale = 1) {
  addLightFlash('corrosion', x, y, scale);
  const R = (splash > 0 ? Math.min(46 * scale, splash * CELL * 0.9) : 22) * (scale > 1 ? 1.1 * 0.64 : 1);   // 大招（scale > 1）：放大 1.1 倍後再縮成 0.64 倍（0.8 × 0.8）
  // 地上腐蝕痕跡（存活 5 秒，範圍內怪物持續扣血）
  const blobs = [];
  for (let i = 0; i < 4; i++) blobs.push({ dx: (Math.random() * 2 - 1) * R * 0.5, dy: (Math.random() * 2 - 1) * R * 0.35, rr: R * (0.55 + Math.random() * 0.5) });
  const pool = { x, y, floor: floorAtPoint(x, y), r: R, t: 6, t0: 6, dps: Math.max(2, dmg * 0.5), allyHit: ACID_ALLY_HIT, allyTick: ACID_ALLY_TICK, blobs, fizz: 0 };   // dps＝怪物踩到（每秒）；allyHit／allyTick＝溫特、隊友踩到（js/game.js）
  (G.acidPools = G.acidPools || []).push(pool);
  addScorchMark(x, y, R, pool);   // 地上焦黑燒痕
  for (let i = 0; i < Math.round(4 * scale); i++) pushBlackSmoke(x + (Math.random() * 2 - 1) * R * .5, y + (Math.random() * 2 - 1) * R * .25, true);
  // 命中瞬間噴出的紫黑霧（很慢、黏稠、大片）
  for (let i = 0; i < Math.round(9 * scale); i++) {
    const a = -Math.PI / 2 + (Math.random() * 2 - 1) * 1.6, sp = 6 + Math.random() * 14;
    pushCorrosionMist(x + (Math.random() * 2 - 1) * 8, y + (Math.random() * 2 - 1) * 5, Math.cos(a) * sp, Math.sin(a) * sp);
  }
  // 幾滴暗紫液滴
  if (typeof CORROSION_FX_VERSION !== 'undefined' && CORROSION_FX_VERSION === 2) { corrosionV2Splash(x, y, scale); return; }   // 腐蝕 V2：液體皇冠＋拋出去的酸液，落地變小灘冒泡（js/corrosion-fx-v2.js）；下面是原本畫法（V1）
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (Math.random() * 2 - 1) * 1.2, sp = 40 + Math.random() * 70, L = .35 + Math.random() * .3;
    G.effects.push({ cdrop: true, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      r: 1.6 + Math.random() * 2.4, life: L, life0: L, col: Math.random() < .5 ? '#55384f' : '#2e1f33' });
  }
}
function spawnFlameBurst(x, y, scale = 1) {
  addLightFlash('flame', x, y, scale);
  if (typeof FIRE_FX_VERSION !== 'undefined' && FIRE_FX_VERSION === 2) { fireV2Burst(x, y, scale); return; }   // 火焰 V2：營火畫法（js/fire-fx-v2.js）；下面是原本畫法（V1）
  const L = 0.5, n = scale > 1.5 ? 6 : 4, tongues = [];   // 大招火舌更多
  for (let i = 0; i < n; i++) {
    const center = Math.pow(1 - Math.abs(i - (n - 1) / 2) / ((n - 1) / 2), 1.4);   // 中間主導
    tongues.push({
      dx: ((i - (n - 1) / 2) * 8 + (Math.random() * 2 - 1) * 2.5) * scale,
      h: (32 + center * 44 + Math.random() * 8) * scale,   // 中間明顯高、兩側矮
      w: (16 + center * 14 + Math.random() * 4) * scale,
      phase: Math.random() * Math.PI * 2,
      freq: 11 + Math.random() * 6,
      lean: (Math.random() * 2 - 1) * 7,
    });
  }
  G.effects.push({ flame: true, x, y, tongues, life: L, life0: L });
  G.effects.push({ fglow: true, x, y: y - 14 * scale, r0: 12 * scale, r1: 46 * scale, life: .3, life0: .3 });   // 底層爆閃光暈
  for (let i = 0; i < Math.round(8 * scale); i++) {                                     // 飛散火星
    const a = -Math.PI / 2 + (Math.random() * 2 - 1) * 1.0, sp = (60 + Math.random() * 85) * scale;
    const sl = .3 + Math.random() * .3;
    G.effects.push({ ember: true, spark: true, x, y: y - 6, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      r: (1.3 + Math.random() * 1.5) * scale, wob: 4 + Math.random() * 6, seed: Math.random() * 99, life: sl, life0: sl });
  }
}

function spawnSentryShotVisual(t, sw, spec) {
  const muzzle = gunMuzzleAt(t, sw.angle);
  addLightFlash('muzzle', muzzle.x, muzzle.y);
  const foe = sw.target;
  const endX = foe && !foe.dead ? foe.x : t.x + Math.cos(sw.angle) * spec.range * CELL;
  const endY = foe && !foe.dead ? foe.y : t.y + Math.sin(sw.angle) * spec.range * CELL;
  G.effects.push({ muzzle: true, x: muzzle.x, y: muzzle.y, ang: sw.angle, life: .09, life0: .09 });
  G.effects.push({ bullet: true, x1: muzzle.x, y1: muzzle.y, x2: endX, y2: endY,
    life: .11, life0: .11, color: spec.color || '#ffe79a' });
}

function spawnAttackVisual(attacker, target, spec, affected, impactPoint = target, scale = 1) {
  const kind = spec.ability === '火焰' ? 'flame'
    : spec.ability === '雷電' ? 'lightning'
    : spec.ability === '怪力' || spec.ability === '自癒' ? 'melee'
    : spec.ability === '劍術' ? 'sword'   // 柯林：長劍快攻（近戰、輕打）
    : spec.ability === '腐蝕' ? 'corrosion' : 'shot';
  if (attacker) {   // 攻擊時面向目標，並短暫切換成持槍圖（有持槍圖的角色才會顯示）
    const dx = target.x - attacker.x, dy = target.y - attacker.y;
    attacker.dir = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'back' : 'front');
    attacker.gunT = 0.3;
  }
  // 火焰、雷電、近戰改用程式即時繪製；其餘維持原本序列圖／光束
  const proc = kind === 'flame' || kind === 'lightning' || kind === 'melee' || kind === 'sword' || kind === 'corrosion';
  if (kind === 'flame') {
    if (typeof BLAST_FX_VERSION !== 'undefined' && BLAST_FX_VERSION === 2) {   // 特效 V2：一般攻擊小火團、大招「烈焰新星」中型爆炸（js/blast-fx-v2.js）
      addLightFlash('flame', impactPoint.x, impactPoint.y + 8, scale);
      blastFxV2(impactPoint.x, impactPoint.y + 8, scale > 1.3 ? 'theonieUlt' : 'theonie');
    } else spawnFlameBurst(impactPoint.x, impactPoint.y + 8, scale);   // 原本畫法（V1）
    addScorchMark(impactPoint.x, impactPoint.y + 10, 15 * scale, null, 'flame');   // 希奧妮：地上留焦痕
  } else if (kind === 'lightning') {
    spawnLightningBolt(impactPoint.x, impactPoint.y, scale);
    if (typeof LIGHTNING_FX_VERSION !== 'undefined' && LIGHTNING_FX_VERSION === 2 && affected && affected.length > 1)   // 雷電 V2：被同一擊波及的其他怪物，牽一道連鎖電弧過去
      lightningV2Chain(impactPoint, affected.filter(e => e !== target));
    addScorchMark(impactPoint.x, impactPoint.y + 10, (spec.splash > 0 ? Math.min(26, spec.splash * CELL * .3) : 16) * scale, null, 'lightning');   // 安柏：雷擊焦紋
  }
  else if (kind === 'melee' || kind === 'sword') spawnMeleeImpact(impactPoint.x, impactPoint.y, spec.splash > 0, attacker?.type);
  else if (kind === 'corrosion') spawnCorrosionSplash(impactPoint.x, impactPoint.y, spec.splash, spec.dmg, scale);
  else if (attacker && GUIDE_GUN_TYPES.has(attacker.type)) G.effects.push({ ring: true, x: target.x, y: target.y, r: 2, r2: 9, life: .14, life0: .14, color: '#ffe79a' });
  else G.effects.push({ attack: true, kind, x1: attacker.x, y1: attacker.y - 9, x2: target.x, y2: target.y, life: .28, life0: .28, color: spec.color, seed: Math.random() * 1000 });
  const hitTargets = affected && affected.length ? affected : [target];
  const heavyHit = kind === 'melee' || kind === 'lightning' || scale > 1.3;   // 近戰、雷電、大招算重擊
  for (const enemy of hitTargets) {
    if (attacker && G.towers.includes(attacker)) aggroOnSentry(enemy, attacker);   // 被打中的怪物改追這位哨兵
    enemy.hitT = Math.max(enemy.hitT || 0, .16);
    enemy.hitColor = spec.color;
    const from = enemy === target && attacker ? attacker : impactPoint;
    enemyHitReact(enemy, from.x, from.y, heavyHit);
  }
  const particleCount = proc ? 0 : 7;
  for (let i = 0; i < particleCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = (kind === 'corrosion' ? 20 : 35) + Math.random() * 55;
    G.effects.push({
      particle: true, kind, x: target.x, y: target.y,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - (kind === 'flame' ? 22 : 0),
      r: 1.5 + Math.random() * 2.2, life: .24 + Math.random() * .2, life0: .44,
      color: kind === 'lightning' ? '#fff3a3' : (kind === 'flame' ? '#ffb347' : spec.color)
    });
  }
  // 依屬性給不同的打擊感：震動強度、命中頓格、衝擊環顏色
  const feel = ({
    flame:     { shake: 3.5, stop: 0,    ring: '#ff8a3a' },   // 希奧妮 火焰：中震、灼燒環
    lightning: { shake: 8,   stop: 0.05, ring: '#fff3a3' },   // 安柏 雷電：強震＋頓格＋亮環
    melee:     { shake: 6.5, stop: 0.05, ring: '#ffd0d5' },   // 雷德／路德 近戰：重擊震＋頓格
    sword:     { shake: 2,   stop: 0,    ring: spec.color },   // 柯林 長劍：打得快，輕震、不頓格（顏色＝角色資料頁的特效顏色）
    corrosion: { shake: 2.5, stop: 0,    ring: '#b98cff' },   // 阿瓦倫 腐蝕：輕震、紫環
    shot:      { shake: 2.5, stop: 0,    ring: spec.color },
  })[kind] || { shake: 2.5, stop: 0, ring: spec.color };
  // 命中頓格只在玩家附近發生（遠處的戰鬥不凍結畫面，避免怪多時一直卡頓）
  if (feel.stop && G.player && Math.hypot(G.player.x - impactPoint.x, G.player.y - impactPoint.y) <= SHAKE_FEEL.range * CELL) addHitstop(feel.stop);
  if (kind === 'flame' && typeof burnLifePilesNear === 'function') burnLifePilesNear(impactPoint.x, impactPoint.y, (spec.splash || 0) * CELL + 22);
  if (kind === 'flame' && typeof cookFoodNear === 'function') cookFoodNear(impactPoint.x, impactPoint.y, (spec.splash || 0) * CELL + 22);   // 希奧妮的火焰：地上的食物烤熟（js/food.js）   // 希奧妮的火焰剛好燒到生命體的碎塊
  if (kind === 'flame' && G.enemies.includes(target)) target.fireHitAt = performance.now() / 1000;
  if (kind === 'flame' && scale > 1.3 && typeof blastOres === 'function') blastOres(impactPoint.x, impactPoint.y, ORE_THEONIE_R * CELL);   // 希奧妮大招的小爆炸：炸開礦物（js/ore.js）
  if (kind === 'flame' && scale > 1.3 && typeof blastWalls === 'function') blastWalls(impactPoint.x, impactPoint.y, ORE_THEONIE_R * CELL);   // 也炸得開可炸開的牆
  if (kind === 'flame' && scale > 1.3 && typeof pearlBossBlast === 'function') pearlBossBlast(impactPoint.x, impactPoint.y, ORE_THEONIE_R * CELL);   // 希奧妮大招也炸得開珍珠大童的貝殼（js/pearl-elder.js）
  if ((kind === 'flame' || kind === 'lightning') && scale > 1.3 && typeof rockBurstFx === 'function') rockBurstFx(impactPoint.x, impactPoint.y, 'ult');   // 希奧妮、安柏大招：打中的地方噴石礫、灰塵（js/gourd-monkey.js）
  if (kind === 'flame' && typeof hitHangiCapsAt === 'function')   // 希奧妮的火焰燒到順順宮帽：打開帽子（大招的爆炸範圍比較大）
    hitHangiCapsAt(impactPoint.x, impactPoint.y, scale > 1.3 && typeof ORE_THEONIE_R !== 'undefined' ? ORE_THEONIE_R * CELL : (spec.splash || 0) * CELL + 22);
  if (!proc) G.effects.push({ ring: true, x: impactPoint.x, y: impactPoint.y, r: 5, r2: (spec.splash > 0 ? spec.splash * CELL + 6 : CELL * 0.85), life: 0.22, life0: 0.22, color: feel.ring });
  for (const enemy of hitTargets) {
    const text = '-' + Math.round(spec.dmg * (enemy === target ? 1 : 0.6));
    if (spec.crit && enemy === target) flashCrit(text, enemy.x, enemy.y - 30);   // 爆擊：金色大字
    else if (spec.rage > 1.25) flashDmg(text, enemy.x, enemy.y - 26, spec.rage >= 1.6 ? '#ff5a3a' : '#ff9a4a');   // 怪力加成：橘紅色數字
    else flashDmg(text, enemy.x, enemy.y - 26, feel.ring);
  }
  if (G.enemies.includes(target) && typeof sfxAt === 'function') {
    const impactSound = { flame: 'fireImpact', lightning: 'lightningImpact', corrosion: 'avarenCorrosion' }[kind];   // 阿瓦倫：腐蝕＋腐蝕02 一起播
    if (impactSound) sfxAt(impactSound, impactPoint.x, impactPoint.y, kind === 'corrosion' ? 0.62 : 0.5, attacker?.type || 'sentry');
    if (kind === 'flame' && scale > 1.3) sfxAt('smallBoom', impactPoint.x, impactPoint.y, .8, (attacker?.type || 'sentry') + '-ult');   // 希奧妮大招：再疊一聲小爆炸
    sfxMonsterHit(target, 0.48, attacker?.type || 'sentry');   // 鳥頭人等有自己的被打音效（每隻冷卻 0.5 秒，js/game.js）
  }
}
const SENTRY_ATTACK_SOUNDS = { theonie: 'rangedShot', amber: 'rangedShot', avaren: 'cleaver', luther: 'meleeAttack', red: 'swordSwing', colyn: 'swordSwing' };
function playSentryAttackSound(t) {
  const name = SENTRY_ATTACK_SOUNDS[t.type];
  if (name && typeof sfxAt === 'function') sfxAt(name, t.x, t.y, 0.55, t.type);
}

// ---- 拆除建築：槌子揮下來敲一下（揮擊 0.07 秒 → 敲中：白光＋星芒、衝擊圈、碎片四濺、煙塵）----
const HAMMER_FX_IMG = new Image();
HAMMER_FX_IMG.src = 'images/weapon/icon-hammer-cursor.png';   // 跟拆除游標同一張（icon-hammer.png 轉 45 度）
function spawnHammerHit(x, y, o) {
  const chips = [];
  for (let i = 0; i < 10; i++) {   // 碎片：往上噴再掉下來
    const a = -Math.PI / 2 + (Math.random() - .5) * 2.4, sp = 70 + Math.random() * 110;
    chips.push({ vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, s: 2 + Math.random() * 2.5, rot: Math.random() * 6, spin: (Math.random() - .5) * 18, col: Math.random() < .5 ? '#8a6a48' : '#7c8590' });
  }
  G.effects.push({ hammerHit: true, x, y, life: .55, life0: .55, chips });
  setTimeout(() => { if (G && G.effects && o && typeof spawnDust === 'function') spawnDust(o); }, 70);   // 敲中的瞬間揚起煙塵
}
function drawHammerHit(ctx, f) {
  const t = f.life0 - f.life, SWING = .07, RECOIL = .07;   // 揮下只要 0.07 秒（加速度越來越快），敲中後 0.07 秒彈起淡出
  if (t < SWING + RECOIL) {   // 槌子：從右上舉起 → 猛力揮下敲中 → 稍微彈起
    const k = Math.min(1, t / SWING), ease = k * k * k;
    // 支點（握柄末端）在目標右上方；槌頭從上方揮下，最後剛好敲在 (f.x, f.y)，敲中後稍微彈起
    const ang = .6 - ease * 1.85 + (t > SWING ? .16 * Math.sin((t - SWING) / RECOIL * Math.PI) : 0);
    ctx.save(); ctx.globalAlpha = t > SWING ? Math.max(0, 1 - (t - SWING) / RECOIL) : 1;
    ctx.translate(f.x + 25, f.y - 12); ctx.rotate(ang); ctx.imageSmoothingEnabled = false;
    ctx.drawImage(HAMMER_FX_IMG, -37, -37, 48, 48);   // 以握柄末端（圖上 37,37）為支點旋轉
    ctx.restore();
  }
  if (t < SWING) return;
  const h = t - SWING, life = f.life0 - SWING, p = Math.min(1, h / life);
  ctx.save();
  const FL = .22, FLASH_K = .8;   // 敲中的白光持續幾秒、強度（1＝最亮）
  if (h < FL) {   // 敲中的白光：亮白光暈（疊加變亮）＋實心白色光球＋銳利的白色星芒；亮處暗處都看得到
    const a = 1 - h / FL, ease = a * a * FLASH_K, grow = Math.sqrt(h / FL);
    ctx.globalCompositeOperation = 'lighter';
    const R = 40 + 36 * grow, g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, R);
    g.addColorStop(0, 'rgba(255,255,255,' + ease + ')'); g.addColorStop(.4, 'rgba(255,248,220,' + (.7 * ease) + ')'); g.addColorStop(1, 'rgba(255,236,190,0)');
    ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, R, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    const core = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 22 + 10 * grow);   // 中間的實心白球（亮的地板上也很明顯）
    core.addColorStop(0, 'rgba(255,255,255,' + ease + ')'); core.addColorStop(.6, 'rgba(255,255,255,' + (.75 * ease) + ')'); core.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = core; ctx.beginPath(); ctx.arc(f.x, f.y, 22 + 10 * grow, 0, Math.PI * 2); ctx.fill();
    const S = 20 + 34 * grow;   // 星芒：4 長 4 短的尖刺
    ctx.globalAlpha = ease; ctx.fillStyle = '#ffffff'; ctx.strokeStyle = 'rgba(255,214,120,' + ease + ')'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) { const ang = i * Math.PI / 8 + .2, r = i % 4 === 0 ? S : i % 2 === 0 ? S * .55 : S * .14; ctx.lineTo(f.x + Math.cos(ang) * r, f.y + Math.sin(ang) * r); }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.globalAlpha = Math.max(0, 1 - p * 1.6);   // 衝擊圈
  ctx.strokeStyle = '#ffe2a0'; ctx.lineWidth = 3 * (1 - p) + .5;
  ctx.beginPath(); ctx.ellipse(f.x, f.y + 6, 8 + 34 * Math.sqrt(p), (8 + 34 * Math.sqrt(p)) * .5, 0, 0, Math.PI * 2); ctx.stroke();
  for (const c of f.chips) {   // 碎片：拋物線落下、邊轉邊淡出
    const cx = f.x + c.vx * h, cy = f.y + c.vy * h + 260 * h * h;
    ctx.globalAlpha = Math.max(0, 1 - p); ctx.fillStyle = c.col;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(c.rot + c.spin * h); ctx.fillRect(-c.s / 2, -c.s / 2, c.s, c.s); ctx.restore();
  }
  ctx.restore();
}
