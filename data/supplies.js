/* 商店賣的東西（溫特的個人補給）
   ・補給（kind: 'medical'）：use 'hp' 恢復 HP、use 'sp' 恢復 SP（精神能量）；restore＝恢復多少。戰鬥中按 1～0 快速使用（下方快捷欄）。
   ・零食（'snack'）、飲料（'drink'）：不會恢復 HP／SP，用來送禮給角色（data/gifts.js），之後也能帶去出勤當補給。
   ・buff＝出勤補給效果（在「出勤配置」幫隊員帶上，出勤時吃掉，效果維持到回基地；js/sortie-supply.js）
     atk 攻擊、spd 攻速、def 防禦、hp 生命上限、calm 負荷累積減少（嚮導：疏導量增加）；.05 = 5%
   ・圖片放在 images/道具/ */
const SUPPLIES = [
  // ---- 補給 ----
  // 醫療包（medkit）11-29 已經跟急救包合併、拿掉了：舊存檔、地圖上擺的、物資箱裡的醫療包都會自動變成急救包（js/save.js 的 OLD_ITEM_IDS）
  { id:'almond-water', name:'杏仁水', kind:'medical', use:'sp', restore:30, price:65, file:'杏仁水.png', desc:'溫溫的杏仁水，喝了心情會平靜下來。' },
  // 工具箱：基地的便利商店買得到，後室的置物櫃、彈藥箱也撿得到（機率在 data/equipment.js 的 ITEM_DROPS）；修理效果在 data/equipment.js 的 TOOLBOX
  { id:'toolbox', name:'工具箱', kind:'medical', act:'toolbox', price:50, image:'images/裝備/toolbox.png', effect:'🔧 附近建築 HP +30%', desc:'裝滿扳手、螺絲和膠帶的工具箱。走到受損的建築旁邊按 R 修理，身邊 1.5 格內的營地和你蓋的建築，各修好 30% 的 HP。營地 HP 已經滿了的話改成加固：營地 HP 上限 +450，最多到 5000；營地只受小傷時，修完多出來的修理量也會拿來加固。被打壞（HP 歸零）的修不回來，地雷不算。用掉一個。' },
  // ---- 後室道具（special：基地的商店不賣，只在後室的店買得到、或在後室撿到）----
  //   act：在背包按「使用」或快捷鍵時做什麼（firstaid 急救包、adrenaline 腎上腺素）；note：背包裡的使用說明
  { id:'thermos', name:'杏仁水保溫杯', kind:'medical', use:'sp', restore:70, price:95, special:true, image:'images/裝備/almond-water-thermos.png', desc:'一整杯溫熱的杏仁水，能恢復大量 SP。' },
  // 急救包：後室的店和基地的便利商店都買得到（所以沒有 special）
  { id:'firstaid', name:'急救包', kind:'medical', act:'firstaid', price:50, image:'images/裝備/first-aid-kit.png', effect:'⛑️ 範圍 HP +25', desc:'站著包紮 1.5 秒，溫特身邊 2.5 格內受傷的人（溫特自己也算）每人補 25 HP。按快捷鍵或在背包按「使用」；走到受傷的隊員旁邊按 F 也可以。救不回已經倒下的隊員（要用異質急救包）。一次用掉一個。' },
  { id:'anomaly-firstaid', name:'異質急救包', kind:'medical', act:'firstaid', price:150, special:true, image:'images/裝備/first-aid-kit02.png', effect:'✚ 救回倒下的隊友', desc:'能把已經失去戰鬥能力的隊員救回來，救回來時 HP 是 30%。走到倒下的隊員旁邊按 F，或在背包按「使用」救最近的那位。只能在置物櫃裡找到。用掉一個。' },
  { id:'adrenaline', name:'腎上腺素', kind:'medical', act:'adrenaline', price:80, special:true, image:'images/裝備/adrenaline-injector.png', effect:'💉 加速', desc:'注射後一段時間內跑得更快，藥效退了會短暫變慢。用掉一個。' },
  { id:'graffiti', name:'塗鴉筆', kind:'medical', act:'graffiti', price:15, special:true, image:'images/塗鴉筆/pen-black.png', effect:'🖍️ 畫記號', desc:'在牆上、地板或物品上畫一個記號（可以選紅、藍、黑），會一直留在那裡。畫一個用掉一支。' },
  { id:'charm', name:'順順宮平安符', kind:'medical', price:100, special:true, image:'images/裝備/lucky-charm.png', effect:'🧧 擋一次咬', note:'帶在身上就有效：被 Smiler 咬的時候自動用掉，擋下那一次。', desc:'順順宮求來的平安符。在黑暗中被 Smiler 咬的時候，會替你擋下一次（擋完就用掉了）。' },
  // 眼藥水：黑幕變淡一段時間（看得清地圖），但暗處還是暗處，微笑者照樣會咬；數值在 data/equipment.js 的 EYE_DROPS
  { id:'eye-drops', name:'眼藥水', kind:'medical', act:'eyedrops', price:120, special:true, file:'眼藥水.png', effect:'👁️ 看清黑暗 3 分鐘', note:'點了之後 3 分鐘內黑暗變淡，看得清楚地圖；站在暗處一樣會被微笑者咬。', desc:'清涼的眼藥水，點下去眼睛一亮，黑漆漆的地方也看得出輪廓了。' },
  // ---- 怪物掉的食物（act 'food'：馬上吃掉，不用包紮；吃法、buff 在 food 欄，掉落、火烤在 js/food.js）----
  //   food：hp／sp 恢復多少；buff＝{ kind, val, dur }（kind 見 js/food.js 的 FOOD_BUFFS：guard 減傷、rate 射速、speed 移速）；sick＝生吃有幾成機率鬧肚子
  //   cookTo：放在地上碰到火（火海、燃燒彈、希奧妮的火焰、爆炸）會烤成哪一個
  { id:'banana', name:'香蕉', kind:'medical', act:'food', price:10, special:true, image:'images/monster/golden-banana-king/banana.png', cookTo:'grilled-banana',
    food:{ hp:12, buff:{ kind:'speed', val:.10, dur:15 } }, effect:'❤ HP +12　💨 移速 +10%', desc:'打倒金蕉王掉下來的香蕉，金黃飽滿。吃下去恢復一點 HP，15 秒內跑得快一點。放在地上用火烤，會變成烤香蕉。' },
  { id:'grilled-banana', name:'烤香蕉', kind:'medical', act:'food', price:20, special:true, file:'烤香蕉.png',
    food:{ hp:20, buff:{ kind:'speed', val:.18, dur:20 } }, effect:'❤ HP +20　💨 移速 +18%', desc:'皮烤得焦黑、裡面又軟又甜的香蕉。吃下去恢復 HP，20 秒內跑得更快。' },
  { id:'milkfish-belly', name:'虱目魚肚', kind:'medical', act:'food', price:15, special:true, file:'虱目魚肚.png', cookTo:'grilled-milkfish-belly',
    food:{ hp:8, sick:.35 }, effect:'❤ HP +8　🤢 可能鬧肚子', desc:'打倒虱目魚小子掉下來的魚肚，還是生的。直接吃只恢復一點 HP，而且有機會鬧肚子（一陣子走不快）。放在地上用火烤，會變成烤虱目魚肚。' },
  { id:'grilled-milkfish-belly', name:'烤虱目魚肚', kind:'medical', act:'food', price:40, special:true, file:'烤虱目魚肚-金黃版.png',
    food:{ hp:25, buff:{ kind:'guard', val:.20, dur:25 } }, effect:'❤ HP +25　🛡️ 減傷 20%', desc:'烤得金黃、滴著魚油的虱目魚肚。吃下去恢復不少 HP，25 秒內受到的傷害減少 20%。' },
  { id:'sashimi', name:'生魚片', kind:'medical', act:'food', price:12, special:true, file:'生魚片.png', cookTo:'grilled-fish-slice',
    food:{ hp:5, sp:10 }, effect:'❤ HP +5　✦ SP +10', desc:'小虱目魚小子和魚頭君掉下來的生魚片，清爽冰涼。吃下去恢復一點 HP 和 SP。放在地上用火烤，會變成烤魚片。' },
  { id:'grilled-fish-slice', name:'烤魚片', kind:'medical', act:'food', price:30, special:true, file:'烤魚片-金黃版.png',
    food:{ hp:12, buff:{ kind:'rate', val:.20, dur:60 } }, effect:'❤ HP +12　⚡ 射速 +20%', desc:'烤得香脆的魚片。吃下去恢復 HP，60 秒內開槍更快（射速 +20%）。' },
  { id:'loofah', name:'絲瓜', kind:'medical', act:'food', price:12, special:true, file:'絲瓜.png', cookTo:'grilled-loofah',
    food:{ hp:3, sp:8 }, effect:'❤ HP +3　✦ SP +8', desc:'打倒絲瓜小姐掉下來的絲瓜，水分很多、清清涼涼的。吃下去恢復一點 HP 和 SP。放在地上用火烤，會變成烤絲瓜。' },
  { id:'grilled-loofah', name:'烤絲瓜', kind:'medical', act:'food', price:30, special:true, file:'烤絲瓜.png',
    food:{ hp:8, sp:15 }, effect:'❤ HP +8　✦ SP +15', desc:'烤到軟嫩、湯汁滿滿的絲瓜。吃下去恢復一點 HP 和 SP。' },
  // 森林的雞下的蛋、鳥巢裡撿到的蛋（js/chickens.js；雞多久下一次蛋、巢多久長回來在 data/chickens.js）
  //   groundSize：放在地上畫多大（像素；沒寫＝js/ground-items.js 的 GROUND_ITEMS.size）。蛋比較小，畫小一點
  { id:'egg', name:'雞蛋', kind:'medical', act:'food', price:8, special:true, image:'images/森林/egg.png', cookTo:'roasted-egg', groundSize:16,
    food:{ hp:6, sp:4, sick:.25 }, effect:'❤ HP +6　✦ SP +4　🤢 可能鬧肚子', desc:'森林裡的雞生的蛋，還溫溫的。直接生吃只恢復一點 HP 和 SP，而且有機會鬧肚子（一陣子走不快）。放在地上用火烤，會變成烤雞蛋。' },
  { id:'roasted-egg', name:'烤雞蛋', kind:'medical', act:'food', price:20, special:true, image:'images/森林/egg_roasted.png', groundSize:16,
    food:{ hp:15, sp:8, buff:{ kind:'guard', val:.10, dur:30 } }, effect:'❤ HP +15　✦ SP +8　🛡️ 減傷 10%', desc:'用火烤得香噴噴的雞蛋，剝開還冒著熱氣。吃下去恢復 HP 和 SP，30 秒內受到的傷害減少 10%。' },
  // ---- 零食 ----
  { id:'little-noodles', name:'小學麵', kind:'snack', price:18, buff:{ atk:.06 }, file:'小學麵.png' },
  { id:'cadina', name:'卡迪這', kind:'snack', price:25, buff:{ atk:.08 }, file:'卡迪這.png' },
  { id:'corn-snack', name:'可喜果', kind:'snack', price:22, buff:{ spd:.08 }, file:'可喜果.png' },
  { id:'kuai-kuai', name:'好乖', kind:'snack', price:20, buff:{ calm:.08 }, file:'乖乖.png' },
  { id:'oyster-omelet', name:'阿子煎', kind:'snack', price:30, buff:{ hp:.1 }, file:'阿子煎.png' },
  { id:'fish-snack', name:'南海鱈魚香絲', kind:'snack', price:28, buff:{ def:.06 }, file:'南海鱈魚香絲.png' },
  { id:'cream-puff', name:'美美小泡芙', kind:'snack', price:25, buff:{ hp:.08 }, file:'美美小泡芙.png' },
  { id:'spicy-snack', name:'真有味', kind:'snack', price:34, buff:{ atk:.1 }, file:'真有味.png' },
  { id:'shrimp-snack', name:'蝦未生', kind:'snack', price:28, buff:{ spd:.1 }, file:'蝦未生.png' },
  { id:'cola', name:'口客', kind:'snack', price:20, buff:{ spd:.06 }, file:'口客.png' },
  // ---- 飲料 ----
  { id:'water', name:'少喝水', kind:'drink', price:16, buff:{ calm:.06 }, file:'少喝水.png' },
  { id:'papaya-milk', name:'木瓜牛奶', kind:'drink', price:30, buff:{ hp:.1 }, file:'木瓜牛奶.png' },
  { id:'tea', name:'玉茶元', kind:'drink', price:24, buff:{ calm:.1 }, file:'玉茶元.png' },
  { id:'sarsaparilla', name:'白松沙士', kind:'drink', price:26, buff:{ spd:.08 }, file:'白松沙士.png' },
  { id:'tea-collection', name:'吃冰室茶集', kind:'drink', price:34, buff:{ calm:.16 }, file:'吃冰室茶集.png' },
  { id:'asparagus-juice', name:'聿聿蘆筍汁', kind:'drink', price:40, buff:{ def:.1 }, file:'聿聿蘆筍汁.png' },
  { id:'vegetable-juice', name:'波蜜果菜汁', kind:'drink', price:38, buff:{ hp:.16 }, file:'波蜜果菜汁.png' },
  { id:'pure-tea', name:'純喫茶', kind:'drink', price:30, buff:{ calm:.12 }, file:'純喫茶.png' },
  { id:'milk-tea', name:'MY香奶茶', kind:'drink', price:32, buff:{ atk:.1 }, file:'麥香奶茶.png' },
  { id:'tomato-soda', name:'番茄西打', kind:'drink', price:36, buff:{ atk:.12 }, file:'番茄西打.png' },
].map(item => ({ ...item, image: item.image || 'images/道具/' + item.file }));

// ---- 出勤補給（js/sortie-supply.js）----
// 12-04 改成每人只能帶 1 樣（slots: 1），所以上面零食飲料的 buff 都加倍了（以前 3 格可以疊）
// stack：如果之後又開放多格，同一種效果疊加時第 2 個以後打折用的（現在只有 1 格，用不到）
const SORTIE_RULES = { slots: 1, loveMul: 1.5, stack: [1, .6, .3] };   // 每人帶幾格；帶到他「最愛」的東西效果 ×1.5
const SORTIE_BUFF_KINDS = {
  atk:  { name: '攻擊',     icon: '⚔️' },
  spd:  { name: '攻速',     icon: '⚡' },
  def:  { name: '防禦',     icon: '🛡️' },
  hp:   { name: '生命上限', icon: '❤️' },
  calm: { name: '負荷累積', icon: '🍃', minus: true },   // 顯示成「−8%」；嚮導改成疏導量 +8%
};
