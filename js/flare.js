/* ===== 溫特的手槍＋子彈切換＋照明彈＋彈藥箱 =====
   - 溫特從頭到尾只有一把手槍，差別只在子彈：一般子彈（無限）、照明彈、燃燒彈、麻醉彈、漆彈（data/equipment.js 的 BULLETS）。
   - 滾輪（滑鼠在遊戲畫面上）換子彈，只會換到拿到過、而且出勤前裝進彈匣的子彈（js/magazine.js）；特殊子彈打完就從彈匣拿掉（空出那一格），自動換回一般子彈；
     之後又補到這種子彈（營地彈藥箱、撿到、買到），彈匣有空格就自動裝回去（js/magazine.js 的 magSyncEmpty）。
   - 照明彈：朝滑鼠方向打出去（最遠 FLARE.range 格，碰到牆會停在牆前），落地燃燒一段時間。
     是「真的光」：照亮的地方哨兵看得到怪、可以蓋建築、溫特的槍也能瞄準。怪物不會被它吸引。
   - 子彈打完：走到營地的彈藥箱按 Space 打開，補子彈、放子彈（AMMO_REFILL；介面在 js/camp-supply.js）。能打開的彈藥箱（ammo-crate）是另一種，開一次拿裡面的東西。
   - 子彈數量存在 equipState.bullets（js/equipment.js，跟裝備一起存）；燃燒彈、麻醉彈的效果在 js/special-guns.js，漆彈在 js/player-attack.js 的 updatePlayerAttack。
   數值都在下面的表格。
*/
const FLARE = {
  range: 20,           // 最遠打幾格
  speed: 1400,         // 飛行速度（像素／秒），直線像子彈一樣快
  burn: 24,            // 燃燒秒數（最後 fade 秒會閃爍變暗）；實際用 BULLETS.flare.shine
  fade: 3,
  radius: 200,         // 照明半徑（像素）
  reserveMax: 30,      // 最多帶幾發；實際用 BULLETS.flare.max
};
// 滾輪切換的順序
// special＝效果寫在 js/special-guns.js 的子彈（一般子彈、照明彈、螢光漆彈另外處理）
const WEAPONS = ['pistol', 'flare', 'incendiary', 'tranq', 'paint', 'split', 'flash', 'shock', 'heal', 'sticky', 'knock', 'confuse'].filter(id => BULLETS[id]).map(id => ({ id, ...BULLETS[id], special: !['pistol', 'flare', 'paint'].includes(id) }));
const AMMO_CRATE = { ids: ['tile_field_ammo_crate', 'tile_poolcore_ammo_crate'], emptyId: 'tile_field_ammo_crate_empty',   // 能打開、開出東西的彈藥箱（ammo-crate.png；池核版 Poolcore_ammo-crate.png）
  emptyOf: { tile_field_ammo_crate: 'tile_field_ammo_crate_empty', tile_poolcore_ammo_crate: 'tile_mvot3dds' },   // 開過之後換成哪張空箱圖（池核版：Poolcore_field-base-03.png）
  // 照圖檔也認得：在編輯器用「加入磚塊」再加一次同一張圖，會變成新的素材 id（例如 Poolcore_ammo-crate），一樣當彈藥箱用（圖檔名 → 開過後的空箱圖）
  files: { 'Poolcore_ammo-crate.png': 'tile_mvot3dds', 'ammo-crate.png': 'tile_field_ammo_crate_empty' } };
const ammoCrateFileOf = t => String((t && t.file) || '').replace(/\\/g, '/').split('/').pop();
const isAmmoCrateTile = (id, t) => AMMO_CRATE.ids.includes(id) || !!AMMO_CRATE.files[ammoCrateFileOf(t || mapTileById(id))];   // 這個素材是不是能開的彈藥箱
const ammoCrateEmptyIdOf = id => AMMO_CRATE.emptyOf[id] || AMMO_CRATE.files[ammoCrateFileOf(mapTileById(id))] || null;   // 開過後換成哪張空箱
// 營地的彈藥箱（ammo-crate-open-02.png；地圖上放的「彈藥箱（打開）」也算）：按 Space 打開彈藥箱介面（js/camp-supply.js 的 renderCampAmmo）
const AMMO_REFILL = { ids: ['tile_field_ammo_crate_open', 'tile_mvotgy7w'], file: /(ammo-crate-open-02|Poolcore_ammo-crate-open)\.png$/ };   // 池核版：Poolcore_ammo-crate-open.png
// 空的彈藥箱：素材庫（data/tiles.js）沒有這張時用這份，編輯器存檔蓋掉素材庫也不會變回關著的圖
const AMMO_CRATE_EMPTY_TILE = { id: 'tile_field_ammo_crate_empty', name: '彈藥箱（空）', role: 'floor', file: 'images/field-camp/ammo-crate_empty.png', w: 1, h: 2 };   // 圖是 40×80＝寬 1 格、高 2 格（跟 data/tiles.js 一樣）
const AMMO_CRATE_EMPTY_FALLBACK = { tile_mvot3dds: { id: 'tile_mvot3dds', name: '池核｜彈藥箱（空）', role: 'floor', file: 'images/Poolcore/Poolcore_field-base-03.png', w: 2, h: 2 } };   // 池核空箱：素材庫裡的 id 不見了也照樣換圖

// 子彈的小圖（data/equipment.js 的 image；沒有圖就用 emoji）
const bulletIcon = (b, cls = 'bullet-img') => b && b.image ? '<img class="' + cls + '" src="' + b.image + '" alt="">' : '<i>' + ((b && b.icon) || '') + '</i>';
// ---- 子彈數量（存在 equipState.bullets：owned 拿到過哪幾種、n 剩幾發）----
function bulletState() {
  const e = typeof equipState !== 'undefined' ? equipState : {};
  return e.bullets || (e.bullets = { owned: { flare: true }, n: { flare: BULLETS.flare.max } });
}
function bulletOwned(id) { if (id === 'pistol') return true; const b = BULLETS[id]; return !!b && !b.removed && !!bulletState().owned[id]; }
function bulletCount(id) { return id === 'pistol' ? Infinity : (bulletState().n[id] || 0); }
function bulletSave() { if (typeof magSyncEmpty === 'function') magSyncEmpty(true); if (typeof saveEquipment === 'function') saveEquipment();   // magSyncEmpty：打完的從彈匣拿掉、補回來的自動裝回（js/magazine.js）
  if (typeof updateAmmoHud === 'function' && typeof G !== 'undefined' && G && G.player) updateAmmoHud(); }
// 彈藥包：每種子彈一組（max 發）佔一格，超過一組再佔下一格；用光（0 發）的不佔格子，背包裡也不顯示
function bulletStacks(id, n = bulletCount(id)) { const b = BULLETS[id]; return !b || id === 'pistol' ? 0 : Math.ceil(Math.max(0, n) / b.max); }
// 彈藥包還放得下幾發這種子彈（extraSlots：另外先預留掉的格數，例如商店購物車裡別的子彈）
function bulletRoom(id, extraSlots = 0) {
  const b = BULLETS[id]; if (!b || b.removed) return 0; if (id === 'pistol') return Infinity;
  const free = Math.max(0, bagCapacity('weapon') - bagUsedSlots(supplyInventory, 'weapon') - extraSlots) * b.max;
  if (!bulletOwned(id)) return free;
  const n = bulletCount(id); return free + bulletStacks(id, n) * b.max - n;   // 最後一格還沒滿的部分＋空格
}
// 加子彈（第一次拿到也算拿到這種）：回傳實際加了幾發（彈藥包滿了就加不進去）
function addBullets(id, n) {
  const s = bulletState(), b = BULLETS[id]; if (!b || id === 'pistol') return 0;
  n = Math.max(0, n | 0);
  const got = Math.min(n, bulletRoom(id));
  if (got < n) systemNotice('彈藥包已滿（' + bagCapacity('weapon') + ' 格，每格 ' + b.max + ' 發）' + (got ? '：' + b.name + '只拿了 ' + got + ' 發' : '，到開發工坊擴充'), true);
  if (got <= 0) return 0;
  s.owned[id] = true;
  s.n[id] = (s.n[id] || 0) + got;
  bulletSave(); return got;
}
// 補到至少一組（已經超過一組的不動）
function fillBullets(id) { const s = bulletState(), b = BULLETS[id]; if (!b || id === 'pistol' || !s.owned[id]) return 0; const got = Math.max(0, Math.min(b.max - (s.n[id] || 0), bulletRoom(id))); s.n[id] = (s.n[id] || 0) + got; bulletSave(); return got; }
// 訓練室的試用彈藥（js/practice.js 的 trainingAmmo）：開著的時候每種子彈都能換、打不完，也不會扣到真正的子彈
const trialAmmo = () => typeof trainingAmmoActive === 'function' && trainingAmmoActive();
const bulletReady = id => trialAmmo() || bulletCount(id) > 0;   // 這種子彈現在打得出去嗎
function useBullet(id) { if (trialAmmo()) return; const s = bulletState(); s.n[id] = Math.max(0, (s.n[id] || 0) - 1); bulletSave(); }

// ---- 目前裝的子彈 ----
const UNARMED = { id: 'none', name: '空手', icon: '✋' };   // 舊的：現在一定拿著手槍
const weaponUsable = i => !!WEAPONS[i] && gunAllowsBullet(WEAPONS[i].id) && (trialAmmo() ? !BULLETS[WEAPONS[i].id].removed : bulletOwned(WEAPONS[i].id) && bulletCount(WEAPONS[i].id) > 0 && (typeof magazineCarries !== 'function' || magazineCarries(WEAPONS[i].id)));   // 拿到過、還有子彈、而且有裝進彈匣（js/magazine.js）；打完的直接消失不佔位置；訓練室試用彈藥：全部都能換
function playerWeapon(p) {
  if (p && !weaponUsable(p.weaponIndex || 0)) p.weaponIndex = 0;   // 這種子彈沒了（例如被編輯器拿掉）：換回一般子彈
  return WEAPONS[(p && p.weaponIndex) || 0];
}
// 滾輪換子彈的順序：跟背包「武器」分頁的彈匣格一樣——一般子彈在最前面，接著是彈匣 1、彈匣 2…（js/magazine.js）；
// 訓練室試用彈藥（不看彈匣）時，沒裝進彈匣的子彈接在後面，照 WEAPONS 的順序。回傳 WEAPONS 的編號清單
function weaponCycleOrder() {
  const idx = id => WEAPONS.findIndex(w => w.id === id), out = [];
  const add = i => { if (i >= 0 && !out.includes(i)) out.push(i); };
  WEAPONS.forEach((w, i) => { if (typeof magIsFree === 'function' ? magIsFree(w.id) : w.id === 'pistol') add(i); });
  if (typeof magState === 'function') magState().load.slice(0, magSlotCount()).forEach(id => { if (id) add(idx(id)); });
  WEAPONS.forEach((w, i) => add(i));
  return out;
}
// 從第 cur 種往下（d＝1）或往上（d＝-1）滾，會換到哪一種（跳過不能用的；都不能用就停在原地）
function weaponStep(cur, d) {
  const order = weaponCycleOrder(), n = order.length;
  let k = Math.max(0, order.indexOf(cur));
  for (let i = 0; i < n; i++) { k = (k + d + n) % n; if (weaponUsable(order[k])) return order[k]; }
  return cur;
}
function ensureFlareAmmo() {}   // 舊的：照明彈數量現在跟其他子彈一起存（bulletState）
let lastWeaponSwitch = 0;
function switchWeapon(step, toIndex) {
  const p = G && G.player;
  if (!p || !MAP_GUN || !G.running || G.over || p.hp <= 0) return;
  const now = performance.now();
  if (toIndex == null && now - lastWeaponSwitch < 200) return;   // 滾一下不要連跳好幾種
  lastWeaponSwitch = now;
  let next = toIndex;
  if (next == null) {   // 滾輪：只換到彈匣裡、還有子彈的（打完的跳過），順序跟背包的彈匣格一樣（weaponCycleOrder）
    next = weaponStep(p.weaponIndex || 0, step);
  } else if (!weaponUsable(next)) return;
  if (next === (p.weaponIndex || 0)) return;
  p.weaponIndex = next; p.atkCd = Math.max(p.atkCd || 0, .15);
  const w = WEAPONS[next];
  G.effects.push(w.image ? { text: w.name, iconImage: w.image, iconScale: 2, x: p.x, y: p.y - 70, life: .9, life0: .9, color: w.color, vy: -22 }   // 頭上飄子彈圖＋名稱（跟以前換槍一樣）
    : { text: w.icon + ' ' + w.name, x: p.x, y: p.y - 70, life: .9, life0: .9, color: w.color, vy: -22 });
  sfx('switch'); updateAmmoHud();
}
cv.addEventListener('wheel', e => {
  if (!G || !MAP_GUN || !G.running) return;   // 安全區（不能開槍的地方）照常捲動網頁
  e.preventDefault();
  if (e.deltaY) switchWeapon(e.deltaY > 0 ? 1 : -1);
}, { passive: false });
// 特殊子彈打完：扣扳機只會「喀」一聲（舉槍、不出子彈）
function dryFire(p, aim, id) {
  if (aim) { const ang = Math.atan2(aim.y - p.y, aim.x - p.x); p.dir = Math.abs(Math.cos(ang)) >= Math.abs(Math.sin(ang)) ? (Math.cos(ang) < 0 ? 'left' : 'right') : (Math.sin(ang) < 0 ? 'back' : 'front'); }
  p.gunT = .45; p.atkCd = .35;
  sfx('dryFire');
  const now = performance.now();
  if (!(now - (p.dryHintAt || 0) < 1500)) { p.dryHintAt = now; flash('沒有' + BULLETS[id].name + '了', p.x, p.y - 70, '#ff9f7a', .7); }
}

// ---- 照明彈：發射 ----
// 每幀由 updatePlayerAttack 呼叫；回傳 true＝這幀已處理
function updateFlareGun(p, dt, aim, canFire) {
  if (!canFire) return true;
  if (!bulletReady('flare')) { dryFire(p, aim, 'flare'); return true; }
  useBullet('flare'); p.atkCd = gunSpecialGap(BULLETS.flare.gap);
  fireFlare(p, aim);
  return true;
}
function fireFlare(p, aim) {
  const ang = Math.atan2(aim.y - p.y, aim.x - p.x), want = Math.min(Math.hypot(aim.x - p.x, aim.y - p.y), FLARE.range * CELL);
  p.dir = Math.abs(Math.cos(ang)) >= Math.abs(Math.sin(ang)) ? (Math.cos(ang) < 0 ? 'left' : 'right') : (Math.sin(ang) < 0 ? 'back' : 'front');
  p.gunT = .45; gunSpecialKick(p, ang);   // 後座力（狙擊槍比較大；js/player-attack.js）
  if (typeof ringRecoil === 'function') ringRecoil(p, ang);   // 坐泳圈：照明彈開一槍也會往後飄（js/water-monsters.js）
  // 沿路線一步步檢查，碰到牆就停在牆前
  let dist = 0;
  for (let d = 8; d <= want; d += 8) {
    const [c, r] = cellAt(p.x + Math.cos(ang) * d, p.y + Math.sin(ang) * d);
    if (!inGrid(c, r) || isWall(c, r)) break;
    dist = d;
  }
  const { x: mx, y: my } = gunMuzzleAt(p, ang);
  const tx = p.x + Math.cos(ang) * dist, ty = p.y + Math.sin(ang) * dist;
  (G.flareShots = G.flareShots || []).push({ floor: actorFloor(p), x0: mx, y0: my, x1: tx, y1: ty, t: 0, T: gunShotTime(Math.max(.04, dist / FLARE.speed)) });
  G.effects.push({ muzzle: true, x: mx, y: my, ang, life: .1, life0: .1 });
  addLightFlash('muzzle', mx, my, 1.3);
  sfx('shotFlare');
}

// ---- 照明彈：飛行、燃燒（每幀由 game.js 的 update 呼叫）----
function updateFlares(dt) {
  const fxV2 = typeof FLARE_FX_VERSION !== 'undefined' && FLARE_FX_VERSION === 2;   // 照明彈 V2：外觀換成 js/flare-fx-v2.js（玩法不變）
  if (fxV2) updateFlareV2Puffs(dt);
  if (G.flareShots && G.flareShots.length) {
    for (const s of G.flareShots) {
      s.t += dt;
      if (s.t >= s.T && typeof shotLandsInWater === 'function' && shotLandsInWater(s.x1, s.y1, s.floor, true)) continue;   // 落在深水裡：立刻熄掉、不會亮（js/swim-ring.js）
      if (s.t >= s.T) {   // 落地：開始燃燒
        (G.flares = G.flares || []).push({ x: s.x1, y: s.y1, floor: s.floor, t: FLARE.burn, emberT: 0, seed: Math.random() * 10 });
        if (fxV2) flareV2Land(G.flares[G.flares.length - 1]);   // V2：落地一閃、火花濺開
        if (typeof hitHangiCapsAt === 'function') withBlastFloor(s.floor, () => hitHangiCapsAt(s.x1, s.y1, 6));   // 只打開同一層的帽子   // 照明彈落在順順宮帽上：打開帽子
        if (typeof sfxAt === 'function') sfxAt('hitFlare', s.x1, s.y1, 1, 'flare-land');
      } else if (fxV2) {   // V2：飛行中拖一條煙
        const k = s.t / s.T;
        if (Math.random() < FLARE_FX_V2.trail * dt) flareV2Trail(s.x0 + (s.x1 - s.x0) * k, s.y0 + (s.y1 - s.y0) * k);
      } else if (Math.random() < .6) {   // 飛行中拖出火星（V1）
        const k = s.t / s.T, x = s.x0 + (s.x1 - s.x0) * k, y = s.y0 + (s.y1 - s.y0) * k;
        G.effects.push({ ember: true, spark: true, x, y, vx: (Math.random() - .5) * 30, vy: (Math.random() - .5) * 30, r: 1.2 + Math.random(), life: .3, life0: .3, color: '#ffb38a' });
      }
    }
    G.flareShots = G.flareShots.filter(s => s.t < s.T);
  }
  if (G.flares && G.flares.length) {
    for (const f of G.flares) {
      f.t -= dt; f.emberT -= dt;
      if (fxV2) { if (f.t > .3) flareV2Update(f, dt, flareLevel(f)); continue; }   // V2：噴火花、冒粉紅濃煙
      if (f.emberT <= 0 && f.t > .3) {   // 往上飄的紅色火星＋淡淡白煙
        f.emberT = .05 + Math.random() * .06;
        G.effects.push({ ember: true, x: f.x + (Math.random() - .5) * 4, y: f.y - 6, vx: (Math.random() - .5) * 18, vy: -(20 + Math.random() * 30),
          r: 1 + Math.random() * 1.4, wob: 3 + Math.random() * 4, seed: Math.random() * 99, life: .5 + Math.random() * .4, life0: .9 });
        if (Math.random() < .12) pushBlackSmoke(f.x, f.y - 8);
      }
    }
    G.flares = G.flares.filter(f => f.t > 0);
  }
}
// 燃燒亮度：最後 fade 秒開始閃爍變暗
function flareLevel(f) {
  const flick = .9 + .1 * Math.sin(performance.now() / 1000 * 23 + f.seed);
  if (f.t > FLARE.fade) return flick;
  const k = f.t / FLARE.fade;
  return k * (Math.random() < .15 * (1 - k) ? .3 : 1) * flick;
}
// 給 js/lighting.js：燃燒中的照明彈是真的光源
function flareLightSources() {
  return (G && G.flares || []).map(f => ({ x: f.x, y: f.y, r: FLARE.radius * Math.max(.25, flareLevel(f)) }));
}

// ---- 繪製 ----
function drawFlares(ctx) {   // 地上的照明棒（畫在角色下面）
  for (const f of (G.flares || [])) {
    if (fxSkip(f.floor)) continue;   // 陸橋補畫時跳過橋下的
    ctx.save(); ctx.translate(f.x, f.y);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(0, 3, 7, 2.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.rotate(-.5); ctx.fillStyle = '#7a1f1f'; ctx.fillRect(-6, -2, 12, 4); ctx.fillStyle = '#c94a3a'; ctx.fillRect(-6, -2, 12, 1.5);
    ctx.restore();
  }
}
function drawFlareShots(ctx) {   // 飛行中的照明彈（畫在角色上面）
  for (const s of (G.flareShots || [])) {
    if (typeof FLARE_FX_VERSION !== 'undefined' && FLARE_FX_VERSION === 2) { drawFlareV2Shot(ctx, s); continue; }   // V2（js/flare-fx-v2.js）
    const k = Math.min(1, s.t / s.T), x = s.x0 + (s.x1 - s.x0) * k, y = s.y0 + (s.y1 - s.y0) * k;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    // 拖尾：往回拉一小段亮線，看起來是高速直射
    const len = Math.hypot(s.x1 - s.x0, s.y1 - s.y0) || 1, tail = Math.min(70, len * k);
    const tx = x - (s.x1 - s.x0) / len * tail, ty = y - (s.y1 - s.y0) / len * tail;
    const lg = ctx.createLinearGradient(tx, ty, x, y);
    lg.addColorStop(0, 'rgba(255,80,50,0)'); lg.addColorStop(1, 'rgba(255,200,160,.9)');
    ctx.strokeStyle = lg; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(x, y); ctx.stroke();
    const g = ctx.createRadialGradient(x, y, 0, x, y, 12);
    g.addColorStop(0, 'rgba(255,240,220,.95)'); g.addColorStop(.35, 'rgba(255,110,70,.6)'); g.addColorStop(1, 'rgba(255,60,40,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}
function drawFlareGlow(ctx) {   // 紅橘色光暈與火焰（畫在黑幕上面，才看得出在發光）
  for (const f of (G.flares || [])) {
    const k = flareLevel(f); if (k <= .02) continue;
    if (typeof FLARE_FX_VERSION !== 'undefined' && FLARE_FX_VERSION === 2) { drawFlareV2Glow(ctx, f, k); continue; }   // V2：呼吸的光、跳動的火焰、噴出的火花（js/flare-fx-v2.js）
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(f.x, f.y - 4, 0, f.x, f.y - 4, 70);
    g.addColorStop(0, `rgba(255,170,130,${(.45 * k).toFixed(3)})`); g.addColorStop(.3, `rgba(255,90,60,${(.18 * k).toFixed(3)})`); g.addColorStop(1, 'rgba(255,60,40,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y - 4, 70, 0, Math.PI * 2); ctx.fill();
    const h = 7 + 3 * Math.sin(performance.now() / 70 + f.seed);   // 小火焰
    ctx.fillStyle = `rgba(255,235,200,${(.9 * k).toFixed(3)})`; ctx.beginPath(); ctx.ellipse(f.x + 4, f.y - 6, 2.2, h / 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

// ---- 彈藥箱：地圖上放的彈藥箱物件，跟置物櫃一樣能開出東西，但不用鑰匙、每個箱子只能開一次 ----
// 內容物在地圖編輯器指定（lockerLoot，格式跟置物櫃一樣；「空箱」＝什麼都沒有）；沒指定＝跟置物櫃一樣隨機，特殊子彈比較容易開到、也有機會整箱空的（data/equipment.js 的 AMMO_CRATE_LOOT）。開過的換成空箱的圖
const ammoCrateNearPlayer = () => mapBoxNearPlayer('ammo');   // 判定範圍：js/camp-interactions.js 的 MAP_BOX
const ammoCrateToken = s => storagePropToken(s.id, s.c, s.r, s.layer || 'top', s.ox || 0, s.oy || 0);
const ammoCrateLooted = s => !!s && unlockedStorageLockers.has(ammoCrateToken(s));   // 開過的跟置物櫃一起存檔（js/save.js）
function useAmmoCrateNearPlayer() {
  const crate = ammoCrateNearPlayer(); if (!crate) return false;
  const s = crate.stamp; if (ammoCrateLooted(s)) return false;
  if (lockerBagFull(s.lockerLoot)) { showLockerBagFull(s.lockerLoot, '彈藥箱'); return true; }   // 背包滿了：箱子不打開，東西留在裡面（js/storage-lockers.js）
  unlockedStorageLockers.add(ammoCrateToken(s)); sfx('door');
  // 開出來的東西跳視窗（js/item-intro.js）；什麼都沒有就飄字
  const before = typeof itemIntroCount !== 'undefined' ? itemIntroCount : 0;
  if (typeof itemIntroFromLocker !== 'undefined') itemIntroFromLocker = true;
  try { if (s.lockerLoot) grantLockerLoot(s.lockerLoot, '彈藥箱'); else if (Math.random() >= AMMO_CRATE_LOOT.empty) rollRandomContainerLoot(crate.x, crate.top, '彈藥箱', AMMO_CRATE_LOOT.ammo, AMMO_CRATE_LOOT.ammoCount); }   // 開到特殊子彈給一組（AMMO_CRATE_LOOT.ammoCount）   // 沒指定內容物：有 AMMO_CRATE_LOOT.empty 的機率整箱空的，不然跟置物櫃一樣隨機開出東西、特殊子彈的機率比較高（js/storage-lockers.js）
  finally { if (typeof itemIntroFromLocker !== 'undefined') itemIntroFromLocker = false; }
  if (typeof itemIntroCount !== 'undefined' && itemIntroCount === before) flash('空的', crate.x, crate.top - 8, '#dce6ed', 1.6);
  updateHUD(); saveGame();
  return true;
}
// ---- 營地的彈藥箱：打開介面（js/camp-supply.js）----
const ammoRefillNearPlayer = () => mapBoxNearPlayer('refill');   // 判定範圍：js/camp-interactions.js 的 MAP_BOX
function useAmmoRefillNearPlayer() {
  if (!ammoRefillNearPlayer()) return false;
  if (typeof isPracticeMap === 'function' && isPracticeMap()) { openTrainingAmmo(ammoRefillNearPlayer()); return true; }   // 訓練室的彈藥箱：試用彈藥（js/practice.js）
  if (typeof openCampSupply === 'function') openCampSupply('ammo');
  return true;
}
// 營地的補彈藥箱：箱子裡的子彈被拿完了，就畫成空箱（野營版→ammo-crate_empty.png；池核版→Poolcore_field-base-03.png，跟池核打開的箱子同一個箱子、只是沒子彈）
//   只看戰鬥地圖：基地、訓練室（試用彈藥，永遠拿不完）不換圖。把子彈放回去，箱子就又變回有子彈的圖
const AMMO_REFILL_EMPTY = { poolcore: 'tile_mvot3dds', field: 'tile_field_ammo_crate_empty' };
const isAmmoRefillStamp = s => { const t = mapTileById(s.id); return AMMO_REFILL.ids.includes(s.id) || (!!t && AMMO_REFILL.file.test(String(t.file || ''))); };
function ammoRefillEmptyTile(s) {
  if (MAP_SAFE || (typeof isPracticeMap === 'function' && isPracticeMap()) || !isAmmoRefillStamp(s)) return null;
  if (typeof campAmmoData === 'undefined' || typeof campSupplyMapId !== 'function') return null;
  const box = campAmmoData[campSupplyMapId()] || {};
  if (Object.values(box).some(n => n > 0)) return null;   // 還有子彈：照原本的圖
  const t = mapTileById(s.id), poolcore = s.id === 'tile_mvotgy7w' || /Poolcore_/.test(String((t && t.file) || ''));
  const emptyId = poolcore ? AMMO_REFILL_EMPTY.poolcore : AMMO_REFILL_EMPTY.field;
  const empty = mapTileById(emptyId) || AMMO_CRATE_EMPTY_FALLBACK[emptyId] || AMMO_CRATE_EMPTY_TILE;
  // 大張的「彈藥箱（打開）」（ammo-crate-open.png，80×80、箱子比較大）：空箱圖放大一點，看起來才是同一個箱子（不然空了會突然縮小）
  const k = AMMO_REFILL_EMPTY_SCALE[ammoCrateFileOf(t)];
  return k ? (ammoRefillBigEmpty[empty.id] || (ammoRefillBigEmpty[empty.id] = { ...empty, id: empty.id + '_big', w: mapTileW(empty) * k, h: mapTileH(empty) * k })) : empty;
}
const AMMO_REFILL_EMPTY_SCALE = { 'ammo-crate-open.png': 46 / 36 };   // 圖檔名 → 空箱要放大幾倍（打開圖裡的箱子寬 46 像素、空箱圖裡的箱子寬 36 像素）
const ammoRefillBigEmpty = {};
// 開過的關著的彈藥箱畫成空箱（js/maploader.js 會問這裡）；營地的補彈藥箱子彈拿完了也畫成空箱
function ammoCrateOpenTile(s) {
  const refillEmpty = ammoRefillEmptyTile(s); if (refillEmpty) return refillEmpty;
  const emptyId = ammoCrateEmptyIdOf(s.id);
  if (!emptyId || !ammoCrateLooted(s)) return null;
  return mapTileById(emptyId) || AMMO_CRATE_EMPTY_FALLBACK[emptyId] || AMMO_CRATE_EMPTY_TILE;
}
