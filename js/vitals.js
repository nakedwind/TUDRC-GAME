/* ===== 隊員和溫特的 HP、SP、負荷：跨地圖保留、回應變中心休養 =====
   ・出勤用「現在」的 HP、SP、負荷出發（不會每張地圖補滿）；打完回來也照帶回來的數字。
   ・回到應變中心時：
       暴走中的隊員：解除暴走，負荷降到暴走邊緣（VITALS.berserkEdge）；其他人保留原本的負荷。
       HP 低於 VITALS.hospitalBelow（30%）的隊員：自動住院（待在 1F醫院、躺在病床上）。
       HP 歸零的隊員回來時至少剩 1。
   ・戰鬥地圖之間走入口：倒下的隊員到了下一區還是倒著（異質急救包救得起來，不然要回應變中心住院）。
   ・在應變中心：溫特和每位隊員每秒回 VITALS.baseRegen（1）HP；溫特、嚮導每秒回 1 SP。負荷不會自己降（雷德的自癒照舊）。
   ・1F醫院：住院的隊員躺在病床上睡覺，每分鐘回最大 HP 的 VITALS.hospitalPerMin（10%），回滿 100% 才出院（下次回來待在平常的位置）；
       住院期間不能出勤（js/team.js），在戰鬥地圖的時候也照樣在恢復。溫特自己躺上去每秒回 VITALS.bedRegen（10）HP。
   ・溫特 HP 很低（低於 VITALS.lowBedBelow，30%）時，在應變中心躺任何一張床（不只病床），回血速度 ×VITALS.lowBedMul（2 倍）；回到 30% 以上就恢復原本速度。
       病床滿了（VITALS.hospitalBeds 張）：後來的傷員還是住院，先在醫院走動等空床，等床期間回血只有 VITALS.noBedRate（一半）；先住院的先有床。
       從戰鬥地圖回來時，有人住院會跳出通知，列出誰在住院、大約還要幾分鐘。
       HP 沒滿、但沒有低於 30% 的隊員：跟他對話按「🏥 去醫院休息」，他就會走去醫院（js/game.js 的對話框按鈕）。
   ・2F疏導室：負荷 ≥ VITALS.sootheRoomFrom 的隊員回來時待在疏導室。
       溫特走到旁邊按 C 自己疏導（花 SP）；或跟常駐在疏導室的亞許對話按「🫶 請亞許疏導」，亞許一個一個走過去幫忙疏導（不花溫特的 SP）。
   ・報告下一個任務的通訊員改成艾德林（data/missions.js 的 MISSION_BASE.briefer）。艾德林有任務要報告時，負荷高也不會被送去疏導室；但重傷住院還是會去醫院，住院中不能對話：改由諾亞代為報告（諾亞不在應變中心才找其他人，js/missions.js 的 isBriefStandIn）。
   ・紀錄存在 tudrc_vitals_v1（js/new-game.js 的進度清單：開新遊戲會重設，存檔欄位會一起存）。
   ・訓練室（js/practice.js）裡的 HP、負荷變化不會帶出來。
   必須在 js/game.js 之前載入（game.js 的 newGame、update、openDialogue 會呼叫這裡）。
*/
const VITALS = {
  berserkEdge: 85,        // 暴走的隊員回應變中心時，負荷降到多少（暴走邊緣）
  hospitalBelow: .3,      // HP 低於最大值的幾成：回應變中心時自動住院
  baseRegen: 1,           // 在應變中心：每秒回幾 HP／SP
  bedRegen: 10,           // 病床上（溫特自己躺、沒住院的隊員躺）：每秒回幾 HP
  lowBedBelow: .3,        // 溫特 HP 低於最大值的幾成算「很低」
  lowBedMul: 2,           // HP 很低時躺在應變中心任何一張床上：回血速度乘幾倍
  hospitalPerMin: .1,     // 住院的隊員：每分鐘回最大 HP 的幾成（.1＝10%：倒下的人大約 10 分鐘才回滿）；回滿 100% 才出院，住院期間不能出勤
  hospitalPerMinBy: { red: .2 },   // 個別隊員的住院速度（雷德 .2＝20%：倒下也只要 5 分鐘就回滿）
  hospitalBeds: 5,        // 1F醫院有幾張病床：不在醫院地圖時用來算誰有床（基地編輯器增減病床要一起改）
  noBedRate: .5,          // 住院但沒病床：回血是有床的幾倍（.5＝一半，每分鐘 5%）
  sootheRoomFrom: 30,     // 負荷到多少以上：回應變中心時待在疏導室
  hospitalMap: '1F醫院', sootheRoomMap: '2F疏導室',   // 地圖名稱（基地編輯器裡的名稱）
  ash: 'ash', ashSootheTime: 3, ashSootheColor: [176, 196, 214], ashWalkMax: 4,   // 亞許：疏導一次幾秒、光點顏色、最多走幾秒過去
  leaveTimeout: 10,       // 被叫去醫院的隊員：最多走幾秒就離開這張地圖
};
const VITALS_STORE = 'tudrc_vitals_v1';
// 住院：每秒回幾 HP（最大 HP × 每分鐘幾成 ÷ 60，沒病床再打折）；max 不給就用原本的最大 HP
const hospitalPerMinOf = id => VITALS.hospitalPerMinBy[id] || VITALS.hospitalPerMin;
const hospitalRate = (id, hasBed, max) => (max || vitalsMax(id)) * hospitalPerMinOf(id) / 60 * (hasBed ? 1 : VITALS.noBedRate);
// 這位隊員是不是正在住院（js/team.js：住院中不能出勤）
const isHospitalized = id => !!(vitals.mates[id] && vitals.mates[id].hospital && TYPES[id]);
// 住院名單：先住院的排前面（舊存檔沒有 hospitalAt，當作最早）
const hospitalPatients = () => Object.keys(vitals.mates).filter(isHospitalized).sort((a, b) => (vitals.mates[a].hospitalAt || 0) - (vitals.mates[b].hospitalAt || 0));
// 不在醫院地圖時：照住院順序算有沒有分到病床（在醫院地圖上看實際有沒有躺著，inBed）
const hasBedSlot = id => { const i = hospitalPatients().indexOf(id); return i >= 0 && i < VITALS.hospitalBeds; };
function admitHospital(m) { if (m.hospital) return; m.hospital = true; m.hospitalAt = Date.now(); }
// 還要幾分鐘出院（無條件進位；沒病床的照目前的慢速估）
function hospitalMinutesLeft(id) {
  const m = vitals.mates[id]; if (!m || !m.hospital) return 0;
  return Math.max(1, Math.ceil((vitalsMax(id) - m.hp) / (hospitalRate(id, hasBedSlot(id)) * 60)));
}
// 躺在病床上的隊員還要幾秒回滿出院（頭上的倒數用，js/bed-zzz.js）：跟 updateVitals 實際回血用同一個速度算
const hospitalSecondsLeft = t => Math.max(0, (t.maxhp - t.hp) / hospitalRate(t.type, true, t.maxhp));
let vitalsHospitalNotice = false;
// 從戰鬥地圖回來：跳出通知，列出誰在住院（借用「獲得新物品」的說明視窗，js/item-intro.js）
function showHospitalNotice() {
  const ids = hospitalPatients(); if (!ids.length) return;
  const name = id => (TYPES[id] && TYPES[id].name) || id;
  const pct = id => Math.round(Math.max(0, vitals.mates[id].hp) / vitalsMax(id) * 100);
  // 圖：住院隊員的頭像，右上角壓醫院圖示（好幾個人就排一排）
  const face = id => '<span class="hosp-av" title="' + name(id) + '"><span class="hosp-av-frame"><img src="' + (typeof memberPortraitPath === 'function' ? memberPortraitPath(TYPES[id]) : '') + '" alt=""></span><img class="hosp-badge" src="images/ui/hospital.svg?v=20261029" alt="住院中"></span>';
  const info = { key: 'hospital-notice', always: true, headline: '住院通知', icon: '🏥', imageHtml: '<span class="hosp-avs">' + ids.map(face).join('') + '</span>', sound: 'noticePopup', name: ids.map(name).join('、') + ' 住院中',
    tag: VITALS.hospitalMap,
    desc: '受傷的隊員正在' + VITALS.hospitalMap + '的病床上休息，要回滿 100% 才會出院，住院期間不能出勤。' + (ids.length > VITALS.hospitalBeds ? '病床不夠時，等床的人恢復得比較慢。' : ''),
    stat: ids.map(id => name(id) + '　HP ' + pct(id) + '%・約 ' + hospitalMinutesLeft(id) + ' 分鐘出院' + (hasBedSlot(id) ? '' : '・等病床')).join('\n') };   // 一位隊員一排
  if (typeof itemIntro === 'function') itemIntro(info);
  else if (typeof systemNotice === 'function') systemNotice('🏥 ' + info.name + '（' + info.stat + '）');
}
// player：{ hp }；mates：隊員 → { hp, taint, berserk, hospital }；fromBattle：上一張地圖是戰鬥區（回應變中心時套用規則用）；sortie：出勤時的紀錄（重新挑戰時用）
let vitals = { player: null, mates: {}, fromBattle: false, sortie: null };
try { const saved = JSON.parse(localStorage.getItem(VITALS_STORE) || 'null'); if (saved && typeof saved === 'object') vitals = { ...vitals, ...saved, mates: saved.mates || {} }; } catch (_) {}
let vitalsSavedAt = 0;
function saveVitals() { vitalsSavedAt = performance.now(); try { localStorage.setItem(VITALS_STORE, JSON.stringify(vitals)); } catch (_) {} }
const vitalsMax = id => (TYPES[id] && TYPES[id].hp) || 100;
const vitalsMate = id => vitals.mates[id] || (vitals.mates[id] = { hp: vitalsMax(id), taint: 0, berserk: false, hospital: false });
const vitalsMapName = () => (typeof MAP !== 'undefined' && MAP && MAP.name) || '';
const onHospitalMap = () => MAP_SAFE && vitalsMapName() === VITALS.hospitalMap;
const hospitalResting = t => MAP_SAFE && isHospitalized(t.type);   // 這位隊員正在住院休養（js/game.js：不自己補血、不幫人治療，也不被嚮導補血）
const onSootheRoom = () => MAP_SAFE && vitalsMapName() === VITALS.sootheRoomMap;
const vitalsPractice = () => typeof practiceOn === 'function' && practiceOn();
// 玩家操作的是隊員（艾德林帶隊）：他的 HP 記在隊員那邊（vitals.mates），溫特的 HP 留著不動
// 看 G.player.char（這個玩家是誰建的）：接續暫停的戰場時，G 先換成存起來的、角色還沒切過去
const playerMate = () => { const who = (typeof G !== 'undefined' && G && G.player && G.player.char) || (typeof PLAYER_CHARACTER !== 'undefined' ? PLAYER_CHARACTER : 'winter'); return who !== 'winter' && TYPES[who] ? who : null; };
function storePlayerHp(hp, who = playerMate()) { if (who) vitalsMate(who).hp = hp; else vitals.player = { hp }; }
function loadPlayerHp() {
  const who = playerMate(), hp = who ? vitals.mates[who] && vitals.mates[who].hp : vitals.player && vitals.player.hp;
  if (Number.isFinite(hp)) G.player.hp = Math.max(1, Math.min(G.player.maxhp, hp));
}
const briefWaiting = id => typeof MISSION_BASE !== 'undefined' && MISSION_BASE.briefer === id && typeof briefPending === 'function' && (!!briefPending() || (typeof sealedBriefPending === 'function' && !!sealedBriefPending()) || bossBountiesPending().length > 0 || (typeof zoneRewardsPending === 'function' && zoneRewardsPending().length > 0) || (typeof questReportReady === 'function' && questReportReady()));

// ---- 換地圖前（game.js 的 newGame 一開始呼叫，這時 G 還是上一張地圖的；MAP 已經是新地圖）----
function rememberVitals() {
  if (typeof G === 'undefined' || !G || !G.player || G.vitalsSkip) return;   // 開遊戲第一次、訓練室：不記
  if (!G.vitalsSafe && G.vitalsMapId === (MAP && MAP.id) && vitals.sortie) {   // 同一張戰鬥地圖重新開始（再挑戰）：回到出勤時的狀態
    vitals = { ...vitals, ...JSON.parse(JSON.stringify(vitals.sortie)), sortie: vitals.sortie };
    for (const m of Object.values(vitals.mates)) m.hp = Math.max(1, m.hp);   // 重新部署＝一切重來：出勤紀錄裡倒著的也站起來
    saveVitals(); return;
  }
  storePlayerHp(G.player.hp, G.player.char && G.player.char !== 'winter' && TYPES[G.player.char] ? G.player.char : null);   // 上一張地圖操作的是誰
  vitals.lastLeader = G.player.char || 'winter';   // 剛帶隊的人：回應變中心時跟溫特一樣不會自動住院（arriveVitals）
  for (const t of G.towers || []) {
    if (!TYPES[t.type]) continue;
    const m = vitalsMate(t.type);
    m.hp = t.hp; m.taint = t.taint || 0; m.berserk = !!t.berserk || (t.taint || 0) >= 100;
  }
  vitals.fromBattle = !G.vitalsSafe;
  saveVitals();
}
// ---- 新地圖：G 建好、隊員出生之前（game.js 的 newGame 呼叫）：回應變中心的規則 ----
function arriveVitals() {
  if (vitalsPractice()) return;
  if (MAP_SAFE && vitals.fromBattle) {   // 剛從戰鬥區回來
    for (const [id, m] of Object.entries(vitals.mates)) {
      if (!TYPES[id] || id === vitals.lastLeader) continue;   // 剛帶隊回來的艾德林：跟溫特一樣不會自動住院（HP 留著，在基地慢慢回）
      if (m.berserk || m.taint >= 100) { m.taint = Math.min(m.taint, VITALS.berserkEdge); m.berserk = false; }
      m.hp = Math.max(1, Math.min(vitalsMax(id), m.hp));
      if (m.hp < vitalsMax(id) * VITALS.hospitalBelow) admitHospital(m);   // 重傷：自動住院
    }
    if (vitals.player) vitals.player.hp = Math.max(1, vitals.player.hp);
    vitals.fromBattle = false; vitals.sortie = null;
    vitalsHospitalNotice = Object.keys(vitals.mates).some(isHospitalized);   // 有人住院：地圖載好後跳通知（afterVitalsSpawn）
    saveVitals();
  }
  if (!MAP_SAFE && !vitals.sortie) { vitals.sortie = JSON.parse(JSON.stringify({ player: vitals.player, mates: vitals.mates })); saveVitals(); }   // 出勤：記下出發時的狀態
}
// ---- 隊員出生時（js/sentry.js 的 spawnSentries 呼叫）：套用記住的 HP、負荷 ----
function applyVitals(t) {
  const m = vitals.mates[t.type]; if (!m) return;
  const bonus = Math.max(0, t.maxhp - vitalsMax(t.type));   // 出勤補給加的生命上限：照樣多那麼多（js/sortie-supply.js）
  t.hp = !MAP_SAFE && m.hp <= 0 ? 0 : Math.max(1, Math.min(t.maxhp, m.hp + bonus));   // 走入口到下一區：倒下的還是倒著
  t.taint = Math.min(m.berserk || m.taint >= 100 ? VITALS.berserkEdge : m.taint, 100);   // 暴走的不會一出場就暴走
}
// ---- 接續「保留進度」的戰場（js/combat-progress.js 的 restoreCombatProgress 呼叫；這時不會跑 newGame）----
// 存起來的戰場裡是離開那時的 HP、負荷（倒下的隊員 HP 是 0）；中間回應變中心住院、休息過，要換成現在的數字
function resumeVitals() {
  if (vitalsPractice() || !G || !G.player) return;
  for (const t of G.towers || []) {
    if (!TYPES[t.type] || !vitals.mates[t.type]) continue;
    const wasDown = t.hp <= 0;
    applyVitals(t); t.berserk = false;
    if (wasDown && t.hp > 0) { t.target = null; t.meleeSwing = null; t.gunSwing = null; t.navPath = null; t.moving = false; }   // 治好了：重新站起來
  }
  loadPlayerHp();
  vitals.sortie = JSON.parse(JSON.stringify({ player: vitals.player, mates: vitals.mates }));   // 出勤：記下出發時的狀態（重新挑戰用）
  saveVitals();
}
// ---- G.player 建好之後（game.js 的 newGame 呼叫）：溫特的 HP、醫院病床、訓練室標記 ----
function afterVitalsSpawn() {
  G.vitalsSafe = MAP_SAFE; G.vitalsMapId = MAP && MAP.id; G.vitalsSkip = vitalsPractice();
  loadPlayerHp();
  if (onHospitalMap()) for (const id of hospitalPatients()) { const t = G.towers.find(o => o.type === id); if (t) putInBed(t); }   // 住院的隊員：照住院順序躺上病床
  if (vitalsHospitalNotice) { vitalsHospitalNotice = false; setTimeout(showHospitalNotice, 900); }   // 剛從戰鬥回來：誰在住院
}
// 這位隊員平時在哪（js/sentry.js 的 npcLocation 先問這裡）：住院＝醫院、負荷高＝疏導室；其他照基地編輯器的設定
function vitalsLocation(id) {
  const m = vitals.mates[id];
  if (!m || !TYPES[id]) return null;
  if (m.hospital) return { map: VITALS.hospitalMap };   // 住院一定在醫院（通訊員也一樣：要聽報告就到醫院找他，js/missions.js 的 missionHudText）
  if (briefWaiting(id)) return null;   // 有任務要報告的通訊員：負荷高也先留在作戰桌旁
  if (m.taint >= VITALS.sootheRoomFrom) return { map: VITALS.sootheRoomMap };
  return null;
}
// 醫院：找一張沒人躺的病床讓他躺上去（一直躺到 HP 補滿）
function putInBed(t) {
  if (typeof mapSeats !== 'function') return false;
  const bed = mapSeats().find(s => s.bed && !seatTaken(s, t));
  if (!bed) return false;   // 病床滿了：先在醫院裡走動（回血打 noBedRate 折）
  t.sitFrom = seatApproachPoint(bed) || { x: t.x, y: t.y };
  t.sitting = bed; t.seatGoal = null; t.sitT = Infinity; t.x = bed.x; t.y = bed.y; t.dir = bed.dir; t.target = null; t.navPath = null;
  return true;
}
// 溫特戰敗撤退（js/missions.js 的 onOverlayButton）：不回作戰桌，直接送到 1F醫院，躺在空的病床上睡覺（頭上冒 ZZZ，js/bed-zzz.js）
// 按 Space 就能起床（跟平常躺床一樣，js/sit.js 的 toggleSit）。找不到醫院地圖就照舊回作戰桌前
function returnToHospital() {
  const m = mapList().find(x => x && x.name === VITALS.hospitalMap);
  if (!m) { returnToBase(); return; }
  missionTravel(m.id, () => {
    const p = G.player, bed = mapSeats().find(s => s.bed && !seatTaken(s, p));
    if (!p || !bed) return;   // 病床都被住院的隊員躺滿了：站在醫院裡
    p.sitFrom = seatApproachPoint(bed) || { x: p.x, y: p.y };   // 起床時站到床邊
    p.sitting = bed; p.x = bed.x; p.y = bed.y; p.dir = bed.dir;
    p.moving = false; p.anim = 0; p.blinkTime = -1; p.target = null;
    updateCamera();
    setTimeout(() => systemNotice('溫特被送回醫院，躺在病床上休養（按 Space 起床）'), PORTAL_BLACK_MS + PORTAL_FADE_MS);
  });
}
const inBed = a => !!(a && a.sitting && a.sitting.bed) && onHospitalMap();
// 這張地圖上下一個該去找病床的傷員（先住院的先）
const nextForBed = () => { for (const id of hospitalPatients()) { const t = G.towers.find(o => o.type === id); if (t && !t.sitting && !t.seatGoal) return t; } return null; };

// ---- 每幀（game.js 的 update 呼叫）：應變中心裡慢慢恢復 ----
function updateVitals(dt) {
  if (vitalsPractice() || !G.player) return;
  if (!MAP_SAFE) {   // 出勤中：留在醫院的隊員照樣在恢復
    const out = new Set((G.towers || []).map(t => t.type));
    for (const [id, m] of Object.entries(vitals.mates)) {
      if (!m.hospital || out.has(id) || !TYPES[id]) continue;
      m.hp = Math.min(vitalsMax(id), m.hp + hospitalRate(id, hasBedSlot(id)) * dt);
      if (m.hp >= vitalsMax(id)) m.hospital = false;
    }
    if (performance.now() - vitalsSavedAt > 5000) saveVitals();
    return;
  }
  const p = G.player;
  const lowInBed = !!(p.sitting && p.sitting.bed) && p.hp < p.maxhp * VITALS.lowBedBelow;   // HP 很低又躺在床上（任何一張床都算）
  p.hp = Math.min(p.maxhp, p.hp + (inBed(p) ? VITALS.bedRegen : VITALS.baseRegen) * (lowInBed ? VITALS.lowBedMul : 1) * dt);
  G.guide = Math.min(G.guideMax, G.guide + VITALS.baseRegen * dt);   // 溫特的 SP
  storePlayerHp(p.hp);
  const here = new Set();
  for (const t of G.towers) {
    if (!TYPES[t.type]) continue;
    here.add(t.type);
    const m = vitalsMate(t.type);
    if (t.hp > 0) t.hp = Math.min(t.maxhp, t.hp + (m.hospital ? hospitalRate(t.type, onHospitalMap() ? inBed(t) : hasBedSlot(t.type), t.maxhp) : inBed(t) ? VITALS.bedRegen : VITALS.baseRegen) * dt);   // 住院：慢慢回（有床每分鐘 10%，沒床打折）
    if (TYPES[t.type].guide && typeof initGuideSP === 'function') { initGuideSP(t); t.sp = Math.min(t.maxsp, t.sp + VITALS.baseRegen * dt); guideSPRecords[t.type] = t.sp; }
    if (onHospitalMap() && m.hospital) {
      if (t.hp >= t.maxhp) {   // 補滿：出院
        m.hospital = false;
        if (t.sitting && typeof npcStandUp === 'function') npcStandUp(t);   // 起床
        if (typeof sentryStatus === 'function') sentryStatus(t, '傷好了，出院', '#7ee0a8');
        const home = typeof npcLocation === 'function' ? npcLocation(t.type) : null;
        if (!home || home.map !== VITALS.hospitalMap) walkOffMap(t);   // 走回平常待的地方（走出醫院的出入口就離開這張地圖）
      } else if (inBed(t)) t.sitT = Infinity;   // 住院中：一直躺著
      else if (!t.sitting && !t.seatGoal && nextForBed() === t) {   // 走去找空的病床（先住院的先）
        const bed = mapSeats().find(s => s.bed && !seatTaken(s, t)), approach = bed && seatApproachPoint(bed);
        if (approach) { t.seatGoal = { seat: bed, approach }; t.target = null; t.navPath = null; t.waitT = 0; }
      }
    }
    m.hp = t.hp; m.taint = t.taint || 0; m.berserk = false;
    if (t.vitalsLeaving) stepLeaving(t, dt);
  }
  for (const [id, m] of Object.entries(vitals.mates)) {   // 不在這張地圖的隊員：住院的照住院順序算有沒有病床
    if (here.has(id) || !TYPES[id]) continue;
    m.hp = Math.min(vitalsMax(id), m.hp + (m.hospital ? hospitalRate(id, hasBedSlot(id)) : VITALS.baseRegen) * dt);
    if (m.hospital && m.hp >= vitalsMax(id)) m.hospital = false;
  }
  if (typeof guideSPRecords !== 'undefined') for (const id of Object.keys(TYPES)) {
    if (here.has(id) || !TYPES[id].guide || !(id in guideSPRecords)) continue;
    guideSPRecords[id] = Math.min(guideSPMax(id), guideSPRecords[id] + VITALS.baseRegen * dt);
  }
  G.towers = G.towers.filter(t => !t.vitalsGone);   // 走去醫院的隊員：離開這張地圖
  updateAshSoothe(dt);
  if (performance.now() - vitalsSavedAt > 2000) { saveVitals(); if (typeof saveGuideSP === 'function') saveGuideSP(); }
}
window.addEventListener('beforeunload', () => { if (typeof G !== 'undefined' && G && MAP_SAFE && !G.vitalsSkip) updateVitals(0); saveVitals(); });

// 隊員 HP／負荷（Y102隊員面板用：在應變中心時看紀錄，不在這張地圖的人也看得到）
function vitalsOf(id) {
  const live = typeof G !== 'undefined' && G && G.towers && G.towers.find(t => t.type === id);
  if (live) return live;
  const m = vitals.mates[id];
  return m ? { hp: Math.max(0, Math.min(vitalsMax(id), m.hp)), maxhp: vitalsMax(id), taint: m.taint || 0 } : null;
}

// ---- 叫隊員去醫院（對話框的「🏥 去醫院休息」）----
const canSendToHospital = a => !!(a && a.kind === 'tower' && MAP_SAFE && !vitalsPractice() && TYPES[a.type] && a.hp < a.maxhp && !vitalsMate(a.type).hospital && !a.vitalsLeaving);
function sendToHospital(t) {
  if (!canSendToHospital(t)) return;
  admitHospital(vitalsMate(t.type)); saveVitals();
  if (onHospitalMap()) { systemNotice(TYPES[t.type].name + '去病床躺著休息'); return; }   // 已經在醫院：下一幀自己去找病床
  walkOffMap(t);   // 下次去醫院就看得到他躺在病床上
  systemNotice(TYPES[t.type].name + '前往 ' + VITALS.hospitalMap + ' 休息');
}
// 走到這張地圖最近的出入口，然後離開這張地圖（去醫院、出院走回平常的位置都用這個；stepLeaving 每幀檢查走到了沒）
function walkOffMap(t) {
  let best = null, bd = Infinity;
  for (const pt of mapPortals || []) { const [x, y] = center(pt.c, pt.r), d = Math.hypot(x - t.x, y - t.y); if (d < bd) { bd = d; best = { x, y }; } }
  t.vitalsLeaving = { t: 0, to: best }; t.say = null;
  if (best) { t.mode = 'goto'; t.target = { x: best.x, y: best.y }; t.anchor = null; t.waitT = 0; t.navPath = null; t.navGoal = null; t.sitting = null; t.seatGoal = null; }
}
function stepLeaving(t, dt) {
  const L = t.vitalsLeaving; L.t += dt;
  const there = !L.to || Math.hypot(L.to.x - t.x, L.to.y - t.y) < CELL * 1.2;
  if (there || L.t > VITALS.leaveTimeout || (t.navFailed && L.t > 1)) t.vitalsGone = true;
  else if (L.to && t.mode !== 'goto') { t.mode = 'goto'; t.target = { x: L.to.x, y: L.to.y }; }
}

// ---- 疏導室：請亞許幫忙疏導（對話框的「🫶 請亞許疏導」）----
// 亞許一位一位走過去，站定閉眼疏導 ashSootheTime 秒，每次降 SOOTHE.ashHeal 負荷；負荷降到 0 才換下一位，沒人要疏導就回去平常的位置
let ashJob = null;
const ashNpc = () => (G.npcs || []).find(n => n.id === VITALS.ash) || null;
const ashTargets = () => G.towers.filter(t => t.hp > 0 && !TYPES[t.type].guide && (t.taint > 0 || t.berserk) && !t.vitalsLeaving);
const canAskAsh = a => !!(a && a.kind === 'npc' && a.id === VITALS.ash && onSootheRoom() && !ashJob && ashTargets().length);
function askAshSoothe() {
  if (!onSootheRoom() || !ashTargets().length) { sfx('error'); return; }
  ashJob = { target: null, t: 0 };
  systemNotice((CHARACTERS[VITALS.ash]?.name || '亞許') + '開始幫大家疏導');
}
function updateAshSoothe(dt) {
  if (!ashJob) return;
  const ash = ashNpc();
  if (!ash || !onSootheRoom()) { ashJob = null; return; }
  let t = ashJob.target;
  if (!t || !G.towers.includes(t) || t.hp <= 0 || !(t.taint > 0 || t.berserk)) {   // 換下一位：負荷最高的優先
    t = ashJob.target = ashTargets().sort((a, b) => b.taint - a.taint)[0] || null; ashJob.t = 0; ashJob.walkT = 0;
    if (!t) { ashJob = null; ash.soothingT = 0; ash.waitT = 1; systemNotice('疏導室的隊員都疏導完了'); return; }
  }
  ash.target = null; ash.sitting = null; ash.seatGoal = null;
  const d = Math.hypot(t.x - ash.x, t.y - ash.y);
  if (ashJob.t <= 0 && d > CELL * 1.6) {   // 先走過去；走不過去（被家具擋住）走了 ashWalkMax 秒就在原地疏導
    ashJob.walkT = (ashJob.walkT || 0) + dt;
    if (ashJob.walkT < VITALS.ashWalkMax) { followTarget(ash, t, { dist: CELL * 1.1, speed: 75 }, dt); return; }
  }
  if (ashJob.t <= 0) {   // 開始疏導：兩個人站定、亞許閉眼
    ashJob.t = VITALS.ashSootheTime; spawnSootheCast(ash, VITALS.ashSootheColor, 0);
    if (typeof sfxAt === 'function') sfxAt('soothe', ash.x, ash.y, .5, 'ash-soothe');
  }
  ashJob.t -= dt;
  ash.soothingT = Math.max(ashJob.t, .05); ash.moving = false; ash.dir = 'front';
  t.frozenT = Math.max(t.frozenT || 0, .1);
  if (typeof spawnSootheMotes === 'function') spawnSootheMotes([ash, t], VITALS.ashSootheColor, dt, ashJob);
  if (ashJob.t > 0) return;
  const before = t.taint || 0;
  t.taint = Math.max(0, before - (SOOTHE.ashHeal || SOOTHE.heal) * (typeof equipSootheMul === 'function' ? equipSootheMul(null, t.type) : 1)); if (t.berserk && t.taint < 60) t.berserk = false;   // 亞許一次降的量：data/balance.js 的 SOOTHE.ashHeal
  spawnSootheEffect(t.x, t.y - 8, VITALS.ashSootheColor, t);
  if (typeof sfxAt === 'function') sfxAt('sootheEnd', t.x, t.y, .5, 'ash-soothe-end');
  sentryStatus(t, '負荷 -' + Math.round(before - t.taint), '#7ee0c0');
  ash.soothingT = 0; ashJob.t = 0;
}
// 疏導中的亞許：不要自己走開（js/sentry.js 的 updateWanderer 先問這裡）
const ashBusy = npc => !!(ashJob && npc && npc.id === VITALS.ash);

// ---- 對話框的按鈕（dialogue.js 的 openDialogue 呼叫）----
function onDialogueOpenedVitals(actor) {
  const hosp = document.getElementById('dialogueHospital'), ash = document.getElementById('dialogueAshSoothe');
  if (hosp) hosp.classList.toggle('hidden', !canSendToHospital(actor));
  if (ash) ash.classList.toggle('hidden', !canAskAsh(actor));
}
document.getElementById('dialogueHospital')?.addEventListener('click', () => {
  const a = dialogueState && dialogueState.actor; closeDialogue(true); sfx('button'); sendToHospital(a);
});
document.getElementById('dialogueAshSoothe')?.addEventListener('click', () => { closeDialogue(true); sfx('button'); askAshSoothe(); });
