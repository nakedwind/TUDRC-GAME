// 讀取 data/dialogues.js 裡的台詞（用「對話編輯器.html」編輯的檔案）
// id 傳 null 代表「通用」那組（角色沒有專屬台詞時的備用台詞）。
// 台詞可以是陣列，或依章節分組的 { 章節: 陣列 }（由 balance.js 的 chapterPick 挑出目前章節）。
function dialogueLines(id, key) {
  if (typeof DIALOGUES === 'undefined' || !DIALOGUES) return null;
  const v = id == null ? DIALOGUES.default?.[key] : DIALOGUES.characters?.[id]?.[key];
  const lines = typeof chapterPick === 'function' ? chapterPick(v) : (Array.isArray(v) ? v : null);
  return Array.isArray(lines) ? lines.filter(s => typeof s === 'string' && s.trim()) : null;
}
// 隨機挑一句；沒有台詞就回傳 null（呼叫的地方就不說話）
function pickDialogueLine(id, key) {
  const lines = dialogueLines(id, key);
  return lines && lines.length ? lines[Math.floor(Math.random() * lines.length)] : null;
}
// 特定房間的專屬台詞：人在這些地圖時，頭上泡泡（idle）、找他說話（talk）改用右邊寫的那一格（data/dialogues.js，對話編輯器改）
// 那一格沒填台詞的角色照原本的說；現在只有雷德有這幾格（跟著溫特進溫特辦公室、寢室時）
const ROOM_LINE_KEYS = {
  '2F溫特辦公室': { idle: 'idleWinterOffice', talk: 'talkWinterOffice' },
  '2F溫特寢室': { idle: 'idleWinterBedroom', talk: 'talkWinterBedroom' },
};
function roomLines(id, kind) {   // 這個人在現在這張地圖有沒有專屬台詞；沒有就回傳 null
  const keys = typeof MAP !== 'undefined' && MAP && ROOM_LINE_KEYS[MAP.name], lines = keys ? dialogueLines(id, keys[kind]) : null;
  return lines && lines.length ? lines : null;
}
// 玩家操作的角色自己說的話（門鎖住、要泳圈、溺水…，對話編輯器裡溫特的「玩家自己說的話」）：
// 平常是溫特；艾德林隊出擊時是艾德林在操作，先找艾德林自己的，沒填才用溫特的（不然艾德林帶隊時會一句都不說）
function playerLine(key) {
  const me = typeof PLAYER_CHARACTER !== 'undefined' ? PLAYER_CHARACTER : 'winter';
  return pickDialogueLine(me, key) || (me !== 'winter' ? pickDialogueLine('winter', key) : null);
}
