// ============================================================
//  打破異質核心之後：掉異質鑰匙、結算、留下來清場、徹底控制
//  ・異質鑰匙（開封鎖的捷運入口）預設不掉；地圖有設定（data/core-keys.js、地圖編輯器）的核心才掉一把：
//    先從核心彈出來掉在地上發光，過 CORE_KEY_DROP.wait 秒自動收進背包（地上的鑰匙消失、跳出說明視窗）。
//  ・沒掉異質鑰匙的核心改掉溫特的「精神的鑰匙」，整個遊戲累計掉滿 CORE_DROPS.spiritMax 把就不再掉。
//  ・每顆核心破掉都噴出異質碎片在地上（CORE_DROPS.shards，js/game.js），走過去撿。
//  ・這張地圖的核心全部打破：跳出結算畫面，可以「返回應變中心」或「留下來繼續探索」。
//  ・核心全破、異質體也清光：畫面中間跳「已徹底控制」的大橫幅，記一次成就（fullControls）。
//    留下來清光的話，過 resultDelay 秒再跳一次「已徹底控制」的結算畫面。
//  ・區域控制獎勵（data/rewards.js）要徹底控制才給：只打破核心不給，留下來清光才給（js/missions.js）。
//  ・兩個結算畫面都會寫用了多少時間：核心全破的時間（G.battle.coreClearTime）、徹底控制的時間（G.battle.fullControlTime）。
// ============================================================
const CORE_CLEAR = { keyItem: 'anomaly-key', spiritShard: 'spirit-shard', spiritKey: 'spirit-key', fullColor: '#7ee0a8', resultDelay: 3, newbieTitle: '✅ Y區入口已控制' };   // resultDelay：最後一個核心碎掉後幾秒才跳結算（先看碎裂表演）；newbieTitle：新手區結算的標題

const CORE_KEY_DROP = { wait: 3, image: 'images/碎片鑰匙/異質鑰匙小.png', w: 16, h: 36, shardW: 22, shardH: 22 };   // wait：掉在地上幾秒後自動收進背包；shardW／shardH：精神的碎片在地上的大小
const coreKeyGroundImg = new Image(); coreKeyGroundImg.src = CORE_KEY_DROP.image;
const coreDropImgs = {};   // 其他會從核心掉出來的東西（精神的碎片）的圖
function coreDropImg(id) {
  if (id === CORE_CLEAR.keyItem) return coreKeyGroundImg;
  if (!coreDropImgs[id]) { coreDropImgs[id] = new Image(); coreDropImgs[id].src = itemById(id).image; }
  return coreDropImgs[id];
}

// 精神的鑰匙已經從核心掉過幾把（會存進存檔，js/save.js）
const coreKeyState = { spirit: 0 };
// 這張地圖的異質鑰匙規則（地圖資料的 coreKeys，地圖編輯器設定；沒設＝不掉）
function coreKeyRule() {
  const r = typeof MAP !== 'undefined' && MAP && MAP.coreKeys;
  return r && (r.mode === 'all' || r.mode === 'boss') ? r : null;
}
// 這顆核心破掉要不要掉異質鑰匙
function coreDropsAnomalyKey(core) {
  const r = coreKeyRule();
  if (!r || mrtExitsAllOpen()) return false;   // 沒設定、或這張圖的捷運入口都解封了（不用再開門）
  return r.mode === 'all' || (!!core.bossKind && (r.bosses || []).includes(core.bossKind));   // bossKind：js/boss-core-link.js 標的
}
// js/anomalous-core.js 的 breakCore 呼叫：異質鑰匙或精神的鑰匙從核心彈出來，掉在地上
function coreKeyDrop(core) {
  const id = CORE_CLEAR.keyItem; if (typeof itemById !== 'function' || !itemById(id)) return;
  if (coreDropsAnomalyKey(core)) { pushCoreDrop(id, core); return; }
  if (spiritShardWanted()) { pushCoreDrop(CORE_CLEAR.spiritKey, core); coreKeyState.spirit++; }   // 沒掉異質鑰匙：掉精神的鑰匙
}
function pushCoreDrop(id, core) {
  const a = Math.random() * Math.PI * 2, sp = 25 + Math.random() * 25;
  (G.coreKeyDrops = G.coreKeyDrops || []).push({ id, x: core.x, y: core.y + 4, z: 50, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .6, vz: 170, t: 0, spin: Math.random() * 6 });
}
// 精神的鑰匙還要不要掉：累計掉過的還沒滿 CORE_DROPS.spiritMax 把（data/core-keys.js）
function spiritShardWanted() {
  const max = typeof CORE_DROPS !== 'undefined' ? CORE_DROPS.spiritMax : 5;
  return !!itemById(CORE_CLEAR.spiritKey) && coreKeyState.spirit < max;
}
// 每幀（game.js 的 update 呼叫）：拋物線落地、彈一下；時間到就收進背包
function updateCoreKeyDrops(dt) {
  const list = G.coreKeyDrops; if (!list || !list.length) return;
  for (const d of [...list]) {
    d.t += dt;
    if (d.z > 0 || d.vz > 0) {
      d.vz -= 620 * dt; d.z += d.vz * dt;
      if (d.z <= 0) {
        d.z = 0; d.vz = Math.abs(d.vz) > 60 ? -d.vz * .35 : 0; d.vx *= .5; d.vy *= .5;
        if (!d.landed) { d.landed = true; G.effects.push({ ring: true, x: d.x, y: d.y + 2, r: 4, r2: 22, life: .3, life0: .3, color: '#d69bff' }); if (typeof sfxAt === 'function') sfxAt('pop', d.x, d.y, .6, 'core-key-land'); }
      }
    }
    const nx = d.x + d.vx * dt, ny = d.y + d.vy * dt;
    const blocked = (x, y) => typeof playerBlocked === 'function' ? playerBlocked(x, y) : solidBlocksPoint(x, y);
    if (!(blocked(nx, ny) && !blocked(d.x, d.y))) { d.x = nx; d.y = ny; } else { d.vx = 0; d.vy = 0; }
    if (d.z === 0) { d.vx *= Math.pow(.02, dt); d.vy *= Math.pow(.02, dt); }
    if (d.t >= CORE_KEY_DROP.wait) collectCoreKey(d);
  }
}
// 自動收進背包：地上的鑰匙消失（閃一下），跳出拿到異質鑰匙的視窗
function collectCoreKey(d) {
  G.coreKeyDrops = G.coreKeyDrops.filter(o => o !== d);
  G.effects.push({ ring: true, x: d.x, y: d.y - 10, r: 4, r2: 30, life: .35, life0: .35, color: '#f1ddff' });
  const id = d.id;
  if (id !== CORE_CLEAR.keyItem) { collectCoreShard(d); return; }
  supplyGain(id, 1);
  if (typeof itemIntroSeen !== 'undefined') itemIntroSeen.add('item:' + id);   // 下面自己跳視窗，拾取提示就不要再跳「第一次拿到」
  if (typeof showItemPickupNotice === 'function') showItemPickupNotice(id, 1);
  const item = itemById(id);   // 異質鑰匙比較特別：每次拿到都跳說明視窗
  if (typeof itemIntro === 'function') itemIntro({ key: 'item:' + id, always: true, name: item.name, image: item.image, desc: item.desc });
  G.effects.push({ text: itemById(id).name, iconImage: CORE_KEY_DROP.image, x: d.x, y: d.y - 40, life: 3, life0: 3, color: '#d69bff', vy: -22 });   // 飄字前面放異質鑰匙小圖
  if (typeof updateHUD === 'function') updateHUD();
}
// 精神的鑰匙（舊存檔地上還留著的精神碎片也走這裡）：收進背包
function collectCoreShard(d) {
  const id = d.id, it = itemById(id);
  if (!supplyGain(id, 1)) { systemNotice('背包已滿，沒辦法收下「' + it.name + '」', true); return; }
  systemNotice(`🔑 獲得「${it.name}」！`);
  if (typeof showKeyToast === 'function' && /-key$/.test(id)) showKeyToast(it);
  if (typeof SFX !== 'undefined') SFX.play('crystalGet', .7, 'core-spirit-shard');
  G.effects.push({ text: it.name, x: d.x, y: d.y - 40, life: 3, life0: 3, color: '#8fb8ff', vy: -22 });
  if (typeof checkMemoryKeys === 'function') setTimeout(checkMemoryKeys, 600);
  if (typeof updateHUD === 'function') updateHUD();
}
// 地上的鑰匙（render.js 在黑幕之後呼叫：畫在黑暗上面，暗處也看得到）
function drawCoreKeyDrops(ctx) {
  const list = G && G.coreKeyDrops; if (!list || !list.length) return;
  const now = performance.now() / 1000;
  for (const d of list) {
    const img = coreDropImg(d.id); if (!img.complete || !img.naturalWidth) continue;
    const isKey = d.id === CORE_CLEAR.keyItem || /-key$/.test(d.id), w = isKey ? CORE_KEY_DROP.w : CORE_KEY_DROP.shardW, h = isKey ? CORE_KEY_DROP.h : CORE_KEY_DROP.shardH;
    const bob = d.z === 0 ? Math.sin(now * 3 + d.spin) * 1.5 : 0, x = d.x, y = d.y - d.z + bob;
    const blink = d.t > CORE_KEY_DROP.wait - .6 ? .75 + .25 * Math.sin(now * 30) : 1;   // 快被收走前閃一下
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(d.x, d.y + 3, 8, 3, 0, 0, Math.PI * 2); ctx.fill();   // 影子
    const g = ctx.createRadialGradient(x, y - h * .4, 0, x, y - h * .4, 26);   // 紫色光暈
    g.addColorStop(0, 'rgba(214,155,255,.6)'); g.addColorStop(1, 'rgba(180,100,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - h * .4, 26, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = blink; ctx.imageSmoothingEnabled = false;
    ctx.translate(x, y); ctx.rotate(d.z > 0 ? Math.sin(d.t * 14) * .6 : Math.sin(d.spin) * .12);   // 飛在空中時翻轉
    ctx.drawImage(img, -w / 2, -h, w, h);
    ctx.restore();
  }
}
// 地上鑰匙的紫光（js/lighting.js 呼叫）
function coreKeyLights() {
  return ((G && G.coreKeyDrops) || []).map(d => ({ x: d.x, y: d.y - 14, r: 60, life: 1, life0: 1, power: .45, color: [200, 130, 255] }));
}
const coreClearMapName = () => (MAP && MAP.name) || '這一區';
const coreClearTimeText = sec => typeof battleTimeText === 'function' ? battleTimeText(sec) : '';   // 分:秒（js/battle-result.js）
// 打太久的提醒（js/game.js 的主迴圈在 battleTick 後面呼叫）：作戰時間每跨過一個提醒點，還有沒找到的核心就讓溫特頭上說一句
// 沒找到＝還沒被叫醒、或還藏著（溫特開槍打到才會醒）；最終關卡的核心一開始就都看得到，不提醒。時間和說到第幾次跟著 G.battle 存進作戰進度
function coreHurryTick() {
  const b = G && G.battle, p = G && G.player; if (!b || !p || MAP_SAFE || !G.running || G.over) return;
  const n = Math.floor((b.time / 60 - CORE_HURRY.first) / CORE_HURRY.every);   // 0＝第一次提醒、1＝再過 every 分鐘…
  if (n < 0 || n <= (b.coreHurry ?? -1)) return;
  b.coreHurry = n;
  if (fsOn() || !G.cores.some(c => !c.dead && (!c.awake || c.hidden))) return;
  const text = playerLine('coreHurry');
  if (text) p.poolSay = { text, until: performance.now() + CORE_HURRY.secs * 1000 };   // 溫特頭上的泡泡（js/pool-tide.js 的 drawPoolTideBubble 畫）
}
// 每幀檢查（game.js 的 update 呼叫；取代原本「核心全破＋異質體清光才勝利」）
function checkCoreClear(dt = 0) {
  if (MAP_SAFE || !G.cores.length || !G.cores.every(c => c.dead)) return;
  if (typeof finalStageHoldsClear === 'function' && finalStageHoldsClear()) return;   // 最終關卡的波次還沒結束：核心全破也不算過關（js/final-stage.js）
  if (!G.coreClearShown && typeof ratKingHoldsClear === 'function' && ratKingHoldsClear()) return;   // 花蓮老鼠王還沒被列車撞飛：先別結算（js/rat-king.js）
  if (!G.coreClearShown) {           // 核心剛全部打破：等一下（看碎裂表演）再結算
    G.coreClearWait = (G.coreClearWait || 0) + dt;
    if ((G.coreKeyDrops && G.coreKeyDrops.length) || (typeof itemIntroOpen !== 'undefined' && itemIntroOpen)) {   // 鑰匙還在地上、或拿到鑰匙的視窗還開著：先別跳結算
      G.coreClearWait = Math.min(G.coreClearWait, CORE_CLEAR.resultDelay - .6); return;   // 視窗關掉後 0.6 秒再跳
    }
    if (G.coreClearWait < CORE_CLEAR.resultDelay) return;
    G.coreClearShown = true;
    if (G.battle) G.battle.coreClearTime = G.battle.time;   // 記下核心全破時用了多久（結算畫面顯示）
    if (G.enemies.length === 0 && !hiddenEnemiesLeft()) markFullControl(true);
    coreClearFavor(G.fullControl ? ['zone', 'full'] : ['zone']);   // 區域控制（一次清光的話連徹底控制一起）：出勤隊員加好感，寫在結算畫面上
    win();                            // 記勝利、任務完成、結算畫面（js/game.js、js/missions.js）
    addCoreClearChoices();
    return;
  }
  if (!G.fullControl && !G.over && G.enemies.length === 0 && !hiddenEnemiesLeft()) markFullControl(false);   // 留下來把異質體清光了
  if (G.fullControl && !G.fullControlShown && !G.over) {   // 留下來清光了：等一下（先看橫幅）再跳徹底控制的結算畫面
    G.fullControlWait = (G.fullControlWait || 0) + dt;
    if (G.fullControlWait >= CORE_CLEAR.resultDelay) showFullControlResult();
  }
}
// 留下來清光異質體後的結算畫面：標題寫「已徹底控制」，統計跟打破核心時一樣（作戰時間繼續算到清光那一刻）
// 不再呼叫 win()：勝利次數、任務完成在打破核心時已經記過了
function showFullControlResult() {
  G.fullControlShown = true;
  G.over = true; G.won = true; G.running = false; G.phase = 'won';
  if (typeof setPaused === 'function') setPaused(false);
  const inMission = typeof missionOfMap === 'function' && missionOfMap(MAP && MAP.id);
  coreClearFavor(['full']);   // 徹底控制：出勤隊員加好感，寫在結算畫面上
  showOverlay('✅ ' + coreClearMapName() + ' 已徹底控制', '異質核心和殘存的異質體全部清除了！',   // 區域控制獎勵不寫在這裡：回應變中心由艾德林報告才知道
    inMission ? '返回應變中心' : '再玩一次');
  if (typeof appendBattleResult === 'function') appendBattleResult();
  if (typeof enterResultMode === 'function') enterResultMode();   // 結算版面（js/result-screen.js）
  addCoreClearChoices();
}
function markFullControl(quiet) {
  G.fullControl = true;
  if (G.battle) G.battle.fullControlTime = G.battle.time;   // 記下徹底控制時用了多久（結算畫面顯示）
  if (typeof addStat === 'function') { addStat('fullControls'); achieveOnBattleEnd('control'); }   // 成就：沒用醫療包、10 分鐘內
  if (quiet) return;                  // 跟結算一起發生：寫在結算畫面上就好（區域控制獎勵由 missionWinOverlay 給）
  G.fullControlRewards = typeof missionFullControlRewards === 'function' ? missionFullControlRewards() : [];   // 留下來清光：這時才給區域控制獎勵（js/missions.js）
  if (typeof coreBanner === 'function') coreBanner(coreClearMapName() + ' 已徹底控制', '用時 ' + coreClearTimeText(G.battle && G.battle.fullControlTime), CORE_CLEAR.fullColor);
  systemNotice('✓ ' + coreClearMapName() + ' 已徹底控制');
  if (typeof sfx === 'function') sfx('win');
}
// 結算時出勤隊員加好感（點數在 data/gifts.js 的 FAVOR_BATTLE：zone＝區域控制、full＝徹底控制；js/gifts.js 的 battleFavor）
// 測試模式、不是任務的地圖（測試地圖）不加，跟區域控制獎勵一樣；加了多少記在 G.favorResult，addCoreClearChoices 寫在結算畫面上
function coreClearFavor(kinds) {
  G.favorResult = null;
  if (window.TEST_MODE || typeof battleFavor !== 'function' || !(typeof missionOfMap === 'function' && missionOfMap(MAP && MAP.id))) return;
  G.favorResult = battleFavor(G.towers.map(t => t.type), kinds, { quiet: true });
}
// 結算畫面上的好感度那一行：「💗 好感度 +5（區域控制 +2、徹底控制 +3）：艾德林、阿瓦倫…」，有人升級再寫升到哪一級
function coreClearFavorNote() {
  const r = G.favorResult; if (!r || !r.n) return null;
  const el = document.createElement('p'); el.className = 'core-favor-note';
  const how = r.parts.length > 1 ? '（' + r.parts.map(([k, v]) => BATTLE_FAVOR_LABEL[k] + ' +' + v).join('、') + '）' : '（' + BATTLE_FAVOR_LABEL[r.parts[0][0]] + '）';
  el.innerHTML = '💗 好感度 <b>+' + r.n + '</b>' + how + '：' + r.names.join('、')
    + r.ups.map(([name, lv]) => '<br>　💗 <b>' + name + '</b> 升到「<b>' + lv + '</b>」').join('');
  return el;
}
// 躲起來、還沒現身的異質體：地底的老鼠（js/burrowing-mouse.js）＋還沒打開的順順宮帽（裡面藏著夯吉寶，js/hangi-bao.js）
// 勝利條件（js/game.js）、徹底控制、還剩幾隻都要算進去
function hiddenEnemiesLeft() {
  return (typeof burrowLurkerCount === 'function' ? burrowLurkerCount() : 0) + (typeof hangiCapLurkerCount === 'function' ? hangiCapLurkerCount() : 0);
}
// 這張地圖還剩幾隻異質體（活著的怪物＋躲起來的）：結算畫面、右下角小地圖（帶異質探測器時，js/tpad-map.js）共用這一個算法
function fieldEnemiesLeft() {
  return G.enemies.filter(e => !e.dead && e.hp > 0).length + hiddenEnemiesLeft();
}
// UI 編輯器（?uiedit=1）的「🏁 結算畫面」：用上面同一套程式畫一張範例結算畫面，數字是假的、不會存檔也不會加任何東西
function coreClearUiPreview() {
  const b = G.battle; if (!b) return;
  Object.assign(b, { time: 754, coreClearTime: 754, cores: 2, crystals: 120, kills: { '史萊姆': 12, '鳥頭人': 5, '夯吉寶': 2 }, got: [{ name: '異質急救包', n: 1 }, { name: '杏仁水', n: 2 }] });
  G.fullControl = false; G.coreClearShown = true;
  const names = G.towers.map(t => (CHARACTERS[t.type] && CHARACTERS[t.type].name) || (TYPES[t.type] && TYPES[t.type].name) || t.type);
  G.favorResult = { n: 2, parts: [['zone', 2]], names, ups: names.length ? [[names[0], '信任']] : [] };
  showOverlay('✅ ' + coreClearMapName() + ' 已控制', '所有異質核心已清除！（UI 編輯器的範例畫面，數字都是假的）', '返回應變中心');
  if (typeof appendBattleResult === 'function') appendBattleResult();
  if (typeof enterResultMode === 'function') enterResultMode();
  addCoreClearChoices();
  if (typeof enterResultMode === 'function') enterResultMode();   // 把「留下來繼續探索」也搬進卡片底部
}
// 結算畫面：統計最上面寫剩幾隻異質體；「返回應變中心」旁邊多一個「留下來繼續探索」
function addCoreClearChoices() {
  const box = document.getElementById('ov-text'), ok = document.getElementById('ov-btn'); if (!box || !ok) return;
  const left = fieldEnemiesLeft();
  const note = document.createElement('p'); note.className = 'core-clear-note' + (G.fullControl ? ' full' : '');
  const b = G.battle || {}, t = sec => '<b>' + coreClearTimeText(sec) + '</b>';
  const times = b.coreClearTime != null && b.fullControlTime != null && Math.floor(b.fullControlTime) > Math.floor(b.coreClearTime)
    ? '（核心全破 ' + t(b.coreClearTime) + '，徹底控制 ' + t(b.fullControlTime) + '）'   // 留下來清場：兩個時間都列
    : '（用時 ' + t(G.fullControl ? b.fullControlTime : b.coreClearTime) + '）';
  note.innerHTML = G.finalFight ? '✓ 搭上列車逃出了<b>' + coreClearMapName() + '</b>' + times   // 最終關卡：逃出來就算打完（不能留下來，過關獎勵照給，js/missions.js）
    : G.fullControl ? '✓ 異質體也全部清除了：<b>' + coreClearMapName() + ' 已徹底控制</b>' + times
    : '還有 <b>' + left + '</b> 隻異質體在這一區。留下來清光，就能<b>徹底控制</b>這一區' + (typeof missionOfMap === 'function' && missionOfMap(MAP && MAP.id) ? '，領到控制獎勵。' : '。') + times;
  box.prepend(note);
  const fav = coreClearFavorNote(); if (fav) note.after(fav);   // 好感度加了多少（coreClearFavor 記的）
  document.getElementById('coreStay')?.remove();
  if (G.finalFight) return;   // 台北車站大廳（最終關卡）：大廳崩塌、搭列車逃出來了，不能留下來，只有「繼續」（js/final-fight.js）
  const stay = document.createElement('button'); stay.type = 'button'; stay.id = 'coreStay'; stay.className = 'core-stay'; stay.textContent = '留下來繼續探索';
  ok.after(stay);
  if (typeof isNewbieMap === 'function' && isNewbieMap()) {   // 新手區：自己的標題，只留「繼續探索」（沒有「再玩一次」）
    document.getElementById('ov-title').textContent = CORE_CLEAR.newbieTitle;
    stay.textContent = '繼續探索'; ok.style.display = 'none';
  }
}
// 其他時候跳出結算畫面（輸了、開始畫面…）不要留著這個按鈕
const coreClearShowOverlay = showOverlay;
showOverlay = function (...args) { document.getElementById('coreStay')?.remove(); const ok = document.getElementById('ov-btn'); if (ok) ok.style.display = ''; return coreClearShowOverlay.apply(this, args); };
document.addEventListener('click', e => {
  if (!e.target.closest('#coreStay') || !G) return;
  sfx('button');
  document.getElementById('coreStay')?.remove();
  G.over = false; G.won = false; G.running = true; G.phase = 'playing';   // 回到戰場（任務已經記成完成了）
  hideOverlay();
  if (G.fullControl) G.fullControlShown = true;   // 已經徹底控制了才留下來：不要再跳一次結算
  systemNotice(G.fullControl ? '可以從營地帳篷返回應變中心' : '把剩下的異質體清光，就能徹底控制這一區' + (typeof missionOfMap === 'function' && missionOfMap(MAP && MAP.id) ? '、領到控制獎勵' : ''));
});
