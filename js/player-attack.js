/* ===== 溫特的攻擊：疏導冷卻、大招、近戰、槍（瞄準、射擊、換彈）、彈藥 HUD =====
   架構整理階段 5 從 js/game.js 原封不動搬過來（內容沒改）。
   在 塔防原型.html 裡緊接在 js/game.js 後面（第 11 層開頭）：可以用到 game.js 的東西（例如畫布 cv）；
   game.js 和其他檔案在遊戲進行中才呼叫這裡的功能。 */

// ---- 疏導冷卻與大招數值（特效本身在 js/attack-fx.js）----
const SOOTHE_AURA_CD = 3;   // 嚮導被動疏導的冷卻秒數
const SOOTHE_CHANNEL = 1;  // 嚮導疏導時站定、閉眼施法的秒數（期間不走動、不攻擊）
const ACID_TICK = 1;   // 阿瓦倫腐蝕池：每隔幾秒扣一次血（每次扣「每秒傷害 × 間隔」）
const ACID_ALLY_HIT = 5, ACID_ALLY_TICK = 2;   // 阿瓦倫腐蝕池對溫特、隊友：每 4 秒扣一次 10（固定，不跟著阿瓦倫的攻擊力變；怪物照樣每秒吃「攻擊力的一半」）
// 大招：平時普攻，冷卻好時放一次（傷害高、範圍大、特效大）；喊的話在 data/dialogues.js 的 ultimate
// 數值放在 data/characters.js 每個人的 combat.ultimate（角色資料頁的「大招」可以改），這裡只是照角色 id 整理出來
//   遠程大招（希奧妮、琥珀、阿瓦倫）：cd 冷卻秒數、dmgMul 傷害倍率、splash 範圍半徑格、scale 特效放大
//   近戰大招：kind 'bash'＝雷德盾牌衝撞（擊退＋自己回 healHp、降 healTaint 負荷）、'smash'＝路德重擊（擊退＋暈眩 stun 秒）；radius 範圍格
//   柯林：突擊連刺（stabs＝第幾秒刺：先往後蓄力 0.25 秒，接著 0.5 秒內連刺 3 下，再收招，整招 duration 秒；每下 stabDmg；
//         第一刺起目標破甲 breakT 秒＝受到所有人的傷害 ×breakMul；整招只加 taint 汙染）
const ULTIMATES = Object.fromEntries(Object.values(CHARACTERS)
  .filter(c => c.combat && c.combat.ultimate)
  .map(c => [c.id, c.combat.ultimate]));
const ULT_SWING = { wind: .6, impact: .8, duration: 1.2 };   // 大招：長前搖→放招→收招
// 哨兵的精神負荷增加（出勤補給可以減少）；到 100 暴走。嚮導沒有負荷
function addSentryTaint(t, amount) {
  if (!TYPES[t.type].guide) t.taint = Math.min(100, t.taint + amount * Math.max(0, 1 - sortieBuff(t, 'calm')));   // 出勤補給：負荷累積變慢
  if (t.taint >= 100 && !t.berserk) { t.berserk = true; sfx('berserk'); flash('暴走!', t.x, t.y - 30, '#ff4d4d', 3); systemNotice(TYPES[t.type].name + '污染達到極限，陷入暴走，開始無差別攻擊！', true); }
}
// 柯林的突擊連刺：每到一個刺擊時間點就刺一下；目標死了或跑出射程，剩下的就不刺
function colynStabStep(t, spec, swing) {
  const U = ULTIMATES[t.type];
  while (swing.stabIdx < swing.stabs.length && swing.age >= swing.stabs[swing.stabIdx]) {
    swing.stabIdx++;
    const foe = swing.target;
    if (!foe || foe.dead || foe.hp <= 0 || Math.hypot(foe.x - t.x, foe.y - t.y) > spec.range * CELL + 12 + (G.cores.includes(foe) ? CORE_HIT_PAD : 0)) { swing.stabIdx = swing.stabs.length; return; }
    const isEnemy = G.enemies.includes(foe), dmg = U.stabDmg * sentryDamageMul(t), col = spec.color || '#e9f2ff';   // 劍光顏色＝角色資料頁的特效顏色
    if (isEnemy && swing.stabIdx === 1) { foe.breakT = U.breakT; flashDmg('破甲', foe.x, foe.y - 46, '#ffcf6a'); }   // 第一刺：破甲（受到的傷害加成在死亡判定前統一算，所有人打牠都有）
    foe.hp -= dmg;
    swing.lungeAt = swing.age;   // 劍往前刺的動畫（js/render.js 的 drawColynSword）
    const a = Math.atan2(foe.y - t.y, foe.x - t.x);
    if (mfxOn('stab')) colynStabV2(t.x + Math.cos(a) * 10, t.y - 8 + Math.sin(a) * 8, foe.x + Math.cos(a) * 8, foe.y - 6, col, swing.stabIdx === swing.stabs.length);   // V2：細長劍光、刀尖閃光、往前噴的火花（js/misc-fx-v2.js）
    else {
    G.effects.push({ bullet: true, stab: true, x1: t.x + Math.cos(a) * 10, y1: t.y - 8 + Math.sin(a) * 8, x2: foe.x + Math.cos(a) * 8, y2: foe.y - 6, life: .12, life0: .12, color: col });   // 刺擊的劍光
    G.effects.push({ ring: true, x: foe.x, y: foe.y, r: 3, r2: 14, life: .16, life0: .16, color: col });
    }
    if (isEnemy) { aggroOnSentry(foe, t); foe.hitT = Math.max(foe.hitT || 0, .16); foe.hitColor = col; enemyHitReact(foe, t.x, t.y, swing.stabIdx === swing.stabs.length); sfxMonsterHit(foe, 0.48, 'colyn-ult'); }
    flashDmg('-' + Math.round(dmg * (isEnemy && foe.breakT > 0 ? U.breakMul : 1)), foe.x, foe.y - 26, col);
    playSentryAttackSound(t);
  }
}
// 近戰普攻的節奏（秒，從出手開始算）：wind＝舉起蓄力結束、impact＝命中瞬間、duration＝收招完成
const MELEE_SWING = {
  normal: { wind: .19, impact: .30, duration: .58 },   // 雷德
  luther: { wind: .29, impact: .43, duration: .78 },   // 路德：重擊，比較慢
  avaren: { wind: .11, impact: .18, duration: .36 },   // 阿瓦倫：短刀，快而俐落
  colyn:  { wind: .1, impact: .16, duration: .34 },    // 柯林：長劍快攻（每秒 1.6 下，收招要比攻擊間隔短）
};
// 玩家（溫特）攻擊：按住左鍵朝游標方向開槍。彈匣 6 發，打完或按 R 裝填；傷害很低、會吸引仇恨。
const PLAYER_ATK = CHARACTERS.winter.playerAttack || { range: 6, dmg: 3, rate: 5, aggro: 3.5, cone: 0.44, mag: 6, reloadTime: 2 };
applyWeaponLevels();   // 武器等級（找諾亞升級；js/equipment.js）
const GUIDE_GUN_TYPES = new Set(['eldrin', 'chris']);
const GUIDE_GUN = { mag: 6, reloadTime: 2 };
// 玩家現在用的槍：溫特＝PLAYER_ATK（手槍，找諾亞升級）；艾德林帶隊＝他自己的數值（data/characters.js 的 combat，技能樹、隊員裝備加過的），
// 再加上出勤補給、守護祝福這類增益（atk 攻擊力、spd 攻擊速度）。LEADER_GUN.aggro＝幾乎不吸仇恨（溫特的槍會把怪拉過來）
const LEADER_GUN = { aggro: 0.8 };
function playerGun() {
  const s = PLAYER_CHARACTER !== 'winter' && TYPES[PLAYER_CHARACTER];
  const weak = bananaDebuffAtk(G && G.player);   // 金蕉大王紅色魔法陣：攻擊下降（js/banana-emperor.js）
  const glove = equipAtkMul();   // 戰術手套：攻擊力加成（js/equipment.js）
  const scope = equipRangeAdd();   // 戰術瞄準鏡：射程多幾格（js/equipment.js）
  if (!s) return weak * glove === 1 && !scope ? PLAYER_ATK : { ...PLAYER_ATK, dmg: PLAYER_ATK.dmg * weak * glove, range: PLAYER_ATK.range + scope };
  const p = G && G.player, buff = k => (p && typeof sortieBuff === 'function' ? sortieBuff(p, k) : 0);
  return { ...PLAYER_ATK, dmg: s.dmg * (1 + buff('atk')) * weak, range: s.range, rate: s.rate * (1 + buff('spd')), aggro: LEADER_GUN.aggro, mag: GUIDE_GUN.mag, reloadTime: GUIDE_GUN.reloadTime, double: 0 };
}
let aimHeld = false, aimClient = null;
// 快速連點：按下到放開比一幀還短（或剛好在射速冷卻中）時，這一下也要開得到槍 → 先記下來，SHOT_QUEUE 秒內冷卻好了就補開
let shotQueuedAt = -Infinity;
const SHOT_QUEUE = .3;
function gunMuzzleAt(who, angle) {
  let x = who.x + Math.cos(angle) * 15, y = who.y - 8 + Math.sin(angle) * 10;
  if (who.dir === 'left') { x -= 5; y += 5; }
  else if (who.dir === 'right') { x += 3; y += 5; }
  else if (who.dir === 'back') y -= 25;
  return { x, y };
}
function spawnGuideGunshot(t, sw) {
  const foe = sw.target, angle = sw.angle, muzzle = gunMuzzleAt(t, angle);
  const endX = foe && !foe.dead ? foe.x : t.x + Math.cos(angle) * TYPES[t.type].range * CELL;
  const endY = foe && !foe.dead ? foe.y : t.y + Math.sin(angle) * TYPES[t.type].range * CELL;
  G.effects.push({ muzzle: true, x: muzzle.x, y: muzzle.y, ang: angle, life: .07, life0: .07 });
  addLightFlash('muzzle', muzzle.x, muzzle.y);
  spawnShellCasing(muzzle.x, muzzle.y, angle);
  G.effects.push({ bullet: true, x1: muzzle.x, y1: muzzle.y, x2: endX, y2: endY, life: .07, life0: .07, color: '#ffe79a' });
  t.gunAmmo = Math.max(0, (t.gunAmmo ?? GUIDE_GUN.mag) - 1);
  sfxAt('gunshot', t.x, t.y, 0.42, t.type);
  if (t.gunAmmo === 0) {
    t.gunReloadT = GUIDE_GUN.reloadTime;
    sfxAt('reload', t.x, t.y, 0.35, t.type);
  }
}
function clientToWorld(cx, cy) {
  const rect = cv.getBoundingClientRect();
  return { x: (cx - rect.left) * cv.width / rect.width / VIEW_SCALE + cam.x, y: (cy - rect.top) * cv.height / rect.height / VIEW_SCALE + cam.y };
}
function startReload(p) {
  if (!p || p.reloadT > 0 || (p.ammo ?? playerGun().mag) >= playerGun().mag) return;
  p.reloadT = playerGun().reloadTime;
  sfx('reload');
}
// 溫特開槍時，這個目標能不能打：回傳 { d 距離, onBody 游標是不是直接點在牠身上 }，不能打就回傳 null。
// 看得到牠身上「任何一個地方」就打得到：腳底、腳邊靠溫特這一側、身體中間、頭、身體左右兩側。
// （以前只看腳底：站在牆邊的高個子怪物、異質核心，腳底那條線常擦到牆角，就變成打不到。）
const SHOT_BODY_PAD = 8;   // 游標點在身體框外幾像素內也算點到
function playerShotCheck(p, e, aim, angDiff) {
  const isCore = G.cores.includes(e);
  if (e.dead || e.carried) return null;
  if (isCore && poolCoreSubmerged(e)) return null;   // 泡在深水裡的核心（深水區還沒抽乾）：打不到（js/pool-tide.js）
  if (!isCore && !sameFloor(p, e)) return null;   // 不同樓層的怪物打不到（js/pathfinding.js）   // carried：抱在珍珠大童身上的核心打不到（js/pearl-elder.js）
  const box = targetBodyBox(e);
  const lit = e.finalBoss || e.finalPillar || bodyShotLit(box, e.x, e.y);   // 最終 BOSS 身上會發光，暗處也打得到   // 稍微暗一點也打得到（門檻在 data/balance.js 的 LIGHT.shotSeeMin、shotDarkCells；js/lighting.js）
  if (!lit) return null;
  const d = Math.hypot(e.x - p.x, e.y - p.y);
  if (d > playerGun().range * CELL) return null;
  const pad = SHOT_BODY_PAD;
  const onBody = aim.x >= box.x0 - pad && aim.x <= box.x1 + pad && aim.y >= box.y0 - pad && aim.y <= box.y1 + pad;
  const ux = (p.x - e.x) / (d || 1), uy = (p.y - e.y) / (d || 1), h = box.y1 - box.y0;
  const spots = [
    [e.x, e.y],                                  // 腳底
    [e.x + ux * 16, e.y + uy * 16],              // 腳邊靠溫特這一側（貼著牆站時，腳底那一點常擦到牆角）
    [box.cx, box.cy],                            // 身體中間
    [box.cx, box.y0 + h * .2],                   // 頭（站在矮牆後面時，上半身從牆上方露出來）
    [box.x0 + 6, box.cy], [box.x1 - 6, box.cy],  // 身體左右兩側
  ];
  if (!spots.some(([x, y]) => hasLineOfSight(p.x, p.y, x, y))) return null;   // 整個身體都被牆擋住
  const da = Math.min(angDiff(e.x, e.y), angDiff(box.cx, box.cy));
  if (!onBody && da > playerGun().cone) return null;
  return { d, onBody };
}
function updatePlayerAttack(dt) {
  const p = G.player;
  if (!p || !MAP_GUN) { updateAmmoHud(); return; }   // MAP_GUN：能開槍的地圖（js/maploader.js）
  if (p.ammo == null) p.ammo = playerGun().mag;
  if (p.gunT > 0) p.gunT -= dt;
  if (p.recoilT > 0) p.recoilT -= dt;
  p.atkCd = (p.atkCd || 0) - dt;
  // 坐在泳圈上也能開槍：射速變慢、命中率下降、每一槍往後飄（js/water-monsters.js 的 WATER_COMBAT）
  if (aimHeld && p.hp > 0) p.gunT = Math.max(p.gunT, 0.3);   // 按住時持續舉槍，不會射完一發就跳回
  if (G.over || dialogueState || elevatorMenuOpen) shotQueuedAt = -Infinity;   // 選單、對話開著：剛才那一下不要留到之後才開
  const wid = playerWeapon(p).id, paint = wid === 'paint';   // 裝的子彈（滾輪換，js/flare.js）
  if (p.reloadT > 0) {   // 手槍彈匣裝填中（換成特殊子彈時也會繼續裝）
    p.reloadT -= dt;
    if (p.reloadT <= 0) { p.ammo = playerGun().mag; }
    if (wid === 'pistol') { updateAmmoHud(); return; }
  }
  updateAmmoHud();
  const queued = performance.now() - shotQueuedAt < SHOT_QUEUE * 1000;   // 剛點了一下（已經放開也算）
  const canFire = !(p.hp <= 0 || !(aimHeld || queued) || !aimClient || p.atkCd > 0 || p.soothingT > 0 || p.sleepT > 0 || p.mothWakeT > 0 || p.slipDizzyT > 0 || p.poolJump || p.poolDownT > 0 || p.poolFall || p.vineCap || p.vineDazeT > 0 || G.over || dialogueState || elevatorMenuOpen);   // 疏導中、被藤蔓吊走不開槍
  if (canFire) shotQueuedAt = -Infinity;   // 這一下開了：用掉
  if (wid === 'flare') { updateFlareGun(p, dt, canFire ? clientToWorld(aimClient.x, aimClient.y) : null, canFire); return; }   // 照明彈（js/flare.js）
  if (playerWeapon(p).special) { updateSpecialGun(wid, p, dt, canFire ? clientToWorld(aimClient.x, aimClient.y) : null, canFire); return; }   // 燃燒彈、麻醉彈（js/special-guns.js）
  if (!canFire) return;
  const aim = clientToWorld(aimClient.x, aimClient.y);
  if (paint) { if (!bulletReady('paint')) { dryFire(p, aim, 'paint'); return; } }   // 漆彈打完：只會「喀」一聲
  else if (p.ammo <= 0) { startReload(p); return; }   // 空彈匣→自動裝填
  const adx = aim.x - p.x, ady = aim.y - p.y, aimAng = Math.atan2(ady, adx);
  if (paint) { p.atkCd = BULLETS.paint.gap; useBullet('paint'); }   // 漆彈：跟一般子彈一樣瞄準，打中的怪物被標記（不扣血）
  else { p.atkCd = 1 / playerGun().rate / (foodRateMul()) / (ringRateMul(p)); p.ammo--; }   // ringRateMul：坐泳圈射速變慢   // 烤魚片：射速變快（js/food.js）
  p.dir = Math.abs(adx) >= Math.abs(ady) ? (adx < 0 ? 'left' : 'right') : (ady < 0 ? 'back' : 'front');
  p.gunT = 0.45; p.recoilT = 0.12; p.recoilAng = aimAng;   // 持槍姿勢（每發刷新，連射時持續舉槍）＋後座力
  ringRecoil(p, aimAng);   // 坐泳圈：開一槍往後飄一點（js/water-monsters.js）
  const vineMate = !paint && typeof vineShotTarget === 'function' ? vineShotTarget(aim) : null;   // 游標點在被絲瓜藤纏住的隊友身上：子彈射斷藤蔓（js/loofah-lady.js）
  if (vineMate) { shootVine(p, vineMate, aim, aimAng); return; }
  const hungMate = !paint && typeof vineHangShotTarget === 'function' ? vineHangShotTarget(aim) : null;   // 游標點在被森林倒吊藤蔓吊著的隊友身上：子彈打藤蔓（js/vines.js）
  if (hungMate) { shootHangVine(p, hungMate, aim, aimAng); return; }
  const lqCoreVine = !paint && typeof loofahCoreShotTarget === 'function' ? loofahCoreShotTarget(aim) : null;   // 游標點在絲瓜女王吊著的核心上：子彈打吊著它的藤蔓（js/loofah-queen.js）
  if (lqCoreVine) { shootLoofahCoreVine(p, lqCoreVine, aim, aimAng); return; }
  const sleepMate = !paint && typeof mothSleepShotTarget === 'function' ? mothSleepShotTarget(aim) : null;   // 游標點在吸了睡眠鱗粉、睡著的隊友身上：開槍把他打醒（js/human-face-butterfly.js）
  if (sleepMate) { shootWakeMate(p, sleepMate, aim, aimAng); return; }
  // 朝游標方向、射程內、照亮的最近怪。
  // 浮在空中／很高的目標（珍珠小童、異質核心）畫面上的身體比腳底高：游標直接點在身體上就一定打中；
  // 扇形判定也同時看腳底和身體中心，取比較接近的角度。
  let best = null, bestD = playerGun().range * CELL, bestOnBody = false;
  const angDiff = (x, y) => { let da = Math.abs(Math.atan2(y - p.y, x - p.x) - aimAng); return da > Math.PI ? 2 * Math.PI - da : da; };
  for (const e of paint ? G.enemies : [...G.enemies, ...G.cores.filter(c => !c.hidden)]) {   // 漆彈只標記怪物；躲在順順宮帽裡的核心打不到（js/elite-cap-king.js）
    const shot = playerShotCheck(p, e, aim, angDiff);
    if (!shot) continue;
    // 點在身上的目標優先；同樣是點在身上或同樣在扇形內，就打最近的
    if ((shot.onBody && !bestOnBody) || (shot.onBody === bestOnBody && shot.d < bestD)) { bestD = shot.d; best = e; bestOnBody = shot.onBody; }
  }
  for (const o of paint ? [] : G.obstacles) {   // 油桶／油箱、異質礦也能瞄準（開槍打爆／慢慢打碎）；漆彈不打
    const isOil = oilItem(o), isOre = o.ore && typeof oreProxy === 'function';
    if ((!isOil && !isOre) || o.hp <= 0) continue;
    const c = isOil ? oilCenter(o) : oreCenter(o), d = Math.hypot(c.x - p.x, c.y - p.y);
    if (d > playerGun().range * CELL || !shotLit(c.x, c.y) || !hasLineOfSight(p.x, p.y, c.x, c.y)) continue;   // shotLit：稍微暗一點也打得到（js/lighting.js）
    // 點在油桶、異質礦的圖上：一定打它（不看扇形角度）。異質礦的「中心」算在底下擋路那排格子，
    // 站在礦旁邊時點礦圖的上半部或邊緣，跟中心的角度會差很多，不這樣做的話子彈會直接飛過去、礦也不會閃白
    {
      const left = o.artX ?? OX + o.c * CELL + obstacleOff(o)[0], top = o.artY ?? OY + o.r * CELL + obstacleOff(o)[1];
      const onArt = isOre ? oreArtHit(o, aim.x, aim.y) : aim.x >= left && aim.x <= left + (o.w || 1) * CELL && aim.y >= top && aim.y <= top + (o.h || 1) * CELL;   // 礦：照畫出來的圖（微調、大小、角度，js/ore.js）
      if ((isOil || !bestOnBody) && onArt) {   // 礦：點在怪物身上的話還是打怪物（油桶照舊優先）
        best = isOil ? oilProxy(o) : oreProxy(o); bestD = d; bestOnBody = true; continue;
      }
    }
    if (bestOnBody) continue;
    let da = Math.abs(Math.atan2(c.y - p.y, c.x - p.x) - aimAng); if (da > Math.PI) da = 2 * Math.PI - da;
    if (da <= playerGun().cone && d < bestD) { bestD = d; best = isOil ? oilProxy(o) : oreProxy(o); }
  }
  const pearlShot = paint || typeof bigPearlShotTarget !== 'function' ? null : bigPearlShotTarget(p, aim, aimAng, bestD, bestOnBody);   // 珍珠大童的大珍珠：開槍推動（js/pearl-elder.js）
  if (pearlShot) { best = pearlShot; bestD = pearlShot.d; bestOnBody = pearlShot.onBody; }
  const crystalShot = paint || typeof fogCrystalShotTarget !== 'function' ? null : fogCrystalShotTarget(p, aim, angDiff, playerGun().range * CELL);   // 霧樹上的紫水晶（js/fog.js）
  if (crystalShot && ((crystalShot.onBody && !bestOnBody) || (crystalShot.onBody === bestOnBody && crystalShot.d < bestD))) { best = crystalShot.proxy; bestD = crystalShot.d; bestOnBody = crystalShot.onBody; }
  const rockShot = paint || typeof rockShotTarget !== 'function' ? null : rockShotTarget(p, aim, playerGun().range * CELL);   // 地圖上的石頭：游標點在石頭圖上才打（點在怪物身上還是打怪物；js/rocks.js）
  if (rockShot && !bestOnBody) { best = rockShot.proxy; bestD = rockShot.d; bestOnBody = true; }
  const fpShot = paint || typeof finalPillarShieldShotTarget !== 'function' ? null : finalPillarShieldShotTarget(p, aim, aimAng, playerGun().range * CELL, bestD, bestOnBody);   // 塔防波次中的核心柱防護罩：打得到但不扣血（js/final-pillar.js）
  if (fpShot) { best = fpShot; bestD = fpShot.d; bestOnBody = fpShot.onBody; }
  const hitPt = best && !best.oilRef && !best.oreRef && !best.bigPearlRef && !best.fogTreeRef && !best.rockRef && !best.fpShieldRef ? (() => { const b = targetBodyBox(best); return { x: b.cx, y: b.cy }; })() : best;   // 子彈打在身體上，不是腳底
  let endX = best ? hitPt.x : p.x + Math.cos(aimAng) * playerGun().range * CELL;
  let endY = best ? hitPt.y : p.y + Math.sin(aimAng) * playerGun().range * CELL;
  if (paint) {   // 漆彈：螢光綠的彈道（BULLETS.paint.color），打中的怪物沾上螢光漆（js/special-guns.js 的 paintMark）
    const { x: mx, y: my } = gunMuzzleAt(p, aimAng), col = BULLETS.paint.color;
    G.effects.push({ muzzle: true, x: mx, y: my, ang: aimAng, life: .06, life0: .06 });
    G.effects.push({ bullet: true, x1: mx, y1: my, x2: endX, y2: endY, life: .09, life0: .09, color: col });
    G.effects.push({ ring: true, x: endX, y: endY, r: 3, r2: best ? 14 : 8, life: .2, life0: .2, color: col });
    if (best) { paintMark(best); sfxAt('hitPaint', endX, endY, 1, 'paint-hit'); }
    SFX.play('shotPaint', 1, 'paint-shot');
    return;
  }
  const wild = mothWildShot(p, aimAng);   // 吸了人面蝶的混亂鱗粉：八成打偏（js/human-face-butterfly.js）
  if (wild) { best = null; endX = wild.x; endY = wild.y; }
  if (best && ringShotMiss(p)) {   // 坐泳圈開槍：命中率下降，這一槍打偏（js/water-monsters.js）
    const off = (Math.random() < .5 ? -1 : 1) * (.12 + Math.random() * .15), L = Math.hypot(endX - p.x, endY - p.y);
    best = null; endX = p.x + Math.cos(aimAng + off) * L; endY = p.y + Math.sin(aimAng + off) * L;
    flash('偏了', endX, endY - 20, '#c6d1dd', .5);
  }
  let eggShot = null;
  if (!best && typeof shootFishEggOnLine === 'function') {   // 沒打到怪物：打中魚卵就引爆（js/clownfish.js）
    eggShot = shootFishEggOnLine(p.x, p.y, endX, endY);
    if (eggShot) { endX = eggShot.x; endY = eggShot.y; }
  }
  if (!best && !eggShot && typeof shootHangiCapOnLine === 'function') {   // 沒打到怪物：打到順順宮帽就把它打開（js/hangi-bao.js）
    const capHit = shootHangiCapOnLine(p.x, p.y, endX, endY);
    if (capHit) { endX = capHit.x; endY = capHit.y; G.effects.push({ ring: true, x: endX, y: endY, r: 2, r2: 9, life: .14, life0: .14, color: '#ffe79a' }); }
  }
  const { x: mx, y: my } = gunMuzzleAt(p, aimAng);
  G.effects.push({ muzzle: true, x: mx, y: my, ang: aimAng, life: .07, life0: .07 });   // 槍口閃光
  addLightFlash('muzzle', mx, my);   // 槍口火光照亮周圍的黑暗
  spawnShellCasing(mx, my, aimAng);  // 彈殼拋出
  G.effects.push({ bullet: true, x1: mx, y1: my, x2: endX, y2: endY, life: .07, life0: .07, color: '#ffe79a' });   // 子彈曳光（飛向目標）
  if (best) G.effects.push({ ring: true, x: endX, y: endY, r: 2, r2: 9, life: .14, life0: .14, color: '#ffe79a' });   // 命中小火花
  igniteSlicksOnLine(p.x, p.y, endX, endY);   // 子彈穿過油汙 → 點燃
  if (best && best.oilRef) { damageOil(best.oilRef, Math.round(playerGun().dmg * (rollCrit('player') || 1)), 'player'); best = null; }   // 打到油桶
  if (best && best.oreRef) { pistolHitOre(best.oreRef, playerGun().dmg); best = null; }   // 打到異質礦：累積傷害，打夠了才碎（js/ore.js）
  if (best && best.rockRef) { const cm = rollCrit('player'); damageRock(best.rockRef, Math.round(playerGun().dmg * (cm || 1)), 'player'); markHit(cm); best = null; }   // 打到石頭：扣血，打完就碎（js/rocks.js）
  if (best && best.fogTreeRef) { const cm = rollCrit('player'); damageFogCrystal(best.fogTreeRef, Math.round(playerGun().dmg * (cm || 1))); markHit(cm); best = null; }   // 打到霧樹的水晶：打破就散霧（js/fog.js）
  if (best && best.fpShieldRef) { finalPillarShieldHit(endX, endY); best = null; }   // 打到核心柱的防護罩：閃一下、提示受保護，不扣血
  if (best && best.bigPearlRef) { shootBigPearl(best.bigPearlRef, p.x, p.y); best = null; }   // 打到大珍珠：往子彈的方向推（js/pearl-elder.js）
  if (best && G.cores.includes(best)) {   // 打中異質核心：叫醒它並扣血，不吸仇恨、不擊退
    const critMul = rollCrit('player');
    playerShootCore(p, best, Math.round(playerGun().dmg * (critMul || 1)), critMul);
    best = null;
  }
  if (best) {
    const critMul = rollCrit('player'), shotDmg = Math.round(playerGun().dmg * (critMul || 1));
    best.hp -= shotDmg;
    if (typeof battleMarkHit === 'function') battleMarkHit(best, PLAYER_CHARACTER);   // 戰績：溫特（或帶隊的艾德林）打中（js/tpad-battle-log.js）
    addStat('pistolDamage', shotDmg);   // 成就：手槍累計傷害
    if (!(best.playerAggroT > 0)) best.alertT = ENEMY_ALERT_TIME;   // 這一槍才把牠吸引過來：頭上冒「！」
    best.playerAggroT = playerGun().aggro;   // 吸引仇恨
    markHit(critMul);                       // 準星旁閃一下命中標記
    best.hitT = Math.max(best.hitT || 0, .14); best.hitColor = '#bfe0ff';
    enemyHitReact(best, p.x, p.y, !!critMul);   // 爆擊算重擊（會擊退、硬直）
    if (critMul) flashCrit('-' + shotDmg, best.x, best.y - 30, true);   // 溫特開槍：算成就
    else flashDmg('-' + shotDmg, best.x, best.y - 26, '#bfe0ff');
    sfxMonsterHit(best, 0.48, 'player', 'hitPistol');
  }
  sfx('shotPistol');
  if (p.ammo <= 0) startReload(p);   // 打完最後一發→自動裝填
  else if (playerGun().double && Math.random() < playerGun().double) p.atkCd = .07;   // 快速射擊（手槍 Lv3 起）：馬上再開一發
}
// 右下角：目前裝的子彈（上面名稱；下面子彈圖＋剩幾發）
// 子彈圖跟以前換槍一樣疊兩張：正在用的在前面、後面露出滾輪往下會換到的那顆，換的時候彈一下
// 新手區：有第二種子彈可以換時，子彈區上方多一個「滑鼠滾輪＋切換子彈」提示（滑鼠圖跟新手教學用的是同一個，樣子在 css/style.css 的 td-mouse）
let ammoHudEl = null, ammoGunEls = null, ammoTextEl = null, ammoNameEl = null, ammoWheelEl = null, ammoHudKey = '';
const AMMO_WHEEL_UIEDIT = /[?&]uiedit=1(&|$)/.test(location.search);   // UI 編輯器預覽：滾輪提示一直顯示，才選得到、調得到（js/ui-layout.js 的 ammoWheel）
function buildAmmoHud() {
  const css = document.createElement('style');
  css.textContent = `
    #ammoHud { position:absolute; right:14px; bottom:14px; z-index:9; display:flex; flex-direction:column; align-items:flex-end; gap:2px; pointer-events:none; }   /* 名稱、子彈圖、數字都靠右對齊，換子彈時右邊緣不動 */
    #ammoHud .ammo-name { height:18px; line-height:18px; white-space:nowrap; color:#eef3fa; font:700 13px 'Microsoft JhengHei',sans-serif; text-shadow:0 1px 2px #000, 0 0 3px #000; }
    #ammoHud .ammo-row { display:flex; flex-direction:column; align-items:flex-end; gap:2px; }   /* 由上往下：名稱、子彈圖、數字 */
    #ammoHud .bullet-stack { position:relative; width:62px; height:var(--stack-height,24px); }   /* 依實際顯示的一至三顆子彈收合高度 */
    #ammoHud .bullet-stack img { position:absolute; right:0; top:var(--stack-top,2px); width:57.6px; height:19.2px; image-rendering:pixelated; transform-origin:right center;
      transition:transform .22s cubic-bezier(.3,1.4,.5,1), filter .22s, opacity .22s; }
    #ammoHud .bullet-stack img.front { z-index:2; transform:translate(0,0) scale(1); filter:drop-shadow(0 0 2px rgba(255,236,190,.95)) drop-shadow(0 0 5px rgba(255,214,140,.55)); opacity:1; }
    #ammoHud .bullet-stack img.prev, #ammoHud .bullet-stack img.next { z-index:1; filter:brightness(.62) saturate(.35) drop-shadow(0 0 1px rgba(160,190,220,.5)); opacity:.85; }
    #ammoHud .bullet-stack img.prev { transform:translate(0,-22px) scale(.75); }
    #ammoHud .bullet-stack img.next { transform:translate(0,22px) scale(.75); }
    #ammoHud .bullet-stack img.off { transform:scale(.5); opacity:0; }
    #ammoHud .ammo-text { height:20px; line-height:20px; font:700 16px sans-serif; color:#dbe7ff; letter-spacing:1px; white-space:nowrap; text-align:right; text-shadow:0 1px 2px #000, 0 0 3px #000; }
    #ammoHud .ammo-text small { position:absolute; right:0; bottom:100%; margin-bottom:4px; font-size:12px; color:#ff9f7a; letter-spacing:0; white-space:nowrap; }   /* 打完的提示浮在最上面，不把整塊往上推 */
    #ammoHud .ammo-text.empty b { color:#ff9f7a; }
    #ammoHud .ammo-wheel-hint { display:none; align-items:center; gap:5px; margin-bottom:4px; color:#ffd479; font:700 12px 'Microsoft JhengHei',sans-serif; white-space:nowrap; text-shadow:0 1px 2px #000, 0 0 3px #000; }
    #ammoHud .ammo-wheel-hint.on { display:flex; }
    #ammoHud .ammo-wheel-hint .td-mouse { width:21px; height:31px; border-width:1.5px; border-radius:11px 11px 9px 9px; }   /* 教學那個滑鼠縮成一半大 */
    #ammoHud .ammo-wheel-hint .td-mouse .td-l, #ammoHud .ammo-wheel-hint .td-mouse .td-r { border-bottom-width:1.5px; }
    #ammoHud .ammo-wheel-hint .td-mouse .td-l { border-right-width:1.5px; border-radius:10px 0 0 0; }
    #ammoHud .ammo-wheel-hint .td-mouse .td-r { border-radius:0 10px 0 0; }
    #ammoHud .ammo-wheel-hint .td-mouse .td-w { top:4px; width:3px; height:6px; margin-left:-1.5px; }
    #ammoHud .ammo-wheel-hint .td-wheel-arrows { font-size:8px; }`
    + (AMMO_WHEEL_UIEDIT ? '#ammoHud .ammo-wheel-hint { pointer-events:auto; }' : '');   // UI 編輯器裡點得到、拖得動（遊戲裡照舊點不到，不擋開槍）
  document.head.appendChild(css);
  ammoHudEl = document.createElement('div');
  ammoHudEl.id = 'ammoHud';
  ammoNameEl = document.createElement('div'); ammoNameEl.className = 'ammo-name';
  const row = document.createElement('div'); row.className = 'ammo-row';
  const stack = document.createElement('div'); stack.className = 'bullet-stack';
  ammoGunEls = WEAPONS.map(w => { const img = new Image(); img.src = w.image || ''; img.alt = w.name; img.className = 'off'; stack.appendChild(img); return img; });
  ammoTextEl = document.createElement('div'); ammoTextEl.className = 'ammo-text';
  row.append(stack, ammoTextEl);
  ammoWheelEl = document.createElement('div'); ammoWheelEl.className = 'ammo-wheel-hint';
  ammoWheelEl.innerHTML = '<span class="td-mouse td-wheel"><i class="td-l"></i><i class="td-r"></i><i class="td-w"></i></span><span class="td-wheel-arrows">▲<br>▼</span><span>切換</span>';
  ammoHudEl.append(ammoWheelEl, ammoNameEl, row);
  document.getElementById('wrap').appendChild(ammoHudEl);
}
function updateAmmoHud() {
  if (typeof MAP_GUN !== 'undefined' && !MAP_GUN) { if (ammoHudEl) ammoHudEl.style.display = 'none'; return; }
  if (!ammoHudEl) buildAmmoHud();
  ammoHudEl.style.display = '';
  const p = G.player, mag = playerGun().mag, ammo = p ? (p.ammo ?? mag) : mag;
  const w = playerWeapon(p), wi = WEAPONS.indexOf(w), n = trialAmmo() ? Infinity : bulletCount(w.id), empty = w.id !== 'pistol' && n <= 0;   // 訓練室試用彈藥：顯示 ∞
  const text = w.id === 'pistol' ? ((p && p.reloadT > 0) ? 'Reload' : ammo + ' / ∞')
    : '<b>' + (n === Infinity ? '∞' : n) + '</b> 發' + (empty ? '<small>沒有子彈了・滾輪換子彈</small>' : '');
  const usable = WEAPONS.map((x, i) => weaponUsable(i) ? 1 : 0).join('') + weaponCycleOrder().join(',');   // 彈匣順序換了也要重畫
  const newbie = isNewbieMap();
  const key = w.id + '|' + text + '|' + usable + '|' + newbie;
  if (key === ammoHudKey) return;   // 沒變就不動 DOM（每幀都會呼叫）
  ammoHudKey = key;
  const nx = weaponStep(wi, 1), pv = weaponStep(wi, -1);   // 順序跟背包的彈匣格一樣（js/flare.js 的 weaponCycleOrder）   // 滾輪往下、往上會換到的那顆（只有兩種時上面不重複顯示）
  const hasNext = nx !== wi, hasPrev = pv !== wi && pv !== nx;
  ammoWheelEl.classList.toggle('on', (newbie && hasNext) || AMMO_WHEEL_UIEDIT);   // 新手區、而且滾輪換得到別的子彈才顯示（UI 編輯器預覽裡一直顯示）
  ammoHudEl.style.setProperty('--stack-height', (24 + (hasNext ? 22 : 0) + (hasPrev ? 22 : 0)) + 'px');
  ammoHudEl.style.setProperty('--stack-top', (hasPrev ? 24 : 2) + 'px');
  ammoGunEls.forEach((img, i) => { img.className = i === wi ? 'front' : i === nx && nx !== wi ? 'next' : i === pv && pv !== wi && pv !== nx ? 'prev' : 'off'; });
  ammoHudEl.style.setProperty('--bc', w.color || '#ffe79a');
  ammoNameEl.textContent = w.name;
  ammoTextEl.classList.toggle('empty', empty);
  ammoTextEl.innerHTML = text;
}
