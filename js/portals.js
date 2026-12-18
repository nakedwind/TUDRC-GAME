/* ===== 出入口與傳送：走到門旁換地圖、電梯、按住連續拾取、逃生樓梯自動上下樓、同一張地圖裡的傳送點 =====
   架構整理階段 5 從 js/game.js 原封不動搬過來（內容沒改）。
   在 塔防原型.html 裡緊接在 js/game.js 後面（第 11 層開頭）：可以用到 game.js 的東西（例如畫布 cv）；
   game.js 和其他檔案在遊戲進行中才呼叫這裡的功能。 */

// ---- 出入口（走到門旁按 Space 進入另一張地圖）----
const PORTAL_RADIUS = 52;   // 離門多近才會出現提示（像素）
const PORTAL_FADE_MS = 500;
const PORTAL_BLACK_MS = 500;
function elevatorNearPlayer() {
  if (!MAP_SAFE || !G.player || !MAP || !MAP.stamps) return null;
  let best = null, bestDistance = 72;
  for (const stamp of MAP.stamps) {
    const tile = mapTileById(stamp.id);
    if (!isElevatorTile(tile)) continue;
    const left = OX + stamp.c * CELL + (stamp.ox || 0), top = OY + stamp.r * CELL + (stamp.oy || 0);
    const x = left + 60, y = top + 140;
    if (stamp === openElevatorStamp) {
      if (playerInsideElevator(stamp)) {
        return { x, top, stamp, mode: 'inside' };
      }
      continue;
    }
    const distance = Math.hypot(x - G.player.x, y - G.player.y);
    if (distance < bestDistance) { bestDistance = distance; best = { x, top, stamp, mode: elevatorOpenAnim?.stamp === stamp ? 'opening' : 'closed' }; }
  }
  return best;
}
function playerInsideElevator(stamp) {
  if (!stamp || !G.player) return false;
  const left = OX + stamp.c * CELL + (stamp.ox || 0), top = OY + stamp.r * CELL + (stamp.oy || 0);
  return G.player.x >= left + 25 && G.player.x <= left + 95 &&
    G.player.y >= top + 55 && G.player.y <= top + 115;
}
// 出入口實際的位置：格子中心＋編輯器「出入口微調」的位移（ox、oy）；radius＝這個出入口自己的判定範圍（沒設＝PORTAL_RADIUS）
const portalXY = pt => { const [x, y] = center(pt.c, pt.r); return [x + (pt.ox || 0), y + (pt.oy || 0)]; };
// 「進入 ○○」提示框的位置：出入口旁邊有門圖就放在門的正上方（跟海報一樣）；沒有門（走廊出口、捷運出口）＝出入口那一格的上緣
function portalPromptSpot(n) {
  let best = null, bd = Infinity;
  for (const s of (MAP && MAP.stamps) || []) {
    if (!PORTAL_DOOR_TILES.has(s.id) && !DOOR_PROMPT_SPOTS[s.id]) continue;   // 門的素材，或畫了門的大圖（例：大樹的門）
    const t = mapTileById(s.id); if (!t) continue;
    const x0 = OX + s.c * CELL + (s.ox || 0), top = OY + s.r * CELL + (s.oy || 0), w = mapStampW(s, t) * CELL, h = mapStampH(s, t) * CELL;
    if (n.x < x0 || n.x > x0 + w || n.y < top - CELL || n.y > top + h + CELL) continue;   // 出入口要在門圖範圍內（上下多算一格）
    const x = x0 + w / 2, d = Math.hypot(x - n.x, top + h / 2 - n.y);
    const spot = doorPromptSpot(s);   // 圖上真正有畫門的地方（js/doors.js）
    if (d < bd) { bd = d; best = spot ? { x: spot.x, y: spot.top - 4 } : { x: doorRunCenterX(s, x0, x0 + w, top), y: top - 4 }; }
  }
  return best || { x: n.x, y: n.y - CELL / 2 };
}
// 雙開門：兩張一格寬的門圖左右並排（例如 1F 餐廳、1F 醫院的「門（電子鎖）」），泡泡要放在整道門的正中間，不是其中一扇。
// 從這張門往左右找：同一種門、上緣同高、左右剛好接上（差 2 像素內）的都算同一道門
function doorRunCenterX(s0, l, r, top) {
  const parts = [];
  for (const s of (MAP && MAP.stamps) || []) {
    if (s === s0 || s.id !== s0.id) continue;
    const t = mapTileById(s.id); if (!t) continue;
    const x0 = OX + s.c * CELL + (s.ox || 0), y0 = OY + s.r * CELL + (s.oy || 0);
    if (Math.abs(y0 - top) <= 2) parts.push([x0, x0 + mapStampW(s, t) * CELL]);
  }
  for (let grew = true; grew;) {
    grew = false;
    for (const [a, b] of parts) {
      if (a < l && Math.abs(b - l) <= 2) { l = a; grew = true; }
      if (b > r && Math.abs(a - r) <= 2) { r = b; grew = true; }
    }
  }
  return (l + r) / 2;
}
function portalNearPlayer() {
  const p = G.player; if (!p || typeof mapPortals === 'undefined') return null;
  let best = null, bd = Infinity;
  for (const pt of mapPortals) {
    if (mrtPortalBlocked(pt)) continue;   // 封鎖中的捷運入口裡面的出入口不作用
    if (typeof portalUsable === 'function' && !portalUsable(pt)) continue;   // 隱藏地道：要先被球球找到（js/rescue-dog.js）
    const [x, y] = portalXY(pt), d = Math.hypot(x - p.x, y - p.y);
    if (d < (pt.radius || PORTAL_RADIUS) && d < bd) { bd = d; best = { portal: pt, x, y }; }
  }
  return best;
}
// 鎖住的出入口：轉一下門把的聲音＋溫特說話（沒寫台詞就用對話編輯器裡溫特的「門鎖住了」，js/locked-doors.js 的 lockedDoorText）
function portalLockedSay(pt) {
  const [x, y] = portalXY(pt);
  sfxAt('lockedDoor', x, y, .35, 'locked-door');
  if (typeof winterSay === 'function' && winterSay(pt.lockText || (lockedDoorText()))) return;
  flash('鎖住了', x, y - 30, '#ffcf89', 1.8);   // 沒有對話框（不應該發生）：至少飄字
}
// 對面的捷運入口還封著：人留在原地，溫特說「另一邊被封住了」（對話編輯器裡溫特的「另一邊被封住」）
function portalFarSealedSay(pt) {
  const [x, y] = portalXY(pt);
  sfxAt('lockedDoor', x, y, .35, 'locked-door');
  winterSay(farSideSealedText());
}
function portalTargetName(pt) { const i = mapIndexById(pt.back && typeof portalDestination === 'function' ? portalDestination(pt).to : pt.to), list = mapList(); return (i >= 0 && list[i] && list[i].name) || '另一張地圖'; }
function placePlayerNearPortal(portal) {
  if (!portal || !G.player) return;
  // 編輯器「🎯 出入口微調」設了 🦶 落地點（portal.land＝從出入口中心往右、往下幾像素）：直接站在那裡；被擋住就從那一格往外找空位
  if (Array.isArray(portal.land)) {
    const [px, py] = portalXY(portal), x = px + portal.land[0], y = py + portal.land[1], [lc, lr] = cellAt(x, y);
    if (inGrid(lc, lr) && !playerBlocked(x, y)) { G.player.x = x; G.player.y = y; return; }
    portal = { c: lc, r: lr };
  }
  // 門格可能是牆或門框；優先站在門前，再從近到遠找能容納角色的空位。
  const offsets = [[0, 1], [0, 0], [1, 0], [-1, 0], [0, -1]];
  for (let radius = 2; radius <= 5; radius++) {
    for (let dr = -radius; dr <= radius; dr++) for (let dc = -radius; dc <= radius; dc++) {
      if (Math.max(Math.abs(dc), Math.abs(dr)) === radius) offsets.push([dc, dr]);
    }
  }
  for (const [dc, dr] of offsets) {
    const c = portal.c + Math.round((portal.ox || 0) / CELL) + dc, r = portal.r + Math.round((portal.oy || 0) / CELL) + dr;   // 微調得比較遠的出入口：從它實際所在的那格開始找
    if (!inGrid(c, r)) continue;
    const [x, y] = center(c, r);
    if (!playerBlocked(x, y)) { G.player.x = x; G.player.y = y; return; }
  }
}
// ---- 按住空白鍵／Enter 連續拾取：地上東西（結晶）很多時不用一直按 ----
// 只連續「拾取」（異質碎片、地上的道具），不會連續開門、對話、坐下
const HOLD_PICKUP = { first: 0.25, every: 0.08 };   // 按下後過 first 秒開始連撿，之後每 every 秒撿一個（秒）
let holdPickupT = 0;
function holdPickupTick(dt) {
  if (!(keys[' '] || keys.enter) || npcArrangeMode || !G.running || G.over || dialogueState || elevatorMenuOpen || !G.player || G.player.sitting) return;
  if ((holdPickupT -= dt) > 0) return;
  holdPickupT = HOLD_PICKUP.every;   // 旁邊沒東西也一直檢查：按著走過去就會撿起來
  if (pickShardsNearPlayer()) {}   // 異質碎片（js/ore.js）
  else if (pickupPropNearPlayer()) useStoragePropNearPlayer(isPickupProp);   // 地上的道具（js/storage-lockers.js）
}
// ---- 逃生樓梯：溫特走到樓梯盡頭（出入口那一格）就自動上／下樓（黑幕淡入淡出），不用再按空白鍵 ----
// 只有樓梯（render.js 的 stairPortalDir 認得的）會自動；門、電梯照舊按空白鍵
let stairArmed = true;   // 剛到新樓層時如果站在樓梯出入口上：要先走出那一格，再走回來才會觸發
function autoStairTravel() {
  const p = G.player;
  if (!p || p.sitting || mapTransitioning || !G.running || G.over || dialogueState || elevatorMenuOpen || typeof mapPortals === 'undefined' || typeof stairPortalDir !== 'function') return;
  const c = Math.floor((p.x - OX) / CELL), r = Math.floor((p.y - OY) / CELL);
  const pt = mapPortals.find(q => q.c === c && q.r === r && !q.elevator && !(mrtPortalBlocked(q)) && stairPortalDir(q));
  if (!pt) { stairArmed = true; return; }
  if (stairArmed && anyMoveKey()) { stairArmed = false; enterPortal(pt); }   // 要是自己走進去的（按著移動鍵）才會觸發
}
// ---- 同一張地圖裡的傳送點（地圖編輯器「🚪 出入口」選「這張地圖」設的，pt.at＝送到哪一格）----
// 不重新載入地圖：怪物、戰況都照舊，只把溫特（和跟在身邊的隊員）移到對面那扇門前
const WARP_FOLLOW_CELLS = 8;   // 離溫特幾格內的隊員會一起被傳送過去（跟隨護衛中的隊員不管多遠都會跟；傳送藤蔓 js/vines.js 也用這個）
const WARP_SPOT_STEPS = 12;    // 傳送到對面後，從溫特站的格子往外最多走幾步幫隊員找空位（找不到位置的隊員會留在原地等）
function teleportInMap(pt) {
  const p = G.player, [tc, tr] = pt.at;
  if (!inGrid(tc, tr)) { flash('傳送點的目的地不在地圖裡', p.x, p.y - 30, '#ff8f8f'); return; }
  const followers = (G.towers || []).filter(t => t.hp > 0 && !t.sitting && !t.berserk &&
    (t.mode === 'escort' || Math.hypot(t.x - p.x, t.y - p.y) <= WARP_FOLLOW_CELLS * CELL));
  mapTransitioning = true;
  Object.keys(keys).forEach(key => { keys[key] = false; });
  sfx('door');
  requestAnimationFrame(() => {
    mapTransition.classList.add('visible');
    setTimeout(() => {
      // 這個傳送點設了 🦶 落地點（從送到的那格中心算起）：站在那裡；沒設：照舊站在那格（或那格的出入口）前面
      placePlayerNearPortal(Array.isArray(pt.land) ? { c: tc, r: tr, land: pt.land } : mapPortals.find(q => q.c === tc && q.r === tr) || { c: tc, r: tr });
      // 隊員排在溫特身邊的空格（一人一格）：從溫特站的格子沿著「走得過去」的格子往外找，
      // 不會被放到水的另一邊、牆後面這種跟溫特不通的地方（不然隊員一落地就說去不了部隊長身邊）
      const [pc, pr] = cellAt(p.x, p.y), spots = [], seen = new Set([pc + ',' + pr]), queue = [[pc, pr, 0]];
      for (let head = 0; head < queue.length && spots.length < followers.length; head++) {
        const [c, r, steps] = queue[head];
        if (steps >= WARP_SPOT_STEPS) continue;   // 最多往外找 WARP_SPOT_STEPS 步
        for (const [dc, dr] of [[0, 1], [-1, 0], [1, 0], [0, -1]]) {
          const nc = c + dc, nr = r + dr, key = nc + ',' + nr;
          if (seen.has(key) || !sentryCellWalkable(nc, nr, true, true) || edgeBetween(c, r, nc, nr)) continue;
          seen.add(key); queue.push([nc, nr, steps + 1]); spots.push(center(nc, nr));
        }
      }
      for (const t of followers) {
        const spot = spots.shift();
        if (!spot) {   // 對面太擠（例如池核泳池中間的祕密小島，只站得下一個人）：這位隊員留在原地，安靜等部隊長回來（js/sentry.js 的 leftBehind）
          t.leftBehind = true; t.leftBehindT = 0; t.navPath = null; t.navGoal = null;
          sentryStatus(t, '在這裡等' + (typeof leaderLabel === 'function' ? leaderLabel().replace('身邊', '') : '部隊長') + '回來');
          continue;
        }
        t.leftBehind = false;
        t.x = spot[0]; t.y = spot[1]; t.navPath = null; t.navGoal = null;
        if (t.mode === 'goto') t.target = null;
      }
      stairArmed = false;
      updateCamera(); draw();
      requestAnimationFrame(() => mapTransition.classList.remove('visible'));
      setTimeout(() => { mapTransitioning = false; }, PORTAL_FADE_MS);
    }, PORTAL_FADE_MS + PORTAL_BLACK_MS);
  });
}
function enterPortal(pt) {
  if (mapTransitioning) return;
  if (pt.locked) { portalLockedSay(pt); return; }   // 鎖住的出入口（基地編輯器🎯出入口微調勾「鎖住」）：人留在原地，溫特說一句
  if (pt.at && pt.to === MAP.id) { teleportInMap(pt); return; }   // 同一張地圖裡的傳送點
  // ↩️ 回到進來的地方的出口：改送回當初進來的那張地圖（js/maploader.js 的 portalDestination）
  const dest = portalDestination(pt), toId = dest.to;
  if (mapIndexById(toId) < 0) { flash('地圖不存在', G.player.x, G.player.y - 30, '#ff8f8f'); return; }
  const fromId = MAP.id;
  if (!pt.elevator && !pt.back && mrtFarSideSealed(fromId, toId)) { portalFarSealedSay(pt); return; }   // 對面的入口還封著：過不去（js/mrt-locks.js）
  rememberPortalCameFrom(fromId, pt, toId);   // 要去的地圖有 ↩️ 出口：記下從哪個門口進去
  const pauseHere = !MAP_SAFE && !!mapList()[mapIndexById(toId)]?.story;   // 戰鬥地圖 → 劇情地圖：這裡的戰場暫停保存（js/combat-progress.js）
  const source = { map: MAP, c: pt.c, r: pt.r, cols: MAP.cols, rows: MAP.rows,
    stair: !pt.elevator && typeof stairPortalDir === 'function' ? stairPortalDir(pt) : null };
  mapTransitioning = true;
  achieveOnTravel(pt.elevator ? 'elevator' : source.stair ? 'stair' : 'door');   // 成就：爬樓梯、只搭電梯
  Object.keys(keys).forEach(key => { keys[key] = false; });
  if (!pt.elevator) {   // 上／下樓梯、走進捷運入口：腳步聲；其他出入口：開門聲
    const stair = source.stair || (mrtStairPortal(pt) ? 'down' : null);
    sfx(stair === 'down' ? 'stairsDown' : stair === 'up' ? 'stairsUp' : 'door');
  }
  requestAnimationFrame(() => {
    mapTransition.classList.add('visible');
    setTimeout(() => {
      setTimeout(() => {
        if (pauseHere) { pauseBattleForStory(); suspendLeavingBattle(); }   // 戰場也存一份到瀏覽器：在劇情地圖裡重新整理、關掉網頁，回來還接得上（js/combat-progress.js）
        else suspendLeavingBattle();   // 走去別張地圖：這裡的戰場暫停，走回來接著打（js/combat-progress.js）
        if (pauseHere || !resumePausedBattle(toId)) {       // 從劇情地圖走回暫停中的戰場：原樣接著打
          switchMap(mapIndexById(toId));       // 全黑維持半秒後換地圖
          begin(false);                         // 重建並進入遊玩狀態，不播放開始按鈕聲
        }
        let back = pt.elevator ? null : returnPortalCell(fromId, source);
        if (dest.c != null) back = mapPortals.find(q => q.c === dest.c && q.r === dest.r) || back;   // ↩️ 回原處：站回當初走進去的那個門口
        let arrivalElevator = null;
        if (pt.elevator) {
          arrivalElevator = (MAP.stamps || []).find(isElevatorStamp) || null;
          if (arrivalElevator) {
            openElevator(arrivalElevator);
            const x = OX + (arrivalElevator.c + 1.5) * CELL + (arrivalElevator.ox || 0);
            const y = OY + (arrivalElevator.r + 3.5) * CELL + (arrivalElevator.oy || 0);
            if (!playerBlocked(x, y)) { G.player.x = x; G.player.y = y; }
          }
        } else placePlayerNearPortal(back);
        placeArrivedFollowers(!!pt.elevator);   // 跟過來的雷德、被邀請吃飯的人：馬上站到溫特旁邊（不會先出現在別的地方再瞬移，js/base-follow.js）
        stairArmed = false;   // 剛到的位置如果剛好在樓梯出入口上，不要馬上又被送回去
        updateCamera(); draw();
        requestAnimationFrame(() => mapTransition.classList.remove('visible'));
        if (arrivalElevator) {
          setTimeout(() => {
            if (!(MAP.stamps || []).includes(arrivalElevator)) { mapTransitioning = false; return; }
            startElevatorClose(arrivalElevator);
            setTimeout(() => {
              if (openElevatorStamp === arrivalElevator) {
                finishElevatorClose(arrivalElevator);
                sfx('elevator');
              }
              mapTransitioning = false;
            }, 550);
          }, PORTAL_FADE_MS + 180);
        } else setTimeout(() => { mapTransitioning = false; }, PORTAL_FADE_MS);
      }, PORTAL_BLACK_MS);
    }, PORTAL_FADE_MS);
  });
}
window.addEventListener('keyup', e => {
  keys[String(e.key || '').toLowerCase()] = false;
  const mk = MOVE_CODES[e.code]; if (mk) keys[mk] = false;   // 移動鍵依實體按鍵放開（輸入法切換中也放得開）
  if (!mk && (e.key === 'Process' || !e.code)) releaseMoveKeys();   // 輸入法吃掉、看不出是哪個鍵放開：保險起見全部放開（還按著的話馬上又會被按下）
});
