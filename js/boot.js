/* ===== 開機：按下「開始」=====
   這個檔案在 塔防原型.html 的最後面載入（第 12 層，必須最後），
   所以這裡開始跑的時候，所有遊戲程式（包括 game.js 後面那些 T-Pad、教學、結局…）都已經載入好了。
   ・原本這幾行放在 js/game.js 的最後面（架構整理階段 3 搬過來，內容沒改）。
     那時候 game.js 後面還有 46 個檔案沒載入，遊戲就先開始了；網路慢的時候，主迴圈可能在那些檔案下載完之前就先跑起來。
   ・新增檔案一律放在這個檔案之前（放在哪一層見 docs/系統地圖.md 的「程式分層」），這個檔案永遠保持最後。
   ・這裡只放「開機要做的事」，不要放功能本身。 */

// ---- 對話用的中文字型（台北黑體，css/fonts.css）----
// 先叫瀏覽器把字型下載好，第一次出現對話時才不會先閃一下正黑體再換過去
document.fonts.load('16px TaipeiSans', '溫特'); document.fonts.load('bold 16px TaipeiSans', '溫特');

// ---- 啟動遊戲 ----
if (!PREVIEW && typeof resumeLastMap === 'function') resumeLastMap();   // 換到上次玩到的地圖（js/resume-map.js），不然開頁面一律是第一張（測試地圖）
newGame(); renderBuildBar();
if (PREVIEW) {                 // 從地圖編輯器來的預覽：直接進場，標題列標示是預覽
  const note = document.querySelector('.header-note');
  if (note) note.textContent = '🔍 預覽模式 · ' + ((MAP && MAP.name) || '編輯中的地圖');
  // 預覽時溫特身上自動裝高亮度手電筒、電量補滿（不然黑暗的地圖一進去就嚇死）。只改這一次預覽，不存回真正的存檔
  if (typeof equipState !== 'undefined' && equipState.equipped) {
    equipState.owned.headlamp = Math.max(1, equipState.owned.headlamp | 0);
    if (!isEquipped('headlamp')) equipState.equipped[['acc1', 'acc2', 'acc3'].find(k => !equipState.equipped[k]) || 'acc1'] = 'headlamp';
    equipState.battery = 100; equipState.helmetBattery = 100;
    saveEquipment = () => {};
  }
  begin();
} else if (StoryScene.active()) showStart(); else showTitleScreen();
// 程式都讀完了：拿掉開頁面時的「載入中…」狀態，按鈕才會出現（塔防原型.html 的 #overlay class="booting"）
document.getElementById('overlay').classList.remove('booting');
requestAnimationFrame(loop);

// 戰鬥中定時把剩下的經費存回錢包，關掉或重新整理網頁前再存一次（js/progression.js）
setInterval(syncSortieMoney, 5000);
addEventListener('pagehide', syncSortieMoney);

// 難度跟上次玩的不一樣：畫面上提醒，並記一筆（js/difficulty.js）
difficultyWatchBoot();

// 新手區開場的黑幕（js/tutorial.js）：要在上面換到上次玩到的地圖之後才判斷得出「是不是在新手區」，所以放在開機之後
if (typeof tutOpeningCover === 'function') tutOpeningCover();
