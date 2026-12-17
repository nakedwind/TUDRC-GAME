/* ===== 密技（測試用）=====
   在遊戲裡依序按鍵盤 n a k e d（輸入 naked）：經費 +10000、異質碎片 +5000，畫面上跳提示。
   ・只有在自己電腦上開遊戲時有效（localhost，或直接雙擊 HTML 打開）；網路版的玩家打了沒反應。
   ・正在輸入框、文字欄位裡打字時不算（對話、名字、編輯器欄位都不會誤觸）。
   ・按著 Ctrl／Alt／Win 鍵時不算（避免跟快速鍵混在一起）。
   ・要加新的密技：在下面 CHEAT_CODES 多寫一行「要打的字: 要做的事」。 */

const CHEAT_CODES = {
  naked: () => cheatGive(10000, 5000),
};
const CHEAT_MAX_LEN = Math.max(...Object.keys(CHEAT_CODES).map(k => k.length));
const cheatAllowed = () => location.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);   // 是不是在自己電腦上開的
let cheatTyped = '';   // 最近打的幾個字

// 給錢和異質碎片：跟遊戲裡平常加錢、加碎片的地方一樣更新存檔和畫面
function cheatGive(money, crystals) {
  G.money = (G.money || 0) + money;
  // 在基地：錢包馬上存起來；在戰鬥中：每 5 秒會自動存回錢包（js/progression.js 的 syncSortieMoney）
  if (MAP_SAFE && !window.TEST_MODE) walletSet(G.money);
  // 異質碎片直接加進存檔（不走 earnCrystals，才不會算進成就和結算畫面的「本次取得」）
  training.crystals += crystals;
  saveTraining();
  updateHUD();
  if (isSquadPanelOpen()) renderSquadPanel();
  systemNotice('密技：經費 +' + money + '、異質碎片 +' + crystals);
}

// 正在打字的地方（輸入框、文字欄位、可編輯的區塊）
function cheatIsTyping(el) {
  if (!el) return false;
  const tag = (el.tagName || '').toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select' || el.isContentEditable;
}

if (cheatAllowed()) window.addEventListener('keydown', e => {
  if (e.ctrlKey || e.altKey || e.metaKey || cheatIsTyping(e.target)) return;
  if (!e.key || e.key.length !== 1) return;   // 只看一般字母鍵
  cheatTyped = (cheatTyped + e.key.toLowerCase()).slice(-CHEAT_MAX_LEN);
  for (const code in CHEAT_CODES) {
    if (cheatTyped.endsWith(code)) { cheatTyped = ''; CHEAT_CODES[code](); break; }
  }
});
