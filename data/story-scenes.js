/* 劇情資料：由「🎬 劇情編輯器」編輯；地圖編輯器重新匯出不會覆蓋這裡。
   每段劇情用 id 當名字，map＝在哪張劇情地圖演出。座標一律是格子（欄, 列，可填小數）。 */
const STORY_SCENES = {
  "red_memory_01": {
    "map": "story_start",
    "title": "雷德回憶01",
    "zoom": 1.75,
    "subtitle": "六年前 · 臨時救護區",
    "endTitle": "「天使」的謊言",
    "darkness": true,
    "bgm": "music/雷德回憶01.mp3",
    "bgmVolume": 0.25,
    "cameras": { "左側戰場": [8, 8.5], "右側": [20, 9.5], "全景": [16, 9, 2], "床邊": [15.6, 10.4, 2.2], "耶魯": [13.6, 8.4] },
    "points": { "耶魯的床": [11.2, 7.2] },
    "portraits": { "雷德": "red_B", "溫特": "winter_B", "哨兵": "mob_B", "嚮導": "mob_A" },
    "actors": [
      { "id": "red", "sprite": "red_B", "name": "雷德", "bed": [14, 10], "wounded": true },
      { "id": "winter", "sprite": "winter_B", "name": "溫特", "at": [23.9, 18.1], "dir": "left", "speed": 90, "hidden": true }
    ],
    "wounded": [{ "bed": [11, 10] }, { "bed": [16, 12] }, { "bed": [19, 12] }],
    "monsters": [
      { "id": "牆洞", "type": "lifeform", "at": [5.9, 7.5], "face": "right" },
      { "id": "破牆", "type": "lifeform", "at": [2.4, 12], "face": "right" },
      { "id": "右側", "type": "lifeform", "at": [26.5, 12.2], "face": "left" },
      { "id": "怪物4", "type": "lifeform", "at": [5.8, 5], "face": "right" },
      { "id": "怪物5", "type": "lifeform", "at": [29.4, 7.2], "face": "left" },
      { "id": "怪物6", "type": "lifeform", "at": [29.8, 9.8], "face": "left" }
    ],
    "shooters": [
      { "at": [8.5, 6], "dir": "left", "shoot": "牆洞" },
      { "at": [8.7, 8], "dir": "left", "shoot": "牆洞" },
      { "at": [5.5, 12.3], "dir": "left", "shoot": "破牆" },
      { "at": [23.6, 12.2], "dir": "right", "shoot": "右側" }
    ],
    "medics": [
      {
        "route": [
          { "at": [10.2, 10.9], "wait": 3.2, "face": "right", "heal": true },
          { "at": [12.6, 8.9], "wait": 0.6, "face": "right" },
          { "at": [16.8, 12.2], "wait": 3, "face": "front", "heal": true },
          { "at": [19.7, 12.2], "wait": 3.2, "face": "front", "heal": true },
          { "at": [17.2, 7.4], "wait": 0.8, "face": "left" }
        ]
      },
      {
        "delay": 1.2,
        "route": [
          { "at": [21.5, 11.6], "wait": 2, "face": "front" },
          { "at": [16.6, 7], "wait": 1.6, "face": "right" },
          { "at": [24.2, 11.4], "wait": 1.8, "face": "right" }
        ]
      },
      {
        "delay": 2.4,
        "route": [
          { "at": [11, 4.6], "wait": 1.6, "face": "front" },
          { "at": [13.4, 5.1], "wait": 2.4, "face": "right" },
          { "at": [10, 7.6], "wait": 2.6, "face": "right" }
        ]
      }
    ],
    "beats": [
      { "speaker": "", "text": "六年前。\n後室與地下街融合後的第 4112 天。", "camera": "左側戰場", "wait": 2.2 },
      { "speaker": "哨兵", "text": "生命體又冒出來了！\n守住拒馬！別讓牠們進救護區！", "wait": 0.4 },
      { "speaker": "", "text": "槍聲始終沒有停。\n臨時救護區裡，嚮導們在行軍床之間奔走，才替一個人止住血，另一邊又傳來呼救。", "camera": "右側", "wait": 1.6 },
      { "speaker": "嚮導", "text": "這邊還有重傷員！\nS 級的支援到了沒有？", "camera": "全景", "wait": 0.6 },
      { "speaker": "", "text": "一名白衣嚮導穿過煙塵，快步走向雷德躺的行軍床。", "camera": "床邊", "move": { "winter": [14.8, 10.3] }, "wait": 2.6 },
      { "speaker": "溫特", "text": "中間那名哨兵嗎？交給我。", "face": { "winter": "front" }, "heal": { "from": "winter", "to": "red" }, "wait": 0.6 },
      { "speaker": "嚮導", "text": "對！紅標傷員還剩他！\n溫特嚮導，拜託你了！", "wait": 0.3 },
      { "speaker": "溫特", "text": "……該死，傷口這麼深。\n怎麼到現在還沒止住血？", "wait": 0.3 },
      { "speaker": "嚮導", "text": "傷員太多了……他有自癒能力，我們以為還能撐住，才先去救其他人……", "wait": 0.3 },
      { "speaker": "溫特", "text": "這個失血量，哪裡還撐得住……\n幫我按住這裡。快。", "wait": 0.3 },
      { "speaker": "", "text": "雷德的眼皮動了動。\n他費力地睜開眼睛，模糊的光裡，有個人正俯身看著他。", "wait": 0.3 },
      { "speaker": "雷德", "text": "……我死了嗎？\n怎麼……有這麼漂亮的天使……", "eyes": { "red": "open" }, "wait": 1 },
      { "speaker": "溫特", "text": "別說話。你傷得很重，我正在替你治療。", "wait": 0.3 },
      { "speaker": "雷德", "text": "治療……？\n……對了。我們……被襲擊了……", "wait": 0.3 },
      { "speaker": "", "text": "雷德忽然抓住溫特的手，掙扎著想要撐起身體。", "wait": 0.3 },
      { "speaker": "雷德", "text": "天使……先別管我……\n救他……先救我的隊友……", "wait": 0.3 },
      { "speaker": "雷德", "text": "我自己會好起來……他不會……\n耶魯……拜託你……\n先救耶魯……", "wait": 0.3 },
      { "speaker": "溫特", "text": "別起來！傷口會裂開。\n先躺好，聽見沒有？", "wait": 0.3 },
      {
        "speaker": "",
        "text": "溫特按住雷德的肩膀，順著他的視線望去。\n那張行軍床上，白布已經蓋過了頭。",
        "camera": "耶魯",
        "face": { "winter": "耶魯的床" },
        "heal": false,
        "hush": true,
        "wait": 1.8
      },
      { "speaker": "溫特", "text": "…………", "camera": "床邊", "face": { "winter": "front" }, "wait": 1.4 },
      { "speaker": "", "text": "雷德仍緊緊抓著他的手，等著回答。\n溫特轉回頭，勉強擠出一點笑容。", "wait": 0.6 },
      { "speaker": "溫特", "text": "別擔心……你的隊友已經沒事了。\n", "heal": { "from": "winter", "to": "red" }, "wait": 0.9 },
      { "speaker": "溫特", "text": "現在輪到你了。\n所以躺好，讓我幫你治療......。", "wait": 0.3 },
      { "speaker": "雷德", "text": "……真的？……太好了……謝謝……", "wait": 0.3 },
      { "speaker": "", "text": "抓著溫特的手漸漸鬆開。\n雷德閉上眼睛，再次失去了意識。", "eyes": { "red": "closed" }, "wait": 1 },
      { "speaker": "溫特", "text": "............\n", "wait": 0.3 },
      { "speaker": "", "text": "溫特嘴角的笑容慢慢收起。\n他低下頭，繼續替雷德止血。", "hush": false, "wait": 1.6 },
      { "speaker": "", "text": "身後的槍聲，一直沒有停。", "wait": 0.3 }
    ],
    "opening": { "black": 3, "fade": 3, "firstExplosion": 1 },
    "explosions": { "min": 7, "max": 16, "gain": 0.5, "shake": 8 },
    "vignette": 0.25
  },
  "red_memory_03": {
    "map": "map_mvoain42",
    "title": "雷德回憶03",
    "zoom": 1.5,
    "subtitle": "六年前 · 中心大樓門口",
    "endTitle": "天使的庇護",
    "door": [10, 6],
    "footsteps": true,
    "cameras": { "開場": [11.2, 10.7, 2.2], "門口": [11.2, 10.2, 1.8], "人行道": [11.3, 10.4, 1.8], "近景": [11.2, 11.1, 2.1], "兩人近景": [11.3, 11.4, 2.5] },
    "portraits": { "雷德": "red_B", "溫特": "winter_A" },
    "actors": [
      { "id": "red", "sprite": "red_B", "name": "雷德", "at": [11.2, 10.8], "dir": "front", "carry": "images/回憶場景/relics.png" },
      { "id": "father", "image": "images/回憶場景/mob_man.png", "name": "耶魯的父親", "at": [10.2, 13.2], "dir": "back" },
      { "id": "mother", "image": "images/回憶場景/mob_woman.png", "name": "耶魯的母親", "at": [12.2, 13.2], "dir": "back" },
      { "id": "winter", "sprite": "winter_A", "name": "溫特", "at": [11.25, 8.5], "dir": "front", "speed": 45, "hidden": true }
    ],
    "beats": [
      { "speaker": "", "text": "六年前。\n那場戰役結束後的第七天。", "camera": "開場", "wait": 2 },
      { "speaker": "", "text": "雷德抱著一只紙箱，站在中心大樓門口。\n他已經在心裡練習過很多次，見到耶魯的父母時，第一句話該怎麼說。\n可真正站到他們面前，他卻只記得把紙箱抱緊。", "wait": 0.4 },
      { "speaker": "雷德", "text": "伯父、伯母……\n這些是耶魯的東西。", "wait": 0.3 },
      { "speaker": "耶魯的母親", "text": "……我看看。", "wait": 0.3 },
      { "speaker": "", "text": "耶魯的母親伸手撥了箱子裡已經拆過封的乖乖，看見了一封未寫完的明信片", "wait": 0.3 },
      { "speaker": "", "text": "她拿起了明信片，一邊看著上面寫給家人的問候，她的手開始忍不住顫抖。", "wait": 0.3, "tremble": { "mother": true } },
      { "speaker": "雷德", "text": "…………", "wait": 0.3 },
      { "speaker": "耶魯的母親", "text": "他很常提到你......\n說學長很吵、很好笑……\n說有學長在，就不會有事……", "wait": 0.3 },
      { "speaker": "耶魯的母親", "text": "他一直叫我們不要想太多，我們也就不好意思多問了......\n怕他嫌煩，也怕他在外面還要擔心家裡。", "wait": 0.3 },
      { "speaker": "耶魯的母親", "text": "結果......你今天帶了這個來？", "wait": 0.3 },
      { "speaker": "耶魯的父親", "text": "……為什麼沒有顧好他！你們為什麼沒有人去救他！", "shout": { "father": true }, "wait": 0.5 },
      { "speaker": "耶魯的父親", "text": "他才二十歲。\n我們把一個好好的人交給你們……\n現在就剩這一箱東西，你要我們怎麼辦？", "wait": 0.3 },
      {
        "speaker": "耶魯的母親",
        "text": "你不是隊長嗎！你不是很厲害嗎？\n為什麼你還好好地站在這裡，我的兒子卻……！",
        "move": { "mother": [12, 12.75] },
        "shout": { "mother": true },
        "wait": 0.3,
        "tremble": { "red": true, "mother": false }
      },
      { "speaker": "雷德", "text": "……對……對不起……\n對不起……", "move": { "father": [11.3, 13] }, "wait": 0.6, "tremble": { "red": true } },
      { "speaker": "", "text": "紙箱在雷德手裡不停發抖。\n他想說點什麼，喉嚨卻像被什麼堵住，只擠得出同一句話。", "wait": 0.3 },
      { "speaker": "雷德", "text": "對不起……是我……\n是我沒有保護好他……", "wait": 0.3 },
      { "speaker": "耶魯的父親", "text": "道歉有什麼用！\n把兒子還給我啊！！", "shout": { "father": true }, "wait": 0.3 },
      { "speaker": "", "text": "身後的自動門開了。\n一名白衣嚮導走出大樓，看了他們一眼，停下腳步。", "camera": "門口", "door": "open", "sfx": "storyDoor", "wait": 1.2 },
      { "speaker": "", "text": "他認出了雷德。\n也看見雷德抖的快要拿不住箱子的手", "move": { "winter": [12.5, 10.3] }, "wait": 2.2 },
      {
        "speaker": "",
        "text": "溫特走下台階，站到雷德面前。",
        "door": "close",
        "sfx": "storyDoor",
        "move": { "winter": [11.2, 11.75], "mother": [12.2, 13.2], "father": [10.5, 13.2] },
        "face": { "winter": "front" },
        "wait": 1.8,
        "tremble": { "mother": false, "red": false }
      },
      { "speaker": "溫特", "text": "伯父、伯母，您們好。\n我是嚮導，溫特。", "camera": "近景", "wait": 0.4 },
      { "speaker": "溫特", "text": "那場行動的嚮導支援，本來應該由我負責。\n沒能及時趕到，是我的責任。", "wait": 0.3 },
      { "speaker": "雷德", "text": "溫、溫特嚮導……？\n不是的......那天你......", "wait": 0.3 },
      { "speaker": "溫特", "text": "......你先別說話。", "face": { "winter": "back" }, "wait": 0.3 },
      { "speaker": "溫特", "text": "要怪的話，請怪我。\n是我沒有趕上。", "face": { "winter": "front" }, "wait": 0.5 },
      { "speaker": "耶魯的母親", "text": "……你現在說這些，有什麼用？\n你早一點來呢？\n你早一點到，我兒子是不是就不用死了？", "move": { "mother": [11.95, 12.95] }, "wait": 0.3 },
      { "speaker": "耶魯的母親", "text": "他才二十歲啊……！！\n二十歲的孩子！他這麼年輕...！", "shout": { "mother": true }, "wait": 0.3 },
      { "speaker": "耶魯的父親", "text": "你們這些人，平常都說得那麼好聽……\n說會保護好他們、會讓他們平安回家……\n結果呢！", "shout": { "father": true }, "wait": 0.3 },
      { "speaker": "", "text": "溫特沒有辯解。\n他站在那裡，聽他們說耶魯小時候的事，說最後一通電話，說那張再也寄不出去的明信片。\n雷德始終站在他身後。", "screen": "black", "screenFade": 3.5, "wait": 0.6 },
      {
        "speaker": "",
        "text": "不知道過了多久。\n\n耶魯的父親接過紙箱。\n母親又看了雷德一眼，像是還想問什麼，最後卻只扶住丈夫的手臂。\n兩人慢慢走遠了。",
        "screen": "clear",
        "screenFade": 4,
        "camera": "人行道",
        "hide": { "father": true, "mother": true },
        "place": { "red": [10.6, 12.2], "winter": [12, 12.2] },
        "face": { "red": "winter", "winter": "red" },
        "carry": { "red": false },
        "wait": 0.8
      },
      { "speaker": "", "text": "雷德的手還維持著抱紙箱的姿勢。\n\n過了一會兒，他才放下來。", "wait": 0.3 },
      { "speaker": "雷德", "text": "那、那個……溫特嚮導……\n剛、剛才……謝……謝謝你……", "wait": 0.3, "camera": "兩人近景" },
      { "speaker": "溫特", "text": "不用謝我。我也沒做什麼。", "wait": 0.3 },
      { "speaker": "溫特", "text": "……哨兵。那是誰都預料不到的災難。\n你已經把能做的都做了。\n你把剩下的傷員都守住了，這都是多虧了你的努力。", "wait": 0.4 },
      { "speaker": "溫特", "text": "那場戰役......是中心的指揮和命令，是我們的責任。\n", "wait": 0.3 },
      { "speaker": "溫特", "text": "所以，別把這件事當成是你的錯。", "wait": 0.3 },
      { "speaker": "雷德", "text": "…………", "wait": 0.6 },
      { "speaker": "溫特", "text": "還有一件事......。\n我應該早點跟你說。", "wait": 0.8 },
      { "speaker": "雷德", "text": "……什麼？", "wait": 0.3 },
      { "speaker": "溫特", "text": "那天在救護區......我騙了你。\n我說你的隊友已經沒事了。\n……對不起。", "wait": 0.3 },
      { "speaker": "雷德", "text": "沒、沒關係！真的沒關係！", "wait": 0.3 },
      { "speaker": "雷德", "text": "我、我醒來的時候就已經知道了……\n我知道你是為了讓我撐下去，才那樣說的……", "wait": 0.3 },
      { "speaker": "雷德", "text": "所以你不用道歉……\n該道歉的是我才對，害你被罵成那樣……", "wait": 0.3 },
      { "speaker": "溫特", "text": "……是嗎。", "wait": 0.6 },
      { "speaker": "雷德", "text": "謝謝你。\n那天也是。剛才也是。", "wait": 0.3 },
      { "speaker": "溫特", "text": "......嗯。", "wait": 0.3 },
      { "speaker": "", "text": "大樓裡傳來推床經過的聲音。\n溫特回頭望了一眼。", "wait": 0.3 },
      { "speaker": "溫特", "text": "我該回去了。裡面還有傷員在等。", "wait": 0.3 },
      { "speaker": "", "text": "溫特說完，轉身走上台階。", "camera": "門口", "door": "open", "sfx": "storyDoor", "exit": { "winter": [11.25, 8.5] }, "wait": 0.4 },
      { "speaker": "雷德", "text": "啊……等、等一下！溫特嚮導！\n我、我也一起去！我力氣很大！我可以幫忙搬東西！", "face": { "red": "back" }, "wait": 0.3 },
      { "speaker": "", "text": "雷德慌慌張張地追了上去，跟著溫特走進了門。", "speed": { "red": 60 }, "exit": { "red": [11.25, 8.5] }, "wait": 0.2, "end": 2 }
    ],
    "opening": { "black": 1.5, "fade": 2 },
    "bgm": "music/雷德回憶01.mp3",
    "bgmVolume": 0.25,
    "vignette": 0.5
  },
  "red_memory_02": {
    "map": "map_e4459a4f-3218-4441-9f32-f052d1c683e2",
    "title": "雷德回憶02",
    "zoom": 1.75,
    "subtitle": "六年前 · 中心附設醫院",
    "endTitle": "天使的名字",
    "vignette": 0.55,
    "cameras": { "病房": [9.1, 5.3, 1.8], "床邊": [8.4, 5.4, 2.4] },
    "portraits": { "雷德": "red_B", "艾德林": "eldrin_B" },
    "actors": [
      { "id": "red", "sprite": "red_B", "name": "雷德", "bed": [7, 4], "look": "Bandaging" },
      { "id": "eldrin", "sprite": "eldrin_B", "name": "艾德林", "bed": [6, 5], "dir": "right", "speed": 40 }
    ],
    "wounded": [{ "bed": [2, 4] }, { "bed": [12, 4] }],
    "beats": [
      { "speaker": "", "text": "六年前。\n地下街那場戰役之後的第三天。", "camera": "病房", "wait": 2 },
      { "speaker": "", "text": "中心附設醫院的病房裡，點滴一滴一滴落下。\n艾德林坐在病床旁的長椅上，已經守了一整個下午。", "wait": 0.4 },
      { "speaker": "艾德林", "text": "……還是沒醒啊。", "face": { "eldrin": "red" }, "wait": 0.3 },
      { "speaker": "", "text": "雷德的眼皮動了動。", "wait": 0.6 },
      { "speaker": "雷德", "text": "……唔……\n這裡是……", "eyes": { "red": "half" }, "move": { "eldrin": [7, 5.9] }, "face": { "eldrin": "red" }, "wait": 1.2 },
      { "speaker": "艾德林", "text": "雷德！你醒了？\n這裡是中心的醫院。你已經昏睡三天了。", "camera": "床邊", "hop": { "eldrin": true }, "wait": 0.3 },
      { "speaker": "雷德", "text": "三天……？\n……哈哈……\n我還以為……這次真的要死了……", "wait": 0.3 },
      { "speaker": "雷德", "text": "艾德林，我跟你說喔……\n我好像……看到天使了。", "wait": 0.4 },
      { "speaker": "艾德林", "text": "……天使？", "wait": 0.3 },
      { "speaker": "雷德", "text": "嗯……一個超級漂亮的天使……\n在大家都快撐不住的時候出現……\n一直一直在幫大家治療……", "wait": 0.3 },
      { "speaker": "雷德", "text": "那時候我還在想……\n啊，原來人要死掉之前，真的會有天使來接啊……", "wait": 0.3 },
      { "speaker": "雷德", "text": "結果我居然沒死耶！\n果然是因為我的身體太強壯了……\n怎麼打都打不死……哈哈……咳、咳咳！", "wait": 0.3 },
      { "speaker": "艾德林", "text": "你別亂動，傷口才剛縫好。", "wait": 0.3 },
      { "speaker": "艾德林", "text": "……你說的天使……\n難道是指溫特嚮導嗎？", "wait": 0.6 },
      { "speaker": "雷德", "text": "……溫特？", "wait": 0.3 },
      { "speaker": "艾德林", "text": "那天最後趕到救護區支援的 S 級嚮導。\n聽說是他一個人，把救護區的重傷員撐了下來。", "wait": 0.3 },
      { "speaker": "艾德林", "text": "長得很好看，能力也很強的那一位。", "wait": 0.3 },
      { "speaker": "雷德", "text": "……原來，天使有名字啊。\n溫特……溫特嚮導……", "wait": 0.6 },
      { "speaker": "雷德", "text": "我得去跟他道謝才行！\n他還跟我說……我的隊友已經沒事了。", "wait": 0.3 },
      { "speaker": "艾德林", "text": "…………", "wait": 0.6 },
      { "speaker": "雷德", "text": "對了，耶魯呢？\n那傢伙應該也在這間醫院吧？我去看看他！", "eyes": { "red": "open" }, "shout": { "red": true }, "wait": 0.3 },
      { "speaker": "", "text": "雷德撐著床沿，想要坐起身。", "wait": 0.3 },
      { "speaker": "艾德林", "text": "等、等一下！雷德，你先躺好……！", "hop": { "eldrin": true }, "wait": 0.3 },
      { "speaker": "雷德", "text": "怎麼了啦？我已經沒事了，你看——", "wait": 0.3 },
      { "speaker": "艾德林", "text": "不是……\n不是那樣的……", "wait": 0.4 },
      { "speaker": "艾德林", "text": "耶魯他……\n耶魯他……", "wait": 0.4 },
      { "speaker": "", "text": "艾德林握緊了手，好一會兒都說不出話。", "wait": 0.4 },
      { "speaker": "雷德", "text": "……艾德林？", "wait": 0.6 },
      {
        "speaker": "艾德林",
        "text": "那天……你們小隊被困住的地方……\n生命體從牆裡一直湧出來……\n支援……支援沒能及時趕到……",
        "screen": "black",
        "screenFade": 9,
        "screenFree": true,
        "wait": 0.6
      },
      { "speaker": "艾德林", "text": "等救援找到你們的時候……\n你們小隊……除了你以外……", "wait": 0.4 },
      { "speaker": "艾德林", "text": "……對不起，雷德。\n耶魯他……已經……", "wait": 0.6 }
    ],
    "opening": { "black": 1.5, "fade": 2 },
    "bgm": ["music/creepy-music-box01.mp3", "music/creepy-music-box01.mp3", "music/creepy-music-box02.mp3"],
    "bgmVolume": 0.45
  },
  "y25_opening": {
    "map": "map_6879940d-49a5-4caf-81f6-f76fd0f547eb",
    "title": "序章",
    "zoom": 1.6,
    "subtitle": "Y25區地下街 · 異質體討伐任務",
    "autoExit": true,
    "footsteps": true,
    "cameras": { "小隊": [30.5, 76.9, 2], "魚群": [38.5, 75.9, 2], "全景": [34.1, 76.2, 1.8], "兩人": [30.2, 76.8, 2.2], "魚嘴": [36.8, 76, 2] },
    "portraits": { "雷德": "red_B", "安柏": "amber_B", "希奧妮": "theonie_B" },
    "actors": [
      { "id": "red", "sprite": "red_B", "name": "雷德", "at": [29.8, 77.2], "dir": "right", "shield": true, "speed": 30 },
      { "id": "theonie", "sprite": "theonie_B", "name": "希奧妮", "at": [27, 76], "dir": "right", "gun": true },
      { "id": "amber", "sprite": "amber_B", "name": "安柏", "at": [27, 78.5], "dir": "right", "gun": true }
    ],
    "monsters": [
      { "id": "魚1", "type": "milkfish_kid", "at": [40.6, 76.7], "face": "left", "speed": 22 },
      { "id": "魚2", "type": "milkfish_kid", "at": [41.4, 74.6], "face": "left", "speed": 22 },
      { "id": "魚3", "type": "milkfish_kid", "at": [41.4, 78.3], "face": "left", "speed": 22 }
    ],
    "beats": [
      {
        "speaker": "雷德",
        "text": "目標在前方5公尺處！往這裡靠過來了，10秒後開始行動！",
        "camera": "小隊",
        "monsterMove": { "魚1": [38.2, 76.6], "魚2": [39.3, 74.9], "魚3": [38.9, 78.2] },
        "wait": 0.6
      },
      { "speaker": "雷德", "text": "喂！希奧妮！安柏！任務結束之後！", "face": { "red": "right" }, "shout": { "red": true }, "wait": 0.4 },
      {
        "speaker": "雷德",
        "text": "我們晚餐去吃虱目魚湯吧！",
        "camera": "魚群",
        "monsterPose": { "魚1": "smile", "魚2": "smile", "魚3": "smile" },
        "sfx": "milkfishHurt",
        "wait": 0.3,
        "shout": { "red": true }
      },
      {
        "speaker": "",
        "text": "A級異質體 NO.727 出現了！\n",
        "wait": 0.8,
        "card": { "image": "images/monster/milkfish-kid/milkfish-kid-front.png", "subtitle": "A級異質體 NO.727", "title": "虱目魚小子", "text": "特色：長得很像台南某個可愛的吉祥物。" },
        "sfx": "itemReveal"
      },
      {
        "speaker": "雷德",
        "text": "衝啊！就是現在！",
        "camera": "全景",
        "move": { "red": [36.4, 76.8] },
        "face": { "red": "right" },
        "speed": { "red": 130 },
        "fight": { "red": true },
        "monsterWander": { "魚1": "red", "魚2": "red", "魚3": "red" },
        "shout": { "red": true },
        "monsterPose": { "魚1": "", "魚2": "", "魚3": "" },
        "wait": 0.1
      },
      { "speaker": "希奧妮", "text": "你看著這種東西也能有食慾嗎？", "wait": 0.6 },
      { "speaker": "安柏", "text": "隊長……！我不要吃～～！", "wait": 0.3, "textSize": 20 },
      { "speaker": "希奧妮", "text": "喂，菜鳥，趁那些魚頭聚在一起的時候動手！\n把他們電的焦焦脆脆的。", "camera": "兩人", "face": { "theonie": "right", "amber": "right" }, "wait": 0.6 },
      { "speaker": "安柏", "text": "可是隊長還在那群魚頭裡……", "wait": 0.3 },
      { "speaker": "希奧妮", "text": "沒事啦，隊長就是吸怪的坦啊。", "wait": 0.3 },
      {
        "speaker": "雷德",
        "text": "哇～～裡面好黑！",
        "camera": "魚嘴",
        "swallow": { "魚1": "red" },
        "monsterPose": { "魚2": "", "魚3": "" },
        "face": { "theonie": "right", "amber": "right" },
        "portraitFlip": true,
        "portraitDark": 0.4,
        "wait": 1.4
      },
      { "speaker": "安柏", "text": "啊！！怎麼辦！隊長被吃掉了！！", "camera": "全景", "hop": { "amber": true }, "wait": 0.3 },
      { "speaker": "希奧妮", "text": "原來他是用上面的魚頭吃東西嗎？\n吃掉那種笨蛋感覺會肚子痛。", "wait": 0.3 },
      {
        "speaker": "希奧妮",
        "text": "就是現在！所有的魚頭都在吃隊長了！",
        "camera": "兩人",
        "face": { "theonie": "right" },
        "shout": { "theonie": true },
        "monsterMove": { "魚2": [37.6, 75.4], "魚3": [37.8, 78.1] },
        "monsterPose": { "魚1": "smile" },
        "wait": 0.3
      },
      { "speaker": "安柏", "text": "簡直就是地獄般的畫面……", "face": { "amber": "right" }, "wait": 0.4, "gloom": true },
      {
        "speaker": "安柏",
        "text": "知道了！！隊長！！我來支援你了！！",
        "camera": "全景",
        "face": { "theonie": "right" },
        "charge": { "amber": true },
        "shout": { "amber": true },
        "sfx": "storyCharge",
        "wait": 2
      },
      {
        "speaker": "希奧妮",
        "text": "喂……你這樣會把隊長劈死……",
        "thunder": true,
        "gun": { "theonie": false, "amber": false },
        "thunderHold": 3.35,
        "thunderFade": 3.5,
        "bgm": "music/sneaky-movements.mp3",
        "bgmDelay": 4.5,
        "sweat": true,
        "gloom": true,
        "wait": 5.1
      },
      {
        "speaker": "安柏",
        "text": "什什什什什麼？？\n學姊不是說隊長的防禦力很強嗎？？？",
        "face": { "amber": "theonie", "theonie": "amber" },
        "hop": { "amber": true },
        "sweat": true,
        "gloom": true,
        "wait": 0.3,
        "textSize": 20,
        "emote": { "amber": "sweat" }
      },
      { "speaker": "希奧妮", "text": "你這個爛砲兵……完蛋了……\n回去要寫一堆報告了……恭喜你殺人了。", "camera": "兩人", "wait": 0.3, "gloom": true, "sweat": true },
      {
        "speaker": "安柏",
        "text": "學姊！！怎……怎麼辦？對不起！！我不是故意的！！",
        "camera": "全景",
        "tremble": { "amber": true },
        "wait": 1,
        "textSize": 20,
        "preyKick": { "魚1": true },
        "gloom": true,
        "sweat": true,
        "emote": { "amber": "sweat" }
      }
    ],
    "opening": { "black": 1, "fade": 1.5 },
    "bgm": "music/perfect-for-fight.mp3",
    "bgmVolume": 0.3,
    "darkness": true,
    "lights": [[37.4, 76.4, 5], [32, 76.8, 3]],
    "vignette": 0.3
  },
  "y25_rescue": {
    "map": "map_6879940d-49a5-4caf-81f6-f76fd0f547eb",
    "title": "序章",
    "zoom": 1.6,
    "subtitle": "Y25區地下街 · 救援",
    "autoExit": true,
    "darkness": true,
    "lights": [[37.4, 76.4, 5], [32, 76.8, 3], [31, 80.8, 4]],
    "footsteps": true,
    "vignette": 0.3,
    "cameras": { "現場": [35, 76.5, 2], "雷德": [34.8, 76.8, 2.3], "全景": [33, 78, 1.7], "撤退": [30, 79.8, 1.8], "會合": [33, 77, 1.7] },
    "portraits": {
      "雷德": "red_B",
      "安柏": "amber_B",
      "希奧妮": "theonie_B",
      "溫特": "winter_B",
      "艾德林": "eldrin_B",
      "阿瓦倫": "avaren_B",
      "柯林": "colyn_B",
      "克莉思": "chris_B",
      "路德": "luther_B"
    },
    "actors": [
      { "id": "red", "sprite": "red_B", "name": "雷德", "at": [38.2, 76.6], "dir": "front", "speed": 32 },
      { "id": "theonie", "sprite": "theonie_B", "name": "希奧妮", "at": [33.6, 75.4], "dir": "right" },
      { "id": "amber", "sprite": "amber_B", "name": "安柏", "at": [33.2, 77.85], "dir": "right" },
      { "id": "winter", "sprite": "winter_B", "name": "溫特", "at": [22.6, 82.4], "dir": "right", "speed": 60, "hidden": true },
      { "id": "eldrin", "sprite": "eldrin_B", "name": "艾德林", "at": [21.8, 82], "dir": "right", "speed": 60, "hidden": true },
      { "id": "avaren", "sprite": "avaren_B", "name": "阿瓦倫", "at": [21.8, 83], "dir": "right", "speed": 60, "hidden": true, "carryDy": -5 },
      { "id": "colyn", "sprite": "colyn_B", "name": "柯林", "at": [21, 82.5], "dir": "right", "speed": 60, "hidden": true },
      { "id": "chris", "sprite": "chris_B", "name": "克莉思", "at": [21.6, 82.4], "dir": "right", "speed": 60, "hidden": true },
      { "id": "luther", "sprite": "luther_B", "name": "路德", "at": [20.8, 82.9], "dir": "right", "speed": 60, "hidden": true },
      { "id": "stretcher", "image": "images/field-camp/stretcher.png", "imageScale": 1, "name": "擔架", "at": [34.5, 82.6], "hidden": true }
    ],
    "monsters": [
      { "id": "魚1", "type": "milkfish_kid", "at": [38.2, 76.6], "face": "left", "fried": true, "fall": -1, "prey": "red" },
      { "id": "魚2", "type": "milkfish_kid", "at": [37.6, 75.2], "face": "left", "fried": true, "fall": 1 },
      { "id": "魚3", "type": "milkfish_kid", "at": [37.8, 78.3], "face": "left", "fried": true, "fall": 1 }
    ],
    "beats": [
      {
        "speaker": "安柏",
        "text": "隊長別死啊！\n別讓你的下屬變成殺人犯！",
        "camera": "現場",
        "tremble": { "amber": true },
        "shout": { "amber": true },
        "sweat": true,
        "wait": 0.6
      },
      { "speaker": "希奧妮", "text": "要不要我把那堆東西燒掉……\n然後報告寫隊長被吃掉了怎麼樣……？", "gloom": true, "wait": 0.3 },
      { "speaker": "安柏", "text": "學姊！別想著毀屍滅跡啊！", "shout": { "amber": true }, "hop": { "amber": true }, "tremble": { "amber": false }, "wait": 0.3 },
      { "speaker": "", "text": "焦黑的虱目魚小子抖了一下——\n「噗」地把雷德吐了出來。", "spit": { "魚1": true }, "wait": 1, "eyes": { "red": "closed" } },
      { "speaker": "雷德", "text": "我……沒死……", "camera": "雷德", "portraitDark": 0.4, "wait": 0.4 },
      { "speaker": "希奧妮", "text": "嗚哇……好可怕的畫面。", "gloom": true, "wait": 0.3 },
      {
        "speaker": "安柏",
        "text": "隊長！活下去！",
        "move": { "amber": [33.7, 77.7], "theonie": [35.3, 75.5] },
        "face": { "amber": "red", "theonie": "red" },
        "shout": { "amber": true },
        "wait": 0.6
      },
      { "speaker": "雷德", "text": "晚餐……去吃那間林記虱目魚湯怎麼樣……？", "portraitDark": 0.4, "wait": 0.3 },
      { "speaker": "安柏", "text": "你怎麼還在想晚餐！！\n要趕快送醫才行！！", "shout": { "amber": true }, "wait": 0.3 },
      { "speaker": "雷德", "text": "我還要加點滷豆腐和炸雞腿……\n要和我一樣酥脆的……", "portraitDark": 0.4, "wait": 0.3 },
      { "speaker": "安柏", "text": "隊長醒醒！隊長別睡啊！！", "shout": { "amber": true }, "tremble": { "amber": true }, "sweat": true, "wait": 0.3 },
      {
        "speaker": "艾德林",
        "text": "203小隊！你們在哪？\n聽到請回答！",
        "camera": "全景",
        "tremble": { "amber": false },
        "face": { "amber": "left", "theonie": "left" },
        "wait": 0.8
      },
      {
        "speaker": "艾德林",
        "text": "我們來增援了！\n天啊！雷德隊長沒事吧？",
        "camera": "會合",
        "move": { "winter": [30.8, 78.6], "eldrin": [32.6, 80.2], "avaren": [30.6, 80.9], "colyn": [29.3, 79.5] },
        "face": { "winter": "red", "eldrin": "red", "avaren": "red", "colyn": "red" },
        "wait": 2.2
      },
      { "speaker": "希奧妮", "text": "抱歉，恐怕有事。", "wait": 0.3 },
      {
        "speaker": "艾德林",
        "text": "雷德！撐著點，\n我現在就立刻幫你做緊急處置！",
        "move": { "eldrin": [34.6, 78.25], "avaren": [33.3, 76] },
        "face": { "eldrin": "back", "avaren": "front", "theonie": "front" },
        "wait": 0.9
      },
      {
        "speaker": "艾德林",
        "text": "快……快點……！\n哇啊有一股烤魚的味道！！",
        "heal": { "from": "eldrin", "to": "red" },
        "carry": { "avaren": "images/裝備/first-aid-kit.png" },
        "hop": { "eldrin": true },
        "wait": 0.6
      },
      { "speaker": "溫特", "text": "……這是怎麼回事？", "move": { "winter": [31.9, 77.75] }, "face": { "winter": "amber" }, "wait": 0.6 },
      { "speaker": "溫特", "text": "無線電裡說雷德受傷了。\n我沒想到……是被自己人劈成這樣。", "portraitDark": 0.2, "wait": 0.3 },
      {
        "speaker": "安柏",
        "text": "對、對不起……！都是我的錯...\n是我的雷擊……",
        "face": { "amber": "winter" },
        "tremble": { "amber": true },
        "sweat": true,
        "wait": 0.3
      },
      { "speaker": "希奧妮", "text": "……", "face": { "theonie": "front" }, "wait": 0.3 },
      {
        "speaker": "溫特",
        "text": "…………",
        "tremble": { "winter": true },
        "portraitDark": 0.35,
        "gloom": true,
        "wait": 0.4,
        "emote": { "winter": "anger", "amber": "sweat" }
      },
      {
        "speaker": "溫特",
        "text": "……這件事，回去再說。\n艾德林，雷德的狀況怎麼樣？",
        "tremble": { "winter": false },
        "face": { "winter": "eldrin" },
        "wait": 0.3,
        "emote": { "winter": "", "amber": "" }
      },
      { "speaker": "艾德林", "text": "生命跡象穩定，外傷很多……\n至少沒有生命危險。但得盡快送回中心治療。", "wait": 0.3 },
      {
        "speaker": "溫特",
        "text": "（雷德得盡快送回去……\n可是這一帶的異質體還沒清乾淨。）",
        "choices": [{ "text": "留下來繼續探索", "goto": "stay", "outcome": "stay" }, { "text": "先一起撤退回應變中心", "goto": "retreat", "outcome": "retreat" }],
        "wait": 0.4
      },
      { "speaker": "溫特", "text": "阿瓦倫、艾德林、安柏，\n你們三個先護送雷德回應變中心。", "label": "stay", "face": { "winter": "avaren" }, "wait": 0.3 },
      { "speaker": "安柏", "text": "是、是的！", "hop": { "amber": true }, "wait": 0.3 },
      { "speaker": "溫特", "text": "柯林、希奧妮，你們跟我留下來，\n把這一帶清乾淨。", "face": { "winter": "colyn" }, "wait": 0.3 },
      { "speaker": "柯林", "text": "了解。", "wait": 0.3 },
      {
        "speaker": "克莉思",
        "text": "隊長！我們聽到好大的爆炸聲，\n就趕過來了！",
        "move": { "chris": [30.8, 80.6], "luther": [29.8, 80.2] },
        "face": { "chris": "winter", "luther": "winter", "winter": "chris" },
        "wait": 1.6
      },
      { "speaker": "路德", "text": "……這是什麼味道？烤魚？", "wait": 0.3 },
      { "speaker": "溫特", "text": "……\n你們兩個也留下來支援。", "wait": 0.3 },
      { "speaker": "", "text": "......", "screen": "black", "screenFade": 1.2, "heal": false, "wait": 0.2 },
      {
        "speaker": "艾德林",
        "text": "快快快！這裡是哪裡啊？",
        "screen": "clear",
        "screenFade": 1,
        "camera": "撤退",
        "place": {
          "stretcher": [34.5, 81.4],
          "red": [34.5, 81.55],
          "avaren": [32.825, 81.725],
          "amber": [36.175, 81.725],
          "eldrin": [34.5, 80.45],
          "winter": [31.6, 79.1],
          "colyn": [29.8, 78.5],
          "theonie": [33.3, 78.3],
          "chris": [30.2, 80.4],
          "luther": [32.9, 80.5]
        },
        "carry": { "avaren": false },
        "face": { "winter": "left", "colyn": "left", "theonie": "left", "chris": "left", "luther": "left" },
        "speed": { "stretcher": 55, "red": 55, "avaren": 55, "amber": 55, "eldrin": 55 },
        "exit": { "stretcher": [19.5, 81.4], "red": [19.5, 81.55], "avaren": [17.825, 81.725], "amber": [21.175, 81.725], "eldrin": [19.5, 80.45] },
        "down": { "red": true },
        "wait": 1
      },
      { "speaker": "安柏", "text": "走錯路了！左轉左轉！", "wait": 0.3 },
      { "speaker": "艾德林", "text": "為什麼這裡比密室逃脫還難啦！", "wait": 0.3 },
      { "speaker": "安柏", "text": "這裡已經是最簡單的Y區了！", "stop": true, "wait": 0.3 },
      { "speaker": "溫特", "text": "雷德的傷不能拖。\n全員撤退，一起回應變中心。", "label": "retreat", "wait": 0.3 },
      { "speaker": "柯林", "text": "了解，我來斷後。", "wait": 0.3 },
      { "speaker": "", "text": "……", "screen": "black", "screenFade": 1.2, "heal": false, "wait": 0.2 },
      {
        "speaker": "艾德林",
        "text": "快快快！這裡是哪裡啊？",
        "screen": "clear",
        "screenFade": 1,
        "camera": "撤退",
        "place": {
          "stretcher": [34.5, 81.4],
          "red": [34.5, 81.55],
          "avaren": [32.825, 81.725],
          "amber": [36.175, 81.725],
          "eldrin": [34.5, 80.45],
          "winter": [37.4, 81.2],
          "theonie": [38.2, 80.6],
          "colyn": [38.3, 81.9]
        },
        "carry": { "avaren": false },
        "speed": { "stretcher": 55, "red": 55, "avaren": 55, "amber": 55, "eldrin": 55, "winter": 55, "theonie": 55, "colyn": 55 },
        "exit": {
          "stretcher": [19.5, 81.4],
          "red": [19.5, 81.55],
          "avaren": [17.825, 81.725],
          "amber": [21.175, 81.725],
          "eldrin": [19.5, 80.45],
          "winter": [22.4, 81.2],
          "theonie": [23.2, 80.6],
          "colyn": [23.3, 81.9]
        },
        "down": { "red": true },
        "wait": 1
      },
      { "speaker": "安柏", "text": "走錯路了！左轉左轉！", "wait": 0.3 },
      { "speaker": "艾德林", "text": "為什麼這裡比密室逃脫還難啦！", "wait": 0.3 },
      { "speaker": "安柏", "text": "這裡已經是最簡單的Y區了！", "wait": 0.3 },
      { "speaker": "溫特", "text": "希奧妮、安柏。", "wait": 0.3 },
      { "speaker": "溫特", "text": "回去之後做好心理準備寫事故檢討報告書。", "wait": 0.3 },
      { "speaker": "安柏", "text": "是、是的……", "sweat": true, "gloom": true, "wait": 0.3 },
      { "speaker": "希奧妮", "text": "……唉......", "gloom": true, "stop": true, "wait": 0.3 }
    ],
    "opening": { "black": 1, "fade": 1.5 },
    "bgm": "music/sneaky-movements.mp3",
    "bgmVolume": 0.3
  },
  "winter_poster_old": {
    "map": "map_cfc9ed4b-e3c4-4f9b-b501-be1d84a95491",
    "title": "溫特 · 防性騷擾宣導海報",
    "zoom": 2.6,
    "endTitle": "防性騷擾宣導海報",
    "footsteps": true,
    "cameras": {
      "開場": [14.8, 10.9, 1.9],
      "海報前": [15.6, 11.1, 2.6],
      "訓斥": [15.9, 11.5, 2.6],
      "溫特獨處": [15.5, 11.1, 3.1],
      "休息區": [30.8, 7.9, 2.6],
      "走廊": [35.5, 11.8, 2.4],
      "雷德": [46.3, 11.3, 2.7]
    },
    "portraits": { "溫特": "winter_A", "艾德林": "eldrin_A", "諾亞": "noah_A", "雷德": "red_A", "哨兵A": "mob_B", "哨兵B": "mob_B" },
    "actors": [
      { "id": "sentA", "sprite": "mob_B", "name": "哨兵A", "at": [15.2, 11.5], "dir": "back" },
      { "id": "sentB", "sprite": "mob_B", "name": "哨兵B", "at": [16.7, 11.5], "dir": "back" },
      { "id": "guide1", "sprite": "mob_A", "name": "路過的嚮導", "at": [23, 13.1], "dir": "left", "speed": 14 },
      { "id": "winter", "sprite": "winter_A", "name": "溫特", "at": [17, 18], "dir": "back", "speed": 85, "hidden": true },
      { "id": "noah", "sprite": "noah_A", "name": "諾亞", "at": [29.2, 12.6], "dir": "back", "hidden": true },
      { "id": "eldrin", "sprite": "eldrin_A", "name": "艾德林", "at": [31.3, 12.7], "dir": "back", "hidden": true },
      { "id": "red", "sprite": "red_A", "name": "雷德", "at": [48.5, 11.4], "dir": "back", "hidden": true, "carry": "images/道具/red-bean-cake-bag.png" },
      { "id": "guide2", "sprite": "mob_A", "name": "路過的嚮導", "at": [52.9, 13.7], "dir": "left", "hidden": true }
    ],
    "beats": [
      { "speaker": "哨兵A", "text": "……有必要貼成這樣嗎？連電梯裡都有。", "wait": 1.6, "camera": "開場", "move": { "guide1": [20, 13] } },
      { "speaker": "哨兵B", "text": "欸，等一下。一點五公尺？那我們以後排隊打飯怎麼辦？", "wait": 0.3, "camera": "海報前", "face": { "sentB": "left" } },
      { "speaker": "哨兵B", "text": "還有旁邊為什麼要長滿花？這是宣導海報還是長輩圖？好醜喔哈哈哈。這誰做的？美感也太災難了吧。", "wait": 0.3, "face": { "sentB": "back" } },
      { "speaker": "哨兵A", "text": "新來的部隊長做的啦。", "wait": 0.3, "face": { "sentA": "right", "sentB": "left" } },
      { "speaker": "哨兵B", "text": "那個新來的？感覺超難搞。", "wait": 0.3 },
      { "speaker": "哨兵A", "text": "年紀輕輕就當部隊長……看他那張臉……一定是走後門進來的吧哈哈哈。", "wait": 0.3, "face": { "winter": "back" } },
      { "speaker": "哨兵B", "text": "你很靠邀欸哈哈哈哈。", "wait": 0.3, "hop": { "sentB": true } },
      { "speaker": "溫特", "text": "什麼事這麼好笑？", "wait": 0.8, "camera": "訓斥", "move": { "winter": [16.1, 12.9] } },
      {
        "speaker": "",
        "text": "兩人回頭。溫特就站在後面，手裡拿著膠帶。走廊瞬間安靜下來。",
        "wait": 0.2,
        "face": { "sentA": "front", "sentB": "front" },
        "hop": { "sentA": true, "sentB": true },
        "emote": { "sentA": "shade+drop", "sentB": "shade+drop" }
      },
      { "speaker": "溫特", "text": "繼續說啊。剛剛不是很會講？", "wait": 0.3, "speed": { "winter": 22 }, "face": { "winter": "back" } },
      { "speaker": "", "text": "溫特停在剛好一點五公尺的地方。", "wait": 0.3 },
      { "speaker": "溫特", "text": "所屬單位。姓名。", "wait": 0.3 },
      { "speaker": "哨兵A", "text": "三、三樓，第二小隊……", "wait": 0.3 },
      { "speaker": "溫特", "text": "我問你名字。你耳朵聾了？", "wait": 0.3 },
      { "speaker": "哨兵A", "text": "陳、陳……", "wait": 0.3, "tremble": { "sentA": true } },
      {
        "speaker": "溫特",
        "text": "給我立正！",
        "wait": 0.2,
        "shout": { "winter": true },
        "hop": { "sentA": true, "sentB": true, "guide1": true },
        "face": { "guide1": "front" },
        "tremble": { "sentA": false }
      },
      { "speaker": "", "text": "兩名哨兵立刻站直。連旁邊路過的人都嚇得一起站好。", "wait": 0.3 },
      { "speaker": "溫特", "text": "你們真是一群畜生……我上任才32天。桌上的騷擾投訴單，已經疊了47張。", "wait": 0.3 },
      { "speaker": "溫特", "text": "摸手、摟腰、疏導完不讓人走、半夜跑去嚮導宿舍敲門——什麼鬼花樣都有。", "wait": 0.3 },
      { "speaker": "溫特", "text": "47張裡面，有31張，寫的是同樣那幾個名字。慣犯九個，名單就在我抽屜裡。", "wait": 0.3 },
      { "speaker": "", "text": "溫特的目光冷冷地掃過兩人。", "wait": 0.3 },
      { "speaker": "溫特", "text": "你們兩個在不在上面，自己心裡清楚。", "wait": 0.3 },
      { "speaker": "哨兵B", "text": "我、我們沒有……", "wait": 0.3 },
      { "speaker": "溫特", "text": "我有問你嗎？", "wait": 0.3, "tremble": { "sentB": true } },
      { "speaker": "", "text": "哨兵B 立刻閉嘴。", "wait": 0.3 },
      { "speaker": "溫特", "text": "還有。你這傢伙很好奇我怎麼上位的事嗎？", "wait": 0.3, "tremble": { "sentB": false } },
      { "speaker": "哨兵A", "text": "沒、沒有……我什麼都沒說……", "wait": 0.3, "tremble": { "sentA": true } },
      { "speaker": "", "text": "溫特把膠帶塞進口袋，指節按得喀、喀作響。", "wait": 0.5 },
      { "speaker": "溫特", "text": "以後要是讓我抓到試試看？", "wait": 0.3 },
      { "speaker": "溫特", "text": "我會讓你們親身體會，我是怎麼當上部隊長的。", "wait": 0.3 },
      { "speaker": "哨兵A", "text": "是……知道了……", "wait": 0.3 },
      { "speaker": "溫特", "text": "還站在這裡幹嘛？滾。", "wait": 0.3, "shout": { "winter": true }, "tremble": { "sentA": false } },
      {
        "speaker": "",
        "text": "兩名哨兵幾乎是用逃的離開。",
        "wait": 0.2,
        "speed": { "sentA": 150, "sentB": 150, "guide1": 30 },
        "exit": { "sentA": [26.5, 11.8], "sentB": [26.5, 12.3], "guide1": [6.9, 13.2] },
        "face": { "guide1": "right" },
        "emote": { "sentA": "", "sentB": "" }
      },
      {
        "speaker": "",
        "text": "走廊上只剩溫特一個人。他看著那張海報，握著膠帶的手，握得很緊。",
        "wait": 1.2,
        "camera": "溫特獨處",
        "speed": { "winter": 40 },
        "move": { "winter": [15.9, 12] },
        "face": { "winter": "back" },
        "screen": "black",
        "screenFade": 3.5
      },
      {
        "speaker": "",
        "text": "溫特坐在角落，把剛剛捏在手中的海報皺褶攤平。",
        "wait": 1.6,
        "camera": "休息區",
        "tremble": { "winter": false },
        "hide": { "sentA": true, "sentB": true, "guide1": true },
        "place": { "winter": [30.4, 7.6], "noah": [33.3, 11.6], "eldrin": [33.9, 12.1] },
        "face": { "winter": "front", "noah": "back", "eldrin": "back" }
      },
      {
        "speaker": "",
        "text": "這時候，諾亞和艾德林走了過來。",
        "wait": 0.6,
        "screen": "clear",
        "screenFade": 1.4,
        "speed": { "noah": 60, "eldrin": 55 },
        "move": { "noah": [31.7, 10], "eldrin": [30, 10] },
        "face": { "noah": "back", "eldrin": "back" }
      },
      { "speaker": "諾亞", "text": "隊長！我剛剛在公告欄那邊都看到了。罵得真是太好了！不過那些人說的話，你不要放在心上。", "wait": 0.3, "hop": { "noah": true } },
      { "speaker": "諾亞", "text": "會在背後講這種話的人，自己也沒多厲害。等到他們看到隊長的成績以後，就會乖乖閉嘴了！", "wait": 0.3 },
      { "speaker": "艾德林", "text": "對！而且你做這些，是為了保護嚮導們，大家以後一定會懂的。", "wait": 0.3 },
      { "speaker": "溫特", "text": "我沒放在心上……", "wait": 0.3 },
      { "speaker": "", "text": "溫特沉默了一下。", "wait": 0.8 },
      { "speaker": "溫特", "text": "……海報，有那麼醜嗎？", "wait": 0.3 },
      { "speaker": "", "text": "艾德林和諾亞同時停頓了一秒。", "wait": 1.2, "emote": { "eldrin": "sweat", "noah": "sweat" } },
      { "speaker": "艾德林", "text": "……很、很有心意。", "wait": 0.3 },
      { "speaker": "諾亞", "text": "……很有個人特色。", "wait": 0.3 },
      { "speaker": "溫特", "text": "……", "wait": 0.5, "emote": { "eldrin": "", "noah": "" } },
      { "speaker": "艾德林", "text": "隊長，剩下的海報交給我們貼就好了，你先去吃飯吧！", "wait": 0.3 },
      { "speaker": "溫特", "text": "……我還不餓。", "wait": 0.3 },
      {
        "speaker": "艾德林",
        "text": "不餓也要吃啦，快點，趕快去吃！",
        "wait": 0.3,
        "speed": { "eldrin": 40 },
        "move": { "eldrin": [30.3, 8.7] },
        "face": { "eldrin": "back" }
      },
      { "speaker": "", "text": "艾德林把海報和膠帶從溫特手上拿走。", "wait": 0.3 },
      { "speaker": "艾德林", "text": "今天有珍奶喔！", "wait": 0.3, "hop": { "eldrin": true } },
      { "speaker": "諾亞", "text": "再不快去，滷雞腿要被那群餓死鬼搶光了～！", "wait": 0.3, "hop": { "noah": true } },
      { "speaker": "", "text": "溫特無奈地笑了笑。", "wait": 0.3 },
      { "speaker": "溫特", "text": "真是的……知道了。", "wait": 0.3 },
      {
        "speaker": "",
        "text": "溫特從休息區起身，往餐廳走去。",
        "wait": 2.6,
        "camera": "走廊",
        "speed": { "winter": 75 },
        "move": { "winter": [43.7, 12.6], "eldrin": [29.5, 8.7], "noah": [32.6, 10] },
        "face": { "winter": "right", "eldrin": "winter", "noah": "winter" },
        "place": { "red": [48.5, 11.4] },
        "via": { "winter": [[34, 12.4]] }
      },
      { "speaker": "", "text": "經過走廊時，溫特看見雷德正站在那張彩虹海報前面，看得非常專心。", "wait": 2.6, "camera": "雷德", "face": { "red": "back" } },
      { "speaker": "溫特", "text": "（呃……雷德！運氣真差，怎麼老是遇到這傢伙……）", "wait": 0.3 },
      {
        "speaker": "",
        "text": "溫特本來想要趁雷德沒發現，默默地趕快走掉——",
        "wait": 0.3,
        "speed": { "winter": 22 },
        "move": { "winter": [45.6, 12.5] },
        "face": { "winter": "right" }
      },
      { "speaker": "", "text": "但雷德還是立刻聽見了聲響，回過頭來。", "wait": 1.4, "face": { "red": "left" }, "hop": { "red": true } },
      { "speaker": "雷德", "text": "啊！部隊長！您好！", "wait": 0.3, "hop": { "red": true } },
      { "speaker": "溫特", "text": "（……可惡，被發現了。討厭敏銳的哨兵。）", "wait": 0.3 },
      { "speaker": "", "text": "雷德拿著紅豆餅，走到溫特面前。", "wait": 0.3, "speed": { "red": 60 }, "move": { "red": [47.3, 12.5] }, "face": { "red": "left" } },
      { "speaker": "雷德", "text": "部隊長～要不要吃紅豆餅？", "wait": 0.3 },
      {
        "speaker": "",
        "text": "溫特往後退一步，拉開距離。",
        "wait": 0.3,
        "speed": { "winter": 40 },
        "move": { "winter": [44.5, 12.5] },
        "face": { "winter": "right" }
      },
      { "speaker": "溫特", "text": "不用了。", "wait": 0.3 },
      { "speaker": "雷德", "text": "可是我有買芋頭口味。", "wait": 0.3 },
      { "speaker": "溫特", "text": "……", "wait": 0.5 },
      { "speaker": "溫特", "text": "……", "wait": 0.9, "screen": "black", "screenFade": 0.5, "carry": { "winter": "images/道具/taro-wheel-cake.png" } },
      { "speaker": "", "text": "溫特手上，多了一個芋頭口味的紅豆餅。", "wait": 0.8, "screen": "clear", "screenFade": 0.6 },
      { "speaker": "雷德", "text": "是說，這張海報是部隊長設計的嗎？", "wait": 0.3 },
      { "speaker": "溫特", "text": "……是又怎樣。", "wait": 0.3 },
      {
        "speaker": "雷德",
        "text": "視覺看起來非常衝擊，很讓人印象深刻欸！真不愧是部隊長！什麼事情都好擅長呢！",
        "wait": 0.3,
        "shout": { "red": true },
        "hop": { "red": true },
        "place": { "guide2": [52.9, 13.7] },
        "speed": { "guide2": 45 },
        "move": { "guide2": [48.5, 13.6] },
        "face": { "guide2": "back" },
        "emote": { "red": "flower+sparkle" }
      },
      { "speaker": "", "text": "路過的人停下腳步，表情很微妙。", "wait": 1, "face": { "guide2": "red" }, "emote": { "guide2": "drop" } },
      { "speaker": "溫特", "text": "…………", "wait": 0.3, "speed": { "guide2": 22 }, "move": { "guide2": [37.5, 13.7] }, "face": { "guide2": "left" } },
      { "speaker": "", "text": "溫特盯著雷德。雷德一臉真誠地笑著，好像還在等他回話。", "wait": 0.3, "emote": { "guide2": "" } },
      { "speaker": "溫特", "text": "（阿諛奉承的傢伙……心機真不是普通的重。）", "wait": 0.3 },
      { "speaker": "溫特", "text": "（一直討好我是想得到什麼？真會演啊，一臉蠢樣……媽的，每個哨兵都不能相信。）", "wait": 0.3 },
      { "speaker": "雷德", "text": "我等一下就回去跟隊員說，大家都要好好保持一點五公尺！", "wait": 0.3, "screen": "black", "screenFade": 6, "screenFree": true },
      { "speaker": "雷德", "text": "部隊長真是好替大家著想耶！", "wait": 0.3 },
      { "speaker": "雷德", "text": "要不要我也幫忙去哨兵宿舍樓貼海報？", "wait": 0.3 },
      { "speaker": "雷德", "text": "我會貼得整整齊齊！", "wait": 0.3 }
    ],
    "opening": { "black": 1, "fade": 1.5 },
    "bgm": "music/基地音樂/sunset-piano-music.mp3",
    "bgmVolume": 0.3,
    "vignette": 0.3
  },
  "winter_sandbag_01": {
    "map": "map_story_b1_training",
    "title": "溫特 · 訓練室的沙包",
    "zoom": 2.4,
    "endTitle": "B2 訓練室的沙包",
    "footsteps": true,
    "door": [11, 16],
    "doorAuto": true,
    "cameras": { "沙包": [12, 14.6, 2.7], "全景": [12.3, 14, 2.1], "長椅": [12.8, 20.9, 2.9], "樓梯口": [22.6, 20, 2.9] },
    "portraits": { "溫特": "winter_A", "諾亞": "noah_A", "哨兵A": "mob_B", "哨兵B": "mob_B", "小林": "mob_B" },
    "actors": [
      { "id": "sandbag", "image": "images/地下訓練室/sandbag.png", "imageScale": 0.468, "name": "沙包", "at": [9.7, 15.1], "dir": "front" },
      { "id": "winter", "sprite": "winter_A", "name": "溫特", "at": [8.5, 15], "dir": "right" },
      { "id": "sentA", "sprite": "mob_B", "name": "哨兵A", "at": [15.7, 17.3], "dir": "left" },
      { "id": "sentB", "sprite": "mob_B", "name": "哨兵B", "at": [15.6, 13.3], "dir": "left" },
      { "id": "sentC", "sprite": "mob_B", "name": "哨兵C", "at": [16.2, 15.5], "dir": "left" },
      { "id": "sandbagA", "image": "images/地下訓練室/sandbag.png", "imageScale": 0.468, "name": "哨兵A的沙包", "at": [14.5, 17.4], "dir": "front" },
      { "id": "sandbagB", "image": "images/地下訓練室/sandbag.png", "imageScale": 0.468, "name": "哨兵B的沙包", "at": [14.4, 13.4], "dir": "front" },
      { "id": "sandbagC", "image": "images/地下訓練室/sandbag.png", "imageScale": 0.468, "name": "哨兵C的沙包", "at": [15, 15.6], "dir": "front" },
      {
        "id": "noah",
        "sprite": "noah_A",
        "name": "諾亞",
        "at": [11.9, 20.2],
        "dir": "back",
        "speed": 60,
        "hidden": true,
        "carry": "images/道具/water.png"
      },
      { "id": "winterSit", "sprite": "winter_A", "name": "溫特", "bed": [11, 21], "at": [9.5, 21], "carry": "images/道具/water.png", "carrySitDx": -11 },
      { "id": "noahSit", "sprite": "noah_A", "name": "諾亞", "bed": [13, 21], "at": [11.5, 21] },
      { "id": "kobayashi", "sprite": "mob_B", "name": "小林", "at": [26.2, 16.1], "dir": "front", "speed": 30, "hidden": true }
    ],
    "beats": [
      {
        "speaker": "",
        "text": "砰。",
        "wait": 1.4,
        "screen": "black",
        "screenFade": 0.1,
        "sfx": "storyPunch",
        "sfxVolume": 0.75,
        "punch": { "winter": true }
      },
      { "speaker": "", "text": "砰砰。", "wait": 0.6, "sfx": "storyPunch", "sfxVolume": 1.35 },
      { "speaker": "", "text": "砰！", "wait": 0.4, "sfx": "storyPunch", "sfxVolume": 2.1, "textSize": 24 },
      {
        "speaker": "",
        "text": "訓練室的一角傳來了有人在打沙包的聲音。",
        "wait": 1.8,
        "screen": "clear",
        "screenFade": 1.6,
        "camera": "沙包",
        "shout": { "winter": true },
        "sfx": "storyPunch",
        "sfxVolume": 1.65
      },
      { "speaker": "", "text": "另一邊有幾個哨兵在做體能訓練，全都很自覺地站在離他很遠的地方。", "wait": 1.2, "camera": "全景" },
      {
        "speaker": "哨兵A",
        "text": "（小聲）……那是部隊長？",
        "wait": 0.3,
        "shout": { "winter": true },
        "sfx": "storyPunch",
        "sfxVolume": 1.05,
        "emote": { "sentB": "drop" }
      },
      { "speaker": "哨兵B", "text": "（小聲）別看了。你沒聽說上次海報那件事嗎？", "wait": 0.3, "emote": { "sentC": "drop" } },
      { "speaker": "", "text": "溫特最後一記重拳。", "wait": 0.5, "camera": "沙包", "shout": { "winter": true }, "sfx": "storyPunch", "sfxVolume": 2.7 },
      {
        "speaker": "",
        "text": "沙包整個晃盪起來，啪的一聲，沙子從破口沙沙地漏出來。",
        "wait": 0.3,
        "sfx": "storySandbagBreak",
        "punch": { "winter": false },
        "leak": { "sandbag": true }
      },
      {
        "speaker": "",
        "text": "哨兵們趕緊跑掉了。",
        "wait": 0.4,
        "camera": "全景",
        "emote": { "sentA": "" },
        "speed": { "sentA": 130, "sentB": 130, "sentC": 130 },
        "exit": { "sentA": [11.6, 20.4], "sentB": [12.1, 20.6], "sentC": [11.2, 20.8] }
      },
      {
        "speaker": "",
        "text": "諾亞拿著毛巾和一瓶水走了進來。",
        "wait": 1.4,
        "camera": "沙包",
        "move": { "noah": [11, 15.7] },
        "face": { "noah": "left", "winter": "right" }
      },
      { "speaker": "諾亞", "text": "……這是這個月第幾個了？", "wait": 0.3, "face": { "noah": "left" } },
      { "speaker": "", "text": "溫特接過毛巾。", "wait": 0.3, "face": { "noah": "left" } },
      { "speaker": "溫特", "text": "第三個。", "wait": 0.3 },
      { "speaker": "諾亞", "text": "塔納說，再這樣下去要跟你收沙包的錢喔。", "wait": 0.3 },
      { "speaker": "溫特", "text": "大不了從薪水裡面扣。", "wait": 0.3, "screen": "black", "screenFade": 1.6 },
      {
        "speaker": "",
        "text": "諾亞笑了笑，兩人走到底下的長椅上坐著閒聊。",
        "wait": 1.2,
        "camera": "長椅",
        "hide": { "winter": true, "noah": true },
        "bgm": "music/基地音樂/relaxing-piano-music.mp3"
      },
      { "speaker": "諾亞", "text": "跟你說個好消息。這禮拜的騷擾投訴單，少了一半。", "wait": 1.4, "screen": "clear", "screenFade": 1.3 },
      { "speaker": "", "text": "溫特擦汗的手停了一下。", "wait": 0.3 },
      { "speaker": "溫特", "text": "……還是太多了。", "wait": 0.3 },
      { "speaker": "諾亞", "text": "真是的，你這樣一直勉強自己，會累壞的。", "wait": 0.3 },
      { "speaker": "溫特", "text": "畢竟想讓那群哨兵乖乖聽話，要靠武力才行。", "wait": 0.3 },
      { "speaker": "諾亞", "text": "……嗯？", "wait": 0.3 },
      { "speaker": "溫特", "text": "那些傢伙仗著自己力量大，就以為嚮導們可以隨意擺布", "wait": 0.3 },
      { "speaker": "溫特", "text": "只要讓他們覺得你是可以欺負的，他們就會為所欲為，以為什麼事都能做。一次……兩次……無數次……。", "wait": 0.5 },
      { "speaker": "溫特", "text": "我要強到他們連伸手的念頭都不敢有，不能讓任何一個哨兵有看輕我的機會。", "wait": 0.3 },
      { "speaker": "諾亞", "text": "……辛苦了。", "wait": 0.3 },
      { "speaker": "溫特", "text": "不辛苦。習慣了。", "wait": 0.6 },
      { "speaker": "", "text": "溫特站起來，把毛巾甩到肩上。", "wait": 0.3, "place": { "winterSit": [11.8, 20.9] }, "face": { "winterSit": "front" } },
      { "speaker": "溫特", "text": "而且哨兵這種生物，我本來就最討厭了。", "wait": 0.4 },
      {
        "speaker": "",
        "text": "溫特和諾亞一起往樓梯走去。諾亞聊著最近隊員們發生的瑣碎小事，但溫特都沒聽進去",
        "wait": 1.6,
        "camera": "樓梯口",
        "place": { "noahSit": [13.7, 20.9] },
        "move": { "winterSit": [22, 21.7], "noahSit": [20, 21.7] },
        "face": { "winterSit": "right", "noahSit": "right" },
        "speed": { "winterSit": 60, "noahSit": 50 }
      },
      {
        "speaker": "",
        "text": "樓梯上一個哨兵低著頭走下來。臉頰凹下去，制服鬆垮垮的，皮帶多打了兩個洞。",
        "wait": 2.5,
        "move": { "kobayashi": [24.3, 21.6] },
        "face": { "kobayashi": "left" },
        "place": { "kobayashi": [26.4, 15.7] },
        "via": { "kobayashi": [[25.9, 18.7]] },
        "speed": { "kobayashi": 70 }
      },
      { "speaker": "溫特", "text": "你。站住。", "wait": 1 },
      {
        "speaker": "",
        "text": "小林全身一僵，立刻往後退到剛好1.5公尺。",
        "wait": 0.2,
        "hop": { "kobayashi": true },
        "speed": { "kobayashi": 90 },
        "move": { "kobayashi": [25.7, 21.6] },
        "face": { "kobayashi": "left" },
        "emote": { "kobayashi": "shade+drop" }
      },
      { "speaker": "小林", "text": "部、部隊長早！我、我什麼都沒做！", "wait": 0.3, "tremble": { "kobayashi": true } },
      { "speaker": "", "text": "溫特上下打量他。", "wait": 0.6 },
      { "speaker": "溫特", "text": "上個月體檢，幾公斤？", "wait": 0.3 },
      { "speaker": "小林", "text": "……6...62。", "wait": 0.3 },
      { "speaker": "溫特", "text": "現在呢？", "wait": 0.3 },
      { "speaker": "小林", "text": "……55....？", "wait": 0.3 },
      { "speaker": "", "text": "溫特的臉一下子沉下來。", "wait": 0.5, "emote": { "winterSit": "anger" } },
      { "speaker": "溫特", "text": "一個月掉7公斤。你是在減肥，還是在找死？", "wait": 0.3, "shout": { "winterSit": true } },
      { "speaker": "小林", "text": "最、最近任務比較多，汙染值有點高……吃不太下……", "wait": 0.3 },
      { "speaker": "溫特", "text": "汙染值高就申請疏導！不是給我不吃飯！", "wait": 0.3, "shout": { "winterSit": true } },
      { "speaker": "小林", "text": "最近的疏導名額很滿……我一直排不到……想說忍一下還撐得住……", "wait": 0.3 },
      { "speaker": "溫特", "text": "撐得住？你還真貼心？瘦成這樣上前線，是要給異質體送宵夜嗎？", "wait": 0.3 },
      { "speaker": "溫特", "text": "連自己的身體都顧不好，你要怎麼上場守住別人的家？", "wait": 0.3 },
      { "speaker": "", "text": "小林快哭了。", "wait": 0.3 },
      { "speaker": "小林", "text": "對、對不起……", "wait": 0.3 },
      { "speaker": "溫特", "text": "聽好。從今天開始給我寫三餐紀錄報告，每一餐都要拍照。吃了什麼、吃了多少，一口都不准少。", "wait": 0.3, "emote": { "winterSit": "" } },
      { "speaker": "小林", "text": "每、每一餐？", "wait": 0.3 },
      { "speaker": "溫特", "text": "早餐、午餐、晚餐。漏一餐你就完蛋了。", "wait": 0.3 },
      { "speaker": "溫特", "text": "沒胖回五公斤，不准上前線。你們隊長那邊我會講。", "wait": 0.3 },
      { "speaker": "溫特", "text": "還有，今天下午四點，到疏導室報到。", "wait": 0.3 },
      { "speaker": "小林", "text": "疏導室……？可是名額……", "wait": 0.3 },
      { "speaker": "溫特", "text": "名額的事我來處理，我會幫你安排疏導。有意見？", "wait": 0.3 },
      { "speaker": "小林", "text": "沒、沒有！", "wait": 0.3, "hop": { "kobayashi": true } },
      { "speaker": "溫特", "text": "那還不快去吃早餐？", "wait": 0.3 },
      {
        "speaker": "小林",
        "text": "是！！",
        "wait": 0.3,
        "shout": { "kobayashi": true },
        "tremble": { "kobayashi": false },
        "emote": { "kobayashi": "" },
        "speed": { "kobayashi": 120 },
        "move": { "kobayashi": [25.6, 18.9] },
        "face": { "kobayashi": "right" },
        "via": { "kobayashi": [[25.4, 20.5]] }
      },
      {
        "speaker": "",
        "text": "小林跑了兩步又回頭，快速的向溫特九十度鞠躬。",
        "wait": 0.6,
        "face": { "kobayashi": "left" },
        "hop": { "kobayashi": true },
        "move": { "kobayashi": [25.6, 21.3] }
      },
      { "speaker": "小林", "text": "謝謝部隊長！", "wait": 0.3, "shout": { "kobayashi": true } },
      { "speaker": "", "text": "然後衝上樓梯，往餐廳跑去。", "wait": 1, "speed": { "kobayashi": 150 }, "exit": { "kobayashi": [25.9, 15.7] } },
      { "speaker": "", "text": "走廊安靜下來。\n諾亞看著溫特，笑得很無奈。", "wait": 0.8 },
      { "speaker": "溫特", "text": "……看什麼。", "wait": 0.3, "face": { "winterSit": "noahSit" } },
      { "speaker": "諾亞", "text": "唉……這就是哨兵會喜歡纏著你的理由吧？", "wait": 0.3 },
      { "speaker": "溫特", "text": "……嘖……煩死了。", "wait": 0.4 }
    ],
    "opening": { "black": 1, "fade": 1.5 },
    "bgmVolume": 0.3,
    "vignette": 0.4
  },
  "saku_birthday": {
    "map": "map_4fe1f5d9-c9f2-4b3d-9f68-b5064dd38640",
    "title": "朔的生日",
    "zoom": 2.6,
    "endTitle": "朔的生日",
    "endText": "2026/11/8",
    "bgm": "music/birthday.mp3",
    "bgmVolume": 0.45,
    "opening": { "black": 1, "fade": 1.5 },
    "cameras": { "全景": [13.8, 19.2, 2.6], "壽星桌": [13.8, 18.5, 3.3], "朔": [14.4, 18.3, 4] },
    "portraits": {
      "朔": "saku_B",
      "赫真": "kakuma_C",
      "雷德": "red_A",
      "溫特": "winter_A",
      "艾德林": "eldrin_A",
      "阿瓦倫": "avaren_A",
      "塔納": "taana_A",
      "柯林": "colyn_A",
      "伊德": "eden_B",
      "薩冷": "salem_B",
      "凱爾": "cael_C",
      "羅恩": "rowan_C"
    },
    "actors": [
      { "id": "eldrin", "sprite": "eldrin_A", "name": "艾德林", "bed": [9, 17], "horn": true },
      { "id": "avaren", "sprite": "avaren_A", "name": "阿瓦倫", "bed": [11, 17], "horn": true },
      {
        "id": "kakuma",
        "sprite": "kakuma_C",
        "name": "赫真",
        "bed": [13, 17],
        "equip": { "head": "birthday-hat", "face": "birthday-glasses" },
        "horn": true
      },
      { "id": "saku", "sprite": "saku_B", "name": "朔", "bed": [14, 17], "equip": { "head": "birthday-hat", "face": "birthday-glasses" } },
      { "id": "taana", "sprite": "taana_A", "name": "塔納", "bed": [16, 17], "horn": true },
      { "id": "colyn", "sprite": "colyn_A", "name": "柯林", "bed": [17, 17], "horn": true },
      { "id": "eden", "sprite": "eden_B", "name": "伊德", "bed": [9, 20], "popper": true },
      { "id": "salem", "sprite": "salem_B", "name": "薩冷", "bed": [11, 20], "popper": true },
      { "id": "red", "sprite": "red_A", "name": "雷德", "bed": [13, 20], "popper": true },
      { "id": "winter", "sprite": "winter_A", "name": "溫特", "bed": [14, 20], "popper": true },
      { "id": "cael", "sprite": "cael_C", "name": "凱爾", "bed": [16, 20], "popper": true },
      { "id": "rowan", "sprite": "rowan_C", "name": "羅恩", "bed": [17, 20], "popper": true }
    ],
    "beats": [
      { "speaker": "", "text": "今天的餐廳，難得擠滿了人。", "wait": 1, "camera": "全景" },
      { "speaker": "", "text": "長桌上擺滿了蛋糕，正中間是一個插著蠟燭的大蛋糕。", "wait": 0.6 },
      { "speaker": "朔", "text": "……為什麼大家都在這裡。", "wait": 0.4, "camera": "壽星桌" },
      { "speaker": "赫真", "text": "學長！今天是你生日耶！", "wait": 0.2, "hop": { "kakuma": true } },
      { "speaker": "朔", "text": "……我知道。", "wait": 0.4 },
      { "speaker": "赫真", "text": "帽子跟眼鏡都是我幫你戴的喔！很適合吧！", "wait": 0.3, "emote": { "kakuma": "sparkle" } },
      { "speaker": "朔", "text": "……我還以為是今天的制服。", "wait": 0.4, "emote": { "kakuma": "" } },
      { "speaker": "雷德", "text": "耶～壽星坐好了！大家，拉炮拿好——", "wait": 0.4, "camera": "全景" },
      { "speaker": "溫特", "text": "數到三。", "wait": 0.3 },
      { "speaker": "溫特", "text": "一、二——", "wait": 0.3 },
      {
        "speaker": "大家",
        "text": "朔，生日快樂！！",
        "wait": 0.5,
        "pop": { "eden": true, "salem": true, "red": true, "winter": true, "cael": true, "rowan": true },
        "confetti": true,
        "shout": { "kakuma": true },
        "hop": { "colyn": true, "kakuma": true }
      },
      { "speaker": "赫真", "text": "噗噗——！學長生日快樂！！", "wait": 0.3, "blow": { "kakuma": true, "colyn": true, "eldrin": true } },
      { "speaker": "柯林", "text": "生日快樂！所以蛋糕可以吃了嗎！", "wait": 0.3, "blow": { "colyn": true } },
      { "speaker": "塔納", "text": "生日快樂。吃完蛋糕我就可以下班了吧。", "wait": 0.3, "blow": { "taana": true } },
      { "speaker": "艾德林", "text": "朔，生日快樂。今年也要好好照顧自己喔。", "wait": 0.3 },
      { "speaker": "", "text": "阿瓦倫看了艾德林一眼，才小聲開口。", "wait": 0.4 },
      { "speaker": "阿瓦倫", "text": "……生日快樂。", "wait": 0.3, "blow": { "avaren": true } },
      { "speaker": "伊德", "text": "生日快樂！今天的主角是你！", "wait": 0.3 },
      { "speaker": "薩冷", "text": "生日快樂，願你新的一歲平安順利。", "wait": 0.3 },
      { "speaker": "凱爾", "text": "生日快樂。羅恩，你也說一句吧。", "wait": 0.3 },
      { "speaker": "羅恩", "text": "……生日快樂。", "wait": 0.4 },
      { "speaker": "雷德", "text": "生日快樂，朔！以後也請多指教！", "wait": 0.3 },
      { "speaker": "溫特", "text": "生日快樂。今天放你一天假，好好過。", "wait": 0.3 },
      { "speaker": "朔", "text": "……謝謝大家。", "wait": 0.4, "emote": { "saku": "flower" } },
      {
        "speaker": "赫真",
        "text": "嘿嘿！學長，快許願吹蠟燭！",
        "wait": 0.3,
        "hop": { "kakuma": true },
        "blow": { "kakuma": true },
        "emote": { "kakuma": "flower" }
      },
      {
        "speaker": "",
        "text": "大家一起拍手，彩帶還在一片一片地往下飄。",
        "wait": 0.6,
        "camera": "全景",
        "blow": { "colyn": true, "taana": true, "eldrin": true, "avaren": true }
      },
      { "speaker": "", "text": "", "wait": 0.8, "screen": "black", "screenFade": 1.8, "banner": "2026/11/8\nJJ生日快樂！", "bannerDelay": 2.1 }
    ],
    "lights": [[13.9, 18.4, 6.5, "#fe9a9a", 0.55, "overlay"], [14.1, 21.3, 6.5, "#ffc7c7", 0.55, "overlay"]],
    "darkness": true,
    "vignette": 0.3,
    "darkBlend": "multiply",
    "darkColor": "#c9cae4"
  },
  "red_chicken_02": {
    "map": "map_story_2f_chicken",
    "title": "雷德 · 雷德的鹹酥雞",
    "zoom": 2.6,
    "endTitle": "雷德的鹹酥雞",
    "footsteps": true,
    "cameras": { "休息室": [9.8, 7.3, 2.9], "休息區": [32.6, 22.8, 2.7], "疏導室": [26.1, 7.8, 3.1], "疏導室紀錄": [24.6, 7.8, 3.1] },
    "portraits": { "溫特": "winter_A", "雷德": "red_A", "安柏": "amber_A", "希奧妮": "theonie_A", "克莉思": "chris_A", "路德": "luther_A" },
    "actors": [
      { "id": "amberSit", "sprite": "amber_A", "name": "安柏", "bed": [7, 5], "at": [7, 5] },
      { "id": "theonieSit", "sprite": "theonie_A", "name": "希奧妮", "bed": [10, 5], "at": [10, 5] },
      { "id": "amber", "sprite": "amber_A", "name": "安柏", "at": [7.4, 7.2], "dir": "front", "hidden": true },
      {
        "id": "red",
        "sprite": "red_A",
        "name": "雷德",
        "at": [9.2, 10.9],
        "dir": "back",
        "speed": 55,
        "hidden": true,
        "carry": "images/道具/salty-chicken-bag.png"
      },
      { "id": "chris", "sprite": "chris_A", "name": "克莉思", "at": [32.3, 22.6], "dir": "front" },
      { "id": "luther", "sprite": "luther_A", "name": "路德", "at": [33.7, 22.6], "dir": "front" },
      { "id": "winter", "sprite": "winter_A", "name": "溫特", "at": [23.6, 25.3], "dir": "right", "hidden": true },
      { "id": "redSit", "sprite": "red_A", "name": "雷德", "at": [24.9, 8.1], "dir": "right" },
      { "id": "winterSit", "sprite": "winter_A", "name": "溫特", "bed": [26, 8], "at": [26, 8], "dir": "left", "seatDx": -4 },
      { "id": "paperAmber", "image": "images/道具/小圖/罰寫紙筆-左.png", "imageScale": 1, "onTop": true, "name": "", "at": [9.3, 6.2] },
      { "id": "paperTheonie", "image": "images/道具/小圖/罰寫紙筆.png", "imageScale": 1, "onTop": true, "name": "", "at": [10.2, 6.2] }
    ],
    "beats": [
      { "speaker": "", "text": "沙沙、沙沙……", "wait": 1, "camera": "休息室", "bgm": "music/基地音樂/spring-day.mp3", "bgmFadeOut": 0, "bgmVol": 0.25 },
      { "speaker": "", "text": "哨兵休息室裡，只聽得見筆在紙上寫字的聲音。", "wait": 0.4 },
      { "speaker": "", "text": "安柏和希奧妮正在罰寫事故檢討報告書。\n安柏10000字，希奧妮13000字。", "wait": 0.3, "emote": { "amberSit": "drop" } },
      { "speaker": "希奧妮", "text": "手好酸...\n", "wait": 0.3, "emote": { "theonieSit": "anger" } },
      { "speaker": "希奧妮", "text": "不行了！13000字怎麼可能在明天早上前寫完！！那個傢伙根本是惡魔！", "wait": 0.3, "shout": { "theonieSit": true } },
      { "speaker": "安柏", "text": "溫特部隊長已經手下留情了......", "wait": 0.3, "emote": { "amberSit": "sweat" } },
      {
        "speaker": "",
        "text": "門打開了。雷德提著一袋鹹酥雞走進來。",
        "wait": 1.6,
        "move": { "red": [9.2, 9.4] },
        "face": { "red": "back", "theonieSit": "red", "amberSit": "redSit" },
        "emote": { "theonieSit": "", "amberSit": "" }
      },
      {
        "speaker": "雷德",
        "text": "將江～我帶鹽酥雞來給你們當消夜了～加了很多九層塔超香的ㄛ\n怎麼樣～有沒有很感動～",
        "wait": 0.3,
        "hop": { "red": true },
        "face": { "amberSit": "redSit" },
        "carry": { "red": "images/道具/salty-chicken-bag.png" }
      },
      {
        "speaker": "",
        "text": "安柏嚇了一跳，趕快跑到雷德面前。",
        "wait": 0.8,
        "hide": { "amberSit": true },
        "place": { "amber": [7.4, 7.2] },
        "speed": { "amber": 120 },
        "move": { "amber": [9.3, 8.3] },
        "face": { "amber": "red" }
      },
      { "speaker": "安柏", "text": "隊、隊長！你的身體沒事嗎！？怎麼能這麼快就出院了？你身上的傷呢？？", "wait": 0.3, "emote": { "amber": "sweat" }, "hop": { "amberSit": true } },
      { "speaker": "雷德", "text": "沒事沒事！你看，好得很！", "wait": 0.3, "hop": { "red": true } },
      { "speaker": "雷德", "text": "我重生了，現在我要奪回屬於我的一切！\n哈哈哈是不是很帥？", "wait": 0.3, "hop": { "red": true } },
      { "speaker": "安柏", "text": "……\n幸好...！隊長的自癒能力好厲害", "wait": 0.5, "emote": { "amber": "shade", "theonieSit": "shade" } },
      { "speaker": "安柏", "text": "但是隊長為什麼要來這裡？怎麼不回寢室好好休息呢？", "wait": 0.3, "emote": { "amber": "", "theonieSit": "" } },
      { "speaker": "雷德", "text": "這個嗎......\n其實……我也被部隊長罰寫了 2000 字的檢討報告書。", "wait": 0.3, "emote": { "red": "drop" } },
      { "speaker": "安柏", "text": "天啊！怎麼會？", "wait": 0.3, "shout": { "amber": true } },
      { "speaker": "安柏", "text": "部隊長也太殘忍了吧...你明明是傷患還要處罰你...", "wait": 0.3, "emote": { "amberSit": "shade" } },
      { "speaker": "希奧妮", "text": "讓剛被烤焦的傷患罰寫？那傢伙真是沒人性。", "wait": 0.3 },
      { "speaker": "雷德", "text": "呃……嗯……沒有啦，部隊長也沒有那麼壞啦……那個，就是……", "wait": 0.3, "emote": { "red": "drop" } },
      {
        "speaker": "",
        "text": "",
        "wait": 1.2,
        "emote": { "theonieSit": "", "amber": "", "red": "" },
        "caption": ["40 分鐘前", "應變中心　休息區"],
        "bgmLevel": { "vol": 0.1, "secs": 5 }
      },
      {
        "speaker": "",
        "text": "雷德提著鹹酥雞，在休息區遇到了路德和克莉思。",
        "wait": 1.6,
        "filter": "",
        "camera": "休息區",
        "place": { "red": [33, 24.2] },
        "face": { "red": "back" }
      },
      { "speaker": "雷德", "text": "路德！克莉思！要不要吃鹹酥雞？", "wait": 0.3, "hop": { "red": true } },
      { "speaker": "克莉思", "text": "你沒事吧？聽說你今天被烤焦送醫了。", "wait": 0.3 },
      { "speaker": "雷德", "text": "哈哈哈我沒事啦～不用擔心～你們要吃鹹酥雞嗎？", "wait": 0.3 },
      { "speaker": "路德", "text": "學長你自己多吃一點吧……", "wait": 0.3, "emote": { "luther": "drop" } },
      {
        "speaker": "",
        "text": "這時，溫特正好從走廊經過。",
        "wait": 1.2,
        "place": { "winter": [23.8, 26] },
        "speed": { "winter": 70 },
        "move": { "winter": [28.1, 25.9] },
        "face": { "winter": "red" }
      },
      {
        "speaker": "",
        "text": "一看見雷德，溫特的臉色瞬間沉了下來。",
        "wait": 0.9,
        "emote": { "winter": "anger", "luther": "" },
        "speed": { "winter": 150 },
        "move": { "winter": [31.3, 24.4] },
        "face": { "winter": "red", "red": "winter" }
      },
      { "speaker": "溫特", "text": "喂！你這白癡！為什麼沒待在醫院裡！！", "wait": 0.3, "shout": { "winter": true } },
      { "speaker": "雷德", "text": "啊！部隊長～你要不要吃鹹酥雞？", "wait": 0.3, "hop": { "red": true } },
      { "speaker": "溫特", "text": "現在是吃鹹酥雞的時候嗎？為什麼從醫院跑出來了？！", "wait": 0.3, "shout": { "winter": true } },
      { "speaker": "雷德", "text": "咦？因為我已經康復啦～你看，我身上已經沒有燒焦的痕跡了吧～像全新的一樣！", "wait": 0.3, "hop": { "red": true } },
      { "speaker": "", "text": "雖然雷德這樣說，但頭髮還是微微捲翹，笑容也像是帶著一點疲憊。", "wait": 0.4 },
      { "speaker": "溫特", "text": "（怎麼有人能這麼蠢……雖然有聽說這傢伙的自癒能力很強……）", "wait": 0.3, "emote": { "winter": "shade" } },
      { "speaker": "溫特", "text": "（……但說不定腦袋的損傷無法自癒。）", "wait": 0.3 },
      { "speaker": "雷德", "text": "我來送消夜給希奧妮和安柏，部隊長要不要也來一點？", "wait": 0.3 },
      { "speaker": "溫特", "text": "你這傢伙，跟我過來一下！", "wait": 0.3, "emote": { "winter": "anger" }, "hop": { "amberSit": true } },
      { "speaker": "", "text": "溫特轉身就往疏導室走。", "wait": 0.6, "speed": { "winter": 90 }, "exit": { "winter": [23.2, 25.3] }, "emote": { "winter": "" } },
      {
        "speaker": "雷德",
        "text": "啊！好的！",
        "wait": 0.3,
        "hop": { "red": true },
        "speed": { "red": 100 },
        "exit": { "red": [23.2, 25.5] },
        "emote": { "red": "" }
      },
      { "speaker": "克莉思", "text": "雷德！好好保重身體！", "wait": 0.3 },
      {
        "speaker": "路德",
        "text": "學姊你什麼時候偷拿了一包……？",
        "wait": 0.5,
        "carry": { "chris": "images/道具/salty-chicken-bag.png" },
        "emote": { "chris": "flower", "luther": "shade+drop" },
        "bgm": "music/基地音樂/snowfall-music-box.mp3",
        "bgmFadeOut": 7,
        "bgmDelay": 2,
        "bgmFadeIn": 8
      },
      { "speaker": "", "text": "", "wait": 0.3, "screen": "black", "screenFade": 1, "emote": { "chris": "", "luther": "" } },
      {
        "speaker": "",
        "text": "疏導室。溫特把雷德按在床上，自己坐到旁邊的圓椅上，調出負荷檢測儀的數據。",
        "wait": 1.4,
        "screen": "clear",
        "screenFade": 1.2,
        "camera": "疏導室",
        "meter": { "label": "雷德・負荷率", "value": 75, "line": 80, "secs": 1.8 }
      },
      { "speaker": "溫特", "text": "果然……你的負荷率已經飆到 68% 了。短時間內快速痊癒，不可能沒有副作用……", "wait": 0.3 },
      { "speaker": "雷德", "text": "……哇！真的假的？好久沒這麼高了，難怪我覺得不太舒服欸！", "wait": 0.3 },
      { "speaker": "", "text": "溫特生氣的揪住了雷德頭上那根翹起來的紅毛。", "wait": 0.3 },
      { "speaker": "溫特", "text": "身為隊長，你連基本的自我健康檢測都不會嗎？這是失職！你這個蠢貨！", "wait": 0.3, "shout": { "winterSit": true }, "emote": { "winterSit": "anger" } },
      { "speaker": "溫特", "text": "要是暴走了給中心帶來麻煩，你能夠負起責任嗎？！", "wait": 0.3, "shout": { "winterSit": true } },
      {
        "speaker": "雷德",
        "text": "啊！對不起對不起對不起！我知道錯了！！",
        "wait": 0.3,
        "shout": { "redSit": true },
        "emote": { "redSit": "sweat" },
        "tremble": { "amberSit": true }
      },
      { "speaker": "", "text": "溫特終於放開了手。", "wait": 0.4, "emote": { "winterSit": "" }, "tremble": { "red": false } },
      { "speaker": "溫特", "text": "這次的事故你也有責任。作為隊長，你卻指揮不當。", "wait": 0.3 },
      { "speaker": "溫特", "text": "你也給我寫檢討報告書 1000 字！後天中午前交給我！", "wait": 0.3 },
      { "speaker": "雷德", "text": "知道了……", "wait": 0.3, "emote": { "redSit": "shade" } },
      { "speaker": "雷德", "text": "說到這個，部隊長，你能不能稍微減輕他們的處罰？希奧妮和安柏不是故意的，你看我現在不是也好好的沒事嗎？", "wait": 0.3, "emote": { "redSit": "" } },
      { "speaker": "溫特", "text": "什麼……？雷德隊長……你還有力氣包庇你的隊員啊？", "wait": 0.3, "emote": { "winterSit": "anger" } },
      { "speaker": "溫特", "text": "看來你很有精神嘛。檢討報告增加到 4000 字。", "wait": 0.3, "emote": { "winterSit": "" } },
      { "speaker": "雷德", "text": "呃啊啊啊……！！！怎麼這樣～～", "wait": 0.3, "shout": { "redSit": true }, "emote": { "redSit": "sweat" } },
      { "speaker": "溫特", "text": "唉……真讓人頭痛……看你可憐，字數就幫你打五折吧。", "wait": 0.3, "emote": { "winterSit": "", "redSit": "" } },
      { "speaker": "溫特", "text": "……我幫你送疏導申請。", "wait": 0.3 },
      {
        "speaker": "",
        "text": "溫特調出雷德的疏導紀錄。",
        "wait": 0.6,
        "camera": "疏導室紀錄",
        "records": {
          "title": "雷德・疏導紀錄",
          "sub": "近六個月的疏導名額",
          "rows": ["10 月｜名額轉讓｜→ 路德", "9 月｜名額轉讓｜→ 安柏", "8 月｜名額轉讓｜→ 路德", "7 月｜名額轉讓｜→ 第三小隊", "6 月｜名額轉讓｜→ 安柏", "5 月｜疏導完成｜嚮導：諾亞"]
        }
      },
      { "speaker": "溫特", "text": "上個禮拜，轉讓給路德。上上禮拜，轉讓給安柏。再上個月……", "wait": 2.2 },
      { "speaker": "溫特", "text": "……你上一次接受疏導，是半年前。", "wait": 0.3 },
      { "speaker": "雷德", "text": "哈哈……我還以為上禮拜才疏導過耶。", "wait": 0.3, "emote": { "redSit": "drop" } },
      { "speaker": "溫特", "text": "給我合理的解釋。", "wait": 0.3, "records": false, "camera": "疏導室" },
      { "speaker": "雷德", "text": "就是……我的負荷值會自己慢慢降下來嘛！跟我的傷一樣，放著不管就會好。", "wait": 0.3, "emote": { "redSit": "" } },
      { "speaker": "雷德", "text": "可是其他人不一樣啊，負荷高會很危險的，而且會很難受......", "wait": 0.3 },
      { "speaker": "雷德", "text": "嚮導們那麼忙，名額本來就不夠。那給更需要的人比較好啊！", "wait": 0.3 },
      { "speaker": "溫特", "text": "「自己降下來」。那現在的68是什麼？", "wait": 0.3 },
      { "speaker": "雷德", "text": "呃……這次比較慢一點點？", "wait": 0.3, "emote": { "redSit": "drop" } },
      { "speaker": "溫特", "text": "再高一點，你就是那個「危險的人」了。", "wait": 0.3 },
      { "speaker": "", "text": "雷德安靜了一下。", "wait": 1, "emote": { "redSit": "" } },
      { "speaker": "雷德", "text": "……可是......我寧願讓給別人......。\n", "wait": 0.3 },
      { "speaker": "", "text": "說到這裡，雷德的笑容停了一拍，才又掛回臉上。", "wait": 0.6 },
      { "speaker": "雷德", "text": "總之！我恢復力很強啦！沒事啦！", "wait": 0.3, "emote": { "redSit": "sparkle" } },
      { "speaker": "", "text": "溫特注意到了，但什麼都沒問。", "wait": 0.6, "emote": { "redSit": "" } },
      { "speaker": "溫特", "text": "……", "wait": 0.8 },
      { "speaker": "溫特", "text": "把手給我。", "wait": 0.3 },
      { "speaker": "雷德", "text": "啊……好！", "wait": 0.3, "hop": { "redSit": true } },
      { "speaker": "溫特", "text": "現在申請疏導還需要一段時間，我直接幫你處理吧。之後的疏導報告就給你免了。", "wait": 0.3 },
      {
        "speaker": "",
        "text": "溫特握住雷德的手，開始疏導。",
        "wait": 1.2,
        "heal": { "from": "winterSit", "to": "redSit" },
        "meter": { "label": "雷德・負荷率", "value": 24, "line": 80, "secs": 7 }
      },
      { "speaker": "溫特", "text": "不要跟別人說我有幫你疏導，不然會一堆人跑來找我申請。", "wait": 0.3 },
      { "speaker": "雷德", "text": "知道了！謝謝部隊長！明明我的負荷值放著不管也會自己恢復的……！我真是太感動了～～", "wait": 0.3, "emote": { "redSit": "flower" } },
      { "speaker": "雷德", "text": "感覺有股夜晚森林的清香～", "wait": 0.3, "emote": { "redSit": "flower+sparkle" } },
      { "speaker": "溫特", "text": "閉嘴吧，你讓我不舒服。", "wait": 0.3, "emote": { "winterSit": "anger" } },
      { "speaker": "雷德", "text": "部隊長真是太善良了～～而且超級厲害，不愧是 S 級的嚮導！超帥的！！", "wait": 0.3, "emote": { "redSit": "sparkle" } },
      { "speaker": "溫特", "text": "煩死人了……請你不要誤會，我只是在盡上司的職責。", "wait": 0.3, "screen": "black", "screenFade": 2.2, "emote": { "winterSit": "" } },
      {
        "speaker": "雷德",
        "text": "部隊長人不壞啦！\n就是…就是…這次的鹹酥雞是部隊長請客的！",
        "wait": 1.4,
        "screen": "clear",
        "screenFade": 1.2,
        "filter": "",
        "heal": false,
        "meter": false,
        "camera": "休息室",
        "place": { "red": [9.6, 9.3] },
        "face": { "red": "back" },
        "emote": { "redSit": "", "winterSit": "" }
      },
      { "speaker": "希奧妮", "text": "這樣就能收買你嗎？真是好騙的傢伙。", "wait": 0.3 },
      { "speaker": "安柏", "text": "隊長……答應我，有人找你去柬埔寨工作，千萬別去！", "wait": 0.3, "shout": { "amber": true }, "emote": { "amber": "sweat" } }
    ],
    "opening": { "black": 1, "fade": 1.5 },
    "bgmVolume": 0.3,
    "vignette": 0.3,
    "bgmFadeIn": 3
  },
  "red_cat_04": {
    "map": "map_story_cat_red",
    "title": "雷德 · 像貓咪一樣",
    "zoom": 2.4,
    "endTitle": "像貓咪一樣",
    "footsteps": true,
    "cameras": {
      "大廳": [57.2, 11.4, 2.4],
      "餐廳": [9.5, 41.1, 2.5],
      "會議室門口": [51.6, 11.8, 2.6],
      "辦公室門口": [43.6, 11.6, 2.8],
      "海報": [44, 9.6, 5],
      "休息區": [33.3, 6.8, 3]
    },
    "portraits": { "雷德": "red_A", "溫特": "winter_A", "艾德林": "eldrin_A", "諾亞": "noah_A" },
    "actors": [
      { "id": "winter", "sprite": "winter_A", "name": "溫特", "at": [61.5, 11.2], "dir": "front", "speed": 60, "hidden": true },
      { "id": "red", "sprite": "red_A", "name": "雷德", "at": [57.8, 11.2], "dir": "front", "speed": 110, "hidden": true },
      { "id": "winterSit", "sprite": "winter_A", "name": "溫特", "bed": [4, 40], "tray": true },
      { "id": "redSit", "sprite": "red_A", "name": "雷德", "bed": [7, 40], "hidden": true, "carry": "images/道具/red-bean-cake-bag.png" },
      { "id": "mob1", "sprite": "mob_B", "name": "哨兵", "bed": [13, 40], "tray": true },
      { "id": "mob2", "sprite": "mob_B", "name": "哨兵", "bed": [14, 40], "tray": true },
      { "id": "mob3", "sprite": "mob_B", "name": "哨兵", "bed": [14, 43], "tray": true },
      { "id": "redTalk", "sprite": "red_A", "name": "雷德", "bed": [31, 5], "hidden": true },
      { "id": "eldrin", "sprite": "eldrin_A", "name": "艾德林", "bed": [34, 5], "hidden": true },
      { "id": "noah", "sprite": "noah_A", "name": "諾亞", "bed": [34, 6], "hidden": true },
      { "id": "snackTea", "image": "images/道具/小圖/麥香奶茶.png", "imageScale": 1, "onTop": true, "name": "", "at": [32.65, 5.4], "hidden": true },
      { "id": "snackPuff", "image": "images/道具/小圖/美美小泡芙.png", "imageScale": 1, "onTop": true, "name": "", "at": [33.1, 5.5], "hidden": true },
      { "id": "snackFish", "image": "images/道具/小圖/南海鱈魚香絲.png", "imageScale": 1, "onTop": true, "name": "", "at": [33.5, 5.4], "hidden": true }
    ],
    "beats": [
      {
        "speaker": "",
        "text": "",
        "wait": 1.6,
        "auto": 1.2,
        "camera": "大廳",
        "caption": ["早上 8:00", "2F　應變中心大廳"],
        "bgm": "music/基地音樂/spring-day.mp3",
        "bgmFadeOut": 0,
        "bgmVol": 0.22
      },
      {
        "speaker": "",
        "text": "電梯門打開，溫特拿著資料夾走了出來。",
        "wait": 3.2,
        "auto": 0.8,
        "elevator": "open",
        "follow": "winter",
        "speed": { "winter": 58 },
        "exit": { "winter": [14, 11.2] },
        "via": { "winter": [[61.5, 11.5], [14.9, 11.6]] },
        "exitSfx": "storyDoorSlam",
        "holdAt": { "winter": [53.1, 11.8] }
      },
      {
        "speaker": "",
        "text": "溫特走過嚮導辦公室門口時，樓梯口突然衝出一個紅色的身影。",
        "wait": 0.2,
        "auto": 2.3,
        "elevator": "close",
        "speed": { "red": 130, "winter": 38 },
        "trail": { "red": "winter" },
        "carry": { "red": "images/道具/小圖/麥香奶茶.png" }
      },
      { "speaker": "雷德", "text": "部隊長早安！今天也是很適合出勤的好天氣耶！", "wait": 0.3, "auto": 1.9 },
      { "speaker": "溫特", "text": "……", "wait": 0.6, "auto": 0.7 },
      { "speaker": "雷德", "text": "要不要喝這個？早餐要喝點東西才有力氣喔！", "wait": 0.3, "auto": 1.8 },
      { "speaker": "", "text": "溫特看都沒看奶茶一眼，腳步也沒停。\n雷德拿著奶茶，一路跟在後面。", "wait": 0.6, "auto": 2.5 },
      { "speaker": "雷德", "text": "部隊長你吃早餐了嗎？我今天吃了兩個飯糰，一個肉鬆、一個鮪魚！", "wait": 0.3, "auto": 2.4 },
      { "speaker": "雷德", "text": "本來想買三個的，可是排我前面的人把最後一個鮭魚拿走了……", "wait": 0.3, "auto": 2.3 },
      { "speaker": "溫特", "text": "……", "wait": 0.6, "auto": 0.7 },
      { "speaker": "雷德", "text": "啊對了，我跟你說喔，我們隊上的安柏最近練雷電練得超認真，昨天只劈歪了8次耶！比上禮拜少了2次！很厲害吧？", "wait": 0.3, "auto": 1.4, "emote": { "red": "sparkle" } },
      { "speaker": "溫特", "text": "……", "wait": 0.6, "auto": 0.7 },
      { "speaker": "雷德", "text": "還有還有，希奧妮昨天睡覺說夢話，一直喊「報告寫完了」，結果早上起來發現根本沒寫，哈哈哈！", "wait": 0.5, "auto": 3.2, "emote": { "red": "" } },
      { "speaker": "雷德", "text": "部隊長走路好快喔！是不是有在偷偷練腿？下次可以教我嗎？", "wait": 0.8, "auto": 2.2 },
      {
        "speaker": "",
        "text": "溫特頭也不回地走進疏導室，門關上了。",
        "wait": 1.2,
        "auto": 1.2,
        "speed": { "winter": 115, "red": 55 },
        "holdAt": { "winter": [14.45, 11.2] }
      },
      { "speaker": "", "text": "雷德看著手上的奶茶。", "wait": 0.8, "auto": 1.5 },
      { "speaker": "雷德", "text": "應該是早上比較沒精神吧。沒關係，中午再來！", "wait": 0.3, "auto": 2.2, "hop": { "red": true }, "emote": { "red": "flower" } },
      { "speaker": "", "text": "", "wait": 1.6, "auto": 1.2, "camera": "餐廳", "caption": ["中午 12:30", "1F　餐廳"], "hide": { "red": true } },
      { "speaker": "", "text": "溫特一個人坐在餐廳角落吃飯。\n周圍的哨兵都很自覺地坐得遠遠的。", "wait": 0.6 },
      {
        "speaker": "",
        "text": "雷德端著餐盤走過來，還多帶了一袋剛出爐的雞蛋糕。",
        "wait": 1.4,
        "place": { "red": [17.5, 40.2] },
        "speed": { "red": 90 },
        "move": { "red": [8.1, 40.6] },
        "face": { "red": "left" },
        "carry": { "red": "images/道具/red-bean-cake-bag.png" }
      },
      { "speaker": "雷德", "text": "部隊長，這裡有人坐嗎？沒有吧！那我坐這邊喔！", "wait": 0.3, "hop": { "red": true } },
      { "speaker": "溫特", "text": "……", "wait": 0.6, "hide": { "red": true }, "show": { "redSit": true } },
      { "speaker": "雷德", "text": "餐廳阿姨今天的滷肉超好吃，你有吃到嗎？啊對了，飯後甜點！附近很有名的雞蛋糕，還是熱的喔！", "wait": 0.3, "hop": { "redSit": true } },
      { "speaker": "", "text": "雷德把雞蛋糕紙袋往溫特那邊推。\n香香甜甜的味道飄了過去。", "wait": 0.5, "emote": { "redSit": "flower" } },
      { "speaker": "", "text": "溫特看了紙袋一眼，繼續吃飯。", "wait": 0.6, "emote": { "redSit": "" } },
      { "speaker": "雷德", "text": "部隊長，你知道母雞跟雞蛋比賽跳高，誰會贏嗎？", "wait": 0.3 },
      { "speaker": "溫特", "text": "……", "wait": 0.8 },
      { "speaker": "雷德", "text": "雞蛋糕！因為它比較「高」！哈哈哈哈！", "wait": 0.3, "emote": { "redSit": "sparkle" }, "hop": { "redSit": true } },
      {
        "speaker": "",
        "text": "其中一個哨兵因為這個爛笑話不小心噴笑了出來",
        "wait": 0.5,
        "tremble": { "mob3": true },
        "hop": { "mob3": true },
        "emote": { "mob1": "drop", "mob2": "drop" }
      },
      {
        "speaker": "",
        "text": "溫特面無表情地站起來，端著餐盤走了。",
        "wait": 1,
        "tremble": { "mob2": false, "mob3": false },
        "emote": { "redSit": "", "mob1": "", "mob2": "" },
        "speed": { "winterSit": 85 },
        "exit": { "winterSit": [17.9, 39.9] }
      },
      { "speaker": "雷德", "text": "（部隊長沒笑……是不是這個太難懂了？下次換簡單一點的。）", "wait": 0.3 },
      { "speaker": "", "text": "雷德把雞蛋糕收回來，丟了一顆進嘴裡。", "wait": 0.5 },
      { "speaker": "雷德", "text": "嗯！真的很好吃！", "wait": 0.3, "hop": { "redSit": true }, "emote": { "redSit": "flower" } },
      {
        "speaker": "",
        "text": "",
        "wait": 1.6,
        "camera": "會議室門口",
        "caption": ["下午 3:00", "2F　走廊"],
        "emote": { "redSit": "" },
        "place": { "red": [52.4, 12.4] },
        "face": { "red": "left" },
        "carry": { "red": "images/道具/小圖/乖乖.png" }
      },
      {
        "speaker": "",
        "text": "溫特開完會走出來，臉色看起來很累。\n雷德早就等在門口了。",
        "wait": 1,
        "place": { "winter": [50.5, 11.4] },
        "face": { "winter": "front", "red": "left" },
        "emote": { "winter": "shade" }
      },
      { "speaker": "雷德", "text": "部隊長辛苦了！開會很累吧？吃點東西補充體力！", "wait": 0.3, "hop": { "red": true } },
      {
        "speaker": "",
        "text": "溫特加快腳步。雷德也加快腳步。",
        "wait": 1.6,
        "camera": "辦公室門口",
        "emote": { "winter": "" },
        "speed": { "winter": 115, "red": 115 },
        "move": { "winter": [45.6, 12], "red": [47.3, 12.9] },
        "moveDelay": { "red": 1 },
        "face": { "red": "left", "winter": "left" }
      },
      { "speaker": "雷德", "text": "你知道嗎，乖乖放在機器旁邊，機器就會乖乖的喔！", "wait": 0.3, "hop": { "red": true } },
      {
        "speaker": "",
        "text": "溫特走到辦公室門口，開門。",
        "wait": 1,
        "emote": { "red": "" },
        "speed": { "winter": 90 },
        "move": { "winter": [42.5, 11.4] },
        "face": { "winter": "back", "red": "left" }
      },
      { "speaker": "雷德", "text": "部隊長，那這個——", "wait": 0.5, "speed": { "red": 90 }, "move": { "red": [43.6, 12.1] }, "face": { "red": "left" } },
      {
        "speaker": "",
        "text": "砰！",
        "wait": 0.2,
        "textSize": 26,
        "sfx": "storyDoorSlam",
        "sfxVolume": 1.4,
        "shake": 5,
        "hide": { "winter": true },
        "hop": { "red": true },
        "face": { "red": "back" }
      },
      { "speaker": "", "text": "門上貼著一張海報，大大的字寫著——\n「哨兵與狗不得進入」。", "wait": 1.4, "camera": "海報" },
      { "speaker": "", "text": "雷德看著關上的門，眨了眨眼。", "wait": 1, "camera": "辦公室門口" },
      { "speaker": "雷德", "text": "部隊長真是太內向了，哈哈哈！", "wait": 0.3, "hop": { "red": true } },
      {
        "speaker": "",
        "text": "雷德完全沒抬頭看海報，抱著乖乖開開心心地走了。",
        "wait": 1.2,
        "emote": { "red": "flower" },
        "speed": { "red": 70 },
        "exit": { "red": [49.5, 12.6] }
      },
      {
        "speaker": "",
        "text": "",
        "wait": 1.6,
        "camera": "休息區",
        "caption": ["傍晚 6:00", "2F　休息區"],
        "show": { "redTalk": true, "eldrin": true, "noah": true, "snackTea": true, "snackPuff": true, "snackFish": true }
      },
      { "speaker": "", "text": "休息區的桌上堆滿了零食\n麥香奶茶、少了好幾顆的雞蛋糕、美美小泡芙、南海鱈魚香絲……", "wait": 0.6 },
      { "speaker": "諾亞", "text": "哇，也太多零食了吧，雷德你這麼餓喔？", "wait": 0.3, "hop": { "noah": true } },
      { "speaker": "雷德", "text": "不是啦，我本來是想要送給部隊長的。\n但是他不收，所以我只好全部吃掉了～", "wait": 0.3 },
      { "speaker": "艾德林", "text": "……全部？", "wait": 0.3 },
      { "speaker": "雷德", "text": "全部！", "wait": 0.3, "hop": { "redTalk": true } },
      { "speaker": "艾德林", "text": "一天吃這麼多零食對身體不好喔！\n你有沒有多吃青菜？", "wait": 0.3 },
      { "speaker": "雷德", "text": "有啊有啊！雞蛋糕裡面有蛋！蛋白質很健康！", "wait": 0.3, "emote": { "redTalk": "sparkle" } },
      { "speaker": "艾德林", "text": "我說的是青菜！", "wait": 0.3, "emote": { "eldrin": "anger", "redTalk": "" }, "hop": { "eldrin": true } },
      { "speaker": "諾亞", "text": "好了好了，放過孩子吧。", "wait": 0.3, "carry": { "noah": "images/道具/red-bean-cake-bag.png" }, "emote": { "eldrin": "" } },
      { "speaker": "艾德林", "text": "......", "wait": 0.3 },
      { "speaker": "諾亞", "text": "不過雷德，你也太有毅力了吧，部隊長看起來完全沒有想要理你耶。", "wait": 0.3, "emote": { "eldrin": "" } },
      { "speaker": "諾亞", "text": "你怎麼還會想要一直跟著他？\n", "wait": 0.3 },
      { "speaker": "", "text": "雷德想了一下。難得安靜了兩秒。", "wait": 2 },
      { "speaker": "雷德", "text": "因為部隊長是我的救命恩人啊", "wait": 0.3 },
      { "speaker": "諾亞", "text": "救命恩人？", "wait": 0.3 },
      { "speaker": "雷德", "text": "很久以前的事啦。那時候我傷得很重，是部隊長救了我。", "wait": 0.3 },
      { "speaker": "雷德", "text": "所以我很尊敬部隊長。雖然他很兇，可是我知道他其實是很溫柔的人。", "wait": 0.3 },
      { "speaker": "雷德", "text": "我很希望能跟部隊長當朋友！", "wait": 0.3, "hop": { "redTalk": true } },
      { "speaker": "", "text": "艾德林和諾亞互看了一眼。", "wait": 0.8, "face": { "eldrin": "front", "noah": "back" } },
      {
        "speaker": "雷德",
        "text": "而且啊，你們不覺得部隊長跟貓咪很像嗎？",
        "wait": 0.3,
        "hop": { "redTalk": true },
        "emote": { "redTalk": "sparkle" },
        "face": { "eldrin": "left", "noah": "left" }
      },
      { "speaker": "諾亞", "text": "……貓咪？", "wait": 0.3 },
      { "speaker": "雷德", "text": "對啊！一開始會很兇、不讓人靠近，但其實只是因為還不熟啦！", "wait": 0.3, "emote": { "redTalk": "" } },
      { "speaker": "雷德", "text": "可是貓咪其實不是討厭你，只是還不認識你而已。", "wait": 0.3 },
      { "speaker": "雷德", "text": "要跟貓咪混熟，就是要有耐心地等他認識自己～～", "wait": 0.3 },
      {
        "speaker": "雷德",
        "text": "然後要一直餵他吃東西！",
        "wait": 0.3,
        "hop": { "redTalk": true },
        "carry": { "redTalk": "images/道具/red-bean-cake-bag.png" },
        "emote": { "redTalk": "flower" }
      },
      {
        "speaker": "",
        "text": "艾德林和諾亞又互看了一眼。\n兩人臉上都是「這孩子沒救了」，又不忍心說破的表情。",
        "wait": 0.8,
        "face": { "eldrin": "front", "noah": "back" },
        "emote": { "eldrin": "drop", "noah": "drop" }
      },
      { "speaker": "諾亞", "text": "嗯……加油。", "wait": 0.3, "face": { "eldrin": "left", "noah": "left" }, "emote": { "noah": "", "eldrin": "" } },
      { "speaker": "艾德林", "text": "相信隊長會理解的！加油喔！", "wait": 0.3, "emote": { "noah": "" } },
      { "speaker": "雷德", "text": "嗯！我會加油的！", "wait": 0.3, "hop": { "redTalk": true } },
      {
        "speaker": "",
        "text": "雷德拿起桌上那包還沒拆的零食，翻過來看包裝，眼睛一亮。",
        "wait": 0.6,
        "carry": { "redTalk": "images/道具/小圖/南海鱈魚香絲.png" },
        "hide": { "snackFish": true },
        "emote": { "redTalk": "sparkle" }
      },
      { "speaker": "雷德", "text": "啊！明天帶這個好了！南海鱈魚香絲！", "wait": 0.3 },
      { "speaker": "雷德", "text": "貓咪應該喜歡吃魚吧？", "wait": 0.3, "hop": { "redTalk": true }, "emote": { "redTalk": "flower+sparkle" } },
      { "speaker": "", "text": "諾亞已經笑到趴在桌上了。", "wait": 1, "emote": { "eldrin": "drop", "noah": "" }, "tremble": { "noah": true } }
    ],
    "opening": { "black": 1, "fade": 1.5 },
    "bgmVolume": 0.25,
    "vignette": 0.3
  },
  "tana_birthday_01": {
    "map": "map_story_b1_training",
    "title": "塔納大逃亡",
    "zoom": 2.6,
    "footsteps": true,
    "door": [11, 16],
    "doorAuto": true,
    "bgm": "music/基地音樂/spring-day.mp3",
    "bgmVolume": 0.35,
    "opening": { "black": 1, "fade": 1.5 },
    "next": "tana_birthday_02",
    "cameras": { "走廊": [15, 20, 2.6], "訓練場": [11, 11.5, 2.6], "樓梯口": [22.5, 19, 2.6] },
    "portraits": { "塔納": "taana_A", "雷德": "red_A", "柯林": "colyn_A", "諾亞": "noah_A", "赫真": "kakuma_C", "艾德林": "eldrin_A" },
    "actors": [
      { "id": "taana", "sprite": "taana_A", "name": "塔納", "at": [28.8, 21.9], "dir": "left", "speed": 120 },
      { "id": "red", "sprite": "red_A", "name": "雷德", "at": [26, 15], "dir": "front", "speed": 80, "hidden": true },
      { "id": "sandbagA", "image": "images/地下訓練室/sandbag.png", "imageScale": 0.468, "name": "沙包A", "at": [14.4, 13.4], "dir": "front" },
      { "id": "sandbagB", "image": "images/地下訓練室/sandbag.png", "imageScale": 0.468, "name": "沙包B", "at": [15, 15.6], "dir": "front" },
      { "id": "sandbagC", "image": "images/地下訓練室/sandbag.png", "imageScale": 0.468, "name": "沙包C", "at": [14.5, 17.4], "dir": "front" }
    ],
    "beats": [
      { "speaker": "", "text": "噠、噠、噠、噠——", "wait": 0.4, "camera": "走廊", "move": { "taana": [14.3, 21] }, "via": { "taana": [[17.5, 21.8]] } },
      { "speaker": "", "text": "B1 訓練室外的走廊，一陣急促的腳步聲由遠而近。", "wait": 1.2 },
      { "speaker": "塔納", "text": "……呼……", "wait": 0.3, "emote": { "taana": "sweat" } },
      { "speaker": "塔納", "text": "……甩掉了吧。", "wait": 0.3, "face": { "taana": "right" } },
      { "speaker": "塔納", "text": "從早上開始，大家看我的眼神都很可疑……", "wait": 0.3, "face": { "taana": "front" }, "emote": { "taana": "" } },
      { "speaker": "塔納", "text": "絕對有鬼。", "wait": 0.3, "emote": { "taana": "shade" } },
      { "speaker": "雷德", "text": "這裡雷德。B1 走廊沒看到人，大家那邊呢？", "wait": 0.6, "radio": true, "emote": { "taana": "" } },
      { "speaker": "柯林", "text": "一樓沒有！廚房沒有！冰箱裡也沒有！", "wait": 0.3, "radio": true },
      { "speaker": "塔納", "text": "（……雷德的聲音？）", "wait": 0.3, "emote": { "taana": "drop" } },
      {
        "speaker": "",
        "text": "走廊另一頭的樓梯，傳來了腳步聲。",
        "wait": 0.3,
        "camera": "樓梯口",
        "show": { "red": true },
        "move": { "red": [24.5, 21.5] },
        "face": { "taana": "right" }
      },
      { "speaker": "塔納", "text": "！", "wait": 0.2, "camera": "走廊", "hop": { "taana": true }, "emote": { "taana": "shade+drop" } },
      {
        "speaker": "",
        "text": "塔納想也沒想，一頭鑽進了訓練室。",
        "wait": 0.2,
        "camera": "訓練場",
        "speed": { "taana": 140 },
        "move": { "taana": [8, 10] },
        "emote": { "taana": "" },
        "via": { "taana": [[12, 20]] }
      },
      { "speaker": "雷德", "text": "嗯？剛剛好像有聽到聲音啊？", "wait": 0.8, "move": { "red": [11.5, 18.5] } },
      { "speaker": "塔納", "text": "……", "wait": 0.3, "face": { "taana": "front" }, "emote": { "taana": "sweat" } },
      {
        "speaker": "雷德",
        "text": "找到你了，塔納！",
        "wait": 0.4,
        "speed": { "red": 90 },
        "move": { "red": [11, 13] },
        "shout": { "red": true },
        "hop": { "taana": true }
      },
      { "speaker": "塔納", "text": "……什麼事？", "wait": 0.3, "face": { "taana": "red" } },
      { "speaker": "雷德", "text": "我就知道你又會躲在這裡！\n部隊長有事情要找你喔！麻煩跟我過來一趟吧～", "wait": 0.3, "emote": { "red": "sparkle", "taana": "" } },
      { "speaker": "塔納", "text": "我看起來像很好騙的樣子嗎？", "wait": 0.3 },
      { "speaker": "雷德", "text": "哈哈哈，被發現啦！那就沒辦法了～\n塔納，乖乖跟我走吧！", "wait": 0.3, "hop": { "red": true } },
      { "speaker": "塔納", "text": "……不要。", "wait": 0.3, "emote": { "taana": "shade" } },
      {
        "speaker": "",
        "text": "雷德撲了過來——塔納往旁邊一閃，繞著訓練場跑了半圈，從他身邊鑽了出去。",
        "wait": 0.2,
        "speed": { "red": 150, "taana": 160 },
        "move": { "red": [8, 11.3], "taana": [12, 20.2] },
        "via": { "taana": [[5.8, 11.9], [7.4, 14.6], [12, 15.3]], "red": [[8.9, 10.6]] },
        "emote": { "taana": "" },
        "face": { "red": "taana" }
      },
      { "speaker": "雷德", "text": "哇啊！等、等一下！", "wait": 0.6, "shout": { "red": true }, "emote": { "red": "sweat" } },
      {
        "speaker": "",
        "text": "塔納頭也不回地衝出訓練室，往樓梯跑去。",
        "wait": 0.2,
        "camera": "樓梯口",
        "exit": { "taana": [26.4, 14.9] },
        "speed": { "red": 110 },
        "move": { "red": [12.2, 20.4] },
        "via": { "red": [[9.7, 12.8], [12, 15.6]], "taana": [[18, 21.8], [25.1, 21.2]] }
      },
      { "speaker": "雷德", "text": "這裡雷德！目標從 B1 突破了！往樓梯跑，往上！", "wait": 0.6, "radio": true, "face": { "red": "right" }, "emote": { "red": "" } },
      { "speaker": "諾亞", "text": "……收到。B1 只有一個出口，你也能讓他跑掉。\n你這個哨兵之恥！", "wait": 0.3, "radio": true },
      { "speaker": "雷德", "text": "呃……他、他今天特別快嘛！", "wait": 0.3, "emote": { "red": "sweat" } },
      { "speaker": "赫真", "text": "收到！我在二樓，交給我吧！", "wait": 0.3, "radio": true },
      { "speaker": "雷德", "text": "……平常連走路都嫌累的人，怎麼跑得那麼快啊。", "wait": 0.4, "emote": { "red": "" } }
    ],
    "vignette": 0.25
  },
  "tana_birthday_02": {
    "map": "map_cfc9ed4b-e3c4-4f9b-b501-be1d84a95491",
    "title": "塔納大逃亡",
    "zoom": 2.6,
    "footsteps": true,
    "bgm": "music/基地音樂/spring-day.mp3",
    "bgmVolume": 0.35,
    "opening": { "black": 0.3, "fade": 1.2 },
    "next": "tana_birthday_03",
    "cameras": { "樓梯口": [9, 10, 2.6], "走廊": [12, 11, 2.5], "辦公區": [19, 15, 2.1], "另一頭": [46, 11, 2.3] },
    "portraits": { "塔納": "taana_A", "雷德": "red_A", "柯林": "colyn_A", "諾亞": "noah_A", "赫真": "kakuma_C", "艾德林": "eldrin_A" },
    "actors": [
      { "id": "taana", "sprite": "taana_A", "name": "塔納", "at": [5.7, 7.5], "dir": "front", "speed": 120 },
      { "id": "kakuma", "sprite": "kakuma_C", "name": "赫真", "at": [22, 12], "dir": "left", "speed": 90, "hidden": true },
      { "id": "noah", "sprite": "noah_A", "name": "諾亞", "at": [7.4, 5.8], "dir": "front", "speed": 50, "hidden": true }
    ],
    "beats": [
      {
        "speaker": "",
        "text": "2F 應變中心。",
        "wait": 0.6,
        "camera": "樓梯口",
        "move": { "taana": [8.2, 11.7] },
        "via": { "taana": [[6.4, 8.8], [6.4, 10.5]] }
      },
      { "speaker": "塔納", "text": "……呼……總不會在這麼多人的地方正大光明動手吧？", "wait": 0.3, "face": { "taana": "right" }, "emote": { "taana": "sweat" } },
      {
        "speaker": "赫真",
        "text": "啊！塔納前輩！",
        "wait": 0.2,
        "camera": "走廊",
        "show": { "kakuma": true },
        "move": { "kakuma": [12.5, 11.5] },
        "shout": { "kakuma": true },
        "emote": { "taana": "" }
      },
      { "speaker": "塔納", "text": "……早。", "wait": 0.6, "emote": { "taana": "drop" } },
      { "speaker": "赫真", "text": "早安！前輩，我有事情想要找你一下～", "wait": 0.3, "emote": { "kakuma": "sparkle", "taana": "" } },
      { "speaker": "塔納", "text": "要幹嘛？", "wait": 0.3 },
      { "speaker": "赫真", "text": "這個……是秘密！", "wait": 0.3, "hop": { "kakuma": true }, "emote": { "kakuma": "flower" } },
      { "speaker": "塔納", "text": "……那你永遠保密吧。", "wait": 0.3, "face": { "taana": "left" }, "emote": { "kakuma": "" } },
      {
        "speaker": "諾亞",
        "text": "嗨！塔納！",
        "wait": 0.6,
        "camera": "樓梯口",
        "show": { "noah": true },
        "move": { "noah": [6.5, 10.4] },
        "via": { "noah": [[6.9, 8.6]] }
      },
      { "speaker": "塔納", "text": "……諾亞。", "wait": 0.3, "face": { "taana": "noah" }, "emote": { "taana": "shade" } },
      { "speaker": "諾亞", "text": "跟我們走一趟吧！", "wait": 0.3 },
      { "speaker": "塔納", "text": "……你們到底想對我做什麼？", "wait": 0.3, "emote": { "taana": "" } },
      { "speaker": "諾亞", "text": "幹嘛把我們講的好像要做什麼壞事啊？", "wait": 0.3 },
      { "speaker": "赫真", "text": "前輩，投降吧！掙扎只是浪費時間！", "wait": 0.3, "camera": "走廊", "move": { "kakuma": [10.5, 11.5] } },
      { "speaker": "塔納", "text": "我有說過我討厭浪費時間嗎？", "wait": 0.3, "face": { "taana": "kakuma" }, "emote": { "taana": "sweat" } },
      {
        "speaker": "",
        "text": "兩人一左一右慢慢逼近——塔納突然壓低身子，鑽進了應變中心的辦公區。",
        "wait": 0.2,
        "camera": "辦公區",
        "follow": "taana",
        "speed": { "taana": 150 },
        "move": { "taana": [37.9, 13.2] },
        "via": { "taana": [[17.8, 13.1], [23.7, 13], [27, 13.9], [27.5, 21.1], [37.5, 21.1]] },
        "straight": { "taana": true },
        "emote": { "taana": "" }
      },
      {
        "speaker": "赫真",
        "text": "啊！鑽進去了！前輩等等我！",
        "wait": 0.3,
        "shout": { "kakuma": true },
        "move": { "kakuma": [26.9, 18.4] },
        "via": { "kakuma": [[14.1, 13], [26, 13.3]] }
      },
      {
        "speaker": "",
        "text": "塔納從辦公桌之間穿過去，從另一頭鑽了出來，往走廊另一邊的樓梯跑去。",
        "wait": 0.3,
        "camera": "另一頭",
        "follow": "taana",
        "exit": { "taana": [58.5, 5.8] },
        "via": { "taana": [[57.4, 12.2]] }
      },
      {
        "speaker": "諾亞",
        "text": "這裡諾亞。目標穿過應變中心，往另一頭的樓梯跑了。往下。",
        "wait": 0.8,
        "camera": "樓梯口",
        "radio": true,
        "move": { "noah": [8, 11] },
        "face": { "noah": "right" }
      },
      { "speaker": "柯林", "text": "往下！一樓是我的地盤！", "wait": 0.3, "radio": true },
      { "speaker": "艾德林", "text": "我也到一樓了。柯林，你守樓梯口，我守電梯。", "wait": 0.3, "radio": true },
      { "speaker": "柯林", "text": "收到！交給我吧！", "wait": 0.3, "radio": true },
      { "speaker": "赫真", "text": "前輩……跑好快……", "wait": 0.4, "camera": "走廊", "move": { "kakuma": [11, 12] }, "emote": { "kakuma": "sweat" } },
      { "speaker": "諾亞", "text": "平常叫他出個任務都要拖半天，今天倒是很有精神。", "wait": 0.3 }
    ],
    "vignette": 0.25
  },
  "tana_birthday_03": {
    "map": "map_4fe1f5d9-c9f2-4b3d-9f68-b5064dd38640",
    "title": "塔納大逃亡",
    "zoom": 2.6,
    "footsteps": true,
    "bgm": "music/基地音樂/spring-day.mp3",
    "bgmVolume": 0.35,
    "bgmFadeOut": 2,
    "opening": { "black": 0.3, "fade": 1.2 },
    "next": "tana_birthday_04",
    "cameras": { "大廳": [19.5, 8, 2.6], "電梯": [22.3, 8, 3.1] },
    "portraits": { "塔納": "taana_A", "雷德": "red_A", "柯林": "colyn_A", "諾亞": "noah_A", "赫真": "kakuma_C", "艾德林": "eldrin_A" },
    "actors": [
      { "id": "taana", "sprite": "taana_A", "name": "塔納", "at": [20.5, 2.5], "dir": "front", "speed": 110 },
      { "id": "colyn", "sprite": "colyn_A", "name": "柯林", "at": [10.5, 8.6], "dir": "right", "speed": 160, "hidden": true },
      { "id": "eldrin", "sprite": "eldrin_A", "name": "艾德林", "at": [24, 7.3], "dir": "front", "speed": 30, "hidden": true },
      { "id": "red", "sprite": "red_A", "name": "雷德", "at": [20.5, 2.5], "dir": "front", "speed": 90, "hidden": true },
      { "id": "kakuma", "sprite": "kakuma_C", "name": "赫真", "at": [20.5, 2.5], "dir": "front", "speed": 90, "hidden": true },
      { "id": "noah", "sprite": "noah_A", "name": "諾亞", "at": [20.5, 2.5], "dir": "front", "speed": 70, "hidden": true }
    ],
    "beats": [
      { "speaker": "", "text": "1F 大廳。", "wait": 0.6, "camera": "大廳", "move": { "taana": [19.6, 8.8] } },
      { "speaker": "塔納", "text": "……這裡沒人吧。", "wait": 0.3, "face": { "taana": "left" } },
      { "speaker": "塔納", "text": "有不好的預感……", "wait": 0.3, "emote": { "taana": "sweat" } },
      {
        "speaker": "柯林",
        "text": "抓到了——！！",
        "wait": 0.2,
        "show": { "colyn": true },
        "move": { "colyn": [17.6, 8.7] },
        "shout": { "colyn": true },
        "hop": { "taana": true },
        "emote": { "taana": "shade+drop" }
      },
      { "speaker": "塔納", "text": "……別碰我，用說的。", "wait": 0.4, "emote": { "taana": "drop" } },
      { "speaker": "柯林", "text": "好哇，那過來我這裡！", "wait": 0.3, "hop": { "colyn": true }, "emote": { "colyn": "sparkle" } },
      {
        "speaker": "塔納",
        "text": "……不...等等，電梯！",
        "wait": 0.3,
        "camera": "電梯",
        "speed": { "taana": 140 },
        "move": { "taana": [23.9, 9.4], "colyn": [21.4, 9] },
        "emote": { "taana": "", "colyn": "" }
      },
      { "speaker": "", "text": "叮——", "wait": 0.6, "elevator": "open", "face": { "taana": "back" } },
      {
        "speaker": "艾德林",
        "text": "早安，塔納。",
        "wait": 0.4,
        "show": { "eldrin": true },
        "move": { "eldrin": [24, 8.1] },
        "emote": { "eldrin": "flower" }
      },
      { "speaker": "塔納", "text": "…………", "wait": 0.3, "emote": { "taana": "shade" } },
      { "speaker": "艾德林", "text": "一大早就在大樓裡跑上跑下，很累吧？", "wait": 0.3, "emote": { "eldrin": "" } },
      { "speaker": "塔納", "text": "……你也知道？", "wait": 0.3 },
      { "speaker": "艾德林", "text": "跟我們來一趟吧，會讓你好好休息的！", "wait": 0.3, "emote": { "eldrin": "flower" } },
      { "speaker": "塔納", "text": "我……罪不至此……", "wait": 0.3, "gloom": true },
      {
        "speaker": "雷德",
        "text": "呼……呼……追、追上了……",
        "wait": 0.4,
        "camera": "大廳",
        "show": { "red": true, "kakuma": true, "noah": true },
        "move": { "red": [20.2, 8.4], "kakuma": [19.1, 9.4], "noah": [17.9, 8.5] },
        "emote": { "eldrin": "" },
        "face": { "taana": "left", "noah": "taana" }
      },
      { "speaker": "赫真", "text": "前輩！你已經無路可逃了！", "wait": 0.6, "hop": { "kakuma": true }, "face": { "kakuma": "taana" } },
      { "speaker": "諾亞", "text": "哈哈哈你被包圍了，認命吧。", "wait": 0.3, "emote": { "noah": "" }, "face": { "noah": "taana" } },
      {
        "speaker": "柯林",
        "text": "放心！你不會後悔的！過來吧！",
        "wait": 0.2,
        "shout": { "colyn": true },
        "speed": { "colyn": 120 },
        "move": { "colyn": [23.2, 9.4] },
        "screen": "black",
        "screenFade": 0.6
      },
      { "speaker": "塔納", "text": "喂！放我下來——", "wait": 0.4, "sweat": true }
    ],
    "vignette": 0.25
  },
  "tana_birthday_04": {
    "map": "map_4fe1f5d9-c9f2-4b3d-9f68-b5064dd38640",
    "title": "塔納的生日",
    "zoom": 2.6,
    "endTitle": "塔納的生日",
    "endText": "2026/11/18",
    "bgm": "music/birthday.mp3",
    "bgmVolume": 0.45,
    "opening": { "black": 1, "fade": 1.5 },
    "cameras": { "全景": [13.8, 19.2, 2.6], "壽星桌": [13.8, 18.5, 3.3], "塔納": [14.2, 18.3, 4] },
    "portraits": {
      "塔納": "taana_A",
      "赫真": "kakuma_C",
      "朔": "saku_B",
      "雷德": "red_A",
      "溫特": "winter_A",
      "艾德林": "eldrin_A",
      "阿瓦倫": "avaren_A",
      "柯林": "colyn_A",
      "諾亞": "noah_A",
      "伊德": "eden_B",
      "薩冷": "salem_B",
      "凱爾": "cael_C",
      "羅恩": "rowan_C"
    },
    "actors": [
      { "id": "eldrin", "sprite": "eldrin_A", "name": "艾德林", "bed": [9, 17], "horn": true },
      { "id": "avaren", "sprite": "avaren_A", "name": "阿瓦倫", "bed": [11, 17], "horn": true },
      { "id": "kakuma", "sprite": "kakuma_C", "name": "赫真", "bed": [17, 17], "equip": { "head": "birthday-hat" }, "horn": true },
      {
        "id": "taana",
        "sprite": "taana_A",
        "name": "塔納",
        "bed": [14, 17],
        "equip": { "head": "birthday-hat", "face": "birthday-glasses" },
        "tied": true
      },
      { "id": "saku", "sprite": "saku_B", "name": "朔", "bed": [16, 17], "horn": true },
      { "id": "colyn", "sprite": "colyn_A", "name": "柯林", "bed": [13, 17], "horn": true },
      { "id": "eden", "sprite": "eden_B", "name": "伊德", "bed": [9, 20], "popper": true },
      { "id": "salem", "sprite": "salem_B", "name": "薩冷", "bed": [11, 20], "popper": true },
      { "id": "red", "sprite": "red_A", "name": "雷德", "bed": [13, 20], "popper": true },
      { "id": "winter", "sprite": "winter_A", "name": "溫特", "bed": [14, 20], "popper": true },
      { "id": "cael", "sprite": "cael_C", "name": "凱爾", "bed": [16, 20], "popper": true },
      { "id": "rowan", "sprite": "rowan_C", "name": "羅恩", "bed": [17, 20], "popper": true },
      { "id": "noah", "sprite": "noah_A", "name": "諾亞", "at": [19.3, 18.6], "dir": "left", "popper": true }
    ],
    "beats": [
      { "speaker": "", "text": "十分鐘後。", "wait": 1, "camera": "壽星桌", "screen": "black", "screenFade": 0.1 },
      { "speaker": "", "text": "1F 餐廳。", "wait": 1.2, "screen": "clear", "screenFade": 1.6 },
      { "speaker": "", "text": "長桌的正中間，塔納被繩子一圈一圈地綁在椅子上。", "wait": 0.6 },
      { "speaker": "", "text": "頭上戴著尖尖的紙帽，臉上掛著一副大大的眼鏡。", "wait": 0.4 },
      { "speaker": "塔納", "text": "…………", "wait": 0.4, "camera": "塔納", "gloom": true },
      { "speaker": "塔納", "text": "……沒人跟我說過工作有包含這個。", "wait": 0.3, "gloom": true },
      { "speaker": "赫真", "text": "帽子跟眼鏡都是我幫前輩戴的喔！", "wait": 0.3, "hop": { "kakuma": true }, "emote": { "kakuma": "sparkle" } },
      { "speaker": "朔", "text": "……很適合你。", "wait": 0.3, "emote": { "kakuma": "" } },
      { "speaker": "塔納", "text": "……這個福氣給你，你要不要啊？", "wait": 0.3, "emote": { "taana": "anger" } },
      { "speaker": "雷德", "text": "太好了～主角終於就位了！大家，拉炮拿好——", "wait": 0.4, "camera": "全景", "emote": { "taana": "" } },
      { "speaker": "塔納", "text": "拜託，不要是我想的那樣。", "wait": 0.3, "sweat": true },
      { "speaker": "溫特", "text": "數到三。", "wait": 0.3 },
      { "speaker": "溫特", "text": "一、二——", "wait": 0.3 },
      {
        "speaker": "大家",
        "text": "塔納，生日快樂！！",
        "wait": 0.5,
        "pop": { "eden": true, "salem": true, "red": true, "winter": true, "cael": true, "rowan": true, "noah": true },
        "confetti": true,
        "shout": { "kakuma": true },
        "hop": { "colyn": true, "kakuma": true }
      },
      { "speaker": "赫真", "text": "噗噗——！前輩生日快樂！！", "wait": 0.3, "blow": { "kakuma": true, "colyn": true, "eldrin": true } },
      { "speaker": "塔納", "text": "…………", "wait": 0.4, "camera": "塔納", "sweat": true, "emote": { "taana": "drop" } },
      { "speaker": "塔納", "text": "……我要瘋了。這算職業傷害嗎？", "wait": 0.3 },
      { "speaker": "諾亞", "text": "生日快樂啊！笑一個嘛！", "wait": 0.3, "emote": { "taana": "" } },
      { "speaker": "塔納", "text": "哈、哈、哈。", "wait": 0.3, "gloom": true },
      { "speaker": "雷德", "text": "不覺得很好玩嗎？這也是一種腳程訓練吧！", "wait": 0.3, "camera": "全景" },
      { "speaker": "塔納", "text": "……我要求公傷病假。", "wait": 0.3 },
      { "speaker": "艾德林", "text": "塔納～別那麼害羞嘛！今天你生日要開心一點啊～", "wait": 0.3, "emote": { "eldrin": "flower" } },
      { "speaker": "", "text": "阿瓦倫看了艾德林一眼，才小聲開口。", "wait": 0.4 },
      { "speaker": "阿瓦倫", "text": "……生日快樂。", "wait": 0.3, "blow": { "avaren": true } },
      { "speaker": "柯林", "text": "生日快樂！和我們一起吃蛋糕吧！", "wait": 0.3, "blow": { "colyn": true }, "emote": { "eldrin": "" } },
      { "speaker": "赫真", "text": "前輩生日快樂！明年也要讓我們抓喔！", "wait": 0.3, "blow": { "kakuma": true } },
      { "speaker": "塔納", "text": "我寧可被絲瓜小姐抓走。", "wait": 0.3 },
      { "speaker": "伊德", "text": "生日快樂！今天的主角是你！", "wait": 0.3 },
      { "speaker": "塔納", "text": "你不說，我還看不出來呢。", "wait": 0.3 },
      { "speaker": "薩冷", "text": "生日快樂，願你新的一歲平安順利。", "wait": 0.3 },
      { "speaker": "凱爾", "text": "生日快樂。羅恩，你也說一句吧。", "wait": 0.3 },
      { "speaker": "羅恩", "text": "……生日快樂。", "wait": 0.4 },
      { "speaker": "朔", "text": "……生日快樂。", "wait": 0.3, "blow": { "saku": true } },
      { "speaker": "溫特", "text": "生日快樂。今天准你放一天假。", "wait": 0.3 },
      { "speaker": "塔納", "text": "……我今天本來就排休。", "wait": 0.3 },
      { "speaker": "雷德", "text": "生日快樂，塔納！", "wait": 0.3 },
      { "speaker": "塔納", "text": "…………", "wait": 0.4, "camera": "塔納" },
      { "speaker": "", "text": "塔納嘆了一口很長、很長的氣。", "wait": 0.4 },
      { "speaker": "塔納", "text": "……知道了。", "wait": 0.3, "gloom": true },
      { "speaker": "塔納", "text": "現在可以幫我鬆綁了吧。", "wait": 0.3 },
      { "speaker": "柯林", "text": "不行！你還沒有吃蛋糕耶！", "wait": 0.3, "camera": "全景", "hop": { "colyn": true } },
      {
        "speaker": "",
        "text": "彩帶一片一片地落在塔納的紙帽上。他放棄似地閉上了眼睛。",
        "wait": 0.6,
        "eyes": { "taana": "closed" },
        "blow": { "colyn": true, "eldrin": true, "avaren": true, "kakuma": true }
      },
      {
        "speaker": "",
        "text": "",
        "wait": 0.8,
        "screen": "black",
        "screenFade": 1.8,
        "banner": "2026/11/18\nZukaa生日快樂！",
        "bannerDelay": 2.1,
        "bannerStyle": "rainbow"
      }
    ],
    "lights": [[13.9, 18.4, 6.5, "#fe9a9a", 0.55, "overlay"], [14.1, 21.3, 6.5, "#ffc7c7", 0.55, "overlay"]],
    "darkness": true,
    "vignette": 0.3,
    "darkBlend": "multiply",
    "darkColor": "#c9cae4"
  },
  "eldrin_memory01_1": {
    "map": "map_2476cef8-8c4e-4592-8eb9-b299eb9f85ba",
    "title": "艾德林回憶01",
    "zoom": 2,
    "subtitle": "八年前 · 地下街",
    "endTitle": "艾德林回憶01",
    "darkness": true,
    "footsteps": true,
    "vignette": 0.6,
    "opening": { "black": 1.5, "fade": 2 },
    "next": "eldrin_memory01_2",
    "cameras": { "開場": [24.1, 23.9], "走廊": [29.9, 24], "左邊": [27.2, 23.9, 2], "回頭": [34.5, 24] },
    "portraits": { "艾德林": "eldrin_B", "諾亞": "noah_B", "隊長": "mob_B", "隊員": "mob_A" },
    "actors": [
      { "id": "captain", "sprite": "mob_B", "name": "隊長", "at": [21.5, 24.2], "dir": "right", "speed": 40, "flash": true },
      { "id": "noah", "sprite": "noah_B", "name": "諾亞", "at": [20, 25.4], "dir": "right", "speed": 40, "flash": true },
      { "id": "eldrin", "sprite": "eldrin_B", "name": "艾德林", "at": [18.4, 24.6], "dir": "right", "speed": 38, "flash": true },
      { "id": "member", "sprite": "mob_A", "name": "隊員", "at": [16.8, 25.5], "dir": "right", "speed": 40, "flash": true }
    ],
    "beats": [
      { "speaker": "", "text": "八年前。\n後室與地下街融合後的第 3382 天。", "camera": "開場", "wait": 1.5, "auto": 2 },
      {
        "speaker": "隊長",
        "text": "新人，跟緊一點。\n地下街的路會變來會去，走散了就麻煩了。",
        "camera": "走廊",
        "wait": 2.5,
        "auto": 3.6,
        "move": { "captain": [46, 24.2], "noah": [44.5, 25.4], "eldrin": [34.5, 24.6], "member": [41.3, 25.5] }
      },
      { "speaker": "艾德林", "text": "是、是的！", "wait": 0.2, "auto": 2.1 },
      { "speaker": "諾亞", "text": "放輕鬆啦～第一次出勘查任務緊張是正常的。\n手電筒抓好就行了。", "wait": 0.2, "auto": 3.4 },
      { "speaker": "艾德林", "text": "……嗯，謝謝。", "wait": 0.2, "auto": 1.8 },
      { "speaker": "不明的聲音", "text": "......德林", "wait": 1, "auto": 1, "textSize": 16 },
      { "speaker": "不明的聲音", "text": "……艾德林……", "wait": 2, "auto": 2.6, "face": { "eldrin": "right" } },
      { "speaker": "艾德林", "text": "……咦？", "wait": 1.5, "auto": 1.5, "face": { "eldrin": "left" }, "emote": { "eldrin": "question" } },
      { "speaker": "艾德林", "text": "剛剛……有人在叫我嗎？", "camera": "左邊", "wait": 3.2, "auto": 2.8, "emote": { "eldrin": "" } },
      {
        "speaker": "艾德林",
        "text": "什麼都沒有啊...",
        "camera": "回頭",
        "wait": 3,
        "auto": 2.6,
        "face": { "eldrin": "right" },
        "hide": { "captain": true, "noah": true, "member": true }
      },
      { "speaker": "艾德林", "text": "……隊長？諾亞？", "wait": 0.3, "auto": 2.4 },
      { "speaker": "艾德林", "text": "咦？\n大家……去哪裡了……？", "wait": 0.4, "auto": 3 },
      {
        "speaker": "",
        "text": "",
        "wait": 0,
        "play": {
          "who": "eldrin",
          "exit": [35, 9.7],
          "opens": [[36, 22], [22, 28]],
          "lamps": true,
          "fogL": [0, 22, 9, 6],
          "fogR": [76, 22, 9, 6],
          "fogU": [63, 2, 8, 8],
          "fogD": [17, 40, 8, 9],
          "roamAfter": 5,
          "roamers": [{ "type": "slime", "count": 5 }, { "type": "lifeform", "count": 5 }],
          "scare": ["——！？", "異、異質體……！", "剛剛叫我的……該不會就是你們吧……？"],
          "blind": ["……咦？", "明明就在旁邊……難道牠們看不見我嗎？"],
          "callAt": [36, 22],
          "call": ["不明的聲音：……艾德林……", "……不是怪物。", "真的有人在叫我……", "這個聲音……為什麼會覺得這麼懷念……"]
        }
      },
      { "speaker": "", "text": "", "wait": 0, "screen": "black", "screenFade": 2, "end": 2.6 }
    ],
    "battleAudio": true
  },
  "eldrin_memory01_2": {
    "map": "map_mw7lxuj5",
    "title": "艾德林回憶01-2",
    "zoom": 2,
    "subtitle": "八年前 · 月湖",
    "endTitle": "艾德林回憶01",
    "bgm": "music/基地音樂/snowfall-music-box.mp3",
    "bgmVolume": 0.3,
    "footsteps": true,
    "vignette": 0.6,
    "opening": { "black": 1, "fade": 2 },
    "next": "eldrin_memory01_3",
    "cameras": { "門口": [42.2, 53.5], "月湖": [16.5, 43.5] },
    "portraits": { "艾德林": "eldrin_B" },
    "shimmer": [{ "at": [8.7, 41.9, 14.3, 6.1], "color": "#a8dcff", "wake": true }],
    "actors": [{ "id": "eldrin", "sprite": "eldrin_B", "name": "艾德林", "at": [42.3, 56.6], "dir": "back", "speed": 38, "flash": true }],
    "beats": [
      { "speaker": "艾德林", "text": "……門的另一邊，是森林？", "camera": "門口", "wait": 2.4, "move": { "eldrin": [42.2, 53] }, "emote": { "eldrin": "question" } },
      { "speaker": "艾德林", "text": "地下街裡……怎麼會有這種地方……", "wait": 0.3, "emote": { "eldrin": "" } },
      {
        "speaker": "",
        "text": "",
        "wait": 0,
        "play": {
          "who": "eldrin",
          "exit": [16, 19.6],
          "exitLabel": "進去",
          "lamps": true,
          "roamAfter": 1,
          "roamers": [{ "type": "slime", "count": 3 }],
          "scare": ["又是那種黏黏的異質體……", "不知道為什麼，很不喜歡這種異質體。"],
          "scareEmote": "",
          "spots": [
            { "at": [16.3, 41.9], "r": 1.5, "look": [16.5, 43.5], "hold": 2.2, "lines": ["……好漂亮。", "湖裡的月亮……在發光……？", "可是這裡是地底……根本沒有月亮啊。"] },
            { "at": [16.3, 32.8], "r": 1.2, "emote": "question", "lines": ["地上這個……像是魔法陣一樣的東西是什麼？"] },
            { "at": [16.1, 22.3], "r": 1.5, "lines": ["不明的聲音：……艾德林……", "聲音……是從那間屋子傳來的。"] }
          ]
        }
      },
      { "speaker": "", "text": "", "wait": 0, "screen": "black", "screenFade": 1.5, "end": 1.8 }
    ]
  },
  "eldrin_memory01_3": {
    "map": "map_mw9k2zz2",
    "title": "艾德林回憶01-3",
    "zoom": 2,
    "subtitle": "八年前 · 月湖的小屋",
    "endTitle": "艾德林回憶01",
    "bgm": "music/基地音樂/snowfall-music-box.mp3",
    "bgmVolume": 0.3,
    "darkness": true,
    "darkAmount": 0.75,
    "darkColor": "#1a1024",
    "footsteps": true,
    "vignette": 0.6,
    "opening": { "black": 0.8, "fade": 1.5 },
    "next": "eldrin_memory01_4",
    "cameras": { "屋內": [7, 6] },
    "portraits": { "艾德林": "eldrin_B" },
    "miasma": { "rate": 0.5, "size": 2 },
    "lights": [[3.2, 4.6, 4, "#ffb35c", 0.5], [7.4, 4.6, 3, "#ffc77a", 0.45]],
    "actors": [{ "id": "eldrin", "sprite": "eldrin_B", "name": "艾德林", "at": [5.9, 8.8], "dir": "back", "speed": 38, "flash": true }],
    "beats": [
      { "speaker": "艾德林", "text": "……打擾了，有人在嗎？", "camera": "屋內", "wait": 2 },
      { "speaker": "艾德林", "text": "這裡有人住過嗎？燈還亮著...", "wait": 0.3 },
      { "speaker": "艾德林", "text": "但是空氣感覺好奇怪.....像是凝結又靜止了一樣......。", "wait": 0.3 },
      { "speaker": "艾德林", "text": "一直飄散著黑色的……霧？\n有不祥的感覺...。", "wait": 0.3 },
      {
        "speaker": "",
        "text": "",
        "wait": 0,
        "play": {
          "who": "eldrin",
          "exit": [11.5, 2.5],
          "exitLabel": "上樓",
          "lamps": false,
          "spots": [{ "at": [8.9, 3.3], "r": 1.2, "lines": ["地毯也有這個圖案……是什麼意思呢？"] }, { "at": [11.6, 4.6], "r": 1.5, "lines": ["不明的聲音：……好冷……", "……是樓上傳來的聲音。"] }]
        }
      },
      { "speaker": "", "text": "", "wait": 0, "screen": "black", "screenFade": 1.5, "end": 1.8 }
    ]
  },
  "eldrin_memory01_4": {
    "map": "map_mw9kzq1e",
    "title": "艾德林回憶01-4",
    "zoom": 1.7,
    "subtitle": "八年前 · 小屋的房間",
    "endTitle": "艾德林回憶01",
    "bgm": "music/基地音樂/snowfall-music-box.mp3",
    "bgmVolume": 0.3,
    "darkness": true,
    "darkAmount": 0.75,
    "darkColor": "#1a1024",
    "footsteps": true,
    "vignette": 0.6,
    "opening": { "black": 0.8, "fade": 1.5 },
    "cameras": { "房間": [5.9, 3.8, 2.3] },
    "portraits": { "艾德林": "eldrin_B" },
    "miasma": { "rate": 0.35, "size": 1.6 },
    "lights": [[8.6, 4, 3.5, "#ffc77a", 0.5], [5.2, 1.8, 3, "#8fb4ff", 0.35]],
    "actors": [
      { "id": "eldrin", "sprite": "eldrin_B", "name": "艾德林", "at": [2.6, 8.6], "dir": "back", "speed": 34 },
      { "id": "kid", "sprite": "avaren_small", "name": "？？？", "at": [2.9, 3.7], "dir": "front", "speed": 50, "miasma": true }
    ],
    "beats": [
      { "speaker": "艾德林", "text": "……是你嗎？\n從剛剛就一直在叫我的……", "camera": "房間", "wait": 1.8, "move": { "eldrin": [4.1, 5.3] }, "face": { "kid": "front" } },
      { "speaker": "小孩子", "text": "——！", "wait": 0.3 },
      {
        "speaker": "",
        "text": "那孩子跑了過來，緊緊抓住艾德林的衣角。",
        "wait": 0.4,
        "move": { "kid": [3, 5.4] },
        "emote": { "kid": "" },
        "face": { "eldrin": "left", "kid": "eldrin" }
      },
      { "speaker": "小孩子", "text": "…………", "wait": 0.2, "emote": { "kid": "tears" }, "tremble": { "kid": true }, "face": { "kid": "right" } },
      { "speaker": "艾德林", "text": "你、你怎麼了？\n哪裡受傷了嗎？", "wait": 0.3, "emote": { "eldrin": "sweat" } },
      { "speaker": "小孩子", "text": "……嗚……嗚嗚……", "wait": 0.2 },
      { "speaker": "艾德林", "text": "……沒事了，沒事了喔。", "wait": 0.3, "emote": { "eldrin": "" } },
      { "speaker": "艾德林", "text": "你一直一個人待在這裡嗎……？\n該不會是以前災難的時候，跟家人走散的孩子吧。", "wait": 0.3 },
      { "speaker": "艾德林", "text": "別怕，我是救援隊的人。\n我是來救你的。", "wait": 0.3 },
      { "speaker": "小孩子", "text": "……嗚……", "wait": 0.2 },
      { "speaker": "艾德林", "text": "我一定會把你安全的帶出去。\n所以……不要再一個人哭了，好嗎？", "wait": 0.3 },
      { "speaker": "艾德林", "text": "啊...不用抓這麼緊也沒關係的，我會好好保護你的......。", "wait": 0.3 },
      { "speaker": "", "text": "", "wait": 0.5, "screen": "black", "screenFade": 3, "end": 3.4 }
    ]
  },
  "eldrin_memory02_1": {
    "map": "map_2476cef8-8c4e-4592-8eb9-b299eb9f85ba",
    "title": "艾德林回憶02",
    "zoom": 2,
    "subtitle": "八年前 · 回去的路",
    "endTitle": "艾德林回憶02",
    "darkness": true,
    "footsteps": true,
    "vignette": 0.6,
    "opening": { "black": 1.5, "fade": 2 },
    "next": "eldrin_memory02_2",
    "cameras": { "走廊右": [47, 24.2, 2.4], "走廊": [41, 24.2, 2.4], "會合": [33.5, 24.2, 2.4] },
    "portraits": { "艾德林": "eldrin_B", "諾亞": "noah_B", "隊長": "mob_B", "隊員": "mob_A" },
    "actors": [
      { "id": "eldrin", "sprite": "eldrin_B", "name": "艾德林", "at": [53, 24.4], "dir": "left", "speed": 34, "flash": true },
      {
        "id": "kid",
        "sprite": "avaren_small",
        "name": "？？？",
        "at": [53.9, 24.5],
        "dir": "left",
        "speed": 40,
        "miasma": "aura",
        "corrode": true,
        "trailGap": 0.9
      },
      { "id": "captain", "sprite": "mob_B", "name": "隊長", "at": [21.5, 24.2], "dir": "right", "speed": 110, "flash": true, "hidden": true },
      { "id": "noah", "sprite": "noah_B", "name": "諾亞", "at": [20.5, 25.2], "dir": "right", "speed": 120, "flash": true, "hidden": true },
      { "id": "member", "sprite": "mob_A", "name": "隊員", "at": [19.5, 24.4], "dir": "right", "speed": 110, "flash": true, "hidden": true }
    ],
    "monsters": [{ "id": "史萊姆", "type": "slime", "at": [33.5, 25.9], "face": "right", "speed": 70, "calm": true }],
    "beats": [
      {
        "speaker": "",
        "text": "艾德林牽著那孩子的手，沿著來時的路往回走。",
        "camera": "走廊右",
        "wait": 2.4,
        "move": { "eldrin": [44, 24.4] },
        "trail": { "kid": "eldrin" },
        "follow": "eldrin"
      },
      { "speaker": "艾德林", "text": "出口應該在這附近才對……\n奇怪，剛才的路怎麼不見了？", "wait": 0.3, "emote": { "eldrin": "question" } },
      { "speaker": "", "text": "那孩子把艾德林的衣角抓得更緊了。", "wait": 0.4, "emote": { "eldrin": "" }, "face": { "kid": "eldrin" } },
      { "speaker": "艾德林", "text": "……沒事的，我們慢慢找。", "wait": 0.3, "face": { "eldrin": "kid" } },
      {
        "speaker": "",
        "text": "黑暗的另一頭，傳來黏膩的聲音。",
        "camera": "走廊",
        "wait": 1.6,
        "face": { "eldrin": "left" },
        "emote": { "eldrin": "shade" },
        "monsterMove": { "史萊姆": [40.5, 25.9] }
      },
      { "speaker": "艾德林", "text": "……又來了。", "wait": 0.6, "emote": { "eldrin": "" }, "face": { "kid": "left" } },
      { "speaker": "", "text": "異質體慢慢爬過兩人身邊，卻連看都沒有看他們一眼。", "wait": 3, "monsterMove": { "史萊姆": [49, 25.9] }, "face": { "eldrin": "front" } },
      {
        "speaker": "艾德林",
        "text": "牠們還是看不見我們……\n只是運氣好嗎？",
        "wait": 0.3,
        "emote": { "eldrin": "question" },
        "face": { "eldrin": "right", "kid": "right" },
        "monsterMove": { "史萊姆": [64, 25.9] }
      },
      { "speaker": "", "text": "那孩子抖得很厲害，卻一點聲音也沒有發出來。", "wait": 0.4, "emote": { "eldrin": "" }, "face": { "eldrin": "kid" } },
      { "speaker": "艾德林", "text": "……你一直都是這樣嗎？\n一個人躲著，等牠們走過去？", "wait": 0.4 },
      { "speaker": "艾德林", "text": "沒事了，現在有我在。", "wait": 0.4, "face": { "kid": "eldrin" }, "camera": "走廊右", "follow": "eldrin" },
      { "speaker": "", "text": "那孩子忽然拉了拉艾德林的衣角，望向走廊的另一頭。", "wait": 0.4, "emote": { "eldrin": "" }, "face": { "kid": "left" } },
      { "speaker": "艾德林", "text": "……那邊？\n你知道路嗎？", "wait": 0.3, "face": { "eldrin": "left" } },
      { "speaker": "", "text": "兩人往孩子望著的方向走去。", "wait": 2.6, "move": { "eldrin": [35, 24.4] } },
      { "speaker": "遠處的聲音", "text": "……艾德林——！", "wait": 0.6, "face": { "eldrin": "left" }, "camera": "會合" },
      { "speaker": "遠處的聲音", "text": "新人！聽得到就回答！", "wait": 0.3 },
      {
        "speaker": "艾德林",
        "text": "是隊長的聲音！",
        "wait": 0.3,
        "hop": { "eldrin": true },
        "move": { "captain": [30, 24.1], "noah": [32.4, 24.6], "member": [29.4, 25.6] },
        "holdAt": { "noah": [32.4, 24.6] }
      },
      { "speaker": "諾亞", "text": "艾德林！\n你到底跑去哪裡了啦！", "wait": 0.3, "hop": { "noah": true } },
      { "speaker": "隊長", "text": "你知道我們找了你多久嗎？\n整整三個小時！", "wait": 0.3, "emote": { "captain": "anger" } },
      { "speaker": "艾德林", "text": "三、三個小時？\n可是我明明……才走了一下子……", "wait": 0.3, "emote": { "eldrin": "sweat", "captain": "" } },
      { "speaker": "隊員", "text": "……等等。\n你後面那個是什麼？", "wait": 0.3, "emote": { "eldrin": "", "member": "question" } },
      { "speaker": "", "text": "那孩子躲到艾德林身後，緊緊揪著他的衣服。", "wait": 0.4, "emote": { "member": "" }, "move": { "kid": [36.1, 24.7] } },
      { "speaker": "諾亞", "text": "小孩子？\n這種地方怎麼會有小孩？", "wait": 0.3, "emote": { "noah": "question" } },
      { "speaker": "艾德林", "text": "他一個人待在裡面的屋子裡……\n應該是災難時走失的孩子吧？", "wait": 0.3, "emote": { "noah": "" } },
      { "speaker": "隊員", "text": "災難都過九年了。\n那時候這孩子根本還沒出生吧？", "wait": 0.3 },
      { "speaker": "艾德林", "text": "……咦？", "wait": 0.6, "emote": { "eldrin": "question" }, "face": { "eldrin": "kid" } },
      { "speaker": "隊長", "text": "……先別問了。\n地下街不能久待，全部回去再說。", "wait": 0.3, "emote": { "eldrin": "" }, "face": { "eldrin": "left" } },
      { "speaker": "隊長", "text": "這裡是勘查隊，走失的隊員找到了。\n另外發現一名身分不明的兒童，請醫療組待命。", "wait": 0.3, "radio": true },
      { "speaker": "艾德林", "text": "聽到了嗎？\n我們要回去了喔。", "wait": 0.3, "face": { "eldrin": "kid" }, "tremble": { "kid": false } },
      { "speaker": "", "text": "", "wait": 0.5, "screen": "black", "screenFade": 2.5, "end": 3 }
    ],
    "bgm": "music/基地音樂/snowfall-music-box.mp3",
    "bgmVolume": 0.3,
    "lampsOn": true
  },
  "eldrin_memory02_2": {
    "map": "map_story_b4_containment",
    "title": "艾德林回憶02-2",
    "zoom": 2,
    "subtitle": "八年前 · 收容觀察室",
    "endTitle": "艾德林回憶02",
    "bgm": "music/基地音樂/snowfall-music-box.mp3",
    "bgmVolume": 0.3,
    "vignette": 0.45,
    "opening": { "black": 1, "fade": 2 },
    "cameras": { "走廊": [18, 12.4, 2], "玻璃": [17.6, 12.1, 2.5], "鏡頭3": [17.6, 12.7, 2.5] },
    "portraits": { "艾德林": "eldrin_B", "諾亞": "noah_B" },
    "actors": [
      { "id": "eldrin", "sprite": "eldrin_B", "name": "艾德林", "at": [16.4, 14.4], "dir": "back", "speed": 55 },
      { "id": "noah", "sprite": "noah_B", "name": "諾亞", "at": [18.8, 14.6], "dir": "left", "speed": 55 },
      { "id": "kid", "sprite": "avarensmall_B", "name": "？？？", "at": [19.2, 10.6], "dir": "left", "speed": 60, "miasma": "aura", "corrode": true }
    ],
    "beats": [
      {
        "speaker": "",
        "text": "",
        "wait": 1.6,
        "auto": 1.4,
        "camera": "走廊",
        "caption": ["三天後", "應變中心　B4・收容觀察室"],
        "pace": { "kid": [[19.1, 10.6], [16.9, 10.6]] }
      },
      { "speaker": "諾亞", "text": "……資料全部比對過了。\n失蹤名單、戶籍資料、醫院的出生紀錄，都沒有這個孩子。", "wait": 0.3, "face": { "eldrin": "noah" } },
      { "speaker": "諾亞", "text": "就好像……他是憑空冒出來的一樣。", "wait": 0.3 },
      { "speaker": "艾德林", "text": "那他有說什麼嗎？\n名字、住哪裡……", "wait": 0.3 },
      { "speaker": "諾亞", "text": "什麼都問不出來。\n他不會說話，我們講什麼他也聽不懂。", "wait": 0.3 },
      { "speaker": "諾亞", "text": "只會一直重複一個詞……", "wait": 0.4 },
      {
        "speaker": "",
        "text": "玻璃後面的孩子看見了艾德林，跑到玻璃前，兩手貼在玻璃上。",
        "camera": "玻璃",
        "wait": 1.8,
        "move": { "kid": [17.3, 12.3], "eldrin": [17.3, 13.3] },
        "holdAt": { "eldrin": [17.4, 13.3] },
        "knock": { "kid": 3 },
        "face": { "kid": "front", "noah": "back", "eldrin": "back" }
      },
      { "speaker": "小孩子", "text": "……艾德林……\n", "wait": 0.4, "face": { "kid": "front", "eldrin": "back" } },
      { "speaker": "艾德林", "text": "……是我的名字？", "wait": 0.4, "emote": { "eldrin": "question" } },
      { "speaker": "諾亞", "text": "對。從帶回來到現在，\n他只會叫你的名字。", "wait": 0.3, "emote": { "eldrin": "" }, "face": { "noah": "back" } },
      { "speaker": "艾德林", "text": "……對不起，讓你在這種地方等了三天。", "wait": 0.4, "face": { "eldrin": "back" } },
      { "speaker": "小孩子", "text": "……艾德林……", "wait": 0.4 },
      { "speaker": "艾德林", "text": "嗯，我在這裡。", "wait": 0.6 },
      { "speaker": "諾亞", "text": "還有更奇怪的。\n研究組測了他身上的能量波動……", "camera": "鏡頭3", "wait": 0.3 },
      { "speaker": "諾亞", "text": "……跟異質體沒有兩樣。", "wait": 0.6 },
      { "speaker": "艾德林", "text": "怎麼可能……\n他只是個小孩啊！", "wait": 0.3, "face": { "eldrin": "front" }, "emote": { "eldrin": "drop" } },
      { "speaker": "諾亞", "text": "我也不想相信。\n可是第一天幫他檢查的醫護人員，手套一碰到他就爛掉了。", "wait": 0.3, "emote": { "eldrin": "" } },
      { "speaker": "艾德林", "text": "……所以他走過的地方，\n地板才會變成那樣。", "wait": 0.4, "face": { "eldrin": "back" } },
      { "speaker": "艾德林", "text": "他自己……一定也很痛苦吧。", "wait": 0.6 },
      { "speaker": "諾亞", "text": "是腐蝕。而且他自己好像控制不了。\n所以上面決定，先把他關在這裡觀察。", "wait": 0.3 },
      { "speaker": "艾德林", "text": "要關到什麼時候？", "wait": 0.3 },
      { "speaker": "諾亞", "text": "……不知道。\n在搞清楚他是什麼之前，大概都會這樣吧。", "wait": 0.4 },
      { "speaker": "艾德林", "text": "他還那麼小……\n一個人被關在這種地方，每天被抽血、被檢查……", "wait": 0.4, "face": { "eldrin": "back" }, "tremble": { "eldrin": true } },
      {
        "speaker": "艾德林",
        "text": "怎麼可以這樣對待一個孩子！",
        "wait": 0.3,
        "face": { "eldrin": "noah" },
        "emote": { "eldrin": "anger" },
        "shout": { "eldrin": true }
      },
      {
        "speaker": "艾德林",
        "text": "我答應過他，會把他安全的帶出來。",
        "wait": 0.4,
        "face": { "eldrin": "back" },
        "emote": { "eldrin": "" },
        "tremble": { "eldrin": false }
      },
      { "speaker": "艾德林", "text": "……結果卻要被關進這個不見天日的小房間裡。", "wait": 0.4 },
      { "speaker": "艾德林", "text": "我要去跟上面抗議。\n照顧他的責任，由我來負責。", "wait": 0.3, "face": { "eldrin": "front" } },
      { "speaker": "諾亞", "text": "欸！？你一個實習嚮導這樣跑去，\n會被罵死的啦！", "wait": 0.3, "emote": { "noah": "sweat" }, "hop": { "noah": true } },
      { "speaker": "艾德林", "text": "我才不管會不會被罵！", "wait": 0.4, "emote": { "noah": "" } },
      { "speaker": "艾德林", "text": "對不起...再等我一下，我很快就回來，好嗎？", "wait": 1.2, "face": { "eldrin": "back" } },
      {
        "speaker": "",
        "text": "玻璃後面的孩子又開始來回走，\n一直望著艾德林離開的方向。",
        "wait": 1.6,
        "exit": { "eldrin": [23.6, 7.4] },
        "pace": { "kid": [[19.6, 12.1], [17.3, 11.9]] },
        "via": { "eldrin": [[18.2, 15.9], [22.7, 16]] },
        "camera": "走廊"
      },
      { "speaker": "", "text": "諾亞看著艾德林離開的背影，嘆了一口氣。", "wait": 0.4, "face": { "noah": "right" } },
      { "speaker": "諾亞", "text": "……真是的。\n等等我啦，我陪你去。", "wait": 0.6, "exit": { "noah": [23.5, 7.8] }, "via": { "noah": [[19, 16], [22.7, 16]] } },
      { "speaker": "", "text": "", "wait": 0.5, "screen": "black", "screenFade": 2.5, "end": 3 }
    ]
  },
  "eldrin_memory03_1": {
    "map": "map_story_b4_containment",
    "title": "艾德林回憶03",
    "zoom": 2,
    "subtitle": "八年前 · 收容觀察室",
    "endTitle": "艾德林回憶03",
    "bgm": "music/基地音樂/snowfall-music-box.mp3",
    "bgmVolume": 0.3,
    "vignette": 0.45,
    "opening": { "black": 1, "fade": 2 },
    "door": [5, 10],
    "doorAuto": true,
    "cameras": { "電梯前": [24.5, 8, 2.4], "收容室前": [7.7, 12.3, 2.4], "房間": [7.4, 10.8, 2.4], "書桌": [7.6, 8.4, 2.8], "書桌左": [6.9, 8.2, 3.2] },
    "portraits": { "艾德林": "eldrin_B" },
    "actors": [
      { "id": "eldrin", "sprite": "eldrin_B", "name": "艾德林", "at": [24.5, 8.6], "dir": "front", "speed": 60 },
      { "id": "kid", "sprite": "avarensmall_B", "name": "小孩子", "at": [7.5, 11.9], "dir": "left", "speed": 60, "miasma": "aura", "corrode": true }
    ],
    "beats": [
      {
        "speaker": "",
        "text": "",
        "wait": 1.6,
        "auto": 1.4,
        "camera": "電梯前",
        "caption": ["幾天後", "應變中心　B4・收容觀察室"],
        "pace": { "kid": [[6, 9.6], [8.6, 9.6]] }
      },
      { "speaker": "艾德林", "text": "……！", "wait": 0.6, "sfx": "phoneBuzz" },
      { "speaker": "艾德林", "text": "是、是！我是艾德林。", "wait": 0.3, "sfx": "phonePickup" },
      { "speaker": "管理局", "text": "實習嚮導艾德林。\n關於你提出的申請，上面已經做出決定。", "phone": true, "wait": 0.4 },
      { "speaker": "管理局", "text": "那個異質體，暫時交由你負責觀察。", "phone": true, "wait": 0.3 },
      { "speaker": "艾德林", "text": "真的嗎！？謝謝、謝謝您！", "wait": 0.3, "hop": { "eldrin": true }, "emote": { "eldrin": "flower" } },
      { "speaker": "管理局", "text": "不要誤會。這不是信任，\n是因為除了你，沒有人靠近得了牠。", "phone": true, "wait": 0.4, "emote": { "eldrin": "" } },
      { "speaker": "管理局", "text": "牠一旦失控，或傷到任何人，處置會立刻執行。\n到時候，你也要一起承擔。", "phone": true, "wait": 0.5 },
      { "speaker": "艾德林", "text": "……我明白。", "wait": 0.5 },
      { "speaker": "艾德林", "text": "但是他不會傷害任何人的。\n我保證。", "wait": 0.4 },
      { "speaker": "管理局", "text": "希望如此。", "phone": true, "wait": 0.8 },
      { "speaker": "艾德林", "text": "……\n管理局...是不是不把這孩子當成人來看？", "wait": 0.6, "sfx": "phonePickup", "face": { "eldrin": "left" } },
      { "speaker": "艾德林", "text": "讓人感覺不太舒服......", "wait": 0.3 },
      { "speaker": "艾德林", "text": "算了，打起精神來！\n先從好好認識彼此開始吧！", "wait": 0.3, "face": { "eldrin": "front" }, "hop": { "eldrin": true } },
      { "speaker": "", "text": "", "wait": 0.3, "auto": 0.4, "screen": "black", "screenFade": 1 },
      {
        "speaker": "",
        "text": "玻璃門後面，孩子站在門前，\n一下、一下地拍著門。",
        "wait": 0.6,
        "camera": "收容室前",
        "screen": "clear",
        "screenFade": 1.2,
        "place": { "eldrin": [8.4, 15.2], "kid": [7.5, 12.3] },
        "move": { "eldrin": [9.4, 13.9] },
        "straight": { "eldrin": true },
        "door": "lock",
        "face": { "eldrin": "back", "kid": "front" },
        "knock": { "kid": 3 }
      },
      {
        "speaker": "",
        "text": "艾德林刷卡認證之後，走了進去。",
        "wait": 0.6,
        "door": "unlock",
        "move": { "eldrin": [8.4, 10.6], "kid": [7.1, 10.6] },
        "via": { "eldrin": [[7.5, 13.4], [7.5, 12.1]] },
        "straight": { "eldrin": true, "kid": true },
        "backstep": { "kid": true },
        "moveDelay": { "eldrin": 0.6, "kid": 1.5 },
        "speed": { "kid": 40 },
        "holdAt": { "eldrin": [7.5, 11.2] }
      },
      { "speaker": "小孩子", "text": "……！", "wait": 0.4, "camera": "房間", "speed": { "kid": 60 }, "face": { "eldrin": "left", "kid": "right" } },
      {
        "speaker": "",
        "text": "艾德林一靠近，\n纏在孩子身上的黑霧，就慢慢淡了下來。",
        "wait": 0.8,
        "miasmaLevel": { "kid": 0.15 },
        "face": { "kid": "right", "eldrin": "left" }
      },
      { "speaker": "艾德林", "text": "我回來了喔，不好意思讓你等了這麼久。", "wait": 0.4 },
      { "speaker": "小孩子", "text": "……艾德林。", "wait": 0.4 },
      { "speaker": "艾德林", "text": "對，艾德林～你還記得我嗎？ ", "wait": 0.3, "emote": { "eldrin": "flower" } },
      { "speaker": "艾德林", "text": "今天我帶了好東西來！\n趕快來看看吧！", "wait": 0.3, "emote": { "eldrin": "flower" } },
      { "speaker": "艾德林", "text": "\n來，我們坐這邊。", "wait": 1.6, "emote": { "eldrin": "" }, "sit": { "eldrin": [7, 7], "kid": [6, 7] }, "camera": "書桌" },
      { "speaker": "艾德林", "text": "這個叫注音符號。\n學會了，你就可以把想說的話寫下來喔。", "wait": 0.5, "picture": "images/回憶場景/注音符號表.png", "camera": "書桌左" },
      { "speaker": "艾德林", "text": "跟我念，ㄅ～ㄆ～ㄇ～", "wait": 0.4, "emote": { "eldrin": "" } },
      { "speaker": "小孩子", "text": "……ㄅ……ㄆ……", "wait": 0.4 },
      { "speaker": "艾德林", "text": "好厲害！你這孩子學得真快！", "wait": 0.4, "picture": "", "camera": "書桌", "emote": { "eldrin": "sparkle" } },
      { "speaker": "小孩子", "text": "……Noli... me relinquere......", "foreign": true, "wait": 0.5, "emote": { "eldrin": "" } },
      { "speaker": "艾德林", "text": "咦？你剛剛說什麼？", "wait": 0.3, "emote": { "eldrin": "question" } },
      { "speaker": "小孩子", "text": "……Noli… me...… relinquere.", "foreign": true, "wait": 0.5 },
      { "speaker": "艾德林", "text": "嗯～我聽不懂耶……\n這是哪裡的話呢？", "wait": 0.4, "emote": { "eldrin": "drop" } },
      { "speaker": "艾德林", "text": "沒關係，慢慢來。\n我們有很多時間可以互相了解～", "wait": 0.5, "emote": { "eldrin": "" } },
      { "speaker": "艾德林", "text": "對了，我還不知道你的名字呢。\n你叫什麼名字？", "wait": 0.4 },
      { "speaker": "小孩子", "text": "……", "wait": 0.6 },
      { "speaker": "阿瓦倫", "text": "……A...Avaren......", "wait": 0.8 },
      { "speaker": "艾德林", "text": "阿瓦倫……阿瓦倫嗎?\n是很棒的名字呢！", "wait": 0.4, "emote": { "eldrin": "flower+sparkle" } },
      { "speaker": "艾德林", "text": "那我們來寫寫看你的名字吧。\n阿～瓦～倫～", "wait": 0.4, "emote": { "eldrin": "" } },
      { "speaker": "", "text": "艾德林一個音一個音念給他聽，\n孩子跟著，在紙上慢慢寫下歪歪扭扭的注音。", "wait": 1, "paper": "images/回憶場景/word_avaren.png", "camera": "書桌左" },
      { "speaker": "艾德林", "text": "寫得真棒！", "wait": 0.4, "emote": { "eldrin": "flower" } },
      { "speaker": "艾德林", "text": "然後啊，中文字是這樣寫的……", "wait": 1, "paper": "images/回憶場景/word_avaren_chinese.png", "emote": { "eldrin": "" } },
      { "speaker": "阿瓦倫", "text": "……", "wait": 0.6 },
      { "speaker": "艾德林", "text": "啊哈哈……現在看中文字，好像還太難了喔。\n這個我們之後再慢慢學吧！", "wait": 0.4, "emote": { "eldrin": "sweat", "kid": "" } },
      { "speaker": "阿瓦倫", "text": "……阿、瓦、倫。", "wait": 0.5, "emote": { "eldrin": "" } },
      { "speaker": "艾德林", "text": "對！這是你的名字喔，阿瓦倫。", "wait": 0.5, "emote": { "eldrin": "flower" } },
      { "speaker": "阿瓦倫", "text": "……艾德林的。", "wait": 0.5, "emote": { "eldrin": "" } },
      { "speaker": "艾德林", "text": "嗯？", "wait": 0.3, "emote": { "eldrin": "question" } },
      { "speaker": "阿瓦倫", "text": "……艾德林...的...名字......？", "wait": 0.5, "emote": { "eldrin": "" } },
      { "speaker": "艾德林", "text": "你想學我的名字呀？", "wait": 0.4, "emote": { "eldrin": "flower+sparkle" } },
      {
        "speaker": "艾德林",
        "text": "好啊！我教你怎麼寫喔！\n這樣，艾～德～林～",
        "wait": 0.3,
        "auto": 0.3,
        "paper": "images/回憶場景/word_eldrin.png",
        "emote": { "eldrin": "" }
      },
      { "speaker": "", "text": "", "wait": 0.5, "screen": "black", "screenFade": 4, "end": 3 }
    ],
    "doorSfx": "glassDoorSensor"
  },
  "eldrin_memory04_1": {
    "map": "map_4fe1f5d9-c9f2-4b3d-9f68-b5064dd38640",
    "title": "艾德林回憶04",
    "zoom": 2.6,
    "subtitle": "八年前 · 應變中心 1F",
    "endTitle": "艾德林回憶04",
    "bgm": "music/creepy-music-box02.mp3",
    "bgmVolume": 0.3,
    "vignette": 0.3,
    "opening": { "black": 1, "fade": 2 },
    "next": "eldrin_memory04_2",
    "cameras": { "大廳": [19.5, 8, 2.6], "電梯": [22.3, 8, 3.1] },
    "portraits": { "艾德林": "eldrin_B" },
    "actors": [{ "id": "eldrin", "sprite": "eldrin_B", "name": "艾德林", "at": [14, 9], "dir": "right", "speed": 70, "carrySideDx": -11, "carrySideDy": 5 }],
    "beats": [
      {
        "speaker": "",
        "text": "",
        "wait": 1,
        "auto": 1.4,
        "camera": "大廳",
        "caption": ["一週後", "應變中心　1F"],
        "carry": { "eldrin": "images/costumes/05.hand_R/gaji_bag/Hand_gaji bag_side.png" }
      },
      { "speaker": "艾德林", "text": "終於回來了～！\n這次任務比想像中還久耶。", "wait": 0.3, "move": { "eldrin": [20, 8.9] } },
      { "speaker": "艾德林", "text": "阿瓦倫一定等很久了吧……\n不知道有沒有乖乖吃飯？", "wait": 0.3, "face": { "eldrin": "front" } },
      { "speaker": "艾德林", "text": "嘿嘿，這是車站那間很有名的泡芙喔。\n排了好久才買到的！", "wait": 0.3, "emote": { "eldrin": "flower" } },
      { "speaker": "艾德林", "text": "他第一次吃泡芙，會是什麼表情呢～", "wait": 0.3, "emote": { "eldrin": "sparkle" } },
      { "speaker": "艾德林", "text": "上次說想學寫我的名字……\n今天就來教他吧！", "wait": 0.3, "emote": { "eldrin": "" } },
      {
        "speaker": "艾德林",
        "text": "快點下去吧！",
        "wait": 0.3,
        "hop": { "eldrin": true },
        "camera": "電梯",
        "move": { "eldrin": [24, 8.8] },
        "holdAt": { "eldrin": [24, 8.8] }
      },
      { "speaker": "", "text": "叮——", "wait": 0.6, "elevator": "open", "face": { "eldrin": "back" } },
      { "speaker": "", "text": "", "wait": 0.4, "auto": 0.6, "move": { "eldrin": [24, 7.3] }, "holdAt": { "eldrin": [24, 7.3] } },
      { "speaker": "", "text": "", "wait": 0.3, "auto": 0.8, "face": { "eldrin": "front" }, "elevator": "close" },
      { "speaker": "", "text": "", "wait": 0.5, "screen": "black", "screenFade": 1.5, "end": 1 }
    ],
    "footsteps": true
  },
  "eldrin_memory04_2": {
    "map": "map_story_b4_containment_ruined",
    "title": "艾德林回憶04-2",
    "zoom": 2.4,
    "subtitle": "八年前 · 收容觀察室",
    "endTitle": "艾德林回憶04",
    "bgm": "music/creepy-music-box02.mp3",
    "bgmVolume": 0.3,
    "vignette": 0.5,
    "opening": { "black": 0.5, "fade": 1.5 },
    "darkness": true,
    "darkAmount": 0.75,
    "lights": [
      [25.7, 5.5, 7, "#ff2a1f", 0.9, "overlay", 3],
      [14.6, 12.5, 7, "#ff2a1f", 0.9, "overlay", 3.6],
      [4.7, 12.5, 7, "#ff2a1f", 0.9, "overlay", 3.2],
      [2.8, 5.6, 6.5, "#ff4a33", 0.8, "overlay", 2.6],
      [12.8, 5.5, 7, "#ff4a33", 0.8, "overlay", 2.6]
    ],
    "door": [15, 10],
    "doorAuto": true,
    "cameras": {
      "電梯前": [25.5, 8, 2.4],
      "走廊": [7.6, 12.8, 2.6],
      "收容室前": [7.5, 10.1, 2.4],
      "毀房": [7.5, 10, 2.4],
      "毀房床邊": [7, 8.9, 3],
      "毀房床邊左": [6.2, 8.9, 3.2],
      "右收容室前": [18, 12.2, 2.4],
      "房間": [17.5, 10, 2.4],
      "床邊": [16.6, 8.6, 3],
      "床邊左": [14.3, 8.4, 3.2]
    },
    "portraits": { "艾德林": "eldrin_B", "諾亞": "noah_B", "工作人員": "mob_B" },
    "actors": [
      {
        "id": "eldrin",
        "sprite": "eldrin_B",
        "name": "艾德林",
        "at": [27, 7.4],
        "dir": "front",
        "speed": 70,
        "carrySideDx": -11,
        "carrySideDy": 5,
        "tearsSideDx": 4
      },
      { "id": "noah", "sprite": "noah_B", "name": "諾亞", "at": [14.1, 15.8], "dir": "left", "speed": 120, "hidden": true },
      { "id": "staff1", "sprite": "mob_B", "name": "工作人員", "at": [18, 13.6], "dir": "right", "speed": 70, "hidden": true },
      { "id": "staff2", "sprite": "mob_A", "name": "工作人員", "at": [16.9, 13.6], "dir": "right", "speed": 70, "hidden": true },
      { "id": "kid", "sprite": "avarensmall_B", "name": "阿瓦倫", "bed": [15, 6], "at": [15, 6], "hidden": true, "tied": "strap", "look": "hurt" }
    ],
    "beats": [
      {
        "speaker": "",
        "text": "",
        "wait": 1,
        "auto": 1,
        "camera": "電梯前",
        "elevator": "open",
        "carry": { "eldrin": "images/costumes/05.hand_R/gaji_bag/Hand_gaji bag_side.png" }
      },
      {
        "speaker": "艾德林",
        "text": "……咦？怎麼這麼暗？",
        "wait": 0.4,
        "move": { "eldrin": [27.1, 9.6] },
        "emote": { "eldrin": "question" },
        "bgmLevel": { "vol": 0, "secs": 5 },
        "via": { "eldrin": [[27, 8.5]] }
      },
      { "speaker": "艾德林", "text": "停電了嗎……？", "wait": 0.3, "emote": { "eldrin": "" }, "elevator": "close" },
      {
        "speaker": "",
        "text": "艾德林往收容觀察室走去。",
        "wait": 0.3,
        "follow": "eldrin",
        "move": { "eldrin": [7.5, 11.8] },
        "via": { "eldrin": [[24.6, 15.7], [7.5, 15.8]] },
        "holdAt": { "eldrin": [9.6, 13.6] }
      },
      { "speaker": "", "text": "玻璃門上滿是裂痕。\n房間裡的地板、牆壁、床……到處都是腐蝕過的痕跡。", "wait": 0.8, "follow": "", "camera": "收容室前", "face": { "eldrin": "back" } },
      { "speaker": "艾德林", "text": "這……這是怎麼回事……", "wait": 0.4, "tremble": { "eldrin": true } },
      { "speaker": "艾德林", "text": "阿瓦倫？阿瓦倫！\n你在哪裡！？", "wait": 0.3, "shout": { "eldrin": true }, "tremble": { "eldrin": false } },
      {
        "speaker": "諾亞",
        "text": "艾德林！",
        "wait": 0.3,
        "show": { "noah": true },
        "camera": "走廊",
        "move": { "noah": [7.5, 14.2] },
        "holdAt": { "noah": [11.4, 13.9] },
        "face": { "eldrin": "front" },
        "via": { "noah": [[7.7, 15.8]] }
      },
      { "speaker": "諾亞", "text": "你終於回來了……\n我一直在等你。", "wait": 0.3, "face": { "noah": "back" }, "emote": { "noah": "sweat" } },
      { "speaker": "艾德林", "text": "諾亞！阿瓦倫呢！？\n他去哪裡了！？", "wait": 0.3 },
      { "speaker": "諾亞", "text": "……你先冷靜聽我說。", "wait": 0.4, "emote": { "noah": "" } },
      { "speaker": "諾亞", "text": "你出任務的隔天，他就開始不對勁了。\n一直在門口走來走去，叫你的名字。", "wait": 0.4 },
      { "speaker": "諾亞", "text": "到了第三天晚上……他失控了。", "wait": 0.5 },
      { "speaker": "諾亞", "text": "腐蝕擴散到整個房間，連玻璃門都撐不住。\n去阻止他的人……有兩個受了傷。", "wait": 0.5 },
      { "speaker": "艾德林", "text": "……", "wait": 0.6 },
      { "speaker": "諾亞", "text": "上面派了鎮壓小組過來。\n然後……就把他帶走「處置」了。", "wait": 0.5 },
      { "speaker": "艾德林", "text": "處置……？", "wait": 0.5 },
      { "speaker": "艾德林", "text": "什...什麼意思？你說處置......？", "wait": 0.3 },
      { "speaker": "艾德林", "text": "他只是個孩子啊！！\n他只是……只是在等我回來而已……！", "wait": 0.4, "shout": { "eldrin": true } },
      { "speaker": "諾亞", "text": "我知道。我也跟他們說了……\n可是我只是個實習的，根本沒有人聽。", "wait": 0.4, "emote": { "noah": "drop" } },
      { "speaker": "艾德林", "text": "怎麼會……", "wait": 0.5, "face": { "eldrin": "back" }, "emote": { "noah": "" } },
      {
        "speaker": "",
        "text": "艾德林走到了阿瓦倫毀壞的床邊。",
        "wait": 0.4,
        "camera": "毀房",
        "move": { "eldrin": [7.2, 9.7] },
        "straight": { "eldrin": true },
        "holdAt": { "eldrin": [7.2, 9.2] }
      },
      {
        "speaker": "",
        "text": "床邊掉著一張紙，\n上面歪歪扭扭地，寫滿了艾德林的名字。",
        "wait": 0.8,
        "camera": "毀房床邊左",
        "face": { "eldrin": "left" },
        "picture": "images/回憶場景/word_eldrin_practice.png"
      },
      { "speaker": "艾德林", "text": "明明答應過他，很快就回來的……", "wait": 0.8, "camera": "毀房床邊", "picture": "", "tremble": { "eldrin": true } },
      { "speaker": "艾德林", "text": "怎麼...怎麼會發生這種事情......？", "wait": 0.3, "tremble": { "eldrin": true } },
      { "speaker": "艾德林", "text": "全都...全都是我的錯......", "wait": 0.3 },
      { "speaker": "艾德林", "text": "我不該讓他自己一個人的......", "wait": 0.3 },
      { "speaker": "諾亞", "text": "艾德林.....", "wait": 0.3 },
      { "speaker": "", "text": "", "wait": 0.4, "auto": 0.6, "screen": "black", "screenFade": 1.2, "tremble": { "eldrin": false } },
      {
        "speaker": "工作人員",
        "text": "觀察對象已經送回收容室了。",
        "wait": 0.5,
        "screen": "clear",
        "screenFade": 1.5,
        "camera": "右收容室前",
        "show": { "kid": true, "staff1": true, "staff2": true },
        "place": { "eldrin": [17.5, 11.8], "noah": [18.7, 14.6] },
        "face": { "eldrin": "front", "noah": "back", "staff1": "back", "staff2": "back" }
      },
      { "speaker": "工作人員", "text": "已經注射過鎮靜劑。\n藥效退之前，不會有反應。", "wait": 0.4 },
      { "speaker": "工作人員", "text": "......我們也是按照命令行事......。", "wait": 0.8 },
      { "speaker": "工作人員", "text": "......\n下次......請你更注意一點。", "wait": 0.3 },
      {
        "speaker": "艾德林",
        "text": "......\n",
        "wait": 0.4,
        "exit": { "staff1": [24, 16], "staff2": [23.9, 16.6] },
        "camera": "房間",
        "speed": { "eldrin": 95 },
        "via": { "staff1": [[18, 16]], "staff2": [[17.1, 16]] },
        "holdAt": { "eldrin": [17.2, 9.2] }
      },
      {
        "speaker": "艾德林",
        "text": "阿瓦倫......對不起……\n",
        "wait": 0.5,
        "camera": "床邊",
        "face": { "eldrin": "left" },
        "emote": { "eldrin": "tears" },
        "move": { "eldrin": [17, 9] },
        "bgmLevel": { "vol": 0.3, "secs": 3 }
      },
      { "speaker": "艾德林", "text": "我回來了，我回來了喔……", "wait": 0.3 },
      { "speaker": "", "text": "阿瓦倫的眼睛，慢慢睜開了一點。", "wait": 0.6, "eyes": { "kid": "half" } },
      { "speaker": "阿瓦倫", "text": "……艾……德林……", "wait": 0.6 },
      { "speaker": "阿瓦倫", "text": "……不要...離開我……", "wait": 0.8 },
      { "speaker": "艾德林", "text": "阿瓦倫......", "wait": 0.6 },
      { "speaker": "艾德林", "text": "……嗯。我不會走了。", "wait": 0.6, "camera": "床邊", "emote": { "eldrin": "tears" } },
      { "speaker": "艾德林", "text": "不管是誰……\n我都不會再讓他們這樣對你了。", "wait": 0.6, "eyes": { "kid": "closed" } },
      { "speaker": "艾德林", "text": "泡芙……等你醒來......\n我們一起吃好不好？", "wait": 0.8 },
      { "speaker": "艾德林", "text": "對不起...對不起......", "wait": 0.5, "screen": "black", "screenFade": 3, "end": 3 }
    ],
    "brokenDoor": { "at": [5, 10], "open": 0.7 },
    "footsteps": "echo",
    "footstepVolume": 2,
    "hideStamps": ["tile_restaurant_chair_side"]
  },
  "eldrin_memory05_1": {
    "map": "map_story_b4_containment_ruined",
    "title": "艾德林回憶05",
    "zoom": 2.4,
    "subtitle": "八年前 · 收容觀察室",
    "endTitle": "艾德林回憶05",
    "bgm": "music/基地音樂/snowfall-music-box.mp3",
    "bgmVolume": 0.2,
    "vignette": 0.5,
    "opening": { "black": 1, "fade": 2 },
    "darkness": true,
    "darkAmount": 0.75,
    "lights": [
      [25.7, 5.5, 7, "#ff2a1f", 0.9, "overlay", 3],
      [14.6, 12.5, 7, "#ff2a1f", 0.9, "overlay", 3.6],
      [4.7, 12.5, 7, "#ff2a1f", 0.9, "overlay", 3.2],
      [2.8, 5.6, 6.5, "#ff4a33", 0.8, "overlay", 2.6],
      [12.8, 5.5, 7, "#ff4a33", 0.8, "overlay", 2.6]
    ],
    "door": [15, 10],
    "doorAuto": true,
    "cameras": { "房間": [17.7, 9.5, 2.4], "床邊": [16.9, 8.6, 3], "床邊左": [16.6, 8.7, 3.2], "走廊": [19.4, 12.8, 2.8], "門口": [17.3, 9.5, 2.6] },
    "portraits": { "艾德林": "eldrin_B", "諾亞": "noah_B" },
    "actors": [
      { "id": "eldrin", "sprite": "eldrin_B", "name": "艾德林", "bed": [16, 7], "dir": "left", "speed": 50 },
      {
        "id": "noah",
        "sprite": "noah_B",
        "name": "諾亞",
        "at": [17.6, 15.4],
        "dir": "left",
        "speed": 70,
        "hidden": true,
        "carry": "images/costumes/05.hand_R/gaji_bag/Hand_gaji bag_side.png"
      },
      {
        "id": "kid",
        "sprite": "avarensmall_B",
        "name": "阿瓦倫",
        "bed": [15, 6],
        "at": [15, 6],
        "tied": "strap",
        "look": "hurt",
        "miasma": "aura",
        "miasmaLevel": 0,
        "miasmaAmount": 0.5,
        "corrode": "spot",
        "corrodeDx": 3,
        "corrodeDy": -10
      }
    ],
    "beats": [
      { "speaker": "", "text": "", "wait": 1.6, "auto": 0.2, "camera": "床邊", "caption": ["那天深夜", "應變中心　B4・收容觀察室"] },
      { "speaker": "", "text": "那天深夜。\n艾德林一直沒有離開。", "wait": 0.8 },
      { "speaker": "艾德林", "text": "……！", "wait": 0.6, "sfx": "phoneBuzz" },
      { "speaker": "艾德林", "text": "……是電話。", "wait": 0.5, "emote": { "eldrin": "" } },
      {
        "speaker": "",
        "text": "他輕輕起身，走到門外才接起來。",
        "wait": 0.4,
        "camera": "走廊",
        "move": { "eldrin": [19, 13.7] },
        "via": { "eldrin": [[17.9, 9.9], [17.5, 11], [17.5, 13.2]] },
        "straight": { "eldrin": true },
        "holdAt": { "eldrin": [19.4, 13.4] },
        "bgmLevel": { "vol": 0, "secs": 2 }
      },
      { "speaker": "艾德林", "text": "……我是艾德林。", "wait": 0.3, "sfx": "phonePickup", "face": { "eldrin": "front" } },
      { "speaker": "管理局", "text": "艾德林。\n這次的事件報告，我們已經看過了。", "phone": true, "wait": 0.4 },
      { "speaker": "管理局", "text": "觀察對象失控、收容設施毀損、兩名職員受傷。", "phone": true, "wait": 0.4 },
      { "speaker": "管理局", "text": "這個異質體是由你負責管理的。\n這是你的疏失。", "phone": true, "wait": 0.4 },
      { "speaker": "管理局", "text": "事件已經波及到應變中心的安全，\n管理局不得不採取必要的措施。", "phone": true, "wait": 0.4 },
      { "speaker": "管理局", "text": "這個異質體的數值只要出現異常，就要立刻回報。", "wait": 0.3 },
      { "speaker": "艾德林", "text": "……", "wait": 0.8 },
      { "speaker": "艾德林", "text": "知道了。", "wait": 0.5 },
      { "speaker": "管理局", "text": "希望你這次別讓我失望了", "phone": true, "wait": 0.4 },
      { "speaker": "艾德林", "text": "不會有下一次了", "wait": 0.8 },
      { "speaker": "管理局", "text": "你拿什麼做保證？", "wait": 0.3 },
      { "speaker": "艾德林", "text": "......\n", "wait": 0.3 },
      { "speaker": "", "text": "電話那頭還想說什麼，\n艾德林已經掛斷了。", "wait": 0.6, "sfx": "phonePickup" },
      {
        "speaker": "",
        "text": "",
        "wait": 0.3,
        "auto": 0.4,
        "camera": "房間",
        "sit": { "eldrin": [16, 7] },
        "sitFrom": { "eldrin": "below" },
        "via": { "eldrin": [[17.5, 13.2], [17.5, 11]] },
        "holdAt": { "eldrin": [17, 10.1] }
      },
      { "speaker": "阿瓦倫", "text": "……嗚……", "wait": 0.6, "camera": "床邊", "face": { "eldrin": "left" }, "miasmaLevel": { "kid": 0.65 } },
      { "speaker": "", "text": "床單上，冒出了一小塊腐蝕。", "wait": 0.8 },
      {
        "speaker": "",
        "text": "嗶——嗶——\n觀察儀器上跳出一行字。",
        "wait": 0.8,
        "sfx": "storyBeep",
        "camera": "床邊左",
        "records": { "title": "收容觀察紀錄", "sub": "觀察對象：阿瓦倫　B4 收容觀察室", "rows": ["00:00｜無異常｜鎮靜劑作用中", "01:00｜無異常｜生命徵象穩定", "02:00｜無異常｜生命徵象穩定", "03:12｜異常｜能量波動異常"] }
      },
      { "speaker": "艾德林", "text": "沒事、沒事的……\n我在這裡。", "wait": 0.5 },
      {
        "speaker": "",
        "text": "艾德林握住他的手，\n黑霧慢慢退了下去。",
        "wait": 1,
        "heal": { "from": "eldrin", "to": "kid" },
        "sfx": "soothe",
        "corrodeFade": { "kid": 2.5 },
        "face": { "eldrin": "left" },
        "miasmaLevel": { "kid": 0 },
        "bgmLevel": { "vol": 0.2, "secs": 3 }
      },
      { "speaker": "", "text": "觀察記錄跳出了能量波動異常。\n艾德林看著那行字，看了很久。", "wait": 1.2, "heal": false, "face": { "eldrin": "back" } },
      {
        "speaker": "",
        "text": "然後，把它改成了「無異常」。",
        "wait": 0.8,
        "sfx": "storyEdit",
        "records": { "title": "收容觀察紀錄", "sub": "觀察對象：阿瓦倫　B4 收容觀察室", "rows": ["00:00｜無異常｜鎮靜劑作用中", "01:00｜無異常｜生命徵象穩定", "02:00｜無異常｜生命徵象穩定", "03:12｜無異常｜生命徵象穩定"] }
      },
      { "speaker": "", "text": "再拉起被子，蓋住床單上的腐蝕過的痕跡。", "wait": 0.8, "records": false, "camera": "床邊", "face": { "eldrin": "left" } },
      { "speaker": "艾德林", "text": "沒事的......穩定下來了。\n\n", "wait": 0.3 },
      {
        "speaker": "諾亞",
        "text": "艾德林，我帶了宵夜來了",
        "wait": 0.3,
        "show": { "noah": true },
        "camera": "門口",
        "move": { "noah": [17.1, 10.1] },
        "straight": { "noah": true },
        "holdAt": { "noah": [17.5, 10.4] },
        "face": { "eldrin": "front" }
      },
      { "speaker": "艾德林", "text": "……諾亞", "wait": 0.8, "face": { "noah": "back" } },
      { "speaker": "諾亞", "text": "他的狀況怎麼樣？", "wait": 0.8 },
      { "speaker": "艾德林", "text": "他沒事......現在很好。", "wait": 0.5 },
      { "speaker": "諾亞", "text": "是嗎......太好了，你也要記得休息。", "wait": 0.3 },
      { "speaker": "諾亞", "text": "宵夜放這裡。\n……記得要吃一點喔。", "wait": 0.5, "carry": { "noah": false } },
      {
        "speaker": "",
        "text": "",
        "wait": 0.3,
        "auto": 0.6,
        "exit": { "noah": [22.7, 16] },
        "via": { "noah": [[17.5, 13.4], [18.2, 15.9]] },
        "straight": { "noah": true },
        "camera": "床邊",
        "face": { "eldrin": "left" }
      },
      { "speaker": "艾德林", "text": "……阿瓦倫。", "wait": 0.8 },
      { "speaker": "艾德林", "text": "以後……難受的時候，不要讓別人看到，\n先來找我，好嗎？", "wait": 1 },
      { "speaker": "艾德林", "text": "我會在別人發現之前，就治療好你的......", "wait": 0.3 },
      { "speaker": "艾德林", "text": "絕對......不能再讓這種事情發生了。", "wait": 0.3 },
      { "speaker": "", "text": "", "wait": 0.5, "screen": "black", "screenFade": 3, "end": 3 }
    ],
    "brokenDoor": { "at": [5, 10], "open": 0.7 }
  },
  "avaren_cafe_16": {
    "map": "map_story_cat_red",
    "title": "阿瓦倫 · 閒言閒語與咖啡廳",
    "zoom": 2.6,
    "endTitle": "閒言閒語與咖啡廳",
    "footsteps": true,
    "cameras": { "指揮部": [32.5, 16, 2.6], "走廊": [35.5, 10.5, 2.6], "安慰": [38.5, 10.8, 3.1] },
    "portraits": { "阿瓦倫": "avaren_A", "溫特": "winter_A", "艾德林": "eldrin_A", "哨兵A": "mob_B", "哨兵B": "mob_B" },
    "actors": [
      { "id": "winterSit", "sprite": "winter_A", "name": "溫特", "at": [31, 16.5], "dir": "right" },
      { "id": "avaren", "sprite": "avaren_A", "name": "阿瓦倫", "at": [33.5, 16.5], "dir": "left", "speed": 55 },
      { "id": "eldrin", "sprite": "eldrin_A", "name": "艾德林", "at": [26.6, 12.1], "dir": "front", "speed": 60, "hidden": true },
      { "id": "sentA", "sprite": "mob_B", "name": "哨兵A", "at": [32.7, 11.2], "dir": "right" },
      { "id": "sentB", "sprite": "mob_B", "name": "哨兵B", "at": [34.3, 11.2], "dir": "left" }
    ],
    "beats": [
      {
        "speaker": "",
        "text": "",
        "wait": 1.6,
        "auto": 1.2,
        "camera": "指揮部",
        "caption": ["下午 4:00", "2F　指揮部"],
        "bgm": "music/基地音樂/gentle-peaceful-gentle.mp3",
        "bgmFadeOut": 0,
        "bgmVol": 0.22
      },
      { "speaker": "", "text": "阿瓦倫開始單獨出任務，已經一個月了。", "wait": 0.6 },
      { "speaker": "阿瓦倫", "text": "……Y 區第東三門，異質體45隻全數清除完畢。\n", "wait": 0.3 },
      { "speaker": "溫特", "text": "時間比預估短了一半。", "wait": 0.6 },
      { "speaker": "溫特", "text": "做得不錯。", "wait": 0.3 },
      { "speaker": "阿瓦倫", "text": "……嗯。", "wait": 0.6 },
      { "speaker": "溫特", "text": "下次報告書記得寫完整一點，\n不要只寫「解決了」三個字。", "wait": 0.3 },
      { "speaker": "阿瓦倫", "text": "......知道了。\n", "wait": 0.6 },
      { "speaker": "溫特", "text": "你可以出去了。", "wait": 0.3 },
      {
        "speaker": "",
        "text": "",
        "wait": 0.2,
        "auto": 0.2,
        "emote": { "winterSit": "" },
        "speed": { "avaren": 70 },
        "move": { "avaren": [38.7, 12.1] },
        "via": { "avaren": [[37.9, 16.5], [38, 13.7]] },
        "holdAt": { "avaren": [38.2, 12.6] },
        "follow": "avaren"
      },
      { "speaker": "哨兵A", "text": "欸，那個新人是不是後台很硬啊？", "wait": 0.3, "camera": "走廊", "speed": { "avaren": 45 }, "move": { "avaren": [39.1, 12] } },
      { "speaker": "哨兵A", "text": "以前從來沒看過那傢伙，\n年紀輕輕就拿到 S 級的評價，怎麼可能？", "wait": 0.3, "face": { "avaren": "left" } },
      { "speaker": "哨兵B", "text": "你沒聽說嗎？\n那傢伙不是人，是怪物欸。", "wait": 0.3 },
      { "speaker": "哨兵A", "text": "真的假的？中心怎麼敢用這種傢伙？", "wait": 0.3, "emote": { "sentA": "question" } },
      { "speaker": "哨兵B", "text": "還有啊，聽說靠近他，身體會腐爛……", "wait": 0.3, "emote": { "sentA": "" } },
      { "speaker": "阿瓦倫", "text": "……", "wait": 0.8, "bgmLevel": { "vol": 0.08, "secs": 1.5 } },
      {
        "speaker": "艾德林",
        "text": "你們兩個！剛剛說什麼！",
        "wait": 0.2,
        "textSize": 24,
        "show": { "eldrin": true },
        "speed": { "eldrin": 150 },
        "move": { "eldrin": [31.2, 11.4] },
        "face": { "sentA": "left", "sentB": "left" },
        "emote": { "eldrin": "anger", "sentA": "shade", "sentB": "shade" },
        "hop": { "sentA": true, "sentB": true }
      },
      { "speaker": "哨兵A", "text": "艾、艾德林嚮導......", "wait": 0.3, "emote": { "sentA": "sweat", "sentB": "sweat" } },
      {
        "speaker": "艾德林",
        "text": "阿瓦倫每一次任務都很努力、很認真！\n他拿到 S 級，是因為他本來就很優秀！",
        "wait": 0.3,
        "hop": { "eldrin": true },
        "bgmLevel": { "vol": 0.22, "secs": 1 }
      },
      { "speaker": "艾德林", "text": "你們怎麼能這樣在背後講別人壞話！", "wait": 0.3, "shout": { "eldrin": true } },
      {
        "speaker": "哨兵B",
        "text": "對、對不起——！",
        "wait": 0.2,
        "auto": 1.4,
        "speed": { "sentA": 160, "sentB": 160 },
        "exit": { "sentA": [25.1, 11.2], "sentB": [26.7, 11.5] }
      },
      { "speaker": "艾德林", "text": "……真是的！", "wait": 0.3, "emote": { "eldrin": "anger" }, "face": { "eldrin": "left" } },
      {
        "speaker": "艾德林",
        "text": "阿瓦倫！你聽到了嗎？",
        "wait": 0.3,
        "camera": "安慰",
        "bgm": "music/基地音樂/soft-piano02.mp3",
        "bgmFadeOut": 1.5,
        "bgmVol": 0.22,
        "emote": { "eldrin": "" },
        "speed": { "eldrin": 110 },
        "move": { "eldrin": [37.1, 12.1] },
        "face": { "avaren": "left" }
      },
      { "speaker": "艾德林", "text": "那些人只是自卑、眼紅，才會這樣攻擊你。\n你千萬不要放在心上喔。", "wait": 0.3, "face": { "eldrin": "right" } },
      { "speaker": "艾德林", "text": "你一個人出任務，成果都那麼好，\n我真的很驕傲。", "wait": 0.3, "emote": { "eldrin": "flower" } },
      { "speaker": "", "text": "阿瓦倫停頓並有些疑惑的看著艾德林", "wait": 0.3 },
      { "speaker": "阿瓦倫", "text": "（……艾德林為什麼會在意那種低賤生物的言論呢？）", "wait": 0.6, "emote": { "eldrin": "" } },
      { "speaker": "阿瓦倫", "text": "(他們說的話我甚至都懶得去聽。)", "wait": 0.3 },
      { "speaker": "阿瓦倫", "text": "……嗯。我好難過。", "wait": 0.3 },
      { "speaker": "阿瓦倫", "text": "……可以抱一下，安慰我嗎？", "wait": 0.3 },
      {
        "speaker": "",
        "text": "艾德林張開雙手，抱住了他。",
        "wait": 0.4,
        "speed": { "eldrin": 40 },
        "move": { "eldrin": [38.3, 12] },
        "face": { "eldrin": "right" }
      },
      { "speaker": "艾德林", "text": "……這樣有好一點嗎？", "wait": 0.3, "emote": { "avaren": "flower" } },
      { "speaker": "阿瓦倫", "text": "……一點點。", "wait": 0.3 },
      { "speaker": "阿瓦倫", "text": "……可能週末要一起去綠鳥咖啡廳吃飯拍照，\n才會好一點。", "wait": 0.3 },
      {
        "speaker": "艾德林",
        "text": "咦？",
        "wait": 0.3,
        "emote": { "eldrin": "question", "avaren": "" },
        "speed": { "eldrin": 60 },
        "move": { "eldrin": [37.3, 12] },
        "face": { "eldrin": "right" }
      },
      { "speaker": "阿瓦倫", "text": "……真的好難過。", "wait": 0.3 },
      { "speaker": "艾德林", "text": "好好好，我會排假日陪你去，\n所以不要難過了，好嗎？", "wait": 0.3, "emote": { "eldrin": "drop" } },
      { "speaker": "阿瓦倫", "text": "……嗯。", "wait": 0.3, "emote": { "avaren": "flower" } },
      { "speaker": "", "text": "", "wait": 0.8, "screen": "black", "screenFade": 3, "end": 3 }
    ],
    "opening": { "black": 1, "fade": 1.5 },
    "bgmVolume": 0.25,
    "vignette": 0.3
  },
  "eldrin_winter_talk": {
    "map": "map_story_cat_red",
    "title": "艾德林 · 與溫特的談話",
    "zoom": 2.6,
    "endTitle": "與溫特的談話",
    "footsteps": true,
    "cameras": { "辦公室": [39, 30.9, 2.8], "紀錄": [38.4, 31, 2.6], "門外": [41.6, 10.4, 3] },
    "portraits": { "阿瓦倫": "avaren_A", "溫特": "winter_A", "艾德林": "eldrin_A" },
    "actors": [
      { "id": "winterSit", "sprite": "winter_A", "name": "溫特", "bed": [42, 30] },
      { "id": "eldrin", "sprite": "eldrin_A", "name": "艾德林", "at": [38.3, 31.7], "dir": "right", "speed": 60 },
      { "id": "avaren", "sprite": "avaren_A", "name": "阿瓦倫", "at": [37.6, 32.5], "dir": "right", "speed": 55 }
    ],
    "beats": [
      {
        "speaker": "",
        "text": "",
        "wait": 1.6,
        "auto": 1.2,
        "camera": "辦公室",
        "caption": ["上午 10:00", "2F　部隊長辦公室"],
        "bgm": "music/基地音樂/soft-piano02.mp3",
        "bgmFadeOut": 0,
        "bgmVol": 0.22
      },
      { "speaker": "艾德林", "text": "隊長，這個……麻煩您簽一下。", "wait": 0.3 },
      { "speaker": "溫特", "text": "外出申請……監護人，艾德林。", "wait": 0.6 },
      { "speaker": "溫特", "text": "要去哪裡？", "wait": 0.3 },
      { "speaker": "艾德林", "text": "咖啡廳！那孩子昨天被人說閒話，心情很不好，\n所以想帶他出去走走……", "wait": 0.3 },
      { "speaker": "溫特", "text": "又在替他操心了。\n你自己這禮拜也排滿了任務吧，假日不好好休息嗎？", "wait": 0.3 },
      { "speaker": "艾德林", "text": "沒關係的，我也很久沒去咖啡廳了！", "wait": 0.3, "emote": { "eldrin": "flower" } },
      { "speaker": "溫特", "text": "……真拿你沒辦法。", "wait": 0.3, "emote": { "eldrin": "" } },
      { "speaker": "", "text": "溫特抬起頭，看見站在艾德林後面的阿瓦倫。", "wait": 0.6 },
      { "speaker": "溫特", "text": "……他看起來心情很好。", "wait": 0.6 },
      { "speaker": "阿瓦倫", "text": "……我非常難過。", "wait": 0.3 },
      { "speaker": "溫特", "text": "……", "wait": 0.6, "emote": { "winterSit": "drop" } },
      { "speaker": "溫特", "text": "知道了，休假就好好放鬆吧。", "wait": 0.3 },
      { "speaker": "溫特", "text": "有問題隨時回報。", "wait": 0.6 },
      { "speaker": "艾德林", "text": "謝謝隊長！", "wait": 0.3, "hop": { "eldrin": true } },
      { "speaker": "溫特", "text": "……阿瓦倫哨兵，希望你休假時也能守規矩。", "wait": 0.6 },
      { "speaker": "阿瓦倫", "text": "……我一直都做的很好。", "wait": 0.3 },
      { "speaker": "溫特", "text": "……艾德林，我有事找你，你留下來一下。", "wait": 0.8 },
      { "speaker": "溫特", "text": "阿瓦倫哨兵，你可以先出去了。", "wait": 0.3 },
      { "speaker": "阿瓦倫", "text": "……", "wait": 0.8, "face": { "avaren": "right" } },
      { "speaker": "艾德林", "text": "在外面等我一下喔，很快就好。", "wait": 0.3, "face": { "eldrin": "front" } },
      { "speaker": "阿瓦倫", "text": "……嗯。", "wait": 0.3 },
      {
        "speaker": "",
        "text": "阿瓦倫走向門口，回頭看了溫特一眼，才離開。",
        "wait": 0.3,
        "auto": 3.2,
        "face": { "eldrin": "right" },
        "speed": { "avaren": 55 },
        "move": { "avaren": [35.6, 35.3] }
      },
      { "speaker": "", "text": "", "wait": 0.6, "auto": 1.2, "face": { "avaren": "right" }, "emote": { "avaren": "anger" } },
      { "speaker": "溫特", "text": "……過來一點。", "wait": 0.6 },
      {
        "speaker": "艾德林",
        "text": "是。隊長，怎麼了嗎？",
        "wait": 0.3,
        "speed": { "eldrin": 40 },
        "move": { "eldrin": [39.1, 31.6] },
        "face": { "eldrin": "right" }
      },
      { "speaker": "溫特", "text": "我就直接問了。", "wait": 0.3 },
      { "speaker": "溫特", "text": "那孩子……再怎麼說，也是異質體。", "wait": 0.6 },
      { "speaker": "溫特", "text": "他有沒有傷過你？", "wait": 0.3 },
      { "speaker": "艾德林", "text": "怎麼會！阿瓦倫從來沒有傷害過我。", "wait": 0.3, "emote": { "eldrin": "sweat" } },
      { "speaker": "溫特", "text": "從來沒有失控過？", "wait": 0.3, "emote": { "eldrin": "" }, "bgmLevel": { "vol": 0.06, "secs": 1.5 } },
      { "speaker": "艾德林", "text": "……", "wait": 1.2 },
      { "speaker": "艾德林", "text": "……沒有。", "wait": 0.8 },
      {
        "speaker": "",
        "text": "溫特把螢幕轉向艾德林。",
        "wait": 0.8,
        "camera": "紀錄",
        "sfx": "itemReveal",
        "records": {
          "title": "收容觀察紀錄（彙整）",
          "sub": "觀察對象：阿瓦倫　負責嚮導：艾德林",
          "rows": ["第1年｜異常｜失控・收容設施毀損", "第1年｜無異常｜事件後至年底", "第2年｜無異常｜全年", "第3年｜無異常｜全年", "第4年｜無異常｜全年", "第5年｜無異常｜全年", "第6年｜無異常｜全年", "第7年｜無異常｜全年", "第8年｜無異常｜至今"]
        }
      },
      { "speaker": "溫特", "text": "我調了他的觀察紀錄。", "wait": 1.6 },
      { "speaker": "溫特", "text": "第一年出過一次大事。\n之後八年，一行異常都沒有。", "wait": 0.3 },
      { "speaker": "溫特", "text": "異質體的能量波動本來就不穩定。\n其他收容對象，每個月都會有好幾筆。", "wait": 0.3 },
      { "speaker": "溫特", "text": "……這份紀錄，乾淨得太過頭了。", "wait": 0.8 },
      { "speaker": "艾德林", "text": "……", "wait": 1.2, "emote": { "eldrin": "drop" } },
      { "speaker": "艾德林", "text": "那是那孩子努力的結果。", "wait": 0.3, "emote": { "eldrin": "" } },
      { "speaker": "艾德林", "text": "他知道，要是再出一次事，就會被帶走。\n所以他一直、一直都很努力。", "wait": 0.3 },
      { "speaker": "溫特", "text": "……", "wait": 1 },
      { "speaker": "溫特", "text": "……是嗎。", "wait": 0.3, "records": false, "camera": "辦公室", "bgmLevel": { "vol": 0.22, "secs": 2 } },
      { "speaker": "溫特", "text": "還有一件事。", "wait": 0.6 },
      { "speaker": "溫特", "text": "他黏你黏成那樣，走到哪跟到哪。", "wait": 0.3 },
      { "speaker": "溫特", "text": "如果他對你做了什麼讓你不舒服的事——\n碰你、不讓你走、不顧你的意願——", "wait": 0.3 },
      { "speaker": "溫特", "text": "一定要說出來。", "wait": 0.6 },
      { "speaker": "艾德林", "text": "部隊長……", "wait": 0.3, "emote": { "eldrin": "question" } },
      { "speaker": "溫特", "text": "不要覺得是小事，\n也不要覺得「他只是個孩子」就算了。", "wait": 0.3, "emote": { "eldrin": "" } },
      { "speaker": "溫特", "text": "……忍著不說，只會越來越糟。", "wait": 0.8 },
      { "speaker": "艾德林", "text": "……謝謝您這麼擔心我。", "wait": 0.6 },
      { "speaker": "艾德林", "text": "可是阿瓦倫不是那樣的孩子。", "wait": 0.3 },
      { "speaker": "艾德林", "text": "他只是不太會表達。\n從小到大，他身邊就只有我一個人……所以才會比較黏我。", "wait": 0.3 },
      { "speaker": "艾德林", "text": "他其實很努力了。\n最近也會跟克萊兒打招呼了喔！", "wait": 0.3, "emote": { "eldrin": "flower" } },
      { "speaker": "艾德林", "text": "那孩子很溫柔的。\n只是……很少有人願意花時間去了解他。", "wait": 0.3, "emote": { "eldrin": "" } },
      { "speaker": "溫特", "text": "……你總是這樣替他說話。", "wait": 0.8 },
      { "speaker": "艾德林", "text": "因為我是他的嚮導嘛。", "wait": 0.3, "hop": { "eldrin": true } },
      { "speaker": "溫特", "text": "……我知道了。", "wait": 0.6 },
      { "speaker": "溫特", "text": "但是你記住，不管什麼時候，\n只要覺得不對勁，馬上來找我。", "wait": 0.3 },
      { "speaker": "溫特", "text": "我會站在你這邊。", "wait": 0.6 },
      { "speaker": "艾德林", "text": "……是。謝謝部隊長。", "wait": 0.3 },
      { "speaker": "", "text": "", "wait": 0.3, "auto": 3.6, "speed": { "eldrin": 70 }, "exit": { "eldrin": [34.4, 34.2] } },
      {
        "speaker": "",
        "text": "",
        "wait": 1.2,
        "auto": 1,
        "camera": "門外",
        "caption": ["", "2F　部隊長辦公室門外"],
        "place": { "avaren": [41.1, 11.3], "eldrin": [42.5, 10.8] },
        "face": { "avaren": "front", "eldrin": "front" },
        "hide": { "eldrin": true }
      },
      {
        "speaker": "",
        "text": "",
        "wait": 0.2,
        "auto": 1.2,
        "show": { "eldrin": true },
        "speed": { "eldrin": 50 },
        "move": { "eldrin": [42.4, 11.5] },
        "face": { "eldrin": "front" }
      },
      { "speaker": "", "text": "阿瓦倫就靠在門邊的牆上。", "wait": 0.6 },
      {
        "speaker": "艾德林",
        "text": "哇！……你一直站在這裡？",
        "wait": 0.3,
        "face": { "eldrin": "left" },
        "hop": { "eldrin": true },
        "emote": { "eldrin": "sweat" }
      },
      { "speaker": "阿瓦倫", "text": "……沒有。剛到。", "wait": 0.3, "face": { "avaren": "right" }, "emote": { "eldrin": "" } },
      { "speaker": "艾德林", "text": "那就好。走吧，去咖啡廳！", "wait": 0.3, "emote": { "eldrin": "flower" } },
      { "speaker": "阿瓦倫", "text": "……嗯。", "wait": 0.3 },
      {
        "speaker": "",
        "text": "",
        "wait": 0.3,
        "auto": 3,
        "emote": { "eldrin": "" },
        "speed": { "eldrin": 60, "avaren": 60 },
        "exit": { "eldrin": [30, 11.6], "avaren": [30.5, 11.2] },
        "moveDelay": { "avaren": 0.4 }
      },
      { "speaker": "", "text": "", "wait": 0.5, "screen": "black", "screenFade": 3, "end": 3 }
    ],
    "opening": { "black": 1, "fade": 1.5 },
    "bgmVolume": 0.25,
    "vignette": 0.3
  },
  "avaren_dream13_1": {
    "map": "map_story_b4_containment",
    "title": "阿瓦倫的夢01-1",
    "zoom": 2.4,
    "subtitle": "小時候 · 收容觀察室",
    "endTitle": "阿瓦倫的夢01",
    "bgm": "music/基地音樂/snowfall-music-box.mp3",
    "bgmVolume": 0.2,
    "vignette": 0.5,
    "opening": { "black": 0.5, "fade": 1 },
    "darkness": true,
    "darkAmount": 0.6,
    "next": "avaren_dream13_2",
    "cameras": { "床邊": [6.2, 9.4, 3] },
    "portraits": { "阿瓦倫": "avarensmall_B" },
    "actors": [{ "id": "kid", "sprite": "avarensmall_B", "name": "阿瓦倫", "bed": [5, 7], "at": [5, 7] }],
    "beats": [
      { "speaker": "", "text": "", "wait": 1, "auto": 0.6, "camera": "床邊", "caption": ["深夜", "應變中心　B4・收容觀察室"], "eyes": { "kid": "closed" } },
      { "speaker": "", "text": "那陣子，阿瓦倫常常做同一個夢。", "wait": 0.8 },
      { "speaker": "", "text": "", "wait": 0.4, "screen": "black", "screenFade": 2.5, "end": 2.6 }
    ]
  },
  "avaren_dream13_2": {
    "map": "map_mxehze4d",
    "title": "阿瓦倫的夢01-2",
    "zoom": 2.6,
    "subtitle": "夢 · 湖邊的小屋",
    "endTitle": "阿瓦倫的夢01",
    "bgmVolume": 0.22,
    "vignette": 0.3,
    "opening": { "black": 0.6, "fade": 2.5 },
    "footsteps": true,
    "next": "avaren_dream13_3",
    "cameras": { "廚房": [7.6, 5.4, 2.6], "桌邊": [8.5, 6.5, 3.2], "窗": [8.3, 4.1, 3] },
    "portraits": { "艾德林": "eldrinmoonlake_A", "阿瓦倫": "avarensmall_C" },
    "actors": [
      { "id": "eldrin", "sprite": "eldrinmoonlake_A", "name": "艾德林", "at": [5.3, 6.3], "dir": "back", "speed": 45, "carryDy": -6 },
      { "id": "soup", "image": "images/bg_kitchen_night/food_01.png", "imageScale": 0.4, "name": "", "at": [7.3, 4.4], "hidden": true, "steam": true },
      { "id": "kid", "sprite": "avarensmall_C", "name": "阿瓦倫", "at": [7.2, 6.4], "dir": "left", "speed": 60 },
      {
        "id": "bowl",
        "image": "images/bg_kitchen_night/food_01.png",
        "imageScale": 0.4,
        "onTop": true,
        "name": "",
        "at": [10.3, 6.9],
        "hidden": true,
        "steam": true
      },
      { "id": "candle", "image": "images/bg_kitchen_night/bg_kitchen_candle.png", "imageScale": 1, "onTop": true, "name": "", "at": [10.3333, 7.225] }
    ],
    "beats": [
      { "speaker": "", "text": "夢裡總是在一間小屋裡。", "wait": 0.5, "camera": "廚房", "filter": "memory" },
      { "speaker": "", "text": "柴火劈啪作響。\n藥草湯的味道，飄滿了整間屋子。", "wait": 2.5 },
      {
        "speaker": "艾德林",
        "text": "阿瓦倫，趕快去坐好，晚餐煮好囉！",
        "wait": 0.3,
        "face": { "eldrin": "front" },
        "sfx": "kitchenDone",
        "loops": { "kitchenBoil": 0 },
        "show": { "soup": true }
      },
      {
        "speaker": "",
        "text": "",
        "wait": 0.2,
        "auto": 2.2,
        "hop": { "kid": true },
        "speed": { "kid": 70 },
        "sit": { "kid": [10, 5] },
        "sitFrom": { "kid": "left" },
        "emote": { "kid": "flower" }
      },
      {
        "speaker": "",
        "text": "",
        "wait": 0.2,
        "auto": 0.3,
        "emote": { "kid": "" },
        "sfx": "kitchenLid",
        "steam": { "鍋子": false },
        "stampSwap": { "tile_kitchen_stove": "" },
        "speed": { "eldrin": 45 },
        "move": { "eldrin": [7.6, 5.2] },
        "face": { "eldrin": "back" },
        "holdAt": { "eldrin": [7.6, 5.2] }
      },
      {
        "speaker": "",
        "text": "",
        "wait": 0.2,
        "auto": 0.4,
        "sfx": "kitchenPickup",
        "hide": { "soup": true },
        "carry": { "eldrin": "images/bg_kitchen_night/food_01.png" }
      },
      {
        "speaker": "",
        "text": "",
        "wait": 0.2,
        "auto": 0.3,
        "camera": "桌邊",
        "move": { "eldrin": [8.4, 7.2] },
        "via": { "eldrin": [[7.6, 6.4]] },
        "face": { "eldrin": "right" },
        "holdAt": { "eldrin": [8.55, 7.15] }
      },
      { "speaker": "艾德林", "text": "小心燙……吹一吹再喝。", "wait": 0.3, "show": { "bowl": true }, "carry": { "eldrin": "" }, "sfx": "kitchenPickup" },
      { "speaker": "", "text": "窗外是一大片森林，還有一座湖。", "wait": 0.6, "camera": "窗" },
      { "speaker": "艾德林", "text": "外面在下雪，今天就不出去了。\n我們一起在家看書吧？", "wait": 0.3, "camera": "桌邊" },
      { "speaker": "阿瓦倫", "text": "好。", "wait": 0.3, "emote": { "kid": "flower" } },
      {
        "speaker": "",
        "text": "阿瓦倫伸手，摸了摸艾德林垂下來的頭髮。",
        "wait": 0.5,
        "emote": { "kid": "" },
        "speed": { "eldrin": 40 },
        "move": { "eldrin": [9.1, 6.5] },
        "face": { "eldrin": "right" }
      },
      { "speaker": "阿瓦倫", "text": "……頭髮，變得好長了。", "wait": 0.3 },
      { "speaker": "艾德林", "text": "嗯？你想幫我綁頭髮嗎？", "wait": 0.3, "emote": { "eldrin": "question" } },
      { "speaker": "艾德林", "text": "等你吃完再給你綁～", "wait": 0.3, "emote": { "eldrin": "flower" } },
      { "speaker": "", "text": "好溫暖......好懷念。\n好像……一直都是這樣的。", "wait": 0.8, "emote": { "eldrin": "" } },
      { "speaker": "艾德林", "text": "多吃一點哦，阿瓦倫。", "wait": 0.3, "emote": { "kid": "flower" }, "loops": { "kitchenStove": 0.3 } },
      { "speaker": "", "text": "", "wait": 0.6, "screen": "black", "screenFade": 3.5, "end": 3.6, "emote": { "kid": "" } }
    ],
    "loops": { "kitchenStove": 0.7, "kitchenBoil": 0.6 },
    "steam": [{ "id": "鍋子", "at": [5.2, 4.45], "size": 1 }],
    "stampSwap": {
      "tile_kitchen_stove": "tile_kitchen_stove_cook",
      "tile_kitchen_table": "tile_kitchen_table_cup",
      "tile_kitchen_night_bg": "tile_kitchen_night_bg_snow"
    },
    "bgm": "music/基地音樂/snowfall-music-box.mp3"
  },
  "avaren_dream13_3": {
    "map": "map_story_b4_containment",
    "title": "阿瓦倫的夢01-3",
    "zoom": 2.4,
    "subtitle": "小時候 · 收容觀察室",
    "endTitle": "阿瓦倫的夢01",
    "bgm": "music/基地音樂/snowfall-music-box.mp3",
    "bgmVolume": 0.25,
    "vignette": 0.35,
    "opening": { "black": 1.2, "fade": 2.5 },
    "cameras": { "房間": [7.4, 10.2, 2.6], "鏡頭2": [7.6, 9.2, 2.8] },
    "portraits": { "艾德林": "eldrin_B", "阿瓦倫": "avarensmall_B" },
    "actors": [
      { "id": "kid", "sprite": "avarensmall_B", "name": "阿瓦倫", "bed": [5, 7], "at": [5, 7], "speed": 45 },
      { "id": "eldrin", "sprite": "eldrin_B", "name": "艾德林", "at": [7.5, 15], "dir": "back", "speed": 55, "hidden": true }
    ],
    "beats": [
      { "speaker": "", "text": "", "wait": 1.4, "auto": 0.6, "camera": "房間", "caption": ["隔天早上", "應變中心　B4・收容觀察室"], "eyes": { "kid": "closed" } },
      {
        "speaker": "",
        "text": "",
        "wait": 0.2,
        "auto": 0.3,
        "door": "lock",
        "show": { "eldrin": true },
        "speed": { "eldrin": 55 },
        "move": { "eldrin": [7.5, 13.9] },
        "straight": { "eldrin": true },
        "face": { "eldrin": "back" },
        "holdAt": { "eldrin": [7.5, 13.9] }
      },
      { "speaker": "", "text": "", "wait": 0.2, "auto": 1, "sfx": "storyBeep", "sfxVolume": 0.5, "door": "unlock", "eyes": { "kid": "half" } },
      {
        "speaker": "",
        "text": "",
        "wait": 0.2,
        "auto": 0.3,
        "move": { "eldrin": [8.4, 10] },
        "via": { "eldrin": [[7.5, 10.9]] },
        "straight": { "eldrin": true },
        "holdAt": { "eldrin": [8.1, 9.8] },
        "eyes": { "kid": "open" }
      },
      {
        "speaker": "",
        "text": "",
        "wait": 0.2,
        "auto": 0.9,
        "place": { "kid": [7, 10] },
        "face": { "eldrin": "left", "kid": "right" },
        "hop": { "kid": true }
      },
      {
        "speaker": "艾德林",
        "text": "難得你今天睡得這麼晚呢！",
        "wait": 0.3,
        "emote": { "eldrin": "flower" },
        "face": { "eldrin": "kid", "kid": "eldrin" },
        "camera": "鏡頭2"
      },
      { "speaker": "阿瓦倫", "text": "艾德林...早安。", "wait": 0.6, "emote": { "eldrin": "" } },
      { "speaker": "阿瓦倫", "text": "你的頭髮……變短了嗎？", "wait": 0.3 },
      { "speaker": "艾德林", "text": "頭髮？", "wait": 0.3, "emote": { "eldrin": "question" } },
      { "speaker": "艾德林", "text": "一直都是短的啊？\n你睡迷糊了嗎？呵呵", "wait": 0.3, "emote": { "eldrin": "flower" } },
      { "speaker": "", "text": "這裡不是那個小木屋，而是充滿單調灰色石頭的房間。", "wait": 0.8, "emote": { "eldrin": "" }, "bgmLevel": { "vol": 0.1, "secs": 2 } },
      { "speaker": "", "text": "可是那個人......是艾德林。", "wait": 0.6 },
      { "speaker": "", "text": "明明是夢……\n卻真實得不像夢。", "wait": 0.8 },
      { "speaker": "", "text": "", "wait": 0.6, "screen": "black", "screenFade": 3, "end": 3 }
    ],
    "door": [5, 10],
    "doorAuto": true,
    "doorSfx": "glassDoorSensor"
  },
  "avaren_dream14_1": {
    "map": "map_story_b4_containment",
    "title": "阿瓦倫的夢02-1",
    "zoom": 2.4,
    "subtitle": "小時候 · 收容觀察室",
    "endTitle": "阿瓦倫的夢02",
    "bgm": "music/基地音樂/snowfall-music-box.mp3",
    "bgmVolume": 0.2,
    "vignette": 0.5,
    "opening": { "black": 0.5, "fade": 1 },
    "darkness": true,
    "darkAmount": 0.6,
    "next": "avaren_dream14_2",
    "cameras": { "床邊": [6.6, 9.1, 3] },
    "portraits": { "阿瓦倫": "avarensmall_B" },
    "actors": [{ "id": "kid", "sprite": "avarensmall_B", "name": "阿瓦倫", "bed": [5, 7], "at": [5, 7] }],
    "beats": [
      { "speaker": "", "text": "", "wait": 1, "auto": 0.6, "camera": "床邊", "caption": ["深夜", "應變中心　B4・收容觀察室"], "eyes": { "kid": "closed" } },
      { "speaker": "", "text": "之後，阿瓦倫還是常常夢到那間小屋。", "wait": 0.8 },
      { "speaker": "", "text": "夢裡的自己，也一點一點長大了。", "wait": 0.8 },
      { "speaker": "", "text": "", "wait": 0.4, "screen": "black", "screenFade": 2.5, "end": 2.6 }
    ]
  },
  "avaren_dream14_2": {
    "map": "map_mxehze4d",
    "title": "阿瓦倫的夢02-2",
    "zoom": 2.6,
    "subtitle": "夢 · 湖邊的小屋",
    "endTitle": "阿瓦倫的夢02",
    "bgm": "music/基地音樂/snowfall-music-box.mp3",
    "bgmVolume": 0.22,
    "vignette": 0.3,
    "opening": { "black": 0.6, "fade": 2.5 },
    "footsteps": true,
    "next": "avaren_dream14_3",
    "cameras": { "廚房": [7.6, 5.4, 2.6], "桌邊": [8.5, 6.5, 3.2] },
    "portraits": { "阿瓦倫": "avarenmoonlake_A" },
    "actors": [
      { "id": "avaren", "sprite": "avarenmoonlake_A", "name": "阿瓦倫", "at": [5.3, 6.3], "dir": "back", "speed": 50, "carryDy": -6 },
      {
        "id": "soup",
        "image": "images/bg_kitchen_night/food_01.png",
        "imageScale": 0.4,
        "onTop": false,
        "name": "",
        "at": [7.2, 4.5],
        "hidden": true,
        "steam": true
      }
    ],
    "loops": { "kitchenStove": 0.7, "kitchenBoil": 0.6 },
    "steam": [{ "id": "鍋子", "at": [5.2, 4.45], "size": 1 }],
    "stampSwap": { "tile_kitchen_stove": "tile_kitchen_stove_cook" },
    "beats": [
      { "speaker": "", "text": "這次，站在火爐前煮湯的是自己", "wait": 0.6, "camera": "廚房", "filter": "memory" },
      { "speaker": "阿瓦倫", "text": "……", "wait": 0.6 },
      { "speaker": "阿瓦倫", "text": "……嗯，味道不錯！", "wait": 0.3 },
      {
        "speaker": "",
        "text": "",
        "wait": 0.2,
        "auto": 1.2,
        "emote": { "avaren": "" },
        "sfx": "kitchenDone",
        "loops": { "kitchenBoil": 0 },
        "steam": { "鍋子": false },
        "stampSwap": { "tile_kitchen_stove": "" },
        "show": { "soup": true }
      },
      { "speaker": "", "text": "他把湯盛進碗裡，端了出去。", "wait": 0.5, "move": { "avaren": [7.2, 5.7] }, "face": { "avaren": "back" } },
      {
        "speaker": "",
        "text": "",
        "wait": 0.2,
        "auto": 0.5,
        "sfx": "kitchenPickup",
        "hide": { "soup": true },
        "carry": { "avaren": "images/bg_kitchen_night/food_01.png" }
      },
      { "speaker": "", "text": "", "wait": 0.2, "auto": 1.2, "exit": { "avaren": [7.5, 11.8] }, "via": { "avaren": [[7.6, 7.4]] } },
      { "speaker": "", "text": "", "wait": 0.4, "screen": "black", "screenFade": 2, "end": 2.2 }
    ]
  },
  "avaren_dream14_3": {
    "map": "map_mw9k2zz2",
    "title": "阿瓦倫的夢02-3",
    "zoom": 2.6,
    "subtitle": "夢 · 湖邊的小屋",
    "endTitle": "阿瓦倫的夢02",
    "bgm": "music/基地音樂/snowfall-music-box.mp3",
    "bgmVolume": 0.22,
    "vignette": 0.35,
    "opening": { "black": 0.6, "fade": 2 },
    "footsteps": true,
    "next": "avaren_dream14_4",
    "cameras": { "大廳": [5.3, 5.1, 2.4], "櫃台": [5.9, 4.7, 3], "梳頭": [5.9, 4.6, 3.2] },
    "portraits": { "艾德林": "eldrinmoonlake_A", "阿瓦倫": "avarenmoonlake_A" },
    "actors": [
      { "id": "eldrin", "sprite": "eldrinmoonlake_A", "name": "艾德林", "at": [5.5, 4.45], "dir": "front", "speed": 40 },
      {
        "id": "avaren",
        "sprite": "avarenmoonlake_A",
        "name": "阿瓦倫",
        "at": [9, 4],
        "dir": "back",
        "speed": 50,
        "hidden": true,
        "carry": "images/bg_kitchen_night/food_01.png",
        "carryDy": -6
      },
      { "id": "potionG", "image": "images/德林小屋/Medicine_green.png", "imageScale": 0.6, "onTop": true, "name": "", "at": [2, 4.8] },
      { "id": "potionR", "image": "images/德林小屋/Medicine_red.png", "imageScale": 0.6, "onTop": true, "name": "", "at": [2.5, 5] },
      { "id": "potionY", "image": "images/德林小屋/Medicine_yellow.png", "imageScale": 0.6, "onTop": true, "name": "", "at": [7.2, 5] },
      {
        "id": "bowl",
        "image": "images/bg_kitchen_night/food_01.png",
        "imageScale": 0.4,
        "onTop": true,
        "name": "",
        "at": [4, 4.9],
        "hidden": true,
        "steam": true
      },
      { "id": "bouquet", "image": "images/德林小屋/bouquet.png", "imageScale": 0.75, "onTop": true, "name": "", "at": [4.6, 4.9], "hidden": true }
    ],
    "beats": [
      { "speaker": "", "text": "艾德林正在櫃台前調配藥水。", "wait": 0.6, "camera": "大廳", "filter": "memory" },
      {
        "speaker": "阿瓦倫",
        "text": "艾德林，湯煮好了。",
        "wait": 0.3,
        "show": { "avaren": true },
        "move": { "avaren": [4.1, 4.2] },
        "via": { "avaren": [[8.4, 4.2]] },
        "face": { "avaren": "front", "eldrin": "avaren" }
      },
      {
        "speaker": "",
        "text": "",
        "wait": 0.2,
        "auto": 0.6,
        "show": { "bowl": true },
        "carry": { "avaren": "" },
        "sfx": "kitchenPickup",
        "camera": "櫃台"
      },
      { "speaker": "艾德林", "text": "嗯？好香……晚餐已經煮好了？", "wait": 0.3 },
      { "speaker": "阿瓦倫", "text": "嗯。還有——", "wait": 0.3 },
      { "speaker": "阿瓦倫", "text": "這個給你。", "wait": 0.3, "show": { "bouquet": true }, "emote": { "eldrin": "sparkle" } },
      { "speaker": "", "text": "一束用細繩綁好的藥草花束。\n洋甘菊、薄荷、薰衣草……每一枝都挑得很漂亮。", "wait": 0.6 },
      { "speaker": "艾德林", "text": "哇……好漂亮。全部都是你自己採的？", "wait": 0.3 },
      { "speaker": "阿瓦倫", "text": "洋甘菊泡茶，晚上比較好睡。\n薄荷是……喉嚨不舒服的時候用的。", "wait": 0.3, "emote": { "eldrin": "" } },
      {
        "speaker": "艾德林",
        "text": "你現在已經對藥草很了解了呢。",
        "wait": 0.3,
        "emote": { "eldrin": "flower" },
        "place": { "bouquet": [3.4, 4.72] },
        "sfx": "kitchenPickup"
      },
      { "speaker": "阿瓦倫", "text": "湯要趁熱喝。……小心燙。", "wait": 0.3, "emote": { "eldrin": "" } },
      { "speaker": "", "text": "", "wait": 0.2, "auto": 1.2, "sfx": "kitchenEat" },
      { "speaker": "艾德林", "text": "真好喝～\n你已經比我還會煮飯了呢！", "wait": 0.3 },
      { "speaker": "阿瓦倫", "text": "艾德林...你今天已經工作很久了，今天早點休息吧？", "wait": 0.3 },
      { "speaker": "阿瓦倫", "text": "昨天晚上，燈也一直亮到很晚。", "wait": 0.3 },
      { "speaker": "艾德林", "text": "咦，被發現了？", "wait": 0.3, "emote": { "eldrin": "sweat" } },
      { "speaker": "阿瓦倫", "text": "藥水明天再做也可以。\n要記得休息。", "wait": 0.3, "emote": { "eldrin": "" } },
      { "speaker": "阿瓦倫", "text": "還有，飯要好好吃，不要一邊調藥一邊吃。", "wait": 0.3 },
      { "speaker": "艾德林", "text": "呵呵……好好好。\n怎麼輪到你來嘮叨我了呀？", "wait": 0.3, "emote": { "eldrin": "flower" } },
      { "speaker": "", "text": "阿瓦倫嘆了一口氣。\n艾德林的頭髮又亂翹了，大概是一直低著頭調藥的關係。", "wait": 0.6, "emote": { "eldrin": "" } },
      { "speaker": "阿瓦倫", "text": "……頭髮，亂掉了。別動，我幫你梳。", "wait": 0.3, "face": { "eldrin": "avaren" } },
      { "speaker": "", "text": "", "wait": 0.2, "auto": 0.3, "move": { "avaren": [4.8, 4.4] }, "face": { "avaren": "left", "eldrin": "front" } },
      { "speaker": "", "text": "阿瓦倫拿起梳子，一下一下，慢慢梳開艾德林的長髮。\n艾德林手上的藥瓶，也慢慢停了下來。", "wait": 0.6, "camera": "梳頭" },
      { "speaker": "艾德林", "text": "……阿瓦倫，你真的長大了呢。", "wait": 0.3 },
      { "speaker": "艾德林", "text": "會煮飯、會打獵，\n連哪些藥草有用都分得出來了。", "wait": 0.3 },
      { "speaker": "艾德林", "text": "我真為你感到驕傲。", "wait": 0.3, "emote": { "eldrin": "flower" } },
      { "speaker": "阿瓦倫", "text": "……那些都是你教的。", "wait": 0.3, "emote": { "eldrin": "" } },
      { "speaker": "艾德林", "text": "想當初你剛來的時候，才這麼小一個……\n現在健健康康的長大了，真好～", "wait": 0.3 },
      { "speaker": "艾德林", "text": "你還記得小時候，你總是喜歡送我一些奇怪的東西嗎？", "wait": 0.3 },
      { "speaker": "阿瓦倫", "text": "……哪有。", "wait": 0.3 },
      { "speaker": "艾德林", "text": "有阿。圓圓的石頭、撿來的羽毛，\n還有一隻……已經不會動的甲蟲。", "wait": 0.3 },
      { "speaker": "阿瓦倫", "text": "那、那是很漂亮的甲蟲。", "wait": 0.3, "emote": { "avaren": "sweat" } },
      { "speaker": "艾德林", "text": "呵呵，我知道。所以那些我都好好收進抽屜裡了～", "wait": 0.3, "emote": { "avaren": "" } },
      { "speaker": "阿瓦倫", "text": "……還留著？", "wait": 0.3, "emote": { "avaren": "question" } },
      { "speaker": "艾德林", "text": "當然，那是你送我的寶物不是嗎？", "wait": 0.3, "emote": { "avaren": "" } },
      { "speaker": "", "text": "兩個人都笑了出來。", "wait": 0.6, "emote": { "avaren": "flower", "eldrin": "flower" } },
      { "speaker": "阿瓦倫", "text": "……好了。", "wait": 0.3, "emote": { "avaren": "", "eldrin": "" } },
      { "speaker": "艾德林", "text": "綁得真漂亮。", "wait": 0.3, "emote": { "eldrin": "sparkle" } },
      { "speaker": "艾德林", "text": "對了，春天到了呢。\n湖邊的白藥花，應該快開了吧。", "wait": 0.3, "emote": { "eldrin": "" } },
      { "speaker": "艾德林", "text": "我們明天去湖邊野餐吧～", "wait": 0.3 },
      { "speaker": "阿瓦倫", "text": "……嗯。約好了。", "wait": 0.3, "emote": { "avaren": "flower" } },
      { "speaker": "", "text": "好溫暖。\n要是能一直這樣就好了。", "wait": 0.8, "emote": { "avaren": "" } },
      { "speaker": "艾德林", "text": "咳、咳……咳咳。", "wait": 0.3, "cough": { "eldrin": 4 }, "bgmLevel": { "vol": 0.1, "secs": 1.5 } },
      { "speaker": "阿瓦倫", "text": "……艾德林？", "wait": 0.3, "emote": { "avaren": "drop" } },
      { "speaker": "艾德林", "text": "沒事沒事，只是喉嚨有點癢。\n不用擔心。", "wait": 0.3, "face": { "eldrin": "right" }, "bgmLevel": { "vol": 0.22, "secs": 2 } },
      { "speaker": "艾德林", "text": "……剛好，有你採的薄荷呢。\n煮成溫暖的薄荷茶一起喝吧～", "wait": 0.3, "emote": { "avaren": "", "eldrin": "flower" } },
      { "speaker": "", "text": "", "wait": 0.6, "screen": "black", "screenFade": 3.5, "end": 3.6, "emote": { "eldrin": "" } }
    ]
  },
  "avaren_dream14_4": {
    "map": "map_story_b4_containment",
    "title": "阿瓦倫的夢02-4",
    "zoom": 2.6,
    "subtitle": "一年後 · 收容觀察室",
    "endTitle": "阿瓦倫的夢02",
    "bgm": "music/基地音樂/snowfall-music-box.mp3",
    "bgmVolume": 0.25,
    "vignette": 0.35,
    "opening": { "black": 1.2, "fade": 2.5 },
    "cameras": { "書桌": [7.6, 8.4, 2.8], "書桌左": [6.9, 8.2, 3.2] },
    "portraits": { "艾德林": "eldrin_B", "阿瓦倫": "avarensmall_B" },
    "actors": [
      { "id": "kid", "sprite": "avarensmall_B", "name": "阿瓦倫", "at": [6, 8.2], "speed": 45 },
      { "id": "eldrin", "sprite": "eldrin_B", "name": "艾德林", "at": [7, 8.2], "speed": 45 }
    ],
    "door": [5, 10],
    "doorAuto": true,
    "doorSfx": "glassDoorSensor",
    "beats": [
      {
        "speaker": "",
        "text": "",
        "wait": 1.4,
        "auto": 0.6,
        "camera": "書桌",
        "caption": ["一年後", "應變中心　B4・收容觀察室"],
        "sit": { "eldrin": [7, 7], "kid": [6, 7] }
      },
      { "speaker": "", "text": "待在收容觀察室一年了。", "wait": 0.8 },
      { "speaker": "", "text": "阿瓦倫會寫的字越來越多，\n也學會中文、算數，還會自己把房間收好。", "wait": 0.8 },
      { "speaker": "艾德林", "text": "這個字唸什麼？", "wait": 0.3 },
      { "speaker": "阿瓦倫", "text": "……湖。", "wait": 0.3 },
      { "speaker": "艾德林", "text": "答對了！好厲害喔。", "wait": 0.3, "emote": { "eldrin": "flower" } },
      { "speaker": "阿瓦倫", "text": "……湖邊，會開很多白藥花。", "wait": 0.5, "emote": { "eldrin": "" } },
      { "speaker": "艾德林", "text": "嗯？書上沒有寫這句呀？", "wait": 0.3, "emote": { "eldrin": "question" } },
      { "speaker": "艾德林", "text": "咳、咳……", "wait": 0.3, "emote": { "eldrin": "" }, "cough": { "eldrin": 2 } },
      { "speaker": "阿瓦倫", "text": "……艾德林？", "wait": 0.3, "face": { "kid": "right" } },
      { "speaker": "阿瓦倫", "text": "……生病了？", "wait": 0.3, "emote": { "kid": "drop" } },
      { "speaker": "艾德林", "text": "不用擔心，只是小感冒而已。", "wait": 0.3, "emote": { "kid": "" }, "face": { "eldrin": "kid" } },
      { "speaker": "艾德林", "text": "吃個藥、睡一覺就好了。", "wait": 0.3, "emote": { "eldrin": "flower" } },
      { "speaker": "阿瓦倫", "text": "……真的？", "wait": 0.3, "emote": { "eldrin": "" } },
      { "speaker": "艾德林", "text": "真的。你這孩子，怎麼比我還緊張。", "wait": 0.3, "emote": { "eldrin": "flower" } },
      { "speaker": "", "text": "「不用擔心。」\n夢裡的艾德林，也是這麼說的。", "wait": 0.8, "emote": { "eldrin": "" }, "bgmLevel": { "vol": 0.1, "secs": 2 } },
      { "speaker": "", "text": "這真的……只是夢嗎？", "wait": 0.8 },
      { "speaker": "", "text": "", "wait": 0.6, "screen": "black", "screenFade": 3, "end": 3 }
    ]
  },
  "avaren_dream03_1": {
    "map": "map_story_b4_containment",
    "title": "阿瓦倫的夢03-1",
    "zoom": 2.4,
    "subtitle": "小時候 · 收容觀察室",
    "endTitle": "阿瓦倫的夢03",
    "bgm": "music/基地音樂/snowfall-music-box.mp3",
    "bgmVolume": 0.18,
    "vignette": 0.55,
    "opening": {
      "black": 0.5,
      "fade": 1
    },
    "darkness": true,
    "darkAmount": 0.65,
    "next": "avaren_dream03_2",
    "cameras": {
      "床邊": [
        6.2,
        9.4,
        3
      ]
    },
    "portraits": {
      "阿瓦倫": "avarensmall_B"
    },
    "actors": [
      {
        "id": "kid",
        "sprite": "avarensmall_B",
        "name": "阿瓦倫",
        "bed": [
          5,
          7
        ],
        "at": [
          5,
          7
        ]
      }
    ],
    "beats": [
      {
        "speaker": "",
        "text": "",
        "wait": 1,
        "auto": 0.6,
        "camera": "床邊",
        "caption": [
          "深夜",
          "應變中心　B4・收容觀察室"
        ],
        "eyes": {
          "kid": "closed"
        },
        "emote": {
          "kid": "beads"
        }
      },
      {
        "speaker": "",
        "text": "那天晚上的夢，不一樣了。",
        "wait": 0.8
      },
      {
        "speaker": "",
        "text": "",
        "wait": 0.4,
        "screen": "black",
        "screenFade": 2.5,
        "end": 2.6
      }
    ]
  },
  "avaren_dream03_2": {
    "map": "map_mw9kzq1e",
    "title": "阿瓦倫的夢03-2",
    "zoom": 2.6,
    "subtitle": "夢 · 湖邊的小屋",
    "endTitle": "阿瓦倫的夢03",
    "bgm": "music/基地音樂/snowfall-music-box.mp3",
    "bgmVolume": 0.18,
    "vignette": 0.5,
    "opening": { "black": 0.8, "fade": 2.5 },
    "footsteps": true,
    "darkness": true,
    "darkAmount": 0.45,
    "darkColor": "#1a1024",
    "lights": [[5.9, 2, 3.2, "#ffc77a", 0.45], [7.3, 5.2, 3.5, "#ffc77a", 0.3]],
    "next": "avaren_dream03_3",
    "cameras": { "房間": [5.4, 5, 2.4], "床邊": [6.6, 5, 3.2], "窗": [5.4, 2.4, 3] },
    "portraits": { "艾德林": "eldrinmoonlake_A", "阿瓦倫": "avarenmoonlake_A" },
    "actors": [
      { "id": "eldrin", "sprite": "eldrinmoonlake_A", "name": "艾德林", "bed": [6, 4], "at": [6, 4] },
      {
        "id": "avaren",
        "sprite": "avarenmoonlake_A",
        "name": "阿瓦倫",
        "at": [2.9, 8.8],
        "dir": "back",
        "speed": 42,
        "hidden": true,
        "carry": "images/bg_kitchen_night/food_01.png",
        "carryDy": -6
      },
      { "id": "medG", "image": "images/德林小屋/Medicine_green.png", "imageScale": 0.6, "onTop": true, "name": "", "at": [6.3, 2.5] },
      { "id": "medR", "image": "images/德林小屋/Medicine_red.png", "imageScale": 0.6, "onTop": true, "name": "", "at": [4.7, 2.6] },
      { "id": "medY", "image": "images/德林小屋/Medicine_yellow.png", "imageScale": 0.6, "onTop": true, "name": "", "at": [8.9, 4.3] }
    ],
    "beats": [
      { "speaker": "", "text": "冬天又來了。\n艾德林已經很久沒有下床了。", "wait": 0.8, "camera": "房間", "filter": "memory", "eyes": { "eldrin": "closed" } },
      {
        "speaker": "阿瓦倫",
        "text": "艾德林，藥熬好了。",
        "wait": 0.3,
        "show": { "avaren": true },
        "move": { "avaren": [5.8, 6.4] },
        "via": { "avaren": [[3.1, 6.7]] },
        "face": { "avaren": "right" }
      },
      { "speaker": "艾德林", "text": "……謝謝你，阿瓦倫。", "wait": 0.3, "camera": "床邊", "eyes": { "eldrin": "half" } },
      { "speaker": "", "text": "阿瓦倫扶著艾德林，一口一口餵他把藥喝完。", "wait": 0.6, "sfx": "kitchenEat" },
      { "speaker": "艾德林", "text": "咳、咳……咳咳。", "wait": 0.3, "cough": { "eldrin": 4 }, "carry": { "avaren": "" }, "emote": { "avaren": "drop" } },
      { "speaker": "艾德林", "text": "……我沒事的，別露出那種表情嘛。", "wait": 0.3, "emote": { "avaren": "" } },
      { "speaker": "阿瓦倫", "text": "為什麼……\n你做的藥，明明治好了那麼多人。", "wait": 0.3 },
      { "speaker": "阿瓦倫", "text": "但是你自己卻......", "wait": 0.3 },
      { "speaker": "艾德林", "text": "我的體質比較特別嘛......可以排斥毒物、咒物。\n但現在似乎有點失控了......連自己的身體都在排斥了。", "wait": 0.3 },
      { "speaker": "阿瓦倫", "text": "那我去找別的藥。\n森林裡、湖的另一邊……一定還有。", "wait": 0.3 },
      { "speaker": "艾德林", "text": "阿瓦倫。", "wait": 0.4 },
      { "speaker": "", "text": "艾德林從被子裡伸出手。\n阿瓦倫連忙握住。", "wait": 0.6 },
      { "speaker": "阿瓦倫", "text": "……手好冷。", "wait": 0.3 },
      { "speaker": "艾德林", "text": "呵……你的手好溫暖。", "wait": 0.3 },
      { "speaker": "艾德林", "text": "不是你的錯喔。\n這跟你的詛咒，一點關係都沒有。", "wait": 0.3 },
      { "speaker": "阿瓦倫", "text": "我......我只會為你帶來麻煩，什麼事都做不到......。", "wait": 0.3 },
      { "speaker": "艾德林", "text": "才不是什麼都做不到。\n你煮的湯、你採的藥草……每一樣都讓我好開心。", "wait": 0.3 },
      { "speaker": "艾德林", "text": "……對不起啊。\n湖邊的野餐，今年去不成了。", "wait": 0.3 },
      { "speaker": "阿瓦倫", "text": "明年去。\n等你好了，明年一定去。", "wait": 0.3 },
      { "speaker": "艾德林", "text": "……嗯。約好了。", "wait": 0.3 },
      { "speaker": "", "text": "艾德林笑著說好。\n可是他沒有看著阿瓦倫的眼睛。", "wait": 0.8, "eyes": { "eldrin": "closed" }, "bgmLevel": { "vol": 0.08, "secs": 2 } },
      { "speaker": "", "text": "窗外的雪，一直沒有停。", "wait": 0.8, "camera": "窗" },
      { "speaker": "", "text": "", "wait": 0.6, "auto": 0.6, "screen": "black", "screenFade": 3.5 },
      { "speaker": "", "text": "", "wait": 0.3, "auto": 3, "spell": "Memoriae evanescant sicut nubes in vento," },
      { "speaker": "", "text": "", "wait": 0.2, "auto": 3, "spell": "noctis umbrae tegant dolorem tuum," },
      { "speaker": "", "text": "", "wait": 0.2, "auto": 3.4, "spell": "oblivio te amplectatur sicut somnus.", "bgmLevel": { "vol": 0.03, "secs": 3 } },
      { "speaker": "", "text": "", "wait": 1.6, "end": 2.4 }
    ],
    "stampSwap": { "tile_delin_bg_room_night": "tile_delin_bg_room_night_snow" }
  },
  "avaren_dream03_3": {
    "map": "map_story_b4_containment",
    "title": "阿瓦倫的夢03-3",
    "zoom": 2.4,
    "subtitle": "小時候 · 收容觀察室",
    "endTitle": "阿瓦倫的夢03",
    "bgm": "music/基地音樂/snowfall-music-box.mp3",
    "bgmVolume": 0.22,
    "vignette": 0.35,
    "opening": {
      "black": 1.2,
      "fade": 2.5
    },
    "cameras": {
      "房間": [
        7.4,
        10.2,
        2.6
      ],
      "鏡頭2": [
        7.6,
        9.2,
        2.8
      ]
    },
    "portraits": {
      "艾德林": "eldrin_B",
      "阿瓦倫": "avarensmall_B"
    },
    "actors": [
      {
        "id": "kid",
        "sprite": "avarensmall_B",
        "name": "阿瓦倫",
        "at": [
          6.3,
          8.4
        ],
        "dir": "front",
        "speed": 70
      },
      {
        "id": "eldrin",
        "sprite": "eldrin_B",
        "name": "艾德林",
        "at": [
          7.5,
          15
        ],
        "dir": "back",
        "speed": 55,
        "hidden": true
      }
    ],
    "door": [
      5,
      10
    ],
    "doorAuto": true,
    "doorSfx": "glassDoorSensor",
    "beats": [
      {
        "speaker": "",
        "text": "",
        "wait": 1.4,
        "auto": 0.6,
        "camera": "房間",
        "caption": [
          "隔天早上",
          "應變中心　B4・收容觀察室"
        ]
      },
      {
        "speaker": "",
        "text": "",
        "wait": 0.2,
        "auto": 0.3,
        "door": "lock",
        "show": {
          "eldrin": true
        },
        "speed": {
          "eldrin": 55
        },
        "move": {
          "eldrin": [
            7.5,
            13.9
          ]
        },
        "straight": {
          "eldrin": true
        },
        "face": {
          "eldrin": "back"
        },
        "holdAt": {
          "eldrin": [
            7.5,
            13.9
          ]
        }
      },
      {
        "speaker": "",
        "text": "",
        "wait": 0.2,
        "auto": 1,
        "sfx": "storyBeep",
        "sfxVolume": 0.5,
        "door": "unlock",
        "face": {
          "kid": "front"
        }
      },
      {
        "speaker": "",
        "text": "",
        "wait": 0.2,
        "auto": 0.3,
        "move": {
          "eldrin": [
            8.2,
            9.9
          ]
        },
        "via": {
          "eldrin": [
            [
              7.5,
              10.9
            ]
          ]
        },
        "straight": {
          "eldrin": true
        },
        "holdAt": {
          "eldrin": [
            8.1,
            9.95
          ]
        }
      },
      {
        "speaker": "艾德林",
        "text": "早安～今天起得好早喔。",
        "wait": 0.3,
        "face": {
          "eldrin": "kid"
        },
        "emote": {
          "eldrin": "flower"
        }
      },
      {
        "speaker": "",
        "text": "",
        "wait": 0.2,
        "auto": 0.8,
        "emote": {
          "eldrin": ""
        },
        "move": {
          "kid": [
            7.25,
            9.95
          ]
        },
        "face": {
          "kid": "right"
        },
        "camera": "鏡頭2"
      },
      {
        "speaker": "艾德林",
        "text": "哇，怎麼了？",
        "wait": 0.3,
        "emote": {
          "eldrin": "question"
        },
        "face": {
          "eldrin": "left"
        }
      },
      {
        "speaker": "阿瓦倫",
        "text": "……是暖的。",
        "wait": 0.4,
        "emote": {
          "eldrin": ""
        }
      },
      {
        "speaker": "艾德林",
        "text": "嗯？",
        "wait": 0.3,
        "emote": {
          "eldrin": "question"
        }
      },
      {
        "speaker": "阿瓦倫",
        "text": "……手。是暖的。",
        "wait": 0.4,
        "emote": {
          "eldrin": ""
        }
      },
      {
        "speaker": "艾德林",
        "text": "……做惡夢了嗎？",
        "wait": 0.3
      },
      {
        "speaker": "艾德林",
        "text": "沒事喔，你看，我的感冒已經好了。",
        "wait": 0.3,
        "emote": {
          "eldrin": "flower"
        }
      },
      {
        "speaker": "",
        "text": "是暖的。\n……太好了。",
        "wait": 0.8,
        "emote": {
          "eldrin": ""
        }
      },
      {
        "speaker": "",
        "text": "可是——夢裡的那個人，後來怎麼了？",
        "wait": 0.8,
        "bgmLevel": {
          "vol": 0.1,
          "secs": 2
        }
      },
      {
        "speaker": "",
        "text": "……想不起來。\n明明是很重要的事，卻怎麼樣都想不起來。",
        "wait": 0.8
      },
      {
        "speaker": "",
        "text": "",
        "wait": 0.6,
        "screen": "black",
        "screenFade": 3,
        "end": 3
      }
    ]
  },
  "avaren_dream04_1": {
    "map": "map_story_b3_avaren_room",
    "title": "阿瓦倫的夢04-1",
    "zoom": 2.8,
    "subtitle": "現在 · 阿瓦倫的房間",
    "endTitle": "阿瓦倫的夢04",
    "bgm": "music/基地音樂/snowfall-music-box.mp3",
    "bgmVolume": 0.15,
    "vignette": 0.6,
    "opening": {
      "black": 0.5,
      "fade": 1.2
    },
    "darkness": true,
    "darkAmount": 0.7,
    "next": "avaren_dream04_2",
    "cameras": {
      "床邊": [
        3.2,
        3.6,
        3.2
      ]
    },
    "portraits": {
      "阿瓦倫": "avaren_B"
    },
    "actors": [
      {
        "id": "avaren",
        "sprite": "avaren_B",
        "name": "阿瓦倫",
        "bed": [
          3,
          2
        ],
        "at": [
          3,
          2
        ]
      }
    ],
    "beats": [
      {
        "speaker": "",
        "text": "",
        "wait": 1,
        "auto": 0.6,
        "camera": "床邊",
        "caption": [
          "深夜",
          "應變中心　B3・阿瓦倫的房間"
        ],
        "eyes": {
          "avaren": "closed"
        },
        "emote": {
          "avaren": "beads"
        }
      },
      {
        "speaker": "",
        "text": "這次的夢裡，沒有那間溫暖的小屋了。",
        "wait": 0.8
      },
      {
        "speaker": "",
        "text": "",
        "wait": 0.4,
        "screen": "black",
        "screenFade": 2.5,
        "end": 2.6
      }
    ]
  },
  "avaren_dream04_2": {
    "map": "map_mw9kzq1e",
    "stampSwap": {
      "tile_delin_bg_room_night": "tile_delin_bg_room_night_snow"
    },
    "title": "阿瓦倫的夢04-2",
    "zoom": 2.6,
    "subtitle": "夢 · 湖邊的小屋",
    "endTitle": "阿瓦倫的夢04",
    "bgm": "music/基地音樂/snowfall-music-box.mp3",
    "bgmVolume": 0.12,
    "vignette": 0.65,
    "opening": {
      "black": 1,
      "fade": 2.5
    },
    "footsteps": true,
    "darkness": true,
    "darkAmount": 0.6,
    "darkColor": "#15141c",
    "lights": [
      [
        5.9,
        2.0,
        2.6,
        "#b9c4d6",
        0.25
      ]
    ],
    "next": "avaren_dream04_3",
    "cameras": {
      "房間": [
        5.4,
        5.0,
        2.4
      ],
      "床邊": [
        6.4,
        5.0,
        3.1
      ],
      "書桌": [
        5.9,
        3.2,
        3.2
      ]
    },
    "portraits": {
      "阿瓦倫": "avarenmoonlake_A"
    },
    "actors": [
      {
        "id": "avaren",
        "sprite": "avarenmoonlake_A",
        "name": "阿瓦倫",
        "at": [
          5.75,
          5.5
        ],
        "dir": "right",
        "speed": 34
      },
      {
        "id": "medG",
        "image": "images/德林小屋/Medicine_green.png",
        "imageScale": 0.6,
        "onTop": true,
        "name": "",
        "at": [
          8.3,
          3.55
        ]
      },
      {
        "id": "medR",
        "image": "images/德林小屋/Medicine_red.png",
        "imageScale": 0.6,
        "onTop": true,
        "name": "",
        "at": [
          8.65,
          3.5
        ]
      },
      {
        "id": "medY",
        "image": "images/德林小屋/Medicine_yellow.png",
        "imageScale": 0.6,
        "onTop": true,
        "name": "",
        "at": [
          8.95,
          3.6
        ]
      }
    ],
    "beats": [
      {
        "speaker": "",
        "text": "那個冬天結束的時候，\n艾德林沒有醒過來。",
        "wait": 1,
        "camera": "床邊",
        "filter": "memory"
      },
      {
        "speaker": "",
        "text": "床上還留著他的味道。\n藥水瓶，一瓶也沒有少。",
        "wait": 0.8
      },
      {
        "speaker": "阿瓦倫",
        "text": "……",
        "wait": 0.6
      },
      {
        "speaker": "",
        "text": "",
        "wait": 0.1,
        "auto": 0.2,
        "screen": "black",
        "screenFade": 0.5,
        "screenFree": true,
        "shake": 3
      },
      {
        "speaker": "",
        "text": "",
        "wait": 0.1,
        "auto": 0.4,
        "screen": "clear",
        "screenFade": 0.7,
        "screenFree": true
      },
      {
        "speaker": "",
        "text": "喘不過氣。\n眼前一陣一陣地發黑。",
        "wait": 0.6,
        "screen": "black",
        "screenFade": 0.6,
        "screenFree": true,
        "shake": 2
      },
      {
        "speaker": "阿瓦倫",
        "text": "……艾德林。",
        "wait": 0.4,
        "screen": "clear",
        "screenFade": 1
      },
      {
        "speaker": "",
        "text": "他想起那個人叫他名字的聲音——\n「阿瓦倫，＿＿＿＿＿」",
        "wait": 0.8
      },
      {
        "speaker": "阿瓦倫",
        "text": "……？",
        "wait": 0.4,
        "emote": {
          "avaren": "question"
        }
      },
      {
        "speaker": "",
        "text": "想不起來。\n明明每天都聽到的聲音，卻想不起來了。",
        "wait": 0.8,
        "emote": {
          "avaren": ""
        }
      },
      {
        "speaker": "阿瓦倫",
        "text": "不要……",
        "wait": 0.4,
        "emote": {
          "avaren": "drop"
        }
      },
      {
        "speaker": "阿瓦倫",
        "text": "不要……不要不要不要。\n為什麼……我連你的聲音都要忘記了？",
        "wait": 0.3,
        "shake": 2
      },
      {
        "speaker": "",
        "text": "一天一天，那個人的臉、聲音、笑起來的樣子，\n都像被雪蓋住一樣，慢慢變淡。",
        "wait": 0.8,
        "emote": {
          "avaren": ""
        },
        "camera": "房間"
      },
      {
        "speaker": "",
        "text": "在全部忘光之前——\n他翻遍了整間小屋。",
        "wait": 0.6,
        "move": {
          "avaren": [
            6.55,
            3.5
          ]
        },
        "face": {
          "avaren": "back"
        }
      },
      {
        "speaker": "",
        "text": "然後，在書桌最深的抽屜裡，\n他找到了那本筆記。",
        "wait": 0.6,
        "camera": "書桌"
      },
      {
        "speaker": "阿瓦倫",
        "text": "我知道……\n你偷偷藏起來的這個東西……",
        "wait": 0.5
      },
      {
        "speaker": "阿瓦倫",
        "text": "……對不起。",
        "wait": 0.4
      },
      {
        "speaker": "阿瓦倫",
        "text": "這次，我不聽你的了。",
        "wait": 0.4,
        "bgmLevel": {
          "vol": 0.05,
          "secs": 2
        }
      },
      {
        "speaker": "",
        "text": "",
        "wait": 0.6,
        "screen": "black",
        "screenFade": 3,
        "end": 3.1
      }
    ]
  },
  "avaren_dream04_3": {
    "map": "map_mw7lxuj5",
    "title": "阿瓦倫的夢04-3",
    "zoom": 2.6,
    "subtitle": "夢 · 月湖",
    "endTitle": "阿瓦倫的夢04",
    "bgm": "music/基地音樂/snowfall-music-box.mp3",
    "bgmVolume": 0.1,
    "vignette": 0.6,
    "footsteps": true,
    "opening": {
      "black": 1,
      "fade": 2.5
    },
    "darkness": true,
    "darkAmount": 0.55,
    "darkColor": "#0b1222",
    "lights": [
      [
        16.5,
        43.0,
        5.5,
        "#9dffb4",
        0.22
      ]
    ],
    "shimmer": [
      {
        "at": [
          8.5,
          41,
          15,
          6.5
        ],
        "color": "#a8dcff"
      }
    ],
    "hideStamps": [
      "tile_forest_time_circle"
    ],
    "next": "avaren_dream04_4",
    "cameras": {
      "湖邊": [
        16.4,
        41.6,
        2.6
      ],
      "妖精": [
        16.45,
        42.3,
        3.1
      ]
    },
    "portraits": {
      "阿瓦倫": "avarenmoonlake_A",
      "妖精": ""
    },
    "actors": [
      {
        "id": "avaren",
        "sprite": "avarenmoonlake_A",
        "name": "阿瓦倫",
        "at": [
          16.3,
          37.4
        ],
        "dir": "front",
        "speed": 30
      },
      {
        "id": "fairy",
        "image": "images/德林小屋/Fairy_green.png",
        "imageScale": 1.1,
        "onTop": true,
        "float": 2,
        "fly8": [
          2.4,
          0.9,
          9
        ],
        "name": "妖精",
        "at": [
          16.5,
          43.2
        ],
        "hidden": true
      }
    ],
    "beats": [
      {
        "speaker": "",
        "text": "他來到了湖邊。\n那個說好了，卻一次也沒有去成的地方。",
        "wait": 0.8,
        "camera": "湖邊",
        "filter": "memory",
        "move": {
          "avaren": [
            16.3,
            41.4
          ]
        },
        "face": {
          "avaren": "front"
        }
      },
      {
        "speaker": "",
        "text": "湖面亮起了微光。",
        "wait": 0.6,
        "show": {
          "fairy": true
        },
        "sfx": "storyBeep",
        "sfxVolume": 0.2,
        "camera": "妖精"
      },
      {
        "speaker": "妖精",
        "text": "……好濃的詛咒的味道。",
        "wait": 0.4
      },
      {
        "speaker": "妖精",
        "text": "你在找什麼呢，被詛咒的孩子？",
        "wait": 0.3
      },
      {
        "speaker": "阿瓦倫",
        "text": "……我想見他。",
        "wait": 0.4
      },
      {
        "speaker": "阿瓦倫",
        "text": "不管用什麼方法。",
        "wait": 0.3
      },
      {
        "speaker": "妖精",
        "text": "呵呵……可以喔。",
        "wait": 0.3
      },
      {
        "speaker": "妖精",
        "text": "你手上那個魔法，加上我的力量——\n就能越過時間，去到他還活著的地方。",
        "wait": 0.3
      },
      {
        "speaker": "妖精",
        "text": "不過，代價是有的。",
        "wait": 0.4
      },
      {
        "speaker": "妖精",
        "text": "把那個魔法給我。\n然後——把「你」也給我。",
        "wait": 0.4
      },
      {
        "speaker": "妖精",
        "text": "你的詛咒之力，我很想要。",
        "wait": 0.3
      },
      {
        "speaker": "妖精",
        "text": "這麼做的話，你就再也不能當人類了。\n你會跟詛咒融在一起，變成別的東西，永遠存在下去。",
        "wait": 0.3
      },
      {
        "speaker": "妖精",
        "text": "也正因為這樣，你才能跨越時間。",
        "wait": 0.3
      },
      {
        "speaker": "妖精",
        "text": "怎麼樣？",
        "wait": 0.4
      },
      {
        "speaker": "阿瓦倫",
        "text": "……",
        "wait": 0.6
      },
      {
        "speaker": "",
        "text": "艾德林從來不希望他付出任何代價。\n他知道。",
        "wait": 0.8
      },
      {
        "speaker": "阿瓦倫",
        "text": "……好。",
        "wait": 0.4
      },
      {
        "speaker": "阿瓦倫",
        "text": "這次，換我去找你。",
        "wait": 0.4,
        "bgmLevel": {
          "vol": 0.03,
          "secs": 2.5
        }
      },
      {
        "speaker": "",
        "text": "",
        "wait": 0.4,
        "screen": "black",
        "screenFade": 2.5,
        "shake": 3,
        "end": 2.6
      }
    ]
  },
  "avaren_dream04_4": {
    "map": "map_mw7lxuj5",
    "title": "阿瓦倫的夢04-4",
    "zoom": 2.6,
    "subtitle": "夢 · ？？？",
    "endTitle": "阿瓦倫的夢04",
    "opening": {
      "black": 0.5,
      "fade": 0.1
    },
    "next": "avaren_dream04_5",
    "cameras": {
      "湖": [
        16.4,
        41.6,
        2.6
      ]
    },
    "portraits": {},
    "actors": [],
    "beats": [
      {
        "speaker": "",
        "text": "",
        "wait": 1.8,
        "auto": 0.2,
        "camera": "湖",
        "screen": "black",
        "screenFade": 0.1,
        "drift": true,
        "loops": {
          "storyClockTick": 0.04
        },
        "circle": "images/德林小屋/time_circle_drift.png"
      },
      {
        "speaker": "",
        "text": "",
        "wait": 0.3,
        "auto": 2.6,
        "spell": "Tempus ligo, animam ligo;"
      },
      {
        "speaker": "",
        "text": "",
        "wait": 0.2,
        "auto": 2.4,
        "spell": "omne pretium solvo,"
      },
      {
        "speaker": "",
        "text": "",
        "wait": 0.2,
        "auto": 3,
        "spell": "iusiurandum iterum conveniendi facio,"
      },
      {
        "speaker": "",
        "text": "",
        "wait": 0.2,
        "auto": 3.4,
        "spell": "ut te ad me reducam."
      },
      {
        "speaker": "",
        "text": "好痛。\n好黑。",
        "wait": 1,
        "loops": {
          "storyClockTick": 0.07
        }
      },
      {
        "speaker": "",
        "text": "他在很深、很深的黑暗裡漂著。",
        "wait": 0.8,
        "loops": {
          "storyClockTick": 0.1
        }
      },
      {
        "speaker": "",
        "text": "湖的樣子，忘記了。",
        "wait": 0.8,
        "loops": {
          "storyClockTick": 0.14
        }
      },
      {
        "speaker": "",
        "text": "小屋的樣子，也忘記了。",
        "wait": 0.8,
        "loops": {
          "storyClockTick": 0.18
        }
      },
      {
        "speaker": "",
        "text": "那個人的名字——",
        "wait": 0.8,
        "loops": {
          "storyClockTick": 0.23
        }
      },
      {
        "speaker": "",
        "text": "……",
        "wait": 1,
        "loops": {
          "storyClockTick": 0.28
        }
      },
      {
        "speaker": "",
        "text": "什麼都，想不起來了。",
        "wait": 0.8,
        "loops": {
          "storyClockTick": 0.34
        }
      },
      {
        "speaker": "",
        "text": "只有一件事。",
        "wait": 1,
        "loops": {
          "storyClockTick": 0.4
        }
      },
      {
        "speaker": "",
        "text": "……我有一個，很想見的人。",
        "wait": 1.2,
        "loops": {
          "storyClockTick": 0.48
        }
      },
      {
        "speaker": "",
        "text": "",
        "wait": 0.3,
        "sfx": "timeRewind",
        "sfxVolume": 0.9,
        "shake": 3,
        "loops": {
          "storyClockTick": 0
        },
        "drift": false,
        "circle": "",
        "end": 3.4
      }
    ]
  },
  "avaren_dream04_5": {
    "map": "map_story_b3_avaren_room",
    "title": "阿瓦倫的夢04-5",
    "zoom": 2.8,
    "subtitle": "現在 · 阿瓦倫的房間",
    "endTitle": "阿瓦倫的夢04",
    "vignette": 0.4,
    "opening": {
      "black": 1.5,
      "fade": 1.5
    },
    "next": "avaren_dream04_6",
    "cameras": {
      "床邊": [
        3.6,
        4.2,
        3
      ],
      "房間": [
        4.8,
        5.2,
        2.6
      ]
    },
    "portraits": {
      "阿瓦倫": "avaren_B"
    },
    "actors": [
      {
        "id": "avaren",
        "sprite": "avaren_B",
        "name": "阿瓦倫",
        "bed": [
          3,
          2
        ],
        "at": [
          3,
          2
        ],
        "speed": 120
      }
    ],
    "beats": [
      {
        "speaker": "",
        "text": "",
        "wait": 1,
        "auto": 0.5,
        "camera": "床邊",
        "caption": [
          "早上",
          "應變中心　B3・阿瓦倫的房間"
        ],
        "eyes": {
          "avaren": "closed"
        }
      },
      {
        "speaker": "阿瓦倫",
        "text": "——！",
        "wait": 0.3,
        "eyes": {
          "avaren": "open"
        },
        "shake": 4,
        "emote": {
          "avaren": "beads"
        }
      },
      {
        "speaker": "阿瓦倫",
        "text": "……哈、……哈……",
        "wait": 0.4
      },
      {
        "speaker": "阿瓦倫",
        "text": "……艾德林。",
        "wait": 0.4,
        "emote": {
          "avaren": ""
        }
      },
      {
        "speaker": "",
        "text": "",
        "wait": 0.2,
        "auto": 0.2,
        "place": {
          "avaren": [
            4.3,
            3.6
          ]
        },
        "face": {
          "avaren": "front"
        },
        "camera": "房間"
      },
      {
        "speaker": "",
        "text": "",
        "wait": 0.1,
        "auto": 0.1,
        "exit": {
          "avaren": [
            5.5,
            9.4
          ]
        },
        "via": {
          "avaren": [
            [
              5.5,
              6.5
            ]
          ]
        }
      },
      {
        "speaker": "",
        "text": "",
        "wait": 0.9,
        "screen": "black",
        "screenFade": 0.8,
        "end": 1
      }
    ]
  },
  "avaren_dream04_6": {
    "map": "map_story_2f_guide_office",
    "title": "阿瓦倫的夢04-6",
    "zoom": 2.6,
    "subtitle": "現在 · 嚮導辦公室",
    "endTitle": "阿瓦倫的夢04",
    "bgm": "music/基地音樂/snowfall-music-box.mp3",
    "bgmVolume": 0.15,
    "vignette": 0.3,
    "opening": {
      "black": 0.8,
      "fade": 1.2
    },
    "cameras": {
      "辦公室": [
        8.4,
        6.8,
        2.4
      ],
      "兩人": [
        6.7,
        5.9,
        3.2
      ],
      "八卦": [
        10.4,
        6.5,
        3
      ]
    },
    "portraits": {
      "艾德林": "eldrin_B",
      "阿瓦倫": "avaren_B",
      "克萊兒": "claire_A",
      "穆恩": "muomn_A"
    },
    "actors": [
      {
        "id": "eldrin",
        "sprite": "eldrin_B",
        "name": "艾德林",
        "at": [
          7.6,
          5.6
        ],
        "dir": "front",
        "speed": 50
      },
      {
        "id": "claire",
        "sprite": "claire_A",
        "name": "克萊兒",
        "at": [
          11.6,
          5.6
        ],
        "dir": "front"
      },
      {
        "id": "muomn",
        "sprite": "muomn_A",
        "name": "穆恩",
        "at": [
          11.6,
          7.6
        ],
        "dir": "front"
      },
      {
        "id": "avaren",
        "sprite": "avaren_B",
        "name": "阿瓦倫",
        "at": [
          4.5,
          10.8
        ],
        "dir": "back",
        "speed": 110,
        "hidden": true
      }
    ],
    "beats": [
      {
        "speaker": "",
        "text": "",
        "wait": 1,
        "auto": 0.4,
        "camera": "辦公室",
        "caption": [
          "同一時間",
          "應變中心　2F・嚮導辦公室"
        ],
        "sit": {
          "eldrin": [
            7,
            5
          ],
          "claire": [
            11,
            5
          ],
          "muomn": [
            11,
            7
          ]
        }
      },
      {
        "speaker": "",
        "text": "",
        "wait": 0.1,
        "auto": 0.2,
        "show": {
          "avaren": true
        },
        "move": {
          "avaren": [
            5.2,
            7.6
          ]
        },
        "via": {
          "avaren": [
            [
              4.5,
              9.2
            ]
          ]
        },
        "shake": 2
      },
      {
        "speaker": "克萊兒",
        "text": "哇！嚇、嚇死我了……",
        "wait": 0.3,
        "emote": {
          "claire": "sweat"
        },
        "face": {
          "avaren": "right"
        }
      },
      {
        "speaker": "阿瓦倫",
        "text": "……艾德林。",
        "wait": 0.3,
        "emote": {
          "claire": ""
        }
      },
      {
        "speaker": "艾德林",
        "text": "阿瓦倫？早安，怎麼跑得這麼急——",
        "wait": 0.3,
        "emote": {
          "eldrin": "question"
        }
      },
      {
        "speaker": "",
        "text": "",
        "wait": 0.1,
        "auto": 0.2,
        "move": {
          "avaren": [
            6.15,
            5.7
          ]
        },
        "face": {
          "avaren": "right"
        },
        "holdAt": {
          "avaren": [
            6.15,
            5.7
          ]
        },
        "emote": {
          "eldrin": ""
        },
        "camera": "兩人"
      },
      {
        "speaker": "阿瓦倫",
        "text": "……走。去醫院。",
        "wait": 0.3,
        "place": {
          "eldrin": [
            6.95,
            5.75
          ]
        },
        "face": {
          "eldrin": "left"
        }
      },
      {
        "speaker": "艾德林",
        "text": "咦？醫院？等、等一下——",
        "wait": 0.3,
        "emote": {
          "eldrin": "sweat"
        }
      },
      {
        "speaker": "阿瓦倫",
        "text": "現在就去。要檢查……全部都要檢查。",
        "wait": 0.3
      },
      {
        "speaker": "艾德林",
        "text": "阿瓦倫，你先冷靜一點。",
        "wait": 0.3,
        "emote": {
          "eldrin": ""
        }
      },
      {
        "speaker": "阿瓦倫",
        "text": "……不能等。等就來不及了。",
        "wait": 0.3
      },
      {
        "speaker": "",
        "text": "艾德林伸出雙手，捧住了阿瓦倫的臉。",
        "wait": 0.6
      },
      {
        "speaker": "艾德林",
        "text": "阿瓦倫。看著我。",
        "wait": 0.4
      },
      {
        "speaker": "艾德林",
        "text": "深呼吸。……對，慢慢來。",
        "wait": 0.4
      },
      {
        "speaker": "艾德林",
        "text": "你好好看看我。\n我氣色很好、沒有發燒，也沒有咳嗽。",
        "wait": 0.3
      },
      {
        "speaker": "艾德林",
        "text": "上個月的體檢報告，一個紅字都沒有喔。\n薩冷醫生還說我比你們哨兵還健康呢。",
        "wait": 0.3,
        "emote": {
          "eldrin": "flower"
        }
      },
      {
        "speaker": "艾德林",
        "text": "我沒有生病。\n……阿瓦倫，你怎麼了？",
        "wait": 0.3,
        "emote": {
          "eldrin": ""
        }
      },
      {
        "speaker": "阿瓦倫",
        "text": "……",
        "wait": 0.5
      },
      {
        "speaker": "",
        "text": "這裡不是那個下著雪的小屋。",
        "wait": 0.8
      },
      {
        "speaker": "",
        "text": "艾德林在這裡。\n健健康康的，在這裡。",
        "wait": 0.8
      },
      {
        "speaker": "",
        "text": "阿瓦倫低下頭，把額頭靠在艾德林的肩膀上。",
        "wait": 0.6,
        "move": {
          "avaren": [
            6.4,
            5.72
          ]
        }
      },
      {
        "speaker": "阿瓦倫",
        "text": "……手。",
        "wait": 0.4
      },
      {
        "speaker": "艾德林",
        "text": "手？",
        "wait": 0.3,
        "emote": {
          "eldrin": "question"
        }
      },
      {
        "speaker": "阿瓦倫",
        "text": "……是暖的。",
        "wait": 0.4,
        "emote": {
          "eldrin": ""
        }
      },
      {
        "speaker": "艾德林",
        "text": "……當然是暖的啊。你這孩子，到底做了什麼夢。",
        "wait": 0.3
      },
      {
        "speaker": "",
        "text": "心跳慢慢平靜下來了。\n可是胸口那股冰冷的不安，怎麼樣都散不掉。",
        "wait": 0.8
      },
      {
        "speaker": "",
        "text": "——這次，一定。",
        "wait": 1
      },
      {
        "speaker": "克萊兒",
        "text": "（小聲）……穆恩學姊，你有看到嗎？",
        "wait": 0.4,
        "camera": "八卦"
      },
      {
        "speaker": "穆恩",
        "text": "（小聲）……有。一大早就這麼熱烈。",
        "wait": 0.3
      },
      {
        "speaker": "克萊兒",
        "text": "一進來就抓手，還說要立刻帶去醫院……",
        "wait": 0.3
      },
      {
        "speaker": "穆恩",
        "text": "然後把頭靠在肩膀上。",
        "wait": 0.3
      },
      {
        "speaker": "克萊兒",
        "text": "那兩個人……果然有什麼吧？",
        "wait": 0.3,
        "emote": {
          "claire": "sparkle"
        }
      },
      {
        "speaker": "穆恩",
        "text": "我什麼都沒看到喔。\n……今天的文書已經多到看不見桌面了，我沒空看。",
        "wait": 0.3,
        "emote": {
          "claire": ""
        }
      },
      {
        "speaker": "克萊兒",
        "text": "學姊，你剛剛明明看得超專心的！",
        "wait": 0.3
      },
      {
        "speaker": "艾德林",
        "text": "……你們兩個，我都聽到了喔。",
        "wait": 0.4,
        "face": {
          "eldrin": "right"
        },
        "emote": {
          "eldrin": "flower"
        }
      },
      {
        "speaker": "",
        "text": "",
        "wait": 0.2,
        "auto": 1,
        "emote": {
          "claire": "sweat",
          "muomn": "sweat",
          "eldrin": ""
        }
      },
      {
        "speaker": "",
        "text": "",
        "wait": 0.4,
        "screen": "black",
        "screenFade": 2.5,
        "end": 2.6
      }
    ]
  }
};
