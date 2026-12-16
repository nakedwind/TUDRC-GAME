/* 結局（打倒最終 BOSS、搭上紫黑色列車之後）的設定：工作人員名單、感謝視窗、時間。
   用「🚇 結局編輯器」改（結局編輯器.html），按「💾 存到專案」就會寫進這個檔案；遊戲由 js/final-ending.js 讀這份。
   ・隊員在車廂裡說的話：對話編輯器 → 每位隊員的「結局（最後的列車）」
   ・回到應變中心艾德林說的話：對話編輯器 → 艾德林的「報告任務（通訊員）→ 結局：回到應變中心」
   ・結局音樂：音效編輯器 →「音樂」分類的 endingMusic
   ・「全部地圖控制成功」成就的名稱、說明：成就編輯器（control_all） */
const ENDING_DATA = {
  creditsTime: 80,         // 工作人員名單從下面跑到最上面要幾秒（跑完 creditsHold 秒後回應變中心）
  creditsHold: 3,          // 名單跑完後，停在車廂裡再待幾秒
  fadeIn: 1.6,             // 進入車廂時從黑畫面淡入幾秒
  chatGap: [3.5, 7],       // 隊員多久有人冒一次泡泡（秒，隨機）
  sayTime: 4.2,            // 一句泡泡停留幾秒
  sitRatio: 0.55,          // 一開始大約有多少比例的隊員坐著（其他人站著、走來走去）
  sleepChance: 0.3,       // 隊員坐下時打瞌睡的機率（閉眼、頭上飄 ZZZ；溫特按 Space 叫醒）
  walkSpeed: 110,           // 溫特走路速度（車廂圖的像素／秒）
  runSpeed: 170,           // 按住 Shift 跑步的速度
  musicVolume: 0.9,        // 結局音樂的音量倍率（再乘上設定裡的音樂音量）
  bubbleText: 16,          // 車廂裡隊員泡泡的字大小（px，泡泡框跟著一起變大；遊戲平常的泡泡是 14）
  shake: { sway: 1.2, bump: 3.5, bumpEvery: [2.5, 6] },   // 列車晃動：sway＝一直輕輕晃的大小、bump＝鐵軌接縫喀噔震一下的大小（車廂圖的像素）、bumpEvery＝幾秒震一次（隨機）
  // 工作人員名單（由上往下）：title＝大標題；sub＝小字；role＝職稱、names＝名字（可以好幾個）；gap＝空一段；cast: true＝自動列出所有登場角色
  credits: [
    { title: "台北地下災害應變中心" },
    { sub: "Taipei Underground Disaster Response Center" },
    { gap: true },
    { role: "遊戲製作", names: ["Natural wind 天然風", "Ginn Zukaa"] },
    { role: "企劃・劇本", names: ["Natural wind 天然風"] },
    { role: "角色・美術", names: ["Natural wind 天然風"] },
    { role: "程式", names: ["Claude"] },
    { role: "關卡・地圖", names: ["Natural wind 天然風", "Ginn Zukaa"] },
    { role: "音樂・音效", names: ["Pixabay 的創作者們"] },
    { gap: true },
    { role: "特別感謝", names: ["Zukaa", "參與遊戲製作", "仙貝 ", "怪物、場景繪製支援", "JJ、做一休七、毛線", "路人角色提供", "一起測試、給意見的朋友們", "還有，玩到這裡的你"] },
    { gap: true },
    { title: "本次災害控制完成！" },
    { sub: "任務完成" },
  ],
  // 回到應變中心、艾德林說完話、成就跳出之後的感謝視窗
  thanks: {
    from: "天然風",                       // 說話的人
    title: "謝謝您的遊玩！",
    text: "陪溫特和 Y102 應變編組一路走到這裡，真的辛苦了。\n應變中心會一直在這裡，想回來走走隨時歡迎！",
    button: "繼續逛應變中心",
    achvDelay: 1.2,                       // 艾德林說完話後幾秒跳出成就
    delay: 3.2,                           // 成就跳出後幾秒跳出這個視窗
  },
};
