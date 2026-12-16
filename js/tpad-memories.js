/* ===== T-Pad 裡的「回憶」App（js/tpad.js 會把它畫在平板螢幕裡）=====
   ・每一把回憶鑰匙（data/items.js 的 MEMORY_KEYS）＝一個人的回憶；地圖上每一扇設定了劇情的記憶之門＝一段可以看的回憶。
   ・解開過的記憶之門（js/memory-doors.js 記在存檔）＝可以觀看：點進去按「▶ 播放」就直接播（看完回到原本的地方）。
   ・還沒解開的不暴露劇情名稱，只顯示是誰的回憶、拿到鑰匙了沒、門在哪張地圖（2026-12-06 起不用拼碎片：完成委託直接給鑰匙）。
   ・2F應變中心電腦桌面上的禮物（js/pc-spider.js 的 PC_GIFTS，例如給Zukaa的禮物＝塔納的生日）：打開過就列在這裡可以重看；
     沒打開的顯示「禮物還沒打開」和怎麼打開（不暴露劇情名稱）。
   版面沿用任務 App 的 .aa／.ma（css/style.css），回憶的配色在 css/memory-doors.css。
   必須在 js/quests.js、js/memory-doors.js 之後載入。
*/
let mmTab = 'all', mmSel = null;   // mmSel：正在看的那一段（null＝清單）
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
  return opened.size > 0 && memoryDoorList().some(d => d.scene === want && opened.has(d.map.id + '@' + d.stamp.c + ',' + d.stamp.r));
}
const memorySceneData = id => (typeof STORY_SCENES !== 'undefined' && STORY_SCENES[id]) || (typeof STORY_KAI !== 'undefined' && STORY_KAI[id]) || null;   // 舊劇情或「劇情編輯器（改）」做的（data/story-kai.js）
function memoryEntries() {
  const opened = typeof memoryDoorsOpened === 'function' ? memoryDoorsOpened() : new Set(), doors = memoryDoorList(), list = [];
  for (const mk of typeof MEMORY_KEYS !== 'undefined' ? MEMORY_KEYS : []) {
    const owner = memoryOwner(mk.shard), hasKey = (supplyInventory.get(mk.key) || 0) > 0;
    const have = hasKey ? mk.need : Math.min(mk.need, supplyInventory.get(mk.shard) || 0);
    const base = { mk, owner, hasKey, have, locked: hasKey ? 'key' : have ? 'shards' : 'none' };
    const mine = doors.filter(d => d.key === mk.key && memorySceneData(d.scene));
    if (!mine.length) { list.push({ ...base, id: 'k:' + mk.key, noDoor: true, state: base.locked === 'none' ? 'closed' : base.locked }); continue; }   // 這把鑰匙還沒有記憶之門：照樣顯示碎片進度
    for (const d of mine) {
      const unlocked = opened.has(d.map.id + '@' + d.stamp.c + ',' + d.stamp.r);
      list.push({ ...base, id: 'd:' + d.map.id + '@' + d.stamp.c + ',' + d.stamp.r, scene: d.scene, data: memorySceneData(d.scene), title: storyWholeTitle(d.scene), mapName: d.map.name,
        state: unlocked ? 'open' : base.locked });
    }
  }
  // 同一段劇情在好幾扇門：只要解開過一扇就算可以看，清單裡只留一筆
  const seen = new Map();
  for (const e of list) { const k = e.scene || e.id, old = seen.get(k); if (!old || (e.state === 'open' && old.state !== 'open')) seen.set(k, e); }
  return [...seen.values(), ...giftEntries(), ...endingEntries()];
}
// 結局（js/final-ending.js 的車廂＋工作人員名單）：打倒最終 BOSS、搭上列車看過一次之後就可以在這裡重看
function endingEntries() {
  if (typeof finalEndingStart !== 'function') return [];
  const seen = typeof finalEndingSeen === 'function' && finalEndingSeen();
  return [{ id: 'end', ending: true, owner: 'winter', title: '回程的列車', data: { title: '回程的列車', subtitle: '打倒最終 BOSS 之後，搭上紅色列車回應變中心（工作人員名單）' }, state: seen ? 'open' : 'closed' }];
}
// 電腦桌面上的禮物（只列有「限時／指定色數」說明、而且劇情存在的；給JJ的禮物照舊只在電腦上看）
function giftEntries() {
  if (typeof PC_GIFTS === 'undefined') return [];
  const opened = typeof pcGiftsOpened === 'function' ? pcGiftsOpened() : new Set();
  return Object.entries(PC_GIFTS).filter(([id, g]) => id !== 'jj' && memorySceneData(g.scene)).map(([id, g]) => ({
    id: 'g:' + id, gift: g, owner: g.owner, scene: g.scene, data: memorySceneData(g.scene), title: g.memTitle, state: opened.has(id) ? 'open' : 'gift' }));
}
const mmName = e => e.state === 'open' ? e.title || e.data.title || e.scene : '？？？';
const mmFace = (e, big) => {
  const face = charFace(e.owner);
  return face ? '<span class="ma-face' + (big ? ' big' : '') + (e.state === 'none' || e.state === 'closed' ? ' mm-unknown' : '') + '"><img src="' + face + '" alt=""></span>' : mappIco('key', 'gray');
};
function mmSub(e) {
  if (e.state === 'open') return mappEsc(e.data.subtitle || '');
  if (e.state === 'key') return e.noDoor ? '已拿到鑰匙・記憶之門還沒開放' : '到「' + mappEsc(e.mapName) + '」找記憶之門';
  if (e.state === 'shards') return '回憶碎片 ' + e.have + ' / ' + e.mk.need;
  if (e.state === 'closed') return e.ending ? '打倒最終 BOSS、逃出台北車站大廳之後解鎖' : '這段回憶還沒有開放';
  if (e.state === 'gift') return '2F應變中心的電腦上有一份「' + mappEsc(e.gift.name) + '」';
  return '還沒拿到回憶鑰匙';
}

function renderMemoryApp(el) {
  const all = memoryEntries(), open = all.filter(e => e.state === 'open');
  const tabs = [['all', '全部', all.length], ['open', '可以觀看', open.length], ['locked', '尚未解鎖', all.length - open.length]];
  const shown = mmTab === 'open' ? open : mmTab === 'locked' ? all.filter(e => e.state !== 'open') : all;
  const side = '<nav class="aa-side ma-side"><div class="ma-now mm-now"><small>已解鎖的回憶</small><b>' + open.length + ' / ' + all.length + '</b></div>' +
    tabs.map(([k, label, n]) => '<button type="button" class="aa-tab' + (k === mmTab ? ' on' : '') + '" data-mm-tab="' + k + '"><span>' + label + '</span><em>' + n + '</em></button>').join('') + '</nav>';
  const main = mmSel ? mmDetail(all.find(e => e.id === mmSel)) : mmList(shown);
  el.innerHTML = '<div class="aa ma mm">' + side + '<main class="aa-main' + (mmSel ? ' ma-push' : '') + '">' + main + '</main></div>';
  el.querySelector('.mm').addEventListener('click', e => {
    const t = e.target.closest('[data-mm-tab]'), row = e.target.closest('[data-mapp-sel]'), back = e.target.closest('.ma-back'), play = e.target.closest('[data-mm-play]');
    if (play) { playMemoryFromTPad(play.dataset.mmPlay); return; }
    if (t) { if (t.dataset.mmTab === mmTab && !mmSel) return; mmTab = t.dataset.mmTab; mmSel = null; }
    else if (row) mmSel = row.dataset.mappSel;
    else if (back) mmSel = null;
    else return;
    renderMemoryApp(el);
    if (typeof sfx === 'function') sfx('blip');
  });
}
function mmList(list) {
  const title = mmTab === 'open' ? '可以觀看' : mmTab === 'locked' ? '尚未解鎖' : '回憶';
  return '<h2 class="aa-title">' + title + '</h2><p class="aa-sub">用回憶鑰匙打開記憶之門，看過的回憶都可以在這裡重看</p>' +
    (list.length ? '<div class="aa-list">' + list.map(e => {
      const [label, cls] = MM_STATE[e.state];
      return mappRow(e.id, mmFace(e), '<small class="mm-who">' + mappEsc(e.ending ? '🎬 結局' : e.gift ? '🎁 禮物' : charName(e.owner) + '篇') + '</small>' + mappEsc(mmName(e)), mmSub(e),
        e.state === 'open' ? '<em class="ma-pill green">▶ 播放</em>' : '<em class="ma-pill ' + cls + '">' + label + '</em>');
    }).join('') + '</div>'
      : mappNote(mmTab === 'open' ? '還沒有解開任何記憶之門。' : '全部的回憶都解鎖了！'));
}
function mmDetail(e) {
  if (!e) return mappBack('回憶') + mappNote('找不到這段回憶。');
  const [label, cls] = MM_STATE[e.state], shard = e.mk && itemById(e.mk.shard), key = e.mk && itemById(e.mk.key);   // 禮物沒有回憶鑰匙
  const hero = '<div class="ma-hero">' + mmFace(e, true) + '<div><em class="ma-pill ' + cls + '">' + mappEsc(e.ending ? '🎬 結局' : e.gift ? '🎁 禮物' : charName(e.owner) + '篇') + '・' + label + '</em><h2 class="aa-title">' + mappEsc(mmName(e)) + '</h2>' +
    (e.state === 'open' && !e.gift && e.data.subtitle ? '<p class="aa-sub">' + mappEsc(e.data.subtitle) + '</p>' : '') + '</div></div>';
  if (e.ending) return mappBack('回憶') + hero + (e.state === 'open'
    ? '<button type="button" class="mm-play" data-mm-play="@ending">▶ 重看結局</button>' + mappNote('看完（或按跳過）會回到現在的位置。')
    : '<div class="ma-card"><p>打倒最終 BOSS、搭上紅色列車逃出台北車站大廳之後，就能在這裡重看。</p></div>');
  if (e.gift && e.state !== 'open') {   // 電腦桌面上的禮物：還沒打開
    const how = (e.gift.limit ? Math.round(e.gift.limit / 60) + ' 分鐘內' : '') + '贏一局' + (typeof PCS_LEVELS !== 'undefined' ? PCS_LEVELS[e.gift.suits] || '' : '') + '連環新接龍';
    return mappBack('回憶') + hero + '<div class="ma-card"><p>2F應變中心的電腦桌面上，有一份「' + mappEsc(e.gift.name) + '」。<br>' + how + '，就能打開禮物。</p></div>';
  }
  if (e.state === 'open') {
    if (e.gift) return mappBack('回憶') + hero +
      '<button type="button" class="mm-play" data-mm-play="' + mappEsc(e.scene) + '">▶ 播放這段回憶</button>' + mappNote('看完會回到現在的位置。');
    return mappBack('回憶') + hero +
      (e.data.endTitle || e.data.endText ? '<div class="ma-card mm-quote"><b>' + mappEsc(e.data.endTitle || '') + '</b>' + (e.data.endText ? '<p>' + mappEsc(e.data.endText) + '</p>' : '') + '</div>' : '') +
      '<button type="button" class="mm-play" data-mm-play="' + mappEsc(e.scene) + '">▶ 播放這段回憶</button>' +
      mappNote('看完會回到現在的位置。記憶之門在「' + mappEsc(e.mapName) + '」。');
  }
  const shards = '';   // 以前顯示碎片收集進度；現在不用拼碎片了
  const keyLine = '<div class="mm-key' + (e.hasKey ? ' got' : '') + '"><img src="' + key.image + '" alt=""><span>' + mappEsc(key.name) + (e.hasKey ? '（已拿到）' : '') + '</span></div>';
  const how = e.state === 'closed' ? '這段回憶還沒有開放，之後的更新會加入。'
    : e.state === 'key' && e.noDoor ? '已經拿到鑰匙了。這段回憶的記憶之門還沒開放，之後的更新會加入。'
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
