/* 劇情裡的「自由行動」和「手電筒」（給 🎬 劇情編輯器的劇情播放器 js/story-scene.js 用）
   自由行動：劇情停在某一頁，玩家用 WASD／方向鍵操控一個角色走動，鏡頭跟著走；走進出口的門才翻到下一頁。
     ・門（後室木門這類 data/doors.js 的門）前按 Space：出口那扇門＝進去；「能打開的門」＝打開；其他門＝鎖住了，角色自言自語
     ・壁燈（森林的木柱吊燈，js/lighting.js 的 MAP_LAMP_TILES）：劇情裡平常是暗的，走近才亮，亮了不會熄
     ・濃霧（fogL／fogR／fogU／fogD 四個範圍，[欄, 列, 寬, 高]）：越往外走霧越濃，走到最外側就從對面的霧裡出來（被困在這張地圖）
   手電筒：角色欄位 flash、每頁 flash: { 角色id: true／false }；朝面向的方向照出扇形光（自由行動時跟著滑鼠）。
   光錐的畫法跟遊戲的高亮度手電筒共用 js/equipment.js（光源上的 storyBeam、holder 標記）。
   每頁的寫法：play: { who: 角色id, exit: [欄, 列], opens: [[欄, 列], …], lamps: true, fogL: [欄, 列, 寬, 高], …, lock, lockAgain, loop,
     roamAfter: 秒, roamers: [{ type: 'slime'／'lifeform', at: [欄, 列], to: [欄, 列] }, …], scare: [台詞…], blind: [台詞…], callAt: [欄, 列], call: [台詞…],
     scareEmote: 嚇到時頭上的符號（沒寫＝陰影線，''＝不冒符號）, exitLabel: 出口的提示字（沒寫＝「開門」，例如「進去」「上樓」）,
     spots: [{ at: [欄, 列], r: 幾格內觸發, lines: [台詞…], emote, look: [欄, 列] 鏡頭先移過去看, hold: 看幾秒才說話, zoom, puff: [欄, 列] 冒一大團黑霧 }, …] }
   走到就觸發（spots）：角色第一次走進 r 格內就自言自語；有 look 的話鏡頭先慢慢移過去聚焦（這時不能走），看 hold 秒後才說話，講完鏡頭回到角色身上 */
const StoryWalk = (() => {
  // 手電筒：跟遊戲裡「高亮度手電筒」LV3 一樣亮（直接讀 data/equipment.js，裝備編輯器改了這裡也跟著變）
  //   r＝照多遠（像素）、half＝扇形的一半有幾度（跟遊戲一樣用 spread）；讀不到裝備資料時用後面的數字
  const FLASH_LV = 3;
  const flash = () => {   // 用到時才讀（這個檔比 data/equipment.js 早載入）
    const v = typeof EQUIPMENT !== 'undefined' && EQUIPMENT.find(e => e.id === 'headlamp')?.levels?.[FLASH_LV - 1];
    return { r: v?.light || 340, half: v?.spread || 36 };
  };
  // scareAt＝怪物在幾格內、而且看得到（在畫面裡、沒被牆擋住、被手電筒／身邊 seeGlow 格／亮著的壁燈、日光燈照到）才會嚇到；blindAt＝嚇到之後，怪物在幾格內會發現牠們看不見自己；blindDelay＝嚇到講完至少隔幾秒；roamSpeed＝遊蕩怪物走多快（像素／秒）
  // speed＝走路速度是遊戲裡溫特的幾倍；talk＝離門幾格內會出現「開門」提示、按 Space 開門；exit＝離出口幾格內按 Space 就進去
  // lamp＝離壁燈幾格內就亮起來；lampOn＝壁燈亮起來花幾秒（中間會閃幾下）
  // wrapAt＝濃霧走到多深（0＝霧的入口，1＝最外側）就被送到另一邊；arriveAt＝送過去時站在那一邊的多深（要比 wrapAt 淺，不然會被送回來）
  // veil＝走進濃霧時蓋在畫面上的霧色（R, G, B）、veilMax＝最濃時蓋多少（1＝完全看不到）
  const PLAY = { scareAt: 9, seeGlow: 2.5, blindAt: 3, blindDelay: 1.5, roamSpeed: 38, speed: .85, talk: 1.6, exit: 1.1, lamp: 2.5, lampOn: .6, wrapAt: .92, arriveAt: .8, veil: [118, 124, 130], veilMax: .97 };
  // 濃霧的四個方向：左邊的霧走到最左邊 → 從右邊的霧出來；上面的霧走到最上面 → 從下面的霧出來（反過來也一樣）
  const FOG_KEYS = { fogL: 'left', fogR: 'right', fogU: 'up', fogD: 'down' }, FOG_PAIR = { fogL: 'fogR', fogR: 'fogL', fogU: 'fogD', fogD: 'fogU' };
  // 自言自語的預設台詞（編輯器沒填就用這些）
  // 走到就觸發的預設：r＝幾格內觸發、hold＝鏡頭聚焦後看幾秒才開始說話
  const SPOT = { r: 2, hold: 2.2 };
  const LINES = { lock: '這扇門被鎖住了……剛剛還打得開的……', lockAgain: '……還是打不開。', loop: '……這裡，剛剛是不是走過了？' };
  const FACE_ANGLE = { right: 0, front: Math.PI / 2, left: Math.PI, back: -Math.PI / 2 };
  const KEY_DIR = { w: 'up', arrowup: 'up', s: 'down', arrowdown: 'down', a: 'left', arrowleft: 'left', d: 'right', arrowright: 'right' };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = t => t * t * (3 - 2 * t);
  const offX = () => typeof OX !== 'undefined' ? OX : 0, offY = () => typeof OY !== 'undefined' ? OY : 0;   // 地圖畫在畫面上的位移（劇情地圖通常是 0）

  let W = null;                 // 自由行動中：{ step, a, loops, loopLine, tried, host }
  let fogs = null, lampsLit = new Map(), veil = 0, T = 0, lampCache = null;
  const keys = new Set();       // 按著的方向鍵
  let aimAt = null, aimByMouse = false;   // 手電筒跟著滑鼠：滑鼠動了就跟滑鼠，用鍵盤走路就改回照走的方向
  let foot = null;

  function reset() { W = null; fogs = null; lampsLit = new Map(); veil = 0; T = 0; lampCache = null; stopSteps(); }
  // 地圖上的壁燈一開始就全部亮著（劇情設定 lampsOn；不用走近、也不會閃）
  function lightAll() { for (const L of lampSpots()) lampsLit.set(L.key, -99); }
  function stopSteps() { keys.clear(); if (foot) foot.pause(); }
  // 離這一點最近的門（3 格以內；js/doors.js 的 mapDoors）
  function nearDoor(p) {
    if (!p || typeof mapDoors === 'undefined') return null;
    const x = p[0] * CELL, y = p[1] * CELL; let best = null, bd = CELL * 3;
    for (const d of mapDoors) { const dd = Math.hypot(d.x - x, (d.y0 + d.y) / 2 - y); if (dd < bd) { bd = dd; best = d; } }
    return best;
  }
  // host：播放器給的工具 { talk(文字)：角色自言自語、snapCam(x, y)：鏡頭直接跳過去、skipping：快轉中 }
  function start(step, a, host) {
    fogs = {}; for (const k of Object.keys(FOG_KEYS)) if (Array.isArray(step[k]) && step[k].length === 4) fogs[k] = step[k];
    if (host.skipping) {   // 快轉（從後面的頁預覽）：當作已經走到出口、能開的門都開過了
      for (const p of step.opens || []) { const d = nearDoor(p); if (d && typeof setDoorOpen === 'function') setDoorOpen(d, true, true); }
      if (step.exit) { a.x = step.exit[0] * CELL; a.y = step.exit[1] * CELL; a.dir = 'back'; }
      a.hidden = false; W = null; return false;
    }
    a.target = null; a.path = []; a.moving = false; a.sitting = null;
    if (a.hidden) { a.hidden = false; a.alpha = 0; }
    keys.clear(); aimByMouse = false;
    W = { step, a, host, loops: 0, loopLine: false, tried: new Set(), t: 0, roamers: null, scared: false, blind: false, called: false, calmAt: 0, clearEmote: false, spotsDone: new Set(), focus: null };
    return true;
  }
  // 這一點（像素）在某個濃霧範圍裡有多深：0＝霧的入口那一邊、1＝最外側；不在範圍裡＝-1
  function fogDepth(key, x, y) {
    const b = fogs?.[key]; if (!b) return -1;
    const cx = x / CELL, cy = y / CELL, [bx, by, bw, bh] = b;
    if (cx < bx || cx > bx + bw || cy < by || cy > by + bh) return -1;
    const side = FOG_KEYS[key];
    return clamp(side === 'left' ? (bx + bw - cx) / bw : side === 'right' ? (cx - bx) / bw : side === 'up' ? (by + bh - cy) / bh : (cy - by) / bh, 0, 1);
  }
  function deepestFog(x, y) {
    let best = null;
    for (const k of Object.keys(fogs || {})) { const d = fogDepth(k, x, y); if (d >= 0 && (!best || d > best.d)) best = { k, d }; }
    return best;
  }
  // 走路會不會撞到：跟遊戲裡溫特走路用同一套判定（js/game.js 的 playerBlocked）；出錯就退回簡單的格子判定
  function blocked(a, x, y) {
    try { if (typeof playerBlocked === 'function') return playerBlocked(x, y, a); } catch (e) { /* 劇情裡沒有戰場資料：改用下面的 */ }
    const r = typeof PLAYER !== 'undefined' ? PLAYER.r : 10;
    return [[-r, -r], [r, -r], [-r, r], [r, r]].some(([ox, oy]) => { const [c, rr] = cellAt(x + ox, y + oy); return !inGrid(c, rr) || isWall(c, rr); });
  }
  function freeSpotNear(a, x, y, box) {   // 被濃霧送過去時，找離目標最近、站得下的地方（不能跑出那個霧的範圍）
    const inBox = (px, py) => !box || (px >= box[0] * CELL && px <= (box[0] + box[2]) * CELL && py >= box[1] * CELL && py <= (box[1] + box[3]) * CELL);
    for (let rad = 0; rad <= CELL * 4; rad += CELL / 4) {
      const n = rad ? Math.max(8, Math.round(rad / 6)) : 1;
      for (let i = 0; i < n; i++) {
        const t = i / n * Math.PI * 2, px = x + Math.cos(t) * rad, py = y + Math.sin(t) * rad;
        if (inBox(px, py) && !blocked(a, px, py)) return [px, py];
      }
    }
    return null;
  }
  function wrapThroughFog(key) {   // 走到霧的最外側：從對面的霧出來，站在差不多深、差不多相對位置的地方
    const to = FOG_PAIR[key], from = fogs[key], dest = fogs[to]; if (!dest) return;
    const a = W.a, side = FOG_KEYS[to], horiz = side === 'left' || side === 'right';
    const cross = horiz ? (a.y / CELL - from[1]) / from[3] : (a.x / CELL - from[0]) / from[2];   // 跟走的方向垂直那一邊的相對位置（0～1）
    const [bx, by, bw, bh] = dest, k = PLAY.arriveAt;
    const tx = horiz ? (side === 'left' ? bx + bw * (1 - k) : bx + bw * k) : bx + bw * clamp(cross, 0, 1);
    const ty = horiz ? by + bh * clamp(cross, 0, 1) : (side === 'up' ? by + bh * (1 - k) : by + bh * k);
    const spot = freeSpotNear(a, tx * CELL, ty * CELL, dest); if (!spot) return;
    [a.x, a.y] = spot;
    W.host.snapCam?.(a.x, a.y);   // 鏡頭直接跟過去（霧很濃，看不出來）
    W.loops++; if (W.loops === 1) W.loopLine = true;   // 第一次繞回來：走出霧之後自言自語一句
  }
  // 地圖上的門（data/doors.js 的門，「只是圖片」的也算）：門板正下方的位置（像素）
  function doorSpots() {
    const out = [];
    if (typeof DOOR_TILES === 'undefined' || !MAP) return out;
    for (const s of MAP.stamps || []) {
      if (!DOOR_TILES[s.id]) continue;
      const t = mapTileById(s.id); if (!t) continue;
      out.push({ s, x: offX() + (s.c + mapStampW(s, t) / 2) * CELL + (s.ox || 0), y: offY() + (s.r + mapStampH(s, t)) * CELL + (s.oy || 0), top: offY() + s.r * CELL + (s.oy || 0) });
    }
    return out;
  }
  function exitDoor() {   // 出口那扇門：離「出口」那一點最近的門（3 格以內）
    const e = W.step.exit; if (!e) return null;
    let best = null, bd = CELL * 3;
    for (const d of doorSpots()) { const dd = Math.hypot(d.x - e[0] * CELL, d.y - e[1] * CELL); if (dd < bd) { bd = dd; best = d; } }
    return best;
  }
  // 角色旁邊可以按 Space 的東西（跟遊戲一樣：走近才出現提示，按了才有動作）
  //   kind：'exit'＝出口（進去就結束自由行動）、'door'＝能開的門（開／關）、'lock'＝鎖住的門（轉不開、自言自語）
  function nearThing() {
    if (!W) return null;
    const a = W.a, e = W.step.exit, ex = exitDoor();
    if (e && Math.hypot(a.x - e[0] * CELL, a.y - e[1] * CELL) < PLAY.exit * CELL) return { kind: 'exit', spot: ex, x: ex ? ex.x : e[0] * CELL, top: ex ? ex.top : e[1] * CELL - CELL * 1.3 };   // 沒有門圖的出口（小屋門口、樓梯）：提示框放在出口上面一點
    let best = null, bd = PLAY.talk * CELL;
    // 量到門板最近的地方（門的上緣到下緣之間）：從門的下面、上面都搆得到（跟遊戲的門一樣）
    for (const d of doorSpots()) { const dd = Math.hypot(d.x - a.x, clamp(a.y, d.top, d.y) - a.y); if (dd < bd) { bd = dd; best = d; } }
    if (!best) return null;
    if (ex && best.s === ex.s) return { kind: 'exit', spot: best, x: best.x, top: best.top };
    const md = typeof mapDoors !== 'undefined' ? mapDoors.find(d => d.stamp === best.s) : null;
    if (md && (W.step.opens || []).some(p => nearDoor(p) === md)) return { kind: 'door', door: md, spot: best, x: best.x, top: best.top };   // 編輯器裡點過的門：可以自由開關
    if (md && md.open) return null;   // 本來就開著的門：沒什麼好按的
    return { kind: 'lock', spot: best, x: best.x, top: best.top };
  }
  // 提示框要寫的字和位置（播放器畫在角色附近的門上面）；正在自言自語時不顯示
  function prompt() {
    const t = nearThing(); if (!t) return null;
    return { x: t.x, top: t.top - 6, text: t.kind === 'door' && t.door.open ? '關門' : t.kind === 'exit' && W.step.exitLabel ? W.step.exitLabel : '開門' };
  }
  // 角色身體有沒有壓在門的格子上（壓著就關不起來，不然會被關在牆裡）
  function standingIn(door) {
    const a = W.a, r = typeof PLAYER !== 'undefined' ? PLAYER.r : 10;
    return [[-r, -r], [r, -r], [-r, r], [r, r], [0, 0]].some(([ox, oy]) => door.cells.includes(cellAt(a.x + ox, a.y + oy).join(',')));
  }
  // 按 Space：開／關門、試著開鎖住的門、走進出口。回傳 true＝走進出口了（播放器接著翻下一頁）
  function interact() {
    const t = nearThing(); if (!t) return false;
    if (t.kind === 'exit') return finish();
    if (t.kind === 'door') {
      const d = t.door, open = !d.open;
      if (!open && standingIn(d)) return false;
      if (typeof setDoorOpen === 'function' && setDoorOpen(d, open, true) && typeof sfx === 'function') sfx(d.sound || 'door');   // 開門聲直接播（遊戲的 sfxAt 是量到溫特的距離，劇情裡溫特不在旁邊會聽不到）
      if (open && !W.called && W.step.callAt && nearDoor(W.step.callAt) === d) { W.called = true; say(W.step.call); }   // 第一次打開這扇門：又聽到呼喚聲（play.call）
      return false;
    }
    if (typeof sfx === 'function') sfx('TryingToOpenDoor');   // 轉門把轉不開的聲音
    const again = W.tried.has(t.spot.s); W.tried.add(t.spot.s);
    W.host.talk(again ? (W.step.lockAgain || LINES.lockAgain) : (W.step.lock || LINES.lock));
    return false;
  }
  // ---- 遊蕩的怪物（play.roamers）：自由行動開始 roamAfter 秒後出現，在兩點之間來回走、不會攻擊（js/story-scene.js 生出來） ----
  //   怪物第一次靠近到 PLAY.scareAt 格內：嚇到（頭上陰影線）＋說 play.scare 的台詞
  //   嚇到講完、過 PLAY.blindDelay 秒後，怪物在 PLAY.blindAt 格內：發現牠們看不見自己（頭上問號）＋說 play.blind 的台詞
  function roamEvents(talking) {
    const st = W.step, a = W.a;
    if (!W.roamers && st.roamers?.length && W.t >= (Number(st.roamAfter) || 0) && W.host.spawn) W.roamers = W.host.spawn(st.roamers) || [];
    if (!W.roamers?.length || talking) return;
    const near = cells => W.roamers.some(e => !e.gone && Math.hypot(e.x - a.x, e.y - a.y) < cells * CELL && clearLine(a, e));
    if (!W.scared && W.roamers.some(e => seen(a, e))) { W.scared = true; say(st.scare, st.scareEmote ?? 'shade'); return; }
    if (W.scared && !W.blind && W.t - W.calmAt >= PLAY.blindDelay && near(PLAY.blindAt)) { W.blind = true; say(st.blind, 'question'); }
  }
  // 角色真的「看到」這隻怪物了嗎：在畫面裡、中間沒有牆擋著，而且被照亮——在手電筒的光裡、身邊 seeGlow 格內，或站在亮著的壁燈旁
  function seen(a, e) {
    if (e.gone || Math.hypot(e.x - a.x, e.y - a.y) > PLAY.scareAt * CELL) return false;
    if (W.host.onScreen && !W.host.onScreen(e.x, e.y - CELL * .4)) return false;
    if (!clearLine(a, e)) return false;
    const d = Math.hypot(e.x - a.x, e.y - a.y);
    if (d < PLAY.seeGlow * CELL) return true;
    const F = flash(), diff = Math.atan2(e.y - a.y, e.x - a.x) - beamAngle(a), off = Math.abs(Math.atan2(Math.sin(diff), Math.cos(diff)));
    if (a.flash && d < F.r * .85 && off < (F.half + 6) * Math.PI / 180) return true;
    for (const L of lampsLit.size ? lampSpots() : []) if (lampsLit.has(L.key) && Math.hypot(L.x - e.x, L.y - e.y) < (L.r || 170) * .7) return true;
    if (typeof flickerLights === 'function') for (const L of flickerLights()) if (L.on && Math.hypot(L.x - e.x, L.y - e.y) < (typeof FLICKER !== 'undefined' ? FLICKER.radius : 180) * .6) return true;   // 亮著的日光燈下
    return false;
  }
  function clearLine(a, e) {   // 中間有沒有牆擋住（每 8 像素檢查一次）
    const n = Math.ceil(Math.hypot(e.x - a.x, e.y - a.y) / 8);
    for (let i = 1; i < n; i++) { const [c, r] = cellAt(a.x + (e.x - a.x) * i / n, a.y + (e.y - a.y) * i / n); if (!inGrid(c, r) || isWall(c, r)) return false; }
    return true;
  }
  // 自言自語一串台詞（每行一句；「名字：台詞」＝別人說的，例如「？？？：……」）；emote＝說話時頭上的符號，講完收掉
  function say(lines, emote) {
    const list = (Array.isArray(lines) ? lines : String(lines || '').split(/\r?\n/)).map(x => String(x).trim()).filter(Boolean);
    if (!list.length) { W.calmAt = W.t; return; }
    if (emote) { W.a.emote = emote; W.a.emoteT = 0; W.clearEmote = true; } else W.clearEmote = true;
    W.host.talk(list);
  }
  // ---- 走到就觸發（play.spots）：回傳 true＝這時不能走（鏡頭正在聚焦） ----
  function spotEvents(dt, talking) {
    const f = W.focus, a = W.a;
    if (f) {   // 鏡頭聚焦中：看 hold 秒 → 說話 → 講完才把鏡頭還給角色
      f.t += dt;
      if (!f.said && f.t >= f.hold) { f.said = true; say(f.lines, f.emote); if (!f.lines?.length) W.focus = null; }
      else if (f.said && !talking) W.focus = null;
      return true;
    }
    if (talking) return false;
    let fired = false;   // 同一格畫面只觸發一個（不然台詞會互相蓋掉）
    (W.step.spots || []).forEach((sp, i) => {
      if (fired || W.spotsDone.has(i) || !Array.isArray(sp?.at)) return;
      const r = Number(sp.r) > 0 ? Number(sp.r) : SPOT.r;
      if (Math.hypot(a.x - sp.at[0] * CELL, a.y - sp.at[1] * CELL) > r * CELL) return;
      W.spotsDone.add(i); fired = true;
      if (Array.isArray(sp.puff)) W.host.puff?.(sp.puff[0] * CELL, sp.puff[1] * CELL);
      const lines = Array.isArray(sp.lines) ? sp.lines : String(sp.lines || '').split(/\r?\n/).filter(Boolean);
      if (Array.isArray(sp.look)) {
        const dx = sp.look[0] * CELL - a.x, dy = sp.look[1] * CELL - a.y;   // 轉頭看過去
        a.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'back' : 'front');
        W.focus = { at: sp.look, zoom: Number(sp.zoom) > 0 ? Number(sp.zoom) : null, hold: sp.hold === '' || sp.hold == null ? SPOT.hold : Math.max(0, Number(sp.hold) || 0), lines, emote: sp.emote, t: 0, said: false };
        W.host.focusStart?.(sp.look);
      } else say(lines, sp.emote);
    });
    return !!W.focus;
  }
  function finish() {   // 走進出口：自由行動結束
    if (typeof sfx === 'function') sfx(DOOR_TILES?.[exitDoor()?.s.id]?.sound || 'backroomDoor');
    W.a.moving = false; W = null; stopSteps();
    return true;
  }
  // 每一格畫面呼叫一次：talking＝角色正在自言自語（不能走）。回傳 true＝走進出口了
  function frame(dt, talking) {
    T += dt;
    if (!W) return false;
    const a = W.a;
    W.t += dt;
    if (!talking && W.clearEmote) { W.clearEmote = false; a.emote = null; W.calmAt = W.t; }   // 自言自語講完：頭上的符號收掉
    roamEvents(talking);
    if (spotEvents(dt, talking) || talking) { a.moving = false; steps(false); return false; }
    const dx = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0), dy = (keys.has('down') ? 1 : 0) - (keys.has('up') ? 1 : 0);
    a.moving = !!(dx || dy);
    if (a.moving) {
      aimByMouse = false;
      if (Math.abs(dx) >= Math.abs(dy) && dx) a.dir = dx < 0 ? 'left' : 'right'; else if (dy) a.dir = dy < 0 ? 'back' : 'front';
      const len = Math.hypot(dx, dy), step = (typeof PLAYER !== 'undefined' ? PLAYER.speed : 160) * PLAY.speed * dt;
      const nx = a.x + dx / len * step, xHit = !!dx && blocked(a, nx, a.y);
      if (dx && !xHit) a.x = nx;
      const ny = a.y + dy / len * step, yHit = !!dy && blocked(a, a.x, ny);
      if (dy && !yHit) a.y = ny;
      // 正面被擋住：往旁邊挪一點看過不過得去（走進一格寬的門口、繞過牆角，不用對得很準，最多挪 32 像素；跟遊戲的 slideIntoGap 一樣）
      if ((xHit && !dy) || (yHit && !dx)) slideGap(a, xHit ? 'x' : 'y', xHit ? nx - a.x : ny - a.y, step);
    }
    steps(a.moving);
    const fog = deepestFog(a.x, a.y);
    if (fog && fog.d >= PLAY.wrapAt) wrapThroughFog(fog.k);
    const now = deepestFog(a.x, a.y);
    if (W.loopLine && (!now || now.d < .35)) { W.loopLine = false; W.host.talk(W.step.loop || LINES.loop); }   // 走出霧了才說
    if (W.step.lamps !== false) for (const L of lampSpots()) if (!lampsLit.has(L.key) && Math.hypot(L.x - a.x, L.y - a.y) < PLAY.lamp * CELL) lampsLit.set(L.key, T);
    return false;
  }
  function slideGap(a, axis, move, step) {
    for (let off = 2; off <= 32; off += 2) for (const sign of [-1, 1]) {
      const sx = axis === 'y' ? sign * off : 0, sy = axis === 'x' ? sign * off : 0;
      if (blocked(a, a.x + sx + (axis === 'x' ? move : 0), a.y + sy + (axis === 'y' ? move : 0)) || blocked(a, a.x + sx, a.y + sy)) continue;
      const k = Math.min(step, off);
      if (axis === 'y') a.x += sign * k; else a.y += sign * k;
      return;
    }
  }
  // 腳步聲：用池核那種有回音的腳步（音效編輯器的 FootstepEcho），沒有就用一般的
  //   有自由行動的劇情，前面大家一起走路時也用這個（js/story-scene.js 的 updateSteps），聽起來才一樣
  const footFile = () => (typeof footSoundFile === 'function' && footSoundFile('FootstepEcho')) || 'Sound effects/環境/腳步/footsteps01.mp3';
  function steps(on) {
    if (!foot) foot = Object.assign(new Audio(footFile()), { loop: true });
    const mute = (typeof SFX !== 'undefined' && !SFX.enabled) || (typeof Howler !== 'undefined' && Howler._muted);
    foot.volume = mute ? 0 : clamp(.5 * (typeof SFX !== 'undefined' ? SFX.volume / .35 : 1), 0, 1);
    if (on && foot.paused) foot.play().catch(() => {}); else if (!on && !foot.paused) foot.pause();
  }
  // 方向鍵：down＝按下／放開。回傳 true＝這個鍵是自由行動要的
  function key(e, down) {
    const d = KEY_DIR[String(e.key || '').toLowerCase()]; if (!d) return false;
    if (down) keys.add(d); else keys.delete(d);
    return true;
  }
  window.addEventListener('blur', () => keys.clear());
  window.addEventListener('pointermove', e => { if (W) { aimAt = { x: e.clientX, y: e.clientY }; aimByMouse = true; } });
  // ---- 光：拿手電筒的人＋亮起來的壁燈（加進 lightsCache）----
  // 手電筒照的方向：跟著面向；被操控的角色用滑鼠瞄準時跟著滑鼠
  function beamAngle(a, dy = typeof FLASH_BEAM !== 'undefined' ? FLASH_BEAM.dy : 2) {
    let ang = FACE_ANGLE[a.dir] ?? Math.PI / 2;
    if (W?.a === a && aimByMouse && aimAt && typeof clientToWorld === 'function') {
      const w = clientToWorld(aimAt.x, aimAt.y); if (Math.hypot(w.x - a.x, w.y - a.y) > 8) ang = Math.atan2(w.y - (a.y + dy), w.x - a.x);
    }
    return ang;
  }
  function lights(actors) {
    const out = [], F = flash(), dy = typeof FLASH_BEAM !== 'undefined' ? FLASH_BEAM.dy : 2;
    for (const a of actors) {
      if (!a.flash || a.hidden) continue;
      const ang = beamAngle(a, dy);
      out.push({ x: Math.round(a.x), y: Math.round(a.y + dy), r: F.r, smooth: true, cone: { ang: Math.round(ang * 100) / 100, half: F.half * Math.PI / 180 },
        storyBeam: true, holder: { x: a.x, y: a.y } });   // storyBeam、holder：js/equipment.js 照這個畫平滑的光束、身邊的光暈
    }
    for (const L of lampsLit.size ? lampSpots() : []) {
      const at = lampsLit.get(L.key); if (at == null) continue;
      const t = (T - at) / PLAY.lampOn;
      const k = t >= 1 ? 1 : t < 0 ? 0 : (Math.sin(t * 40) > .2 ? .35 + t * .65 : .08);   // 亮起來：前面一小段閃幾下（像接觸不良），之後穩定亮著
      out.push({ x: L.x, y: L.y, visualX: L.x, visualY: L.y, r: L.r, intensity: k, warm: true, single: true, lantern: L.lantern, phase: L.phase });
    }
    return out;
  }
  // 沒開「後室黑幕」的劇情（例如艾德林回憶02 的月湖）：燈光系統是關的，亮起來的壁燈改成直接在畫面上疊光暈和亮芯
  // 畫法跟遊戲的燈同一份（js/lighting.js 的 drawLampHalo）；剛亮起來那一下一樣會閃幾下
  function drawLampGlow(g) {
    if (!lampsLit.size || typeof drawLampHalo !== 'function') return;
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const l of lights([])) { g.globalAlpha = Math.max(0, Math.min(1, l.intensity)); drawLampHalo(g, l, performance.now() / 1000); }
    g.restore();
  }
  function lampSpots() {
    if (lampCache && lampCache.map === MAP) return lampCache.list;
    const list = [];
    if (MAP && typeof lightStampSpecs === 'function') for (const { s, t, spec } of lightStampSpecs().lamps) {
      const x0 = offX() + s.c * CELL + (s.ox || 0), y0 = offY() + s.r * CELL + (s.oy || 0), w = mapStampW(s, t) * CELL, h = mapStampH(s, t) * CELL;
      spec.lamps.forEach(([fx, fy], i) => list.push({ key: s, i, x: x0 + w * (s.fx ? 1 - fx : fx), y: y0 + h * (s.fy ? 1 - fy : fy), r: spec.r, lantern: !!spec.lantern, phase: s.c * 7 + s.r * 13 + i }));
    }
    lampCache = { map: MAP, list };
    return list;
  }
  // ---- 濃霧：畫在黑幕前面（地圖座標）----
  // 濃霧：每一塊霧框先畫在一張比框大一圈的小畫布上，四周再用漸層淡掉，最後才貼到畫面上
  // （以前是直接裁在框外一格，霧團被切掉、框的兩側也是一刀切，看起來有硬邊）
  const fogCanvas = {};
  function drawFog(g) {
    if (!fogs) return;
    const puff = i => typeof fogPuffImg === 'function' && typeof FOG !== 'undefined' ? fogPuffImg(i) : null, [r, gg, b] = PLAY.veil;
    const M = CELL * 3, col = a => `rgba(${r},${gg},${b},${a})`;   // M＝框外多留的邊（霧慢慢淡掉的地方）
    for (const key of Object.keys(fogs)) {
      const [bx, by, bw, bh] = fogs[key].map(v => v * CELL), side = FOG_KEYS[key], horiz = side === 'left' || side === 'right';
      const cw = Math.ceil(bw + M * 2), ch = Math.ceil(bh + M * 2), x0 = bx - M, y0 = by - M;
      const c = fogCanvas[key] || (fogCanvas[key] = document.createElement('canvas'));
      if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; }
      const o = c.getContext('2d');
      o.setTransform(1, 0, 0, 1, -x0, -y0); o.globalCompositeOperation = 'source-over'; o.globalAlpha = 1; o.clearRect(x0, y0, cw, ch);
      // 沿著走的方向：從框的內側（0）到外側（1）的深度；框外面那一段算 1
      const depth = (x, y) => side === 'left' ? (bx + bw - x) / bw : side === 'right' ? (x - bx) / bw : side === 'up' ? (by + bh - y) / bh : (y - by) / bh;
      // 底下一層：越往外越濃的霧色（畫滿整張小畫布，內側以外本來就是透明）
      const lg = side === 'left' ? o.createLinearGradient(bx + bw, 0, bx, 0) : side === 'right' ? o.createLinearGradient(bx, 0, bx + bw, 0) : side === 'up' ? o.createLinearGradient(0, by + bh, 0, by) : o.createLinearGradient(0, by, 0, by + bh);
      lg.addColorStop(0, col(0)); lg.addColorStop(.45, col(.35)); lg.addColorStop(1, col(.92));
      o.fillStyle = lg; o.fillRect(x0, y0, cw, ch);
      // 上面一層：一團團慢慢飄的霧（外側的霧團比較濃）；框的兩側和外側多擺一圈，邊緣才不會空
      const step = CELL * 1.6, ex = horiz ? CELL : M * .6, ey = horiz ? M * .6 : CELL;
      for (let y = by - ey; y < by + bh + ey; y += step) for (let x = bx - ex; x < bx + bw + ex; x += step) {
        const seed = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453, rr = seed - Math.floor(seed);
        const px = x + Math.sin(T * .35 + rr * 9) * CELL * .8, py = y + Math.cos(T * .27 + rr * 7) * CELL * .5;
        const d = Math.min(1, depth(px, py)); if (d < 0) continue;
        const im = puff(Math.floor(rr * 4)), size = CELL * (3 + rr * 2);
        o.globalAlpha = Math.min(1, d * 1.3) * (.5 + rr * .4);
        if (im) o.drawImage(im, px - size / 2, py - size / 2, size, size);
        else { const rg = o.createRadialGradient(px, py, 0, px, py, size / 2); rg.addColorStop(0, col(.5)); rg.addColorStop(1, col(0)); o.fillStyle = rg; o.fillRect(px - size / 2, py - size / 2, size, size); }
      }
      // 四周淡掉：框的兩側（跟走的方向垂直）和最外側，都在框外那圈慢慢變透明
      o.globalAlpha = 1; o.globalCompositeOperation = 'destination-in';
      const len = horiz ? ch : cw, f = M / len, f2 = (M + CELL * 1.5) / len;
      const sideG = horiz ? o.createLinearGradient(0, y0, 0, y0 + ch) : o.createLinearGradient(x0, 0, x0 + cw, 0);
      sideG.addColorStop(0, 'rgba(0,0,0,0)'); sideG.addColorStop(f * .4, 'rgba(0,0,0,.25)'); sideG.addColorStop(f2, 'rgba(0,0,0,1)');
      sideG.addColorStop(1 - f2, 'rgba(0,0,0,1)'); sideG.addColorStop(1 - f * .4, 'rgba(0,0,0,.25)'); sideG.addColorStop(1, 'rgba(0,0,0,0)');
      o.fillStyle = sideG; o.fillRect(x0, y0, cw, ch);
      const outG = side === 'left' ? o.createLinearGradient(bx, 0, x0, 0) : side === 'right' ? o.createLinearGradient(bx + bw, 0, x0 + cw, 0) : side === 'up' ? o.createLinearGradient(0, by, 0, y0) : o.createLinearGradient(0, by + bh, 0, y0 + ch);
      outG.addColorStop(0, 'rgba(0,0,0,1)'); outG.addColorStop(1, 'rgba(0,0,0,0)');
      o.fillStyle = outG; o.fillRect(x0, y0, cw, ch);
      g.drawImage(c, x0, y0);
    }
  }
  // 走進霧裡：整個畫面慢慢被霧蓋住，最外側幾乎全白（被送到對面的那一下看不出來）；x0, y0, w, h＝目前畫面的範圍（地圖座標）
  function drawVeil(g, x0, y0, w, h) {
    const a = W?.a, fog = a && fogs ? deepestFog(a.x, a.y) : null;
    const want = fog ? PLAY.veilMax * smooth(clamp((fog.d - .15) / (PLAY.wrapAt - .15), 0, 1)) : 0;
    veil += (want - veil) * .2;
    if (veil < .01) return;
    const [r, gg, b] = PLAY.veil;
    g.fillStyle = `rgba(${r},${gg},${b},${veil.toFixed(3)})`; g.fillRect(x0 - 2, y0 - 2, w + 4, h + 4);
  }
  return { PLAY, LINES, SPOT, focus: () => W?.focus || null, reset, lightAll, start, frame, interact, prompt, key, footFile, lights, drawLampGlow, drawFog, drawVeil, nearDoor, stopSteps,
    active: () => !!W, actor: () => W?.a || null, debug: () => ({ W, fogs, lampsLit, veil }) };
})();
