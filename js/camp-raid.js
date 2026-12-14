/* ===== 定時突襲營地 =====
   戰鬥地圖每隔一段時間，從場上的怪物挑幾隻「離營地最近（走路步數最少）」的，派牠們衝去打營地。
   - 多久一次、一次幾隻：每張地圖自己設（地圖編輯器「📋 地圖規則」的「⏰ 定時突襲」），存在 data/maps.js 的
     raidEvery（幾分鐘一次，0 或空白＝不突襲）、raidSize（一次幾隻，空白＝RAID_DEFAULT_SIZE）。
   - 被派去的怪物身上記 raider = true：附近沒有溫特、隊員、燈、建築時就一路往營地走（js/enemy-ai.js 的 enemyWantsBase、enemySeekBase），
     路上碰到人照樣先打人。
   - 突襲前 RAID_WARN_BEFORE 秒先跳一次提醒，突襲開始時畫面中間跳大橫幅、響營地警報。
   - BOSS、守核心的菁英、在水裡游的、有自己特別行動方式的怪物（鳥頭人、珍珠小童、夯吉寶、絲瓜小姐、地鼠、葫蘆猴、金蕉王、人面蝶）不會被派去。
   - 每次突襲，小隊裡有一隻菁英體當隊長（e.raidLeader）：已經有菁英體就用牠，沒有就把離營地最近的那隻變成菁英體（js/elite-mob.js）。
   - 基地（安全區域）、劇情地圖、訓練室不會突襲。
   - 這張地圖的異質核心全部打破之後就不再突襲（留下來清場時只要專心追殘存的怪物）。
   - 打 BOSS 的時候（campRaidBossFight）：突襲倒數暫停；BOSS 戰結束後至少再等 RAID_AFTER_BOSS 秒才會突襲。
     平常會自己晃去打營地的怪物，BOSS 戰時也先不去（js/enemy-ai.js 的 enemyWantsBase）。
     已經出發的突襲小隊照樣會來（事前有提醒）。 */
const RAID_DEFAULT_SIZE = 4;     // 地圖沒填「一次幾隻」時用這個
const RAID_WARN_BEFORE = 30;     // 突襲前幾秒先提醒
const RAID_AFTER_BOSS = 60;      // BOSS 戰結束後，至少再過幾秒才會突襲（讓玩家喘口氣、回營地整理）
const RAID_BOSS_RANGE = 12;      // BOSS 離溫特幾格以內，而且「真的在打」（見下面），才算「正在打 BOSS」
const RAID_BOSS_ENGAGE = 15;     // BOSS 最後一次掉血後幾秒內，還算「真的在打」（停手超過這麼久就算打完）
const RAID_BOSS_NOTICE_GAP = 60; // 「BOSS 戰中：暫停突襲」的提示，至少隔幾秒才會再跳一次（不會一直重複跳）
// 會走去打營地的怪物種類（其他種類有自己的行動方式，派了也不會去）：沒有 behavior 的一般怪物（史萊姆等）＋這幾種
const RAID_BEHAVIORS = ['clownfish', 'fishhead', 'milkfish', 'milkfishSmall'];

// 這張地圖幾分鐘突襲一次（0＝不突襲）
function campRaidEvery() {
  if (typeof MAP === 'undefined' || !MAP) return 0;
  const m = Number(MAP.raidEvery);
  return Number.isFinite(m) && m > 0 ? m : 0;
}
// 這張地圖一次派幾隻
function campRaidSize() {
  const n = Math.floor(Number(MAP && MAP.raidSize));
  return Number.isFinite(n) && n > 0 ? n : RAID_DEFAULT_SIZE;
}
// 現在這個場景能不能突襲
function campRaidActiveHere() {
  if (typeof MAP_SAFE !== 'undefined' && MAP_SAFE) return false;
  if (typeof MAP_STORY !== 'undefined' && MAP_STORY) return false;
  if (typeof isPracticeMap === 'function' && isPracticeMap()) return false;
  if (!G || G.over || !G.obstacles || !G.obstacles.some(o => o.isBase && o.hp > 0)) return false;   // 沒有營地（或已經被打爆）就不用派
  if (G.cores && G.cores.length && G.cores.every(c => c.dead)) return false;   // 核心全部打破了：不再突襲
  return campRaidEvery() > 0;
}
// 這隻怪物能不能被派去突襲
function campRaidCanSend(e) {
  if (!e || e.hp <= 0 || e.raider || e.dummy || e.mrtRide || e.aqua || e.squadLeader || e.guardPose || e.ratKingHand) return false;
  if (typeof isDifficultyBoss === 'function' && isDifficultyBoss(e)) return false;
  if (e.behavior && !RAID_BEHAVIORS.includes(e.behavior)) return false;
  return true;
}
// 走到營地要幾步（走不到＝Infinity）
function campRaidSteps(e) {
  const [c, r] = cellAt(e.x, e.y);
  const f = typeof onFloorDo === 'function' ? onFloorDo(e, () => flowAt(c, r)) : flowAt(c, r);
  return Number.isFinite(f) ? f : Infinity;
}
// 派出一波突襲；回傳派了幾隻
function launchCampRaid() {
  const picks = G.enemies.filter(campRaidCanSend)
    .map(e => ({ e, d: campRaidSteps(e) }))
    .filter(x => Number.isFinite(x.d))
    .sort((a, b) => a.d - b.d)
    .slice(0, campRaidSize());
  // 隊長：小隊裡已經是菁英體的那隻；沒有的話，挑第一隻（離營地最近）變成菁英體（js/elite-mob.js）
  let leader = picks.find(x => x.e.eliteMob || (x.e.type === 'slime' && x.e.variant === 'giant'));   // 巨型史萊姆＝史萊姆的菁英體
  if (!leader && typeof makeEliteMob === 'function') leader = picks.find(x => makeEliteMob(x.e));
  for (const { e } of picks) {
    e.raider = true;
    e.wanderCell = null; e.aiPath = null; e.seekRestUntil = 0;   // 不再閒晃，馬上出發
    if (leader && e === leader.e) e.raidLeader = true;
    if (typeof flash === 'function') flash(e.raidLeader ? '菁英隊長！' : '突襲！', e.x, e.y - (e.drawHeight || 52) / 2, e.raidLeader ? '#ff5b4a' : '#ff9a3c', e.raidLeader ? 1.6 : 1.2);
  }
  if (!picks.length) return 0;
  if (typeof coreBanner === 'function') coreBanner('異質體突襲營地', '回防或派隊員守住！', '#ff9a3c');
  if (typeof systemNotice === 'function') systemNotice('⚠ ' + picks.length + ' 隻異質體正朝營地突襲！', true);
  if (typeof sfx === 'function') sfx('campWarning');
  return picks.length;
}
// 現在是不是在打 BOSS：有甦醒中的異質核心（畫面上方有核心血條），或溫特附近有 BOSS「真的在打」
// 「真的在打」＝這隻 BOSS 在 RAID_BOSS_ENGAGE 秒內被打掉過血，或剛剛打到溫特；而且跟溫特在同一層樓、RAID_BOSS_RANGE 格以內。
// （2026-12-14 修正：以前只要站在 BOSS 附近就算，站在沒在打的鳥頭人旁邊，營地就永遠不會被突襲）
function campRaidBossFight() {
  if (!G || G.over) return false;
  if (G.cores && G.cores.some(c => c.awake && !c.dead)) return true;
  const p = G.player;
  if (!p || typeof isDifficultyBoss !== 'function') return false;
  const range = RAID_BOSS_RANGE * CELL, now = G.navClock || 0;   // navClock：遊戲時間（暫停時不會走）
  let fight = false;
  for (const e of G.enemies || []) {
    if (!isDifficultyBoss(e)) continue;
    // 每隻 BOSS 都記一下血量：比上一幀少＝剛被打（不管是溫特、隊員、陷阱打的）
    if (e.raidHpSeen !== undefined && e.hp < e.raidHpSeen) e.raidHitAt = now;
    e.raidHpSeen = e.hp;
    if (fight || !(e.hp > 0)) continue;
    if (typeof sameFloor === 'function' && !sameFloor(e, p)) continue;   // 不同樓層不算
    if (Math.hypot(e.x - p.x, e.y - p.y) > range) continue;
    const hitRecently = e.raidHitAt !== undefined && now - e.raidHitAt < RAID_BOSS_ENGAGE;
    const hitPlayer = p.lastAttacker === e && (p.underAttackT || 0) > 0;   // 剛打到溫特（js/enemy-ai.js 記的）
    if (hitRecently || hitPlayer) fight = true;
  }
  return fight;
}
// 每一幀呼叫（js/game.js 的 update）
function updateCampRaid(dt) {
  // 先記下「現在是不是在打 BOSS」，閒晃的怪物要不要去打營地也看這個（js/enemy-ai.js 的 enemyWantsBase）
  const bossNow = campRaidBossFight();
  const wasBoss = !!G.bossFightNow;
  G.bossFightNow = bossNow;
  if (!campRaidActiveHere()) return;
  const every = campRaidEvery() * 60;
  if (bossNow) {
    // BOSS 戰中：倒數停住；第一次停的時候說一聲
    const now = G.navClock || 0;
    if (!wasBoss && !(now - (G.campRaidBossNoticeAt ?? -Infinity) < RAID_BOSS_NOTICE_GAP) && typeof systemNotice === 'function') {
      G.campRaidBossNoticeAt = now;
      systemNotice('BOSS 戰中：異質體暫停突襲營地');
    }
    return;
  }
  if (wasBoss) {
    // BOSS 戰剛結束：離下次突襲至少留 RAID_AFTER_BOSS 秒，提醒也重新算
    G.campRaidT = Math.min(G.campRaidT || 0, Math.max(0, every - RAID_AFTER_BOSS));
    if (G.campRaidT < every - RAID_WARN_BEFORE) G.campRaidWarned = false;
  }
  G.campRaidT = (G.campRaidT || 0) + dt;
  if (!G.campRaidWarned && every > RAID_WARN_BEFORE && G.campRaidT >= every - RAID_WARN_BEFORE) {
    G.campRaidWarned = true;
    if (typeof systemNotice === 'function') systemNotice('異質體正在集結，' + RAID_WARN_BEFORE + ' 秒後可能突襲營地', true);
  }
  if (G.campRaidT >= every) {
    G.campRaidT = 0; G.campRaidWarned = false;
    launchCampRaid();
  }
}
