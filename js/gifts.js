// ============================================================
//  送禮與好感度
//  ・在基地裡和角色對話時，按「🎁 送禮」打開禮物選單，選背包裡的零食飲料送出。
//  ・送一次禮之後，同一個人要等 GIFT_COOLDOWN 秒（data/gifts.js，預設 300＝5 分鐘）才能再收下一份；用現實時間算，關掉遊戲也會繼續倒數。
//  ・今日想吃委託：回到基地時有幾個人想吃某樣東西（頭上冒圖示），照著送好感度加倍，再給禮物或異質碎片（REQUEST_RULES.giftChance）。
//  ・回憶鑰匙：好感度每跨過 KEY_FAVOR_STEPS 的一個門檻，KEY_GIVERS 裡的人就交給溫特一把鑰匙（giveFavorKeys）；開一扇記憶之門用掉一把（js/memory-doors.js）。
//  ・以前是給回憶碎片、3 片拼成鑰匙；舊存檔手上的碎片會自動換成鑰匙（checkMemoryKeys）。
//  ・喜好、點數、等級、每一級的出勤加成在 data/gifts.js（用「💗 好感編輯器」改；加成怎麼算在 js/favor-bonus.js）；收禮、委託時說的話在「對話編輯器」的「送禮與委託」（data/dialogues.js），沒寫就不說。好感度會存檔（js/save.js）。
//  ・服裝（扭蛋轉到的配件、skin）也能送：送出後收進對方的衣櫃，要穿＝對話裡按「👗 推薦穿搭」（js/costumes.js 的 costumeGive；規則在 data/costumes.js 的 COSTUME_GIFT）。
// ============================================================
const favorPoints = {};        // 角色 id → 好感點數
const giftKnown = {};          // 角色 id → { 物品 id: 反應 }（送過才知道對方喜不喜歡）
const favorKeysGiven = {};   // 角色 id → 已經因為好感度交過幾把鑰匙（會存進存檔，同一個門檻不會給兩次）
const giftCooldownUntil = new Map();   // 送禮冷卻：角色 id → 什麼時候可以再送（現實時間的毫秒數，會存進存檔）
const giftCooldownLeft = id => Math.max(0, Math.ceil(((giftCooldownUntil.get(id) || 0) - Date.now()) / 1000));   // 還要等幾秒
const giftLimitReached = id => giftCooldownLeft(id) > 0;   // 冷卻中＝現在不能送
const giftStartCooldown = id => giftCooldownUntil.set(id, Date.now() + (typeof GIFT_COOLDOWN === 'number' ? GIFT_COOLDOWN : 300) * 1000);
const giftClock = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');   // 秒數 → 4:59 這種寫法
const giftPicker = document.getElementById('giftPicker');
let giftPickerOpen = false, giftTarget = null;
const giftRequests = {};       // 今日想吃：角色 id → 想吃的物品 id
let requestsStale = true;      // 出勤過後回到基地要重新抽委託

const giftableId = actor => actor && (actor.kind === 'tower' ? actor.type : actor.id);
// 收禮、委託的台詞（對話編輯器「送禮與委託」）：隨機一句，{item} 換成東西的名稱；沒寫就回傳 null（不說話）
const GIFT_LINE_KEY = { love: 'giftLove', like: 'giftLike', normal: 'giftNormal', dislike: 'giftDislike' };
const giftAfterLine = (id, itemName) => giftLine(id, 'giftAfter', itemName);   // 備用台詞（對話編輯器「收到禮物後會說的台詞」）：這次的反應沒寫台詞才用它，一次送禮只說一句，才不會像道謝兩次
function giftLine(id, key, itemName) { const line = pickDialogueLine(id, key); return line ? line.replaceAll('{item}', itemName || '') : null; }
// 所有角色都能收禮（溫特＝玩家自己除外）；喜好沒寫在 GIFT_PREFS 的全部算普通
const canReceiveGifts = id => !!id && id !== 'winter' && (!!GIFT_PREFS[id] || (typeof CHARACTERS !== 'undefined' && !!CHARACTERS[id]));
const giftOnly = id => (GIFT_PREFS[id] || {}).only || null;   // 只收這幾樣（例：塔納只收少喝水）；null＝什麼都收
const giftAccepts = (id, itemId) => { const only = giftOnly(id); return !only || only.includes(itemId); };   // 只管零食飲料，服飾不受 only 限制
const giftRefuses = (id, itemId) => ((GIFT_PREFS[id] || {}).refuse || []).includes(itemId);   // 送了會拒收（東西退回、不算次數）
function refuseGift(actor, id, itemId, itemName) {
  const profile = dialogueProfile(actor) || { name: '' };
  (giftKnown[id] = giftKnown[id] || {})[itemId] = 'refuse';
  closeGiftPicker(true);
  dialogueState.lines = [giftLine(id, 'giftRefuse', itemName) || { speaker: '系統', text: `${profile.name}不收「${itemName}」。` }];
  dialogueState.index = 0;
  renderDialogueLine(); renderDialogueFavor();
  flash(GIFT_REACTION.refuse.icon, actor.x, actor.y - 46, '#c9d3dc', 1.4); sfx('error');
  document.getElementById('dialogueNext').focus();
}
// 加（或扣）好感度：遊戲裡所有加好感的地方都走這裡，最低 0、最高到上限（favorMax，js/favor-bonus.js：一般 100、雷德 120）
// 回傳實際加了幾點（已經滿了就是 0）
function addFavor(id, n) {
  const before = favorPoints[id] || 0;
  favorPoints[id] = Math.max(0, Math.min(favorMax(id), before + n));
  return favorPoints[id] - before;
}
// 頭上冒出的加點文字：+6、-2；本來要加但已經滿了就寫「好感已滿」
// 一起做了什麼事之後加好感（吃完飯、玩丟球）：頭上冒「💗 +2」，已經滿了冒「好感已滿」；升級時右上角跳通知
function favorWithPop(a, id, points) {
  const want = Math.max(0, Math.floor(Number(points) || 0)); if (!want) return;
  const before = favorInfo(id), got = addFavor(id, want), after = favorInfo(id);
  flash('💗 ' + favorGainText(want, got), a.x, a.y - 46, '#ff9ccf', 1.6);
  if (got <= 0) return;
  favorSkillUnlockCheck(id, before.points, after.points);   // 跨過門檻：輔助技能解鎖，右上角跳提示卡
  if (after.lv > before.lv) { SFX.play('favorUp', .8, 'favor-up'); systemNotice('💗 ' + inviteName(a) + '：好感度「' + after.name + '」' + favorUpBonusText(id, after.lv).replace(/\n/g, '　')); }
}
const favorGainText = (want, got) => want > 0 && got <= 0 ? '好感已滿' : (got >= 0 ? '+' : '') + got;
// favorLevel（點數 → 第幾級）在 js/favor-bonus.js，好感編輯器也用同一份
function favorInfo(id) {
  const L = favorLevelsOf(id), points = favorPoints[id] || 0, lv = favorLevel(points, id), next = L[lv + 1];   // 有專屬等級的角色（例如雷德）等級表比較長
  // 進度條從頭到尾是同一條：0～100（favorShownMax），升級只換顏色；雷德超過 100 的隱藏等級也是滿條
  return { points, lv, level: L[lv], name: L[lv].name, next, max: favorShownMax(), shownNext: favorShownNext(id, lv), pct: Math.max(0, Math.min(1, points / favorShownMax())) };
}
function giftReaction(id, itemId) {
  const prefs = GIFT_PREFS[id] || {};
  if ((prefs.love || []).includes(itemId)) return 'love';
  if ((prefs.like || []).includes(itemId)) return 'like';
  if ((prefs.dislike || []).includes(itemId)) return 'dislike';
  return 'normal';
}
// 能送的東西：背包裡的零食飲料（之後 data/items.js 的物品加上 giftable: true 也能送）
const giftableItems = () => allItems().filter(item => (item.kind === 'snack' || item.kind === 'drink' || item.giftable) && (supplyInventory.get(item.id) || 0) > 0);

// ---- 對話框上方的好感度、送禮按鈕 ----
function renderDialogueFavor() {
  const box = document.getElementById('dialogueFavor'), btn = document.getElementById('dialogueGift');
  const actor = dialogueState && dialogueState.actor, id = giftableId(actor);
  if (!actor || !canReceiveGifts(id)) { box.classList.add('hidden'); btn.classList.add('hidden'); return; }
  const f = favorInfo(id);
  box.classList.remove('hidden');
  const bonus = favorCanSortie(id) ? favorBonusText(favorBonusAt(f.lv, id), TYPES[id] && TYPES[id].guide) : '';   // 不能出勤的人沒有加成、不顯示   // 這一級的出勤加成（js/favor-bonus.js）
  // 滑鼠移上去跳出的小框：現在幾點、還差幾點升級、這一級的加成
  const tip = [
    `好感度 <b>${f.points}</b>／${f.max}` + (f.shownNext ? `<small>再 ${f.shownNext.need - f.points} 點升到「${f.shownNext.name}」</small>` : `<small>已經是最高等級</small>`),   // 上限一律寫 100，雷德的隱藏等級不劇透
    bonus ? `出勤加成：${bonus}` : '',
  ].filter(Boolean);
  box.style.setProperty('--favor-color', favorColorOf(f.level));   // 每一級不同顏色（data/gifts.js 的 color）
  box.innerHTML = `<b>♥ ${f.name}</b><i><u style="width:${Math.round(f.pct * 100)}%"></u></i><em class="favor-tip">${tip.map(t => `<span>${t}</span>`).join('')}</em>`;
  box.removeAttribute('title');   // 改用上面的小框，不用瀏覽器內建的提示（要停很久才出現）
  btn.classList.toggle('hidden', !MAP_SAFE);   // 送禮只在基地；送完按鈕留著，馬上變成冷卻倒數
  const left = giftCooldownLeft(id);
  btn.disabled = left > 0;
  btn.innerHTML = '<i class="dlg-ic dlg-ic-gift"></i>' + (left > 0 ? giftClock(left) : '送禮');   // 冷卻中：圖示後面只放倒數時間（跟「邀請吃飯」的冷卻一樣）
  btn.title = left > 0 ? '剛送過禮物，等冷卻結束才能再送' : '';
}
// 對話框開著、送禮按鈕在冷卻時，每秒更新一次倒數；倒數到 0 就變回可以按
setInterval(() => {
  const btn = document.getElementById('dialogueGift'), actor = dialogueState && dialogueState.actor;
  if (!btn || !actor || btn.classList.contains('hidden') || !btn.disabled) return;
  renderDialogueFavor();
}, 1000);
function onDialogueOpened(actor) {
  const id = giftableId(actor), want = MAP_SAFE && giftRequests[id] && !giftLimitReached(id) ? itemById(giftRequests[id]) : null;
  const ask = want && dialogueState ? giftLine(id, 'requestAsk', want.name) : null;   // 有委託：先說想吃什麼（沒寫就不說，想吃的東西在禮物選單裡會標「想吃！」）
  const keyLines = MAP_SAFE && dialogueState ? giveFavorKeys(id) : [];   // 好感度早就到了、上次背包滿沒給成的鑰匙：一開口先交給你
  if (ask || keyLines.length) {
    dialogueState.lines = [...keyLines, ...(ask ? [ask] : []), ...dialogueState.lines];
    dialogueState.index = 0; renderDialogueLine();
  }
  renderDialogueFavor();
}
function onDialogueClosed() { closeGiftPicker(true); }

// ---- 禮物選單 ----
function openGiftPicker() {
  const actor = dialogueState && dialogueState.actor, id = giftableId(actor);
  if (!actor || !MAP_SAFE || !canReceiveGifts(id) || giftPickerOpen) return;
  if (giftLimitReached(id)) { sfx('error'); return; }
  finishDialogueTyping();
  giftTarget = actor; giftPickerOpen = true;
  // 一打開先看哪一類：有委託就看想吃的那一類，不然看第一個有東西的
  const want = giftRequests[id] && itemById(giftRequests[id]);
  giftTab = want ? giftTabOf(want) : (GIFT_TABS.find(t => giftTabCells(id, t.id).length) || GIFT_TABS[0]).id;
  renderGiftPicker(); giftPicker.classList.remove('hidden'); sfx('menu');
  (giftPicker.querySelector('.gift-cell') || document.getElementById('giftPickerClose')).focus();
}
// ---- 分類：零食、飲料、服飾 ----
const GIFT_TABS = [{ id: 'snack', name: '零食' }, { id: 'drink', name: '飲料' }, { id: 'costume', name: '服飾' }];
let giftTab = 'snack';
const giftTabOf = item => item.kind === 'drink' ? 'drink' : 'snack';   // 飲料以外能送的東西（giftable）都放零食
function giftTabCells(id, tab) {
  if (tab === 'costume') return typeof costumeGiftable === 'function' ? costumeGiftable(id) : [];
  return giftableItems().filter(item => giftTabOf(item) === tab && giftAccepts(id, item.id));
}
function switchGiftTab(tab) {
  if (tab === giftTab) return;
  giftTab = tab; sfx('button'); renderGiftPicker();
  (giftPicker.querySelector('.gift-cell') || giftPicker.querySelector('.gift-tab.on')).focus();
}
function closeGiftPicker(silent = false) {
  if (!giftPickerOpen) return;
  giftPickerOpen = false; giftTarget = null; giftPicker.classList.add('hidden');
  if (!silent) { sfx('switch'); document.getElementById('dialogueGift')?.focus(); }
}
function renderGiftPicker() {
  const id = giftableId(giftTarget), profile = dialogueProfile(giftTarget) || { name: '？？？' };
  document.getElementById('giftPickerTitle').textContent = `送給 ${profile.name}`;
  document.getElementById('giftPickerLeft').textContent = `送出後要等 ${giftClock(typeof GIFT_COOLDOWN === 'number' ? GIFT_COOLDOWN : 300)} 才能再送`;
  const want = giftRequests[id], known = giftKnown[id] || {}, wantItem = want && itemById(want);
  document.getElementById('giftTabs').innerHTML = GIFT_TABS.map(t => {
    const n = giftTabCells(id, t.id).length, wants = wantItem && giftTabOf(wantItem) === t.id;
    return `<button type="button" class="gift-tab${t.id === giftTab ? ' on' : ''}" data-tab="${t.id}" aria-pressed="${t.id === giftTab}">${t.name}${n ? `<small>${n}</small>` : ''}${wants ? '<i title="想吃的東西在這裡">♥</i>' : ''}</button>`;
  }).join('');
  const list = document.getElementById('giftPickerList');
  if (giftTab === 'costume') {   // 服飾：扭蛋轉到的配件、skin
    const costumes = giftTabCells(id, 'costume');
    list.innerHTML = costumes.length ? costumes.map(item => {
      const r = known[item.id], tag = r ? GIFT_REACTION[r] : null;
      return `<button type="button" class="gift-cell costume r-${item.rarity || 'N'}${r ? ' ' + r : ''}" data-costume="${item.id}" title="${item.name}（服裝，送出後${profile.name}會馬上穿上）${tag ? '｜' + tag.label : ''}">
        <img src="${costumeIconSrc(item)}" alt=""><b>${costumeState.owned[item.id]}</b><em>${tag ? tag.icon : '👗'}</em><span>${item.name}</span></button>`;
    }).join('') : `<div class="gift-empty">還沒有能送的服飾<small>到扭蛋機轉轉看</small></div>`;
    return;
  }
  const items = giftTabCells(id, giftTab).sort((a, b) => (b.id === want) - (a.id === want));   // 想吃的東西排第一
  const tabName = GIFT_TABS.find(t => t.id === giftTab).name;
  list.innerHTML = items.length ? items.map(item => {
    const r = known[item.id], tag = r ? GIFT_REACTION[r] : null;
    const wanted = item.id === want;
    return `<button type="button" class="gift-cell${r ? ' ' + r : ''}${wanted ? ' wanted' : ''}" data-gift="${item.id}" title="${item.name}${wanted ? '｜想吃這個！' : tag ? '｜' + tag.label : '｜還不知道喜不喜歡'}">
      ${wanted ? '<i class="gift-want">想吃！</i>' : ''}<img src="${item.image}" alt=""><b>${supplyInventory.get(item.id)}</b><em>${tag ? tag.icon : '❔'}</em><span>${item.name}</span></button>`;
  }).join('') : giftOnly(id) ? `<div class="gift-empty">${profile.name}只收「${giftOnly(id).map(x => (itemById(x) || {}).name || x).join('」「')}」<small>背包裡沒有的話，到 1 樓 HOME Mart 或販賣機買</small></div>`
    : `<div class="gift-empty">背包裡沒有${tabName}<small>到 1 樓 HOME Mart 或販賣機買</small></div>`;
  if (wantItem && giftTabOf(wantItem) === giftTab && !items.some(item => item.id === want)) {   // 想吃的東西背包裡沒有：提示去買
    list.querySelector('.gift-empty')?.remove();
    list.insertAdjacentHTML('afterbegin', `<div class="gift-want-missing"><img src="${wantItem.image}" alt=""><span>想吃：${wantItem.name}<small>背包裡沒有，可以去商店買</small></span></div>`);
  }
}
function giveGift(itemId) {
  const actor = giftTarget, id = giftableId(actor), item = itemById(itemId), count = supplyInventory.get(itemId) || 0;
  if (!actor || !item || count <= 0 || giftLimitReached(id) || !giftAccepts(id, itemId)) { sfx('error'); return; }
  if (giftRefuses(id, itemId)) { refuseGift(actor, id, itemId, item.name); return; }
  // 東西從背包拿走
  if (count <= 1) supplyInventory.delete(itemId); else supplyInventory.set(itemId, count - 1);
  // 反應與好感
  const reaction = giftReaction(id, itemId), before = favorInfo(id);
  const wanted = giftRequests[id] === itemId;   // 送的正是今日想吃的東西
  const gain = GIFT_POINTS[reaction] * (wanted ? REQUEST_RULES.favorMul : 1);
  const got = addFavor(id, gain);   // 實際加了幾點（到上限就不再增加）
  (giftKnown[id] = giftKnown[id] || {})[itemId] = reaction;
  giftStartCooldown(id);   // 開始冷卻
  if (reaction === 'love' || reaction === 'like') reachNote(id, 'gift', item.name);   // 下次出勤回來，他可能傳訊息說禮物的事（js/favor-reach.js）
  if (typeof addStat === 'function') { addStat('gifts'); addStat('giftsTo:' + id); if (id === 'ball') addStat('ballInteracts'); }   // 成就：送禮次數（全部、送給這個人）；送球球也算跟球球互動
  const after = favorInfo(id), profile = dialogueProfile(actor) || { name: '' };
  closeGiftPicker(true);
  // 對話框換成收到禮物的反應
  const said = giftLine(id, GIFT_LINE_KEY[reaction], item.name) || giftAfterLine(id, item.name);   // 只說一句：先用這個反應的台詞，沒有才用備用台詞；都沒寫就只顯示系統訊息
  const lines = [said || { speaker: '系統', text: `${profile.name}收下了「${item.name}」。` }];
  const reward = wanted ? fulfillRequest(id) : null;   // 委託完成：禮物或異質碎片
  if (reward) { if (reward.line) lines.push(reward.line); lines.push({ speaker: '系統', text: reward.text }); }
  lines.push(...giveFavorKeys(id));   // 好感度跨過門檻：交出回憶鑰匙
  if (after.lv > before.lv) lines.push({ speaker: '系統', text: `和${profile.name}的好感度提升到「${after.name}」了！`, note: favorUpBonusLine(id, after.lv) });
  dialogueState.lines = lines; dialogueState.index = 0;
  renderDialogueLine(); renderDialogueFavor();
  // 頭上冒出反應
  const tag = GIFT_REACTION[reaction];
  flash(`${wanted ? '想吃的！' : tag.icon} ${favorGainText(gain, got)}`, actor.x, actor.y - 46, reaction === 'dislike' ? '#c9d3dc' : '#ff9ccf', 1.6);
  sfx(reaction === 'dislike' ? 'error' : 'soothe');
  if (after.lv > before.lv) { SFX.play('favorUp', .8, 'favor-up'); systemNotice(`💗 ${profile.name}：好感度「${after.name}」`); }
  favorSkillUnlockCheck(id, before.points, after.points);   // 好感度跨過門檻：輔助技能解鎖，右上角跳提示卡
  const box = document.getElementById('dialogueFavor'); box.classList.remove('pulse'); void box.offsetWidth; box.classList.add('pulse');
  updateHUD(); if (typeof backpackOpen !== 'undefined' && backpackOpen) renderBackpack();
  document.getElementById('dialogueNext').focus();
}
// 送服裝：收進對方的衣櫃（不會馬上穿上），好感照喜好＋稀有度
function giveCostumeGift(costumeId) {
  const actor = giftTarget, id = giftableId(actor), item = typeof costumeItem === 'function' && costumeItem(costumeId);
  if (!actor || !item || giftLimitReached(id)) { sfx('error'); return; }
  if (giftRefuses(id, costumeId)) { refuseGift(actor, id, costumeId, item.name); return; }   // 拒收：服裝留在溫特身上
  if (!costumeGive(id, costumeId)) { sfx('error'); return; }
  let reaction = giftReaction(id, costumeId);
  if (reaction === 'normal') reaction = COSTUME_GIFT.reaction;   // 沒特別寫的服裝：預設「喜歡」
  const before = favorInfo(id), gain = GIFT_POINTS[reaction] + (reaction === 'dislike' ? 0 : COSTUME_GIFT.rarityBonus[item.rarity || 'N'] || 0);
  const got = addFavor(id, gain);   // 實際加了幾點（到上限就不再增加）
  (giftKnown[id] = giftKnown[id] || {})[costumeId] = reaction;
  giftStartCooldown(id);   // 開始冷卻
  if (typeof addStat === 'function') { addStat('gifts'); addStat('giftsTo:' + id); if (id === 'ball') addStat('ballInteracts'); }   // 成就：送禮次數（全部、送給這個人）；送球球也算跟球球互動
  const after = favorInfo(id), profile = dialogueProfile(actor) || { name: '' };
  closeGiftPicker(true);
  const said = giftLine(id, reaction === 'dislike' ? 'giftDislike' : 'giftCostume', item.name) || giftAfterLine(id, item.name);   // 「收到服裝」；不喜歡的服裝說「收到不喜歡的禮物」；沒寫才用備用台詞
  const lines = [...(said ? [said] : []), { speaker: '系統', text: `${profile.name}收下了「${item.name}」！按「👗 推薦穿搭」可以幫${profile.name}換上。` }];
  lines.push(...giveFavorKeys(id));   // 好感度跨過門檻：交出回憶鑰匙
  if (after.lv > before.lv) lines.push({ speaker: '系統', text: `和${profile.name}的好感度提升到「${after.name}」了！`, note: favorUpBonusLine(id, after.lv) });
  dialogueState.lines = lines; dialogueState.index = 0;
  renderDialogueLine(); renderDialogueFavor();
  flash(`${GIFT_REACTION[reaction].icon} ${favorGainText(gain, got)}`, actor.x, actor.y - 46, reaction === 'dislike' ? '#c9d3dc' : '#ff9ccf', 1.6);
  sfx(reaction === 'dislike' ? 'error' : 'soothe');
  if (after.lv > before.lv) { SFX.play('favorUp', .8, 'favor-up'); systemNotice(`💗 ${profile.name}：好感度「${after.name}」`); }
  favorSkillUnlockCheck(id, before.points, after.points);   // 好感度跨過門檻：輔助技能解鎖，右上角跳提示卡
  const box = document.getElementById('dialogueFavor'); box.classList.remove('pulse'); void box.offsetWidth; box.classList.add('pulse');
  document.getElementById('dialogueNext').focus();
}
// 好感度升級時的新出勤加成，一行：「一起出勤時：⚔️ 攻擊 +5%　⚡ 攻速 +5%…」；這一級沒有加成＝空字串
// 對話框裡放在「好感度提升到…」下面、字小一號的一行（對話的 note，js/dialogue.js 的 dialogueShowNote）
function favorUpBonusLine(id, lv) {
  if (!favorCanSortie(id)) return '';   // 不能出勤的人沒有加成：升級只說升到哪一級（js/favor-bonus.js）
  const text = favorBonusText(favorBonusAt(lv, id), TYPES[id] && TYPES[id].guide);
  return text ? '一起出勤時：' + text : '';
}
// 右上角通知用：換行接上面那一行
function favorUpBonusText(id, lv) {
  const line = favorUpBonusLine(id, lv);
  return line ? '\n' + line : '';
}
// ---- 今日想吃委託 ----
const giftItemList = () => allItems().filter(item => item.kind === 'snack' || item.kind === 'drink');
function generateRequests() {
  checkMemoryKeys();   // 舊存檔的回憶碎片換成鑰匙
  for (const k of Object.keys(giftRequests)) delete giftRequests[k];
  const here = [...(G.npcs || []), ...(G.towers || [])].map(giftableId);   // 這層樓的人
  const elsewhere = typeof npcLocationTable === 'function' ? Object.keys(npcLocationTable()).filter(id => npcLocation(id)) : [];   // 其他樓層的人（例：B1 訓練室的塔納、柯林）
  const present = [...new Set([...here, ...elsewhere])].filter(canReceiveGifts);   // 在基地裡的人
  const n = Math.min(present.length, REQUEST_RULES.min + Math.floor(Math.random() * (REQUEST_RULES.max - REQUEST_RULES.min + 1)));
  const pool = [...present].sort(() => Math.random() - .5).slice(0, n);
  for (const id of pool) {
    const prefs = GIFT_PREFS[id] || {}, all = giftItemList().map(item => item.id).filter(x => !(prefs.dislike || []).includes(x));
    const fav = [...(prefs.love || []), ...(prefs.like || [])].filter(x => all.includes(x));
    const list = giftOnly(id) || (fav.length && Math.random() < .7 ? fav : all);   // 大多想吃自己喜歡的（也是在偷偷告訴玩家他的口味）；只收某幾樣的人只會想吃那幾樣
    giftRequests[id] = list[Math.floor(Math.random() * list.length)];
  }
}
function fulfillRequest(id) {
  const lineFor = pickDialogueLine(id, 'requestReward');   // 對話編輯器「委託：完成時交給你東西」；沒寫就不說
  delete giftRequests[id];
  // 一部分機率給禮物：REQUEST_GIFTS 有寫的人固定給那樣，沒寫的從 REQUEST_GIFT_POOL 隨機抽；背包放不下就改給異質碎片
  const pool = typeof REQUEST_GIFT_POOL !== 'undefined' ? REQUEST_GIFT_POOL : [];
  const giftId = (typeof REQUEST_GIFTS !== 'undefined' && REQUEST_GIFTS[id]) || pool[Math.floor(Math.random() * pool.length)];
  const gift = giftId && itemById(giftId);
  if (gift && Math.random() < (REQUEST_RULES.giftChance ?? 0.5) && supplyGain(gift.id, 1, true)) {
    const name = (dialogueProfile({ type: id, npcId: id }) || {}).name || '';
    systemNotice(`🎁 獲得「${gift.name}」！`); SFX.play('favorUp', .6, 'request-gift');
    return { line: lineFor, text: `${name ? name + '給了你' : '獲得了'}「${gift.name}」！` };
  }
  earnCrystals(REQUEST_RULES.crystals);   // 給異質碎片
  if (typeof showPickupToast === 'function') showPickupToast(REQUEST_RULES.crystals);
  return { line: lineFor, text: `獲得了 ${REQUEST_RULES.crystals} 個異質碎片！` };
}
// 好感度從 before 點變成 after 點：剛好解鎖的輔助技能（data/gifts.js 的 FAVOR_SKILL_UNLOCK）在右上角跳「技能已解鎖」卡（js/task-card.js）
// 只在跨過門檻的那一下跳，所以舊存檔本來就超過的不會再跳一次
// ---- 戰鬥裡的互動加好感（點數在 data/gifts.js 的 FAVOR_BATTLE，💗 好感編輯器「⚔️ 戰鬥互動加好感」改）----
// kinds：一項或好幾項一起加（點數相加）
//   revive＝用急救包救回倒下的他、calm＝溫特疏導讓暴走的他恢復、
//   zone＝區域控制（打破核心）跳結算畫面時、full＝異質體全部清光（徹底控制）跳結算畫面時：這次出勤的隊員都加
// ids：加給誰（一個 id 或好幾個）；不設上限
// quiet：不跳右上角訊息（結算畫面自己寫，js/core-clear.js）；平常右上角跳「○○ 對你的好感度 +N」，升級時再說升到哪一級
// 回傳 { n：每人加幾點, parts：[[項目, 點數]…], names：加到的人名, ups：[[名字, 新等級名稱]…] }；沒加就回傳 null
const BATTLE_FAVOR_LABEL = { revive: '救回倒下的隊員', calm: '疏導解除暴走', zone: '區域控制', full: '徹底控制' };
function battleFavor(ids, kinds, opts = {}) {
  const pts = k => typeof FAVOR_BATTLE !== 'undefined' ? Math.max(0, Math.floor(Number(FAVOR_BATTLE[k]) || 0)) : 0;
  const parts = [].concat(kinds).map(k => [k, pts(k)]).filter(p => p[1] > 0), n = parts.reduce((s, p) => s + p[1], 0);
  if (n <= 0 || (typeof playerMate === 'function' && playerMate())) return null;   // 玩家操作的是隊員（艾德林帶隊）：好感度是跟溫特的，不算
  const list = [...new Set([].concat(ids))].filter(id => id && id !== 'winter' && TYPES[id]);
  if (!list.length) return null;
  if ([].concat(kinds).includes('revive')) reachNote(list, 'saved');   // 回基地後他可能傳訊息道謝（js/favor-reach.js）
  if ([].concat(kinds).includes('calm')) reachNote(list, 'soothed');
  const nameOf = id => (typeof CHARACTERS !== 'undefined' && CHARACTERS[id] && CHARACTERS[id].name) || TYPES[id].name || id;
  const ups = [], gained = [];   // gained＝真的有加到的人（好感度已經滿的不列）
  for (const id of list) {
    const before = favorInfo(id);
    const got = addFavor(id, n);
    if (got <= 0) continue;   // 已經到上限
    gained.push(nameOf(id) + (got < n ? `（+${got}，已滿）` : ''));   // 快滿的人只加到上限，另外寫清楚
    const after = favorInfo(id);
    if (after.lv > before.lv) ups.push([id, after]);
    favorSkillUnlockCheck(id, before.points, after.points);   // 跨過門檻：輔助技能解鎖，右上角跳提示卡
  }
  if (!gained.length) return null;   // 大家都滿了：不跳訊息
  if (!opts.quiet) {
    systemNotice(`💗 ${gained.join('、')} 對你的好感度 +${n}`);
    for (const [id, after] of ups) systemNotice(`💗 ${nameOf(id)}：好感度「${after.name}」　${favorUpBonusText(id, after.lv)}`);
  }
  if (ups.length && typeof SFX !== 'undefined') SFX.play('favorUp', .8, 'favor-up');
  return { n, parts, names: gained, ups: ups.map(([id, after]) => [nameOf(id), after.name]) };
}
function favorSkillUnlockCheck(id, before, after) {
  if (typeof favorSkillsUnlockedBetween !== 'function' || typeof skillUnlockCardQueue !== 'function') return;
  for (const skill of favorSkillsUnlockedBetween(id, before || 0, after || 0)) skillUnlockCardQueue({ type: id, skill });
}
// 回憶鑰匙：好感度跨過幾個門檻（KEY_FAVOR_STEPS），就該交出幾把；還沒交的現在補給（背包滿了就等下次）
// 回傳要加進對話框的幾行（交鑰匙的台詞＋系統訊息）；沒有要給就回傳空的
// 這個人好感度到幾點給鑰匙：有個人門檻（KEY_FAVOR_STEPS_BY，例如艾德林 6 把）就用個人的，沒有就用共用的 KEY_FAVOR_STEPS
function keyFavorSteps(id) {
  const own = typeof KEY_FAVOR_STEPS_BY !== 'undefined' && KEY_FAVOR_STEPS_BY[id];
  return Array.isArray(own) && own.length ? own : (typeof KEY_FAVOR_STEPS !== 'undefined' ? KEY_FAVOR_STEPS : []);
}
function giveFavorKeys(id) {
  const keyId = typeof KEY_GIVERS !== 'undefined' && KEY_GIVERS[id], key = keyId && itemById(keyId);
  if (!key) return [];
  const steps = keyFavorSteps(id);
  const due = steps.filter(n => (favorPoints[id] || 0) >= n).length - (favorKeysGiven[id] || 0);
  if (due <= 0) return [];
  let got = 0;
  while (got < due && supplyGain(key.id, 1, true)) got++;
  if (!got) { systemNotice('背包滿了，整理出空位後再找他說話，就能拿到「' + key.name + '」', true); return []; }
  favorKeysGiven[id] = (favorKeysGiven[id] || 0) + got;
  systemNotice(`🔑 獲得「${key.name}」${got > 1 ? ' ×' + got : ''}！`);
  SFX.play('favorUp', .8, 'key-made');
  if (typeof showKeyToast === 'function') showKeyToast(key);
  const line = pickDialogueLine(id, 'requestKey') || pickDialogueLine(id, 'requestReward');   // 對話編輯器「委託：交給你回憶鑰匙」
  const text = `獲得了「${key.name}」${got > 1 ? ' ×' + got : ''}！（第 ${favorKeysGiven[id]} 把，可以打開一扇記憶之門）` + (got < due ? '　背包滿了，剩下的整理背包後再找他拿。' : '');
  return [...(line ? [line] : []), { speaker: '系統', text }];
}
// 舊存檔：手上有回憶碎片（以前要拼鑰匙用的）就直接換成那把鑰匙；已經有鑰匙的，碎片直接收掉
// （開遊戲、每次回到基地都檢查一次，見下面的 load 和 generateRequests）
function checkMemoryKeys() {
  for (const mk of MEMORY_KEYS) {
    const have = supplyInventory.get(mk.shard) || 0;
    if (have <= 0) continue;
    if (supplyInventory.get(mk.key) > 0) { supplyInventory.delete(mk.shard); continue; }
    if (!bagCanApply([[mk.shard, -have], [mk.key, 1]])) continue;
    supplyInventory.delete(mk.shard);
    supplyInventory.set(mk.key, 1);
    const shard = itemById(mk.shard), key = itemById(mk.key);
    systemNotice(`🔑 「${shard.name}」換成了「${key.name}」！`);
    SFX.play('favorUp', .8, 'key-made');
    if (typeof showKeyToast === 'function') showKeyToast(key);
  }
  if (typeof backpackOpen !== 'undefined' && backpackOpen) renderBackpack();
}
// 拿到回憶鑰匙時，畫面中間跳出大大的鑰匙（「獲得了 ○○的鑰匙」）
function showKeyToast(key) {
  const box = document.getElementById('pickupToasts'); if (!box) return;
  const el = document.createElement('div');
  el.className = 'pickup-toast key-toast';
  el.innerHTML = `<img src="${key.image}" alt=""><span>獲得了 <b>${key.name}</b></span><small>可以打開記憶之門</small>`;
  box.appendChild(el);
  setTimeout(() => { el.classList.add('leaving'); setTimeout(() => el.remove(), 400); }, 3200);
}
// 頭上的「想吃」泡泡（在基地裡才顯示）
const requestImgCache = {};
function drawRequestBubbles(ctx) {
  if (!MAP_SAFE || !G || (typeof partyOn === 'function' && partyOn())) return;   // 慶功宴時大家是來吃飯的，不冒想吃零食的泡泡
  const now = performance.now() / 1000;
  for (const actor of [...(G.npcs || []), ...(G.towers || [])]) {
    const id = giftableId(actor), want = giftRequests[id];
    if (!want || giftLimitReached(id)) continue;
    const item = itemById(want); if (!item) continue;
    const img = requestImgCache[item.image] || (requestImgCache[item.image] = Object.assign(new Image(), { src: item.image }));
    // 放在頭的右上方（不要擋到名字和平常的對話泡泡）
    const x = actor.x + 30, y = actor.y - 44 + Math.sin(now * 2.4 + actor.x * .01) * 2, w = 28, h = 26;
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.strokeStyle = 'rgba(40,30,50,.85)'; ctx.lineWidth = 1.5;
    roundRect(x - w / 2, y - h, w, h, 8); ctx.fill(); ctx.stroke();
    // 往左下的小圓點（像想法泡泡，指向角色）
    for (const [ox, oy, r] of [[-12, 4, 3], [-17, 9, 2]]) { ctx.beginPath(); ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    if (img.complete && img.naturalWidth) { ctx.imageSmoothingEnabled = false; const k = Math.min(22 / img.naturalWidth, 22 / img.naturalHeight); ctx.drawImage(img, x - img.naturalWidth * k / 2, y - h / 2 - img.naturalHeight * k / 2, img.naturalWidth * k, img.naturalHeight * k); }
    ctx.restore();
  }
}
// 每次出勤（載入戰鬥地圖）後，回到基地時重新抽「今日想吃」（送禮冷卻照時間算，出勤不會重置）
function onGiftNewGame() {
  if (!MAP_SAFE) { requestsStale = true; return; }
  // 等這張地圖的角色都出現之後再抽（newGame 一開始就會呼叫這裡，那時角色還沒生出來）
  if (requestsStale) setTimeout(() => { if (MAP_SAFE && G && requestsStale) { generateRequests(); requestsStale = false; } }, 0);
}

document.getElementById('dialogueGift').addEventListener('click', openGiftPicker);
document.getElementById('giftPickerClose').addEventListener('click', () => closeGiftPicker());
giftPicker.addEventListener('click', e => {
  const tab = e.target.closest('[data-tab]'); if (tab) { switchGiftTab(tab.dataset.tab); return; }
  const cell = e.target.closest('[data-gift]'); if (cell) { giveGift(cell.dataset.gift); return; }
  const outfit = e.target.closest('[data-costume]'); if (outfit) { giveCostumeGift(outfit.dataset.costume); return; }
});
document.getElementById('dialogueFavor').addEventListener('animationend', e => e.currentTarget.classList.remove('pulse'));
// 鍵盤：禮物選單打開時，左右鍵選、上下鍵換分類、Enter 送出、Esc 關閉（不會關掉對話框）
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (giftPickerOpen) {
    e.stopImmediatePropagation();   // 不要讓對話框把這個按鍵當成「下一句」
    if (k === 'escape') { e.preventDefault(); closeGiftPicker(); return; }
    const cells = [...giftPicker.querySelectorAll('.gift-cell, #giftGoShop, #giftPickerClose')];
    const i = cells.indexOf(document.activeElement);
    const step = { arrowleft: -1, arrowright: 1 }[k];   // 一排橫向：左右鍵選
    const tabStep = { arrowup: -1, arrowdown: 1 }[k];   // 上下鍵：換分類
    if (tabStep) { e.preventDefault(); const t = GIFT_TABS.findIndex(x => x.id === giftTab); switchGiftTab(GIFT_TABS[(t + tabStep + GIFT_TABS.length) % GIFT_TABS.length].id); }
    else if (step) { e.preventDefault(); cells[Math.max(0, Math.min(cells.length - 1, (i < 0 ? 0 : i) + step))]?.focus(); }
    else if ((k === 'enter' || k === ' ') && document.activeElement?.closest('#giftPicker')) { e.preventDefault(); document.activeElement.click(); }
  }
});

// 開遊戲讀完存檔後：舊存檔的回憶碎片換成鑰匙
window.addEventListener('load', () => setTimeout(() => { try { if (typeof supplyInventory !== 'undefined') checkMemoryKeys(); } catch (e) {} }, 1500));
