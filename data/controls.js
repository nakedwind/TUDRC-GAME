// ============================================================
//  按鍵說明表（2026-12-15 整理）
//
//  ★ 目前只是說明文件，遊戲還沒讀這個檔；以後要統一按鍵時才會接上。
//    （所以沒有放進任何 HTML 的 <script>。改這裡的內容，遊戲裡的按鍵不會變。）
//
//  用途：
//  ・一眼看到遊戲裡「哪個鍵做什麼、在哪個檔案處理」，不用翻幾十個檔案
//  ・看得出兩個功能有沒有搶同一個鍵
//  ・以後要做「統一按鍵設定」（各檔案改讀這份，不再各自寫死按鍵）、自訂按鍵、手把時，從這份開始
//
//  怎麼讀：
//  ・keys：按哪些鍵（照鍵盤上印的字寫；「空白鍵」寫成 'Space'）
//  ・does：按下去做什麼（白話）
//  ・when：什麼時候有作用（沒寫＝大部分時候）
//  ・file：實際處理這個按鍵的程式檔案
//  ・note：補充（例如有兩個以上的功能共用同一個鍵）
//
//  這份是照 2026-12-15 的程式查出來的。之後有人新增或改了按鍵，請順手更新這裡。
//  背景說明：Claude文檔 的「架構檢查 memo」第九節（操作整理）。
// ============================================================
const CONTROLS_DOC = {

  // ---- 走路、戰場上的基本操作 ----
  field: [
    { id: 'move', keys: ['W', 'A', 'S', 'D', '↑', '←', '↓', '→'], does: '走路（上、左、下、右）',
      file: 'js/game.js（按下：keydown 那段的 MOVE_KEYS／MOVE_CODES）、js/portals.js（放開：keyup）',
      note: '看「鍵盤上的位置」判斷，開著注音輸入法也不會卡鍵' },
    { id: 'dash', keys: ['Shift'], does: '衝刺：短時間走比較快，之後要等冷卻',
      file: 'js/game.js（DASH）' },
    { id: 'interact', keys: ['Space', 'Enter'], does: '互動：撿東西、開門、搭電梯、進出入口、跟人說話、坐下、開箱子、用各種機台…（看站在什麼旁邊）',
      file: 'js/interact.js（INTERACTIONS 清單：照順序，第一個在旁邊的就做；js/game.js 的 keydown 呼叫它）',
      note: '按住不放＝連續撿東西（js/portals.js 的 HOLD_PICKUP）。頭上的提示也讀同一份清單（2026-12-15 合併）' },
    { id: 'reload', keys: ['R'], does: '手槍裝填；旁邊有受損的建築、身上又有工具箱時＝修理',
      file: 'js/game.js', when: '戰鬥地圖、拿著槍' },
    { id: 'soothe', keys: ['C'], does: '疏導：頭上出現「C 疏導」的隊員；疏導中再按一次＝取消',
      file: 'js/equipment.js（sootheKeyTarget）' },
    { id: 'firstAid', keys: ['F'], does: '急救：頭上出現「F 急救」的隊員（要有對應的急救包）',
      file: 'js/shop.js（aidKeyTarget 在 js/equipment.js）', when: '戰鬥地圖' },
    { id: 'firstAidOld', keys: ['H'], does: '（目前關閉）以前的急救快捷鍵',
      file: 'js/equipment.js', note: 'GEAR_QUICK_ENABLED = false，按了沒反應；急救改放快捷欄或按 F' },
    { id: 'quickSlots', keys: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'], does: '使用下方快捷欄那一格的道具',
      file: 'js/quick-slots.js（QUICK_ALL_KEYS；格數在設定裡調，預設 8 格、最少 4 格）',
      note: '慶功宴挑食物、選項時，數字鍵改成「選第幾個」（js/party.js）；劇情的選項也可以按數字（js/story-scene.js）' },
    { id: 'pause', keys: ['P'], does: '暫停／繼續',
      file: 'js/game.js', when: '只有戰鬥中' },
    { id: 'mapMark', keys: ['N'], does: '在小地圖上目前位置放一個標記',
      file: 'js/tpad-map.js', when: '戰鬥地圖、帶著慣性導航記錄器' },
    { id: 'struggle', keys: ['W', 'A', 'S', 'D', '↑', '←', '↓', '→'], does: '被藤蔓纏住時：一下一下按，掙脫得比較快',
      file: 'js/loofah-lady.js（STRUGGLE_KEYS）', note: '跟走路同一組鍵' },
  ],

  // ---- 打開介面 ----
  panels: [
    { id: 'backpack', keys: ['B'], does: '打開／關上背包', file: 'js/backpack.js' },
    { id: 'tpad', keys: ['Tab'], does: '打開／關上 T-Pad', file: 'js/tpad.js',
      note: 'js/tab-key.js 最先擋掉瀏覽器原本的「Tab 切換焦點」' },
    { id: 'tpadMap', keys: ['M'], does: '打開／關上 T-Pad 的地圖', file: 'js/tpad-map.js',
      when: '有小地圖的時候（戰鬥區帶著記錄器，或基地）' },
    { id: 'gift', keys: ['G'], does: '對話中送禮（打開禮物選單）', file: 'js/gifts.js', when: '對話框有「送禮」按鈕時' },
  ],

  // ---- Esc：關掉視窗、打開設定 ----
  // Esc 是「誰先攔下來就歸誰」：最上層的視窗自己關掉並說「這次 Esc 用掉了」（preventDefault），
  // 都沒人用掉時才打開設定（js/save.js 的 openSettingsOnEsc）。目前分散在二十幾個檔案（memo 第九節「問題二」）。
  escape: [
    { id: 'escOpenSettings', keys: ['Esc'], does: '沒有開任何視窗時：打開設定（T-Pad 的設定頁）', file: 'js/save.js' },
    { id: 'escCloseSettings', keys: ['Esc'], does: '設定開著時：關掉設定', file: 'js/save.js' },
    { id: 'escClose', keys: ['Esc'], does: '關掉目前最上層的視窗',
      file: '各視窗自己處理：js/game.js（商店、背包、電梯選單、對話）、js/tpad.js（T-Pad：App 裡＝回主畫面）、js/backpack.js、js/gifts.js、js/missions.js（作戰桌）、js/equipment.js（開發工坊、選急救對象）、js/team.js、js/sentry.js、js/build.js（放建築）、js/canvas-mouse.js（隊員擺位）、js/achievements.js、js/memory-doors.js、js/graffiti.js、js/practice.js、js/party.js、js/difficulty.js（選難度）、js/tutorial.js、js/item-intro.js、js/camp-interactions.js、js/camp-supply.js、js/costumes.js、js/gacha.js、js/claw-machine.js、js/bestiary.js、js/pc-desktop.js、js/target-practice.js、js/meal.js、js/save-restore.js、js/tpad-map.js、js/final-ending.js、js/workshop-tutorial.js' },
  ],

  // ---- 介面裡的操作（視窗開著時才有用）----
  inPanels: [
    { id: 'dialogueNext', keys: ['Space', 'Enter'], does: '對話：下一句', file: 'js/game.js（advanceDialogue）' },
    { id: 'dialogueChoice', keys: ['W', 'A', 'S', 'D', '↑', '←', '↓', '→'], does: '對話選項：換選哪一個', file: 'js/game.js' },
    { id: 'elevatorFloor', keys: ['W', 'S', '↑', '↓'], does: '電梯選單：選樓層（Space／Enter＝確定）', file: 'js/game.js' },
    { id: 'backpackMove', keys: ['↑', '←', '↓', '→'], does: '背包：在格子之間移動（Enter＝使用）', file: 'js/backpack.js' },
    { id: 'backpackDrop', keys: ['Delete', 'Backspace'], does: '背包：把選到的道具放在地上', file: 'js/backpack.js' },
    { id: 'giftPicker', keys: ['←', '→', '↑', '↓', 'Enter'], does: '禮物選單：左右選禮物、上下換分類、Enter 送出', file: 'js/gifts.js' },
    { id: 'missionSortie', keys: ['Enter'], does: '作戰桌：出勤到選好的區域', file: 'js/missions.js' },
    { id: 'tpadBestiary', keys: ['←', '→'], does: 'T-Pad 怪物圖鑑：換一隻', file: 'js/tpad.js' },
    { id: 'settingsTabs', keys: ['↑', '↓', 'Home', 'End'], does: '設定選單：換分頁', file: 'js/save.js' },
    { id: 'memoryChoice', keys: ['←', '→', 'A', 'D', 'Tab', 'Space', 'Enter'], does: '記憶之門的選擇視窗：換按鈕、確定', file: 'js/memory-doors.js' },
    { id: 'tutorialAsk', keys: ['Space', 'Enter', 'Esc'], does: '要不要看新手教學：Space／Enter＝要看，Esc＝不看', file: 'js/tutorial.js' },
    { id: 'tutorialNext', keys: ['Space', 'Enter'], does: '新手教學：看完這一步的說明，到下一步', file: 'js/tutorial.js' },
    { id: 'itemIntro', keys: ['Space', 'Enter', 'Esc'], does: '「獲得新東西」說明視窗：關掉', file: 'js/item-intro.js' },
    { id: 'costumes', keys: ['←', '→'], does: '衣櫃：預覽的人物轉方向（Esc 關掉；衣服用滑鼠選）', file: 'js/costumes.js' },
    { id: 'gacha', keys: ['Esc'], does: '扭蛋機：只有 Esc 關掉（轉扭蛋用滑鼠；開著時其他按鍵都不會傳給遊戲）', file: 'js/gacha.js' },
    { id: 'bestiary', keys: ['←', '→'], does: '怪物圖鑑（2F 電腦）：換一隻', file: 'js/bestiary.js' },
    { id: 'campPlan', keys: ['Space', 'Enter'], does: '營地帳篷的視窗：按下目前選到的按鈕', file: 'js/camp-interactions.js' },
    { id: 'campSupply', keys: ['Space', 'Enter', 'Esc'], does: '營地物資箱的視窗：關掉', file: 'js/camp-supply.js' },
  ],

  // ---- 劇情、結局（播放中會攔下所有按鍵，不會傳給遊戲）----
  story: [
    { id: 'storyNext', keys: ['Space', 'Enter'], does: '劇情：下一頁；自由行動時＝開門／關掉自言自語', file: 'js/story-scene.js、js/story-kai.js（改版劇情）' },
    { id: 'storyWalk', keys: ['W', 'A', 'S', 'D', '↑', '←', '↓', '→'], does: '劇情自由行動：走路', file: 'js/story-walk.js、js/story-kai.js（KEY_DIR）' },
    { id: 'storyChoice', keys: ['1', '2', '3', '4', '5', '6', '7', '8', '9'], does: '劇情選項：選第幾個', file: 'js/story-scene.js' },
    { id: 'storyTab', keys: ['Tab'], does: '劇情畫面：在按鈕之間切換', file: 'js/story-scene.js' },
    { id: 'endingWalk', keys: ['W', 'A', 'S', 'D', '↑', '←', '↓', '→', 'Shift', 'Space', 'Enter'], does: '最終結局：走路、Shift 跑、Space／Enter 互動', file: 'js/final-ending.js（FE_KEYMAP）' },
  ],

  // ---- 小遊戲（各自一套，開著時按鍵不會傳給遊戲）----
  minigames: [
    { id: 'claw', keys: ['←', '→', 'A', 'D', 'Space', 'Enter', 'Esc'], does: '夾娃娃機：左右移動爪子、Space 下爪、Enter 投幣、Esc 離開', file: 'js/claw-machine.js' },
    { id: 'targetPractice', keys: ['R', 'N', 'Esc'], does: '射擊練習：R 換彈、N 換新靶紙、Esc 離開（滑鼠射擊）', file: 'js/target-practice.js' },
    { id: 'pcDesktop', keys: ['Enter', 'Esc'], does: '電腦桌面：Enter 打開選到的程式、Esc 關掉最上面的視窗（都關了再按＝關機）', file: 'js/pc-desktop.js' },
    { id: 'snake', keys: ['方向鍵／WASD', 'Space', 'P', 'Enter'], does: '貪食蛇：方向、暫停、重新開始', file: 'js/pc-arcade.js（PCS_DIRS）' },
    { id: 'tetris', keys: ['←', '→', '↓', 'A', 'D', 'S', '↑', 'W', 'X', 'Z', 'Space', 'C', 'Shift'], does: '俄羅斯方塊：移動、↑／W／X 右轉、Z 左轉、Space 直接落下、C／Shift 保留', file: 'js/pc-arcade.js' },
    { id: 'pinball', keys: ['Z', '←', '左 Shift', '/', '→', '右 Shift', 'Space', '↓', 'P', 'Enter'], does: '彈珠檯：左擋板、右擋板、Space／↓ 按住拉彈簧放開發射、P 暫停、Enter 重新開始', file: 'js/pc-pinball.js（PCP_KEYS）' },
  ],

  // ---- 滑鼠（戰場）----
  mouse: [
    { id: 'shoot', keys: ['左鍵'], does: '點空地＝開槍（按住連射、朝游標方向）；放建築、確認選單', file: 'js/canvas-mouse.js' },
    { id: 'aim', keys: ['Ctrl＋左鍵'], does: '原地瞄準開槍（不開選單、不放建築）', file: 'js/canvas-mouse.js' },
    { id: 'switchAmmo', keys: ['滾輪'], does: '換子彈（一般子彈、照明彈、燃燒彈、麻醉彈、漆彈…）', file: 'js/flare.js' },
    { id: 'groundMenu', keys: ['右鍵（點一下）'], does: '點地面＝召喚選單；放建築中＝取消', file: 'js/canvas-mouse.js、js/ground-menu.js',
      note: '跟下面的「右鍵按住」是同一顆鍵，靠按多久分辨（memo 第九節「問題三」，要跟 nakedwind 討論）' },
    { id: 'grab', keys: ['右鍵（按住）'], does: '抓起隊友、搬建築', file: 'js/grab.js' },
    { id: 'arrange', keys: ['左鍵拖曳'], does: '基地裡擺放隊員位置', file: 'js/canvas-mouse.js' },
    { id: 'clearSlot', keys: ['右鍵（點快捷欄、建築列）'], does: '清掉那一格', file: 'js/quick-slots.js、js/build.js' },
  ],

  // ---- 其他 ----
  other: [
    { id: 'crispScale', keys: ['F9'], does: '開關「平滑放大」（畫面縮放的鋸齒處理，預設關）', file: 'js/crisp-scale.js' },
  ],
};
