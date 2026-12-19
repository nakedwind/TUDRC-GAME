/* ===== 空白鍵（Enter）互動清單 =====
   溫特走到東西旁邊時，「頭上顯示什麼提示」和「按空白鍵做什麼」都照這一份清單，所以兩邊不會對不上。
   （2026-12-15 以前分開寫在 js/render.js 和 js/game.js，順序不一樣時會變成提示寫 A、按下去做 B。）

   ・清單由上往下找，第一個「在旁邊」的就是它 → **排在越上面，優先權越高**。
   ・每一筆：
       id      名稱（看得懂就好）
       find    在旁邊嗎？在的話回傳那個東西，不在就回傳空的
       prompt  頭上的提示 { x, y, label }；沒寫這一行＝按得到、但不顯示提示（例如樓梯本來就有箭頭）
       run     按下空白鍵要做的事；回傳 false＝沒做成，繼續往下找下一個
   ・新增一種互動物件：在這裡加一筆就好，不用再改 js/game.js 和 js/render.js。
   ・隊員的急救（F）、疏導（C）是別的按鍵，不在這份清單裡。
   ・按住空白鍵連續撿東西在 js/portals.js 的 holdPickupTick。

   用到的地方：js/game.js 的按鍵處理呼叫 runInteraction()，js/render.js 的 drawInteractionPrompts 呼叫 interactionPrompt()。 */

const INTERACTIONS = [
  // ---- ① 救命、撿東西 ----
  { id: '溺水', find: () => poolPlayerDrowning(),   // 溺水中：原地坐上救生圈，最優先（js/pool-tide.js、js/swim-ring.js）
    prompt: () => ({ x: G.player.x, y: G.player.y + 50, label: POOL_TIDE.ringPrompt }),
    run: () => useSwimRingNearPlayer() },
  { id: '異質碎片', find: () => shardNearPlayer(),   // js/ore.js
    prompt: s => ({ x: s.x, y: s.y - 26, label: '拾取' }),
    run: () => pickShardsNearPlayer() },
  { id: '地上的道具', find: () => pickupPropNearPlayer(),   // js/storage-lockers.js
    prompt: q => ({ x: q.px ?? q.x, y: q.top - 6, label: storagePropPrompt(q) }),   // px：置物箱這類圖不在正中間的，泡泡照圖本身的中間放（js/storage-lockers.js 的 PROP_ART_CX）
    run: () => useStoragePropNearPlayer(isPickupProp) },
  { id: '雞', find: () => chickenPrompt(),   // 放下雞／撿鳥巢的蛋／抱起雞（js/chickens.js）
    prompt: q => ({ x: q.x, y: q.y, label: q.label }),
    run: () => useChickenNearPlayer() },
  // 慶功宴進行中：空白鍵一律交給慶功宴（點餐、送餐、冰箱、爐子……，js/party.js 包在 useMealNearPlayer 裡）。
  // 慶功宴時 mealPrompt() 故意回傳空的，所以不能拿它判斷「在旁邊」，不然空白鍵整個沒反應；提示由 js/party.js 自己畫。
  { id: '餐廳', find: () => partyOn() ? { party: true } : mealPrompt(),   // 拿餐盤、裝菜、坐下用餐、吃、回收（js/meal.js）
    prompt: m => m.party ? null : ({ x: m.x, y: m.y, label: m.label, dish: m.dish }),   // dish：站在打飯台前＝提示框加上菜的圖和加成
    run: () => useMealNearPlayer() },
  { id: '跑來打招呼', find: () => greeterNearPlayer(),   // 好感度高的隊員自己跑來、在等溫特：比旁邊的東西優先，按下去就跟他說話、拿小禮物（js/favor-reach.js）
    prompt: a => ({ x: a.x, y: promptTopAbove(a, a.y - 57 + (a.kind === 'tower' ? 0 : NPC_LABEL_DY[a.id] || 0)), label: '與 ' + (dialogueProfile(a) || { name: '角色' }).name + ' 對話', person: true }),
    run: a => openDialogue(a) },

  // ---- ② 換地圖、跨越地形 ----
  { id: '電梯', find: () => G.running && !G.player.sitting ? elevatorNearPlayer() : null,
    prompt: e => ({ x: e.x, y: e.top, label: e.mode === 'opening' ? '開門中……' : e.mode === 'inside' ? '選擇樓層' : '電梯' }),
    run: e => {
      if (e.mode === 'closed') { startElevatorOpen(e.stamp); sfx('elevator'); setTimeout(() => finishElevatorOpen(e.stamp), 550); }
      else if (e.mode === 'inside') openElevatorMenu();
    } },
  { id: '出入口', find: () => G.running && !G.player.sitting ? portalNearPlayer() : null,   // js/portals.js
    // at＝同地圖傳送點：不顯示地圖名稱；樓梯不顯示提示（已經有箭頭，走進去會自動上下樓）
    prompt: n => isStairPortal(n.portal) ? null : { ...portalPromptSpot(n), label: n.portal.locked ? '鎖住了' : n.portal.at ? '進入' : '進入 ' + portalTargetName(n.portal) },
    run: n => enterPortal(n.portal) },
  { id: '梯子', find: () => ladderNearPlayer(),   // 坐救生圈到梯子底下：收起救生圈爬上去（js/swim-ring.js）
    prompt: l => ({ x: l.x, y: l.topY - 6, label: LADDER.prompt }),
    run: () => useLadderNearPlayer() },
  { id: '捷運軌道', find: () => trackJumpSpot(),   // 【跳下】【跳上】（js/mrt-track.js）
    prompt: s => ({ x: G.player.x, y: G.player.y - 40, label: s.label }),
    run: () => useTrackJump() },
  { id: '地板裂縫', find: () => crackJumpSpot(),   // 最終 BOSS 戰（js/crack-jump.js）
    prompt: s => ({ x: G.player.x, y: G.player.y - 40, label: s.label }),
    run: () => useCrackJump() },
  { id: '跳下平台', find: () => poolPlatformJumpSpot(),   // 站在抽乾的平台邊上（js/pool-platform.js）
    prompt: q => ({ x: q.x, y: q.y - CELL / 2, label: POOL_PLATFORM.jump.prompt }),
    run: () => usePoolPlatformJump() },
  { id: '上岸到平台', find: () => poolPlatformNearPlayer(),   // 坐救生圈到抽水機平台旁邊（js/pool-platform.js）
    prompt: q => ({ x: q.x, y: q.y - 6, label: POOL_PLATFORM.prompt }),
    run: () => usePoolPlatformNearPlayer() },
  { id: '收起泳圈', find: () => swimRingShoreSpot(),   // 坐救生圈划到深水區邊上（js/swim-ring.js）
    prompt: q => ({ x: q.x, y: q.y - CELL / 2, label: SWIM_RING.shorePrompt }),
    run: () => useSwimRingShore() },
  { id: '下水', find: () => hasSwimRing() ? deepWaterToEnter() : null,   // 身上有泳圈、站在深水區旁邊；沒有泳圈的在清單最後面
    prompt: () => deepWaterPrompt(),
    run: () => useSwimRingNearPlayer() },

  // ---- ③ 地圖上的物件 ----
  { id: '置物箱、電源、發電機', find: () => storagePropNearPlayer(),   // js/storage-lockers.js
    prompt: q => ({ x: q.px ?? q.x, y: q.top - 6, label: storagePropPrompt(q) }),   // px：置物箱這類圖不在正中間的，泡泡照圖本身的中間放（js/storage-lockers.js 的 PROP_ART_CX）
    run: () => useStoragePropNearPlayer() },
  { id: '營地', find: () => campInteractionNearPlayer(),   // js/camp-interactions.js
    prompt: c => ({ x: c.x, y: c.top - 6, label: c.kind === 'retreat' ? '更動作戰計畫' : c.kind === 'supply' ? '物資箱' : '補充彈藥' }),
    run: () => useCampInteractionNearPlayer(true) },
  { id: '補彈藥箱', find: () => ammoRefillNearPlayer(),   // 營地的彈藥箱；訓練室的是試用彈藥（js/flare.js、js/practice.js）
    prompt: c => ({ x: c.x, y: c.top - 6, label: isPracticeMap() ? (trialAmmo() ? '試用彈藥：開著' : '打開訓練用彈藥箱') : '打開彈藥箱' }),
    run: () => useAmmoRefillNearPlayer() },
  { id: '彈藥箱', find: () => ammoCrateNearPlayer(),   // 只能開一次（js/flare.js）
    prompt: c => ({ x: c.x, y: c.top - 6, label: '打開彈藥箱' }),
    run: () => useAmmoCrateNearPlayer() },
  { id: '鐵門', find: () => ironGateNearPlayer(),   // js/iron-gate.js
    prompt: g => ({ x: g.x, y: g.top - 6, label: g.o.gateSide === g.side ? '關閉鐵門' : '開啟' + (g.side === 'left' ? '左' : '右') + '側鐵門' }),
    run: () => toggleIronGateNearPlayer() },
  { id: '訓練室的門', find: () => practiceDoorNear(),   // js/practice.js
    prompt: d => ({ x: d.x, y: d.top - 6, label: practiceDoorPrompt() }),
    run: () => usePracticeDoorNearPlayer() },
  { id: '回憶的光圈', find: () => memorySpotNearPlayer(),   // 解開的記憶之門，房間中間的地板（js/memory-doors.js）
    prompt: d => ({ x: d.spot.x, y: G.player.y - 40, label: MEMORY_SPOT.prompt }),
    run: d => openMemoryChoice(d) },
  { id: '門', find: () => doorNearPlayer(),   // 手動門、記憶之門、要鑰匙的門（js/doors.js）
    prompt: d => ({ x: doorPromptX(d.stamp, d.x), y: d.top - 6, label: doorPrompt(d) }),   // 泡泡對準門（js/doors.js 的 doorPromptX）
    run: () => toggleDoorNearPlayer() },
  { id: '捷運閘門、封鎖入口', find: () => mrtLockNearPlayer(),   // js/mrt-locks.js
    prompt: l => ({ x: l.x, y: mrtLabelY(l), label: mrtLockPrompt(l) }),
    run: () => useMrtLockNearPlayer() },
  { id: '聽閒聊', find: () => npcChatNearPlayer(),   // js/npc-chats.js
    prompt: m => ({ x: m.x, y: m.top, label: '聽閒聊' }),
    run: () => useNpcChatNearPlayer() },
  { id: '衣櫃', find: () => wardrobeNearPlayer(),   // js/costumes.js
    prompt: w => ({ x: w.x, y: w.top - 4, label: '換裝' }),
    run: () => useWardrobeNearPlayer() },
  { id: '扭蛋機', find: () => gachaNearPlayer(),   // js/gacha.js
    prompt: g => ({ x: g.x, y: g.top - 4, label: '扭蛋' }),
    run: () => useGachaNearPlayer() },
  { id: '夾娃娃機', find: () => clawNearPlayer(),   // js/claw-machine.js
    prompt: c => ({ x: c.x, y: c.top - 4, label: clawPromptLabel(c) }),
    run: () => useClawNearPlayer() },
  { id: '2F 的電腦', find: () => bestiaryNearPlayer(),   // 電腦桌面（js/bestiary.js、js/pc-desktop.js）
    prompt: b => ({ x: b.x, y: b.top - 4, label: '使用電腦' }),
    run: () => useBestiaryNearPlayer() },
  { id: '爐灶', find: () => stoveNearPlayer(),   // js/cooking.js；正在煮：提示往上，不蓋到進度圈
    prompt: c => ({ x: c.x, y: c.top - (cookingPots.some(p => p.stamp === c.stamp) ? 26 : 4), label: '烹飪' }),
    run: () => useStoveNearPlayer() },
  { id: '置物櫃', find: () => cabinetNearPlayer(),   // js/storage-cabinet.js
    prompt: c => ({ x: c.x, y: c.top - 4, label: '打開' + cabinetDefFor(c.stamp).name }),
    run: () => useCabinetNearPlayer() },
  { id: '裝備箱', find: () => armorChestNearPlayer(),   // js/backpack.js
    prompt: c => ({ x: c.x, y: c.top - 4, label: '整理裝備' }),
    run: () => useArmorChestNearPlayer() },
  { id: '射擊練習的桌子', find: () => targetTableNearPlayer(),   // js/target-practice.js
    prompt: t => ({ x: t.x, y: t.top - 4, label: '練習射擊' }),
    run: () => useTargetTableNearPlayer() },
  { id: '海報', find: () => posterNearPlayer(),   // js/posters.js
    prompt: s => ({ x: s.x, y: s.top - 4, label: '查看' + s.cfg.title }),
    run: () => usePosterNearPlayer() },
  { id: '鎖住的房門', find: () => lockedDoorNearPlayer(),   // 溫特說「好像被鎖住了」（js/locked-doors.js）
    prompt: d => ({ x: d.x, y: d.top - 4, label: '開門' }),
    run: () => tryLockedDoorNearPlayer() },
  { id: '只是圖片的門', find: () => pictureDoorNearPlayer(),   // 例如池核的門：只播打不開的音效，不顯示提示（js/doors.js）
    run: () => tryPictureDoorNearPlayer() },
  { id: '作戰桌', find: () => missionTableUsable(),   // 旁邊的椅子或人更近時讓給它們（js/missions.js）
    prompt: t => ({ x: t.x, y: t.top, label: t.label || '作戰桌' }),
    run: () => openMissionBoard() },
  { id: '販賣機', find: () => vendingNearPlayer(),   // 以下四種商店都在 js/shop.js
    prompt: v => ({ x: v.x, y: v.top, label: vendingLabelOf(v.id) }),
    run: () => openVendingMachine() },
  { id: '飲料店', find: () => drinkShopNearPlayer(),
    prompt: s => ({ x: s.x, y: s.top, label: '飲料店' }),
    run: () => openDrinkShop() },
  { id: '後室商店', find: () => backroomShopNearPlayer(),
    prompt: s => ({ x: s.x, y: s.top, label: '後室商店' }),
    run: () => openBackroomShop() },
  { id: '結帳櫃台', find: () => shopCounterNearPlayer(),
    prompt: v => ({ x: v.x, y: v.top, label: MAP_SAFE ? '商店' : '後室商店' }),
    run: () => openSupplyShop() },

  // ---- ④ 人、塗鴉、椅子 ----
  { id: '對話', find: () => talkableNearPlayer(),
    prompt: a => {
      const profile = dialogueProfile(a);
      return { x: a.x, y: promptTopAbove(a, a.y - 57 + (a.kind === 'tower' ? 0 : NPC_LABEL_DY[a.id] || 0)), label: '與 ' + (profile ? profile.name : '角色') + ' 對話', person: true };   // person：提示跟著人，不要被吸到旁邊物件的飄名字（js/render.js 的 drawInteractPrompt）
    },
    run: a => openDialogue(a) },
  { id: '塗鴉', find: () => graffitiNearPlayer(),   // js/graffiti.js
    prompt: g => ({ x: g.x, y: g.y - 14, label: graffitiErasing() ? '擦掉中……' : '擦掉塗鴉' }),
    run: g => startGraffitiErase(g) },
  { id: '椅子、床', find: () => G.player.sitting || seatNearPlayer(),   // 坐下；已經坐著＝站起來（js/sit.js）
    prompt: s => ({ x: s.x, y: s.top, label: s.prompt || '坐' }),
    run: () => toggleSit() },

  // ---- ⑤ 旁邊什麼都沒有，才說「需要泳圈」----
  // 放最後面：沒有泳圈時，水邊的箱子、開關、入口照樣按得到（2026-12-15 Js 定；以前會被「需要泳圈」搶走）
  { id: '沒有泳圈想下水', find: () => hasSwimRing() ? null : deepWaterToEnter(),
    prompt: () => poolPlatformLeaveSpot() ? deepWaterPrompt() : null,   // 只有站在救生台上才顯示「下水」；一般岸邊由溫特自己說（js/swim-ring.js 的 drawSwimRingHint）
    run: () => useSwimRingNearPlayer() },
];

// 這幾種只是順便可以做的，旁邊隊員頭上的「急救／疏導」照樣畫（js/render.js）
const INTERACT_YIELD = ['對話', '塗鴉', '椅子、床'];

// 旁邊可以下水的深水（坐著、正在失足落水的時候不算）
function deepWaterToEnter() {
  const p = G.player;
  return p.sitting || p.poolFall ? null : deepWaterNearPlayer();
}
// 下水的提示：站在救生台上＝「下水」（畫在水那邊），一般岸邊＝「進入水中」（畫在溫特身上）
function deepWaterPrompt() {
  const leave = poolPlatformLeaveSpot();
  if (leave) return { x: leave.x, y: leave.y - CELL / 2, label: POOL_PLATFORM.leavePrompt };
  const enter = swimRingEnterSpot();
  return enter && { x: enter.x, y: enter.y, label: SWIM_RING.enterPrompt };
}
// 旁邊可以對話的人。戰鬥區的隊員不算（空白鍵對他們沒作用），沒有台詞的人也不算，
// 所以旁邊站著（或躺在隔壁行軍床上）的隊員不會擋住塗鴉、椅子、床
function talkableNearPlayer() {
  const a = interactionNearPlayer();
  return a && !(a.kind === 'tower' && !MAP_SAFE) && canTalk(a) ? a : null;
}

// 現在頭上要顯示的提示 { id, x, y, label }；沒有＝null。只有「看」，不會做任何事，每一格畫面都會呼叫
function interactionPrompt() {
  if (G.player.sitting) {   // 坐著：只有餐廳的「開動！」「放下餐盤」要顯示
    const m = mealPrompt();
    return m ? { id: '餐廳', x: m.x, y: m.y, label: m.label } : null;
  }
  for (const it of INTERACTIONS) {
    const found = it.find(); if (!found) continue;
    const q = it.prompt ? it.prompt(found) : null;
    return q ? { id: it.id, ...q } : null;   // 第一個找到的就是按下去會做的；它不顯示提示，就什麼都不顯示
  }
  return null;
}
// 按下空白鍵：做清單裡第一個在旁邊的
function runInteraction() {
  for (const it of INTERACTIONS) {
    const found = it.find();
    if (found && it.run(found) !== false) return;
  }
}
