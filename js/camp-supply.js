// ============================================================
//  營地物資箱：背包裡的「物品」「隊員物資」都能放（重要物品、防具、子彈不行）；嚮導拿杏仁水和急救包、戴照明頭盔的隊友拿電池
//  ・箱子是地圖上放的「物資箱」物件（地圖編輯器的素材 tile_field_supply_box）；同一張地圖放幾個都共用同一份物資。第一次在這張地圖出任務時補滿 start 的數量，
//    之後用掉就少了；第一次出勤只給 start 的數量，之後每次從應變中心出勤，急救包、杏仁水、電池各「多給」sortie 的數量（箱子放不下就只給放得下的；醫療包不補，要自己帶）。
//    直接「重新開始」不算出勤，不會補。
//  ・嚮導身上最多帶 carry 個急救包、carry 瓶杏仁水：杏仁水恢復 SP，疏導花 SP，補血（隊友和自己）花急救包。
//    其中一樣用完就自己走回物資箱拿；沒用完但沒帶滿，手上沒事時也會回去補滿（地上有溫特放的就先撿地上的，js/ground-items.js）；
//    箱子裡也沒有的話，頭上冒思考泡泡顯示缺什麼。
//  ・找溫特要（12-04）：身上用完、溫特背包裡有，而且箱子沒有（或溫特比箱子近）時，嚮導會走到溫特旁邊，用自己的口氣說要急救包／杏仁水
//    （對話編輯器「跟部隊長要急救包」「跟部隊長要杏仁水」）。有禮貌的嚮導只會開口、在旁邊等：溫特點左上角他的頭像按「給急救包」「給杏仁水」，
//    或把東西丟在地上給他撿；等 ask.wait 秒沒拿到就放棄，ask.again 秒後才會再來要。
//    克莉思（grabbers）不等：走到溫特旁邊就直接從背包拿走（對話編輯器「直接從部隊長背包拿東西」）。
//  ・存檔：localStorage（CAMP_SUPPLY_KEY），依地圖分開存；開始新遊戲會清掉（js/new-game.js）。
// ============================================================
const CAMP_SUPPLY = {
  slots: 12,                                   // 箱子幾格
  stack: 20,                                   // 一格放幾個（同種物品每 20 個佔一格，跟背包一樣）：12 格最多 240 個
  items: ['firstaid', 'almond-water', 'battery'],  // 箱子一開始就有、出勤會補的基本物資（能放什麼看下面 supplyBoxItemIds）（電池：戴照明頭盔的隊友沒有備用電池時回來拿，js/squad-battery.js）
  start: { firstaid: 10, 'almond-water': 6, battery: 2 },   // 第一次出任務時箱子裡有多少（11-29 醫療包 7＋急救包 7 合併成急救包 10）
  sortie: { 'almond-water': 2, firstaid: 2, battery: 2 },                 // 第二次出勤起，每次從應變中心出勤多給幾個（應變中心配發；第一次只有 start 的數量）
  guideItems: ['firstaid', 'almond-water'],                   // 嚮導身上帶的
  carry: 10,                                   // 嚮導每樣最多帶幾個（12-04 從 5 改 10）
  // 找溫特要補給（guideAskStep）：take＝一次給／拿幾個；reach＝走到離溫特幾像素算到了；walk＝走幾秒還沒走到就放棄；
  // wait＝走到後等幾秒沒拿到就放棄；again＝放棄後幾秒內不再來要；sayEvery＝等的時候每幾秒再說一次
  ask: { take: 3, reach: 46, walk: 20, wait: 25, again: 40, sayEvery: 9 },
  grabbers: ['chris'],                         // 不等溫特給、直接從背包拿的嚮導（克莉思；其他嚮導比較有禮貌）
  minTaint: 30,                                // 隊員汙染到多少，嚮導才會花 SP 疏導（太少不浪費）
  minHeal: 30,                                 // 隊員少多少血，嚮導才會花一個急救包補血
  sootheMul: 2,                                // 疏導量倍率（原本：艾德林一次清 15）
  box: { id: 'tile_field_supply_box',          // 地圖上的物資箱物件（data/tiles.js）
    art: { full: 'images/field-camp/field-base-01.png?v=20261024', some: 'images/field-camp/field-base-02.png?v=20261024', empty: 'images/field-camp/field-base-03.png?v=20261024' } },   // 10 個以上／1～9 個／空的（?v＝02、03 以前是 440×320 的營地疊圖，避免瀏覽器拿到舊圖）
  // 其他造型的物資箱（素材 id → 三張圖）：功能跟上面那個完全一樣、共用同一份物資
  boxSkins: { tile_mvot2yuu: { full: 'images/Poolcore/Poolcore_field-base-01.png', some: 'images/Poolcore/Poolcore_field-base-02.png', empty: 'images/Poolcore/Poolcore_field-base-03.png' } },   // 池核版（Poolcore_field-base-01～03）
};
const isSupplyBoxId = id => id === CAMP_SUPPLY.box.id || !!CAMP_SUPPLY.boxSkins[id];
const supplyBoxArt = id => CAMP_SUPPLY.boxSkins[id] || CAMP_SUPPLY.box.art;
const CAMP_SUPPLY_KEY = 'tudrc_camp_supply_v1';
const SUPPLY_KEY_OF = { 'almond-water': 'almond' };
let campSupplyData = {};
try { const d = JSON.parse(localStorage.getItem(CAMP_SUPPLY_KEY) || '{}'); if (d && typeof d === 'object') campSupplyData = d; } catch (_) {}
function saveCampSupply() { try { localStorage.setItem(CAMP_SUPPLY_KEY, JSON.stringify(campSupplyData)); } catch (_) {} }
const campSupplyMapId = () => (MAP && (MAP.id || MAP.name)) || 'map';
// 這張地圖的箱子（第一次來就補滿）
function campBox() {
  const id = campSupplyMapId();
  // 舊的新手區庫存也補滿一次；之後消耗、讀檔都維持實際數量。
  if (isNewbieMap() && !campSupplyData[id]?.newbieStockV1) {
    campSupplyData[id] = { ...NEWBIE_START.box, newbieStockV1: true };
    saveCampSupply();
  }
  if (!campSupplyData[id]) { campSupplyData[id] = { ...CAMP_SUPPLY.start }; saveCampSupply(); }
  if ('medkit' in campSupplyData[id]) {   // 舊存檔的箱子還有醫療包（11-29 已跟急救包合併）：一個換一個急救包
    const b = campSupplyData[id]; b.firstaid = (b.firstaid || 0) + (b.medkit || 0); delete b.medkit; saveCampSupply();
  }
  else if (CAMP_SUPPLY.items.some(k => !(k in campSupplyData[id]))) {   // 舊存檔的箱子沒有後來加的物品（急救包）：補上初始數量
    for (const k of CAMP_SUPPLY.items) if (!(k in campSupplyData[id])) campSupplyData[id][k] = CAMP_SUPPLY.start[k] || 0;
    saveCampSupply();
  }
  return campSupplyData[id];
}
// 能放進物資箱的：基本物資排最前面，後面是背包「物品」「隊員物資」分頁的所有東西（跟置物櫃一樣，js/storage-cabinet.js 的 CABINET_TABS）
const supplyBoxItemIds = () => [...CAMP_SUPPLY.items, ...allItems().filter(it => CABINET_TABS.includes(it.category) && !CAMP_SUPPLY.items.includes(it.id)).map(it => it.id)];
// 箱子裡每種東西的數量（campBox 裡還記了 sortied 之類的「是／否」記號，那些不算）
const campBoxCounts = () => Object.values(campBox()).filter(n => typeof n === 'number' && n > 0);
const campBoxTotal = () => campBoxCounts().reduce((sum, n) => sum + n, 0);
const campBoxUsed = () => campBoxCounts().reduce((sum, n) => sum + Math.ceil(n / CAMP_SUPPLY.stack), 0);
// 還能放幾個 k：空格數 × 每格幾個，加上 k 最後一格沒放滿的部分
function campBoxRoom(k) {
  const n = campBox()[k] || 0, st = CAMP_SUPPLY.stack;
  return Math.max(0, CAMP_SUPPLY.slots - campBoxUsed()) * st + (n % st ? st - n % st : 0);
}
// 出勤（js/sortie-supply.js 的 onSortieNewGame 呼叫）：第一次出勤到這張地圖只有 start 的數量（箱子記 sortied）；
// 之後每次出勤，急救包、杏仁水各多給 CAMP_SUPPLY.sortie 個（箱子放不下就只給放得下的）；回傳給了哪些
function stockCampSupplyForSortie() {
  if (MAP_SAFE || !supplyBoxSpots().length) return [];
  const box = campBox(), got = [];
  if (!box.sortied) { box.sortied = true; saveCampSupply(); return got; }   // 第一次：start 的數量已經在箱子裡了，不另外給
  for (const [k, n] of Object.entries(CAMP_SUPPLY.sortie)) {
    const add = Math.min(n, campBoxRoom(k));
    if (add > 0) { box[k] = (box[k] || 0) + add; got.push((itemById(k)?.name || k) + '×' + add); }
  }
  if (got.length) saveCampSupply();
  return got;
}

// ---- 物資箱：地圖上放的物資箱物件。圖片跟著箱子裡的數量換：10 個以上 01、1～9 個 02、0 個 03 ----
function supplyBoxSpots() {   // js/camp-interactions.js 的互動點（kind 'supply'）也用這個
  if (MAP_SAFE || !MAP) return [];
  const spots = [];
  for (const s of MAP.stamps || []) {
    if (!isSupplyBoxId(s.id)) continue;
    const t = mapTileById(s.id); if (!t) continue;
    const x0 = OX + s.c * CELL + (s.ox || 0), y0 = OY + s.r * CELL + (s.oy || 0), w = mapStampW(s, t) * CELL, h = mapStampH(s, t) * CELL;
    spots.push({ kind: 'supply', stamp: s, x: x0 + w / 2, y: y0 + h, top: y0, left: x0, right: x0 + w, bottom: y0 + h });
  }
  return spots;
}
// 畫地圖物件時換圖（js/maploader.js 會問這裡）
function supplyBoxTile(s) {
  if (!isSupplyBoxId(s.id) || MAP_SAFE) return null;
  const total = campBoxTotal(), k = total >= 10 ? 'full' : total > 0 ? 'some' : 'empty';
  return { ...mapTileById(s.id), id: '__supply-box-' + s.id + '-' + k, file: supplyBoxArt(s.id)[k] };
}
// 嚮導回來拿東西的箱子（有好幾個就拿第一個）
function campSupplySpot() { return supplyBoxSpots()[0] || null; }

// ---- 嚮導身上的補給 ----
function guideKit(t) {
  if (!t.kit) {   // 這次出勤剛開始：從箱子拿（人就在營地）
    const carried = typeof mrtTakeCarriedKit === 'function' && !MAP_SAFE ? mrtTakeCarriedKit(t.type) : null;
    if (carried) { t.kit = carried; return t.kit; }   // 搭捷運過來的：身上的數量照上一張地圖（js/mrt-train.js 的 mrtKitCarry）
    if (isNewbieMap() && t.type === 'eldrin') {
      t.kit = { ...NEWBIE_START.guideKit };   // 自帶補給，不扣箱內的 6／7／7。
      return t.kit;
    }
    t.kit = { firstaid: 0, 'almond-water': 0 };
    if (!MAP_SAFE && campSupplySpot()) refillGuideKit(t, 'start');   // 'start'：開場拿的，頭上不冒字，改在畫面左邊跳一行提示（不然玩家打開箱子只看到剩電池，不知道是嚮導拿走的）
  }
  return t.kit;
}
// silent：true＝什麼都不顯示；'start'＝開場從箱子帶上身，在畫面左邊跳「○○從物資箱帶走了…」（只有這一次）；沒給＝頭上冒「拿了…」
function refillGuideKit(t, silent) {
  const box = campBox(), got = [];
  for (const k of CAMP_SUPPLY.guideItems) {
    const n = Math.min(guideCarryTarget(t, k) - (t.kit[k] || 0), box[k] || 0);
    if (n > 0) { t.kit[k] += n; box[k] -= n; got.push(itemById(k).name + '×' + n); }
  }
  if (got.length) {
    saveCampSupply();
    if (silent === 'start') systemNotice('🧰 ' + (TYPES[t.type]?.name || '嚮導') + '從物資箱帶走了 ' + got.join('、'));
    else if (!silent && typeof sentryStatus === 'function') sentryStatus(t, '拿了 ' + got.join('、'), '#9ff0c0');
  }
  if (campSupplyOpen) renderCampSupply();
  return got.length > 0;
}
// 杏仁水用來恢復 SP；沒有水時，只要 SP 足夠仍能疏導。
const guideCanSoothe = t => guideSPPractice() || guideSP(t) >= guideSPCost(t);
const guideCanHeal = t => !MAP_SAFE ? (guideKit(t).firstaid || 0) > 0 : true;
function guideUse(t, k) { if (MAP_SAFE) return; const kit = guideKit(t); kit[k] = Math.max(0, (kit[k] || 0) - 1); }
// 缺什麼（身上用完的）
const guideMissing = t => CAMP_SUPPLY.guideItems.filter(k => (guideKit(t)[k] || 0) <= 0);
// 沒帶滿的（還有，但不到 carry 個）
// 新手區艾德林維持每樣三個，避免開場立即把箱內補給拿走。
const guideCarryTarget = (t, k) => isNewbieMap() && t.type === 'eldrin' ? NEWBIE_START.guideKit[k] : CAMP_SUPPLY.carry;
const guideShort = t => CAMP_SUPPLY.guideItems.filter(k => (guideKit(t)[k] || 0) < guideCarryTarget(t, k));
// 手上沒事：沒有隊員需要疏導或補血（門檻跟 js/sentry.js 的照顧對象一樣）
const guideIdle = t => !G.towers.some(o => o !== t && o.hp > 0 && !TYPES[o.type].guide &&
  (o.berserk || (o.taint || 0) >= CAMP_SUPPLY.minTaint || o.maxhp - o.hp >= CAMP_SUPPLY.minHeal));
// 現在要去補的：用完的馬上補；都還有的話，沒帶滿的在手上沒事時（或已經在去拿的路上）補滿
// 地上的（js/ground-items.js）和物資箱都看這個，地上有就先撿地上的
function guideWants(t) {
  const missing = guideMissing(t);
  return missing.length ? missing : (t.supplyTrip || t.groundTrip || guideIdle(t)) ? guideShort(t) : [];
}

// ---- 嚮導自己回箱子拿（js/sentry.js 呼叫；回傳 true＝這一幀在走去拿，不做別的）----
function guideSupplyStep(t, dt, care) {
  if (MAP_SAFE || t.berserk || t.hp <= 0 || t.mode === 'goto') { t.supplyTrip = null; t.askTrip = null; return false; }
  if (typeof guideGroundStep === 'function' && guideGroundStep(t, dt, care)) { t.supplyTrip = null; return true; }   // 地上有溫特放的急救包、杏仁水：先去撿（js/ground-items.js）
  if (care) { t.supplyTrip = null; t.askTrip = null; return false; }   // 現在能照顧的隊友（js/sentry.js 的 guideCareTarget）：補血、疏導優先，忙完才回營地拿；走到一半也會折返
  if ((t.askTrip || !t.supplyTrip) && guideAskStep(t, dt)) { t.supplyTrip = null; return true; }   // 箱子沒有或溫特比較近：去找溫特要（克莉思直接拿）
  const box = campBox(), canGet = guideWants(t).filter(k => (box[k] || 0) > 0);
  if (!canGet.length) { t.supplyTrip = null; return false; }
  const spot = campSupplySpot(); if (!spot) { t.supplyTrip = null; return false; }
  if (!t.supplyTrip) {
    if ((t.supplyRetryT = (t.supplyRetryT || 0) - dt) > 0) return false;   // 剛剛找不到路：等一下再找（找路很花時間，不要每幀都找）
    t.supplyTrip = { goal: campSupplyStand(t, spot) };
    if (!t.supplyTrip.goal) { t.supplyTrip = null; t.supplyRetryT = 1.5; return false; }
    if (typeof sentryStatus === 'function') sentryStatus(t, '回營地拿' + canGet.map(k => itemById(k).name).join('、'), '#8fd3ff');
  }
  const g = t.supplyTrip.goal, speed = (TYPES[t.type].walkSpeed || 80) * 1.3;
  if (Math.hypot(t.x - spot.x, t.y - spot.y) < CELL * 1.6 || moveSentryWithPath(t, g.x, g.y, speed, dt)) {
    refillGuideKit(t); t.supplyTrip = null; t.target = null; t.navPath = null; t.waitT = .4;
    return true;
  }
  if (t.navFailed) { t.supplyTrip = null; t.navFailed = false; }
  t.target = null;
  return true;
}
// ---- 找溫特要補給（上面 guideSupplyStep 呼叫；回傳 true＝這一幀在走去找溫特或在旁邊等，不做別的）----
// 要跟溫特要的東西：身上用完、溫特背包裡有，而且箱子沒有（或溫特比箱子近；已經在找溫特的路上就不再比）。
// 杏仁水只有 SP 少到可以喝一瓶時才要（SP 還很多就不去煩溫特）
function guideAskWants(t) {
  const p = G.player; if (!p || p.hp <= 0 || p.sitting) return [];
  if (typeof mrtSeparated === 'function' && mrtSeparated(t)) return [];   // 坐在溫特沒坐的捷運上：找不到人
  const spot = campSupplySpot(), box = campBox();
  const nearer = t.askTrip || !spot || Math.hypot(p.x - t.x, p.y - t.y) < Math.hypot(spot.x - t.x, spot.y - t.y);
  const restore = supplyById('almond-water')?.restore || 30;
  return guideMissing(t).filter(k => (supplyInventory.get(k) || 0) > 0 && (nearer || !(box[k] > 0))
    && (k !== 'almond-water' || guideSPPractice() || guideSP(t) <= t.maxsp - restore));
}
const askNames = ks => ks.map(k => itemById(k).name).join('、');
// 用自己的口氣說要什麼（對話編輯器；沒填就不說，頭上的狀態字照樣會寫）
function guideAskSay(t, ks, key) {
  const line = typeof pickDialogueLine === 'function' && pickDialogueLine(t.type, key || (ks.includes('firstaid') ? 'askFirstAid' : 'askAlmond'));
  if (line) { t.say = { text: line, life: 4 }; t.sayWait = Math.max(t.sayWait || 0, 6); }
}
function guideAskStep(t, dt) {
  const A = CAMP_SUPPLY.ask, p = G.player;
  if (!t.askTrip && (t.askCd = Math.max(0, (t.askCd || 0) - dt)) > 0) return false;
  const want = guideAskWants(t);
  if (!want.length) { t.askTrip = null; return false; }
  const grab = CAMP_SUPPLY.grabbers.includes(t.type);
  if (!t.askTrip) {
    t.askTrip = { walkT: 0, waitT: 0, sayT: 0, asked: false };
    sentryStatus(t, (grab ? '去部隊長那裡拿' : '去找部隊長要') + askNames(want), '#8fd3ff');
  }
  const trip = t.askTrip, giveUp = () => { t.askTrip = null; t.askCd = A.again; t.navPath = null; };
  t.followDark = true;   // 溫特可能站在暗處：照樣走過去（js/sentry.js 的 moveSentryWithPath）
  if (trip.asked) trip.waitT += dt;
  if (Math.hypot(p.x - t.x, p.y - t.y) > A.reach) {   // 還沒走到（或溫特走開了）：走過去
    moveSentryWithPath(t, p.x, p.y, (TYPES[t.type].walkSpeed || 80) * 1.3, dt);
    if (t.navFailed) { t.navFailed = false; giveUp(); return false; }   // 走不到：改回營地拿／冒思考泡泡
    if (!trip.asked && (trip.walkT += dt) > A.walk) { giveUp(); return false; }
    t.target = null;
    return true;
  }
  t.moving = false; t.navPath = null; t.target = null;
  if (grab) { guideGrabFromBag(t, want); t.askTrip = null; t.askCd = 3; return true; }   // 克莉思：直接從背包拿
  if (!trip.asked) {
    trip.asked = true; guideAskSay(t, want);
    sentryStatus(t, '想跟你要' + askNames(want) + '（點左上角頭像按「給」，或丟在地上）', '#ffd479');
  } else if ((trip.sayT += dt) >= A.sayEvery) { trip.sayT = 0; guideAskSay(t, want); }
  if (trip.waitT >= A.wait) { giveUp(); return false; }
  return true;
}
// 從溫特背包拿 k 給嚮導（最多 ask.take 個，身上不超過 carry）；回傳拿了幾個
function moveBagToGuide(t, k) {
  const kit = guideKit(t), have = supplyInventory.get(k) || 0;
  const n = Math.min(have, CAMP_SUPPLY.ask.take, CAMP_SUPPLY.carry - (kit[k] || 0));
  if (n <= 0) return 0;
  if (have - n <= 0) supplyInventory.delete(k); else supplyInventory.set(k, have - n);
  kit[k] = (kit[k] || 0) + n;
  return n;
}
function afterBagChange() {
  if (typeof saveGame === 'function') saveGame();
  if (typeof updateHUD === 'function') updateHUD();
  if (typeof backpackOpen !== 'undefined' && backpackOpen && typeof renderBackpack === 'function') renderBackpack();
  if (typeof renderFieldSquadHud === 'function') renderFieldSquadHud();
  if (campSupplyOpen) renderCampSupply();
}
// 溫特給（左上角頭像選單的「給急救包」「給杏仁水」，js/team.js）
function giveGuideFromBag(t, k) {
  if (MAP_SAFE || !t || t.hp <= 0 || t.berserk) return false;
  const n = moveBagToGuide(t, k); if (!n) { if (typeof sfx === 'function') sfx('error'); return false; }
  sentryStatus(t, '收到 ' + itemById(k).name + '×' + n, '#9ff0c0');
  if (typeof sfxAt === 'function') sfxAt('pop', t.x, t.y, .5, 'guide-pick');
  if (t.askTrip) { guideAskSay(t, [k], 'askThanks'); if (!guideAskWants(t).length) { t.askTrip = null; t.askCd = 3; } }
  afterBagChange();
  return true;
}
// 克莉思直接從背包拿
function guideGrabFromBag(t, ks) {
  const got = ks.map(k => [k, moveBagToGuide(t, k)]).filter(([, n]) => n > 0);
  if (!got.length) return;
  guideAskSay(t, ks, 'grabBag');
  systemNotice('🎒 ' + TYPES[t.type].name + '從你的背包拿走了 ' + got.map(([k, n]) => itemById(k).name + '×' + n).join('、'));
  if (typeof sfxAt === 'function') sfxAt('pop', t.x, t.y, .5, 'guide-pick');
  afterBagChange();
}
// 箱子前面能站的位置
function campSupplyStand(t, spot) {
  const [sc, sr] = cellAt(spot.x, spot.y);
  let best = null, bd = Infinity;
  for (let dr = -1; dr <= 3; dr++) for (let dc = -2; dc <= 2; dc++) {
    const c = sc + dc, r = sr + dr;
    if (!inGrid(c, r) || !sentryCellWalkable(c, r)) continue;
    const [x, y] = center(c, r), d = Math.hypot(x - spot.x, y - spot.y);
    if (d < bd && buildSentryPath(t, x, y)) { bd = d; best = { x, y }; }
  }
  return best;
}

// ---- 頭上的思考泡泡：身上用完時顯示缺的東西（只畫圖示；以前箱子也沒了會多畫一條紅色斜線，已經拿掉）----
const supplyIconImgs = {};
// 圖載入失敗（網路版剛更新、網路不穩…）：隔 1 秒重新載一次；以前失敗一次就一直記著壞掉的圖，嚮導頭上的杏仁水圖示整局都不會出現
function supplyIcon(k) {
  let img = supplyIconImgs[k];
  if (img && img.complete && !img.naturalWidth && performance.now() - img.loadAt > 1000) img = null;
  if (!img) { img = new Image(); img.loadAt = performance.now(); img.src = itemById(k).image; supplyIconImgs[k] = img; }
  return img;
}
// 思考泡泡平常的頂端；隊員被絲瓜藤纏住時，整個排到小圓點上面（js/squad-battery.js 也用）
function thoughtBubbleTop(t, h) {
  const lift = vineDotsLift(t), top = t.y - 92;
  return lift ? Math.min(top, (t.headTopY ?? t.y - 66) - lift - h - 16) : top;
}
function drawGuideSupplyBubbles(ctx) {
  if (MAP_SAFE || !G || !G.towers) return;
  for (const k of CAMP_SUPPLY.guideItems) supplyIcon(k);   // 先把泡泡會用到的圖示都載好：別人在網路版玩時網路慢，等缺了才開始載，圖示會晚很久才出現
  for (const t of G.towers) {
    if (!TYPES[t.type].guide || t.hp <= 0 || t.berserk || !t.kit) continue;
    const missing = guideMissing(t); if (!missing.length) continue;
    const bob = Math.sin(performance.now() / 400 + t.x * .01) * 2;
    const w = 14 + missing.length * 22, h = 26, x = Math.round(t.x + 6);
    let top = thoughtBubbleTop(t, h);
    if (t.bubbleAt && performance.now() - t.bubbleAt < 120) top = Math.min(top, t.bubbleTop - h - 16);   // 頭上正在說話：排到對話泡泡上面
    const y = Math.round(top + bob);
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.strokeStyle = 'rgba(40,48,60,.85)'; ctx.lineWidth = 1.5;
    roundRect(x, y, w, h, 12); ctx.fill(); ctx.stroke();
    for (const [dx, dy, r] of [[4, h + 5, 4], [-1, h + 12, 2.5]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }   // 思考泡泡的小圓點
    ctx.imageSmoothingEnabled = false;
    missing.forEach((k, i) => {
      const img = supplyIcon(k), ix = x + 8 + i * 22, iy = y + 3;
      if (img.complete && img.naturalWidth) ctx.drawImage(img, ix, iy, 20, 20);
    });
    ctx.restore();
  }
}

// ============================================================
//  營地彈藥箱：地圖上的「彈藥箱（打開）」（js/flare.js 的 AMMO_REFILL）。按 Space 打開，可以補子彈、把子彈放進去
//  ・一樣依地圖分開存（CAMP_AMMO_KEY）；開始新遊戲會清掉（js/new-game.js）
//  ・出勤（js/magazine.js 的 onMagazineSortie）：跟作戰經費一樣，每張地圖只有「第一次出勤」會送——
//    AMMO_BOX.sortie 裡拿到過（照明彈一開始就有、其他要買過）的子彈，箱子裡各補到至少一組（BULLET_SET 發）；
//    之後再出勤到同一張地圖就不送了（子彈到諾亞的開發工坊「彈藥」頁買）。送過的地圖記在 campAmmoData._sortie，開新遊戲會清掉
// ============================================================
const AMMO_BOX = { slots: 12,   // 箱子幾格（跟物資箱一樣）；一格放一組（BULLET_SET 發），同一種超過一組就再佔一格
  sortie: ['flare', 'tranq', 'paint', 'split', 'knock', 'confuse'], image: 'images/field-camp/ammo-crate-open.png',
  // 不是從基地出勤進去的地圖（新手區、Y25區地下街）：第一次進去時箱子裡先放好這些（地圖 id → { 子彈 id: 幾發 }）；開新遊戲會重新放
  mapStart: {
    'map_a46c5e1a-9802-4db5-a3b9-486b4649c206': { flare: 20 },   // Y25區入口（新手區）
    'map_mvtnqrs7': { flare: 20 },                               // Y25區地下街
  } };
const CAMP_AMMO_KEY = 'tudrc_camp_ammo_v1';
let campAmmoData = {};
try { const d = JSON.parse(localStorage.getItem(CAMP_AMMO_KEY) || '{}'); if (d && typeof d === 'object') campAmmoData = d; } catch (_) {}
function saveCampAmmo() { try { localStorage.setItem(CAMP_AMMO_KEY, JSON.stringify(campAmmoData)); } catch (_) {} }
function campAmmo() { const id = campSupplyMapId(); return campAmmoData[id] || (campAmmoData[id] = {}); }
// 彈藥箱用了幾格、還能放幾發這種子彈（算法跟物資箱的 campBoxUsed、campBoxRoom 一樣）；舊存檔放超過 12 格的不會不見，只是拿掉一些之前不能再放新的
const ammoBoxUsed = () => Object.values(campAmmo()).reduce((sum, n) => sum + Math.ceil(Math.max(0, n) / BULLET_SET), 0);
function ammoBoxRoom(id) {
  const n = campAmmo()[id] || 0;
  return Math.max(0, AMMO_BOX.slots - ammoBoxUsed()) * BULLET_SET + (n % BULLET_SET ? BULLET_SET - n % BULLET_SET : 0);
}
// 這張地圖有沒有彈藥箱
const mapHasAmmoBox = () => !!MAP && (MAP.stamps || []).some(s => { const t = mapTileById(s.id); return AMMO_REFILL.ids.includes(s.id) || (t && AMMO_REFILL.file.test(String(t.file || ''))); });
// 出勤：這張地圖第一次出勤才送，箱子裡每種補到一組；回傳補了哪些（送過了＝空的）
function stockCampAmmoForSortie() {
  if (MAP_SAFE || !mapHasAmmoBox()) return [];
  const mapId = campSupplyMapId(), done = campAmmoData._sortie || (campAmmoData._sortie = []);
  if (done.includes(mapId)) return [];   // 這張地圖已經送過了
  done.push(mapId);
  const box = campAmmo(), got = [];
  for (const id of AMMO_BOX.sortie) {
    const b = BULLETS[id]; if (!b || b.removed || !bulletOwned(id)) continue;
    const add = Math.min(BULLET_SET - (box[id] || 0), ammoBoxRoom(id));   // 箱子滿了就不放
    if (add > 0) { box[id] = (box[id] || 0) + add; got.push(b.icon + b.name); }
  }
  saveCampAmmo();
  return got;
}
// 進地圖（js/game.js 的 newGame 呼叫）：AMMO_BOX.mapStart 有寫的地圖，第一次進來時把子彈放進箱子（每張地圖只放一次）
function stockCampAmmoForMapStart() {
  const id = campSupplyMapId(), start = AMMO_BOX.mapStart[id];
  if (MAP_SAFE || !start || !mapHasAmmoBox()) return;
  const done = campAmmoData._mapStart || (campAmmoData._mapStart = []);
  if (done.includes(id)) return;
  const box = campAmmo();
  for (const [b, n] of Object.entries(start)) if (BULLETS[b] && !BULLETS[b].removed) box[b] = Math.max(box[b] || 0, n);
  done.push(id); saveCampAmmo();
}

// ============================================================
//  箱子視窗（物資箱、彈藥箱、置物櫃共用）：外觀跟背包一樣。左邊箱子、右邊溫特的背包，點格子就搬到另一邊，也可以拖過去；
//  下方說明列可以選數量再按「拿到背包」「放進箱子」。箱子之間的差別寫在 CAMP_BOXES（置物櫃的在 js/storage-cabinet.js 的 CABINET_BOX）。
// ============================================================
const ammoIdsOf = () => WEAPONS.map(w => w.id).filter(id => id !== 'pistol' && BULLETS[id] && !BULLETS[id].removed);
const CAMP_BOXES = {
  supply: {
    title: '營地物資箱', sub: '背包裡的物品都可以放進來；隊員會自己來拿急救包、杏仁水和電池', icon: () => CAMP_SUPPLY.box.art.full, bagName: () => playerName() + '的背包', unit: '個',
    ids: supplyBoxItemIds,
    box: k => campBox()[k] || 0, bag: k => supplyInventory.get(k) || 0, bagRoom: () => Infinity,
    boxRoom: k => campBoxRoom(k), boxCount: () => '', minCells: () => CAMP_SUPPLY.slots, stack: CAMP_SUPPLY.stack,   // stack：同種物品每幾個分一格顯示
    fullMsg: () => '箱子滿了（' + CAMP_SUPPLY.slots + ' 格，每格 ' + CAMP_SUPPLY.stack + ' 個）',
    name: k => itemById(k).name, image: k => itemById(k).image, desc: k => typeof itemDesc === 'function' ? itemDesc(itemById(k)) : '',
    clickTake: () => 1, clickPut: () => 1,
    take(k, n) { const box = campBox(); n = Math.min(n, box[k] || 0); const got = n > 0 ? supplyGain(k, n) : 0; box[k] = (box[k] || 0) - got; if (!box[k] && !CAMP_SUPPLY.items.includes(k)) delete box[k]; return got; },   // 溫特拿不下（背包滿了）：留在箱子裡
    put(k, n) { const box = campBox(), bag = supplyInventory.get(k) || 0; n = Math.min(n, bag, campBoxRoom(k)); if (n <= 0) return 0;
      if (bag - n <= 0) supplyInventory.delete(k); else supplyInventory.set(k, bag - n); box[k] = (box[k] || 0) + n; return n; },
    save: () => saveCampSupply(),
    fillAll: true,   // 「全部補滿」：箱子裡的東西全部拿進背包（背包沒上限）
    footer: () => { const guides = (G.towers || []).filter(t => TYPES[t.type].guide && t.kit);
      const lamps = typeof squadHelmetLight === 'function' && typeof squadBattery === 'function' ? (G.towers || []).filter(t => squadHelmetLight(t)) : [];   // 戴照明頭盔的隊友身上幾顆電池（js/squad-battery.js）
      return guides.map(t => TYPES[t.type].name + '身上：急救包 ' + (t.kit.firstaid || 0) + '・杏仁水 ' + (t.kit['almond-water'] || 0) + (lamps.includes(t) ? '・電池 ' + squadBattery(t).n : ''))
        .concat(lamps.filter(t => !guides.includes(t)).map(t => TYPES[t.type].name + '身上：電池 ' + squadBattery(t).n)).join('　'); },
  },
  ammo: {
    title: '營地彈藥箱', sub: '一格放一組（' + BULLET_SET + ' 發）。第一次到這張地圖出勤時，照明彈和買過的子彈會各放一組進來', icon: () => AMMO_BOX.image, bagName: () => playerName() + '的彈藥包', unit: '發',
    ids: ammoIdsOf,
    box: id => campAmmo()[id] || 0, bag: id => bulletOwned(id) ? bulletCount(id) : 0, bagRoom: id => bulletRoom(id),
    boxRoom: id => ammoBoxRoom(id), boxCount: () => '', minCells: () => AMMO_BOX.slots, stack: BULLET_SET,   // 一組（20 發）一格，跟彈藥包、物資箱一樣
    fullMsg: () => '箱子滿了（' + AMMO_BOX.slots + ' 格，每格 ' + BULLET_SET + ' 發）',
    name: id => BULLETS[id].name, image: id => BULLETS[id].image, desc: id => BULLETS[id].desc || '',
    clickTake: (id, n) => Math.min(n, bulletRoom(id)), clickPut: (id, n) => n,   // 點一下：搬點到的那一格（n＝那格有幾發，最多一組）；彈藥包放不下的留著
    take(id, n) { const box = campAmmo(); n = Math.min(n, box[id] || 0, bulletRoom(id)); const got = n > 0 ? addBullets(id, n) : 0; box[id] -= got; return got; },   // 彈藥包滿了：放不下的留在箱子裡
    put(id, n) { n = Math.min(n, bulletOwned(id) ? bulletCount(id) : 0, ammoBoxRoom(id)); if (n <= 0) return 0; bulletState().n[id] -= n; bulletSave(); const box = campAmmo(); box[id] = (box[id] || 0) + n; return n; },
    save: () => saveCampAmmo(),
    fillAll: true,
  },
};
const campBoxDef = () => campSupplyMode === 'cabinet' && typeof CABINET_BOX !== 'undefined' ? CABINET_BOX : CAMP_BOXES[campSupplyMode] || CAMP_BOXES.supply;
// 沒寫的就用物資箱的說法：boxName 箱子、boxEmoji 📦、title 可以是字或函式
const campBoxTitle = B => typeof B.title === 'function' ? B.title() : B.title, campBoxName = B => B.boxName || '箱子', campBoxEmoji = B => B.boxEmoji || (campSupplyMode === 'ammo' ? '🧰' : '📦');
let campBoxSel = null, campBoxQty = 1, campBoxQtyKey = '', campBoxPop = false;   // campBoxPop：剛打開，視窗彈出來的動畫只播這一次（之後點格子重畫不再播）   // 選中的：{ side: 'box' | 'bag', id }；說明列的數量

let campSupplyOpen = false, campSupplyEl = null, campSupplyMode = 'supply';   // mode：supply＝物資箱、ammo＝彈藥箱、cabinet＝置物櫃（共用同一個視窗）
function openCampSupply(mode = 'supply') {
  if (campSupplyOpen || !G || G.over) return;
  campSupplyMode = mode; campBoxSel = null; campBoxPop = true;
  if (typeof firstHintDone === 'function' && (mode === 'supply' || mode === 'ammo')) firstHintDone(mode === 'ammo' ? 'refill' : 'supply');   // 營地物資箱／彈藥箱的首次提示不再飄（js/first-hints.js）
  if (!campSupplyEl) {
    campSupplyEl = document.createElement('div'); campSupplyEl.id = 'campSupply'; campSupplyEl.className = 'hidden';
    campSupplyEl.addEventListener('click', e => {
      if (e.target === campSupplyEl || e.target.closest('.camp-supply-close')) { closeCampSupply(); return; }
      const cell = e.target.closest('[data-cb-cell]');
      if (cell) { const [side, id] = cell.dataset.cbCell.split(':'); campBoxClickCell(side, id, +cell.dataset.cbN); return; }
      const q = e.target.closest('[data-cb-qty]'); if (q) { campBoxQty += +q.dataset.cbQty; renderCampSupply(); return; }
      const mv = e.target.closest('[data-cb-move]'); if (mv && campBoxSel) { campBoxMove(campBoxSel.id, mv.dataset.cbMove, campBoxQty); return; }
      if (e.target.closest('[data-cb-fillall]')) campBoxFillAll();
    });
    // 拖曳：箱子的格子拖到背包那邊＝拿；背包的格子拖到箱子那邊＝放
    campSupplyEl.addEventListener('dragstart', e => { const cell = e.target.closest && e.target.closest('[data-cb-cell]'); if (!cell) return; e.dataTransfer.setData('text/x-camp-box', cell.dataset.cbCell + ':' + cell.dataset.cbN); e.dataTransfer.effectAllowed = 'move'; });
    campSupplyEl.addEventListener('dragover', e => { const side = e.target.closest && e.target.closest('[data-cb-side]'); if (!side || ![...e.dataTransfer.types].includes('text/x-camp-box')) return; e.preventDefault(); side.classList.add('drop-over'); });
    campSupplyEl.addEventListener('dragleave', e => { const side = e.target.closest && e.target.closest('[data-cb-side]'); if (side && !side.contains(e.relatedTarget)) side.classList.remove('drop-over'); });
    campSupplyEl.addEventListener('drop', e => {
      const side = e.target.closest && e.target.closest('[data-cb-side]'); if (!side) return;
      e.preventDefault(); side.classList.remove('drop-over');
      const [from, id, n] = (e.dataTransfer.getData('text/x-camp-box') || '').split(':');
      if (id && from !== side.dataset.cbSide) campBoxDragCell(from, id, +n);
    });
    (document.getElementById('wrap') || document.body).appendChild(campSupplyEl);
  }
  campSupplyOpen = true; aimHeld = false; Object.keys(keys).forEach(k => { keys[k] = false; });
  renderCampSupply(); campSupplyEl.classList.remove('hidden'); sfx('menu');
  setTimeout(() => campSupplyEl.querySelector('.camp-supply-close')?.focus(), 0);
}
function closeCampSupply() { if (!campSupplyOpen) return; campSupplyOpen = false; campSupplyEl.classList.add('hidden'); sfx('switch'); }
// 點格子：選它，並搬到另一邊（物資一次 1 個；子彈一次一格，最多一組 20 發。n＝點到的那格有幾個）
// 選取框留在點的那一邊，所以說明列的「＋」最多只能加到那一邊有的數量（例如點箱子的急救包，最多就是箱子裡急救包的數量）；
// 那一邊搬空了才會自動換到另一邊（renderCampSupply 開頭）
function campBoxClickCell(side, id, n) {
  const B = campBoxDef();
  campBoxSel = { side, id };
  campBoxMove(id, side === 'box' ? 'take' : 'put', side === 'box' ? B.clickTake(id, n) : B.clickPut(id, n));
}
// 拖過去：物資箱一次搬一整格（最多 20 個，跟背包「同種物品每 20 個佔一格」一樣）；彈藥箱跟點一下一樣（搬那一格）
const CAMP_DRAG_STACK = 20;
function campBoxDragCell(side, id, n) {
  const B = campBoxDef();
  if (campSupplyMode === 'ammo') { campBoxClickCell(side, id, n); return; }
  campBoxSel = { side: side === 'box' ? 'bag' : 'box', id };
  campBoxMove(id, side === 'box' ? 'take' : 'put', Math.min(CAMP_DRAG_STACK, side === 'box' ? B.box(id) : B.bag(id)));
}
// dir：take＝從箱子拿到背包、put＝從背包放進箱子
function campBoxMove(id, dir, n, quiet) {
  const from = dir === 'take' ? 'box' : 'bag', start = campBoxFlyStart(from, id);   // 搬之前先記下格子在哪（動畫從這裡飛出去）
  const B = campBoxDef(), got = n > 0 ? B[dir](id, n) : 0;
  if (quiet) return got;
  if (campSupplyMode === 'ammo') campBoxQtyKey = '';   // 子彈搬完一次，說明列的數量回到預設（一組）
  if (got > 0) {
    B.save(); sfx(campSupplyMode === 'ammo' && dir === 'take' ? 'ammoRefill' : 'button');
    updateHUD(); if (typeof saveGame === 'function') saveGame();
  } else {
    sfx('error');
    if (dir === 'put' && B.boxRoom(id) <= 0) systemNotice(B.fullMsg(), true);
  }
  renderCampSupply();
  if (got > 0) campBoxFly(start, from === 'box' ? 'bag' : 'box', id, got);
  return got;
}
function campBoxFillAll() {
  const B = campBoxDef(), flies = []; let n = 0;
  for (const id of B.ids()) if (B.box(id) > 0) {
    const start = campBoxFlyStart('box', id), got = campBoxMove(id, 'take', Math.min(B.box(id), B.bagRoom(id)), true);
    if (got > 0) { n += got; flies.push([start, id, got]); }
  }
  if (n > 0) { B.save(); sfx('ammoRefill'); updateHUD(); if (typeof saveGame === 'function') saveGame(); } else sfx('error');
  renderCampSupply();
  flies.forEach(([start, id, got], i) => setTimeout(() => campBoxFly(start, 'bag', id, got, i > 0), i * 70));   // 一個接一個飛過去；音效只在第一個落地時播一次
}
// ---- 搬東西的動畫：物品從原本那格沿著弧線飛到另一邊的格子，落地時那格彈一下、冒出「+幾個」 ----
// 位置都換算成 #campSupply 裡的座標（遊戲畫面可能有縮放，用 getBoundingClientRect 跟實際寬度的比例換回來）
function campBoxLocal(rect) {
  const o = campSupplyEl.getBoundingClientRect(), k = o.width / (campSupplyEl.offsetWidth || o.width) || 1;
  return { x: (rect.left - o.left) / k, y: (rect.top - o.top) / k, w: rect.width / k, h: rect.height / k };
}
// 同一種分成好幾格時，拿最後一格（沒放滿、數量會變的那格）
const campBoxCellOf = (side, id) => campSupplyEl ? [...campSupplyEl.querySelectorAll('[data-cb-cell="' + side + ':' + id + '"]')].pop() || null : null;
function campBoxFlyStart(side, id) {
  const cell = campBoxCellOf(side, id);
  const img = cell && cell.querySelector('img');
  return img ? campBoxLocal(img.getBoundingClientRect()) : null;
}
let campBoxLandAt = 0;   // 上次播落地音效的時間：連續點很快時只播一次
function campBoxFly(start, toSide, id, n, silent) {
  if (!start || !campSupplyOpen) return;
  const cell = campBoxCellOf(toSide, id); if (!cell) return;
  const img = cell.querySelector('img'), end = campBoxLocal((img || cell).getBoundingClientRect());
  const fly = document.createElement('div'); fly.className = 'cb-fly';
  fly.innerHTML = '<img src="' + campBoxDef().image(id) + '" alt="">' + (n > 1 ? '<b>' + n + '</b>' : '');
  fly.style.width = start.w + 'px'; fly.style.height = start.h + 'px';
  campSupplyEl.appendChild(fly);
  const sx = end.w / start.w, sy = end.h / start.h, dx = end.x - start.x, dy = end.y - start.y;
  const at = (k, lift, s) => 'translate(' + (start.x + dx * k) + 'px,' + (start.y + dy * k - lift) + 'px) scale(' + s + ')';
  const anim = fly.animate([
    { transform: at(0, 0, 1), opacity: .6 },   // 飛行中半透明
    { transform: at(.5, 46, 1.18 * (1 + sx) / 2), opacity: .6, offset: .45 },   // 往上拋：弧線的最高點
    { transform: at(1, 0, Math.min(sx, sy)), opacity: .45 },
  ], { duration: 420, easing: 'cubic-bezier(.35,.1,.3,1)' });
  anim.onfinish = () => {
    fly.remove();
    cell.classList.remove('cb-land'); void cell.offsetWidth; cell.classList.add('cb-land');   // 落地：那格彈一下
    const now = performance.now();
    if (!silent && now - campBoxLandAt > 250) { campBoxLandAt = now; sfx('boxLand'); }
    const tip = document.createElement('span'); tip.className = 'cb-plus'; tip.textContent = '+' + n;
    tip.style.left = (end.x + end.w / 2) + 'px'; tip.style.top = end.y + 'px';
    campSupplyEl.appendChild(tip); setTimeout(() => tip.remove(), 700);
  };
}
// 視窗左上角的圖示（置物櫃整張素材）：素材圖四周常有透明的空白（櫃子只畫在圖片左下角），直接縮進框裡會偏一邊
// → 第一次用到時把透明的邊切掉（存成小圖），之後框裡就是置中的；還沒切好前先用原圖
const campIconTrimCache = {};
function campIconTrimmed(src) {
  if (!src) return src;
  if (campIconTrimCache[src]) return campIconTrimCache[src] === 'busy' ? src : campIconTrimCache[src];
  campIconTrimCache[src] = 'busy';
  const img = new Image();
  img.onload = () => {
    try {
      const w = img.naturalWidth, h = img.naturalHeight, c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d'); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, w, h).data;
      let x0 = w, y0 = h, x1 = -1, y1 = -1;   // 不透明的範圍
      for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) if (d[(yy * w + xx) * 4 + 3] > 10) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; }
      if (x1 < 0) { campIconTrimCache[src] = src; return; }   // 整張都透明：照原圖
      const t = document.createElement('canvas'); t.width = x1 - x0 + 1; t.height = y1 - y0 + 1;
      t.getContext('2d').drawImage(c, x0, y0, t.width, t.height, 0, 0, t.width, t.height);
      campIconTrimCache[src] = t.toDataURL();
    } catch (_) { campIconTrimCache[src] = src; }   // 讀不到像素（例如用 file:// 開）：照原圖
    document.querySelectorAll('img[data-trim]').forEach(el => { if (el.dataset.trim === src) el.src = campIconTrimCache[src]; });   // 已經開著的視窗馬上換成切好的
  };
  img.onerror = () => { campIconTrimCache[src] = src; };
  img.src = src;
  return src;
}
function renderCampSupply() {
  if (!campSupplyEl) return;
  const B = campBoxDef(), ids = B.ids();
  const boxIds = ids.filter(id => B.box(id) > 0), bagIds = ids.filter(id => B.bag(id) > 0);
  if (campBoxSel && !(campBoxSel.side === 'box' ? boxIds : bagIds).includes(campBoxSel.id)) {   // 選的那格搬空了：看另一邊還有沒有
    const other = campBoxSel.side === 'box' ? bagIds : boxIds;
    campBoxSel = other.includes(campBoxSel.id) ? { side: campBoxSel.side === 'box' ? 'bag' : 'box', id: campBoxSel.id } : null;
  }
  if (!campBoxSel) campBoxSel = boxIds[0] ? { side: 'box', id: boxIds[0] } : bagIds[0] ? { side: 'bag', id: bagIds[0] } : null;
  // 有寫 B.stack（物資箱、彈藥箱、置物櫃）：同種物品每 stack 個分一格，跟背包一樣；選取框畫在最後一格
  const stacks = (side, id) => { const n = side === 'box' ? B.box(id) : B.bag(id); if (!B.stack) return [n];
    return Array.from({ length: Math.ceil(n / B.stack) }, (_, i) => Math.min(B.stack, n - i * B.stack)); };
  const cells = side => (side === 'box' ? boxIds : bagIds).flatMap(id => stacks(side, id).map((n, i, all) => cell(side, id, n, i === all.length - 1)));
  const cell = (side, id, n, last) => {
    const sel = last && campBoxSel && campBoxSel.side === side && campBoxSel.id === id;
    return '<button type="button" class="bag-cell' + (campSupplyMode === 'ammo' ? ' bullet' : '') + (sel ? ' sel' : '') + '" data-cb-cell="' + side + ':' + id + '" data-cb-n="' + n + '" draggable="true"' +
      (campSupplyMode === 'ammo' ? ' style="--bc:' + BULLETS[id].color + '"' : '') + ' title="' + (side === 'box' ? '點一下：拿到背包' : '點一下：放進' + campBoxName(B)) + '" aria-label="' + B.name(id) + ' ' + n + '">' +
      '<img src="' + B.image(id) + '" alt=""><b>' + n + '</b><span class="bag-cell-name">' + B.name(id) + '</span></button>';
  };
  const boxCells = cells('box'), bagCells = cells('bag');
  const pad = (list, min) => { let h = ''; for (let i = list.length; i < min; i++) h += '<span class="bag-cell empty" aria-hidden="true"></span>'; return h; };
  // 格數跟溫特身上一樣：彈藥箱＝彈藥包的格數、物資箱＝背包「物品」的格數（一開始 12 格，開發工坊升級會變多；js/backpack.js 的 bagCapacity）
  // 兩邊畫一樣多格；東西比格子多時再補一排
  const bagCap = typeof bagCapacity === 'function' ? bagCapacity(campSupplyMode === 'ammo' ? 'weapon' : 'consumable') || 8 : 8;
  const minCells = Math.max(Math.ceil(Math.max(bagCap, B.minCells ? B.minCells() : 0) / 4) * 4, Math.ceil(Math.max(boxCells.length, bagCells.length) / 4) * 4);
  // 說明列
  let detail = '<div class="bag-detail-empty cb-empty"><span>' + campBoxEmoji(B) + '</span><p>' + campBoxName(B) + '和背包裡都沒有東西</p></div>';
  if (campBoxSel) {
    const id = campBoxSel.id, inBox = B.box(id), inBag = B.bag(id);
    const canTake = Math.min(inBox, B.bagRoom(id)), canPut = Math.min(inBag, B.boxRoom(id)), qMax = Math.max(1, campBoxSel.side === 'box' ? canTake : canPut);
    const key = campSupplyMode + ':' + campBoxSel.side + ':' + id;
    if (key !== campBoxQtyKey) { campBoxQtyKey = key; campBoxQty = campSupplyMode === 'ammo' ? BULLET_SET : 1; }   // 換選別的：子彈預設一組、物資預設 1 個
    campBoxQty = Math.max(1, Math.min(qMax, campBoxQty | 0));
    detail = '<div class="bag-detail-image cb-image"><img src="' + B.image(id) + '" alt=""></div>' +
      '<div class="cb-info"><h3>' + B.name(id) + '</h3>' +
      (B.desc(id) ? '<p class="bag-desc">' + B.desc(id) + '</p>' : '') + '</div>' +
      '<div class="cb-actions"><div class="bag-qty"><button type="button" data-cb-qty="-1" aria-label="少一個"' + (campBoxQty <= 1 ? ' disabled' : '') + '>−</button><b>' + campBoxQty + '</b><button type="button" data-cb-qty="1" aria-label="多一個"' + (campBoxQty >= qMax ? ' disabled' : '') + '>＋</button></div>' +
      '<div class="cb-move-row">' +
      '<button type="button" class="bag-use" data-cb-move="take"' + (canTake <= 0 ? ' disabled' : '') + '>' + (campSupplyMode === 'ammo' ? '拿到身上' : '拿進背包') + '</button>' +
      '<button type="button" class="bag-drop" data-cb-move="put"' + (canPut <= 0 ? ' disabled' : '') + '>放進' + campBoxName(B) + '</button></div></div>';
  }
  const canFill = B.fillAll && ids.some(id => B.box(id) > 0 && B.bagRoom(id) > 0);
  const foot = B.footer ? B.footer() : '';
  campSupplyEl.innerHTML = '<section class="backpack-card camp-box-card' + (campBoxPop ? ' pop' : '') + '" role="dialog" aria-modal="true" aria-label="' + campBoxTitle(B) + '">' +
    '<header class="backpack-head"><div class="backpack-icon cb-icon" aria-hidden="true">' + (B.crop === false ? '<img class="cb-icon-full" data-trim="' + B.icon() + '" src="' + campIconTrimmed(B.icon()) + '" alt="">' : '<span class="cb-icon-crop"><img src="' + B.icon() + '" alt=""></span>') + '</div>' +
    '<div class="backpack-title"><h2>' + campBoxTitle(B) + '</h2><p>' + B.sub + '</p></div>' +
    (B.fillAll ? '<button type="button" class="bag-use cb-fillall" data-cb-fillall' + (canFill ? '' : ' disabled') + '>全部補滿</button>' : '') +
    '<button type="button" class="camp-supply-close" aria-label="關閉（Esc）">×</button></header>' +
    '<div class="cb-body no-anim">' +
      '<div class="cb-side" data-cb-side="box"><h4>' + campBoxEmoji(B) + ' ' + campBoxName(B) + (B.boxCount() ? ' <em>' + B.boxCount() + '</em>' : '') + '</h4><div class="cb-grid">' + boxCells.join('') + pad(boxCells, minCells) + '</div></div>' +
      '<div class="cb-arrows" aria-hidden="true"><span>→</span><span>←</span></div>' +
      '<div class="cb-side" data-cb-side="bag"><h4>🎒 ' + (typeof B.bagName === 'function' ? B.bagName() : B.bagName) + '</h4><div class="cb-grid">' + bagCells.join('') + pad(bagCells, minCells) + '</div></div>' +
    '</div>' +
    '<div class="cb-detail">' + detail + '</div>' +
    (foot ? '<footer class="cb-foot">' + foot + '</footer>' : '') +
    '</section>';
  campBoxPop = false;
  const body = campSupplyEl.querySelector('.cb-body');   // 重畫時不要重播滑鼠下那格的浮起動畫（跟背包一樣）
  requestAnimationFrame(() => requestAnimationFrame(() => body && body.classList.remove('no-anim')));
}
window.addEventListener('keydown', e => {
  if (!campSupplyOpen) return;
  if (e.key === 'Escape' || (!e.repeat && (e.key === ' ' || e.key === 'Enter'))) { e.preventDefault(); e.stopImmediatePropagation(); closeCampSupply(); }
}, true);
