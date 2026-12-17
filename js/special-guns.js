/* ===== 手槍的特殊子彈：燃燒彈、麻醉彈、分裂彈、閃光彈、雷電彈、治療彈、黏著彈、擊退彈（data/equipment.js 的 BULLETS）=====
   - 在後室的置物箱找得到（第一次找到＝拿到這種子彈），之後用滾輪換到它（js/flare.js）。效果固定，不會升級。
   - 燃燒彈：拋過去（會飛過怪物頭上），落地燒出一片火海（js/oil-barrels.js 的火海，敵我都會燙）。
     火海會點燃油汙、油桶，也會把生命體碎掉的那堆燒成灰。
   - 麻醉彈：直線飛出去，打中的怪物睡著（不動、沒有傷害）；打中暴走的隊員：睡一下，醒來恢復正常。
     打中沒暴走的隊員：一樣睡著（不動、不攻擊），負荷不變。生命體沒有效果，大型怪物睡一半的時間；BOSS 只睡 BULLETS.tranq.bossSleep 秒。
   - 分裂彈：一次扇形噴出好幾顆小子彈（每顆各自算打到誰）。
   - 閃光彈：拋過去落地爆出強光，範圍內的怪物暈眩；隊員也會被閃到（站著不動、不攻擊）。生命體沒有效果。落在深水裡沒有效果。
   - 雷電彈：直線打中的怪物觸電受傷、麻痺，電流再跳到附近幾隻；打到的地方旁邊有隊員也會被電到。
   - 治療彈：直線打中誰就補誰的 HP（隊員、怪物都會補；暴走的隊員也補）。瞄準線上有隊員就優先補隊員，前面擋著怪物也會穿過去。
   - 黏著彈：直線打出去，落地（打中怪物就落在牠腳下）噴出一灘黏膠，留在地上 BULLETS.sticky.stick 秒。
     踩進去的都會變很慢：怪物、溫特、隊員都一樣（js/build.js 的 slowFactorAt 問 glueSlowAt）。飛在空中的人面蝶、珍珠小童，鑽在地底的版權老鼠不受影響。
   - 擊退彈：直線打中的怪物被往後推開；推去撞到牆壁或建築：暈一下、再受一點傷。
     推到捷運軌道邊：掉進軌道裡（js/mrt-track.js 的 trackKnockFall），不算撞牆。
     推到深水邊：掉進水裡（js/pool-monster-fall.js 的 poolMonsterKnockIn），不算撞牆；會溺水還是游回來照怪物種類。
     推不動：鳥頭大隊長、葫蘆猴（unpushable）、躲在洞裡的版權老鼠（knockMul 0）；生命體、虱目魚小子比較重，推得比較近；
     人面蝶飛在空中：推得開，但會飛過牆，不會撞牆；生命體撞牆不會暈（noStun）。
   - 混亂彈：直線打中的怪物陷入混亂 BULLETS.confuse.confuse 秒：不理溫特和隊員，改打身邊其他怪物（js/enemy-ai.js 的 stepConfusedEnemy）；
     被牠打到的怪物會回手打牠 brawl 秒（自相殘殺）。大型怪物一半時間；頭目、生命體沒有效果。子彈會穿過隊員。
   - 數量存在 equipState.bullets（js/flare.js 的 bulletCount／addBullets）；每種的數值在 data/equipment.js 的 BULLETS。
*/
// 射程、火海／著火每秒傷害、大型怪物門檻：數字在 data/bullet-tuning.js（🔫 彈藥編輯器改），這裡只是照著拿；飛行秒數、拋物線高度、飛行速度、命中半徑是手感，留在這裡
const SPECIAL_GUN = {
  incendiary: { range: BULLETS.incendiary.range, flight: [.32, .7], arc: [24, 70], fireDps: BULLETS.incendiary.fireDps, burnDmg: BULLETS.incendiary.burnDmg },   // 最遠幾格、飛行秒數（近～遠）、拋物線高度、火海每秒傷害、著火每秒傷害
  tranq: { range: BULLETS.tranq.range, speed: 1100, hitR: 16, bigHp: BULLET_TUNING.bigHp },   // 最遠幾格、飛行速度（混亂彈也用這個）、命中判定半徑、血量多少以上算大型怪物
};
// 對怪物的效果倍率（data/equipment.js 的 BULLET_FOE_MUL）：只用在打怪物的數字上，打到隊員、溫特的照原本
const foeMul = v => v * (typeof BULLET_FOE_MUL !== 'undefined' ? BULLET_FOE_MUL : 1) * (typeof equipAtkMul === 'function' ? equipAtkMul() : 1);   // 戰術手套：溫特的攻擊力加成
// 舊的：武器有沒有拿到（開發工坊、背包現在只有手槍）
function weaponOwned(id) { const w = WEAPON_UPGRADES[id]; if (w && w.removed) return false;
  return !w || !w.field || (typeof equipState !== 'undefined' && (equipState.weapons[id] || 0) > 0); }

// ---- 取得：上鎖的置物箱打開時（js/storage-lockers.js 呼叫）----
// chance：找到的機率（沒給＝置物櫃的 GUN_FINDS.ammo；彈藥箱傳 AMMO_CRATE_LOOT.ammo）；where：飄字說在哪裡找到
// count：一次給幾發（沒給＝照 GUN_FINDS.ammoFind，置物櫃用；彈藥箱傳 AMMO_CRATE_LOOT.ammoCount＝一組）
function tryGunFind(x, y, chance = GUN_FINDS.ammo, where = '置物箱', count) {
  if (MAP_SAFE || Math.random() >= chance) return false;
  const kinds = GUN_FINDS.kinds.filter(id => BULLETS[id] && !BULLETS[id].removed && bulletRoom(id) > 0);   // 彈藥包放不下的不會再找到
  if (!kinds.length) return false;
  const id = kinds[Math.floor(Math.random() * kinds.length)];
  return grantBullets(id, count || GUN_FINDS.ammoFind[id] || 1, '在' + where + '裡找到', x, y) > 0;   // 真的拿到回傳 true（置物櫃一次只給一樣）
}
// 拿到子彈：第一次拿到跳說明；回傳加了幾發
function grantBullets(id, n, how, x, y) {
  const b = BULLETS[id]; if (!b) return 0;
  const first = !bulletOwned(id), got = addBullets(id, n);
  // 第一次拿到跳說明；從置物櫃、彈藥箱開出來的每次都跳（不然開到拿過的子彈會被當成「空的」）
  if ((first || (typeof itemIntroFromLocker !== 'undefined' && itemIntroFromLocker)) && typeof itemIntroForBullet === 'function') itemIntroForBullet(id, got);
  if (typeof battleGot === 'function') battleGot(b.icon + ' ' + b.name, null, got);
  systemNotice((how || '找到') + b.icon + ' ' + b.name + ' +' + got + (first ? '！滾輪可以換成這種子彈' : '（現在 ' + bulletCount(id) + ' 發）'));
  if (x != null) flash(b.icon + ' ' + b.name + ' +' + got, x, y - 10, b.color, 1.2);   // 飄字位置：箱子上緣往上 10px（原本 40px 太高）
  if (first) SFX.play('favorUp', .8, 'gun-get');
  return got;
}

// ---- 開火（player-attack.js 的 updatePlayerAttack 呼叫）----
function updateSpecialGun(id, p, dt, aim, canFire) {
  if (!canFire) return;
  if (!bulletReady(id)) { dryFire(p, aim, id); return; }
  useBullet(id);
  const b = BULLETS[id];
  const fire = { incendiary: fireIncendiary, tranq: fireTranq, split: fireSplit, flash: fireFlashBang, shock: fireShock, heal: fireHeal, sticky: fireSticky, knock: fireKnock, confuse: fireConfuse }[id];
  if (fire) fire(p, aim, b);
  p.atkCd = gunSpecialGap(b.gap);   // 狙擊槍：兩發至少隔久一點
}
function aimPose(p, ang) {
  p.dir = Math.abs(Math.cos(ang)) >= Math.abs(Math.sin(ang)) ? (Math.cos(ang) < 0 ? 'left' : 'right') : (Math.sin(ang) < 0 ? 'back' : 'front');
  p.gunT = .45; gunSpecialKick(p, ang);   // 後座力（狙擊槍比較大；js/player-attack.js）
  if (typeof ringRecoil === 'function') ringRecoil(p, ang);   // 坐泳圈：每種特殊子彈開一槍也會往後飄（js/water-monsters.js）
}
// 沿著瞄準線走，碰到牆就停在牆前；回傳能走多遠
function clearDistance(p, ang, want) {
  let dist = 0;
  for (let d = 8; d <= want; d += 8) {
    const [c, r] = cellAt(p.x + Math.cos(ang) * d, p.y + Math.sin(ang) * d);
    if (!inGrid(c, r) || (isWall(c, r) && !(typeof finalPillarSeeThroughCell === 'function' && finalPillarSeeThroughCell(c, r)))) break;   // 最終關卡核心柱的擋路格：子彈打得過去（不然從柱子下面打不到柱身，js/final-pillar.js）
    dist = d;
  }
  return dist;
}

// ---- 燃燒彈 ----
function fireIncendiary(p, aim, lv) {
  const S = SPECIAL_GUN.incendiary, ang = Math.atan2(aim.y - p.y, aim.x - p.x);
  const dist = clearDistance(p, ang, Math.min(Math.hypot(aim.x - p.x, aim.y - p.y), S.range * CELL)), k = dist / (S.range * CELL);
  aimPose(p, ang);
  const { x: mx, y: my } = gunMuzzleAt(p, ang);
  (G.incShots = G.incShots || []).push({ floor: actorFloor(p), x0: mx, y0: my, x1: p.x + Math.cos(ang) * dist, y1: p.y + Math.sin(ang) * dist, t: 0,
    T: S.flight[0] + (S.flight[1] - S.flight[0]) * k, h: S.arc[0] + (S.arc[1] - S.arc[0]) * k, lv });
  G.effects.push({ muzzle: true, x: mx, y: my, ang, life: .12, life0: .12 });
  addLightFlash('muzzle', mx, my, 1.4);
  sfx('shotIncendiary');
}
function incendiaryLand(s) {
  if (typeof shotLandsInWater === 'function' && shotLandsInWater(s.x1, s.y1, s.floor, true)) return;   // 落在深水裡：立刻熄掉，不起火（js/swim-ring.js）
  withBlastFloor(s.floor, () => incendiaryLandNow(s));
}   // 燃燒彈在溫特那一層起火（js/pathfinding.js）
function incendiaryLandNow(s) {
  const x = s.x1, y = s.y1, R = s.lv.r * CELL, S = SPECIAL_GUN.incendiary;
  addOilFire(x, y, R, s.lv.burn, S.fireDps, foeMul(S.fireDps));   // 火海燙隊員照原本，燒怪物乘倍率
  igniteSlicksNear(x, y, R);
  if (typeof burnLifePilesNear === 'function') burnLifePilesNear(x, y, R);   // 生命體碎掉的那堆：燒成灰（js/lifeform.js）
  if (typeof hitHangiCapsAt === 'function') hitHangiCapsAt(x, y, 6);
  if (s.lv.ignite) for (const e of G.enemies) {   // ignite：被炸到的怪物身上著火
    if (e.dead || !blastHits(e) || Math.hypot(e.x - x, (e.y - y) / .7) > R) continue;
    e.burnT = Math.max(e.burnT || 0, foeMul(s.lv.ignite)); e.burnDmg = Math.max(1, Math.round(foeMul(S.burnDmg) * (typeof elementHitMul === 'function' ? elementHitMul(e, 'fire') : 1))); e.burnTick = 1;   // 屬性相剋：水系燒傷 ×0.75、草系 ×1.25
  }
  for (let i = 0; i < 7; i++) { const a = Math.random() * Math.PI * 2, rr = Math.random() * R * .7; spawnFlameBurst(x + Math.cos(a) * rr, y + Math.sin(a) * rr * .6, 1); }
  G.effects.push({ ring: true, x, y, r: 6, r2: R, life: .3, life0: .3, color: '#ff9a3c' });
  addLightFlash('flame', x, y, 1.3);
  if (typeof nearbyImpact === 'function') nearbyImpact(x, y, 4, .08);
  if (typeof sfxAt === 'function') sfxAt('hitIncendiary', x, y, 1, 'incendiary-land');
}

// ---- 麻醉針 ----
function fireTranq(p, aim, lv) {
  const S = SPECIAL_GUN.tranq, ang = Math.atan2(aim.y - p.y, aim.x - p.x), want = gunBulletRange(S.range) * CELL;   // gunBulletRange：狙擊槍打出去射程變遠（js/equipment.js）
  aimPose(p, ang);
  const dist = clearDistance(p, ang, want);
  // 沿路線找第一個打到的：怪物、或隊員（暴走的、沒暴走的都會被打到）
  const cands = [];
  for (const e of G.enemies) if (!e.dead && e.hp > 0) cands.push(e);
  for (const t of G.towers) if (t.hp > 0 && !t.eatenBy) cands.push(t);
  const { target, d: hitD } = lineHit(p, ang, dist, cands, S.hitR);
  const { x: mx, y: my } = gunMuzzleAt(p, ang);
  let x1 = p.x + Math.cos(ang) * hitD, y1 = p.y + Math.sin(ang) * hitD;
  if (!target) { const cap = shotOpensHangiCap(p, ang, hitD); if (cap) { x1 = cap.x; y1 = cap.y; } }   // 麻醉針打到順順宮帽：打開
  (G.tranqDarts = G.tranqDarts || []).push({ floor: actorFloor(p), x0: mx, y0: my, x1, y1, ang, t: 0, T: gunShotTime(Math.max(.04, hitD / S.speed)), target, lv });
  G.effects.push({ muzzle: true, x: mx, y: my, ang, life: .05, life0: .05 });
  sfx('shotTranq');   // 以前用 18% 音量播，幾乎聽不到
}
function tranqHit(o, lv) {
  if (G.towers.includes(o)) {   // 隊員：睡著（暴走的醒來恢復正常；沒暴走的就只是睡一下，負荷不變）
    if (o.hp <= 0 || o.eatenBy) return false;
    const wasBerserk = o.berserk;
    if (wasBerserk) { o.berserk = false; o.taint = Math.min(o.taint, 55); }
    o.sleepT = Math.max(o.sleepT || 0, lv.sleep);
    o.meleeSwing = null; o.gunSwing = null; o.target = null; o.moving = false;
    if (typeof mothTranqSleep === 'function') mothTranqSleep(o);   // 播跟睡眠鱗粉一樣的睡覺動畫：搖晃、閉眼、倒在地上、醒來爬起來（js/human-face-butterfly.js）
    flash('💤', o.x, o.y - 44, '#b9a7ff', 1);   // 不設 hitT：隊員的 hitT＝被怪物打（行軍床、反擊都看它）
    sentryStatus(o, wasBerserk ? '睡著了……' : '被麻醉針打中，睡著了……', '#b9a7ff');
    return true;
  }
  if (o.dead || o.hp <= 0) return false;
  if (tranqProof(o)) { flash('沒有效果', o.x, o.y - 40 - (o.mothBoss ? o.slimeLift || 0 : 0), '#9aa4b2'); return false; }   // 生命體（葫蘆猴例外，見 sleepFlashProof）
  const dur = isDifficultyBoss(o) ? lv.bossSleep : foeMul(lv.sleep) * ((o.maxhp || 0) >= SPECIAL_GUN.tranq.bigHp ? .5 : 1);   // BOSS：固定秒數，不乘倍率、不減半（🔫 彈藥編輯器「對 BOSS 睡眠時間」）
  if (!(dur > 0)) { flash('沒有效果', o.x, o.y - 40, '#9aa4b2'); return false; }   // 隊員睡的秒數在上面，照原本
  o.stunT = Math.max(o.stunT || 0, dur); o.sleepT = Math.max(o.sleepT || 0, dur); o.shockT = 0;
  o.hitT = Math.max(o.hitT || 0, .12); o.hitColor = '#b9a7ff';
  flash('💤', o.x, o.y - 44, '#b9a7ff', 1);
  return true;
}
function tranqLand(s) {
  const hits = new Set();
  if (s.target && tranqHit(s.target, s.lv)) { hits.add(s.target); if (typeof sfxAt === 'function') sfxAt('hitTranq', s.x1, s.y1, 1, 'tranq-hit'); }
  G.effects.push({ ring: true, x: s.x1, y: s.y1, r: 2, r2: 8, life: .14, life0: .14, color: '#c9b8ff' });
  if (!s.lv.mist || !s.target) return;
  const R = s.lv.mist * CELL;   // mist：麻醉霧，附近的也一起睡
  for (const o of [...G.enemies, ...G.towers]) if (!hits.has(o) && onFloor(s.floor, o) && Math.hypot(o.x - s.x1, o.y - s.y1) <= R) tranqHit(o, s.lv);   // 麻醉霧只飄在溫特那一層
  G.effects.push({ ring: true, x: s.x1, y: s.y1, r: 8, r2: R, life: .5, life0: .5, color: '#b9a7ff' });
  for (let i = 0; i < 10; i++) { const a = Math.random() * Math.PI * 2, rr = Math.random() * R * .8;
    G.effects.push({ ember: true, x: s.x1 + Math.cos(a) * rr, y: s.y1 + Math.sin(a) * rr * .6, vx: (Math.random() - .5) * 20, vy: -10 - Math.random() * 15, r: 4 + Math.random() * 4, life: .9, life0: .9, color: 'rgba(190,170,255,.55)' }); }
}

// ---- 共用：沿瞄準線找第一個打到的（腳底或身體中心離線夠近就算）----
function lineHit(p, ang, maxD, cands, hitR, noMiss) {   // noMiss＝打偏已經擲過了，這次不要再擲（治療彈分兩次找目標時用）
  let target = null, d = maxD;
  if (!noMiss && typeof mothPlayerMisses === 'function' && mothPlayerMisses(p)) return { target, d };   // 吸了人面蝶的混亂鱗粉：八成打偏（js/human-face-butterfly.js）
  for (const o of cands) {
    if ((G.enemies.includes(o) || G.towers.includes(o)) && !onFloor(actorFloor(p), o)) continue;   // 特殊彈只打得到同一層的怪物、隊員（陸橋上／下打不到）；核心、油桶這些照原本
    const b = o.hitBox ? o.hitBox : o.hitPt ? { cx: o.hitPt.x, cy: o.hitPt.y } : typeof targetBodyBox === 'function' && (G.enemies.includes(o) || G.cores.includes(o)) ? targetBodyBox(o) : { cx: o.x, cy: o.y - 20 };   // 核心浮在空中：看畫面上的身體
    for (const [px, py] of [[o.x, o.y], [b.cx, b.cy]]) {
      const along = (px - p.x) * Math.cos(ang) + (py - p.y) * Math.sin(ang);
      if (along < 0 || along > d) continue;
      const off = Math.abs(-(px - p.x) * Math.sin(ang) + (py - p.y) * Math.cos(ang));
      if (off <= hitR) { target = o; d = along; break; }
    }
    // 瞄準線穿過畫面上的身體範圍也算打中（跟一般子彈一樣：點在身上就打得到）。
    // 以前只看腳底和身體正中心兩個點，像魚頭王這種很大隻、又會跳到空中的，打在身上也常常算沒打中。
    if (target !== o && b.x0 != null) {
      const along = lineEnterBox(p, ang, b);
      if (along != null && along <= d) { target = o; d = along; }
    }
  }
  return { target, d };
}
// 從 p 往 ang 方向射出去的線，碰到方框 b（x0, y0, x1, y1）的距離；碰不到回傳 null
function lineEnterBox(p, ang, b) {
  const dx = Math.cos(ang), dy = Math.sin(ang);
  let t0 = 0, t1 = Infinity;
  for (const [o, v, lo, hi] of [[p.x, dx, b.x0, b.x1], [p.y, dy, b.y0, b.y1]]) {
    if (Math.abs(v) < 1e-9) { if (o < lo || o > hi) return null; continue; }
    let a = (lo - o) / v, c = (hi - o) / v; if (a > c) [a, c] = [c, a];
    t0 = Math.max(t0, a); t1 = Math.min(t1, c);
    if (t0 > t1) return null;
  }
  return t0;
}
const liveEnemies = () =>G.enemies.filter(e => !e.dead && e.hp > 0);
const bodyPoint = o => o.hitPt ? o.hitPt : (G.enemies.includes(o) || G.cores.includes(o)) && typeof targetBodyBox === 'function' ? (b => ({ x: b.cx, y: b.cy }))(targetBodyBox(o)) : { x: o.x, y: o.y - 20 };

// ---- 分裂彈、雷電彈也打得到「一般子彈打得到的東西」（js/player-attack.js 的 updatePlayerAttack）----
// 怪物以外：異質核心（躲在順順宮帽裡、被珍珠大童抱著、泡在深水裡的打不到，跟一般子彈一樣）、
// 絲瓜女王吊在空中的核心（打的是吊著它的藤蔓）、油桶／油箱、異質礦、石頭、霧樹的紫水晶、珍珠大童的大珍珠
function bulletShotTargets() {
  const list = liveEnemies();
  for (const c of G.cores || []) {
    if (c.dead || c.hidden || c.carried || c.hp <= 0) continue;
    if (typeof poolCoreSubmerged === 'function' && poolCoreSubmerged(c)) continue;
    const rec = typeof loofahHangRec === 'function' ? loofahHangRec(c) : null;
    if (rec) { if (!rec.vineProxy) rec.vineProxy = { lqVineRef: rec }; Object.assign(rec.vineProxy, { x: c.x, y: c.y, hitPt: { x: c.x, y: c.y - rec.h } }); list.push(rec.vineProxy); }   // 吊著的核心：畫面上在 rec.h 那麼高的地方
    else list.push(c);
  }
  for (const o of G.obstacles || []) {
    if (o.hp <= 0) continue;
    if (typeof oilItem === 'function' && oilItem(o)) list.push(oilProxy(o));
    else if (o.ore && typeof oreProxy === 'function') list.push(oreProxy(o));
    else if (typeof isRock === 'function' && isRock(o)) list.push(rockProxy(o));
  }
  for (const t of G.fogTrees || []) if (!t.burnt && typeof fogCrystalProxy === 'function') { const px = fogCrystalProxy(t); px.hitPt = { x: px.x, y: px.y }; list.push(px); }
  const fpShield = typeof finalPillarShieldProxy === 'function' ? finalPillarShieldProxy(G.player) : null;   // 塔防波次中的核心柱防護罩：打得到但不扣血（js/final-pillar.js）
  if (fpShield) list.push(fpShield);
  for (const bp of G.bigPearls || []) {
    if (!bp.shotProxy) bp.shotProxy = { bigPearlRef: bp };
    Object.assign(bp.shotProxy, { x: bp.x, y: bp.y, hitPt: typeof bigPearlBody === 'function' ? bigPearlBody(bp) : { x: bp.x, y: bp.y } });
    list.push(bp.shotProxy);
  }
  return list;
}
// 打中的是不是「怪物以外的東西」（油桶、礦、石頭、水晶、大珍珠、吊核心的藤蔓）：是就照一般子彈的方式處理，回傳 true
function bulletHitProp(o, dmg, p) {
  if (o.oilRef) { damageOil(o.oilRef, dmg, 'player'); return true; }
  if (o.oreRef) { pistolHitOre(o.oreRef, dmg); return true; }
  if (o.rockRef) { damageRock(o.rockRef, dmg, 'player'); return true; }
  if (o.fogTreeRef) { damageFogCrystal(o.fogTreeRef, dmg); return true; }
  if (o.bigPearlRef) { shootBigPearl(o.bigPearlRef, p.x, p.y); return true; }
  if (o.lqVineRef) { loofahCoreVineHit(o.lqVineRef, p.x); return true; }
  if (o.fpShieldRef) { finalPillarShieldHit(o.hitPt.x, o.hitPt.y); return true; }   // 核心柱的防護罩：閃一下、提示受保護
  return false;
}
// 特殊子彈打中任何東西：怪物＝bulletHurtEnemy；核心＝跟一般子彈一樣（叫醒、扣血）；其他照 bulletHitProp
function bulletHitAny(o, dmg, col, p, hitSound) {
  if (bulletHitProp(o, dmg, p)) return;
  if (G.cores.includes(o)) { if (typeof playerShootCore === 'function') playerShootCore(p, o, dmg, 0, col); return; }
  bulletHurtEnemy(o, dmg, col, p, hitSound);
}
// 子彈打中怪物：扣血、吸仇恨、閃色、跳數字（跟一般子彈一樣）
function bulletHurtEnemy(e, dmg, col, p, hitSound = 'monsterHit') {   // hitSound：怪物沒有專屬「被打」音效時播的（分裂彈＝hitSplit）
  e.hp -= dmg;
  if (typeof battleMarkHit === 'function') battleMarkHit(e, PLAYER_CHARACTER);   // 戰績：溫特打中（js/tpad-battle-log.js）
  if (!(e.playerAggroT > 0)) e.alertT = ENEMY_ALERT_TIME;
  e.playerAggroT = PLAYER_ATK.aggro;
  e.hitT = Math.max(e.hitT || 0, .14); e.hitColor = col;
  enemyHitReact(e, p.x, p.y, false);
  flashDmg('-' + Math.round(dmg), e.x, e.y - 26, col);
  if (typeof sfxMonsterHit === 'function') sfxMonsterHit(e, .4, 'player', hitSound);
}
// 子彈波及隊員（雷電彈）：照防禦打折
function bulletHurtTower(t, dmg, col) {
  if (t.hp <= 0) return;
  const def = Math.max(0, Math.min(.75, TYPES[t.type]?.defense || 0)), hurt = dmg * (1 - def);
  t.hp = Math.max(0, t.hp - hurt); t.hitT = Math.max(t.hitT || 0, .2); t.hitColor = col;
  flashDmg('-' + Math.round(hurt), t.x, t.y - 30, col);
  if (t.hp <= 0) { t.target = null; sentryStatus(t, '失去戰鬥能力', '#ff5b6e', true, '被雷電彈波及'); }
}

// ---- 分裂彈：扇形噴出好幾顆小子彈 ----
// 沒打到怪物時：沿著子彈的路線打到順順宮帽就把它打開（跟一般手槍一樣，js/hangi-bao.js），回傳命中點；沒打到回傳 null
function shotOpensHangiCap(p, ang, d) {
  if (typeof shootHangiCapOnLine !== 'function') return null;
  return shootHangiCapOnLine(p.x, p.y, p.x + Math.cos(ang) * d, p.y + Math.sin(ang) * d);
}
function fireSplit(p, aim, b) {
  const ang = Math.atan2(aim.y - p.y, aim.x - p.x), range = b.range * CELL, hits = new Map();
  aimPose(p, ang);
  const { x: mx, y: my } = gunMuzzleAt(p, ang), cands = bulletShotTargets();   // 跟一般子彈一樣：核心、油桶、礦…都打得到
  for (let i = 0; i < b.pellets; i++) {
    const a = ang + (b.pellets > 1 ? (i / (b.pellets - 1) - .5) * b.spread : 0) + (Math.random() - .5) * .05;
    const dist = clearDistance(p, a, range), r = lineHit(p, a, dist, cands, 14);
    let ex = p.x + Math.cos(a) * r.d, ey = p.y + Math.sin(a) * r.d;
    if (r.target) { const hp = bodyPoint(r.target); if (r.target.hitPt || G.cores.includes(r.target)) { ex = hp.x; ey = hp.y; } }   // 浮在空中的（核心、水晶…）：彈道畫到身上
    if (!r.target && typeof shootFishEggOnLine === 'function') { const egg = shootFishEggOnLine(p.x, p.y, ex, ey); if (egg) { ex = egg.x; ey = egg.y; } }   // 彈丸打到魚卵：引爆（跟一般子彈一樣，js/clownfish.js）
    if (!r.target) { const cap = shotOpensHangiCap(p, a, r.d); if (cap) { ex = cap.x; ey = cap.y; } }   // 彈丸打到順順宮帽：打開
    G.effects.push({ bullet: true, x1: mx, y1: my, x2: ex, y2: ey, life: .08, life0: .08, color: b.color });
    // 散彈：每顆照打到的距離打折（near 格內全傷害，到射程盡頭剩 farMul 倍）；近距離扇形還沒散開，幾乎每顆都打得到
    const fall = Math.max(0, Math.min(1, (r.d - (b.near || 0) * CELL) / Math.max(1, range - (b.near || 0) * CELL)));
    const pelletDmg = foeMul(b.dmg) * (1 - fall * (1 - (b.farMul ?? 1)));
    if (r.target) { hits.set(r.target, (hits.get(r.target) || 0) + pelletDmg); G.effects.push({ ring: true, x: ex, y: ey, r: 2, r2: 7, life: .12, life0: .12, color: b.color }); }
  }
  for (const [e, dmg] of hits) bulletHitAny(e, Math.round(dmg), b.color, p, 'hitSplit');
  G.effects.push({ muzzle: true, x: mx, y: my, ang, life: .09, life0: .09 });
  addLightFlash('muzzle', mx, my, 1.2);
  if (typeof spawnShellCasing === 'function') spawnShellCasing(mx, my, ang);
  sfx('shotSplit');
}

// ---- 閃光彈：拋過去，落地爆出強光（敵我都暈）----
function fireFlashBang(p, aim, b) {
  const S = SPECIAL_GUN.incendiary, ang = Math.atan2(aim.y - p.y, aim.x - p.x), range = b.range * CELL;
  const dist = clearDistance(p, ang, Math.min(Math.hypot(aim.x - p.x, aim.y - p.y), range)), k = dist / range;
  aimPose(p, ang);
  const { x: mx, y: my } = gunMuzzleAt(p, ang);
  (G.flashShots = G.flashShots || []).push({ floor: actorFloor(p), x0: mx, y0: my, x1: p.x + Math.cos(ang) * dist, y1: p.y + Math.sin(ang) * dist, t: 0,
    T: S.flight[0] + (S.flight[1] - S.flight[0]) * k, h: S.arc[0] + (S.arc[1] - S.arc[0]) * k, lv: b });
  G.effects.push({ muzzle: true, x: mx, y: my, ang, life: .1, life0: .1 });
  sfx('shotFlash');
}
function flashBangLand(s) {
  if (shotLandsInWater(s.x1, s.y1, s.floor, true)) return;   // 落在深水裡：沒有效果，不會閃（js/swim-ring.js）
  const x = s.x1, y = s.y1, R = s.lv.r * CELL, stun = s.lv.stun;
  for (const e of liveEnemies()) {
    if (!onFloor(s.floor, e) || Math.hypot(e.x - x, (e.y - y) / .8) > R) continue;   // 不同樓層閃不到
    if (sleepFlashProof(e)) { flash('沒有效果', e.x, e.y - 40, '#9aa4b2'); continue; }   // 生命體（葫蘆猴例外，見 sleepFlashProof）
    const dur = isDifficultyBoss(e) ? s.lv.bossStun : foeMul(stun) * ((e.maxhp || 0) >= SPECIAL_GUN.tranq.bigHp ? .5 : 1);   // BOSS：固定秒數，不乘倍率、不減半（🔫 彈藥編輯器「對 BOSS 暈眩時間」）
    if (!(dur > 0)) { flash('沒有效果', e.x, e.y - 40, '#9aa4b2'); continue; }   // 隊員被閃到的秒數另外設（allyStun），在下面
    e.stunT = Math.max(e.stunT || 0, dur); e.dazeT = Math.max(e.dazeT || 0, dur);
    e.hitT = Math.max(e.hitT || 0, .2); e.hitColor = '#ffffff';
  }
  for (const t of G.towers) {   // 隊員也被閃到
    if (t.hp <= 0 || !onFloor(s.floor, t) || Math.hypot(t.x - x, (t.y - y) / .8) > R) continue;
    t.dazeT = Math.max(t.dazeT || 0, Number.isFinite(s.lv.allyStun) ? s.lv.allyStun : stun); t.target = null; t.moving = false;   // 隊員暈的秒數另外設（allyStun，🔫 彈藥編輯器）
    sentryStatus(t, '被閃到了！', '#fff6a8');
  }
  G.effects.push({ ring: true, x, y, r: 10, r2: R, life: .35, life0: .35, color: '#fffbe0' });
  G.effects.push({ ring: true, x, y, r: 4, r2: R * .6, life: .22, life0: .22, color: '#ffffff' });
  for (let i = 0; i < 14; i++) { const a = Math.random() * Math.PI * 2, sp = 90 + Math.random() * 120;
    G.effects.push({ ember: true, spark: true, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .7, r: 1.6, life: .3, life0: .3, color: '#fff6c8' }); }
  addLightFlash('lightning', x, y, 3);
  G.flashBangs = G.flashBangs || []; G.flashBangs.push({ x, y, t: .45, T: .45, R });   // 畫面上的白光（drawFlashBangs）
  if (typeof nearbyImpact === 'function') nearbyImpact(x, y, 3, .06);
  if (typeof sfxAt === 'function') { sfxAt('hitFlash', x, y, 1, 'flashbang'); sfxAt('glassBreak3', x, y, .25, 'flashbang-ring'); }
}

// ---- 雷電彈：直線打中，電流跳到附近的怪物；旁邊的隊員也會被電到 ----
function fireShock(p, aim, b) {
  const ang = Math.atan2(aim.y - p.y, aim.x - p.x);
  aimPose(p, ang);
  const dist = clearDistance(p, ang, 9 * CELL), r = lineHit(p, ang, dist, bulletShotTargets(), 16);   // 跟一般子彈一樣：核心、油桶、礦…都打得到
  const { x: mx, y: my } = gunMuzzleAt(p, ang);
  const lineEnd = { x: p.x + Math.cos(ang) * r.d, y: p.y + Math.sin(ang) * r.d };
  const eggHit = r.target || typeof shootFishEggOnLine !== 'function' ? null : shootFishEggOnLine(p.x, p.y, lineEnd.x, lineEnd.y);   // 電到魚卵：引爆（js/clownfish.js）
  const capHit = r.target || eggHit ? null : shotOpensHangiCap(p, ang, r.d);   // 電擊打到順順宮帽：打開
  const end = r.target ? bodyPoint(r.target) : eggHit || capHit || lineEnd;
  G.effects.push({ bullet: true, x1: mx, y1: my, x2: end.x, y2: end.y, life: .12, life0: .12, color: b.color });
  G.effects.push({ muzzle: true, x: mx, y: my, ang, life: .08, life0: .08 });
  sfx('shotShock');
  const struck = [];   // 被電到的地方（隊員在旁邊就會被波及）
  if (r.target && bulletHitProp(r.target, Math.round(foeMul(b.dmg)), p)) {   // 打到油桶、礦、石頭、水晶、大珍珠、吊核心的藤蔓：照一般子彈處理，電流不往外跳
    spawnLightningBolt(end.x, end.y + 10, .6); struck.push({ x: r.target.x, y: r.target.y });
  } else if (r.target) {
    const hits = [r.target];
    for (let k = 0; k < b.chain; k++) {   // 跳到離上一隻最近、還沒被電到的怪物
      const cur = hits[hits.length - 1]; let next = null, nd = b.chainR * CELL;
      for (const e of liveEnemies()) { if (hits.includes(e) || !sameFloor(e, cur)) continue; const d = Math.hypot(e.x - cur.x, e.y - cur.y); if (d < nd) { nd = d; next = e; } }
      if (!next) break;
      const a = bodyPoint(cur), c = bodyPoint(next);
      G.effects.push({ bullet: true, x1: a.x, y1: a.y, x2: c.x, y2: c.y, life: .18, life0: .18, color: '#d8f4ff' });
      hits.push(next);
    }
    hits.forEach((e, i) => {
      if (G.cores.includes(e)) {   // 異質核心：跟一般子彈一樣叫醒、扣血（不會麻痺）；電流再跳到旁邊的怪物
        playerShootCore(p, e, Math.round(foeMul(b.dmg)), 0, b.color);
        const bp = bodyPoint(e); spawnLightningBolt(bp.x, bp.y + 10, .6); struck.push(e);
        return;
      }
      const dmg = Math.round(foeMul(b.dmg) * (i ? .7 : 1) * (e.shockResist ?? 1) * (typeof elementHitMul === 'function' ? elementHitMul(e, 'shock') : 1));   // 水系怪物雷電傷害 ×1.25   // 波及隊員的傷害在下面，照原本   // 跳出去的弱一點；不怕電的（小丑魚）只吃 shockResist 倍
      bulletHurtEnemy(e, dmg, b.color, p);
      if (!e.noStun && e.shockResist == null) {
        const stun = isDifficultyBoss(e) ? b.bossStun : foeMul(b.stun);   // BOSS：固定秒數，不乘倍率（🔫 彈藥編輯器「對 BOSS 麻痺時間」）
        e.stunT = Math.max(e.stunT || 0, stun); e.shockT = Math.max(e.shockT || 0, stun);
      }
      if (typeof waterShockStun === 'function') waterShockStun(e);   // 水系怪物：麻痺 1.5 秒、打斷正在出的招   // 不怕電的不會麻痺
      const bp = bodyPoint(e); spawnLightningBolt(bp.x, bp.y + 10, .6); struck.push(e);
    });
  } else struck.push({ x: end.x, y: end.y });
  for (const t of G.towers) {   // 波及隊員：離被電到的地方一格內
    if (t.hp <= 0 || !onFloor(actorFloor(p), t) || !struck.some(o => Math.hypot(t.x - o.x, t.y - o.y) <= CELL * 1.1)) continue;   // 不同樓層電不到
    bulletHurtTower(t, b.dmg * .6, b.color); t.dazeT = Math.max(t.dazeT || 0, .6);
    sentryStatus(t, '被電到了！', b.color);
  }
  addLightFlash('lightning', end.x, end.y, 1);
  if (typeof sfxAt === 'function') sfxAt('hitShock', end.x, end.y, 1, 'shock-bullet');
}

// ---- 治療彈：打中誰就補誰 ----
function fireHeal(p, aim, b) {
  const ang = Math.atan2(aim.y - p.y, aim.x - p.x);
  aimPose(p, ang);
  // 隊員優先：瞄準線上只要有隊員，就算前面擋著怪物也直接補到隊員（隊員被怪物圍住時才補得到）；
  // 線上沒有隊員才看怪物。打偏（人面蝶鱗粉）只擲一次。
  const dist = clearDistance(p, ang, gunBulletRange(10) * CELL);   // 狙擊槍：射程變遠
  const missed = typeof mothPlayerMisses === 'function' && mothPlayerMisses(p);
  let r = missed ? { target: null, d: dist } : lineHit(p, ang, dist, G.towers.filter(t => t.hp > 0), 18, true);
  if (!missed && !r.target) r = lineHit(p, ang, dist, liveEnemies(), 18, true);
  const { x: mx, y: my } = gunMuzzleAt(p, ang);
  const end = r.target ? bodyPoint(r.target) : { x: p.x + Math.cos(ang) * r.d, y: p.y + Math.sin(ang) * r.d };
  G.effects.push({ bullet: true, x1: mx, y1: my, x2: end.x, y2: end.y, life: gunShotTime(.14), life0: gunShotTime(.14), color: b.color });
  G.effects.push({ muzzle: true, x: mx, y: my, ang, life: .06, life0: .06 });
  G.effects.push({ ring: true, x: end.x, y: end.y, r: 3, r2: r.target ? 22 : 10, life: .3, life0: .3, color: b.color });
  sfx('shotHeal');
  if (r.target) {
    const o = r.target, before = o.hp;
    o.hp = Math.min(o.maxhp || o.hp + b.heal, o.hp + b.heal);
    const got = Math.round(o.hp - before), enemy = G.enemies.includes(o);
    flash('+' + got, o.x, o.y - (enemy ? 30 : 40), enemy ? '#ff9a9a' : b.color, 1);
    if (enemy) flash('幫怪物補血了……', o.x, o.y - 56, '#ff9a9a', 1.2);
    for (let i = 0; i < 8; i++) G.effects.push({ ember: true, x: end.x + (Math.random() - .5) * 18, y: end.y + (Math.random() - .5) * 10, vx: (Math.random() - .5) * 12, vy: -20 - Math.random() * 25, r: 2 + Math.random() * 2, life: .7, life0: .7, color: b.color });
    sfx('hitHeal');
  } else sfx('switch');
}

// ---- 黏著彈：直線飛出去，落地噴出一灘黏膠（敵我都黏）----
const glueTargets = () => liveEnemies().filter(e => !(typeof burrowUnderground === 'function' && burrowUnderground(e)));   // 鑽在地底的打不到
function fireSticky(p, aim, b) {
  const ang = Math.atan2(aim.y - p.y, aim.x - p.x);
  aimPose(p, ang);
  const dist = clearDistance(p, ang, Math.min(Math.hypot(aim.x - p.x, aim.y - p.y), b.range * CELL)), r = lineHit(p, ang, dist, glueTargets(), 16);
  const { x: mx, y: my } = gunMuzzleAt(p, ang);
  const end = r.target ? { x: r.target.x, y: r.target.y } : { x: p.x + Math.cos(ang) * r.d, y: p.y + Math.sin(ang) * r.d };   // 打中怪物：黏膠落在牠腳下
  (G.glueShots = G.glueShots || []).push({ floor: actorFloor(p), x0: mx, y0: my, x1: end.x, y1: end.y, ang, t: 0, T: Math.max(.05, Math.hypot(end.x - mx, end.y - my) / b.speed), lv: b, hit: r.target || null });
  G.effects.push({ muzzle: true, x: mx, y: my, ang, life: .08, life0: .08 });
  sfx('shotSticky');
}
function glueLand(s) {
  const b = s.lv, x = s.x1, y = s.y1;
  if (typeof shotLandsInWater === 'function' && shotLandsInWater(x, y, s.floor, false)) return;   // 落在深水裡：黏膠被水沖散，沒有效果（js/swim-ring.js）
  (G.gluePools = G.gluePools || []).push({ x, y, floor: s.floor || floorAtPoint(x, y), R: b.r * CELL, t: b.stick, T: b.stick, seed: Math.random() * 1000 });
  if (s.hit && !s.hit.dead && s.hit.hp > 0) { s.hit.hitT = Math.max(s.hit.hitT || 0, .15); s.hit.hitColor = b.color; }
  for (let i = 0; i < 12; i++) { const a = Math.random() * Math.PI * 2, sp = 50 + Math.random() * 90;
    G.effects.push({ ember: true, x, y: y - 4, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .6 - 30, r: 1.8 + Math.random() * 1.6, life: .35, life0: .35, color: b.color }); }
  G.effects.push({ ring: true, x, y, r: 4, r2: b.r * CELL, life: .25, life0: .25, color: b.color });
  if (typeof sfxAt === 'function') sfxAt('hitSticky', x, y, 1, 'sticky-land');
}
// 給 js/build.js 的 slowFactorAt：站在黏膠裡走路變很慢；actor＝誰在走（飛在空中、鑽在地底的不受影響；沒給＝當成在地上）
function glueSlowAt(x, y, actor) {
  const pools = typeof G !== 'undefined' && G && G.gluePools; if (!pools || !pools.length) return 1;
  if (actor && (actor.flying || (typeof burrowUnderground === 'function' && burrowUnderground(actor)))) return 1;
  if (!pools.some(g => (!actor || fieldHits(g.floor, actor)) && inGlue(g, x, y))) return 1;   // 不同樓層的黏膠黏不到
  const foe = actor && G.enemies && G.enemies.includes(actor);
  return foe ? BULLETS.sticky.slow / foeMul(1) : BULLETS.sticky.slow;   // 怪物變更慢（剩下的速度除以倍率）；溫特、隊員照原本
}
const inGlue = (g, x, y) => Math.hypot(g.x - x, (g.y - y) / .7) <= g.R;   // 黏膠是扁的橢圓（地上透視）
function updateGlue(dt) {
  if (G.glueShots && G.glueShots.length) {
    for (const s of G.glueShots) { s.t += dt; if (s.t >= s.T) glueLand(s); }
    G.glueShots = G.glueShots.filter(s => s.t < s.T);
  }
  if (!G.gluePools || !G.gluePools.length) return;
  for (const g of G.gluePools) g.t -= dt;
  G.gluePools = G.gluePools.filter(g => g.t > 0);
  const actors = [...(G.player && G.player.hp > 0 ? [G.player] : []), ...G.towers.filter(t => t.hp > 0), ...G.enemies.filter(e => !e.dead && e.hp > 0)];
  for (const a of actors) {   // 剛踩進去：頭上跳「黏住了！」
    const stuck = glueSlowAt(a.x, a.y, a) < 1;
    if (stuck && !a.glueStuck) flash('黏住了！', a.x, a.y - (G.enemies.includes(a) ? 40 : 56), BULLETS.sticky.color, .9);
    a.glueStuck = stuck;
  }
}
// 地上的黏膠（render.js 畫在角色腳下）：快消失的最後幾秒慢慢變淡
function drawGluePools(ctx) {
  const pools = G.gluePools; if (!pools || !pools.length) return;
  const now = performance.now() / 1000;
  for (const g of pools) {
    if (!isVisible(g.x, g.y) || fxSkip(g.floor)) continue;   // 另一層的黏膠這一輪不畫
    const a = Math.min(1, g.t / 3, (g.T - g.t) / .15);
    ctx.save(); ctx.globalAlpha = a;
    ctx.translate(g.x, g.y);
    ctx.fillStyle = 'rgba(70,140,30,.55)';   // 外圈：幾坨不規則的黏膠
    for (let i = 0; i < 6; i++) {
      const ang = g.seed + i * 1.05, d = g.R * (.35 + .25 * Math.sin(g.seed * 3 + i));
      ctx.beginPath(); ctx.ellipse(Math.cos(ang) * d, Math.sin(ang) * d * .7, g.R * .55, g.R * .38, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(126,217,87,.75)';
    ctx.beginPath(); ctx.ellipse(0, 0, g.R * .8, g.R * .56, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(220,255,190,.35)';   // 反光
    ctx.beginPath(); ctx.ellipse(-g.R * .25, -g.R * .18, g.R * .3, g.R * .12, -.3, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 3; i++) {   // 冒泡
      const k = (now * .5 + i / 3 + g.seed) % 1, bx = Math.cos(g.seed + i * 2.1) * g.R * .45, by = Math.sin(g.seed + i * 2.1) * g.R * .3;
      ctx.strokeStyle = 'rgba(220,255,190,' + (.6 * Math.sin(k * Math.PI)).toFixed(3) + ')'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(bx, by, 1.5 + k * 3, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }
}

// ---- 擊退彈：直線打中的怪物被往後推；撞到牆壁、建築：暈一下 ----
function fireKnock(p, aim, b) {
  const ang = Math.atan2(aim.y - p.y, aim.x - p.x);
  aimPose(p, ang);
  const dist = clearDistance(p, ang, gunBulletRange(b.range) * CELL), r = lineHit(p, ang, dist, glueTargets(), 16);   // 狙擊槍：射程變遠
  const pearl = typeof bigPearlOnLine === 'function' ? bigPearlOnLine(p.x, p.y, ang, r.target ? r.d : dist) : null;   // 珍珠大童的大珍珠擋在前面：打中大珍珠（js/pearl-elder.js）
  if (pearl) { r.target = null; r.d = pearl.d; }
  const { x: mx, y: my } = gunMuzzleAt(p, ang);
  const end = r.target ? bodyPoint(r.target) : { x: p.x + Math.cos(ang) * r.d, y: p.y + Math.sin(ang) * r.d };
  G.effects.push({ bullet: true, x1: mx, y1: my, x2: end.x, y2: end.y, life: gunShotTime(.12), life0: gunShotTime(.12), color: b.color });   // 狙擊槍：飛比較快
  G.effects.push({ muzzle: true, x: mx, y: my, ang, life: .08, life0: .08 });
  G.effects.push({ ring: true, x: end.x, y: end.y, r: 3, r2: r.target ? 20 : 9, life: .2, life0: .2, color: b.color });
  sfx('shotKnock');
  if (pearl) { knockBigPearl(pearl.bp, ang); return; }   // 一發就把大珍珠彈出去
  const e = r.target; if (!e) return;
  bulletHurtEnemy(e, foeMul(b.dmg), b.color, p, 'hitKnock');
  const mul = Math.min(1.2, e.knockMul ?? 1);
  if (e.unpushable || mul <= 0) { flash('推不動', e.x, e.y - 44, '#c6d1dd', .9); return; }   // 鳥頭大隊長、葫蘆猴、躲在洞裡的版權老鼠
  const len = foeMul(b.push) * CELL * mul;
  e.knock = { dx: Math.cos(ang), dy: Math.sin(ang), left: len, speed: len / b.slide, air: e.behavior === 'moth' };   // air：飛在空中，飛得過牆
  if (!e.noStun) e.stunT = Math.max(e.stunT || 0, b.slide);   // 被推的時候不能動
}
function knockFree(e, k, x, y) {
  if (!k.air) return onFloorDo(e, () => !enemyBlocked(x, y));   // 照這隻怪物自己的規則判斷（在不在捷運軌道裡、在幾樓）
  const [c, r] = cellAt(x, y), floor = typeof mapFloorCells === 'function' ? mapFloorCells() : null;
  return inGrid(c, r) && (!floor || !floor.size || floor.has(c + ',' + r));   // 人面蝶：飛得過牆，只是不能飛出地圖
}
function updateKnocks(dt) {
  const b = BULLETS.knock;
  for (const e of G.enemies) {
    const k = e.knock; if (!k) continue;
    if (e.dead || e.hp <= 0) { e.knock = null; continue; }
    if (e.trackJump) continue;   // 正在跳進／掉進捷運軌道
    if (e.poolMFall && e.poolMFall.phase === 'fall') { e.knock = null; continue; }   // 正在掉進深水（js/pool-monster-fall.js）：不用再推
    let move = Math.min(k.left, k.speed * dt), wall = false;
    k.left -= move;
    while (move > 0) {
      const s = Math.min(4, move); move -= s;
      const nx = e.x + k.dx * s, ny = e.y + k.dy * s;
      if (!knockFree(e, k, nx, ny)) {
        if (typeof trackKnockFall === 'function' && trackKnockFall(e, k, nx, ny)) { k.left = 0; break; }   // 推到捷運軌道邊：掉進軌道（不算撞牆）
        if (!k.air && poolMonsterKnockIn(e, k.dx, k.dy)) { k.left = 0; break; }   // 推到深水邊：掉進水裡（不算撞牆，js/pool-monster-fall.js）
        wall = true; k.left = 0; break;
      }
      e.x = nx; e.y = ny;
    }
    if (!k.air && Math.random() < .6) G.effects.push({ ember: true, x: e.x + (Math.random() - .5) * 14, y: e.y + 6, vx: -k.dx * 40, vy: -k.dy * 40 - 10, r: 2 + Math.random() * 2, life: .3, life0: .3, color: '#b9b2a2' });   // 地上擦出的灰
    if (wall && !k.soft) {   // 撞上去了（soft：狙擊槍震退的，撞牆只是停下來）
      const bp = bodyPoint(e);
      const wallDmg = foeMul(b.wallDmg); e.hp -= wallDmg; if (typeof battleMarkHit === 'function') battleMarkHit(e, PLAYER_CHARACTER); flashDmg('-' + wallDmg, e.x, e.y - 26, b.color);
      e.hitT = Math.max(e.hitT || 0, .2); e.hitColor = '#ffffff';
      if (e.noStun) flash('沒有暈', e.x, e.y - 50, '#9aa4b2', .9);   // 生命體
      else {
        const dur = foeMul(b.wallStun) * ((e.maxhp || 0) >= SPECIAL_GUN.tranq.bigHp ? .5 : 1);   // 大型怪物暈一半
        e.stunT = Math.max(e.stunT || 0, dur); e.dazeT = Math.max(e.dazeT || 0, dur);   // 頭上轉星星（drawSleepMarks）
        flash('撞暈了！', e.x, e.y - 50, '#fff2a0', 1);
      }
      G.effects.push({ ring: true, x: bp.x + k.dx * 10, y: bp.y + k.dy * 10, r: 4, r2: 24, life: .22, life0: .22, color: '#fff2a0' });
      for (let i = 0; i < 8; i++) { const a = Math.atan2(-k.dy, -k.dx) + (Math.random() - .5) * 2, sp = 60 + Math.random() * 80;
        G.effects.push({ ember: true, spark: true, x: bp.x, y: bp.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 1.5, life: .25, life0: .25, color: '#fff2a0' }); }
      if (typeof nearbyImpact === 'function') nearbyImpact(e.x, e.y, 2, .05);
      if (typeof sfxAt === 'function') sfxAt('knockWall', e.x, e.y, .6, 'knock-wall');
    }
    if (k.left <= 0) { e.knock = null; if (!e.trackJump) resetEnemyNavigation(e); }
  }
}

// ---- 每幀（game.js 的 update 呼叫）----
function updateSpecialGuns(dt) {
  if (G.flashShots && G.flashShots.length) {
    for (const s of G.flashShots) { s.t += dt; if (s.t >= s.T) flashBangLand(s); }
    G.flashShots = G.flashShots.filter(s => s.t < s.T);
  }
  if (G.flashBangs && G.flashBangs.length) { for (const f of G.flashBangs) f.t -= dt; G.flashBangs = G.flashBangs.filter(f => f.t > 0); }
  for (const e of G.enemies) if (e.dazeT > 0) { e.dazeT -= dt; if (!(e.stunT > 0)) e.dazeT = 0; }
  if (G.incShots && G.incShots.length) {
    for (const s of G.incShots) {
      s.t += dt;
      if (s.t >= s.T) incendiaryLand(s);
      else if (Math.random() < .5) { const { x, y } = incShotPos(s);
        G.effects.push({ ember: true, spark: true, x, y, vx: (Math.random() - .5) * 30, vy: (Math.random() - .5) * 30, r: 1.4, life: .3, life0: .3, color: '#ffb36a' }); }
    }
    G.incShots = G.incShots.filter(s => s.t < s.T);
  }
  if (G.tranqDarts && G.tranqDarts.length) {
    for (const s of G.tranqDarts) { s.t += dt; if (s.t >= s.T) tranqLand(s); }
    G.tranqDarts = G.tranqDarts.filter(s => s.t < s.T);
  }
  if (G.confuseShots && G.confuseShots.length) {   // 混亂彈
    for (const s of G.confuseShots) { s.t += dt; if (s.t >= s.T) confuseLand(s); }
    G.confuseShots = G.confuseShots.filter(s => s.t < s.T);
  }
  for (const e of G.enemies) if (e.sleepT > 0) { e.sleepT -= dt; if (!(e.stunT > 0)) e.sleepT = 0; }   // 被別的方式解除停住：也醒了
  updateGlue(dt); updateKnocks(dt);   // 黏著彈、擊退彈
}
function incShotPos(s) {
  const k = Math.min(1, s.t / s.T);
  return { x: s.x0 + (s.x1 - s.x0) * k, y: s.y0 + (s.y1 - s.y0) * k - Math.sin(k * Math.PI) * s.h, gx: s.x0 + (s.x1 - s.x0) * k, gy: s.y0 + (s.y1 - s.y0) * k };
}

// 麻醉彈、閃光彈沒效果的怪物：「不會被定住」（noStun）的，但一般葫蘆猴例外（2026-11-22 使用者要求；葫蘆猴王照樣沒效果）
// 電擊麻痺、擊退撞牆暈眩還是照 noStun（葫蘆猴不會）
const sleepFlashProof = e => !!e.noStun && !(e.behavior === 'gourd' && !e.gourdKing);
// 只有麻醉彈沒效果的：上面那些，再加上人面蝶后（2026-12-16 nakedwind 要求；閃光彈、雷電彈對牠照舊有效）
const tranqProof = e => sleepFlashProof(e) || !!e.mothBoss;
// ---- 混亂彈：直線打出去，只打怪物（穿過隊員），打中的怪物陷入混亂 ----
// 頭目（大隊長、宮主、珍珠大童、絲瓜女王、金蕉大王…）、生命體、鑽在地底的版權老鼠沒有效果
// 虱目魚王、人面蝶后也不會混亂：以前漏掉，被阿瓦倫的腐蝕（每次攻擊混亂 3 秒）一直打，就會整場站在原地發呆、不攻擊
// 葫蘆猴雖然「不會被定住」（noStun），混亂彈照樣有效（2026-11-22 使用者要求）；葫蘆猴王還是免疫
const confuseImmune = e => !!((e.noStun && e.behavior !== 'gourd') || e.elite || e.capKing || e.pearlBoss || e.bigSlime || e.loofahQueen || e.bananaEmperor || e.gourdKing || e.ratKing || e.ratKingHand || e.behavior === 'milkfishKing' || e.mothBoss || e.superArmor || e.dummy || (typeof burrowUnderground === 'function' && burrowUnderground(e)));
function fireConfuse(p, aim, b) {
  const S = SPECIAL_GUN.tranq, ang = Math.atan2(aim.y - p.y, aim.x - p.x);
  aimPose(p, ang);
  const dist = clearDistance(p, ang, gunBulletRange(b.range || 9) * CELL);   // 狙擊槍：射程變遠
  const { target, d: hitD } = lineHit(p, ang, dist, liveEnemies(), S.hitR);
  const { x: mx, y: my } = gunMuzzleAt(p, ang);
  let x1 = p.x + Math.cos(ang) * hitD, y1 = p.y + Math.sin(ang) * hitD;
  if (!target) { const cap = shotOpensHangiCap(p, ang, hitD); if (cap) { x1 = cap.x; y1 = cap.y; } }
  (G.confuseShots = G.confuseShots || []).push({ x0: mx, y0: my, x1, y1, ang, t: 0, T: gunShotTime(Math.max(.04, hitD / S.speed)), target, b });
  G.effects.push({ muzzle: true, x: mx, y: my, ang, life: .05, life0: .05 });
  sfx('shotConfuse');
}
function confuseLand(s) {
  G.effects.push({ ring: true, x: s.x1, y: s.y1, r: 2, r2: 10, life: .18, life0: .18, color: s.b.color });
  const e = s.target; if (!e || e.dead || e.hp <= 0) return;
  if (confuseImmune(e)) { flash('沒有效果', e.x, e.y - 40, '#9aa4b2'); return; }
  const dur = foeMul(s.b.confuse) * ((e.maxhp || 0) >= SPECIAL_GUN.tranq.bigHp ? .5 : 1);
  e.confuseT = Math.max(e.confuseT || 0, dur); e.brawlT = 0; e.brawlWith = null;
  e.hitT = Math.max(e.hitT || 0, .14); e.hitColor = s.b.color;
  resetEnemyNavigation(e);
  flash('🌀 混亂', e.x, e.y - 46, s.b.color, 1);
  for (let i = 0; i < 8; i++) { const a = Math.random() * Math.PI * 2;
    G.effects.push({ ember: true, spark: true, x: e.x, y: e.y - 20, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, r: 1.6, life: .35, life0: .35, color: s.b.color }); }
  if (typeof sfxAt === 'function') sfxAt('hitConfuse', s.x1, s.y1, 1, 'confuse-hit');
}

// ---- 繪製 ----
function drawSpecialShots(ctx) {   // 飛行中的燃燒彈、麻醉彈、閃光彈、黏著彈（render.js 畫在角色上面）
  for (const s of (G.glueShots || [])) {   // 黏著彈：一坨綠色黏膠，拖著小尾巴
    const k = Math.min(1, s.t / s.T), x = s.x0 + (s.x1 - s.x0) * k, y = s.y0 + (s.y1 - s.y0) * k;
    ctx.save(); ctx.translate(x, y); ctx.rotate(s.ang);
    ctx.fillStyle = 'rgba(126,217,87,.45)'; ctx.beginPath(); ctx.ellipse(-7, 0, 7, 2.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5fbf3a'; ctx.beginPath(); ctx.ellipse(0, 0, 4.5, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d8ffc0'; ctx.beginPath(); ctx.arc(1.2, -1.2, 1.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  for (const s of (G.flashShots || [])) {
    const { x, y, gx, gy } = incShotPos(s);
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(gx, gy + 6, 5, 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.translate(x, y); ctx.rotate(s.t * 12);
    ctx.fillStyle = '#4d5560'; ctx.fillRect(-3, -5, 6, 10); ctx.fillStyle = '#c9d3dc'; ctx.fillRect(-3, -5, 6, 2); ctx.fillStyle = '#ffe36a'; ctx.fillRect(-3, 1, 6, 1.5);
    ctx.restore();
  }
  for (const f of (G.flashBangs || [])) {   // 閃光：一大片白光（畫在角色上面）
    const k = f.t / f.T;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(f.x, f.y - 10, 0, f.x, f.y - 10, f.R * 1.3);
    g.addColorStop(0, `rgba(255,255,240,${(.95 * k).toFixed(3)})`); g.addColorStop(.4, `rgba(255,250,210,${(.45 * k).toFixed(3)})`); g.addColorStop(1, 'rgba(255,250,210,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y - 10, f.R * 1.3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  for (const s of (G.incShots || [])) {
    const { x, y, gx, gy } = incShotPos(s);
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(gx, gy + 6, 5, 2, 0, 0, Math.PI * 2); ctx.fill();   // 地上的影子
    ctx.translate(x, y); ctx.rotate(s.t * 14);
    ctx.fillStyle = '#5a3a22'; ctx.fillRect(-4, -3, 8, 6); ctx.fillStyle = '#e0612e'; ctx.fillRect(-4, -3, 3, 6);
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 10); g.addColorStop(0, 'rgba(255,190,110,.7)'); g.addColorStop(1, 'rgba(255,90,30,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  for (const s of (G.tranqDarts || [])) {
    const k = Math.min(1, s.t / s.T), x = s.x0 + (s.x1 - s.x0) * k, y = s.y0 + (s.y1 - s.y0) * k;
    ctx.save(); ctx.translate(x, y); ctx.rotate(s.ang);
    ctx.strokeStyle = '#d8dee6'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(4, 0); ctx.stroke();   // 針身
    ctx.fillStyle = '#c9b8ff'; ctx.beginPath(); ctx.arc(-8, 0, 2.6, 0, Math.PI * 2); ctx.fill();   // 尾端的毛球
    ctx.restore();
  }
  for (const s of (G.confuseShots || [])) {   // 混亂彈：紫色小球，邊飛邊轉、拖一道紫光
    const k = Math.min(1, s.t / s.T), x = s.x0 + (s.x1 - s.x0) * k, y = s.y0 + (s.y1 - s.y0) * k;
    ctx.save(); ctx.translate(x, y);
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 9); g.addColorStop(0, 'rgba(220,170,255,.8)'); g.addColorStop(1, 'rgba(160,80,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over'; ctx.rotate(s.t * 30);
    ctx.strokeStyle = '#f2dcff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, Math.PI * 1.4); ctx.stroke();
    ctx.restore();
  }
}
// ---- 漆彈：打中的怪物沾上螢光漆，隊員優先集火（js/game.js 的 pickSentryTarget、js/sentry.js 的追擊）----
const PAINT_MARK = { color: '#39ff14', glow: '57,255,20' };   // 標記的顏色（螢光綠，跟 BULLETS.paint.color 一樣）：身上的漆、光暈、腳下準心、「集火」字
function paintTarget() {   // 現在被標記的怪物（死掉、不見了＝沒有）
  const e = G.paintTarget;
  if (e && (e.dead || e.hp <= 0 || !G.enemies.includes(e))) G.paintTarget = null;
  return G.paintTarget || null;
}
function paintMark(e) {
  const old = paintTarget();
  G.paintTarget = e; e.paintAt = performance.now();
  if (old !== e) { flash('🎯 集火！', e.x, e.y - 56, PAINT_MARK.color, .9); systemNotice('隊員優先攻擊被漆彈標記的怪物'); }
  for (let i = 0; i < 8; i++) { const a = Math.random() * Math.PI * 2, b = targetBodyBox(e);
    G.effects.push({ ember: true, spark: true, x: b.cx, y: b.cy, vx: Math.cos(a) * 70, vy: Math.sin(a) * 70, r: 1.6, life: .3, life0: .3, color: PAINT_MARK.color }); }
}
// 螢光漆：畫在黑幕上面（躲進黑暗也看得到），身上幾塊漆＋腳下轉動的準心
function drawPaintMarks(ctx) {
  const e = paintTarget(); if (!e) return;
  const now = performance.now() / 1000, b = targetBodyBox(e), col = PAINT_MARK.color, pop = Math.min(1, (performance.now() - (e.paintAt || 0)) / 180);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(b.cx, b.cy, 0, b.cx, b.cy, 30);
  g.addColorStop(0, 'rgba(' + PAINT_MARK.glow + ',.35)'); g.addColorStop(1, 'rgba(' + PAINT_MARK.glow + ',0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.cx, b.cy, 30, 0, Math.PI * 2); ctx.fill();
  ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = col;
  for (const [dx, dy, r] of [[-5, -3, 5], [4, 2, 4], [-1, 6, 3], [6, -6, 2.5]]) { ctx.beginPath(); ctx.arc(b.cx + dx, b.cy + dy, r * pop, 0, Math.PI * 2); ctx.fill(); }
  ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.globalAlpha = .85;
  ctx.translate(e.x, e.y + 4); ctx.scale(1, .45); ctx.rotate(now * 1.6);
  const R = 22 + 2 * Math.sin(now * 5);
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(0, 0, R, i * Math.PI / 2 + .25, i * Math.PI / 2 + Math.PI / 2 - .25); ctx.stroke(); }
  ctx.restore();
}
function drawSleepMarks(ctx) {   // 睡著的怪物、隊員頭上飄 Zzz；暈眩的頭上轉星星（render.js 在黑幕上面畫）
  const now = performance.now() / 1000;
  ctx.save(); ctx.textAlign = 'center'; ctx.font = 'bold 12px sans-serif';
  for (const o of [...(G.enemies || []), ...(G.towers || [])]) {
    if (!(o.dazeT > 0) || o.dead || o.hp <= 0) continue;
    if (G.enemies.includes(o) && !isVisible(o.x, o.y)) continue;
    const top = o.y - (o.drawHeight || 50) - 4;
    for (let i = 0; i < 3; i++) {
      const a = now * 5 + i * Math.PI * 2 / 3;
      ctx.globalAlpha = .9; ctx.fillStyle = '#fff2a0'; ctx.font = 'bold 11px sans-serif';
      ctx.fillText('✦', o.x + Math.cos(a) * 12, top + Math.sin(a) * 4);
    }
  }
  ctx.globalAlpha = 1;
  for (const o of [...(G.enemies || []), ...(G.towers || [])]) {
    if (!(o.sleepT > 0) || o.dead || (o.hp <= 0 && G.towers.includes(o))) continue;
    if (o.mothSleep && typeof mothSleepPose === 'function' && (mothSleepPose(o) || {}).lying) continue;   // 吸了睡眠鱗粉倒在地上：Zzz 改從頭那一側飄（js/human-face-butterfly.js）
    if (G.enemies.includes(o) && !isVisible(o.x, o.y)) continue;
    const top = o.y - (o.drawHeight || 50) - 6;
    for (let i = 0; i < 3; i++) {
      const k = (now * .8 + i / 3) % 1;
      ctx.globalAlpha = Math.sin(k * Math.PI) * .9; ctx.fillStyle = '#c9b8ff';
      ctx.font = 'bold ' + (9 + i * 2) + 'px sans-serif';
      ctx.fillText('z', o.x + 6 + k * 10 + i * 3, top - k * 16);
    }
  }
  ctx.restore();
}
