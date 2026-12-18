/* ===== NPC 對話：對話框、打字效果、對話裡的選擇、特殊台詞、開啟／推進／關閉對話 =====
   架構整理階段 5 從 js/game.js 原封不動搬過來（內容沒改）。
   在 塔防原型.html 裡緊接在 js/game.js 後面（第 11 層開頭）：可以用到 game.js 的東西（例如畫布 cv）；
   game.js 和其他檔案在遊戲進行中才呼叫這裡的功能。 */

// ---- NPC 正式對話（靠近後按 Space／Enter）----
const dialogueBox = document.getElementById('dialogueBox');
const dialoguePortrait = document.getElementById('dialoguePortrait');
const dialogueName = document.getElementById('dialogueName');
const dialogueText = document.getElementById('dialogueText');
const dialogueNext = document.getElementById('dialogueNext');
let dialogueState = null;
// 對話框右邊的選項欄（送禮、推薦穿搭…）：有任何一個按鈕顯示時才出現，對話框跟著變寬
const dialogueOptions = dialogueBox.querySelector('.dialogue-options');
function updateDialogueOptions() {
  const shown = dialogueOptions ? [...dialogueOptions.children].filter(b => !b.classList.contains('hidden')).length : 0;
  dialogueBox.classList.toggle('has-options', shown > 0);
  if (dialogueOptions) dialogueOptions.classList.toggle('two-col', shown >= 4);   // 選項有 4 個以上（例如隊友的送禮／穿搭／資訊／吃飯、諾亞）：分成左右兩排，4 個就是上下各兩顆（css/style.css 的 .dialogue-options.two-col）
}
// 把右邊選項欄的按鈕全部收起來（回憶劇情借用這個對話框時用：不然上一個說話的人的送禮、開發工坊…按鈕會留在劇情裡）
function hideDialogueOptions() {
  if (!dialogueOptions) return;
  for (const b of dialogueOptions.children) b.classList.add('hidden');
  updateDialogueOptions();
}
if (dialogueOptions) new MutationObserver(updateDialogueOptions).observe(dialogueOptions, { subtree: true, attributes: true, attributeFilter: ['class'] });
let dialogueTypeTimer = null;

function dialogueKey(actor) { return actor.kind === 'tower' ? actor.type : actor.id; }
function dialogueProfile(actor) {
  return actor.kind === 'tower' ? TYPES[actor.type] : WANDERERS.find(profile => profile.id === actor.id) || CHARACTERS[actor.id];   // CHARACTERS：艾德林帶隊時在基地的溫特
}
function interactionNearPlayer() {
  const p = G && G.player; if (!p || p.sitting) return null;
  let best = null, bestDistance = NPC_TALK.radius * (equipTalkReach());   // 無線電：戰鬥中疏導距離變遠
  const actors = [...(G.npcs || []), ...(G.towers || [])];
  for (const actor of actors) {
    if (actor.kind === 'tower' && (actor.hp <= 0 || actor.eatenBy)) continue;   // 被虱目魚小子吃掉的不能互動
    const distance = Math.hypot(actor.x - p.x, actor.y - p.y);
    if (distance < bestDistance) { best = actor; bestDistance = distance; }
  }
  return best;
}
// 附近有暴走（或汙染 70 以上快暴走）的哨兵：疏導優先，不會被營地、門、商店之類的互動搶走
function urgentSootheTarget() {
  const p = G && G.player; if (!p || p.sitting || MAP_SAFE) return null;
  const warnAt = typeof BERSERK_FX !== 'undefined' ? BERSERK_FX.warnAt : 70;
  let best = null, bestDistance = NPC_TALK.radius * (equipTalkReach());
  for (const t of G.towers || []) {
    if (t.hp <= 0 || !(t.berserk || (t.taint || 0) >= warnAt)) continue;
    const distance = Math.hypot(t.x - p.x, t.y - p.y);
    if (distance < bestDistance) { best = t; bestDistance = distance; }
  }
  return best;
}
function faceEachOther(actor) {
  const p = G.player, dx = actor.x - p.x, dy = actor.y - p.y;
  const actorDir = actor.dir;
  if (Math.abs(dx) >= Math.abs(dy)) { p.dir = dx < 0 ? 'left' : 'right'; actor.dir = dx < 0 ? 'right' : 'left'; }
  else { p.dir = dy < 0 ? 'back' : 'front'; actor.dir = dy < 0 ? 'front' : 'back'; }
  if (actor.sitting) actor.dir = actorDir;   // 坐著／躺著的人不轉身
  p.moving = false; p.anim = 0; actor.moving = false; actor.anim = 0;
}
// ---- 對話裡的選擇（例如艾德林問「要聽支線指令嗎？」）----
// 台詞寫成 { text, choices: [{ label, pick, kind }] }（kind 可不寫：main＝黃色任務板圖案、side＝綠色）：這句打完字後，「下一句」換成幾顆選擇按鈕，按了執行 pick。
// 鍵盤：←→／↑↓ 換選項，Space／Enter 確定；點畫面空白處不會選（js/dialogue-click.js），免得不小心選到。
const dialogueActions = dialogueBox.querySelector('.dialogue-actions');
let dialogueChoiceEl = null;
const dialogueChoicesOf = () => { const l = dialogueState && dialogueState.lines[dialogueState.index]; return l && typeof l === 'object' && Array.isArray(l.choices) && l.choices.length ? l.choices : null; };
function clearDialogueChoices() {
  if (dialogueChoiceEl) dialogueChoiceEl.remove();
  dialogueChoiceEl = null; dialogueNext.classList.remove('hidden');
  if (dialogueState) dialogueState.choosing = false;
}
function showDialogueChoices(choices) {
  clearDialogueChoices();
  dialogueState.choosing = true; dialogueState.choiceSel = 0;
  dialogueChoiceEl = document.createElement('div'); dialogueChoiceEl.className = 'dialogue-choices';
  choices.forEach((c, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = c.label;
    b.className = 'dialogue-choice' + (c.kind ? ' ' + c.kind : '') + (i === 0 ? ' sel' : '');   // kind：main 主線（黃）／side 支線（綠）
    b.addEventListener('click', () => pickDialogueChoice(i));
    b.addEventListener('mouseenter', () => markDialogueChoice(i));
    dialogueChoiceEl.appendChild(b);
  });
  dialogueNext.classList.add('hidden');
  dialogueActions.insertBefore(dialogueChoiceEl, dialogueNext);
}
function markDialogueChoice(i) {
  if (!dialogueState || !dialogueChoiceEl) return;
  const n = dialogueChoiceEl.children.length; dialogueState.choiceSel = (i + n) % n;
  [...dialogueChoiceEl.children].forEach((b, j) => b.classList.toggle('sel', j === dialogueState.choiceSel));
}
function pickDialogueChoice(i) {
  const choices = dialogueChoicesOf(); if (!choices || !choices[i]) return;
  clearDialogueChoices(); sfx('button');
  if (typeof choices[i].pick === 'function') choices[i].pick(); else closeDialogue(true);
}
function renderDialogueLine() {
  if (!dialogueState) return;
  clearDialogueChoices();
  const { actor, lines, index } = dialogueState, profile = actor ? (dialogueProfile(actor) || { name: '？？？' }) : { name: dialogueState.name || '' };
  const line = lines[index], text = typeof line === 'string' ? line : line.text;
  dialogueName.textContent = typeof line === 'object' && line.speaker ? line.speaker : profile.name;
  dialogueBox.classList.toggle('no-portrait', line.speaker === '系統' || !!dialogueState.noPortrait);   // 系統說明、沒有給圖的對話框：不顯示頭像，對話框高度跟角色說話時一樣（css/style.css）
  dialogueText.classList.remove('line-in'); void dialogueText.offsetWidth; dialogueText.classList.add('line-in');
  startDialogueTyping(text || '……');
}
function setDialogueNextLabel(label) {
  dialogueNext.lastChild.textContent = ' ' + label;
}
function clearDialogueTypeTimer() {
  if (dialogueTypeTimer != null) clearTimeout(dialogueTypeTimer);
  dialogueTypeTimer = null;
}
function finishDialogueTyping() {
  if (!dialogueState || !dialogueState.typing) return false;
  clearDialogueTypeTimer();
  dialogueState.typing = false;
  dialogueText.textContent = dialogueState.fullText;
  dialogueText.classList.remove('typing');
  dialogueShowNote();
  setDialogueNextLabel(dialogueState.index >= dialogueState.lines.length - 1 ? '結束' : '下一句');
  const choices = dialogueChoicesOf(); if (choices) showDialogueChoices(choices);   // 這句有選擇：打完字換成選擇按鈕
  return true;
}
// 這句的補充小字（對話的 note，例：好感度升級時的「一起出勤時：…」）：打完字才出現，接在對話下面、字小一號，每一項不會斷在中間（css/style.css 的 .dialogue-note）
function dialogueShowNote() {
  const line = dialogueState && dialogueState.lines[dialogueState.index], note = line && typeof line === 'object' && line.note;
  if (!note) return;
  dialogueText.classList.add('has-note');
  const el = document.createElement('span'); el.className = 'dialogue-note';
  for (const part of String(note).split('　')) { const b = document.createElement('span'); b.textContent = part; el.appendChild(b); }
  dialogueText.appendChild(el);
}
function startDialogueTyping(text) {
  clearDialogueTypeTimer();
  const chars = Array.from(text), speed = Math.max(5, Number(NPC_TALK.typeSpeed) || 24);
  dialogueState.fullText = text; dialogueState.typing = true;
  dialogueText.textContent = ''; dialogueText.classList.add('typing'); dialogueText.classList.toggle('has-note', !!(dialogueState.lines[dialogueState.index] || {}).note);   // 有補充小字：先把位置留好，打完字小字出現時對話框不會跳 setDialogueNextLabel('快速顯示');
  let index = 0;
  const typeNext = () => {
    if (!dialogueState || !dialogueState.typing) return;
    dialogueText.textContent += chars[index++] || '';
    if (index >= chars.length) { finishDialogueTyping(); return; }
    dialogueTypeTimer = setTimeout(typeNext, speed);
  };
  typeNext();
}
// 有填「第一次見面」「平常說話」「偶爾閒聊」的角色（data/dialogues.js）：第一次依序說完自我介紹，之後每次隨機說一句
const TALK_SEEN_KEY = 'tudrc_talk_seen_v1', TALK_CHAT_CHANCE = .25;
function specialTalkLines(actor) {
  const d = typeof DIALOGUES !== 'undefined' && DIALOGUES.characters?.[dialogueKey(actor)];
  if (!d) return null;
  const first = d.firstTalk || [], chat = d.chat || [];
  const talk = typeof favorTalkPool === 'function' ? favorTalkPool(d, dialogueKey(actor)) : (d.talk || []);   // 平常說話照好感度分三階段（js/favor-bonus.js）
  if (!first.length && !talk.length && !chat.length) return null;
  let seen = {}; try { seen = JSON.parse(localStorage.getItem(TALK_SEEN_KEY) || '{}') || {}; } catch (_) {}
  const id = dialogueKey(actor);
  if (first.length && !seen[id]) { seen[id] = 1; try { localStorage.setItem(TALK_SEEN_KEY, JSON.stringify(seen)); } catch (_) {} return first.slice(); }
  const pool = roomLines(id, 'talk') || (Math.random() < TALK_CHAT_CHANCE ? chat : talk);   // 在溫特辦公室、寢室的雷德：只說那個房間專屬的（js/dialogue-data.js 的 ROOM_LINE_KEYS）；其他時候四次有一次說「偶爾閒聊」；抽到的那一格沒填就不說話（不借用另一格）
  return pool.length ? [pool[Math.floor(Math.random() * pool.length)]] : null;
}
// 找他說話用哪一格（各用各的，沒填就不說話，不借用別格）：
// 通訊員有新任務要報告 →「報告任務」；有填「第一次見面／平常說話／偶爾閒聊」的角色 → 只用這幾格；其他：「找他說話（基地）」。
// 戰鬥中的隊員不能對話（10/22 拿掉「找他說話（出勤中）」）
const talkKeyOf = () => 'npc';
const hasSpecialTalk = actor => ['firstTalk', 'talk', 'chat'].some(k => (dialogueLines(dialogueKey(actor), k) || []).length);
const fieldTalkBlocked = actor => !MAP_SAFE && (actor.kind === 'tower' || actor.id === 'ball');
function canTalk(actor) {   // 有沒有可以說的台詞（沒有就不顯示「與○○對話」、選單也沒有「對話」）
  if (!actor || fieldTalkBlocked(actor)) return false;   // 戰鬥中的隊員與球球不對話；保留疏導、急救與跟隨指令。
  if (missionBriefReady(actor)) return true;
  if (greetReady(actor)) return true;   // 跑來打招呼、等溫特說話（js/favor-reach.js）：沒台詞也能打開對話框拿小禮物
  if (mealInviteOffered(actor)) return true;   // 基地裡可以邀請一起去吃飯：沒台詞也能打開對話框選「一起去吃飯」（js/meal-invite.js）
  return hasSpecialTalk(actor) || (dialogueLines(dialogueKey(actor), talkKeyOf(actor)) || []).length > 0;
}
function openDialogue(actor) {
  if (!actor || dialogueState || fieldTalkBlocked(actor)) return;
  if (actor.berserk) { flash('無法對話', actor.x, actor.y - 32, '#ff8f8f'); sfx('error'); return; }
  // 住院中的隊員（躺在醫院病床上休養）：不能聊天，只告訴玩家還要幾分鐘出院（js/vitals.js）
  // 通訊員也一樣：他住院時改由諾亞代為報告任務（js/missions.js 的 isBriefStandIn）
  if (actor.kind === 'tower' && isHospitalized(actor.type)) { openHospitalDialogue(actor); return; }
  const key = dialogueKey(actor), profile = dialogueProfile(actor);
  // 跑來送小禮物的人（js/favor-reach.js 的 onDialogueOpenedGreet）：這次只送禮，不抽平常的台詞／任務報告（第一次見面的介紹、任務報告不會被用掉，下次找他說話照常）
  let lines = greetReady(actor) ? ['……'] : (missionDialogueLines(actor))   // 通訊員有新任務要報告（js/missions.js）
    || (hasSpecialTalk(actor) ? specialTalkLines(actor) : [pickDialogueLine(key, talkKeyOf(actor))].filter(Boolean));   // 第一次見面／平常說話／偶爾閒聊（例如塔納），或「找他說話（基地）」：每次隨機抽一句
  if ((!lines || !lines.length) && (mealInviteOffered(actor) || greetReady(actor))) lines = ['……'];   // 沒台詞、但可以邀請吃飯：照樣打開對話框（說「……」），右邊有「一起去吃飯」
  if (!lines || !lines.length) return;   // 這一格沒填：不說話
  achieveRemember('talked', key, 'talkedAll');   // 成就：跟每一位角色說過話
  if (key === 'ball' && typeof addStat === 'function') addStat('ballInteracts');   // 成就：跟球球互動（說話）
  dialogueState = { actor, lines, index: 0 };
  actor.target = null; actor.say = null; actor.sayWait = 2;
  MOVE_KEYS.forEach(key => { keys[key] = false; });
  faceEachOther(actor);
  closeSentryMenu(); closeGroundMenu(); closeBuildMenu();
  const set = actor.kind === 'tower' ? sentrySprites[actor.type] : wandererSprites[actor.id];
  const portrait = set && set.front && set.front[0];
  dialoguePortrait.src = portrait ? portrait.src : '';
  dialoguePortrait.alt = profile ? profile.name : 'NPC';
  dialoguePortrait.parentElement.dataset.char = actor.kind === 'tower' ? actor.type : actor.id;   // 個別角色的頭像裁切（css/style.css，例如球球）
  applyPortraitBust(dialogueKey(actor));   // 有胸像立繪的角色：換成胸像（只在應變中心，js/portrait-bust.js）
  dialogueBox.classList.remove('hidden');
  renderDialogueLine(); sfx('menu');
  onDialogueOpened(actor);
  onDialogueOpenedPractice(actor);   // 塔納：開始訓練按鈕（js/practice.js）
  onDialogueOpenedWorkshop(actor);   // 諾亞：開發工坊按鈕（js/equipment.js）   // 好感度、送禮按鈕（js/gifts.js）
  onDialogueOpenedOutfit(actor);   // 隊友：推薦穿搭按鈕（js/costumes.js）
  onDialogueOpenedGear(actor);   // 隊友：隊員資訊按鈕（js/squad-page.js）
  onDialogueOpenedVitals(actor);   // 受傷的隊員：去醫院休息；疏導室的亞許：請亞許疏導（js/vitals.js）
  onDialogueOpenedMealInvite(actor);   // 基地裡：一起去吃飯（js/meal-invite.js）
  onDialogueOpenedBallPlay(actor);   // 基地裡的球球：丟球遊戲／不玩了（js/ball-play.js）
  onDialogueOpenedGreet(actor);   // 跑來打招呼的人：先給小禮物（js/favor-reach.js）
}
// 住院中的隊員：打開對話框，他在睡覺，先說一句（對話編輯器「住院中找他說話（睡覺）」talkHospital，隨機一句；沒填就不說），
// 下一句由系統說還要幾分鐘出院；沒有送禮、穿搭等按鈕
function openHospitalDialogue(actor) {
  const profile = dialogueProfile(actor) || { name: '隊員' }, set = sentrySprites[actor.type];
  // 躺在病床上睡覺：頭像用正面閉眼那張（跟地圖上躺床的樣子一樣，pickCharacterFrame）；還在醫院走動等空床的照舊張眼
  const shut = actor.sitting && actor.sitting.bed && set && set.blink && set.blink[2];
  const portrait = shut && shut.complete && shut.naturalWidth ? shut : set && set.front && set.front[0];
  openTextDialogue({ name: profile.name, image: portrait ? portrait.src : '', kind: actor.type,   // kind＝角色 id：頭像照一般對話的方式裁切
    lines: [pickDialogueLine(actor.type, 'talkHospital'),
      { speaker: '系統', text: profile.name + '正在住院休養，還需要 ' + hospitalMinutesLeft(actor.type) + ' 分鐘出院。' }].filter(Boolean) });
}
// 不是跟角色說話的對話框（海報、告示…）：name＝名稱欄、image＝左邊的圖（不給＝不顯示頭像框）、lines＝一句一句的文字
function openTextDialogue({ name, image, lines, kind = 'text' }) {
  if (dialogueState) return;
  dialogueState = { actor: null, name, noPortrait: !image, lines: lines && lines.length ? lines : ['……'], index: 0 };
  MOVE_KEYS.forEach(key => { keys[key] = false; });
  closeSentryMenu(); closeGroundMenu(); closeBuildMenu();
  stopPortraitBust();   // 海報、住院…：用一般的頭像框
  dialoguePortrait.src = image || ''; dialoguePortrait.alt = name || '';
  dialoguePortrait.parentElement.dataset.char = kind;   // css：整張圖縮進框裡（不是裁半身像）
  document.querySelectorAll('.dialogue-ws').forEach(b => b.classList.add('hidden'));   // 諾亞的開發工坊四個選項（js/equipment.js）
  for (const id of ['dialogueGift', 'dialogueWorkshop', 'dialoguePractice', 'dialogueOutfit', 'dialogueGear', 'dialogueHospital', 'dialogueAshSoothe', 'dialogueMealInvite', 'dialogueBallPlay']) document.getElementById(id)?.classList.add('hidden');
  document.getElementById('dialogueFavor')?.classList.add('hidden');
  dialogueBox.classList.remove('hidden');
  renderDialogueLine(); sfx('menu');
}
function advanceDialogue() {
  if (!dialogueState) return;
  if (finishDialogueTyping()) { sfx('blip'); return; }
  if (dialogueState.choosing) { pickDialogueChoice(dialogueState.choiceSel || 0); return; }   // 有選擇：Space／Enter＝選目前選到的
  if (dialogueState.index >= dialogueState.lines.length - 1) { closeDialogue(); return; }
  dialogueState.index++; renderDialogueLine(); sfx('blip');
}
function closeDialogue(silent = false) {
  dialogueBox.classList.remove('no-portrait');
  clearDialogueTypeTimer();
  if (!dialogueState) { dialogueBox.classList.add('hidden'); return; }
  const actor = dialogueState.actor;
  if (actor) actor.waitT = 0.6;
  clearDialogueChoices();
  dialogueState = null; dialogueText.classList.remove('typing'); dialogueBox.classList.add('hidden');
  stopPortraitBust();   // 停掉胸像的眨眼（js/portrait-bust.js）
  onDialogueClosed();
  afterLeaderBrief(actor);   // 溫特對艾德林報告完：換回操作溫特（js/missions.js）
  taskCardFlush();   // 剛接了主線任務／支線指令：右邊跳資訊卡（js/task-card.js）
  if (!silent) sfx('switch');
}
dialogueNext.addEventListener('click', advanceDialogue);
document.getElementById('dialogueClose').addEventListener('click', () => closeDialogue());
