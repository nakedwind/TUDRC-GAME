// ============================================================
//  任務流程（作戰桌）
//  ・打贏戰鬥地圖 →「返回應變中心」→ 亞許來報告下一個任務 → 到作戰桌選區域出擊。
//  ・區域、台詞、作戰桌位置都在 data/missions.js。進度存在瀏覽器（localStorage）。
// ============================================================
const MISSION_STORE = 'tudrc_missions_v1';
const missionState = { cleared: [], briefed: [], reached: [], bossBounty: [], fundedMaps: [], zonePaid: [], bossDown: [], zoneReward: [], opened: [], passedBy: [] };   // passedBy：舊存檔補算成「已控制」的區域（見下面 missionCleared）   // opened：改規則前就開放的區域（舊存檔保留，見下面 missionOpen）   // zoneReward：控制了、還沒領的區域控制獎勵（控制幾次就有幾筆；'all'＝最後一區（台北車站大廳）的過關獎勵），回應變中心由通訊員發放   // bossDown：打倒過的 BOSS（例如人面蝶后打倒後，B56 不再出現預兆影子）   // zonePaid：領過控制獎勵的區域（'all'＝最後一區的過關獎勵；獎勵每次都給）   // 已控制的區域、亞許已經報告過的任務、進去過的區域、討伐了還沒領特別獎金的 BOSS（打倒幾次就有幾筆）、給過作戰經費的非任務戰鬥地圖
let missionPassedMigrate = false;   // 舊存檔還沒有 passedBy：等 MISSIONS 準備好後補算一次（下面 missionCleared 那段）
let missionOpenedMigrate = false;   // 舊存檔還沒有 opened：等 MISSIONS 準備好後，把照舊規則已經開放的區域記進去（下面 missionOpen 那段）
try { const saved = JSON.parse(localStorage.getItem(MISSION_STORE) || '{}'); for (const k of ['cleared', 'briefed', 'reached', 'bossBounty', 'fundedMaps', 'zonePaid', 'bossDown', 'zoneReward', 'opened', 'passedBy']) if (Array.isArray(saved[k])) missionState[k] = saved[k].filter(id => typeof id === 'string'); missionOpenedMigrate = !Array.isArray(saved.opened); missionPassedMigrate = !Array.isArray(saved.passedBy); } catch (_) {}
function saveMissions() { try { localStorage.setItem(MISSION_STORE, JSON.stringify(missionState)); } catch (_) {} }
// 打倒過的 BOSS：一般模式記進存檔；測試模式只記到重新整理頁面為止（不改到存檔）
const bossDownTest = new Set();
function recordBossDown(id) {
  if (window.TEST_MODE) { bossDownTest.add(id); return; }
  if (!missionState.bossDown.includes(id)) { missionState.bossDown.push(id); saveMissions(); }
}
const bossDownBefore = id => bossDownTest.has(id) || missionState.bossDown.includes(id);

const missionById = id => MISSIONS.find(m => m.id === id) || null;
// 地圖 id 不分大小寫（存過的地圖可能是 y1、資料裡寫 Y1）
const sameMapId = (a, b) => !!a && !!b && String(a).toLowerCase() === String(b).toLowerCase();
const mapIndexOf = id => mapList().findIndex(m => m && sameMapId(m.id, id));
const missionOfMap = mapId => MISSIONS.find(m => sameMapId(m.map, mapId)) || null;
// 這一區控制了沒：只看真的打過的。以前「後面的區域控制了，前面的也算」，但現在可以繞路
//   （例如從 W118 搭捷運到 R89），沒打過的 Z62 也會被算成已控制，所以拿掉了（2026-12-17）
const missionCleared = m => missionState.cleared.includes(m.id);
// 舊存檔：照以前的算法已經顯示「已控制」的區域，補記一次成真的控制，進度才不會倒退
//   （從後面的區域往前推；「前面只有一區」的才算，例如池核前面有兩條路就不推）
if (missionPassedMigrate) {
  const passed = m => missionState.cleared.includes(m.id) || MISSIONS.some(x => x.after.length === 1 && x.after[0] === m.id && passed(x));
  missionState.passedBy = MISSIONS.filter(m => !missionState.cleared.includes(m.id) && passed(m)).map(m => m.id);
  missionState.cleared.push(...missionState.passedBy);
  saveMissions();
}
// 開放了沒：已經進去過（戰敗回來才能再出發、或從捷運搭過去），或前面連過來的區域「任一個」打通了
//   打通＝前一區有封鎖的捷運入口通往這一區的話，要用異質鑰匙「解封入口」才算（打破全部核心只算控制，不會自動開放下一區，
//   不然異質鑰匙就沒用了；判斷在 js/mrt-locks.js 的 mrtGateOpenTo）；前一區沒有這種入口，照舊：控制了就開放
//   locked: true＝路線圖上單獨的點，還沒決定怎麼解鎖；after 是空的＝一開始就開放（新手區）
//   opened＝改成這個規則之前就已經開放的區域（舊存檔不會倒退回鎖住）
//   測試模式（開始畫面的 🧪）：全部區域都算開放，方便直接測任何一張地圖
const missionPathOpen = (a, m) => {
  const gate = typeof mrtGateOpenTo === 'function' && a.map && m.map ? mrtGateOpenTo(a.map, m.map) : null;
  return gate === null ? missionCleared(a) : gate;
};
const missionOpen = m => !!window.TEST_MODE || missionState.reached.includes(m.id) || missionState.opened.includes(m.id) ||
  (!m.locked && m.map && typeof mrtAnyGateOpenTo === 'function' && mrtAnyGateOpenTo(m.map)) ||
  (!m.locked && (!m.after.length || m.after.some(id => { const a = missionById(id); return a ? missionPathOpen(a, m) : missionCleared({ id }); })));
// 還沒開放、而且是被前一區「還封著的捷運入口」擋住的區域：回傳前一區（前一區要控制過或進去過才算，提示才有意義）
const missionSealedBy = m => {
  if (m.locked || !m.map || missionOpen(m) || typeof mrtGateOpenTo !== 'function') return null;
  return m.after.map(missionById).find(a => a && a.map && (missionCleared(a) || missionState.reached.includes(a.id)) && mrtGateOpenTo(a.map, m.map) === false) || null;
};
// 下一步要去解封入口的那一區（沒有可以出擊的新區域時，左上角「目前任務」、作戰桌記號用）
const missionSealedHint = () => MISSIONS.map(missionSealedBy).find(Boolean) || null;
// 舊存檔：照舊規則（前一區控制了就開放）已經開放的區域記進 opened，之後一直開著
if (missionOpenedMigrate) {
  missionState.opened = MISSIONS.filter(m => !m.locked && m.after.length && m.after.some(id => missionCleared(missionById(id) || { id }))).map(m => m.id);
  saveMissions();
}
// 顯示用的名字：hidden 的區域鎖著時顯示「？？？」
const missionName = m => m.hidden && missionStatus(m) === 'locked' ? '？？？' : m.name;
// 進入戰鬥（game.js 的 begin 呼叫）：開始畫面的地圖選單可以跳過前面的區域直接進來，記下來之後作戰桌才選得到
function markMissionMapReached(mapId) {
  const m = missionOfMap(mapId);
  if (!m) {   // 不是任務的戰鬥地圖（測試地圖 y1 等）：一樣記下來，經費只給一次；訓練室是基地變的，經費另外算（js/practice.js）
    if (MAP_SAFE || (typeof practiceOn === 'function' && practiceOn()) || missionState.fundedMaps.some(id => sameMapId(id, mapId))) return;
    missionState.fundedMaps.push(mapId); saveMissions(); return;
  }
  if (missionState.reached.includes(m.id)) return;
  missionState.reached.push(m.id); saveMissions();
}
// 這張地圖的作戰經費給過了沒（進去過、或已經控制）：每張戰鬥地圖只給一次，重新部署、再次出擊、重新整理後再進去都不會再給
const missionMoneyGiven = mapId => { const m = missionOfMap(mapId); return m ? missionState.reached.includes(m.id) || missionCleared(m) : missionState.fundedMaps.some(id => sameMapId(id, mapId)); };
// 不用打贏也算控制（例如新手區：看完救援劇情離開，js/story-triggers.js 呼叫）
function markMissionMapCleared(mapId) {
  const m = missionOfMap(mapId); if (!m || missionState.cleared.includes(m.id)) return;
  missionState.cleared.push(m.id); saveMissions();
  checkAchievements('allControlled');   // 這一區是最後一個沒控制的：解鎖「全部地圖控制成功」
  const got = payZoneRewards(m);   // 區域控制獎勵；這裡只有第一次會跑到（劇情只看一次）
  if (got.length) systemNotice('🏅 ' + got.join('　'));
}

// ---- 慶功宴的士氣補助：每次辦都有（金額在 data/rewards.js 的 party）。測試模式不發。----
const partyFundReady = () => !window.TEST_MODE;

// ---- 區域控制獎勵、全區控制獎勵（金額在 data/rewards.js，「🏅 獎勵編輯器」改）----
// 每次「徹底控制」（核心全破＋異質體全部清光）都給，只打破核心不給；重新出擊再徹底控制一次可以再領；全區控制獎勵只給一次。
// 新手區例外：看完救援劇情離開就算（markMissionMapCleared）。
// 控制當下只記下來（missionState.zoneReward），回應變中心時由通訊員（艾德林）一筆一筆問、按「領取獎勵」才存進錢包（briefAskLine）
// 回傳要顯示在結算畫面的文字（沒有獎勵＝空陣列）；測試模式不給
const rewardText = (money, crystals) => [money > 0 ? '經費 +$' + money.toLocaleString() : '', crystals > 0 ? '異質碎片 +' + crystals : ''].filter(Boolean).join('、');
function payReward(r) {
  const money = Math.max(0, Math.floor(Number(r && r.money) || 0)), crystals = Math.max(0, Math.floor(Number(r && r.crystals) || 0));
  if (money > 0 && typeof G !== 'undefined' && G) { G.money = (G.money || 0) + money; if (MAP_SAFE && typeof walletSet === 'function') walletSet(G.money); }
  if (crystals > 0 && typeof earnCrystals === 'function') earnCrystals(crystals);
  if (money > 0 || crystals > 0) { if (typeof updateHUD === 'function') updateHUD(); return rewardText(money, crystals); }
  return '';
}
// 難度：獎金的經費、碎片乘上「BOSS 獎金／區域獎勵」倍率（怪物編輯器 🎚️ 難度）
const bountyByDifficulty = r => { const mul = typeof difficultyOf === 'function' ? difficultyOf('bossBounty') : 1; return r ? { ...r, money: Math.round((Number(r.money) || 0) * mul), crystals: Math.round((Number(r.crystals) || 0) * mul) } : r; };
const zoneRewardOf = id => id === 'all' ? (REWARDS_DATA.allZones || {}) : ((REWARDS_DATA.zones || {})[id] || {});
const hasReward = r => (Number(r && r.money) || 0) > 0 || (Number(r && r.crystals) || 0) > 0;
const laterBy = () => '（回應變中心由' + brieferName() + '發放）';
function payZoneRewards(m) {
  if (window.TEST_MODE || typeof REWARDS_DATA === 'undefined' || !m) return [];
  if (m.id === finalZoneId()) return [];   // 最後一區（台北車站大廳）只有過關獎勵，打完時由 payFinalZoneReward 給
  const out = [];
  if (!missionState.zonePaid.includes(m.id)) missionState.zonePaid.push(m.id);   // 控制過的區域（只是紀錄，不會擋下次再領）
  const r = bountyByDifficulty(zoneRewardOf(m.id));
  if (hasReward(r)) { missionState.zoneReward.push(m.id); out.push('控制獎勵：' + rewardText(r.money, r.crystals) + laterBy()); }
  saveMissions();
  return out;
}
// 最後一區的過關獎勵（data/rewards.js 的 allZones，🏅 獎勵編輯器改）：這一區只有這一個獎勵，
// 每次打完（搭列車逃出去）都給固定的金額，不看難度、不用先控制其他區域
const finalZoneId = () => { const a = (typeof REWARDS_DATA !== 'undefined' && REWARDS_DATA.allZones) || {}; return a.zone || a.againZone || 'deep'; };
function payFinalZoneReward(m) {
  if (window.TEST_MODE || typeof REWARDS_DATA === 'undefined' || !m || m.id !== finalZoneId()) return [];
  if (!missionState.zonePaid.includes(m.id)) missionState.zonePaid.push(m.id);
  const a = zoneRewardOf('all');
  if (!hasReward(a)) return [];
  missionState.zoneReward.push('all'); saveMissions();
  return [m.name + '過關獎勵：' + rewardText(Number(a.money) || 0, Number(a.crystals) || 0) + laterBy()];
}
// 還沒領的區域控制獎勵：同一區控制好幾次，金額加起來、台詞只說一次（金額照發放當下 data/rewards.js 的數字 × 難度倍率）
const zoneRewardsPending = () => (window.TEST_MODE || typeof REWARDS_DATA === 'undefined') ? [] : [...new Set(missionState.zoneReward)].map(id => {
  const n = missionState.zoneReward.filter(x => x === id).length, r = zoneRewardOf(id);
  const sum = { money: (Number(r.money) || 0) * n, crystals: (Number(r.crystals) || 0) * n };
  return { id, name: id === 'all' ? ((missionById(finalZoneId()) || {}).name || '最後一區') : ((missionById(id) || {}).name || id), ...(id === 'all' ? sum : bountyByDifficulty(sum)) };   // 最後一區的過關獎勵是固定金額，不乘難度
}).filter(hasReward);
function missionStatus(m) {
  if (missionCleared(m)) return 'cleared';
  if (!missionOpen(m)) return 'locked';
  return m.map ? 'available' : 'soon';   // soon＝輪到它了，但地圖還沒做好
}
// 只能搭捷運去的區域（data/missions.js 的 metroOnly）：作戰桌不能直接出擊，要到 R89 搭捷運
// 測試模式不用搭捷運：作戰桌可以直接出擊
const metroLocked = m => !!m.metroOnly && !window.TEST_MODE;
const metroRideHint = () => '從' + ((missionById('r89') || {}).name || 'R89區捷運站') + '搭捷運前往';
// 下一個要打的任務（還沒控制、已開放的第一個）
const nextMission = () => MISSIONS.find(m => !missionCleared(m) && missionOpen(m)) || null;
// 通訊員（艾德林，data/missions.js 的 MISSION_BASE.briefer）有沒有新任務要報告
// 兵分兩路：艾德林帶隊回來（玩家操作艾德林）時改由溫特報告（data/missions.js 的 SQUADS.eldrin.briefer）
const brieferId = () => (typeof currentSquad === 'function' && SQUADS[currentSquad()].briefer) || MISSION_BASE.briefer;
const briefLines = m => (typeof dialogueLines === 'function' && dialogueLines(brieferId(), 'brief_' + m.id)) || [];   // 對話編輯器裡的「報告任務」
const briefPending = () => { const m = nextMission(); return m && !missionState.briefed.includes(m.id) && briefLines(m).length ? m : null; };   // 沒填報告台詞的任務：不用報告
// 通訊員可能是場景 NPC（用 id）或隊員（用 type，例如艾德林）
const actorId = actor => actor.kind === 'tower' ? actor.type : actor.id;
const onBaseMap = () => MAP_SAFE && MAP && sameMapId(MAP.id, MISSION_BASE.map);
const brieferName = () => CHARACTERS[brieferId()]?.name || TYPES[brieferId()]?.name || '通訊員';
// 通訊員住院中（住院的隊員不能對話，js/vitals.js）：改由諾亞（BRIEF_STAND_IN）代為報告，台詞照用通訊員的「報告任務」
//   諾亞不在應變中心（MISSION_BASE.map）或也倒下了，才改由應變中心裡的其他人代報（球球這種不是人的不算），免得任務卡住
const BRIEF_STAND_IN = 'noah';
const BRIEF_STAND_IN_EXCLUDE = ['ball'];
const brieferHospitalized = () => typeof isHospitalized === 'function' && isHospitalized(brieferId());
const standInOk = actor => !!actor && !actor.dead && !(actor.hp <= 0) && !(typeof isHospitalized === 'function' && isHospitalized(actorId(actor)))
  && !BRIEF_STAND_IN_EXCLUDE.includes(actorId(actor)) && actorId(actor) !== brieferId() && !!(CHARACTERS[actorId(actor)] || TYPES[actorId(actor)]);
const standInMainHere = () => !!G && [...(G.npcs || []), ...(G.towers || [])].some(a => actorId(a) === BRIEF_STAND_IN && standInOk(a));   // 諾亞在應變中心、可以說話
const isBriefStandIn = actor => brieferHospitalized() && onBaseMap() && standInOk(actor)
  && (standInMainHere() ? actorId(actor) === BRIEF_STAND_IN : true);
const standInName = () => onBaseMap() && !standInMainHere() ? '應變中心的其他人' : (CHARACTERS[BRIEF_STAND_IN]?.name || '諾亞');   // 左上角「目前任務」用：不在應變中心時一律寫諾亞
const isBriefer = actor => !!actor && (actorId(actor) === brieferId() || isBriefStandIn(actor));
// ---- BOSS 特別獎金（名單、經費、異質碎片在 data/rewards.js 的 BOSS_BOUNTIES，「🏅 獎勵編輯器」改）----
// 打倒就記下來（combat-feel.js 的 onEnemyDeath 呼叫），之後戰敗撤退也算數；測試模式、不是任務的地圖（測試地圖 y1）不算
function recordBossBounty(e) {
  const b = BOSS_BOUNTIES.find(x => e[x.flag]);
  if (!b || !(b.money > 0 || b.crystals > 0) || window.TEST_MODE || !missionOfMap(MAP && MAP.id)) return;   // 經費、碎片都是 0：沒有獎金
  missionState.bossBounty.push(b.id); saveMissions();
}
// 還沒領的獎金：同一隻打倒好幾次，金額加起來、台詞只說一次
const bossBountiesPending = () => window.TEST_MODE ? [] : BOSS_BOUNTIES.filter(b => missionState.bossBounty.includes(b.id))
  .map(b => { const n = missionState.bossBounty.filter(id => id === b.id).length; return { ...b, ...bountyByDifficulty({ money: (b.money || 0) * n, crystals: (b.crystals || 0) * n }) }; })   // × 難度的獎金倍率
  .filter(b => b.money > 0 || b.crystals > 0);
// 有獎金要發（BOSS 特別獎金或區域控制獎勵）：基地裡才入帳（戰鬥地圖的錢是作戰經費，劇情地圖不動錢包）
const bossBountyReady = () => MAP_SAFE && !MAP_STORY && (bossBountiesPending().length > 0 || zoneRewardsPending().length > 0);
// 通訊員報告一筆獎金（BOSS 特別獎金 kind='bounty' 或區域控制獎勵 kind='zone'）：玩家按了「領取獎勵」才入帳，回傳要說的台詞
// （這格台詞被清空也要交代錢是哪來的）。同一隻 BOSS／同一區好幾次的，金額已經加總成一筆（bossBountiesPending／zoneRewardsPending）
// 通訊員共用的一句（對話編輯器「通訊員報告」的 ask…＝先問要不要聽、any…＝沒寫專屬台詞時說的）；vars＝要代換的 {代號}；沒填說「……」
const brieferLine = (key, vars = {}) => (pickDialogueLine(brieferId(), key) || '……').replace(/\{(\w+)\}/g, (all, k) => k in vars ? vars[k] : all);
function payOneReward(kind, r) {
  G.money += r.money; walletSet(G.money);
  if (r.crystals > 0) earnCrystals(r.crystals);   // 異質碎片
  if (kind === 'bounty') missionState.bossBounty = missionState.bossBounty.filter(id => id !== r.id);
  else missionState.zoneReward = missionState.zoneReward.filter(id => id !== r.id);
  saveMissions(); updateHUD(); sfx('blip');
  // 右上角的「獲得獎勵」卡：對話框關掉才跳（js/task-card.js）
  const title = kind === 'bounty' ? '討伐' + r.name + '・特別獎金' : r.id === 'all' ? r.name + '・全區控制獎勵' : '控制' + r.name + '・區域獎勵';
  if (typeof rewardCardQueue === 'function') rewardCardQueue({ title, money: r.money, crystals: r.crystals });
  else systemNotice('💰 ' + title + ' ' + rewardText(r.money, r.crystals));
  const saidOf = [r.money > 0 ? r.money + ' 元' : '', r.crystals > 0 ? '異質碎片 ' + r.crystals + ' 個' : ''].filter(Boolean).join('，還有');
  const fill = s => s.replace(/\{money\}/g, r.money).replace(/\{crystals\}/g, r.crystals);   // {money}＝經費、{crystals}＝異質碎片
  const lines = dialogueLines(brieferId(), (kind === 'bounty' ? 'bounty_' : 'zoneReward_') + r.id);   // 對話編輯器「報告任務」的 bounty_<BOSS id>／zoneReward_<區域 id>／zoneReward_all
  return (lines && lines.length ? lines : [brieferLine(kind === 'bounty' ? 'anyBounty' : r.id === 'all' ? 'anyZoneAll' : 'anyZone', { name: r.name, reward: saidOf })]).map(fill);
}
// 有沒有東西要報告：新任務、獎金、應變中心的支線（完成回報或派發新指令，js/quests.js）
const sideReportReady = () => typeof questReportReady === 'function' && questReportReady();
// 入口還封著的提醒（對話編輯器艾德林「報告任務」的 brief_sealed）：沒有新區域可以出擊、而且下一區被前一區還封著的捷運入口擋住時，
// 回基地提醒一次「要用異質鑰匙解封入口」（每個擋住的區域只提醒一次，記在 briefed 的 'sealed_區域id'；沒填台詞就不提醒）
//   台詞裡 {from}＝有封鎖入口的那一區、{area}＝被擋住的下一區（好幾區用「、」接起來）
const sealedBriefKey = g => 'sealed_' + g.id;
const sealedBriefLines = () => (typeof dialogueLines === 'function' && dialogueLines(brieferId(), 'brief_sealed')) || [];
function sealedBriefPending() {
  if (nextMission()) return null;   // 還有區域可以出擊：照常報告那一區就好
  const from = missionSealedHint(); if (!from || missionState.briefed.includes(sealedBriefKey(from)) || !sealedBriefLines().length) return null;
  return { from, areas: MISSIONS.filter(m => missionSealedBy(m) === from) };
}
function briefListenSealed() {
  const it = sealedBriefPending(); if (!it) { briefSay([]); return; }
  missionState.briefed.push(sealedBriefKey(it.from)); saveMissions();
  const area = it.areas.map(missionName).join('、'), fill = t => t.replace(/\{from\}/g, it.from.name).replace(/\{area\}/g, area);
  briefSay(sealedBriefLines().map(fill));
}
const briefAnything = () => !!briefPending() || !!sealedBriefPending() || bossBountyReady() || sideReportReady();
const missionBriefReady = actor => isBriefer(actor) && briefAnything();
// 頭上打「！」、回應變中心時走過來報告的那一位：通訊員本人；他住院時改成諾亞（諾亞不在才找離作戰桌最近的其他人）
const brieferNpc = () => {
  const all = G ? [...(G.npcs || []), ...(G.towers || [])] : [];
  const own = all.find(a => actorId(a) === brieferId()); if (own && !brieferHospitalized()) return own;
  const subs = all.filter(isBriefStandIn); if (!subs.length) return null;
  const t = missionTablePos();
  return subs.reduce((a, b) => Math.hypot(a.x - t.x, a.y - t.y) <= Math.hypot(b.x - t.x, b.y - t.y) ? a : b);
};

// ---- 和通訊員對話：一次只報告一件事，每件都先問、按按鈕確定了才說（dialogue.js 的 openDialogue 呼叫）----
// 順序：BOSS 特別獎金 → 區域控制獎勵 → 主線任務 → 支線回報（完成的）→ 新的支線指令（js/quests.js）。
// 說完一件，有下一件就接著問下一件；選「等一下再說」就關掉，頭上的符號留著，下次找他說話從還沒說的那件繼續問。
function briefNextItem() {
  if (bossBountyReady()) {
    const b = bossBountiesPending()[0]; if (b) return { kind: 'bounty', r: b };
    const z = zoneRewardsPending()[0]; if (z) return { kind: 'zone', r: z };
  }
  const m = briefPending(); if (m) return { kind: 'main', m };
  if (sealedBriefPending()) return { kind: 'sealed' };   // 入口還封著的提醒（主線的一部分，排在支線前面）
  if (sideReportReady()) {
    const done = typeof questReadyList === 'function' ? questReadyList()[0] : null; if (done) return { kind: 'sideDone', q: done };
    const fresh = typeof questsToDispatch === 'function' ? questsToDispatch()[0] : null; if (fresh) return { kind: 'sideNew', q: fresh };
  }
  return null;
}
function missionDialogueLines(actor) {
  if (!missionBriefReady(actor)) return null;
  const ask = briefAskLine();
  return ask ? [ask] : null;
}
// 問句＋選擇按鈕（js/game.js 的對話選擇）：「領取獎勵」／「聽取主要任務」／「聽取支線回報」／「聽取支線指令」其中一顆，再加「等一下再說」
function briefAskLine() {
  const it = briefNextItem(); if (!it) return null;
  const later = { label: '等一下再說', pick: () => closeDialogue() };
  const go = (label, kind, pick) => [{ label, kind, pick }, later];
  if (it.kind === 'bounty') return { text: brieferLine('askBounty', { name: it.r.name }), choices: go('領取獎勵', 'main', () => briefSay(payOneReward('bounty', it.r))) };
  if (it.kind === 'zone') return { text: brieferLine(it.r.id === 'all' ? 'askZoneAll' : 'askZone', { name: it.r.name }), choices: go('領取獎勵', 'main', () => briefSay(payOneReward('zone', it.r))) };
  if (it.kind === 'sealed') return { text: brieferLine('askSealed'), choices: go('聽取主要任務', 'main', briefListenSealed) };
  if (it.kind === 'main') return { text: brieferLine('askMain'), choices: go('聽取主要任務', 'main', briefListenMain) };
  if (it.kind === 'sideDone') return { text: brieferLine('askSideDone', { name: it.q.name }), choices: go('聽取支線回報', 'side', () => briefSay(questReportOne(it.q))) };
  return { text: brieferLine('askSideNew', { name: it.q.name }), choices: go('聽取支線指令', 'side', () => briefSay(questDispatchOne(it.q))) };
}
// 選了之後：對話框換成這件事的台詞，從第一句開始說；還有下一件的話，最後接一句再問
function briefSay(lines) {
  if (typeof dialogueState === 'undefined' || !dialogueState) return;
  const next = briefAskLine();
  if (next) lines = [...lines, next];
  if (!lines.length) { closeDialogue(true); return; }
  dialogueState.lines = lines; dialogueState.index = 0;
  renderDialogueLine();
  if (typeof updateHUD === 'function') updateHUD();
}
function briefListenMain() {
  const m = briefPending(); if (!m) { briefSay([]); return; }
  missionState.briefed.push(m.id); saveMissions();
  if (typeof taskCardQueue === 'function') taskCardQueue({ kind: 'main', id: m.id, name: missionName(m), goal: m.map ? (metroLocked(m) ? metroRideHint() : '到作戰桌出擊') : '等待情報' });
  briefSay(briefLines(m));
}

// ---- 左上角「目前任務」（game.js 的 updateHUD 呼叫）----
// 應變中心（安全區域）裡左上角「目前任務」寫什麼：key＝哪一種（大字和說明照 data/mission-hud.js 的 MISSION_HUD.base[key]）、vars＝文字裡 {zone}、{what} 這些代號要換成什麼
// 戰鬥地圖回傳 null（戰鬥地圖的任務文字在 js/mission-hud.js）
function missionHudInfo() {
  if (!MAP_SAFE) return null;
  const say = (key, vars = {}) => ({ key, vars });
  const hear = what => say(brieferHospitalized() ? 'reportStandIn' : 'report', { what });
  if (bossBountyReady()) return hear('獎金');
  const m = nextMission();
  if (!briefPending() && !sealedBriefPending() && sideReportReady()) return hear('支線');
  if (!m && sealedBriefPending()) return hear('主要任務');
  if (!m) { const g = missionSealedHint(); return g ? say('unseal', { zone: g.name }) : say('allClear'); }   // 還有封著的入口擋住下一區：不能說全部控制
  if (briefPending()) return hear('下一個任務');
  if (!m.map) return say('waiting', { zone: m.name });
  return metroLocked(m) ? say('metro', { zone: m.name, ride: metroRideHint() }) : say('sortie', { zone: m.name });
}

// ---- 作戰桌：靠近會出現提示，按 Space 打開（game.js、render.js 呼叫）----
// 地圖上的作戰終端（作戰指揮桌、監控大螢幕…，見 data/missions.js 的 terminals）
function missionTerminals() {
  if (!onBaseMap() || !MAP) return [];
  const defs = MISSION_BASE.terminals || [];
  const out = [];
  for (const s of MAP.stamps || []) {
    const def = defs.find(d => d.id === s.id); if (!def) continue;
    const t = mapTileById(s.id); if (!t) continue;
    const x0 = OX + s.c * CELL + (s.ox || 0), y0 = OY + s.r * CELL + (s.oy || 0), w = mapTileW(t) * CELL, h = mapTileH(t) * CELL;
    out.push({ stamp: s, label: def.label, primary: def === defs[0], x0, y0, x1: x0 + w, y1: y0 + h, x: x0 + w / 2, y: y0 + h - CELL / 2, top: y0 });
  }
  return out;
}
function missionTablePos() {
  const list = missionTerminals(), main = list.find(t => t.primary) || list[0];
  if (main) return { x: main.x, y: main.y, top: main.top, label: main.label };
  const t = MISSION_BASE.table, [x, y] = center(t.c, t.r);   // 地圖上沒擺作戰終端：用舊的固定位置
  return { x: x + CELL / 2, y, top: y - CELL * 1.6, label: '作戰桌' };
}
function missionTableNear() {
  if (!onBaseMap() || !G || !G.player) return null;
  const p = G.player, list = missionTerminals();
  if (list.length) {   // 離桌子／螢幕的「邊緣」多近：大型素材從哪一邊靠近都按得到
    let best = null, bestD = Infinity;
    for (const t of list) {
      const dx = Math.max(t.x0 - p.x, 0, p.x - t.x1), dy = Math.max(t.y0 - p.y, 0, p.y - t.y1), d = Math.hypot(dx, dy);
      if (d < bestD) { bestD = d; best = t; }
    }
    return bestD <= (MISSION_BASE.reach ?? 1.2) * CELL ? { x: best.x, y: best.y, top: best.top, label: best.label, dist: bestD } : null;
  }
  const t = missionTablePos(), d = Math.hypot(p.x - t.x, p.y - t.y);
  return d <= MISSION_BASE.table.radius * CELL ? { ...t, dist: d } : null;
}
// 作戰桌旁邊常有椅子和人：椅子或可以對話的人比作戰桌（的邊緣）更近時，讓給坐下／對話
//（game.js 的互動鍵、render.js 的提示都用這個，看到的提示就是按下去會做的事）
function missionTableUsable() {
  const t = missionTableNear(); if (!t) return null;
  const p = G.player;
  const a = typeof interactionNearPlayer === 'function' ? interactionNearPlayer() : null;
  if (a && Math.hypot(a.x - p.x, a.y - p.y) < t.dist) return null;
  const s = typeof seatNearPlayer === 'function' ? seatNearPlayer() : null;
  if (s && Math.hypot(Math.max(s.x0 - p.x, 0, p.x - (s.x0 + s.w)), Math.max(s.y0 - p.y, 0, p.y - (s.y0 + s.h))) < t.dist) return null;
  return t;
}
// 打完回來站的位置：作戰桌正前方（找最近一格能站的）；地圖上沒有作戰終端就用 MISSION_BASE.arrive
function missionArriveCell() {
  const main = missionTerminals().find(t => t.primary);
  if (!main) return [MISSION_BASE.arrive.c, MISSION_BASE.arrive.r];
  const t = mapTileById(main.stamp.id), c0 = main.stamp.c + Math.floor(mapTileW(t) / 2), r0 = main.stamp.r + mapTileH(t);
  for (const [dc, dr] of [[0, 0], [-1, 0], [1, 0], [0, 1], [-1, 1], [1, 1], [-2, 0], [2, 0], [0, 2]]) {
    const [x, y] = center(c0 + dc, r0 + dr);
    if (!playerBlocked(x, y)) return [c0 + dc, r0 + dr];
  }
  return [MISSION_BASE.arrive.c, MISSION_BASE.arrive.r];
}
// 亞許頭上的「！」、作戰桌上的地圖記號（render.js 呼叫）
function drawMissionMarks(ctx) {
  if (!onBaseMap()) return;
  const now = performance.now() / 1000, bob = Math.sin(now * 3) * 2.5;
  const mark = (x, y, text, bg, tail = 0) => {   // tail＝框下面小三角形的長度（0＝不畫）
    ctx.save();
    ctx.font = 'bold 15px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = Math.max(22, ctx.measureText(text).width + 12), h = 22;
    ctx.fillStyle = bg; ctx.strokeStyle = 'rgba(40,30,20,.85)'; ctx.lineWidth = 1.5;
    roundRect(x - w / 2, y - h / 2, w, h, 11); ctx.fill(); ctx.stroke();
    if (tail) {   // 向下的小三角形（跟對話泡泡一樣指著下面的東西）：先填底色、再描兩條斜邊，接縫處不會有框線
      ctx.beginPath(); ctx.moveTo(x - 6, y + h / 2 - 1); ctx.lineTo(x, y + h / 2 + tail); ctx.lineTo(x + 6, y + h / 2 - 1); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - 6, y + h / 2); ctx.lineTo(x, y + h / 2 + tail); ctx.lineTo(x + 6, y + h / 2); ctx.stroke();
    }
    // 照筆畫實際的範圍放在框的正中間（字型的「中線」會讓「！」偏低）；小圖示（js/game-icons.js）本來就以 y 為中心
    const m = ctx.measureText(text), icon = hasGameIcon(text);
    const dx = icon ? 0 : (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, dy = icon ? 0 : (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
    ctx.fillStyle = '#3b2304'; ctx.fillText(text, x + dx, y + dy);
    ctx.restore();
  };
  const ash = brieferNpc();
  if (ash && briefAnything()) { const sideOnly = !briefPending() && !sealedBriefPending() && !bossBountyReady(); mark(ash.x, ash.y - 78 + bob, sideOnly ? '📋' : '！', sideOnly ? '#8ee08a' : '#ffd479'); }   // 只剩支線：綠色📋；主線、獎金：黃色！
  else if (((nextMission() && nextMission().map) || missionSealedHint()) && !missionTableNear()) { const t = missionTablePos(); mark(t.x, t.top + 11 + bob, '作戰', '#ffd479', 6); }   // 往下 15px（原本 t.top - 4）、加上向下的小三角形
}

// ---- 換地圖（黑幕淡入淡出，和走門一樣）----
function missionTravel(mapId, after) {
  if (mapTransitioning || mapIndexOf(mapId) < 0) { sfx('error'); return; }
  mapTransitioning = true;
  Object.keys(keys).forEach(key => { keys[key] = false; });
  hideOverlay();
  requestAnimationFrame(() => {
    mapTransition.classList.add('visible');
    setTimeout(() => setTimeout(() => {
      // 換地圖途中程式出錯（例如接續作戰時，存起來的戰場放不回去）：以前會停在這裡，畫面一直全黑、什麼都不能按。
      // 現在不管有沒有出錯，黑幕一定收起來，並把錯誤寫在畫面上（錯誤訊息拍給 Claude 看就知道是哪裡壞了）
      let failed = null;
      try {
        switchMap(mapIndexOf(mapId));
        begin(false);
        if (after) after();
      } catch (err) { failed = err; console.error('換地圖時出錯（js/missions.js 的 missionTravel）', err); }
      try { updateCamera(); draw(); } catch (err) { failed = failed || err; console.error('換地圖後畫畫面出錯', err); }
      requestAnimationFrame(() => mapTransition.classList.remove('visible'));
      setTimeout(() => { mapTransitioning = false; }, PORTAL_FADE_MS);
      if (failed && typeof systemNotice === 'function') systemNotice('換地圖時出錯：' + ((failed && failed.message) || failed) + '（重新整理頁面再試試看）', true);
    }, PORTAL_BLACK_MS), PORTAL_FADE_MS);
  });
}
// 回應變中心：站在作戰桌前；有特別獎金或新任務的話，亞許走過來報告
function returnToBase() {
  missionTravel(MISSION_BASE.map, () => {
    const [ac, ar] = missionArriveCell();
    const [x, y] = center(ac, ar);
    if (!playerBlocked(x, y)) { G.player.x = x; G.player.y = y; G.player.dir = 'back'; }
    const ash = brieferNpc();
    if (ash && briefAnything()) {
      for (const [dc, dr] of [[1, 0], [-1, 0], [2, 0], [-2, 0], [0, 1]]) {
        const [ax, ay] = center(ac + dc, ar + dr);
        if (!playerBlocked(ax, ay)) { ash.x = ax; ash.y = ay; break; }
      }
      ash.target = null; ash.waitT = 99;   // 先站著別走開
      setTimeout(() => { if (onBaseMap() && !dialogueState) openDialogue(ash); }, PORTAL_BLACK_MS + PORTAL_FADE_MS + 300);
    }
  });
}
function sortieTo(m) {
  if (!m || !m.map) { sfx('error'); return; }
  if (metroLocked(m)) { sfx('error'); showBoardToast('這一區只能' + metroRideHint(), true); return; }   // 只能搭捷運去（按鈕已經鎖住，這裡再擋一次）
  const squad = squadOfMission(m), lead = SQUADS[squad].leader;
  if (lead !== 'winter' && typeof isHospitalized === 'function' && isHospitalized(lead)) { sfx('error'); showBoardToast(SQUADS[squad].name + '的隊長' + teamProfile(lead).name + '住院中，不能出擊', true); return; }
  if (!getTeam(squad).length) { sfx('error'); showBoardToast((twoSquads() ? SQUADS[squad].name : '') + '還沒有編入出勤人員', true); return; }   // 作戰桌開著：提示出現在作戰桌上
  closeMissionBoard(true); sfx('button');
  setActiveSquad(squad);   // 兵分兩路：這次由哪一隊帶隊（進地圖時換成操作那一隊的隊長，js/game.js 的 newGame）
  missionTravel(m.map);
}
// ---- 艾德林帶隊回到應變中心：溫特報告完就換回操作溫特、艾德林歸隊 ----
// 基地裡隊員的台詞都是對部隊長（溫特）說的，所以艾德林只留到聽完報告；沒有要報告的話，一回來就是溫特（js/game.js 的 syncPlayerCharacter）。
// 以後補了「艾德林帶隊時」的基地台詞，再改成可以用艾德林在基地走動。
// （支線不算：支線要按按鈕才聽，換回溫特之後再由艾德林報告，不然玩家沒按按鈕就一直換不回溫特）
const leaderWaitingBrief = () => typeof PLAYER_CHARACTER !== 'undefined' && PLAYER_CHARACTER !== 'winter' && onBaseMap() && (!!briefPending() || !!sealedBriefPending() || bossBountyReady());
function afterLeaderBrief(actor) {
  if (PLAYER_CHARACTER === 'winter' || !actor || actorId(actor) !== 'winter' || !onBaseMap() || leaderWaitingBrief()) return;
  setActiveSquad('winter');
  setTimeout(() => missionTravel(MISSION_BASE.map, () => {   // 黑幕一下：艾德林歸隊、換回溫特，站在作戰桌前
    const [x, y] = center(...missionArriveCell());
    if (!playerBlocked(x, y)) { G.player.x = x; G.player.y = y; G.player.dir = 'back'; }
    systemNotice('艾德林歸隊，換回溫特部隊長');
  }), 250);
}
// ---- 艾德林帶隊回到應變中心：溫特在作戰桌旁（當 NPC，有任務時由他報告）----
function spawnBaseWinter() {
  if (!onBaseMap() || PLAYER_CHARACTER === 'winter' || G.npcs.some(n => n.id === 'winter')) return;
  const t = missionTablePos(), [c0, r0] = cellAt(t.x, t.y);
  let at = null;
  for (let ring = 0; ring <= 4 && !at; ring++) for (let dc = -ring; dc <= ring && !at; dc++) for (const dr of [ring, -ring, 0]) {
    const [x, y] = center(c0 + dc, r0 + dr);
    if (inGrid(c0 + dc, r0 + dr) && !playerBlocked(x, y) && !sentryBlocked(x, y)) { at = [x, y]; break; }
  }
  const [x, y] = at || [t.x, t.y + CELL];
  G.npcs.push({ kind: 'npc', id: 'winter', x, y, target: null, waitT: 99, dir: 'front', moving: false, anim: 0,
    blinkWait: 2 + Math.random() * 3, blinkTime: -1, say: null, sayWait: 4 + Math.random() * 8 });
}

// ---- 打贏／打輸（game.js 的 winOverlay、loseOverlay、開始按鈕呼叫）----
function missionWinOverlay() {
  const m = missionOfMap(MAP && MAP.id); if (!m) return false;
  const first = !missionCleared(m);
  reachNote('*', 'cleared', [...reachClearedMaps(), m.id]);   // 這趟成功控制了哪一區（搭捷運連打好幾區就都記）：回基地後 RINE 群組可能會聊這件事（js/favor-reach.js 的 reachPlanGroup）
  if (first) { missionState.cleared.push(m.id); saveMissions(); }
  if (first && m.id !== finalZoneId()) checkAchievements('allControlled');   // 最後才控制的是台北車站大廳的話，等看完結局再跳（js/final-ending.js 的 feAchievement）
  // 區域控制獎勵要「徹底控制」（核心全破＋異質體清光）才給：打破核心時剛好也清光了就在這裡給，
  // 還沒清光的話，留下來清光時由 missionFullControlRewards 給（js/core-clear.js 呼叫）
  const full = !!G.fullControl || typeof checkCoreClear !== 'function';   // 沒載入 core-clear.js 的頁面：本來就要清光才會打贏
  const isFinal = m.id === finalZoneId();   // 最後一區（台北車站大廳）：每次打完都給固定的過關獎勵，不用徹底控制
  if (isFinal) payFinalZoneReward(m); else if (full) payZoneRewards(m);   // 其他區域：每次徹底控制都給（結算畫面不寫金額，回應變中心由艾德林報告才知道）
  const waiting = !full && !isFinal && !window.TEST_MODE && typeof REWARDS_DATA !== 'undefined' && hasReward(zoneRewardOf(m.id))
    ? '<br>🏅 把剩下的異質體清光（徹底控制），才會有<b>控制獎勵</b>。' : '';
  const next = nextMission();
  const sealedNext = typeof mrtSealedNextMissions === 'function' && !window.TEST_MODE ? mrtSealedNextMissions(m.map) : [];   // 還封著、通往還沒開放的區域的入口（js/mrt-locks.js）
  showOverlay('✅ ' + m.name + ' 已控制',
    (first ? '所有異質核心已清除！' : '再次打破了這一區的異質核心！') + '異質結晶已儲存，可用於哨兵培養。' +
    waiting +
    (first && next && !sealedNext.length ? '<br>新區域開放：<b>' + next.name + '</b>' : '') +
    (sealedNext.length ? '<br>🔑 用<b>異質鑰匙</b>解封捷運入口，才能前往下一區（' + sealedNext.map(missionName).join('、') + '）。' : ''), '返回應變中心');
  return true;
}
// 留下來把異質體清光（徹底控制）：給區域控制獎勵，回傳要寫在「已徹底控制」結算畫面的文字（js/core-clear.js 的 markFullControl 呼叫）
function missionFullControlRewards() {
  const m = missionOfMap(MAP && MAP.id); return m ? payZoneRewards(m) : [];
}
// 戰敗時能不能撤退回應變中心（有基地地圖、而且不是在安全區域）
const missionCanRetreat = () => !!MAP && !MAP_SAFE && mapIndexOf(MISSION_BASE.map) >= 0;
// 戰敗結算畫面大按鈕上的字：能撤退就一定要撤退、送回醫院（不能當場重新部署，js/game.js 的 loseOverlay）
function missionLoseButton() {
  if (finalEscapeRetryReady()) return '重新逃跑';   // 最終關卡：蛇王倒下後逃跑時陣亡＝回到蛇王倒下那一刻（js/final-collapse.js）
  return missionCanRetreat() ? '送回醫院休養（戰場暫停，之後接續）' : '重新部署';
}
// 結算畫面的大按鈕：打贏了就回基地（回傳 true＝這裡處理掉了）
// 打完核心的結算畫面按「返回應變中心」：跟帳篷的「保留進度」一樣把戰場存起來（js/combat-progress.js），
// 下次再進這張地圖，打破的核心、打倒的 BOSS 都還是打完的樣子；想全部重來，到作戰桌按「重新部署」（2026-12-16）
// 最終關卡（逃出來就結束）不存
function keepClearedBattle() {
  if (G.finalFight) return;
  G.over = false; G.won = false; G.running = true; G.phase = 'playing';   // 存成「留下來繼續探索」的樣子：接續時不會又跳結算畫面
  if (G.fullControl) G.fullControlShown = true;
  document.getElementById('coreStay')?.remove();
  try { suspendCombatProgress(); } catch (_) { systemNotice('無法儲存作戰進度，請確認儲存空間', true); }
}
function onOverlayButton() {
  if (newbieRetryPending()) { newbieRetry(); return false; }   // 新手區倒下：只能重新挑戰（可以順便換難度，js/difficulty.js），回傳 false＝接著由 begin() 重新開始
  if (G && G.over && !G.won && finalEscapeRetryReady()) { sfx('button'); if (finalEscapeRetry()) return true; }   // 最終關卡逃跑時陣亡：不送醫院，回到蛇王倒下那一刻重新逃（js/final-collapse.js）
  if (G && G.over && G.won && !MAP_SAFE && missionOfMap(MAP && MAP.id)) { sfx('button'); keepClearedBattle(); returnToBase(); return true; }
  if (G && G.over && !G.won && missionCanRetreat()) { sfx('button'); suspendDefeatedBattle(); returnToHospital(); return true; }   // 戰敗：強制撤退，醒來時躺在 1F醫院的病床上（js/vitals.js），戰場暫停（之後從作戰桌接續或重新部署）
  if (G && G.over && !G.won && !MAP_SAFE && MAP) { redeployCombat(MAP.id); keepBattleMoney(); }   // 沒有應變中心可回（例如測試地圖）：才當場重新部署，一切重來（js/combat-progress.js）
  return false;
}

// ---- 作戰桌面板（外觀和商店、出勤配置同一套）----
let missionBoard = null, missionBoardOpen = false, missionSel = null, boardTab = 'main';   // boardTab：main 主線／side 支線（js/quests.js）
const STATUS_TEXT = { cleared: '已控制', available: '可出擊', locked: '未開放', soon: '情報收集中' };
// 狀態文字：只能搭捷運去的區域，開放了顯示「搭捷運前往」而不是「可出擊」（T-Pad 也用這個）
//   被前一區還封著的捷運入口擋住的：顯示「待解封入口」（missionSealedBy）
const missionStatusText = (m, s = missionStatus(m)) => metroLocked(m) && s === 'available' ? '搭捷運前往' : s === 'locked' && missionSealedBy(m) ? '待解封入口' : STATUS_TEXT[s];
// 資訊欄最上面的地圖截圖：進去過（或已經控制）那張地圖才露出來；還沒去過＝全黑的「???」。圖在 data/missions.js 的 shot
const missionSeen = m => missionState.reached.includes(m.id) || missionCleared(m);
const missionShotHtml = (m, label) => (missionSeen(m) && m.shot   // label：疊在圖上的狀態標籤（左上）、地名（左下）
  ? '<div class="mission-shot"><img src="' + m.shot + '" alt="' + m.name + '的營地附近">'
  : '<div class="mission-shot unknown"><b>???</b>') + label + '</div>';
// 資訊欄的進度提示（2026-12-19）：
//   ・核心還沒打完：「還剩 N 顆異質核心」。有暫停中的戰場就照存檔數；沒有就照地圖設定（js/anomalous-core.js 的 seedCores 同一套算法）
//   ・核心都打破了，但這一區通往下一區的捷運入口還封著：提醒去找入口、用異質鑰匙解封
const missionCoreTotal = m => {
  const map = mapList().find(x => x && sameMapId(x.id, m.map)); if (!map || map.noCores) return 0;
  const count = Math.max(1, Math.min(20, Math.floor(Number(map.coreCount) || Math.max(1, Math.min(5, Number(map.difficulty) || 1)))));
  return Array.isArray(map.coreSpots) && map.coreSpots.length ? Math.min(count, new Set(map.coreSpots).size) : count;
};
function missionProgressHint(m, st, kept) {
  if (!m.map || st === 'locked') return '';
  const cleared = missionCleared(m), saved = kept ? combatSavedCoresLeft(kept) : null;
  const left = saved !== null ? saved : cleared ? 0 : missionCoreTotal(m);   // 已控制、又沒有暫停的戰場：再出擊是全新的戰場，不用提核心
  const sealed = cleared ? mrtSealedNextMissions(m.map) : [];
  return (left > 0 ? '<p class="mission-paused">💠 還剩 <b>' + left + '</b> 顆異質核心要打破。</p>' : '') +
    (sealed.length ? '<p class="mission-paused">🔒 核心已全破。找到這一區封鎖的捷運入口、用異質鑰匙解封，才能前往' + sealed.map(x => '「' + missionName(x) + '」').join('、') + '。</p>' : '');
}
function ensureMissionBoard() {
  if (missionBoard) return;
  missionBoard = document.createElement('div');
  missionBoard.id = 'missionBoard'; missionBoard.className = 'hidden';
  missionBoard.addEventListener('click', e => {
    if (e.target === missionBoard || e.target.closest('.mission-close')) { closeMissionBoard(); return; }
    const tab = e.target.closest('[data-board-tab]');
    if (tab) { if (boardTab !== tab.dataset.boardTab) { boardTab = tab.dataset.boardTab; sfx('switch'); renderMissionBoard(); } return; }
    if (boardTab === 'side' && typeof handleSideBoardClick === 'function' && handleSideBoardClick(e)) return;
    const node = e.target.closest('[data-mission]');
    if (node) { missionSel = node.dataset.mission; sfx('blip'); renderMissionBoard(); return; }
    if (e.target.closest('.mission-team')) { closeMissionBoard(true); openTeamPanel(squadOfMission(missionById(missionSel))); return; }   // 打開選中區域那一隊的出勤配置
    if (e.target.closest('.mission-redeploy')) {
      const m = missionById(missionSel);
      const ride = metroLocked(m) ? '\n這一區只能搭捷運去：重設後要再' + metroRideHint() + '，到了就是全新的戰場。' : '';
      if (!confirm('放棄暫停中的戰場，重新部署？\n門、核心、建築、箱子都會重來（已解封的捷運入口不會），作戰經費不會再給一次。' + ride)) return;
      redeployCombat(m.map);
      if (metroLocked(m)) { sfx('button'); renderMissionBoard(); showBoardToast(m.name + '的戰場已重設，搭捷運過去就會重新開始'); }   // 只能搭捷運去：只重設，不直接出發
      else sortieTo(m);
      return;
    }
    if (e.target.closest('.mission-go')) sortieTo(missionById(missionSel));
  });
  document.getElementById('wrap').appendChild(missionBoard);
}
function renderMissionBoard() {
  const sel = missionById(missionSel) || nextMission() || MISSIONS[0], st = missionStatus(sel);
  missionSel = sel.id;
  const lines = MISSIONS.flatMap(m => m.after.map(id => { const a = missionById(id); return a ? '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + m.x + '" y2="' + m.y + '" class="' + (missionCleared(a) ? 'done' : '') + '"/>' : ''; })).join('');
  const nodes = MISSIONS.map(m => {
    const s = missionStatus(m);
    return '<button type="button" class="mission-node ' + s + (m.boss ? ' boss' : '') + (m.id === sel.id ? ' sel' : '') + '" data-mission="' + m.id + '" style="left:' + m.x + '%;top:' + m.y + '%">' +
      '<i>' + (m.boss ? '⚠' : s === 'cleared' ? '✓' : s === 'available' ? '!' : '') + '</i><span>' + missionName(m) + '</span>' +
      (twoSquads() && m.squad && m.squad !== 'winter' && SQUADS[m.squad] ? '<em class="squad">' + SQUADS[m.squad].name + '</em>' : '') + '</button>';   // 兵分兩路：不是溫特隊去的區域標上隊名
  }).join('');
  const squad = squadOfMission(sel), lead = SQUADS[squad].leader, split = twoSquads();
  const team = getTeam(squad), cleared = MISSIONS.filter(missionCleared).length;
  const teamFaces = team.map(id => { const profile = teamProfile(id); return '<span class="mission-face" data-char="' + id + '" title="' + profile.name + '"><img src="' + memberPortraitPath(profile) + '" alt="' + profile.name + '"></span>'; }).join('');   // 胸像（裁切跟 Y102隊員面板的 .squad-portrait 一樣）
  const canGo = !!sel.map && st !== 'locked' && !metroLocked(sel);   // metroOnly：開放了也只能搭捷運去
  // 有暫停中的戰場：出擊＝接續，另外可以重新部署（js/combat-progress.js）。
  // 只能搭捷運去的區域（B56、G11、O666）也看得到暫停的戰場、也能重新部署；只是部署完不會直接出發，還是要搭捷運過去。
  const kept = sel.map && st !== 'locked' ? readCombatProgress()[sel.map] : null, paused = !!kept;
  const keptControl = !!(kept && kept.control);   // 存起來的是已經徹底控制的戰場：說明不寫「暫停中」（按鈕還是「接續作戰」）
  const side = boardTab === 'side' && typeof renderSideBoard === 'function';
  const ready = typeof readyCount === 'function' ? readyCount() : 0;
  const tabs = '<nav class="board-tabs" role="tablist">' +
    '<button type="button" role="tab" data-board-tab="main" aria-selected="' + !side + '" class="' + (side ? '' : 'on') + '">主線</button>' +
    '<button type="button" role="tab" data-board-tab="side" aria-selected="' + side + '" class="' + (side ? 'on' : '') + '">支線' + (ready ? '<i>' + ready + '</i>' : '') + '</button></nav>';
  missionBoard.innerHTML =
    '<section class="mission-card" role="dialog" aria-modal="true" aria-label="作戰桌">' +
      '<header class="mission-head"><div class="mission-title"><small>作戰桌</small><div class="mission-title-line"><h2>' + (side ? '支線與回憶' : '奪回台北地下街') + '</h2><p>' + (side ? '應變中心派發的支線指令、回憶碎片' : '主線任務：控制每一區、解封捷運入口，向台北車站推進') + '</p></div></div>' + tabs +
        '<button type="button" class="mission-close" aria-label="關閉（Esc）">×</button></header>' +   // 主線／支線按鈕固定在關閉鈕左邊：切換分頁時不會移動
      (side ? '<div class="mission-body side-body">' + renderSideBoard() + '</div></section>' : ('<div class="mission-body">' +
        '<div class="mission-map"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + lines + '</svg>' + nodes +
          '<span class="mission-progress"><small>主線進度</small><b>' + cleared + ' / ' + MISSIONS.length + '</b></span></div>' +   // 主線進度：放在地圖左上角
        '<aside class="mission-detail">' +
          missionShotHtml(sel, '<em class="mission-status ' + st + '">' + (sel.boss ? '⚠ BOSS 反應・' : '') + missionStatusText(sel, st) + '</em><h3>' + missionName(sel) + '</h3>') +   // 地圖截圖，上面疊狀態標籤和地名
          '<div class="mission-detail-main">' + missionProgressHint(sel, st, kept) +   // 還剩幾顆核心／要去解封捷運入口：放最上面，不用捲動就看得到
            '<p>' + (st === 'locked' ? (sel.metroOnly ? '要' + metroRideHint() + '才到得了這裡。' : '先控制前面的區域，才能前往這裡。') : sel.desc) + '</p>' +
            (metroLocked(sel) && st !== 'locked' ? '<p class="mission-paused">🚇 這一區只能' + metroRideHint() + '，作戰桌不能直接出擊。</p>' : '') + (paused ? '<p class="mission-paused">' + (keptControl ? '✅ 已控制：戰場保持你離開時的樣子。' : '⏸ 戰場暫停中：門、核心、建築都跟離開時一樣。') + '</p>' : '') + '</div>' +
          '<div class="mission-team-row"><span>' + (split ? SQUADS[squad].name + (lead !== 'winter' ? '・隊長 ' + teamProfile(lead).name : '') + '<br>' : '') + '出勤人員 ' + team.length + ' 位</span><button type="button" class="mission-team">🧑‍🤝‍🧑 出勤配置</button>' +   // 按鈕放在人數旁邊，省下的高度給地圖截圖
            '<div class="mission-faces">' + (teamFaces || '<small>尚未編入</small>') + '</div></div>' +
          '<div class="mission-actions">' + (paused ? '<button type="button" class="mission-redeploy">↺ 重新部署</button>' : '') +
          '<button type="button" class="mission-go"' + (canGo ? '' : ' disabled') + '>' + (paused && canGo ? '接續作戰' : canGo ? (st === 'cleared' ? '再次出擊' : '出擊') : metroLocked(sel) && st !== 'locked' ? '🚇 從R89區搭捷運前往' : STATUS_TEXT[st]) + '</button></div>' +
        '</aside>' +
      '</div>' +
    '</section>'));
  attachBoardToast();   // 提示（退回指令…）放回新的標題列
}
// 作戰桌開著時的提示（承接委託、領獎…）：跟開發工坊一樣顯示在標題列正中間、最上層，約 2.2 秒後淡出。
// stack＝true：短時間內連續好幾則（例如好感度升級＋領獎）疊成好幾行一起顯示；平常新的一則直接換掉舊的（承接後馬上放棄＝只顯示「放棄委託」）。
let boardToastEl = null, boardToastUntil = 0, boardToastTimer = null, boardToastLines = [];
function showBoardToast(text, err = false, stack = false) {
  if (!boardToastEl) { boardToastEl = document.createElement('div'); boardToastEl.className = 'workshop-toast board-toast'; }
  if (!stack || performance.now() > boardToastUntil) boardToastLines = [];
  boardToastLines.push(text); boardToastLines = boardToastLines.slice(-3);
  boardToastEl.textContent = boardToastLines.join('\n'); boardToastEl.classList.toggle('err', !!err);
  boardToastEl.classList.remove('leaving'); void boardToastEl.offsetWidth;   // 重新播放出現的動畫
  boardToastUntil = performance.now() + 2200;
  attachBoardToast();
  clearTimeout(boardToastTimer);
  boardToastTimer = setTimeout(() => { boardToastEl.classList.add('leaving'); setTimeout(() => { if (performance.now() >= boardToastUntil) { boardToastEl.remove(); boardToastLines = []; } }, 300); }, 2200);
}
function attachBoardToast() {   // 作戰桌每次重畫都會換掉標題列，提示要再放回去
  const head = missionBoard && missionBoard.querySelector('.mission-head');
  if (head && boardToastEl && performance.now() < boardToastUntil + 300) head.appendChild(boardToastEl);
}
function openMissionBoard() {
  ensureMissionBoard(); missionSel = null; boardTab = 'main';
  missionBoardOpen = true; Object.keys(keys).forEach(key => { keys[key] = false; });
  missionBoard.classList.remove('settled');   // 剛打開：播放滑入動畫；之後切分頁、點任務重畫時不要再播
  renderMissionBoard(); missionBoard.classList.remove('hidden'); sfx('menu');
  clearTimeout(missionBoard._settle); missionBoard._settle = setTimeout(() => missionBoard.classList.add('settled'), 350);
}
function closeMissionBoard(silent = false) { if (!missionBoardOpen) return; missionBoardOpen = false; missionBoard.classList.add('hidden'); if (!silent) sfx('switch'); }
window.addEventListener('keydown', e => {
  if (!missionBoardOpen) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); closeMissionBoard(); }
  else if (e.key === 'Enter' && !e.repeat && boardTab === 'main') { e.preventDefault(); sortieTo(missionById(missionSel)); }
}, true);
