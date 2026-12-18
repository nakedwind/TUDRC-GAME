/* Search locally, walk to each pickup, then resume following the handler.
   撿到的東西先叼在嘴裡（dog.carryItem），走到收的人旁邊才交出去：
   ・溫特放在地上的急救包、杏仁水 → 給嚮導（js/ground-items.js）
   ・其他（異質碎片、拾取亮點、怪物掉的道具／裝備）→ 給溫特 */
const DOG_PICKUP = { searchCells: 16, leashCells: 16, reach: 30, speed: 170, interval: .65, scanInterval: .4, timeout: 8 };   // searchCells：找地上東西的範圍；leashCells：離領犬員多遠以內的才去撿（要跟 searchCells 一樣大，不然遠的撿不到）；speed：去撿東西、叼給嚮導時跑多快（平常跟著走是 110）
// ---- 球球的技能（T-Pad「Y102隊員」→ 球球的技能樹；js/skills.js 的 DOG_SKILL_LAYOUT）----
const dogSkill = id => typeof hasSkill === 'function' && hasSkill('ball', id);
// 2026-12-13：原本的「靈敏鼻子（搜尋範圍加大）」「飛奔（移動速度加快）」換成下面兩個，搜尋範圍、速度固定不變
const dogSearchCells = () => DOG_PICKUP.searchCells;
const dogSpeedMul = () => 1;
// 球球會游泳：不用泳圈就能下深水（水池），不會掙扎、溺水；游的時候身體泡在水裡、頭露出來
const DOG_SWIM = {
  speedMul: .7,    // 游泳的速度＝平常的幾倍（js/swim-ring.js 的 swimRingSpeedAt 用；深水不再另外算水的減速）
  sink: .24,       // 水面在圖的哪裡（0＝圖的底部、1＝頂端；越大泡得越深）
  see: .35,        // 水面下的身體看得多清楚
  bob: 1.5, bobSpeed: 5,   // 上下浮沉幾像素、多快
};
const dogSwimming = a => !!a && a.id === 'ball' && !MAP_SAFE && !a.grabbed && !a.grabFall && !a.mrtRide && !a.trackJump && poolFloatsAt(a.x, a.y);
// 游泳的姿勢（js/pool-fall.js 的 poolFallPose 交給 js/water.js 畫）
function dogSwimPose(a) {
  const t = performance.now() / 1000 * DOG_SWIM.bobSpeed, size = PLAYER.drawSize;
  return { rot: Math.sin(t * .5) * .03, pivot: 6, dy: Math.sin(t) * DOG_SWIM.bob,
    wade: { w: { depth: DOG_SWIM.sink, see: DOG_SWIM.see }, bottom: a.y + 18, height: size, width: size * .62 } };
}
const dogCarryMax = () => dogSkill('a-1') ? DOG_SKILL.carryMax : 1;   // 🦴 一口叼好幾樣：一趟最多叼幾樣才回來
const dogBonusQty = () => { if (!dogSkill('b-1')) return 1; const [lo, hi] = DOG_SKILL.bonusQty; return lo + Math.floor(Math.random() * (hi - lo + 1)); };   // 🎁 叼回更多：每樣變成幾個
// 嘴裡叼著的全部東西（第一樣是 dog.carryItem，學了「一口叼好幾樣」之後多叼的放在 dog.carryMore）
const dogCarried = dog => dog.carryItem ? [dog.carryItem, ...(dog.carryMore || [])] : [];
// 還要不要再去多叼一樣：學了技能、叼的是要給溫特的（給嚮導的急救包、杏仁水照舊一次送一個）、還沒叼滿、附近還找得到
const dogWantsMore = dog => { const c = dog.carryItem; return !!c && c.to === 'player' && !c.gatherDone && dogCarried(dog).length < dogCarryMax(); };
const dogFindsHidden = () => dogSkill('core-1');                                                      // 🔍 撿得到隱藏的物品（沒有光點的）
const dogFindsTunnels = () => dogSkill('ult');                                                        // 🕳️ 找得到隱藏的地道、隱藏區的牆、裂縫牆

function dogPickupTargetExists(target) {
  if (target.kind === 'shard') {
    const shard = target.shard;
    return G.oreShards?.includes(shard) && !shard.picked && shard.z <= 0 && shard.t >= SHARD.delay;
  }
  return storagePropEntries().some(prop => isPickupProp(prop) && (target.prop.drop ? prop.drop === target.prop.drop : prop.token === target.prop.token));
}
function dogPickupPosition(target) {
  return target.kind === 'shard' ? target.shard : target.prop;
}
function dogPickupApproach(dog, position) {
  const [c0, r0] = cellAt(position.x, position.y), options = [];
  if (!sentryBlocked(position.x, position.y) && personnelInLight(position.x, position.y)) options.push({ x: position.x, y: position.y });
  for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 1; dr++) {
    const c = c0 + dc, r = r0 + dr;
    if (!sentryCellWalkable(c, r)) continue;
    const [x, y] = center(c, r);
    if (Math.hypot(x - position.x, y - position.y) < DOG_PICKUP.reach && personnelStepAllowed(x, y, position.x, position.y)) options.push({ x, y });
  }
  for (const point of options) {
    const path = buildSentryPath(dog, point.x, point.y);
    if (path) return { ...point, path };
  }
  return null;
}
function findDogPickup(dog, anchor) {
  const candidates = [], forPlayer = !!dog.carryItem;   // 已經叼著東西（一口叼好幾樣）：只多撿要給溫特的，不撿要給嚮導的
  for (const shard of G.oreShards || []) if (!shard.picked && shard.z <= 0 && shard.t >= SHARD.delay) candidates.push({ kind: 'shard', shard });
  for (const prop of storagePropEntries()) if (isPickupProp(prop) && !(prop.hidden && !dogFindsHidden()) && (prop.kind !== 'ground-item' || (!forPlayer && groundItemGuide(prop.drop.id, prop)))) candidates.push({ kind: 'prop', prop });   // 溫特放在地上的：只撿嚮導用得到、還沒帶滿的（js/ground-items.js）
  const nearby = candidates.filter(target => {
    const pos = dogPickupPosition(target);
    const ignored = (dog.pickupIgnored || []).some(entry => entry.key === (target.shard || target.prop.drop || target.prop.token));
    return !ignored && isLit(pos.x, pos.y) && Math.hypot(pos.x - dog.x, pos.y - dog.y) <= dogSearchCells() * CELL
      && Math.hypot(pos.x - anchor.x, pos.y - anchor.y) <= dogSearchCells() * CELL;
  }).sort((a, b) => {
    const pa = dogPickupPosition(a), pb = dogPickupPosition(b);
    return Math.hypot(pa.x - dog.x, pa.y - dog.y) - Math.hypot(pb.x - dog.x, pb.y - dog.y);
  });
  for (const target of nearby) {
    const approach = dogPickupApproach(dog, dogPickupPosition(target));
    if (approach) return { ...target, approach, age: 0 };
    ignoreDogPickup(dog, target);
  }
  return null;
}
function ignoreDogPickup(dog, target) {
  dog.pickupIgnored = dog.pickupIgnored || [];
  dog.pickupIgnored.push({ key: target.shard || target.prop.drop || target.prop.token, remaining: 3 });
}
function clearDogPickup(dog) {
  dog.pickupTarget = null;
  dog.navPath = null; dog.navGoal = null; dog.navTimer = 0;
}
function updateRescueDogPickup(dog, anchor, dt) {
  if (dog.id !== 'ball' || MAP_SAFE || !getTeam().includes('ball') || !anchor) return false;
  dog.pickupCooldown = Math.max(0, (dog.pickupCooldown || 0) - dt);
  dog.pickupScan = Math.max(0, (dog.pickupScan || 0) - dt);
  dog.pickupIgnored = (dog.pickupIgnored || []).filter(entry => (entry.remaining -= dt) > 0);
  if (dog.carryItem && !dogWantsMore(dog)) return dogCarryStep(dog, dt);   // 嘴裡叼著東西：先送過去（不受牽繩距離限制）
  const gathering = !!dog.carryItem;   // 一口叼好幾樣：叼著東西，繼續找附近的
  if (gathering && (dog.carryItem.gatherT = (dog.carryItem.gatherT || 0) + dt) > DOG_PICKUP.timeout) { dog.carryItem.gatherDone = true; clearDogPickup(dog); return true; }   // 找太久：先送回去
  if (Math.hypot(dog.x - anchor.x, dog.y - anchor.y) > dogSearchCells() * CELL) {
    if (dog.pickupTarget) clearDogPickup(dog);
    if (gathering) { dog.carryItem.gatherDone = true; return true; }   // 跑太遠了：先把叼著的送回去
    return false;
  }
  if (!gathering && dog.pickupCooldown > 0) return false;
  let target = dog.pickupTarget;
  if (target) {
    const pos = dogPickupPosition(target);
    target.age += dt;
    if (!dogPickupTargetExists(target) || !isLit(pos.x, pos.y) || target.age > DOG_PICKUP.timeout
        || Math.hypot(pos.x - anchor.x, pos.y - anchor.y) > dogSearchCells() * CELL) {
      if (target.age > DOG_PICKUP.timeout) ignoreDogPickup(dog, target);
      clearDogPickup(dog); target = null;
    }
  }
  if (!target && dog.pickupScan <= 0) {
    dog.pickupScan = DOG_PICKUP.scanInterval;
    dog.pickupTarget = target = findDogPickup(dog, anchor);
    if (!target && gathering) { dog.carryItem.gatherDone = true; return true; }   // 附近沒有了：把叼著的送回去
    if (target) { dog.navPath = target.approach.path; dog.navGoal = cellAt(target.approach.x, target.approach.y).join(','); dog.navTimer = .75; }
  }
  if (!target) return false;
  const pos = dogPickupPosition(target);
  if (Math.hypot(dog.x - pos.x, dog.y - pos.y) < DOG_PICKUP.reach && personnelStepAllowed(dog.x, dog.y, pos.x, pos.y)) {
    const carry = dogTakePickup(dog, target);
    clearDogPickup(dog);
    if (!carry) { ignoreDogPickup(dog, target); return true; }   // 撿不起來（例如溫特已達持有上限）：先不要再去撿這個
    if (gathering) (dog.carryMore = dog.carryMore || []).push(carry);   // 一口叼好幾樣：多叼一樣
    else { dog.carryItem = { ...carry, age: 0 }; dog.carryMore = []; }
    if (typeof sfxAt === 'function') sfxAt('pop', dog.x, dog.y, .5, 'dog-carry');
    return true;
  }
  moveSentryWithPath(dog, target.approach.x, target.approach.y, DOG_PICKUP.speed * dogSpeedMul(), dt);
  if (dog.navFailed) { ignoreDogPickup(dog, target); clearDogPickup(dog); return false; }
  return true;
}
// 把地上的東西叼起來（從地上拿掉）；回傳叼著的內容，撿不起來＝null
function dogTakePickup(dog, target) {
  if (target.kind === 'shard') {
    const sh = target.shard;
    if (!G.oreShards?.includes(sh) || sh.picked || sh.z > 0 || sh.t < SHARD.delay) return null;
    sh.picked = true; G.oreShards = G.oreShards.filter(o => o !== sh);
    return { to: 'player', shard: { value: sh.value, rare: sh.rare } };
  }
  const prop = target.prop;
  if (!dogPickupTargetExists(target)) return null;
  if (prop.kind === 'ground-item') {   // 溫特放在地上的急救包、杏仁水：叼去給嚮導
    const guide = groundItemGuide(prop.drop.id, dog); if (!guide) return null;
    removeGroundItem(prop.drop, 1);
    return { to: 'guide', id: prop.drop.id, guide };
  }
  if (prop.kind === 'equipment-drop') {
    const d = prop.drop;
    if (d.item && carryRoom(d.item) <= 0) return null;
    G.equipmentDrops = (G.equipmentDrops || []).filter(o => o !== d);
    return d.item ? { to: 'player', id: d.item } : { to: 'player', equip: d.id };
  }
  const loot = WORLD_PICKUPS[prop.kind]; if (!loot || carryRoom(loot.item) <= 0) return null;
  collectedStorageKeys.add(prop.token);   // 地圖上的拾取亮點：叼起來就從地上消失
  return { to: 'player', id: loot.item };
}
// 叼著東西走去給收的人：嚮導倒下／帶滿了就換給別的嚮導；都不需要、或一直走不到就放回地上
function dogCarryStep(dog, dt) {
  const c = dog.carryItem; c.age += dt;
  let who;
  if (c.to === 'guide') {
    const ok = t => t && G.towers.includes(t) && t.hp > 0 && !t.berserk && (guideKit(t)[c.id] || 0) < CAMP_SUPPLY.carry;
    if (!ok(c.guide)) c.guide = groundItemGuide(c.id, dog);
    who = c.guide;
  } else who = G.player && G.player.hp > 0 ? G.player : null;
  if (!who || c.age > DOG_PICKUP.timeout * 2.5) { dogDropCarry(dog); return false; }
  if (Math.hypot(dog.x - who.x, dog.y - who.y) < CELL * 1.1) {
    if (c.to === 'guide') giveGuideItem(who, c.id); else for (const one of dogCarried(dog)) dogGivePlayer(dog, one);   // 一口叼好幾樣：叼著的一起交出去
    dog.carryItem = null; dog.carryMore = []; clearDogPickup(dog); dog.pickupCooldown = DOG_PICKUP.interval;
    return true;
  }
  moveSentryWithPath(dog, who.x, who.y, DOG_PICKUP.speed * dogSpeedMul(), dt);
  if (dog.navFailed) c.age += dt * 3;   // 走不到：很快就放棄
  return true;
}
// 走到溫特旁邊：交給溫特（拿不下的放在溫特腳邊，自己走過去撿）
// 🎁 叼回更多：道具、碎片變成 2～3 倍（dogBonusQty）；裝備只有一件，不會變多
function dogGivePlayer(dog, c) {
  const p = G.player, n = c.equip ? 1 : dogBonusQty();
  if (n > 1) flash('🐾 ×' + n, dog.x, dog.y - 34, '#ffd479', 1.4);
  if (c.shard) {
    const value = c.shard.value * n;
    earnCrystals(value); showPickupToast(value);
    flash('+' + value, p.x, p.y - 50, '#d69bff', .9); SFX.play('crystalGet', .7, 'shard-pickup');
  } else if (c.equip) {
    if (grantEquipment(c.equip, '球球叼來了')) sfx('itemPickup');
  } else {
    const got = supplyGain(c.id, n);   // 拿不下的放在溫特腳邊
    if (got) { sfx('itemPickup'); showItemPickupNotice(c.id, got); }
    if (got < n) (G.groundItems = G.groundItems || []).push({ id: c.id, qty: n - got, x: p.x, y: p.y + 6 });
  }
  updateHUD(); saveGame();
}
// 送不出去：放在球球腳邊
function dogDropCarry(dog) {
  const all = dogCarried(dog), x = dog.x, y = dog.y + 4;
  for (const c of all) dogDropOne(c, x, y);
  dog.carryItem = null; dog.carryMore = []; clearDogPickup(dog); dog.pickupCooldown = DOG_PICKUP.interval;
}
function dogDropOne(c, x, y) {
  if (c.shard) (G.oreShards = G.oreShards || []).push({ x, y, z: 0, vx: 0, vy: 0, vz: 0, value: c.shard.value, rare: c.shard.rare, t: SHARD.delay, spin: Math.random() * 6 });
  else if (c.equip) (G.equipmentDrops = G.equipmentDrops || []).push({ id: c.equip, x, y });
  else (G.groundItems = G.groundItems || []).push({ id: c.id, qty: 1, x, y });
}

// ---- 球球跟誰：右鍵點球球、或點左邊隊員欄球球的頭像，選要跟哪位隊員或溫特 ----
// G.dogFollow：隊員的 type，或 'player'＝溫特；沒選＝跟領犬員（換地圖就重設）。選的人倒下／暴走：先跟領犬員，恢復了再跟回去
function dogFollowAnchor() {
  const ok = t => t && t.hp > 0 && !t.berserk;
  if (G.dogFollow === 'player') return G.player;
  const picked = G.dogFollow && G.towers.find(t => t.type === G.dogFollow);
  if (ok(picked)) return picked;
  return G.towers.find(t => RESCUE_DOG_HANDLERS.includes(t.type) && ok(t)) || G.player;
}
const dogFollowSpeed = () => 110 * dogSpeedMul();   // 跟著人走的速度（像素／秒）
// 戰鬥地圖裡跟隊員一樣的特殊走法（js/sentry.js 的 updateWanderer 最先呼叫），回傳 true＝這一幀由這裡處理：
//   要跟的人在軌道裡／軌道對面、裂縫對面：跳過去
function dogFieldStep(dog, dt) {
  if (MAP_SAFE || !getTeam().includes('ball')) return false;
  dog.followDark = false;   // 跳軌道、裂縫、跟著人走時才打開
  return trackDogStep(dog, dogFollowAnchor(), dt) || crackSentryStep(dog, dt);
}
const dogFollowName = who => who === G.player ? playerName() : (TYPES[who.type] || {}).name || '隊員';
// 地圖上點到的球球（只有出勤時）；沒點到＝null
function dogAt(x, y) {
  if (MAP_SAFE || !getTeam().includes('ball')) return null;
  const dog = (G.npcs || []).find(n => n.id === 'ball');
  return dog && Math.hypot(dog.x - x, dog.y - 8 - y) <= 20 ? dog : null;
}
// left、top：選單左上角的畫面座標（clientX／clientY）。借用隊員欄的指令選單（js/team.js 的 fieldCommandMenu）
function openDogFollowMenu(left, top) {
  if (typeof fieldCommandMenu === 'undefined' || !fieldCommandMenu) return;
  if (!fieldCommandMenu.classList.contains('hidden') && fieldCommandMenu.dataset.type === 'ball') { closeFieldCommandMenu(); return; }   // 再點一次＝關閉
  const now = dogFollowAnchor();
  const option = (key, who, name) => {
    const off = who !== G.player && (who.hp <= 0 || who.berserk), on = who === now;
    return '<button type="button" class="field-command-option' + (on ? ' active' : '') + '" data-dog-follow="' + key + '"' + (off ? ' disabled' : '') + '>' + name +
      (on ? '<small>跟隨中</small>' : off ? '<small>無法行動</small>' : '') + '</button>';
  };
  fieldCommandMenu.innerHTML = '<div class="field-command-head"><strong>球球要跟誰？</strong>' +
    '<button type="button" class="field-command-close" aria-label="關閉選單">×</button></div>' +
    option('player', G.player, playerName() + '（自己）') + G.towers.map(t => option(t.type, t, (TYPES[t.type] || {}).name || t.type)).join('');
  fieldCommandMenu.querySelector('.field-command-close').addEventListener('click', () => { sfx('switch'); closeFieldCommandMenu(); });
  fieldCommandMenu.querySelectorAll('[data-dog-follow]').forEach(b => b.addEventListener('click', () => setDogFollow(b.dataset.dogFollow)));
  fieldCommandMenu.dataset.type = 'ball';
  const wrapRect = document.getElementById('wrap').getBoundingClientRect();
  fieldCommandMenu.style.left = Math.round(left - wrapRect.left) + 'px';
  fieldCommandMenu.style.top = Math.round(top - wrapRect.top) + 'px';
  fieldCommandMenu.classList.remove('hidden');
  sfx('menu');
}
function setDogFollow(key) {
  G.dogFollow = key;
  const dog = (G.npcs || []).find(n => n.id === 'ball'), who = dogFollowAnchor();
  if (dog) { dog.navPath = null; dog.navGoal = null; flash('球球：跟著' + dogFollowName(who), dog.x, dog.y - 24, '#8fd3ff', 3); }
  sfx('button'); closeFieldCommandMenu();
}

// ===== 🕳️ 隱藏的地道：學會「密道搜索」後，球球聞到附近藏起來的地道 → 跑過去坐下汪汪叫 → 地道出現，可以進去 =====
// 隱藏地道＝地圖編輯器用「🕳️ 隱藏地道」工具設的出入口（portal.hidden）；發現過的記在瀏覽器（每張地圖、每個地道各自記）
const TUNNEL_FOUND_KEY = 'tudrc_tunnels_found_v1';
const DOG_TUNNEL = { barkTime: 2.2, barkEvery: .75, scanInterval: .6 };   // 叫多久地道才出現、多久叫一聲、多久聞一次
const tunnelsFound = (() => { try { return new Set(JSON.parse(localStorage.getItem(TUNNEL_FOUND_KEY) || '[]')); } catch (_) { return new Set(); } })();
const tunnelKey = pt => (MAP && (MAP.id || MAP_INDEX)) + '|' + pt.c + ',' + pt.r;
function tunnelFound(pt) { return tunnelsFound.has(tunnelKey(pt)); }
// 這個出入口現在能不能用：一般出入口都可以；隱藏地道要先被球球找到（js/portals.js 的 portalNearPlayer、T-Pad 地圖用）
function portalUsable(pt) { return !pt.hidden || tunnelFound(pt); }
function revealTunnel(pt, dog) {
  tunnelsFound.add(tunnelKey(pt));
  try { localStorage.setItem(TUNNEL_FOUND_KEY, JSON.stringify([...tunnelsFound])); } catch (_) {}
  const [x, y] = portalXY(pt);
  G.effects.push({ ring: true, x, y: y + 6, r: 6, r2: 42, life: .45, life0: .45, color: '#c8a46a' });
  for (let i = 0; i < 10; i++) G.effects.push({ particle: true, kind: 'spark', x: x + (Math.random() - .5) * 24, y: y + 6, vx: (Math.random() - .5) * 60, vy: -(30 + Math.random() * 50), r: 2 + Math.random() * 2, life: .5 + Math.random() * .3, life0: .8, color: Math.random() < .5 ? '#a8936c' : '#cdbb91' });
  if (typeof systemNotice === 'function') systemNotice('🐾 球球發現了隱藏的地道！');
  if (typeof flash === 'function') flash('發現地道！', x, y - 30, '#ffd479', 1.6);
  if (typeof sfxAt === 'function') sfxAt('loofahVine', x, y, .5, 'tunnel-open');
}
function hiddenTunnelsHere() { return (MAP && MAP.portals || []).filter(pt => pt.hidden && !tunnelFound(pt)); }
// ===== 🧱 隱藏區的牆、裂縫牆：同一個技能也聞得出「後室牆面（可炸開・隱藏區）」後面藏著區域、「後室牆面（裂縫・可炸開）」可以炸開
//   → 跑到牆腳坐下汪汪叫 → 牆被標出來（js/breakable-walls.js 畫提示；沒帶球球就沒有提示）=====
// 發現過的跟地道記在同一份（每張地圖、每面牆各自記），開新遊戲一起清掉
const wallKey = s => (MAP && (MAP.id || MAP_INDEX)) + '|wall:' + s.id + '@' + s.c + ',' + s.r;
function dogFoundWall(s) { return tunnelsFound.has(wallKey(s)); }
// 這張地圖上還沒被發現、還沒炸開、球球聞得出來的牆（隱藏區的牆、裂縫牆）
function hiddenWallsHere() {
  if (typeof breakableWallSpec !== 'function') return [];
  return ((MAP && MAP.stamps) || []).filter(s => breakableWallSniffable(s) && !breakableWallOpened(s) && !dogFoundWall(s));
}
function revealHiddenWall(s, dog) {
  tunnelsFound.add(wallKey(s));
  try { localStorage.setItem(TUNNEL_FOUND_KEY, JSON.stringify([...tunnelsFound])); } catch (_) {}
  const [x, y] = center(...breakableWallOpenCells(s)[0]);
  G.effects.push({ ring: true, x, y, r: 6, r2: 46, life: .45, life0: .45, color: '#ffd479' });
  const hidden = breakableWallHidesArea(s);
  if (typeof systemNotice === 'function') systemNotice(hidden ? '🐾 球球發現牆後面有隱藏區域！用爆炸可以炸開' : '🐾 球球發現牆上的裂縫！');
  if (typeof flash === 'function') flash(hidden ? '牆後有隱藏區域！' : '牆上有裂縫！', x, y - CELL * 2.2, '#ffd479', 1.6);
}
// 球球要去找的東西：隱藏地道＋隱藏區的牆、裂縫牆。stand：可以站著汪汪叫的格子（依序試）
function dogHiddenSpots() {
  const spots = hiddenTunnelsHere().map(pt => {
    const [x, y] = portalXY(pt);
    return { key: tunnelKey(pt), x, y, found: () => tunnelFound(pt), reveal: dog => revealTunnel(pt, dog),
      stand: [[0, 1], [0, 0], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1]].map(([dc, dr]) => [pt.c + dc, pt.r + dr]) };   // 地道那一格常常是牆或門框：找一格走得到的
  });
  for (const s of hiddenWallsHere()) {
    const [hc, hr] = breakableWallOpenCells(s)[0], [x, y] = center(hc, hr);   // 牆最下排中間（炸開的洞口）
    spots.push({ key: wallKey(s), x, y, found: () => dogFoundWall(s) || breakableWallOpened(s), reveal: dog => revealHiddenWall(s, dog),
      stand: [[0, 1], [-1, 1], [1, 1], [0, 2]].map(([dc, dr]) => [hc + dc, hr + dr]) });   // 站在牆腳下
  }
  return spots;
}
// 每幀由 js/sentry.js 呼叫（球球跟隊出勤時）；回傳 true＝這幀球球在忙著找地道／牆
function updateDogTunnel(dog, anchor, dt) {
  if (dog.id !== 'ball' || MAP_SAFE || !anchor || !dogFindsTunnels() || dog.carryItem) { dog.tunnel = null; return false; }
  const tn = dog.tunnel;
  if (tn) {
    if (tn.spot.found() || Math.hypot(dog.x - anchor.x, dog.y - anchor.y) > dogSearchCells() * CELL * 1.3) { dog.tunnel = null; dog.navPath = null; return false; }
    const { x } = tn.spot;
    if (tn.state === 'go') {
      if (Math.hypot(dog.x - tn.goal.x, dog.y - tn.goal.y) < 10) { tn.state = 'bark'; tn.t = 0; tn.next = .5; dog.moving = false; dog.faceRight = x > dog.x; return true; }
      moveSentryWithPath(dog, tn.goal.x, tn.goal.y, DOG_PICKUP.speed * dogSpeedMul(), dt);
      if (dog.navFailed) { dog.tunnel = null; dog.tunnelIgnore = { key: tn.spot.key, t: 6 }; return false; }
      return true;
    }
    // 坐下汪汪叫（停住超過一下子會自動坐下：js/ball-poses.js）
    dog.moving = false; tn.t += dt; tn.next -= dt;
    if (tn.next <= 0) {
      tn.next = DOG_TUNNEL.barkEvery;
      if (typeof sfxAt === 'function') sfxAt('ballBark', dog.x, dog.y, .8, 'dog-tunnel-bark');
      if (typeof flash === 'function') flash('汪！', dog.x + (Math.random() - .5) * 10, dog.y - 40, '#fff2c4', .6);
    }
    if (tn.t >= DOG_TUNNEL.barkTime) { tn.spot.reveal(dog); dog.tunnel = null; }
    return true;
  }
  if (dog.tunnelIgnore && (dog.tunnelIgnore.t -= dt) <= 0) dog.tunnelIgnore = null;
  dog.tunnelScan = (dog.tunnelScan || 0) - dt;
  if (dog.tunnelScan > 0) return false;
  dog.tunnelScan = DOG_TUNNEL.scanInterval;
  const R = dogSearchCells() * CELL;
  const near = dogHiddenSpots().map(o => ({ ...o, d: Math.hypot(o.x - dog.x, o.y - dog.y) }))
    .filter(o => o.d <= R && Math.hypot(o.x - anchor.x, o.y - anchor.y) <= R && !(dog.tunnelIgnore && dog.tunnelIgnore.key === o.key))
    .sort((a, b) => a.d - b.d);
  for (const o of near) {
    for (const [c, r] of o.stand) {
      if (!sentryCellWalkable(c, r)) continue;
      const [gx, gy] = center(c, r), path = buildSentryPath(dog, gx, gy);
      if (!path) continue;
      dog.tunnel = { spot: o, goal: { x: gx, y: gy }, state: 'go', t: 0 };
      dog.navPath = path; dog.navGoal = c + ',' + r; dog.navTimer = .75;
      if (typeof flash === 'function') flash('？', dog.x, dog.y - 40, '#fff2c4', .7);   // 聞到了
      return true;
    }
  }
  return false;
}
// 找到的地道：地上畫一個洞（js/render.js 的地面層）
function drawHiddenTunnels(ctx) {
  for (const pt of (MAP && MAP.portals) || []) {
    if (!pt.hidden || !tunnelFound(pt)) continue;
    const [x, y] = portalXY(pt);
    if (typeof isVisible === 'function' && !isVisible(x, y)) continue;
    ctx.save();
    ctx.fillStyle = 'rgba(122,101,69,.85)'; ctx.beginPath(); ctx.ellipse(x, y + 8, 19, 9, 0, 0, Math.PI * 2); ctx.fill();   // 翻起來的土
    ctx.fillStyle = '#120d08'; ctx.beginPath(); ctx.ellipse(x, y + 8, 14, 6, 0, 0, Math.PI * 2); ctx.fill();               // 洞
    ctx.fillStyle = 'rgba(205,187,145,.8)';
    for (const [dx, dy] of [[-17, 3], [15, 5], [-8, 15], [10, 14], [0, -1]]) { ctx.beginPath(); ctx.arc(x + dx, y + 8 + dy * .5, 2, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
}
