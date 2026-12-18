/* ===== T-Pad 裡的「回憶」App（js/tpad.js 會把它畫在平板螢幕裡）=====
   ・每一把回憶鑰匙（data/items.js 的 MEMORY_KEYS）＝一個人的回憶；地圖上每一扇設定了劇情的記憶之門＝一段可以看的回憶。
   ・解開過的記憶之門（js/memory-doors.js 記在存檔）＝可以觀看：點進去按「▶ 播放」就直接播（看完回到原本的地方）。
   ・還沒解開的不暴露劇情名稱，只顯示是誰的回憶、拿到鑰匙了沒、門在哪張地圖（2026-12-06 起不用拼碎片：完成委託直接給鑰匙）。
   ・2F應變中心電腦桌面上的禮物（js/pc-spider.js 的 PC_GIFTS，例如給Zukaa的禮物＝塔納的生日）：打開過就列在這裡可以重看；
     還沒打開的不列。還沒有記憶之門的人、鑰匙也不列（2026-12-16）。
   格子的圖：images/回憶縮圖/（見下面的 mmThumb）。版面沿用任務 App 的 .aa／.ma（css/style.css），格子和配色在 css/memory-doors.css。
   必須在 js/quests.js、js/memory-doors.js 之後載入。
*/
let mmSel = null, mmTop = 0;   // mmSel：正在看的那一段（null＝格子那頁）；mmTop：格子捲到哪裡
const MM_STATE = {   // 狀態 → 標籤文字、顏色
  open:   ['可以觀看', 'green'],
  key:    ['鑰匙已拼好', 'orange'],
  shards: ['收集碎片中', 'blue'],
  none:   ['未發現', 'gray'],
  closed: ['尚未開放', 'gray'],
  gift:   ['禮物還沒打開', 'orange'],
};
// 所有地圖上設定了劇情的記憶之門
function memoryDoorList() {
  const out = [];
  for (const m of (typeof mapList === 'function' ? mapList() : [])) for (const s of m.stamps || [])
    if (doorModeOf(s) === 'memory' && s.memoryScene)   // 回憶之門物件沒選種類也算記憶之門、沒選鑰匙就用那個顏色的鑰匙（js/memory-door-editor.js）
      out.push({ map: m, stamp: s, key: s.memoryKey || (memoryDoorTileOf(s) || {}).memoryKey, scene: storyChainStart(s.memoryScene) });   // 分好幾段的劇情一律從第一段算（js/memory-door-editor.js）
  return out;
}
// 這段回憶的記憶之門解開過沒（任何一扇播這段劇情的門解開過就算；例如雷德能不能進溫特辦公室：js/meal-invite.js 的 enterRules）
function memoryUnlocked(scene) {
  const opened = memoryDoorsOpened(), want = storyChainStart(scene);
  return opened.size > 0 && memoryDoorList().some(d => d.scene === want && memoryDoorOpenedIn(opened, d));
}
// 這扇門解開過沒：跟 js/memory-doors.js 的 memoryDoorKey 一樣用「地圖＋劇情」查（2026-12-17 起的記法），舊存檔用「地圖＋位置」記的也算
const memoryDoorOpenedIn = (opened, d) => opened.has(d.map.id + '#' + d.scene) || opened.has(d.map.id + '@' + d.stamp.c + ',' + d.stamp.r);
const memorySceneData = id => (typeof STORY_SCENES !== 'undefined' && STORY_SCENES[id]) || (typeof STORY_KAI !== 'undefined' && STORY_KAI[id]) || null;   // 舊劇情或「劇情編輯器（改）」做的（data/story-kai.js）
function memoryEntries() {
  const opened = typeof memoryDoorsOpened === 'function' ? memoryDoorsOpened() : new Set(), doors = memoryDoorList(), list = [];
  for (const mk of typeof MEMORY_KEYS !== 'undefined' ? MEMORY_KEYS : []) {
    const owner = memoryOwner(mk.shard), hasKey = (supplyInventory.get(mk.key) || 0) > 0;
    const have = hasKey ? mk.need : Math.min(mk.need, supplyInventory.get(mk.shard) || 0);
    const base = { mk, owner, hasKey, have, locked: hasKey ? 'key' : have ? 'shards' : 'none' };
    const mine = doors.filter(d => d.key === mk.key && memorySceneData(d.scene));
    for (const d of mine) {
      const unlocked = memoryDoorOpenedIn(opened, d);
      list.push({ ...base, id: 'd:' + d.map.id + '@' + d.stamp.c + ',' + d.stamp.r, scene: d.scene, data: memorySceneData(d.scene), title: storyWholeTitle(d.scene), mapName: d.map.name,
        state: unlocked ? 'open' : base.locked });
    }
  }
  // 同一段劇情在好幾扇門：只要解開過一扇就算可以看，清單裡只留一筆
  const seen = new Map();
  for (const e of list) { const k = e.scene || e.id, old = seen.get(k); if (!old || (e.state === 'open' && old.state !== 'open')) seen.set(k, e); }
  // 只列地圖上真的有記憶之門的回憶（還沒有門的人、鑰匙不列，2026-12-16 nakedwind 定）。
  // 電腦上的禮物、結局不是門，沒解鎖前也不列；看過之後才出現，不然沒有別的地方可以重看
  return [...seen.values(), ...[...giftEntries(), ...endingEntries()].filter(e => e.state === 'open')];
}
// 結局（js/final-ending.js 的車廂＋工作人員名單）：打倒最終 BOSS、搭上列車看過一次之後就可以在這裡重看
function endingEntries() {
  if (typeof finalEndingStart !== 'function') return [];
  const seen = typeof finalEndingSeen === 'function' && finalEndingSeen();
  return [{ id: 'end', ending: true, owner: 'winter', title: '回程的列車', data: { title: '回程的列車', subtitle: '打倒最終 BOSS 之後，搭上紫黑色列車回應變中心（工作人員名單）' }, state: seen ? 'open' : 'closed' }];
}
// 電腦桌面上的禮物（只列有「限時／指定色數」說明、而且劇情存在的；給JJ的禮物照舊只在電腦上看）
function giftEntries() {
  if (!ON_DEV_PC || typeof PC_GIFTS === 'undefined') return [];   // 私人的生日禮物：網路版就算以前打開過也不列（電腦桌面的圖示也藏起來：js/pc-desktop.js 的 PCD_DEV_ONLY）
  const opened = typeof pcGiftsOpened === 'function' ? pcGiftsOpened() : new Set();
  return Object.entries(PC_GIFTS).filter(([id, g]) => id !== 'jj' && memorySceneData(g.scene)).map(([id, g]) => ({
    id: 'g:' + id, gift: g, owner: g.owner, scene: g.scene, data: memorySceneData(g.scene), title: g.memTitle, state: opened.has(id) ? 'open' : 'gift' }));
}
const mmName = e => e.state === 'open' ? e.title || e.data.title || e.scene : '？？？';
const mmFace = (e, big) => {
  const face = charFace(e.owner);
  return face ? '<span class="ma-face' + (big ? ' big' : '') + (e.state === 'none' || e.state === 'closed' ? ' mm-unknown' : '') + '"><img src="' + face + '" alt=""></span>' : mappIco('key', 'gray');
};

// 這段回憶的代表畫面：images/回憶縮圖/<劇情 id>.jpg（480×270，從劇情裡截的一幕；換圖直接蓋掉同名的檔案）。
// 分好幾段的劇情用第一段的 id；結局用 ending。還沒放圖的回憶改顯示角色頭像
const mmThumb = e => '<img class="mm-thumb" src="images/回憶縮圖/' + (e.ending ? 'ending' : e.scene) + '.jpg" alt="" onerror="this.remove()">';
const mmWho = e => e.ending ? '結局' : e.gift ? '禮物' : charName(e.owner) + '篇';
// 整個 App 只有一頁：一排 4 格、比較方的格子（大小在 css/memory-doors.css 的 .mm-grid、.mm-cell），太多就往下捲；點一格進去看說明、播放
function renderMemoryApp(el) {
  const all = memoryEntries();
  el.innerHTML = '<div class="aa ma mm one"><main class="aa-main' + (mmSel ? ' ma-push' : '') + '">' + (mmSel ? mmDetail(all.find(e => e.id === mmSel)) : mmGrid(all)) + '</main></div>';
  el.querySelector('.mm').addEventListener('click', e => {
    const cell = e.target.closest('[data-mm-sel]'), back = e.target.closest('.ma-back'), play = e.target.closest('[data-mm-play]');
    if (play) { playMemoryFromTPad(play.dataset.mmPlay); return; }
    if (cell) { mmTop = el.querySelector('.aa-main').scrollTop; mmSel = cell.dataset.mmSel; }
    else if (back) mmSel = null;
    else return;
    renderMemoryApp(el);
    if (!mmSel) el.querySelector('.aa-main').scrollTop = mmTop;   // 回到格子：停在剛才捲到的地方
    sfx('blip');
  });
}
function mmGrid(all) {
  const open = all.filter(e => e.state === 'open').length;
  return '<header class="mm-head"><h2 class="aa-title">回憶</h2><p class="aa-sub">用回憶鑰匙打開記憶之門，看過的回憶都可以在這裡重看</p><b>' + open + ' / ' + all.length + '</b></header>' +
    '<div class="mm-grid">' + all.map(e => {
      const on = e.state === 'open';   // 沒解鎖的不放畫面、不寫劇情名稱
      return '<button type="button" class="mm-cell ' + e.state + '" data-mm-sel="' + mappEsc(e.id) + '">' + mmFace(e) + (on ? mmThumb(e) : '') +
        '<span class="mm-cap"><small>' + mappEsc(mmWho(e)) + '</small><b>' + mappEsc(mmName(e)) + '</b></span>' + (e.state === 'key' ? '<em>有鑰匙</em>' : '') + '</button>';
    }).join('') + '</div>';
}
function mmDetail(e) {
  if (!e) return mappBack('回憶') + mappNote('找不到這段回憶。');
  const [label, cls] = MM_STATE[e.state], shard = e.mk && itemById(e.mk.shard), key = e.mk && itemById(e.mk.key);   // 禮物沒有回憶鑰匙
  const name = '<em class="ma-pill ' + cls + '">' + mappEsc(mmWho(e)) + '・' + label + '</em><h2 class="aa-title">' + mappEsc(mmName(e)) + '</h2>';
  if (e.state === 'open') {   // 解鎖的：左邊代表畫面，右邊標題和播放鈕；下面是結尾的話
    const d = e.data, quote = !e.gift && !e.ending && (d.endTitle || d.endText);
    return mappBack('回憶') + '<div class="mm-open"><div class="mm-shot">' + mmThumb(e) + '</div><div>' + name + (!e.gift && d.subtitle ? '<p class="aa-sub">' + mappEsc(d.subtitle) + '</p>' : '') +
      '<button type="button" class="mm-play" data-mm-play="' + (e.ending ? '@ending">▶ 重看結局' : mappEsc(e.scene) + '">▶ 播放這段回憶') + '</button></div></div>' +
      (quote ? '<div class="ma-card mm-quote"><b>' + mappEsc(d.endTitle || '') + '</b>' + (d.endText ? '<p>' + mappEsc(d.endText) + '</p>' : '') + '</div>' : '') +
      mappNote(e.ending ? '看完（或按跳過）會回到現在的位置。' : '看完會回到現在的位置。' + (e.gift ? '' : '記憶之門在「' + mappEsc(e.mapName) + '」。'));
  }
  const hero = '<div class="ma-hero">' + mmFace(e, true) + '<div>' + name + '</div></div>';
  const shards = '';   // 以前顯示碎片收集進度；現在不用拼碎片了
  const keyLine = '<div class="mm-key' + (e.hasKey ? ' got' : '') + '"><img src="' + key.image + '" alt=""><span>' + mappEsc(key.name) + (e.hasKey ? '（已拿到）' : '') + '</span></div>';
  const how = e.state === 'closed' ? '這段回憶還沒有開放，之後的更新會加入。'
    : e.state === 'key' ? '已經拿到鑰匙了。到「' + mappEsc(e.mapName) + '」找到被鎖鏈鎖住的記憶之門，帶著鑰匙按 Space 打開，再走進房間站到中間的光圈上，就能看到回憶。'
    : '還沒拿到「' + mappEsc(key.name) + '」。<br><small>' + (e.owner === 'winter' ? '這張地圖的捷運入口都解封後，打破異質核心會掉出來。' : '完成' + mappEsc(charName(e.owner) || '那個人') + '的「今日想吃」委託，就會把鑰匙交給你。') + '</small>';
  return mappBack('回憶') + hero + '<div class="ma-card">' + shards + keyLine + '<p>' + how + '</p></div>';
}
function playMemoryFromTPad(id) {
  if (window.STORY_MODE) return;
  if (typeof closeTPad === 'function') closeTPad(true);
  if (id === '@ending') {   // 結局：直接在現在的位置演車廂（js/final-ending.js），看完收起來
    if (typeof finalEndingStart === 'function') finalEndingStart({ replay: true }); else systemNotice('這段回憶打不開', true);
    return;
  }
  if (typeof saveGame === 'function') saveGame();   // 劇情播放中不存檔：進去前先存
  if (!StoryScene.playFromGame(id, () => { rememberMemorySeen(id); systemNotice('……回到了現實'); })) systemNotice('這段回憶打不開', true);
}
