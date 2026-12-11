/* 可以查看的海報、告示（js/posters.js）——用「🔍 查看編輯器」（查看編輯器.html）編輯
   素材 id → title＝視窗標題、text＝說明文字（\n＝換行）、art＝原始海報的大圖（查看時從畫面中間滑上來；沒寫就不顯示）。
   走到海報前面按空白鍵 查看，會跳出放大的海報圖和這段文字。
   想讓別的素材也能看，在查看編輯器按「＋ 新增可查看的物件」挑物件圖就好（或照格式加一行；素材 id 在地圖編輯器的素材資訊裡看得到）。
   who: 'winter'＝改成溫特說話（對話框左邊是溫特頭像，內文就是溫特說的話）；maps＝只在這幾張地圖可以查看（地圖 id），不寫＝擺這個物件圖的地圖都能看。 */
const POSTERS = {
  tile_new_decor_poster: { title: '宣導海報', text: '「尊重彼此，拒絕騷擾。」\n應變中心到處都貼著這張海報，聽說是溫特部隊長親自印、親自一張一張貼上去的。', art: 'images/posters/anti-harassment-poster-art.png' },
  tile_eoc_distance_poster: { title: '安全距離海報', text: '「請與他人保持 1.5 公尺安全距離。」\n溫特親自製作的文宣海報，用色之大膽驚艷了應變中心的所有隊員。', art: 'images/posters/winter-ugly-poster-art.jpg' },
  tile_eoc_no_entry_poster: { title: '禁止進入', text: '「哨兵與狗不得進入。」\n……好吧球球可以進來。', art: 'images/posters/no-entry-poster-art.png' },
  tile_hq_poster: { title: '好乖', text: '聽說放在機器上，機器就會乖乖，這實在太迷信了。' },
  tile_station_hall_lightbox: { title: '大廳告示燈箱', text: '台北車站大廳的告示燈箱。燈管有點接觸不良，一閃一閃的。' },
  tile_mrt_info_board_map: { title: '路線圖', text: '捷運路線圖。有幾站的名字被人用麥克筆塗掉了。' },
  tile_mrt_info_board_notice: { title: '公告', text: '「本站因不明原因暫停營運，造成不便，敬請見諒。」' },
  tile_mrt_poster_moon_lake: { title: '月之湖', text: '苦艾與甘露的前傳RPG遊戲，記得要來玩玩看喔！' },
  tile_mrt_poster_moonlight: { title: '月光', text: '旅遊宣傳海報。「在月光下，和重要的人一起。」' },
  tile_hq_corkboard: { title: '軟木公告欄', text: '公告欄上釘滿了值班表和便條紙，最上面那張寫著「記得補充急救包」。' },
  tile_restaurant_waste_sorting_station: { title: '餐盤回收區', text: '用餐完畢記得要把餐盤拿來這裡回收。' },
  tile_restaurant_storage_cabinet: { title: '冰箱', text: '裡面有很多食材，不可以偷吃。' },
  tile_restaurant_party_dish_fried_chicken: { title: '鹽酥雞', text: '即使受重傷也要吃得香噴噴鹽酥雞', who: 'winter', maps: ['map_mvnjr2ze'] },
  tile_counseling_load_monitor: { title: '負荷監視器', text: '數字一直往上跳……那時候我只能看著。', who: 'winter', maps: ['map_mvnjr2ze'] },
  tile_mxj41cxx: { title: '紅色藥瓶', text: '紅色的藥。不知道是誰留下來的，還是別亂吃比較好。', who: 'winter', maps: ['map_mvnjr2ze'] },
  tile_mxj4a4ys: { title: '遺忘法陣', text: '有些事情忘掉會比較輕鬆。\n……但我不想忘。', who: 'winter', maps: ['map_mvnjr2ze'] },
  tile_eoc_mug: { title: '馬克杯', text: '杯子還是溫的。剛剛還有人在這裡喝東西嗎？', who: 'winter', maps: ['map_mvnjr2ze'] },
  tile_eoc_book_stack: { title: '書堆', text: '堆得這麼高，到底有沒有人在看。', who: 'winter', maps: ['map_mvnjr2ze'] },
  tile_mxj42rs7: { title: '花束', text: '一束花。是要送給誰的呢？', who: 'winter', maps: ['map_mvnjr2ze'] },
  tile_mxj4pbyo: { title: '指虎', text: '我的指虎。怎麼會在這裡？', who: 'winter', maps: ['map_mvnjr2ze'] },
  tile_kitchen_food_01: { title: '一碗濃湯', text: '一碗濃湯，聞起來很香。\n吃飽了才有力氣繼續走。', who: 'winter', maps: ['map_mvnjr2ze'] },
  tile_mxj58zei: { title: '呱呱', text: '呱呱。……你也被困在這裡了嗎？', who: 'winter', maps: ['map_mvnjr2ze'] },
  tile_eoc_binder_row: { title: '檔案夾', text: '一整排報告。每一份都是有人寫到半夜的成果。', who: 'winter', maps: ['map_mvnjr2ze'] },
  tile_mwg0mky6: { title: '杯架', text: '每個人的杯子都放在這裡，一個都不能少。', who: 'winter', maps: ['map_mvnjr2ze'] },
  tile_mxj36yc0: { title: '遺物', text: '有人留下來的東西。好好收著吧。', who: 'winter', maps: ['map_mvnjr2ze'] },
};
