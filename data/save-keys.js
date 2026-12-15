// ============================================================
//  存檔清單：「不是玩家進度」的存檔（2026-12-15 盤點）
//
//  ★ 這是給人和檢查工具（tools/check-saves.py）看的，遊戲不會讀，所以沒有放進任何 HTML 的 <script>。
//
//  每個存檔先問一句：「玩家按下開新遊戲，這個東西該不該消失？」
//  ・該消失（背包、任務、服裝…）＝玩家進度 → 登記在 js/new-game.js 的 progressKeys，不要寫在這裡
//  ・不該消失，或跟玩家無關 → 登記在這裡，寫明為什麼
//
//  kind（類別）：
//  ・'setting'＝玩家的設定、習慣：開新遊戲要留著
//  ・'system' ＝遊戲自己運作用的：開新遊戲的流程、備份、存檔欄位
//  ・'editor' ＝編輯器的暫存，玩家不會用到
//  ・'pending'＝還沒決定要不要清掉
//  prefix: true＝這只是名稱的開頭，後面會再接編號或代號
//
//  這裡只列「遊戲主頁會用到」的。只有編輯器自己在用的存檔不用登記，檢查工具也會略過。
//  每一項請寫成一行，檢查工具是一行一行讀的。
// ============================================================
const SAVE_KEYS_OTHER = {

  // ---- 還沒決定 ----
  'tudrc_ending_seen_v1': { kind: 'pending', why: '看過的結局（js/final-ending.js）：像破台紀錄，等 nakedwind 確認是不是刻意永久保留' },
  'tudrc_pc_gifts_v1': { kind: 'pending', why: '打開過的電腦禮物（js/pc-spider.js），T-Pad「回憶」可以重看：正式版會清掉，先不處理（Js，2026-12-15）' },
  'tudrc_meal_invite_cd_v1': { kind: 'pending', why: '邀請吃飯的冷卻（js/meal-invite.js）：照理該清掉，現在會留著；只有 10 分鐘，影響很小，先不動' },

  // ---- 玩家的設定、習慣 ----
  'tudrc-settings-v1': { kind: 'setting', why: '設定畫面的選項，例如音量（js/save.js）' },
  'tudrc_base_music_v1': { kind: 'setting', why: '基地音樂選哪一首（js/music.js）' },
  'tudrc_crisp_scale_v2': { kind: 'setting', why: '「平滑放大」開關（js/crisp-scale.js）' },
  'tudrc_bestiary_sort_v1': { kind: 'setting', why: '怪物圖鑑的排序方式（js/bestiary.js）' },
  'tudrc_base_minimap_hidden': { kind: 'setting', why: '基地小地圖有沒有收起來（js/base-minimap.js）' },
  'tudrc_nav_minimap_hidden': { kind: 'setting', why: '戰鬥地圖的小地圖有沒有收起來（js/tpad-map.js）' },
  'tudrc_minimap_pos': { kind: 'setting', why: '小地圖拖到畫面哪裡（js/tpad-map.js）' },
  'tudrc_hud_collapsed': { kind: 'setting', why: '畫面上的隊伍欄有沒有收合（js/team.js）' },
  'tudrc_graffiti_color_v1': { kind: 'setting', why: '塗鴉上次選的顏色（js/graffiti.js）' },
  'tudrc_graffiti_custom_v1': { kind: 'setting', why: '玩家自己畫的塗鴉圖案（js/graffiti.js）：刻意留著。已經畫在牆上的塗鴉是另一份，那份算進度' },
  'tudrc_practice_v1': { kind: 'setting', why: '訓練室上次選的隊員、史萊姆、數量（js/practice.js）' },

  // ---- 遊戲自己運作用的 ----
  'tudrc-new-game-request-v1': { kind: 'system', why: '重新整理後要做什麼：開新遊戲、讀存檔欄位、進測試模式（js/new-game.js）' },
  'tudrc-new-game-map-v1': { kind: 'system', why: '開新遊戲要從哪張地圖開始（js/new-game.js）' },
  'tudrc-new-game-difficulty-v1': { kind: 'system', why: '選難度畫面選的難度，重新整理後才寫進進度（js/new-game.js）' },
  'tudrc-before-new-game-v1': { kind: 'system', why: '開新遊戲前的備份；現在放 IndexedDB，這是舊位置和放不進去時的備案（js/new-game.js）' },
  'tudrc-before-test-v1': { kind: 'system', why: '進測試模式前的進度備份（js/new-game.js）' },
  'tudrc-test-active-v1': { kind: 'system', why: '測試模式還沒正常結束的記號，下次開遊戲時還原進度（js/new-game.js）' },
  'tudrc-test-mode-v1': { kind: 'system', why: '這個分頁正在測試模式（js/new-game.js）' },
  'tudrc-save-slots': { kind: 'system', why: '存檔欄位 1～6 和開新遊戲前的備份，放在 IndexedDB（js/new-game.js）：每一欄是整份玩家進度＋當下的戰場' },
  'tudrc-save-slot-v1-': { kind: 'system', prefix: true, why: '存檔欄位的舊位置，開遊戲時自動搬到 IndexedDB（js/new-game.js）' },
  'tudrc_team_': { kind: 'system', prefix: true, why: '每一隊名單的名稱開頭（js/team.js）。名單本身是進度：data/missions.js 的 SQUADS 每多一隊，就要在 progressKeys 加 tudrc_team_<隊伍代號>_v1（檢查工具會查）' },

  // ---- 編輯器：正常開遊戲也會讀到 ----
  // 故意的，方便邊調邊試。有還沒存到專案的修改時，自己看到的碰撞、遮擋會跟玩家不同
  'td-object-editor-v1': { kind: 'editor', why: '物件編輯器的暫存（js/prop-collisions.js、js/storage-lockers.js 會讀）' },
  'tudrc_tile_collisions_draft_v1': { kind: 'editor', why: '素材碰撞的暫存（js/tile-collisions.js）' },
  'tudrc_tile_depths_draft_v1': { kind: 'editor', why: '素材「人物遮擋線」的暫存（js/tile-collisions.js）' },
  'tudrc_surface_tags_draft_v1': { kind: 'editor', why: '素材是牆還是地板的暫存（js/surface-tags.js）' },
  'tudrc_surface_walltop_draft_v1': { kind: 'editor', why: '牆頂有幾列的暫存（js/surface-tags.js）' },

  // ---- 編輯器：從編輯器按「預覽遊戲」才會讀 ----
  'tudrc_map_preview_v1': { kind: 'editor', why: '要預覽的地圖（js/maploader.js）' },
  'tudrc_monsters_v1': { kind: 'editor', why: '怪物（js/monster-data.js）' },
  'tudrc_slime_variants_v1': { kind: 'editor', why: '史萊姆種類（js/monster-data.js）' },
  'tudrc_boss_settings_v1': { kind: 'editor', why: 'BOSS 數值（js/monster-data.js）' },
  'tudrc_elite_settings_v1': { kind: 'editor', why: '菁英體（js/monster-data.js）' },
  'tudrc_difficulty_settings_v1': { kind: 'editor', why: '難度的倍率設定（js/monster-data.js）。玩家選的難度是另一份，那份算進度' },
  'tudrc_chairs_v1': { kind: 'editor', why: '椅子（js/chair-data.js）' },
  'tudrc_elevators_v1': { kind: 'editor', why: '電梯（js/elevator-data.js）' },
  'tudrc_costume_placement_v1': { kind: 'editor', why: '服裝擺放（js/costume-draw.js）。玩家擁有的服裝是另一份，那份算進度' },
  'tudrc_npc_chats_v1': { kind: 'editor', why: 'NPC 閒聊（js/npc-chats.js）' },
  'tudrc_npc_locations_v1': { kind: 'editor', why: '基地裡每個人平常在哪（js/sentry.js）' },
  'tudrc_sound_files_v1': { kind: 'editor', why: '音效用哪個檔案（js/sfx.js）' },
  'tudrc_sound_gain_v1': { kind: 'editor', why: '各音效的音量（js/sfx.js）' },
  'tudrc_sound_clips_v1': { kind: 'editor', why: '音效剪輯（js/sfx.js）' },
  'tudrc_sound_bossvoice_v1': { kind: 'editor', why: 'BOSS 嗓音（js/sfx.js）' },
  'tudrc_story_scenes_v1': { kind: 'editor', why: '劇情編輯器（js/story-scene.js）' },
  'tudrc_story_filters_v1': { kind: 'editor', why: '劇情濾鏡（js/story-scene.js）' },
  'tudrc_story_kai_v1': { kind: 'editor', why: '劇情編輯器（改）（js/story-kai.js）' },

  // ---- 編輯器：其他 ----
  'tudrc_editor': { kind: 'editor', why: '編輯器的資料庫，放在 IndexedDB（js/asset-moves.js 開遊戲時會看）' },
  'tudrc_asset_moves_applied': { kind: 'editor', why: '素材搬家後，暫存裡的路徑更新到哪一次（js/asset-moves.js）' },
  'tudrc_backup__': { kind: 'editor', prefix: true, why: '素材搬家前的暫存備份（js/asset-moves.js）' },
  'tudrc_preview_bg_mute_v1': { kind: 'editor', why: '預覽時要不要靜音（js/preview-mute.js）' },
};

// 用變數代表名稱、檢查工具看不出是哪個存檔的地方。看過確定沒問題才加進來：「檔案」: ['寫法', …]
const SAVE_KEYS_DYNAMIC = {
  'js/new-game.js': ['key', 'OLD_SLOT_KEY(n)'],   // 把 progressKeys 整批清掉、備份、還原；舊存檔欄位搬家
  'js/save.js': ['key'],   // 存進存檔欄位時，把 progressKeys 整批複製
  'js/save-restore.js': ['k'],   // 備份／還原檔案：tudrc、sentinel 開頭的全部一起處理
  'js/combat-progress.js': ['key'],   // 開遊戲時，把舊存檔欄位和備份裡的戰場資料縮小
  'js/asset-moves.js': ['k'],   // 素材搬家後，把所有存檔裡的舊路徑換成新的
  'js/team.js': ['squadTeamStore(squad)', 'squadTeamStore(other)'],   // 每一隊的名單（檢查工具另外用 SQUADS 查）
};
