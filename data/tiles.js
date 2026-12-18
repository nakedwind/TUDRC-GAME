/* ===== 素材庫：三個地圖編輯器共用的磚塊／素材 =====
   在任一個編輯器「⋯ 更多 → ＋ 加入磚塊」加的素材，三邊都能用；地圖本身依分類分開存
   （戰鬥地圖 data/maps.js、基地地圖 data/base-maps.js、劇情地圖 data/story-maps.js）。
   整段貼回 data/tiles.js 覆蓋即可。 */
const SHARED_TILES = [
  {
    "id": "tile_mr4ct8od",
    "name": "Back-room-floor-01",
    "role": "floor",
    "file": "images/background/Back-room-floor-01.png",
    "w": 3,
    "h": 1
  },
  {
    "id": "tile_mr4cyc49",
    "name": "Back-room-floor-02",
    "role": "floor",
    "file": "images/background/Back-room-floor-02.png",
    "w": 3,
    "h": 1
  },
  {
    "id": "tile_mr4cyq54",
    "name": "Back-room-Pillar",
    "role": "floor",
    "file": "images/background/Back-room-Pillar.png",
    "w": 1,
    "h": 4
  },
  {
    "id": "tile_mr4cyu5g",
    "name": "Back-room-Pillar-02",
    "role": "floor",
    "file": "images/background/Back-room-Pillar-02.png",
    "w": 1,
    "h": 3
  },
  {
    "id": "tile_mr4cyy36",
    "name": "Back-room-wall",
    "role": "floor",
    "file": "images/background/Back-room-wall.png",
    "w": 1,
    "h": 3
  },
  {
    "id": "tile_mr4czvpx",
    "name": "Back-room-wall-02",
    "role": "floor",
    "file": "images/background/Back-room-wall-02.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_mr4ja2cb",
    "name": "roadblocks",
    "role": "floor",
    "file": "images/item-obstacle/04roadblocks.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_mu4yyr9r",
    "name": "box02",
    "role": "floor",
    "file": "images/item-decorate/box02.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_mu4yzgcg",
    "name": "box01",
    "role": "floor",
    "file": "images/item-decorate/box01.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_mu4z0uc9",
    "name": "gasstove",
    "role": "floor",
    "file": "images/item-decorate/gasstove.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_decor_emptybox",
    "name": "空箱",
    "role": "floor",
    "file": "images/item-decorate/emptybox.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_decor_foldingchair",
    "name": "折疊椅",
    "role": "floor",
    "file": "images/item-decorate/Foldingchair.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_decor_gasstove02",
    "name": "爐具 2",
    "role": "floor",
    "file": "images/item-decorate/gasstove02.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_decor_medicalkit",
    "name": "醫療箱",
    "attach": true,
    "role": "floor",
    "file": "images/item-decorate/Medicalkit.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_decor_waterboxes",
    "name": "水箱",
    "role": "floor",
    "file": "images/scene-props/Waterboxes.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_obstacle_wirecloth_h",
    "name": "鐵絲網（橫）",
    "role": "floor",
    "file": "images/item-obstacle/01-wirecloth.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_obstacle_wirecloth_v",
    "name": "鐵絲網（直）",
    "role": "floor",
    "file": "images/item-obstacle/01-wirecloth-vertical.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_obstacle_redroadblocks_h",
    "name": "紅色路障（橫）",
    "role": "floor",
    "file": "images/item-obstacle/02-redroadblocks.png",
    "w": 2,
    "h": 1
  },
  {
    "id": "tile_obstacle_redroadblocks_v",
    "name": "紅色路障（直）",
    "role": "floor",
    "file": "images/item-obstacle/02-redroadblocks-vertical.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_obstacle_wirefence_h",
    "name": "鐵圍籬（橫）",
    "role": "floor",
    "file": "images/item-obstacle/03-wirefence.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_obstacle_wirefence_v",
    "name": "鐵圍籬（直）",
    "role": "floor",
    "file": "images/item-obstacle/03wire-fence-vertical.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_obstacle_roadblocks_v",
    "name": "路障（直）",
    "role": "floor",
    "file": "images/item-obstacle/04-roadblocks - vertical.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_obstacle_barricades_h",
    "name": "拒馬（橫）",
    "role": "floor",
    "file": "images/item-obstacle/05-barricades.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_obstacle_barricades_v",
    "name": "拒馬（直）",
    "role": "floor",
    "file": "images/item-obstacle/05-barricades-vertical.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_obstacle_barricades02",
    "name": "拒馬 2",
    "role": "floor",
    "file": "images/item-obstacle/05-barricades02.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_obstacle_searchlight_h",
    "name": "探照燈（橫）",
    "role": "floor",
    "file": "images/item-obstacle/06-searchlight.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_obstacle_searchlight_v",
    "name": "探照燈（直）",
    "role": "floor",
    "file": "images/item-obstacle/06-searchlight-vertical.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_obstacle_camping_lights",
    "name": "露營燈",
    "attach": true,
    "role": "floor",
    "file": "images/item-obstacle/07-Camping lights.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_new_bg_floor",
    "name": "車站地磚",
    "role": "floor",
    "file": "images/background/station-floor.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_new_bg_wall_front_edge",
    "name": "牆面前緣",
    "attach": true,
    "role": "floor",
    "file": "images/background/station-wall-front-edge.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_new_bg_wall_corner",
    "name": "牆面轉角",
    "role": "floor",
    "file": "images/background/station-wall-corner.png",
    "w": 1,
    "h": 3
  },
  {
    "id": "tile_new_bg_wall",
    "name": "車站牆面",
    "role": "floor",
    "file": "images/background/station-wall.png",
    "w": 1,
    "h": 4
  },
  {
    "id": "tile_new_bg_window",
    "name": "車站窗戶",
    "attach": true,
    "role": "floor",
    "file": "images/background/station-window.png",
    "w": 3,
    "h": 2
  },
  {
    "id": "tile_new_decor_rock01",
    "name": "碎石 1",
    "role": "floor",
    "file": "images/破損建築/rock01.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_new_decor_rock02",
    "name": "碎石 2",
    "role": "floor",
    "file": "images/破損建築/rock02.png",
    "w": 2,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_new_decor_rock03",
    "name": "碎石 3",
    "role": "floor",
    "file": "images/破損建築/rock03.png",
    "w": 2,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_new_decor_refrigerator",
    "name": "冰箱",
    "role": "floor",
    "file": "images/scene-props/refrigerator.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_new_decor_coffee_cup",
    "name": "咖啡杯",
    "attach": true,
    "role": "floor",
    "file": "images/scene-props/coffee-cup.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_new_decor_coffee_machine",
    "name": "咖啡機",
    "attach": true,
    "role": "floor",
    "file": "images/scene-props/coffee-machine.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_new_decor_oil_drum",
    "name": "油桶",
    "role": "floor",
    "file": "images/item-decorate/Oil_drum_V2.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_new_decor_plant01",
    "name": "盆栽 1",
    "role": "floor",
    "file": "images/item-decorate/plant01.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_new_decor_plant02",
    "name": "盆栽 2",
    "role": "floor",
    "file": "images/scene-props/plant02.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_new_decor_plant03",
    "name": "盆栽 3",
    "role": "floor",
    "file": "images/scene-props/plant03.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_new_decor_table",
    "name": "桌子",
    "role": "floor",
    "file": "images/scene-props/table.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_new_decor_fire_extinguisher",
    "name": "滅火器",
    "attach": true,
    "role": "floor",
    "file": "images/scene-props/fire-extinguisher.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_new_decor_exit_sign",
    "name": "逃生指示燈",
    "attach": true,
    "role": "floor",
    "file": "images/scene-props/exit-sign.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_new_decor_vending_red",
    "name": "紅色販賣機",
    "role": "floor",
    "file": "images/scene-props/vending-machine-red.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_new_decor_vending_green",
    "name": "綠色販賣機",
    "role": "floor",
    "file": "images/scene-props/vending-machine-green.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_new_decor_chair_front",
    "name": "椅子（正面）",
    "role": "floor",
    "file": "images/scene-props/chair-front.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_new_decor_chair_side",
    "name": "椅子（側面）",
    "role": "floor",
    "file": "images/scene-props/chair-side.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_new_decor_crack01",
    "name": "地面裂痕 1",
    "role": "floor",
    "file": "images/破損建築/crack01.png",
    "w": 2,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_new_decor_crack02",
    "name": "地面裂痕 2",
    "role": "floor",
    "file": "images/破損建築/crack02.png",
    "w": 2,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_new_decor_crack03",
    "name": "地面裂痕 3",
    "role": "floor",
    "file": "images/破損建築/crack03.png",
    "w": 6,
    "h": 4,
    "flat": true
  },
  {
    "id": "tile_new_decor_crack04",
    "name": "地面裂痕 4",
    "role": "floor",
    "file": "images/破損建築/crack04.png",
    "w": 3,
    "h": 3,
    "flat": true
  },
  {
    "id": "tile_new_decor_water_dispenser",
    "name": "飲水機",
    "role": "floor",
    "file": "images/scene-props/water-dispenser.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_new_decor_poster",
    "name": "宣導海報",
    "attach": true,
    "role": "floor",
    "file": "images/scene-props/anti-harassment-poster.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_new_decor_box_three",
    "name": "三個小箱",
    "attach": true,
    "role": "floor",
    "file": "images/item-decorate/box-three-small.png",
    "w": 2,
    "h": 1
  },
  {
    "id": "tile_new_decor_box_large",
    "name": "大型紙箱",
    "role": "floor",
    "file": "images/item-decorate/box-large.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_new_decor_box_small_diagonal",
    "name": "斜放小箱",
    "role": "floor",
    "file": "images/item-decorate/box-small-diagonal.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_new_decor_box_medium",
    "name": "中型紙箱",
    "role": "floor",
    "file": "images/item-decorate/box-medium.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_new_decor_box_side",
    "name": "側放紙箱",
    "role": "floor",
    "file": "images/item-decorate/box-side.png",
    "w": 2,
    "h": 1
  },
  {
    "id": "tile_new_decor_cabinet_tall_metal",
    "name": "高鐵櫃",
    "role": "floor",
    "file": "images/scene-props/cabinet-tall-metal.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_new_decor_cabinet_tall",
    "name": "高櫃",
    "role": "floor",
    "file": "images/scene-props/cabinet-tall.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_new_decor_cabinet_low",
    "name": "矮櫃",
    "role": "floor",
    "file": "images/scene-props/cabinet-low.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_station_hall_color_brown",
    "name": "大廳棕色塊",
    "role": "floor",
    "file": "images/01-station-hall/color-brown.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_station_hall_counter",
    "name": "車站櫃台",
    "role": "floor",
    "file": "images/01-station-hall/counter.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_station_hall_floor02",
    "name": "大廳地板 2",
    "role": "floor",
    "file": "images/01-station-hall/floor-02.png",
    "w": 2,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_station_hall_floor_corner",
    "name": "地板轉角",
    "role": "floor",
    "file": "images/01-station-hall/floor-corner.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_station_hall_floor_edge",
    "name": "地板邊緣",
    "role": "floor",
    "file": "images/01-station-hall/floor-edge.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_station_hall_lightbox",
    "name": "大廳告示燈箱",
    "role": "floor",
    "file": "images/01-station-hall/lightbox.png",
    "w": 2,
    "h": 4
  },
  {
    "id": "tile_station_hall_pillar",
    "name": "大廳高柱",
    "role": "floor",
    "file": "images/01-station-hall/pillar.png",
    "w": 2,
    "h": 8
  },
  {
    "id": "tile_station_hall_red_line01",
    "name": "紅線裝飾 1",
    "role": "floor",
    "file": "images/01-station-hall/red-line-01.png",
    "w": 1,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_station_hall_red_line02",
    "name": "紅線裝飾 2",
    "role": "floor",
    "file": "images/01-station-hall/red-line-02.png",
    "w": 2,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_station_hall_floor",
    "name": "大廳主地板",
    "role": "floor",
    "file": "images/01-station-hall/station-hall-floor.png",
    "w": 2,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_station_hall_wall02",
    "name": "大廳牆磚 2",
    "role": "floor",
    "file": "images/01-station-hall/wall-tile-02.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_station_hall_wall03",
    "name": "大廳牆磚 3",
    "role": "floor",
    "file": "images/01-station-hall/wall-tile-03.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_mu563g4x",
    "name": "floor-edge02",
    "role": "floor",
    "file": "images/01-station-hall/floor-edge02.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_new_decor_station_timetable_board",
    "name": "車站時刻表看板",
    "role": "decor",
    "file": "images/scene-props/station-timetable-board.png",
    "w": 5,
    "h": 3
  },
  {
    "id": "tile_new_decor_station_timetable_base",
    "name": "時刻表底座",
    "role": "decor",
    "file": "images/scene-props/station-timetable-base.png",
    "w": 1,
    "h": 3
  },
  {
    "id": "tile_mu5e3ndv",
    "name": "station-wall-Pillar",
    "role": "floor",
    "file": "images/background/station-wall-Pillar.png",
    "w": 1,
    "h": 4
  },
  {
    "id": "tile_new_decor_person",
    "name": "人物",
    "role": "floor",
    "file": "images/scene-props/person.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "color_mu8nx3ez",
    "name": "色塊",
    "role": "floor",
    "color": "#000000",
    "w": 0.5,
    "h": 0.5,
    "systemColor": true,
    "flat": true
  },
  {
    "id": "color_mu8nxukw",
    "name": "色塊",
    "role": "floor",
    "color": "#000000",
    "w": 1,
    "h": 4,
    "systemColor": true,
    "flat": true
  },
  {
    "id": "color_mu8nzceg",
    "name": "色塊",
    "role": "floor",
    "color": "#000000",
    "w": 0.5,
    "h": 6,
    "systemColor": true,
    "flat": true
  },
  {
    "id": "tile_mu8rra80",
    "name": "cabinet-low-02",
    "role": "floor",
    "file": "images/scene-props/cabinet-low-02.png",
    "w": 1,
    "h": 4
  },
  {
    "id": "tile_eoc_plant_small_01",
    "name": "小盆栽 1",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/plant-small-01.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_eoc_plant_small_02",
    "name": "小盆栽 2",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/plant-small-02.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_eoc_ball_bed",
    "name": "球球的床",
    "role": "floor",
    "file": "images/應變中心/ball_bed.png",
    "w": 1.825,
    "h": 0.85
  },
  {
    "id": "tile_eoc_bubble_tea",
    "name": "珍奶",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/bubble-tea.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_eoc_book_stack",
    "name": "書堆",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/book-stack.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_eoc_tea_tray",
    "name": "茶盤",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/tea-tray.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_eoc_mug",
    "name": "馬克杯",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/mug.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_eoc_pen",
    "name": "筆",
    "role": "floor",
    "file": "images/應變中心/pen.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_eoc_pen_holder",
    "name": "筆筒",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/pen-holder.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_eoc_tissue_box",
    "name": "面紙盒",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/tissue-box.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_eoc_binder_row",
    "name": "檔案夾",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/binder-row.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_eoc_walkie_talkie",
    "name": "無線電",
    "role": "floor",
    "file": "images/應變中心/walkie-talkie.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_eoc_first_aid_bag",
    "name": "急救包",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/first-aid-bag.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_eoc_security_camera",
    "name": "監視器",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/security-camera.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_eoc_office_chair_black",
    "name": "辦公椅（黑）",
    "role": "floor",
    "file": "images/應變中心/office-chair-black.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_eoc_office_chair_grey",
    "name": "辦公椅（灰）",
    "role": "floor",
    "file": "images/應變中心/office-chair-grey.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_eoc_filing_cabinet",
    "name": "文件櫃",
    "role": "floor",
    "file": "images/應變中心/filing-cabinet.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_eoc_drawer_unit",
    "name": "三抽櫃",
    "role": "floor",
    "file": "images/應變中心/drawer-unit.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_eoc_floor_lamp",
    "name": "立燈",
    "role": "floor",
    "file": "images/應變中心/floor-lamp.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_eoc_locker",
    "name": "置物櫃",
    "role": "floor",
    "file": "images/應變中心/locker.png",
    "w": 1,
    "h": 3
  },
  {
    "id": "tile_eoc_sofa_side",
    "name": "沙發（側）",
    "role": "floor",
    "file": "images/應變中心/sofa-side.png",
    "w": 1,
    "h": 3
  },
  {
    "id": "tile_eoc_sofa",
    "name": "沙發",
    "role": "floor",
    "file": "images/應變中心/sofa.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_eoc_wooden_cabinet",
    "name": "木櫃",
    "role": "floor",
    "file": "images/應變中心/wooden-cabinet.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_eoc_door",
    "name": "門",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/door.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_eoc_door_exit_fade",
    "name": "出口淡出（門口暗影）",
    "role": "floor",
    "file": "images/應變中心/door-exit-fade.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_eoc_binder_cabinet",
    "name": "資料櫃",
    "role": "floor",
    "file": "images/應變中心/binder-cabinet.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_eoc_comms_desk",
    "name": "通訊台",
    "role": "floor",
    "file": "images/應變中心/comms-desk.png",
    "w": 2,
    "h": 4
  },
  {
    "id": "tile_eoc_sideboard",
    "name": "木製矮櫃",
    "role": "floor",
    "file": "images/應變中心/sideboard.png",
    "w": 3,
    "h": 2
  },
  {
    "id": "tile_eoc_server_rack",
    "name": "機櫃",
    "role": "floor",
    "file": "images/應變中心/server-rack.png",
    "w": 3,
    "h": 5
  },
  {
    "id": "tile_eoc_supply_shelf",
    "name": "物資貨架",
    "role": "floor",
    "file": "images/應變中心/supply-shelf.png",
    "w": 5,
    "h": 3
  },
  {
    "id": "tile_bg_wall_front_edge02",
    "name": "牆面前緣 2",
    "role": "floor",
    "file": "images/background/station-wall-front-edge02.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_bg_wall_front_edge03",
    "name": "牆面前緣 3",
    "attach": true,
    "role": "floor",
    "file": "images/background/station-wall-front-edge03.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_dmg_broken_wall_right",
    "name": "破牆（右斷）",
    "role": "floor",
    "file": "images/破損建築/broken-wall-right.png",
    "w": 3,
    "h": 4
  },
  {
    "id": "tile_dmg_broken_wall_left",
    "name": "破牆（左斷）",
    "role": "floor",
    "file": "images/破損建築/broken-wall-left.png",
    "w": 3,
    "h": 4
  },
  {
    "id": "tile_dmg_broken_wall_breach",
    "name": "破牆（破洞）",
    "role": "floor",
    "file": "images/破損建築/broken-wall-breach.png",
    "w": 4,
    "h": 4
  },
  {
    "id": "tile_dmg_broken_pillar_cracked",
    "name": "裂柱",
    "role": "floor",
    "file": "images/破損建築/broken-pillar-cracked.png",
    "w": 1,
    "h": 3
  },
  {
    "id": "tile_dmg_broken_pillar_rebar",
    "name": "斷柱（鋼筋）",
    "role": "floor",
    "file": "images/破損建築/broken-pillar-rebar.png",
    "w": 1,
    "h": 3
  },
  {
    "id": "tile_dmg_crack05",
    "name": "地面裂痕 5",
    "role": "floor",
    "file": "images/破損建築/crack05.png",
    "w": 2,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_dmg_crack06",
    "name": "地面裂痕 6",
    "role": "floor",
    "file": "images/破損建築/crack06.png",
    "w": 3,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_dmg_crack07",
    "name": "地面裂痕 7",
    "role": "floor",
    "file": "images/破損建築/crack07.png",
    "w": 3,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_dmg_floor_crater",
    "name": "地面坑洞",
    "role": "floor",
    "file": "images/破損建築/floor-crater.png",
    "w": 3,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_dmg_rubble_scatter",
    "name": "碎石散落",
    "role": "floor",
    "file": "images/破損建築/rubble-scatter.png",
    "w": 2,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_dmg_debris_dust",
    "name": "細碎石屑",
    "role": "floor",
    "file": "images/破損建築/debris-dust.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_dmg_rubble_strip",
    "name": "碎石帶",
    "role": "floor",
    "file": "images/破損建築/rubble-strip.png",
    "w": 3,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_dmg_rubble_rocks",
    "name": "石塊",
    "role": "floor",
    "file": "images/破損建築/rubble-rocks.png",
    "w": 2,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_dmg_rubble_small",
    "name": "瓦礫（小）",
    "role": "floor",
    "file": "images/破損建築/rubble-small.png",
    "w": 2,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_dmg_rubble_block_dark",
    "name": "焦黑瓦礫",
    "role": "floor",
    "file": "images/破損建築/rubble-block-dark.png",
    "w": 2,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_dmg_rubble_pile_medium",
    "name": "瓦礫堆（中）",
    "role": "floor",
    "file": "images/破損建築/rubble-pile-medium.png",
    "w": 3,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_dmg_rubble_pile_large",
    "name": "瓦礫堆（大）",
    "role": "floor",
    "file": "images/破損建築/rubble-pile-large.png",
    "w": 3,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_eoc_pillar",
    "name": "柱子",
    "role": "floor",
    "file": "images/應變中心/eoc-pillar.png",
    "w": 1,
    "h": 5
  },
  {
    "id": "tile_eoc_distance_poster",
    "name": "安全距離海報",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/distance-poster.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_eoc_security_door",
    "name": "門（電子鎖）",
    "role": "floor",
    "file": "images/應變中心/door-security.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_eoc_fire_hydrant",
    "name": "消防栓箱",
    "role": "floor",
    "file": "images/應變中心/fire-hydrant-cabinet.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_field_military_tent",
    "name": "軍用帳篷",
    "role": "floor",
    "file": "images/field-camp/military-tent.png",
    "w": 3,
    "h": 3
  },
  {
    "id": "tile_field_camp_bed",
    "name": "行軍床",
    "role": "floor",
    "file": "images/field-camp/camp-bed.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_field_camp_bed_v",
    "name": "行軍床（直）",
    "role": "floor",
    "file": "images/field-camp/camp-bed-vertical.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_field_generator",
    "name": "野戰發電機",
    "role": "floor",
    "file": "images/field-camp/field-generator.png",
    "w": 2,
    "h": 1
  },
  {
    "id": "tile_field_ammo_crate",
    "name": "彈藥箱",
    "role": "floor",
    "file": "images/field-camp/ammo-crate.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_field_base",
    "name": "臨時基地（可破壞）",
    "role": "floor",
    "file": "images/field-camp/field-base.png",
    "w": 11,
    "h": 8,
    "flat": true,
    "baseHp": 2000,
    "baseSolid": [
      [
        0,
        1
      ],
      [
        1,
        1
      ],
      [
        2,
        1
      ],
      [
        3,
        1
      ],
      [
        4,
        1
      ],
      [
        5,
        1
      ],
      [
        6,
        1
      ],
      [
        7,
        1
      ],
      [
        8,
        1
      ],
      [
        9,
        1
      ],
      [
        10,
        1
      ],
      [
        1,
        2
      ],
      [
        2,
        2
      ],
      [
        3,
        2
      ],
      [
        4,
        2
      ],
      [
        5,
        2
      ],
      [
        6,
        2
      ],
      [
        7,
        2
      ],
      [
        8,
        2
      ],
      [
        9,
        2
      ],
      [
        1,
        3
      ],
      [
        2,
        3
      ],
      [
        3,
        3
      ],
      [
        9,
        3
      ],
      [
        1,
        4
      ],
      [
        9,
        4
      ],
      [
        1,
        5
      ],
      [
        9,
        5
      ],
      [
        0,
        6
      ],
      [
        1,
        6
      ],
      [
        9,
        6
      ],
      [
        10,
        6
      ]
    ],
    "baseDepth": 2
  },
  {
    "id": "tile_counseling_window_blinds",
    "name": "疏導室－百葉窗",
    "attach": true,
    "role": "floor",
    "file": "images/scene-props/counseling-room/window-blinds.png",
    "w": 3,
    "h": 2
  },
  {
    "id": "tile_counseling_wall_cabinet_counter",
    "name": "疏導室－壁櫃檯面",
    "role": "floor",
    "file": "images/scene-props/counseling-room/wall-cabinet-counter.png",
    "w": 7,
    "h": 2
  },
  {
    "id": "tile_counseling_medical_kit",
    "name": "疏導室－急救箱",
    "attach": true,
    "role": "floor",
    "file": "images/scene-props/counseling-room/medical-kit.png",
    "w": 2,
    "h": 1
  },
  {
    "id": "tile_counseling_wall_vent",
    "name": "疏導室－通風口",
    "role": "floor",
    "file": "images/scene-props/counseling-room/wall-vent.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_counseling_consultation_desk",
    "name": "疏導室－諮詢桌",
    "role": "floor",
    "file": "images/scene-props/counseling-room/consultation-desk.png",
    "w": 4,
    "h": 2
  },
  {
    "id": "tile_counseling_counselor_chair",
    "name": "疏導室－疏導員座椅",
    "role": "floor",
    "file": "images/scene-props/counseling-room/counselor-chair.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_counseling_visitor_chair",
    "name": "疏導室－訪客椅",
    "role": "floor",
    "file": "images/scene-props/counseling-room/visitor-chair.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_counseling_privacy_curtain_side",
    "name": "疏導室－側向隔簾",
    "role": "floor",
    "file": "images/scene-props/counseling-room/privacy-curtain-side.png",
    "w": 4,
    "h": 7
  },
  {
    "id": "tile_counseling_privacy_curtain_wide",
    "name": "疏導室－橫向隔簾",
    "role": "floor",
    "file": "images/scene-props/counseling-room/privacy-curtain-wide.png",
    "w": 4,
    "h": 3
  },
  {
    "id": "tile_counseling_medical_stool",
    "name": "疏導室－醫療圓凳",
    "role": "floor",
    "file": "images/scene-props/counseling-room/medical-stool.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_counseling_tissue_box",
    "name": "疏導室－面紙盒",
    "role": "floor",
    "file": "images/scene-props/counseling-room/tissue-box-counseling.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_counseling_monitoring_bed",
    "name": "疏導室－負荷監測床",
    "role": "floor",
    "file": "images/scene-props/counseling-room/monitoring-bed.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_counseling_load_monitor",
    "name": "疏導室－負荷監視器",
    "attach": true,
    "role": "floor",
    "file": "images/scene-props/counseling-room/load-monitor.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_prop_work_table",
    "name": "工作桌",
    "role": "floor",
    "file": "images/scene-props/work-table.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_prop_sofa_beige_side",
    "name": "米色沙發（側）",
    "role": "floor",
    "file": "images/scene-props/sofa-beige-side.png",
    "w": 1,
    "h": 3
  },
  {
    "id": "tile_prop_shelf_locker_unit",
    "name": "層架置物櫃",
    "role": "floor",
    "file": "images/scene-props/shelf-locker-unit.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_prop_shelf_locker_unit_02",
    "name": "層架置物櫃 02",
    "role": "floor",
    "file": "images/scene-props/shelf-locker-unit02.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_prop_tv_monitor",
    "name": "電視",
    "attach": true,
    "role": "floor",
    "file": "images/scene-props/tv-monitor.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_prop_tv_stand",
    "name": "電視櫃",
    "role": "floor",
    "file": "images/scene-props/tv-stand.png",
    "w": 3,
    "h": 2
  },
  {
    "id": "tile_prop_single_bed",
    "name": "單人床",
    "role": "floor",
    "file": "images/scene-props/single-bed.png",
    "w": 3,
    "h": 2
  },
  {
    "id": "tile_prop_drawer_cabinet",
    "name": "九斗櫃",
    "role": "floor",
    "file": "images/scene-props/drawer-cabinet.png",
    "w": 3,
    "h": 2
  },
  {
    "id": "tile_eoc_hydrant_red",
    "name": "消防栓箱（紅）",
    "role": "floor",
    "file": "images/應變中心/fire-hydrant-red.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_eoc_hydrant_white",
    "name": "消防栓箱（白）",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/fire-hydrant-white.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_eoc_book_and_pen",
    "name": "書和筆",
    "role": "floor",
    "file": "images/應變中心/book-and-pen.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_eoc_escape_stairs",
    "name": "逃生樓梯",
    "role": "floor",
    "file": "images/應變中心/escape-stairs.png",
    "w": 5,
    "h": 4,
    "flat": true
  },
  {
    "id": "tile_eoc_double_door_open",
    "name": "雙開鐵門（開啟）",
    "role": "floor",
    "file": "images/應變中心/double-door-open.png",
    "w": 3,
    "h": 4
  },
  {
    "id": "tile_dorm_desk",
    "name": "書桌",
    "role": "floor",
    "file": "images/宿舍/desk.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_dorm_office_chair_back",
    "name": "辦公椅（背面）",
    "role": "floor",
    "file": "images/宿舍/office-chair-back.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_dorm_chair_blue",
    "name": "藍色椅子",
    "role": "floor",
    "file": "images/宿舍/chair-blue.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_dorm_shoe_bench",
    "name": "鞋架長椅",
    "role": "floor",
    "file": "images/宿舍/shoe-bench.png",
    "w": 1,
    "h": 3
  },
  {
    "id": "tile_dorm_desk_lamp",
    "name": "桌燈",
    "attach": true,
    "role": "floor",
    "file": "images/宿舍/desk-lamp.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_dorm_rug_blue",
    "name": "藍色地毯",
    "role": "floor",
    "file": "images/宿舍/rug-blue.png",
    "w": 2,
    "h": 3,
    "flat": true
  },
  {
    "id": "tile_dorm_wardrobe_lab_coat",
    "name": "白袍衣櫃",
    "role": "floor",
    "file": "images/宿舍/wardrobe-lab-coat.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_dorm_cabinet_tall",
    "name": "高櫃",
    "role": "floor",
    "file": "images/宿舍/cabinet-tall.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_dorm_bedside_drawers",
    "name": "床邊抽屜櫃",
    "role": "floor",
    "file": "images/宿舍/bedside-drawers.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_dorm_computer_monitor",
    "name": "電腦螢幕",
    "role": "floor",
    "file": "images/宿舍/computer-monitor.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_dorm_bed_horizontal",
    "name": "橫向床",
    "role": "floor",
    "file": "images/宿舍/bed-horizontal.png",
    "w": 3,
    "h": 3
  },
  {
    "id": "tile_dorm_standing_fan",
    "name": "立扇",
    "role": "floor",
    "file": "images/宿舍/standing-fan.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_dorm_bed_vertical",
    "name": "直向床",
    "role": "floor",
    "file": "images/宿舍/bed-vertical.png",
    "w": 2,
    "h": 4
  },
  {
    "id": "tile_dorm_air_conditioner",
    "name": "冷氣",
    "attach": true,
    "role": "floor",
    "file": "images/宿舍/air-conditioner.png",
    "w": 2,
    "h": 1
  },
  {
    "id": "tile_dorm_window_blinds_wide",
    "name": "百葉窗（寬）",
    "attach": true,
    "role": "floor",
    "file": "images/宿舍/window-blinds-wide.png",
    "w": 3,
    "h": 2
  },
  {
    "id": "tile_dorm_window_blinds_narrow",
    "name": "百葉窗（窄）",
    "attach": true,
    "role": "floor",
    "file": "images/宿舍/window-blinds-narrow.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_dorm_binder_set",
    "name": "資料夾組",
    "attach": true,
    "role": "floor",
    "file": "images/宿舍/binder-set.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_eoc_no_entry_poster",
    "name": "禁止進入海報",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/no-entry-poster.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_muftd54p",
    "name": "warning-line",
    "role": "floor",
    "file": "images/field-camp/warning-line.png",
    "w": 11,
    "h": 8,
    "flat": true
  },
  {
    "id": "tile_mufv6z24",
    "name": "shoe-cabinet",
    "role": "floor",
    "file": "images/宿舍/shoe-cabinet.png",
    "w": 2,
    "h": 1
  },
  {
    "id": "tile_mufv9ytk",
    "name": "Backpack",
    "attach": true,
    "role": "floor",
    "file": "images/field-camp/Backpack.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "color_mufvoh5q",
    "name": "色塊",
    "role": "floor",
    "color": "#002b54",
    "w": 1,
    "h": 1,
    "systemColor": true,
    "flat": true
  },
  {
    "id": "tile_mufvqx2u",
    "name": "station-floor-2",
    "role": "floor",
    "file": "images/background/station-floor-2.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "color_mufwrm72",
    "name": "色塊",
    "role": "floor",
    "color": "#000000",
    "w": 10,
    "h": 1,
    "systemColor": true,
    "flat": true
  },
  {
    "id": "tile_mufxoi3i",
    "name": "elevator",
    "role": "floor",
    "file": "images/應變中心/elevator.png",
    "w": 3,
    "h": 3
  },
  {
    "id": "tile_mufxpxnl",
    "name": "elevator-light01",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/elevator-light01.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_restaurant_waste_sorting_station",
    "name": "Waste Sorting Station",
    "role": "floor",
    "file": "images/餐廳/restaurant-waste-sorting-station.png",
    "w": 3,
    "h": 2
  },
  {
    "id": "tile_restaurant_trash_bin_small",
    "name": "Small Trash Bin",
    "role": "floor",
    "file": "images/餐廳/restaurant-trash-bin-small.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_restaurant_kitchen_workstation",
    "name": "Kitchen Workstation",
    "role": "floor",
    "file": "images/餐廳/restaurant-kitchen-workstation.png",
    "w": 7,
    "h": 3
  },
  {
    "id": "tile_restaurant_tray_stack",
    "name": "Tray Stack",
    "role": "floor",
    "file": "images/餐廳/restaurant-tray-stack.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_restaurant_chopsticks_holder",
    "name": "Chopsticks Holder",
    "role": "floor",
    "file": "images/餐廳/restaurant-chopsticks-holder.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_restaurant_bowl_stack",
    "name": "Bowl Stack",
    "role": "floor",
    "file": "images/餐廳/restaurant-bowl-stack.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_restaurant_dish_apple_pie",
    "name": "餐點－蘋果派",
    "role": "floor",
    "file": "images/餐廳/06_apple_pie_dish.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_restaurant_dish_cheesecake",
    "name": "餐點－起司蛋糕",
    "role": "floor",
    "file": "images/餐廳/23_cheesecake_dish.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_restaurant_dish_chocolate_cake",
    "name": "餐點－巧克力蛋糕",
    "role": "floor",
    "file": "images/餐廳/31_chocolatecake_dish.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_restaurant_dish_strawberry_cake",
    "name": "餐點－草莓蛋糕",
    "role": "floor",
    "file": "images/餐廳/91_strawberrycake_dish.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_restaurant_party_dish_fried_chicken",
    "name": "慶功宴－鹹酥雞",
    "role": "floor",
    "file": "images/餐廳/慶功宴/dish-fried-chicken.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_restaurant_party_dish_lurou_rice",
    "name": "慶功宴－滷肉飯",
    "role": "floor",
    "file": "images/餐廳/慶功宴/dish-lurou-rice.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_restaurant_party_dish_loofah_clam",
    "name": "慶功宴－絲瓜蛤蜊",
    "role": "floor",
    "file": "images/餐廳/慶功宴/dish-loofah-clam.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_restaurant_party_dish_oyster_omelet",
    "name": "慶功宴－蚵仔煎",
    "role": "floor",
    "file": "images/餐廳/慶功宴/dish-oyster-omelet.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_restaurant_party_dish_milkfish_congee",
    "name": "慶功宴－虱目魚肚粥",
    "role": "floor",
    "file": "images/餐廳/慶功宴/dish-milkfish-congee.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_restaurant_party_dish_fish_noodle_soup",
    "name": "慶功宴－魚片米粉湯",
    "role": "floor",
    "file": "images/餐廳/慶功宴/dish-fish-noodle-soup.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_restaurant_party_dish_burnt",
    "name": "慶功宴－烤焦的菜",
    "role": "floor",
    "file": "images/餐廳/慶功宴/dish-burnt.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_restaurant_party_ing_chicken",
    "name": "慶功宴食材－生雞腿",
    "role": "floor",
    "file": "images/餐廳/慶功宴/ing-chicken.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_restaurant_party_ing_pork",
    "name": "慶功宴食材－絞肉",
    "role": "floor",
    "file": "images/餐廳/慶功宴/ing-pork.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_restaurant_party_ing_clam",
    "name": "慶功宴食材－蛤蜊",
    "role": "floor",
    "file": "images/餐廳/慶功宴/ing-clam.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_restaurant_party_ing_oyster",
    "name": "慶功宴食材－蚵仔",
    "role": "floor",
    "file": "images/餐廳/慶功宴/ing-oyster.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_restaurant_party_ing_egg",
    "name": "慶功宴食材－雞蛋",
    "role": "floor",
    "file": "images/餐廳/慶功宴/ing-egg.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_restaurant_party_ing_vermicelli",
    "name": "慶功宴食材－米粉",
    "role": "floor",
    "file": "images/餐廳/慶功宴/ing-vermicelli.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_restaurant_party_ing_basil",
    "name": "慶功宴食材－九層塔",
    "role": "floor",
    "file": "images/餐廳/慶功宴/ing-basil.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_restaurant_party_ing_ginger",
    "name": "慶功宴食材－薑絲",
    "role": "floor",
    "file": "images/餐廳/慶功宴/ing-ginger.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_restaurant_party_ing_rice",
    "name": "慶功宴食材－白飯",
    "role": "floor",
    "file": "images/餐廳/慶功宴/ing-rice.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_restaurant_party_ing_chili_sauce",
    "name": "慶功宴食材－甜辣醬",
    "role": "floor",
    "file": "images/餐廳/慶功宴/ing-chili-sauce.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_restaurant_party_ing_broth",
    "name": "慶功宴食材－高湯",
    "role": "floor",
    "file": "images/餐廳/慶功宴/ing-broth.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_restaurant_storage_cabinet",
    "name": "Storage Cabinet",
    "role": "floor",
    "file": "images/餐廳/restaurant-storage-cabinet.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_restaurant_serving_counter",
    "name": "Serving Counter",
    "role": "floor",
    "file": "images/餐廳/restaurant-serving-counter.png",
    "w": 3,
    "h": 2
  },
  {
    "id": "tile_restaurant_counter_stool_red",
    "name": "Red Counter Stool",
    "role": "floor",
    "file": "images/餐廳/restaurant-counter-stool-red.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_restaurant_water_dispenser_01",
    "name": "折疊椅（背面）",
    "role": "floor",
    "file": "images/餐廳/restaurant-folding-chair-back.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_restaurant_water_dispenser_02",
    "name": "折疊椅（正面）",
    "role": "floor",
    "file": "images/餐廳/restaurant-folding-chair-front.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_restaurant_condiment_bottles",
    "name": "Condiment Bottles",
    "role": "floor",
    "file": "images/餐廳/restaurant-condiment-bottles.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_restaurant_napkin_holder",
    "name": "Napkin Holder",
    "role": "floor",
    "file": "images/餐廳/restaurant-napkin-holder.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_restaurant_partition_tall",
    "name": "Tall Partition",
    "role": "floor",
    "file": "images/餐廳/restaurant-partition-tall.png",
    "w": 2,
    "h": 6
  },
  {
    "id": "tile_restaurant_booth_seating_vertical",
    "name": "Vertical Booth Seating",
    "role": "floor",
    "file": "images/餐廳/restaurant-booth-seating-vertical.png",
    "w": 1,
    "h": 7
  },
  {
    "id": "tile_restaurant_chair_side",
    "name": "Side Chair",
    "role": "floor",
    "file": "images/餐廳/restaurant-chair-side.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_restaurant_buffet_counter_01",
    "name": "Buffet Counter 01",
    "role": "floor",
    "file": "images/餐廳/restaurant-buffet-counter-01.png",
    "w": 4,
    "h": 2
  },
  {
    "id": "tile_restaurant_buffet_counter_02",
    "name": "Buffet Counter 02",
    "role": "floor",
    "file": "images/餐廳/restaurant-buffet-counter-02.png",
    "w": 4,
    "h": 2
  },
  {
    "id": "tile_restaurant_menu_board",
    "name": "餐廳菜單",
    "role": "floor",
    "file": "images/scene-props/restaurant-menu-board.png",
    "w": 3,
    "h": 2
  },
  {
    "id": "tile_restaurant_soup_warmer",
    "name": "Soup Warmer",
    "role": "floor",
    "file": "images/餐廳/restaurant-soup-warmer.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_restaurant_green_tea",
    "name": "綠茶",
    "role": "floor",
    "file": "images/餐廳/restaurant-greentea.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_restaurant_kitchen_workstation_clear",
    "name": "料理台（乾淨版）",
    "role": "floor",
    "file": "images/餐廳/restaurant-kitchen-workstation-clear.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_restaurant_rice_cooker",
    "name": "電鍋",
    "role": "floor",
    "file": "images/餐廳/restaurant-ricecooker.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_musc5wyq",
    "name": "restaurant-partition",
    "role": "floor",
    "file": "images/餐廳/restaurant-partition.png",
    "w": 4,
    "h": 2
  },
  {
    "id": "tile_restaurant_partition02",
    "name": "restaurant-partition02",
    "role": "floor",
    "file": "images/餐廳/restaurant-partition02.png",
    "w": 4,
    "h": 2
  },
  {
    "id": "tile_musg7iyr",
    "name": "restaurant-buffet-counter-03",
    "role": "floor",
    "file": "images/餐廳/restaurant-buffet-counter-03.png",
    "w": 4,
    "h": 2
  },
  {
    "id": "tile_hospital_ward_floor_tile",
    "name": "病房地板",
    "role": "floor",
    "file": "images/醫院病房/hospital-ward-floor-tile.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_hospital_ward_wall_tile",
    "name": "病房牆面",
    "role": "floor",
    "file": "images/醫院病房/hospital-ward-wall-tile.png",
    "w": 1,
    "h": 4
  },
  {
    "id": "tile_hospital_ward_window_wide",
    "name": "病房窗戶（寬）",
    "attach": true,
    "role": "floor",
    "file": "images/醫院病房/hospital-ward-window-wide.png",
    "w": 3,
    "h": 1
  },
  {
    "id": "tile_hospital_hospital_bed",
    "name": "病床",
    "role": "floor",
    "file": "images/醫院病房/hospital-bed.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_hospital_hospital_bed_no_pillow",
    "name": "病床（無枕頭）",
    "role": "floor",
    "file": "images/醫院病房/hospital-bed-no-pillow.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_hospital_iv_stand",
    "name": "點滴架",
    "role": "floor",
    "file": "images/醫院病房/iv-stand.png",
    "w": 1,
    "h": 3
  },
  {
    "id": "tile_hospital_iv_stand_with_board",
    "name": "點滴架（附置物板）",
    "role": "floor",
    "file": "images/醫院病房/iv-stand-with-board.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_hospital_bedside_cabinet",
    "name": "床邊櫃",
    "role": "floor",
    "file": "images/醫院病房/bedside-cabinet.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_hospital_bedside_cabinet_back",
    "name": "床邊櫃（背面）",
    "role": "floor",
    "file": "images/醫院病房/bedside-cabinet-back.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_hospital_armchair_front",
    "name": "單人沙發椅（正面）",
    "role": "floor",
    "file": "images/醫院病房/armchair-front.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_hospital_armchair_back",
    "name": "單人沙發椅（背面）",
    "role": "floor",
    "file": "images/醫院病房/armchair-back.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_hospital_waiting_bench_side",
    "name": "候診長椅（側面）",
    "role": "floor",
    "file": "images/醫院病房/waiting-bench-side.png",
    "w": 1,
    "h": 3
  },
  {
    "id": "tile_hospital_plant_on_stool",
    "name": "盆栽（木凳）",
    "role": "floor",
    "file": "images/醫院病房/plant-on-stool.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_hospital_bed_headwall_panel",
    "name": "床頭牆板（燈＋插座）",
    "role": "floor",
    "file": "images/醫院病房/bed-headwall-panel.png",
    "w": 2,
    "h": 1
  },
  {
    "id": "tile_hospital_privacy_curtain_top",
    "name": "隔簾（上方拉起）",
    "role": "floor",
    "file": "images/醫院病房/privacy-curtain-top.png",
    "w": 5,
    "h": 7
  },
  {
    "id": "tile_hospital_privacy_curtain_top_half",
    "name": "隔簾（上方半拉）",
    "role": "floor",
    "file": "images/醫院病房/privacy-curtain-top-half.png",
    "w": 5,
    "h": 7
  },
  {
    "id": "tile_hospital_privacy_curtain_bottom",
    "name": "隔簾（下方拉起）",
    "role": "floor",
    "file": "images/醫院病房/privacy-curtain-bottom.png",
    "w": 5,
    "h": 7
  },
  {
    "id": "tile_hospital_privacy_curtain_bottom_half",
    "name": "隔簾（下方半拉）",
    "role": "floor",
    "file": "images/醫院病房/privacy-curtain-bottom-half.png",
    "w": 5,
    "h": 7
  },
  {
    "id": "tile_containment_floor_tile",
    "name": "收容室地板",
    "role": "floor",
    "file": "images/收容觀察室/containment-floor-tile.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_containment_wall",
    "name": "收容室牆面",
    "role": "floor",
    "file": "images/收容觀察室/containment-wall.png",
    "w": 1,
    "h": 4
  },
  {
    "id": "tile_containment_wall_top_straight",
    "name": "牆頂（直線）",
    "attach": true,
    "role": "floor",
    "file": "images/收容觀察室/containment-wall-top-straight.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_containment_wall_top_corner",
    "name": "牆頂（轉角）",
    "role": "floor",
    "file": "images/收容觀察室/containment-wall-top-corner.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_containment_glass_door",
    "name": "玻璃門（雙開）",
    "role": "floor",
    "file": "images/收容觀察室/containment-glass-door.png",
    "w": 5,
    "h": 3
  },
  {
    "id": "tile_containment_medical_monitor_cart",
    "name": "醫療儀器推車",
    "role": "floor",
    "file": "images/收容觀察室/containment-medical-monitor-cart.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_containment_equipment_cabinets",
    "name": "設備櫃組",
    "role": "floor",
    "file": "images/收容觀察室/containment-equipment-cabinets.png",
    "w": 2,
    "h": 4
  },
  {
    "id": "tile_containment_tall_cabinet",
    "name": "高櫃",
    "role": "floor",
    "file": "images/收容觀察室/containment-tall-cabinet.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_containment_table",
    "name": "桌子",
    "role": "floor",
    "file": "images/收容觀察室/containment-table.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_muu4ow6f",
    "name": "supply-shelf02",
    "role": "floor",
    "file": "images/應變中心/supply-shelf02.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_muu4p4el",
    "name": "supply-shelf03",
    "role": "floor",
    "file": "images/應變中心/supply-shelf03.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_muu6050n",
    "name": "supply-shelf04",
    "role": "floor",
    "file": "images/應變中心/supply-shelf04.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_mrt_floor_tile",
    "name": "車站地板",
    "role": "floor",
    "file": "images/捷運車站/mrt-floor-tile.png",
    "w": 3,
    "h": 3,
    "flat": true
  },
  {
    "id": "tile_mrt_floor_tile_1f",
    "name": "車站地板（-1F）",
    "role": "floor",
    "file": "images/捷運車站/mrt-floor-tile -1F.png",
    "w": 3,
    "h": 3,
    "flat": true
  },
  {
    "id": "tile_mrt_floor_tile_strip",
    "name": "地磚（長條）",
    "role": "floor",
    "file": "images/捷運車站/mrt-floor-tile-strip.png",
    "w": 3,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_mrt_floor_guide_lines",
    "name": "地面導引線",
    "role": "floor",
    "file": "images/捷運車站/mrt-floor-guide-lines.png",
    "w": 6,
    "h": 3,
    "flat": true
  },
  {
    "id": "tile_mrt_tactile_paving_white",
    "name": "導盲磚（白）",
    "role": "floor",
    "file": "images/捷運車站/mrt-tactile-paving-white.png",
    "w": 3,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_mrt_tactile_paving_yellow",
    "name": "導盲磚（黃）",
    "role": "floor",
    "file": "images/捷運車站/mrt-tactile-paving-yellow.png",
    "w": 3,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_mrt_accessible_waiting_area",
    "name": "身障停等區",
    "role": "floor",
    "file": "images/捷運車站/mrt-accessible-waiting-area.png",
    "w": 2,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_mrt_platform_edge_line",
    "name": "月台黃線",
    "role": "floor",
    "file": "images/捷運車站/mrt-platform-edge-line.png",
    "w": 3,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_mrt_rail_track",
    "name": "軌道",
    "role": "floor",
    "file": "images/捷運車站/mrt-rail-track.png",
    "w": 3,
    "h": 3,
    "flat": true
  },
  {
    "id": "tile_mrt_rail_track_objects",
    "name": "軌道零件",
    "role": "floor",
    "file": "images/捷運車站/mrt-rail-track-objects.png",
    "w": 5,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_mrt_tunnel_wall",
    "name": "隧道牆（暗色）",
    "role": "floor",
    "file": "images/捷運車站/mrt-tunnel-wall.png",
    "w": 3,
    "h": 5,
    "flat": true
  },
  {
    "id": "tile_mrt_wall_sign_platform",
    "name": "牆面（①月台指標）",
    "role": "floor",
    "file": "images/捷運車站/mrt-wall-sign-platform.png",
    "w": 4,
    "h": 3
  },
  {
    "id": "tile_mrt_wall_blue_band",
    "name": "牆面（藍色飾帶）",
    "role": "floor",
    "file": "images/捷運車站/mrt-wall-blue-band.png",
    "w": 4,
    "h": 3
  },
  {
    "id": "tile_mrt_wall_sign_platform_green",
    "name": "牆面（綠色①月台指標）",
    "role": "floor",
    "file": "images/捷運車站/mrt-wall-sign-platform-green.png",
    "w": 4,
    "h": 3
  },
  {
    "id": "tile_mrt_wall_green_band",
    "name": "牆面（綠色飾帶）",
    "role": "floor",
    "file": "images/捷運車站/mrt-wall-green-band.png",
    "w": 4,
    "h": 3
  },
  {
    "id": "tile_mrt_wall_sign_platform_orange",
    "name": "牆面（橘色①月台指標）",
    "role": "floor",
    "file": "images/捷運車站/mrt-wall-sign-platform-orange.png",
    "w": 4,
    "h": 3
  },
  {
    "id": "tile_mrt_wall_orange_band",
    "name": "牆面（橘色飾帶）",
    "role": "floor",
    "file": "images/捷運車站/mrt-wall-orange-band.png",
    "w": 4,
    "h": 3
  },
  {
    "id": "tile_mrt_wall_sign_platform_red",
    "name": "牆面（紅色①月台指標）",
    "role": "floor",
    "file": "images/捷運車站/mrt-wall-sign-platform-red.png",
    "w": 4,
    "h": 3
  },
  {
    "id": "tile_mrt_wall_red_band",
    "name": "牆面（紅色飾帶）",
    "role": "floor",
    "file": "images/捷運車站/mrt-wall-red-band.png",
    "w": 4,
    "h": 3
  },
  {
    "id": "tile_mrt_wall_sign_tamsui",
    "name": "牆面（往淡水指標）",
    "role": "floor",
    "file": "images/捷運車站/mrt-wall-sign-tamsui.png",
    "w": 4,
    "h": 3
  },
  {
    "id": "tile_mrt_wall_sign_station_name",
    "name": "牆面（站名：忠孝敦化）",
    "role": "floor",
    "file": "images/捷運車站/mrt-wall-sign-station-name.png",
    "w": 4,
    "h": 3
  },
  {
    "id": "tile_mrt_low_wall_blue",
    "name": "矮牆（藍邊）",
    "role": "floor",
    "file": "images/捷運車站/mrt-low-wall-blue.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_mrt_low_wall_beige",
    "name": "矮牆（米色邊）",
    "role": "floor",
    "file": "images/捷運車站/mrt-low-wall-beige.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_mrt_pillar_large",
    "name": "大柱子",
    "role": "floor",
    "file": "images/捷運車站/mrt-pillar-large.png",
    "w": 2,
    "h": 7
  },
  {
    "id": "tile_mrt_pillar_large_route_map",
    "name": "大柱子（路線圖）",
    "role": "floor",
    "file": "images/捷運車站/mrt-pillar-large-route-map.png",
    "w": 2,
    "h": 7
  },
  {
    "id": "tile_mrt_room_wall",
    "name": "捷運灰牆",
    "role": "floor",
    "file": "images/捷運車站/mrt-room-wall.png",
    "w": 1,
    "h": 3
  },
  {
    "id": "tile_mrt_room_highwall",
    "name": "捷運灰高牆",
    "role": "floor",
    "file": "images/捷運車站/mrt-room-highwall.png",
    "w": 1,
    "h": 6
  },
  {
    "id": "tile_mrt_room_highwall03",
    "name": "捷運灰高牆（加高）",
    "role": "floor",
    "file": "images/捷運車站/mrt-room-highwall03.png",
    "w": 1,
    "h": 9
  },
  {
    "id": "tile_mrt_room_pillar",
    "name": "捷運灰柱",
    "role": "floor",
    "file": "images/捷運車站/mrt-room-Pillar.png",
    "w": 1,
    "h": 4
  },
  {
    "id": "tile_mrt_pillar_a",
    "name": "捷運方柱",
    "role": "floor",
    "file": "images/捷運車站/pillar_A.png",
    "w": 2,
    "h": 8
  },
  {
    "id": "tile_mrt_pillar_a02",
    "name": "捷運方柱（加高）",
    "role": "floor",
    "file": "images/捷運車站/pillar_A02.png",
    "w": 2,
    "h": 10
  },
  {
    "id": "tile_mrt_platform_screen_doors",
    "name": "月台門",
    "role": "floor",
    "file": "images/捷運車站/mrt-platform-screen-doors.png",
    "w": 6,
    "h": 2,
    "seeThrough": true
  },
  {
    "id": "tile_mrt_glass_railing",
    "name": "玻璃圍欄",
    "role": "floor",
    "file": "images/捷運車站/mrt-glass-railing.png",
    "w": 3,
    "h": 2
  },
  {
    "id": "tile_mrt_ticket_gate",
    "name": "捷運閘門",
    "role": "floor",
    "file": "images/捷運車站/mrt-ticket-gate.png",
    "w": 3,
    "h": 2
  },
  {
    "id": "tile_mrt_gate_card_readers",
    "name": "閘門讀卡機",
    "role": "floor",
    "file": "images/捷運車站/mrt-gate-card-readers.png",
    "w": 3,
    "h": 2
  },
  {
    "id": "tile_mrt_gate_card_readers_small",
    "name": "閘門讀卡機（小）",
    "role": "floor",
    "file": "images/捷運車站/mrt-gate-card-readers-small.png",
    "w": 3,
    "h": 2
  },
  {
    "id": "tile_mrt_escalator_side",
    "name": "手扶梯（側面）",
    "role": "floor",
    "file": "images/捷運車站/mrt-escalator-side.png",
    "w": 6,
    "h": 6
  },
  {
    "id": "tile_mrt_escalator_side_cover",
    "name": "手扶梯（側面外殼）",
    "role": "floor",
    "file": "images/捷運車站/mrt-escalator-side-cover.png",
    "w": 6,
    "h": 6
  },
  {
    "id": "tile_mrt_escalator_front",
    "name": "手扶梯（正面）",
    "role": "floor",
    "file": "images/捷運車站/mrt-escalator-front.png",
    "w": 5,
    "h": 4,
    "flat": true
  },
  {
    "id": "tile_mrt_escalator_front_high",
    "name": "手扶梯（正面・高）",
    "role": "floor",
    "file": "images/捷運車站/mrt-escalator-front-high.png",
    "w": 5,
    "h": 8,
    "flat": true
  },
  {
    "id": "tile_mrt_escalator_front_high02",
    "name": "手扶梯（正面・加高）",
    "role": "floor",
    "file": "images/捷運車站/mrt-escalator-front-high02.png",
    "w": 5,
    "h": 11,
    "flat": true
  },
  {
    "id": "tile_mrt_escalator_front_high03",
    "name": "手扶梯（正面・高・灰牆）",
    "role": "floor",
    "file": "images/捷運車站/mrt-escalator-front-high03.png",
    "w": 5,
    "h": 8,
    "flat": true
  },
  {
    "id": "tile_mrt_escalator_front_high04",
    "name": "手扶梯（正面・加高・灰牆）",
    "role": "floor",
    "file": "images/捷運車站/mrt-escalator-front-high04.png",
    "w": 5,
    "h": 11,
    "flat": true
  },
  {
    "id": "tile_mrt_stairs_dark",
    "name": "樓梯（深色）",
    "role": "floor",
    "file": "images/捷運車站/mrt-stairs-dark.png",
    "w": 2,
    "h": 3,
    "flat": true
  },
  {
    "id": "tile_mrt_stairs_light",
    "name": "樓梯（淺色）",
    "role": "floor",
    "file": "images/捷運車站/mrt-stairs-light.png",
    "w": 2,
    "h": 3,
    "flat": true
  },
  {
    "id": "tile_mrt_train_car_head",
    "name": "車廂（車頭）",
    "role": "floor",
    "file": "images/捷運車站/mrt-train-car-head.png",
    "w": 26,
    "h": 4
  },
  {
    "id": "tile_mrt_train_car_middle",
    "name": "車廂（中段）",
    "role": "floor",
    "file": "images/捷運車站/mrt-train-car-middle.png",
    "w": 26,
    "h": 4
  },
  {
    "id": "tile_mrt_train_car_head_red",
    "name": "紅色車廂（車頭）",
    "role": "floor",
    "file": "images/捷運車站/mrt-train-car-head-red.png",
    "w": 26,
    "h": 4
  },
  {
    "id": "tile_mrt_train_car_middle_red",
    "name": "紅色車廂（中段）",
    "role": "floor",
    "file": "images/捷運車站/mrt-train-car-middle-red.png",
    "w": 26,
    "h": 4
  },
  {
    "id": "tile_mrt_train_car_head_purple",
    "name": "紫黑色車廂（車頭）",
    "role": "floor",
    "file": "images/捷運車站/mrt-train-car-head-purple.png",
    "w": 26,
    "h": 4
  },
  {
    "id": "tile_mrt_train_car_middle_purple",
    "name": "紫黑色車廂（中段）",
    "role": "floor",
    "file": "images/捷運車站/mrt-train-car-middle-purple.png",
    "w": 26,
    "h": 4
  },
  {
    "id": "tile_mrt_train_door",
    "name": "車門",
    "role": "floor",
    "file": "images/捷運車站/mrt-train-door.png",
    "w": 3,
    "h": 3
  },
  {
    "id": "tile_mrt_train_door_2",
    "name": "車門（款式2）",
    "role": "floor",
    "file": "images/捷運車站/mrt-train-door-2.png",
    "w": 3,
    "h": 3
  },
  {
    "id": "tile_mrt_exit_sign",
    "name": "出口指示牌",
    "role": "floor",
    "file": "images/捷運車站/mrt-exit-sign.png",
    "w": 3,
    "h": 1
  },
  {
    "id": "tile_mrt_info_board_map",
    "name": "告示牌（路線圖）",
    "role": "floor",
    "file": "images/捷運車站/mrt-info-board-map.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_mrt_info_board_notice",
    "name": "告示牌（公告）",
    "role": "floor",
    "file": "images/捷運車站/mrt-info-board-notice.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_mrt_ceiling_light",
    "name": "燈管",
    "role": "floor",
    "file": "images/捷運車站/mrt-ceiling-light.png",
    "w": 3,
    "h": 1
  },
  {
    "id": "tile_mrt_waiting_seats",
    "name": "候車椅（雙座）",
    "role": "floor",
    "file": "images/捷運車站/mrt-waiting-seats.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_mrt_recycling_bins",
    "name": "垃圾桶（分類）",
    "role": "floor",
    "file": "images/捷運車站/mrt-recycling-bins.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_mrt_planter",
    "name": "植栽",
    "role": "floor",
    "file": "images/捷運車站/mrt-planter.png",
    "w": 3,
    "h": 2
  },
  {
    "id": "tile_mrt_cardboard_boxes",
    "name": "紙箱堆",
    "role": "floor",
    "file": "images/捷運車站/mrt-cardboard-boxes.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_mrt_poster_moon_lake",
    "name": "海報（月之湖）",
    "attach": true,
    "role": "floor",
    "file": "images/捷運車站/mrt-poster-moon-lake.png",
    "w": 4,
    "h": 2
  },
  {
    "id": "tile_mrt_poster_moonlight",
    "name": "海報（月光）",
    "role": "floor",
    "file": "images/捷運車站/mrt-poster-moonlight.png",
    "w": 4,
    "h": 2
  },
  {
    "id": "tile_bg_backroom_floor03",
    "name": "後室地板（殘破）",
    "role": "floor",
    "file": "images/background/Back-room-floor03.png",
    "w": 3,
    "h": 3,
    "flat": true
  },
  {
    "id": "tile_bg_backroom_floor04",
    "name": "後室地板（殘破 2）",
    "role": "floor",
    "file": "images/background/Back-room-floor04.png",
    "w": 3,
    "h": 3,
    "flat": true
  },
  {
    "id": "tile_bg_backroom_wall02",
    "name": "後室牆面（寬）",
    "role": "floor",
    "file": "images/background/Back-room-wall02.png",
    "w": 3,
    "h": 3
  },
  {
    "id": "tile_bg_backroom_wall02_dmg_light",
    "name": "後室牆面（輕微破損）",
    "role": "floor",
    "file": "images/background/Back-room-wall02-damage-light.png",
    "w": 3,
    "h": 3
  },
  {
    "id": "tile_bg_backroom_wall02_dmg_medium",
    "name": "後室牆面（中度破損）",
    "role": "floor",
    "file": "images/background/Back-room-wall02-damage-medium.png",
    "w": 3,
    "h": 3
  },
  {
    "id": "tile_bg_backroom_wall02_dmg_heavy",
    "name": "後室牆面（嚴重破損）",
    "role": "floor",
    "file": "images/background/Back-room-wall02-damage-heavy.png",
    "w": 3,
    "h": 3
  },
  {
    "id": "tile_bg_electric_light",
    "name": "日光燈",
    "attach": true,
    "role": "floor",
    "file": "images/background/electric-light.png",
    "w": 2,
    "h": 1
  },
  {
    "id": "tile_bg_road_signs",
    "name": "指示看板",
    "attach": true,
    "role": "floor",
    "file": "images/background/Road-signs.png",
    "w": 5,
    "h": 1
  },
  {
    "id": "tile_bg_word_y28",
    "name": "看板文字（Y2-26／Y28 出口）",
    "role": "floor",
    "file": "images/background/word-y28.png",
    "w": 5,
    "h": 1
  },
  {
    "id": "tile_dmg_pillar_damaged",
    "name": "大廳柱子（破損）",
    "role": "floor",
    "file": "images/破損建築/pillar-damaged.png",
    "w": 2,
    "h": 8
  },
  {
    "id": "tile_dmg_floor_crack_cross",
    "name": "地面裂痕（交叉）",
    "role": "floor",
    "file": "images/破損建築/floor-crack-cross.png",
    "w": 2,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_dmg_floor_crack_fork",
    "name": "地面裂痕（分岔）",
    "role": "floor",
    "file": "images/破損建築/floor-crack-fork.png",
    "w": 3,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_dmg_floor_crack_stained",
    "name": "地面裂痕（污漬）",
    "role": "floor",
    "file": "images/破損建築/floor-crack-stained.png",
    "w": 2,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_dmg_floor_stain_seep",
    "name": "地面污漬（滲漏）",
    "role": "floor",
    "file": "images/破損建築/floor-stain-seep.png",
    "w": 3,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_dmg_floor_stain_smudge",
    "name": "地面污漬（擦痕）",
    "role": "floor",
    "file": "images/破損建築/floor-stain-smudge.png",
    "w": 3,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_dmg_rubble_brick_chunks",
    "name": "碎磚塊",
    "role": "floor",
    "file": "images/破損建築/rubble-brick-chunks.png",
    "w": 2,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_dmg_rubble_chips_02",
    "name": "碎石屑 2",
    "role": "floor",
    "file": "images/破損建築/rubble-chips-02.png",
    "w": 2,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_dmg_rubble_scatter_02",
    "name": "碎石散落 2",
    "role": "floor",
    "file": "images/破損建築/rubble-scatter-02.png",
    "w": 3,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_dmg_rubble_slab_fragments",
    "name": "水泥板碎片",
    "role": "floor",
    "file": "images/破損建築/rubble-slab-fragments.png",
    "w": 2,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_dmg_rubble_wall_chunks",
    "name": "牆壁碎塊",
    "role": "floor",
    "file": "images/破損建築/rubble-wall-chunks.png",
    "w": 2,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_dmg_rubble_rebar_chunk",
    "name": "鋼筋水泥塊",
    "role": "floor",
    "file": "images/破損建築/rubble-rebar-chunk.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "color_muvkb68t",
    "name": "色塊",
    "role": "floor",
    "color": "#000000",
    "w": 1,
    "h": 1,
    "systemColor": true,
    "flat": true
  },
  {
    "id": "tile_bg_backroom_floor05",
    "name": "後室地板（左緣）",
    "role": "floor",
    "file": "images/background/Back-room-floor05.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_bg_backroom_floor06",
    "name": "後室地板（右緣）",
    "role": "floor",
    "file": "images/background/Back-room-floor06.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_bg_anomalous_core",
    "name": "異質核心",
    "role": "floor",
    "file": "images/background/Anomalous-Core.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_bg_backroom_pillar3",
    "name": "後室柱子（裂損）",
    "role": "floor",
    "file": "images/background/Back-room-Pillar3.png",
    "w": 1,
    "h": 4
  },
  {
    "id": "tile_bg_pillar",
    "name": "大廳柱子（原版）",
    "role": "floor",
    "file": "images/background/pillar.png",
    "w": 2,
    "h": 8
  },
  {
    "id": "tile_bg_pillar02",
    "name": "大廳柱子（裂損）",
    "role": "floor",
    "file": "images/background/pillar02.png",
    "w": 2,
    "h": 8
  },
  {
    "id": "tile_bg_pillar03",
    "name": "大廳柱子（水晶突出）",
    "role": "floor",
    "file": "images/background/pillar03.png",
    "w": 2,
    "h": 8
  },
  {
    "id": "tile_bg_pillar04",
    "name": "大廳柱子（水晶嵌入）",
    "role": "floor",
    "file": "images/background/pillar04.png",
    "w": 2,
    "h": 8
  },
  {
    "id": "tile_new_decor_oil_tank",
    "name": "油箱",
    "role": "floor",
    "file": "images/item-decorate/oil-tank.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_bg_backroom_wall02_half",
    "name": "後室半牆",
    "role": "floor",
    "file": "images/background/Back-room-wall02-half.png",
    "w": 3,
    "h": 3
  },
  {
    "id": "tile_bg_backroom_wall02_hole",
    "name": "後室牆面（門洞）",
    "role": "floor",
    "file": "images/background/Back-room-wall02-hole.png",
    "w": 3,
    "h": 3
  },
  {
    "id": "tile_bg_backroom_door_wood",
    "name": "後室木門",
    "role": "floor",
    "file": "images/background/Back-room-door-v2.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_cvs_famiport",
    "name": "多媒體事務機（綠）",
    "role": "floor",
    "file": "images/convenience-store/cvs-famiport.png",
    "w": 1,
    "h": 3
  },
  {
    "id": "tile_cvs_ibon_kiosk",
    "name": "多媒體事務機（灰）",
    "role": "floor",
    "file": "images/convenience-store/cvs-ibon-kiosk.png",
    "w": 1,
    "h": 3
  },
  {
    "id": "tile_cvs_ice_cream_freezer",
    "name": "冰品櫃",
    "role": "floor",
    "file": "images/convenience-store/cvs-ice-cream-freezer.png",
    "w": 3,
    "h": 3
  },
  {
    "id": "tile_cvs_checkout_counter",
    "name": "結帳櫃台",
    "role": "floor",
    "file": "images/convenience-store/cvs-checkout-counter.png",
    "w": 5,
    "h": 3
  },
  {
    "id": "tile_cvs_counter_extension",
    "name": "櫃台（延伸段）",
    "role": "floor",
    "file": "images/convenience-store/cvs-counter-extension.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_cvs_back_counter",
    "name": "背後櫃（菸櫃＋微波爐＋茶葉蛋）",
    "role": "floor",
    "file": "images/convenience-store/cvs-back-counter.png",
    "w": 6,
    "h": 3
  },
  {
    "id": "tile_cvs_snack_shelf",
    "name": "零食櫃",
    "role": "floor",
    "file": "images/convenience-store/cvs-snack-shelf.png",
    "w": 3,
    "h": 3
  },
  {
    "id": "tile_cvs_drink_cooler",
    "name": "飲料櫃",
    "role": "floor",
    "file": "images/convenience-store/cvs-drink-cooler.png",
    "w": 3,
    "h": 3
  },
  {
    "id": "tile_cvs_sign_home_mart",
    "name": "招牌（HOME Mart）",
    "attach": true,
    "role": "floor",
    "file": "images/convenience-store/cvs-sign-home-mart.png",
    "w": 8,
    "h": 1
  },
  {
    "id": "tile_cvs_sign_twelve",
    "name": "招牌（TWELVE）",
    "role": "floor",
    "file": "images/convenience-store/cvs-sign-twelve.png",
    "w": 8,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_street_ubike",
    "name": "公共自行車",
    "role": "floor",
    "file": "images/street/street-ubike.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_street_scooter_delivery_green",
    "name": "外送機車（綠）",
    "role": "floor",
    "file": "images/street/street-scooter-delivery-green.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_street_scooter_delivery_pink",
    "name": "外送機車（粉）",
    "role": "floor",
    "file": "images/street/street-scooter-delivery-pink.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_street_capsule_toy_machines",
    "name": "扭蛋機（六台）",
    "role": "floor",
    "file": "images/street/street-capsule-toy-machines.png",
    "w": 3,
    "h": 3
  },
  {
    "id": "tile_street_utility_box_painted",
    "name": "變電箱（彩繪）",
    "role": "floor",
    "file": "images/street/street-utility-box-painted.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_street_utility_box",
    "name": "變電箱（綠）",
    "role": "floor",
    "file": "images/street/street-utility-box.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_street_folding_table",
    "name": "摺疊桌",
    "role": "floor",
    "file": "images/street/street-folding-table.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_street_plastic_stool",
    "name": "紅色塑膠椅",
    "role": "floor",
    "file": "images/street/street-plastic-stool.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_street_plastic_stools_stacked",
    "name": "紅色塑膠椅（疊放）",
    "role": "floor",
    "file": "images/street/street-plastic-stools-stacked.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_street_bottle_red",
    "name": "紅色玻璃瓶",
    "role": "floor",
    "file": "images/street/street-bottle-red.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_street_bollard_red",
    "name": "車阻（紅白）",
    "role": "floor",
    "file": "images/street/street-bollard-red.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_street_bollard_yellow",
    "name": "車阻（黃黑）",
    "role": "floor",
    "file": "images/street/street-bollard-yellow.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_street_sign_no_entry",
    "name": "標誌：禁止進入",
    "role": "floor",
    "file": "images/street/street-sign-no-entry.png",
    "w": 1,
    "h": 3
  },
  {
    "id": "tile_street_sign_stop",
    "name": "標誌：停",
    "role": "floor",
    "file": "images/street/street-sign-stop.png",
    "w": 1,
    "h": 3
  },
  {
    "id": "tile_street_sign_scooter_lanes",
    "name": "標誌：機車左轉／直行",
    "role": "floor",
    "file": "images/street/street-sign-scooter-lanes.png",
    "w": 1,
    "h": 3
  },
  {
    "id": "tile_street_sign_two_stage_turn",
    "name": "標誌：機慢車兩段左轉",
    "role": "floor",
    "file": "images/street/street-sign-two-stage-turn.png",
    "w": 1,
    "h": 3
  },
  {
    "id": "tile_street_sign_turn_right",
    "name": "標誌：右轉",
    "role": "floor",
    "file": "images/street/street-sign-turn-right.png",
    "w": 1,
    "h": 3
  },
  {
    "id": "tile_street_sign_no_left_turn",
    "name": "標誌：禁止左轉",
    "role": "floor",
    "file": "images/street/street-sign-no-left-turn.png",
    "w": 1,
    "h": 3
  },
  {
    "id": "tile_street_sign_speed_limit_50",
    "name": "標誌：速限 50",
    "role": "floor",
    "file": "images/street/street-sign-speed-limit-50.png",
    "w": 1,
    "h": 3
  },
  {
    "id": "tile_street_traffic_light",
    "name": "紅綠燈",
    "role": "floor",
    "file": "images/street/street-traffic-light.png",
    "w": 1,
    "h": 3
  },
  {
    "id": "tile_street_name_sign_pole",
    "name": "路名牌＋行人號誌（中正路）",
    "role": "floor",
    "file": "images/street/street-name-sign-pole.png",
    "w": 3,
    "h": 5
  },
  {
    "id": "tile_street_crosswalk",
    "name": "斑馬線",
    "role": "floor",
    "file": "images/street/street-crosswalk.png",
    "w": 2,
    "h": 4,
    "flat": true
  },
  {
    "id": "tile_street_area_map_board",
    "name": "周邊地圖看板",
    "role": "floor",
    "file": "images/street/street-area-map-board.png",
    "w": 4,
    "h": 4
  },
  {
    "id": "tile_street_stall_steak",
    "name": "攤車：平價牛排",
    "role": "floor",
    "file": "images/street/street-stall-steak.png",
    "w": 3,
    "h": 4
  },
  {
    "id": "tile_street_stall_noodles",
    "name": "攤車：陽春麵",
    "role": "floor",
    "file": "images/street/street-stall-noodles.png",
    "w": 4,
    "h": 4
  },
  {
    "id": "tile_street_stall_drinks",
    "name": "攤車：飲料",
    "role": "floor",
    "file": "images/street/street-stall-drinks.png",
    "w": 4,
    "h": 4
  },
  {
    "id": "tile_mrt_exit_2",
    "name": "捷運出口 2",
    "role": "floor",
    "file": "images/捷運車站/mrt-exit-2.png",
    "w": 5,
    "h": 6
  },
  {
    "id": "tile_mrt_exit_2_sealed",
    "name": "捷運出口 2（封鎖）",
    "role": "floor",
    "file": "images/捷運車站/mrt-exit-2-sealed.png",
    "w": 5,
    "h": 6
  },
  {
    "id": "tile_mrt_map_kiosk",
    "name": "路網圖看板",
    "role": "floor",
    "file": "images/捷運車站/mrt-map-kiosk.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_bg_backroom_wall02_dmg_crack",
    "name": "後室牆面（裂縫）",
    "role": "floor",
    "file": "images/background/Back-room-wall02-damage-03.png",
    "w": 3,
    "h": 3
  },
  {
    "id": "tile_bg_backroom_wall02_hole2",
    "name": "後室牆面（破洞）",
    "role": "floor",
    "file": "images/background/Back-room-wall02-hole2.png",
    "w": 3,
    "h": 3
  },
  {
    "id": "tile_street_claw_machine",
    "name": "夾娃娃機",
    "role": "floor",
    "file": "images/street/street-claw-machine.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_poolcore_wall_corner",
    "name": "池核｜牆角磁磚",
    "role": "floor",
    "file": "images/Poolcore/poolcore-wall-corner.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_poolcore_wall_vertical",
    "name": "池核｜直向牆面",
    "role": "floor",
    "file": "images/Poolcore/poolcore-wall-vertical.png",
    "w": 1,
    "h": 3,
    "flat": true
  },
  {
    "id": "tile_poolcore_floor_blue",
    "name": "池核｜藍色地磚",
    "role": "floor",
    "file": "images/Poolcore/poolcore-floor-blue.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_poolcore_floor_gradient",
    "name": "池核｜漸層地磚",
    "role": "floor",
    "file": "images/Poolcore/poolcore-floor-gradient.png",
    "w": 1,
    "h": 2,
    "water": {
      "depth": 25,
      "speed": 70,
      "see": 45
    },
    "flat": true
  },
  {
    "id": "tile_poolcore_deep_water_gradient",
    "name": "池核｜深水漸層",
    "role": "floor",
    "file": "images/Poolcore/poolcore-deep-water-gradient.png",
    "w": 1,
    "h": 7,
    "flat": true
  },
  {
    "id": "tile_poolcore_deep_water",
    "name": "池核｜深色水面",
    "role": "floor",
    "file": "images/Poolcore/poolcore-deep-water.png",
    "w": 3,
    "h": 3,
    "flat": true
  },
  {
    "id": "tile_poolcore_wall_wide",
    "name": "池核｜橫向牆面",
    "role": "floor",
    "file": "images/Poolcore/poolcore-wall-wide.png",
    "w": 2,
    "h": 3,
    "flat": true
  },
  {
    "id": "tile_poolcore_wall_edge",
    "name": "池核｜牆面收邊",
    "role": "floor",
    "file": "images/Poolcore/poolcore-wall-edge.png",
    "w": 2,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_poolcore_floor_pale",
    "name": "池核｜淺色地磚",
    "role": "floor",
    "file": "images/Poolcore/poolcore-floor-pale.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_poolcore_wall_edge_wide",
    "name": "池核｜寬版牆面收邊",
    "role": "floor",
    "file": "images/Poolcore/poolcore-wall-edge-wide.png",
    "w": 2,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_mv1cfh6l",
    "name": "poolcore-wall-corner02",
    "role": "floor",
    "file": "images/Poolcore/poolcore-wall-corner02.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_mv1cftaj",
    "name": "poolcore-wall-edge-wide02",
    "role": "floor",
    "file": "images/Poolcore/poolcore-wall-edge-wide02.png",
    "w": 2,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_poolcore_life_ring_blue",
    "name": "池核｜藍白救生圈",
    "role": "floor",
    "file": "images/Poolcore/Poolcore-life-ring_blue.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_poolcore_life_ring_red",
    "name": "池核｜紅白救生圈",
    "role": "floor",
    "file": "images/Poolcore/Poolcore-life-ring_red.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_poolcore_kelp_curved",
    "name": "Poolcore | Curved Kelp",
    "role": "floor",
    "file": "images/Poolcore/poolcore-kelp-curved.png",
    "w": 2,
    "h": 6,
    "flat": true
  },
  {
    "id": "tile_poolcore_kelp_tall",
    "name": "Poolcore | Tall Kelp",
    "role": "floor",
    "file": "images/Poolcore/poolcore-kelp-tall.png",
    "w": 2,
    "h": 9,
    "flat": true
  },
  {
    "id": "tile_poolcore_kelp_slender",
    "name": "Poolcore | Slender Kelp",
    "role": "floor",
    "file": "images/Poolcore/poolcore-kelp-slender.png",
    "w": 2,
    "h": 7,
    "flat": true
  },
  {
    "id": "tile_poolcore_waterline_wall",
    "name": "池核｜條紋水線牆",
    "role": "floor",
    "file": "images/Poolcore/poolcore-waterline-wall.png",
    "w": 2,
    "h": 3,
    "flat": true
  },
  {
    "id": "tile_poolcore_floor_l",
    "name": "池核｜地板（大）",
    "role": "floor",
    "file": "images/Poolcore/poolcore_floor_L.png",
    "w": 3,
    "h": 3,
    "flat": true
  },
  {
    "id": "tile_poolcore_floor_m",
    "name": "池核｜地板（中）",
    "role": "floor",
    "file": "images/Poolcore/poolcore_floor_M.png",
    "w": 2,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_poolcore_floor_s",
    "name": "池核｜地板（小）",
    "role": "floor",
    "file": "images/Poolcore/poolcore_floor_S.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_poolcore_pillar",
    "name": "池核｜柱子",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_Pillar.png",
    "w": 2,
    "h": 5
  },
  {
    "id": "tile_poolcore_ammo_crate",
    "name": "池核｜彈藥箱",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_ammo-crate.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_poolcore_backpack",
    "name": "池核｜背包",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_Backpack.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_poolcore_camp_bed",
    "name": "池核｜行軍床",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_camp-bed.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_poolcore_camp_bed_v",
    "name": "池核｜行軍床（直）",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_camp-bed-vertical.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_poolcore_camp_bed_fail",
    "name": "池核｜行軍床（直・壞掉）",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_camp-bed-fail.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_poolcore_camp_bed_fail02",
    "name": "池核｜行軍床（壞掉）",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_camp-bed-fail02.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_mv1ejvf0",
    "name": "Back-room-wall03",
    "role": "floor",
    "file": "images/background/Back-room-wall03.png",
    "w": 1,
    "h": 5,
    "flat": true
  },
  {
    "id": "tile_mv1ek330",
    "name": "Back-room-wall - 04",
    "role": "floor",
    "file": "images/background/Back-room-wall - 04.png",
    "w": 1,
    "h": 3,
    "flat": true
  },
  {
    "id": "tile_field_ammo_crate_open",
    "name": "彈藥箱（打開）",
    "role": "floor",
    "file": "images/field-camp/ammo-crate-open.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_field_ammo_crate_empty",
    "name": "彈藥箱（空）",
    "role": "floor",
    "file": "images/field-camp/ammo-crate_empty.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_field_supply_box",
    "name": "物資箱",
    "role": "floor",
    "file": "images/field-camp/field-base-01.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_obstacle_ore_small",
    "name": "小型異質礦",
    "role": "floor",
    "file": "images/item-obstacle/09-ore-small.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_obstacle_ore_large",
    "name": "大型異質礦",
    "role": "floor",
    "file": "images/item-obstacle/10-ore-large.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_obstacle_ore_rare",
    "name": "稀有紫晶礦",
    "role": "floor",
    "file": "images/item-obstacle/11-ore-rare.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_obstacle_ore_coal",
    "name": "煤礦",
    "role": "floor",
    "file": "images/item-obstacle/15-ore-coal.png",
    "w": 4,
    "h": 3
  },
  {
    "id": "tile_obstacle_ore_tin",
    "name": "錫礦",
    "role": "floor",
    "file": "images/item-obstacle/16-ore-tin.png",
    "w": 6,
    "h": 6
  },
  {
    "id": "tile_obstacle_ore_limestone",
    "name": "石灰岩",
    "role": "floor",
    "file": "images/item-obstacle/17-ore-limestone.png",
    "w": 4,
    "h": 4
  },
  {
    "id": "tile_obstacle_ore_manganese",
    "name": "錳礦",
    "role": "floor",
    "file": "images/item-obstacle/18-ore-manganese.png",
    "w": 4,
    "h": 4
  },
  {
    "id": "tile_obstacle_rock_small_01",
    "name": "小石頭 1",
    "role": "floor",
    "file": "images/item-obstacle/rock-small-01.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_obstacle_rock_small_02",
    "name": "小石頭 2（兩塊）",
    "role": "floor",
    "file": "images/item-obstacle/rock-small-02.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_obstacle_rock_small_03",
    "name": "小石頭 3（兩塊）",
    "role": "floor",
    "file": "images/item-obstacle/rock-small-03.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_obstacle_rock_medium_01",
    "name": "中石頭 1",
    "role": "floor",
    "file": "images/item-obstacle/rock-medium-01.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_obstacle_rock_medium_02",
    "name": "中石頭 2（帶小塊）",
    "role": "floor",
    "file": "images/item-obstacle/rock-medium-02.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_obstacle_rock_big_01",
    "name": "大石頭 1",
    "role": "floor",
    "file": "images/item-obstacle/rock-big-01.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_obstacle_rock_big_02",
    "name": "大石頭 2（帶小塊）",
    "role": "floor",
    "file": "images/item-obstacle/rock-big-02.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_interactive_storage_locker",
    "name": "置物箱（鎖住）",
    "role": "floor",
    "file": "images/scene-props/storage-locker-closed.png",
    "w": 3,
    "h": 3
  },
  {
    "id": "tile_interactive_storage_locker_open",
    "name": "置物箱（開啟）",
    "role": "floor",
    "file": "images/scene-props/storage-locker-open.png",
    "w": 3,
    "h": 3
  },
  {
    "id": "tile_interactive_power_switch_on",
    "name": "電源開關（開）",
    "attach": true,
    "role": "floor",
    "file": "images/scene-props/power-switch-on.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_interactive_power_switch_off",
    "name": "電源開關（關）",
    "attach": true,
    "role": "floor",
    "file": "images/scene-props/power-switch-off.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_interactive_flare_ammo",
    "name": "照明彈",
    "role": "floor",
    "file": "images/items/flare-ammo.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_interactive_storage_locker_key",
    "name": "置物箱鑰匙（可拾取）",
    "role": "floor",
    "file": "images/items/storage-locker-key.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_interactive_electric_light_02",
    "name": "electric-light-02（電源控制燈）",
    "attach": true,
    "role": "floor",
    "file": "images/background/electric-light-02.png",
    "w": 2,
    "h": 1
  },
  {
    "id": "tile_interactive_electric_light_02_blue",
    "name": "electric-light-02（電源控制燈・藍光）",
    "role": "floor",
    "file": "images/background/electric-light-02-blue.png",
    "w": 2,
    "h": 1,
    "poweredLight": true,
    "lightColor": "200,228,255"
  },
  {
    "id": "tile_interactive_pickup_battery",
    "name": "拾取亮點（電池）",
    "role": "floor",
    "file": "images/items/battery.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_interactive_pickup_almond_water",
    "name": "拾取亮點（杏仁水）",
    "role": "floor",
    "file": "images/items/almond-water-small.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_mv5my8dk",
    "name": "electric-light-02",
    "attach": true,
    "role": "floor",
    "file": "images/background/electric-light-02.png",
    "w": 2,
    "h": 1
  },
  {
    "id": "tile_obstacle_irongate",
    "name": "滑動鐵門",
    "role": "floor",
    "file": "images/item-obstacle/12-irongate.png",
    "w": 4,
    "h": 2
  },
  {
    "id": "tile_hq_monitor_wall",
    "name": "監控大螢幕",
    "attach": true,
    "role": "floor",
    "file": "images/指揮部/hq-monitor-wall.png",
    "w": 5,
    "h": 3
  },
  {
    "id": "tile_hq_briefing_board",
    "name": "作戰白板",
    "role": "floor",
    "file": "images/指揮部/hq-briefing-board.png",
    "w": 4,
    "h": 3
  },
  {
    "id": "tile_hq_command_table",
    "name": "作戰指揮桌",
    "role": "floor",
    "file": "images/指揮部/hq-command-table.png",
    "w": 5,
    "h": 3
  },
  {
    "id": "tile_hq_computer_desk",
    "name": "電腦辦公桌",
    "role": "floor",
    "file": "images/指揮部/hq-computer-desk.png",
    "w": 4,
    "h": 3
  },
  {
    "id": "tile_hq_desk_vertical",
    "name": "辦公桌（直放）",
    "role": "floor",
    "file": "images/指揮部/hq-desk-vertical.png",
    "w": 2,
    "h": 5
  },
  {
    "id": "tile_hq_corkboard",
    "name": "軟木公告欄",
    "attach": true,
    "role": "floor",
    "file": "images/指揮部/hq-corkboard.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_hq_wall_side",
    "name": "指揮部牆面（側邊）",
    "role": "floor",
    "file": "images/指揮部/hq-wall-side.png",
    "w": 1,
    "h": 4
  },
  {
    "id": "tile_hq_server_rack",
    "name": "伺服器機櫃",
    "role": "floor",
    "file": "images/指揮部/hq-server-rack.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_hq_potted_plant",
    "name": "盆栽",
    "role": "floor",
    "file": "images/指揮部/hq-potted-plant.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_hq_office_chair_front",
    "name": "辦公椅（正面）",
    "role": "floor",
    "file": "images/指揮部/hq-office-chair-front.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_hq_office_chair_back",
    "name": "辦公椅（背面）",
    "role": "floor",
    "file": "images/指揮部/hq-office-chair-back.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_hq_sign",
    "name": "指揮部門牌",
    "attach": true,
    "role": "floor",
    "file": "images/指揮部/hq-sign.png",
    "w": 2,
    "h": 1
  },
  {
    "id": "tile_hq_poster",
    "name": "小海報",
    "attach": true,
    "role": "floor",
    "file": "images/指揮部/hq-poster.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_hq_floor",
    "name": "指揮部地板",
    "role": "floor",
    "file": "images/指揮部/hq-floor.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_hq_stairs",
    "name": "樓梯",
    "role": "floor",
    "file": "images/指揮部/hq-stairs.png",
    "w": 2,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_research_lab_tools_tray",
    "name": "研究部｜實驗工具盤",
    "role": "floor",
    "file": "images/研究部/research-tools-tray.png",
    "w": 2,
    "h": 1
  },
  {
    "id": "tile_research_lab_sample_storage",
    "name": "研究部｜樣本收納架",
    "role": "floor",
    "file": "images/研究部/research-sample-storage.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_research_lab_crystal_containment_pod",
    "name": "研究部｜晶體收容艙",
    "role": "floor",
    "file": "images/研究部/research-crystal-containment-pod.png",
    "w": 2,
    "h": 4
  },
  {
    "id": "tile_research_lab_microscope_workstation",
    "name": "研究部｜顯微鏡工作台",
    "role": "floor",
    "file": "images/研究部/research-microscope-workstation.png",
    "w": 3,
    "h": 4
  },
  {
    "id": "tile_research_lab_analysis_table",
    "name": "研究部｜實驗分析桌",
    "role": "floor",
    "file": "images/研究部/research-analysis-table.png",
    "w": 5,
    "h": 3
  },
  {
    "id": "tile_research_lab_specimen_cabinet",
    "name": "研究部｜樣本櫃",
    "role": "floor",
    "file": "images/研究部/research-specimen-cabinet.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_research_lab_control_workstation",
    "name": "研究部｜研究控制台",
    "role": "floor",
    "file": "images/研究部/research-control-workstation.png",
    "w": 4,
    "h": 3
  },
  {
    "id": "tile_mv9qoz8k",
    "name": "Research-Department",
    "attach": true,
    "role": "floor",
    "file": "images/研究部/Research-Department.png",
    "w": 2,
    "h": 1
  },
  {
    "id": "tile_street_drink_shop_narrow",
    "name": "飲料店：窄型櫃台（可互動）",
    "role": "floor",
    "file": "images/street/drink-shop-narrow.png",
    "w": 1,
    "h": 3
  },
  {
    "id": "tile_street_drink_shop_small",
    "name": "飲料店：小型店面（可互動）",
    "role": "floor",
    "file": "images/street/drink-shop-small.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_street_drink_shop_wide",
    "name": "飲料店：寬型店面（可互動）",
    "role": "floor",
    "file": "images/street/drink-shop-wide.png",
    "w": 3,
    "h": 3
  },
  {
    "id": "tile_mvb9505y",
    "name": "Back-room-wall-020",
    "role": "floor",
    "file": "images/background/Back-room-wall-020.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_bg_backroom_wall02_breakable",
    "name": "後室牆面（可炸開）",
    "role": "floor",
    "file": "images/background/Back-room-wall02.png",
    "w": 3,
    "h": 3
  },
  {
    "id": "tile_bg_backroom_wall02_secret",
    "name": "後室牆面（可炸開・隱藏區）",
    "role": "floor",
    "file": "images/background/Back-room-wall02.png",
    "w": 3,
    "h": 3
  },
  {
    "id": "tile_bg_backroom_wall02_crack_breakable",
    "name": "後室牆面（裂縫・可炸開）",
    "role": "floor",
    "file": "images/background/Back-room-wall02-damage-03.png",
    "w": 3,
    "h": 3
  },
  {
    "id": "tile_bg_backroom_wall02_crack_secret",
    "name": "後室牆面（裂縫・可炸開・隱藏區）",
    "role": "floor",
    "file": "images/background/Back-room-wall02-damage-03.png",
    "w": 3,
    "h": 3
  },
  {
    "id": "tile_mrt_room_wallx3",
    "name": "捷運灰牆X3",
    "role": "floor",
    "file": "images/捷運車站/mrt-room-wallX3.png",
    "w": 3,
    "h": 4
  },
  {
    "id": "tile_mrt_room_wallx3_crack",
    "name": "捷運灰牆X3（裂縫）",
    "role": "floor",
    "file": "images/捷運車站/mrt-room-wallX3-crack.png",
    "w": 3,
    "h": 4
  },
  {
    "id": "tile_mrt_room_wallx3_hole",
    "name": "捷運灰牆X3（破洞）",
    "role": "floor",
    "file": "images/捷運車站/mrt-room-wallX3-hole.png",
    "w": 3,
    "h": 4
  },
  {
    "id": "tile_mrt_room_wallx3_breakable",
    "name": "捷運灰牆X3（可炸開）",
    "role": "floor",
    "file": "images/捷運車站/mrt-room-wallX3.png",
    "w": 3,
    "h": 4
  },
  {
    "id": "tile_mrt_room_wallx3_secret",
    "name": "捷運灰牆X3（可炸開・隱藏區）",
    "role": "floor",
    "file": "images/捷運車站/mrt-room-wallX3.png",
    "w": 3,
    "h": 4
  },
  {
    "id": "tile_mrt_room_wallx3_crack_breakable",
    "name": "捷運灰牆X3（裂縫・可炸開）",
    "role": "floor",
    "file": "images/捷運車站/mrt-room-wallX3-crack.png",
    "w": 3,
    "h": 4
  },
  {
    "id": "tile_mrt_room_wallx3_crack_secret",
    "name": "捷運灰牆X3（裂縫・可炸開・隱藏區）",
    "role": "floor",
    "file": "images/捷運車站/mrt-room-wallX3-crack.png",
    "w": 3,
    "h": 4
  },
  {
    "id": "tile_mrt_room_highwallx6",
    "name": "捷運高牆X6",
    "role": "floor",
    "file": "images/捷運車站/mrt-room-highwallX6.png",
    "w": 6,
    "h": 6
  },
  {
    "id": "tile_mrt_room_highwallx6_crack_small",
    "name": "捷運高牆X6（小裂縫）",
    "role": "floor",
    "file": "images/捷運車站/mrt-room-highwallX6-crack-small.png",
    "w": 6,
    "h": 6
  },
  {
    "id": "tile_mrt_room_highwallx6_crack_large",
    "name": "捷運高牆X6（大裂縫）",
    "role": "floor",
    "file": "images/捷運車站/mrt-room-highwallX6-crack-large.png",
    "w": 6,
    "h": 6
  },
  {
    "id": "tile_mrt_room_highwallx6_crack_large02",
    "name": "捷運高牆X6（大裂縫02）",
    "role": "floor",
    "file": "images/捷運車站/mrt-room-highwallX6-crack-large02.png",
    "w": 6,
    "h": 6
  },
  {
    "id": "tile_mrt_room_highwallx6_hole",
    "name": "捷運高牆X6（破洞）",
    "role": "floor",
    "file": "images/捷運車站/mrt-room-highwallX6-hole.png",
    "w": 6,
    "h": 6
  },
  {
    "id": "tile_mrt_room_highwallx6_breached",
    "name": "捷運高牆X6（全破）",
    "role": "floor",
    "file": "images/捷運車站/mrt-room-highwallX6-breached.png",
    "w": 6,
    "h": 6
  },
  {
    "id": "tile_mrt_room_highwallx6_breakable",
    "name": "捷運高牆X6（可炸開）",
    "role": "floor",
    "file": "images/捷運車站/mrt-room-highwallX6.png",
    "w": 6,
    "h": 6
  },
  {
    "id": "tile_mrt_room_highwallx6_secret",
    "name": "捷運高牆X6（可炸開・隱藏區）",
    "role": "floor",
    "file": "images/捷運車站/mrt-room-highwallX6.png",
    "w": 6,
    "h": 6
  },
  {
    "id": "tile_mrt_room_highwallx6_crack_breakable",
    "name": "捷運高牆X6（裂縫・可炸開）",
    "role": "floor",
    "file": "images/捷運車站/mrt-room-highwallX6-crack-large02.png",
    "w": 6,
    "h": 6
  },
  {
    "id": "tile_mrt_room_highwallx6_crack_secret",
    "name": "捷運高牆X6（裂縫・可炸開・隱藏區）",
    "role": "floor",
    "file": "images/捷運車站/mrt-room-highwallX6-crack-large02.png",
    "w": 6,
    "h": 6
  },
  {
    "id": "tile_cvs_checkout_counter_backroom",
    "name": "後室便利商店櫃台（後室商店）",
    "role": "floor",
    "file": "images/convenience-store/cvs-checkout-counter.png",
    "w": 5,
    "h": 3
  },
  {
    "id": "tile_bg_extra_chained_door",
    "name": "鎖鏈木門",
    "role": "floor",
    "file": "images/background/Back-room-door-chained.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_memory_door_red",
    "name": "回憶之門（雷德・淡紅）",
    "role": "floor",
    "file": "images/background/memory-doors/memory-door-red.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_memory_door_winter",
    "name": "回憶之門（溫特・藍）",
    "role": "floor",
    "file": "images/background/memory-doors/memory-door-winter.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_memory_door_eldrin",
    "name": "回憶之門（艾德林・淡黃綠）",
    "role": "floor",
    "file": "images/background/memory-doors/memory-door-eldrin.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_memory_door_avaren",
    "name": "回憶之門（阿瓦倫・灰黑）",
    "role": "floor",
    "file": "images/background/memory-doors/memory-door-avaren.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_memory_door_col",
    "name": "回憶之門（柯林・米黃）",
    "role": "floor",
    "file": "images/background/memory-doors/memory-door-col.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_bg_extra_floor02_extra",
    "name": "後室地板（變化 02）",
    "role": "floor",
    "file": "images/background/Back-room-floor02.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_bg_extra_high_pillar",
    "name": "後室高柱",
    "role": "floor",
    "file": "images/background/Back-room-highPillar.png",
    "w": 1,
    "h": 7
  },
  {
    "id": "tile_bg_extra_high_wall",
    "name": "後室高牆",
    "role": "floor",
    "file": "images/background/Back-room-highwall.png",
    "w": 1,
    "h": 6
  },
  {
    "id": "tile_bg_extra_high_pillar02",
    "name": "後室高柱（加高）",
    "role": "floor",
    "file": "images/background/Back-room-highPillar02.png",
    "w": 1,
    "h": 10
  },
  {
    "id": "tile_bg_extra_high_wall02",
    "name": "後室高牆（加高）",
    "role": "floor",
    "file": "images/background/Back-room-highwall02.png",
    "w": 1,
    "h": 9
  },
  {
    "id": "tile_bg_extra_oil_drum_background",
    "name": "油桶（背景素材）",
    "role": "floor",
    "file": "images/item-decorate/Oil_drum_V2.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_bg_extra_traffic_cone_01",
    "name": "交通錐 01",
    "role": "floor",
    "file": "images/background/Traffic cones-01.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_bg_extra_traffic_cone_02",
    "name": "交通錐 02",
    "role": "floor",
    "file": "images/background/Traffic cones-02.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_bg_extra_traffic_cone_03",
    "name": "交通錐 03",
    "role": "floor",
    "file": "images/background/Traffic cones-03.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_mvcrmipy",
    "name": "mrt-stairs-dark-high",
    "role": "floor",
    "file": "images/捷運車站/mrt-stairs-dark-high.png",
    "w": 2,
    "h": 7,
    "flat": true
  },
  {
    "id": "tile_mvcsj5eh",
    "name": "Back-room-wall04",
    "role": "floor",
    "file": "images/background/Back-room-wall04.png",
    "w": 1,
    "h": 5
  },
  {
    "id": "tile_interactive_pickup_graffiti",
    "name": "拾取亮點（塗鴉筆）",
    "role": "floor",
    "file": "images/塗鴉筆/pen-black.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_interactive_pickup_backroom_door_key",
    "name": "拾取亮點（後室門鑰匙）",
    "role": "floor",
    "file": "images/碎片鑰匙/後室門鑰匙.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_interactive_pickup_adrenaline",
    "name": "拾取亮點（腎上腺素）",
    "role": "floor",
    "file": "images/裝備/adrenaline-injector.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_interactive_water_pickup_almond",
    "name": "水上拾取（杏仁水）",
    "role": "floor",
    "file": "images/items/almond-water-small.png",
    "w": 1,
    "h": 1,
    "waterFloat": true
  },
  {
    "id": "tile_interactive_water_pickup_medkit",
    "name": "水上拾取（醫療包→撿到急救包）",
    "role": "floor",
    "file": "images/items/medical-kit-small.png",
    "w": 1,
    "h": 1,
    "waterFloat": true
  },
  {
    "id": "tile_interactive_water_pickup_firstaid",
    "name": "水上拾取（急救包）",
    "role": "floor",
    "file": "images/裝備/first-aid-kit.png",
    "w": 1,
    "h": 1,
    "waterFloat": true
  },
  {
    "id": "tile_interactive_water_pickup_anomaly_firstaid",
    "name": "水上拾取（異質急救包）",
    "role": "floor",
    "file": "images/裝備/first-aid-kit02.png",
    "w": 1,
    "h": 1,
    "waterFloat": true
  },
  {
    "id": "tile_interactive_water_pickup_locker_key",
    "name": "水上拾取（置物櫃鑰匙）",
    "role": "floor",
    "file": "images/items/storage-locker-key-small.png",
    "w": 1,
    "h": 1,
    "waterFloat": true
  },
  {
    "id": "tile_mvfjt47h",
    "name": "Back-room-floor_M",
    "role": "floor",
    "file": "images/background/Back-room-floor_M.png",
    "w": 2,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_mvfjtda0",
    "name": "Back-room-floor_L",
    "role": "floor",
    "file": "images/background/Back-room-floor_L.png",
    "w": 3,
    "h": 3,
    "flat": true
  },
  {
    "id": "tile_bg_backroom_floor_l",
    "name": "後室地板（大）",
    "role": "floor",
    "file": "images/background/Back-room-floor_L.png",
    "w": 3,
    "h": 3,
    "flat": true
  },
  {
    "id": "tile_bg_backroom_floor_m",
    "name": "後室地板（中）",
    "role": "floor",
    "file": "images/background/Back-room-floor_M.png",
    "w": 2,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_bg_station_floor_l",
    "name": "車站地磚（大）",
    "role": "floor",
    "file": "images/background/station-floor_L.png",
    "w": 3,
    "h": 3
  },
  {
    "id": "tile_bg_station_floor_m",
    "name": "車站地磚（中）",
    "role": "floor",
    "file": "images/background/station-floor_M.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_hq_floor_l",
    "name": "指揮部地板（大）",
    "role": "floor",
    "file": "images/指揮部/hq-floor_L.png",
    "w": 3,
    "h": 3
  },
  {
    "id": "tile_hq_floor_m",
    "name": "指揮部地板（中）",
    "role": "floor",
    "file": "images/指揮部/hq-floor_M.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_training_terminal",
    "name": "訓練終端機",
    "role": "floor",
    "file": "images/地下訓練室/training-terminal.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_training_gun_table",
    "name": "槍械展示桌",
    "role": "floor",
    "file": "images/地下訓練室/training-gun-table.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_training_table",
    "name": "訓練桌",
    "role": "floor",
    "file": "images/地下訓練室/training-table.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_training_shooting_lane",
    "name": "射擊靶道",
    "role": "floor",
    "file": "images/地下訓練室/training-shooting-lane.png",
    "w": 3,
    "h": 8,
    "flat": true
  },
  {
    "id": "tile_training_hazard_frame",
    "name": "訓練區警示框線",
    "role": "floor",
    "file": "images/地下訓練室/training-hazard-frame.png",
    "w": 15,
    "h": 14,
    "flat": true
  },
  {
    "id": "tile_mvfogen9",
    "name": "containment-glass-door02",
    "role": "floor",
    "file": "images/地下訓練室/containment-glass-door02.png",
    "w": 16,
    "h": 3
  },
  {
    "id": "tile_mvfonrdd",
    "name": "containment-glass-door03",
    "role": "floor",
    "file": "images/地下訓練室/containment-glass-door03.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_training_bench",
    "name": "長椅",
    "role": "floor",
    "file": "images/地下訓練室/training-bench.png",
    "w": 2,
    "h": 1
  },
  {
    "id": "tile_eoc_floor_sign_1f",
    "name": "樓層標示 1F",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/floor-sign-1F.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_eoc_floor_sign_2f",
    "name": "樓層標示 2F",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/floor-sign-2F.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_eoc_floor_sign_3f",
    "name": "樓層標示 3F",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/floor-sign-3F.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_eoc_floor_sign_4f",
    "name": "樓層標示 4F",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/floor-sign-4F.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_eoc_floor_sign_b1",
    "name": "樓層標示 B1",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/floor-sign-B1.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_eoc_floor_sign_b2",
    "name": "樓層標示 B2",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/floor-sign-B2.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_eoc_floor_sign_b3",
    "name": "樓層標示 B3",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/floor-sign-B3.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_eoc_floor_sign_b4",
    "name": "樓層標示 B4",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/floor-sign-B4.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_eoc_door_sign_301",
    "name": "門牌 301",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/door-sign-301.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_eoc_door_sign_302",
    "name": "門牌 302",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/door-sign-302.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_eoc_door_sign_303",
    "name": "門牌 303",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/door-sign-303.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_eoc_door_sign_304",
    "name": "門牌 304",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/door-sign-304.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_eoc_door_sign_305",
    "name": "門牌 305",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/door-sign-305.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_eoc_door_sign_306",
    "name": "門牌 306",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/door-sign-306.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_eoc_door_sign_401",
    "name": "門牌 401",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/door-sign-401.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_eoc_door_sign_402",
    "name": "門牌 402",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/door-sign-402.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_eoc_door_sign_403",
    "name": "門牌 403",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/door-sign-403.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_eoc_door_sign_404",
    "name": "門牌 404",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/door-sign-404.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_eoc_door_sign_405",
    "name": "門牌 405",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/door-sign-405.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_eoc_door_sign_406",
    "name": "門牌 406",
    "attach": true,
    "role": "floor",
    "file": "images/應變中心/door-sign-406.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_mvh22eh2",
    "name": "double-door-open02",
    "role": "floor",
    "file": "images/收容觀察室/double-door-open02.png",
    "w": 3,
    "h": 4
  },
  {
    "id": "tile_mvi1thjl",
    "name": "escape-stairs02",
    "role": "floor",
    "file": "images/應變中心/escape-stairs02.png",
    "w": 5,
    "h": 4,
    "flat": true
  },
  {
    "id": "tile_mvma4ws7",
    "name": "ammo-crate02",
    "role": "floor",
    "file": "images/field-camp/ammo-crate02.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_mvmo40q4",
    "name": "field-base-fail",
    "role": "floor",
    "file": "images/field-camp/field-base-fail.png",
    "w": 11,
    "h": 8,
    "flat": true
  },
  {
    "id": "tile_mvmo6xof",
    "name": "hole01",
    "role": "floor",
    "file": "images/破損建築/hole01.png",
    "w": 2,
    "h": 2,
    "flat": true,
    "pit": {
      "ally": 20,
      "enemy": 50
    }
  },
  {
    "id": "tile_mvmo77lx",
    "name": "hole02",
    "role": "floor",
    "file": "images/破損建築/hole02.png",
    "w": 3,
    "h": 2,
    "flat": true,
    "pit": {
      "ally": 20,
      "enemy": 50
    }
  },
  {
    "id": "tile_mvmo7lty",
    "name": "rubble-rocks03",
    "role": "floor",
    "file": "images/破損建築/rubble-rocks03.png",
    "w": 2,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_mvmum9xe",
    "name": "camp-bed-fail",
    "role": "floor",
    "file": "images/field-camp/camp-bed-fail.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_mvmums35",
    "name": "camp-bed-fail02",
    "role": "floor",
    "file": "images/field-camp/camp-bed-fail02.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_mvnn2p1x",
    "name": "vending-machine-purple",
    "role": "floor",
    "file": "images/scene-props/vending-machine-purple.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_mvoa0cqd",
    "name": "Poolcore_wall_02",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_wall_02.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_mvobex5o",
    "name": "Poolcore_door",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_door.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_mvobzfro",
    "name": "Poolcore_door_2",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_door_2.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_mvocpp0c",
    "name": "Poolcore_wall_01",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_wall_01.png",
    "w": 2,
    "h": 4
  },
  {
    "id": "tile_mvoddiqi",
    "name": "Poolcore_wall_01_2",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_wall_01_2.png",
    "w": 2,
    "h": 4
  },
  {
    "id": "tile_mvodgug9",
    "name": "Poolcore_wall_01_3",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_wall_01_3.png",
    "w": 2,
    "h": 4
  },
  {
    "id": "tile_mvoe808h",
    "name": "Poolcore_field-base",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_field-base.png",
    "w": 12,
    "h": 9,
    "flat": true,
    "baseHp": 2000,
    "baseSolid": [
      [
        1,
        2
      ],
      [
        2,
        2
      ],
      [
        3,
        2
      ],
      [
        4,
        2
      ],
      [
        5,
        2
      ],
      [
        6,
        2
      ],
      [
        7,
        2
      ],
      [
        8,
        2
      ],
      [
        9,
        2
      ],
      [
        10,
        2
      ],
      [
        1,
        3
      ],
      [
        1,
        4
      ],
      [
        1,
        5
      ],
      [
        1,
        6
      ],
      [
        10,
        3
      ],
      [
        10,
        4
      ],
      [
        10,
        5
      ],
      [
        10,
        6
      ],
      [
        1,
        7
      ],
      [
        2,
        7
      ],
      [
        3,
        7
      ],
      [
        8,
        7
      ],
      [
        9,
        7
      ],
      [
        10,
        7
      ]
    ],
    "baseDepth": 5
  },
  {
    "id": "tile_mvofs5nu",
    "name": "Poolcore_warning_line",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_warning_line.png",
    "w": 11,
    "h": 6,
    "flat": true
  },
  {
    "id": "tile_mvortyiv",
    "name": "Poolcore_field-generator",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_field-generator.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_mvory18h",
    "name": "Poolcore_field-base-02",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_field-base-02.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_mvot2yuu",
    "name": "Poolcore_field-base-01",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_field-base-01.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_mvot3dds",
    "name": "Poolcore_field-base-03",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_field-base-03.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_mvotgy7w",
    "name": "Poolcore_ammo-crate-open",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_ammo-crate-open.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_mvotwe6t",
    "name": "Poolcore_ammo_crate02",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_ammo_crate02.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_mvoanvn6",
    "name": "building",
    "role": "floor",
    "file": "images/回憶場景/building.png",
    "w": 22,
    "h": 18,
    "flat": true
  },
  {
    "id": "tile_mvoarums",
    "name": "building_door",
    "role": "floor",
    "file": "images/回憶場景/building_door.png",
    "w": 3,
    "h": 3
  },
  {
    "id": "tile_memory_building_v2",
    "name": "building_v2",
    "role": "floor",
    "file": "images/回憶場景/building_v2.png",
    "w": 22,
    "h": 18,
    "flat": true
  },
  {
    "id": "tile_memory_building_door_v2",
    "name": "building_door_v2",
    "role": "floor",
    "file": "images/回憶場景/building_door_v2.png",
    "w": 3,
    "h": 3
  },
  {
    "id": "tile_mvpa0o8b",
    "name": "Back-room-wall05",
    "role": "floor",
    "file": "images/background/Back-room-wall05.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_mvpa16jw",
    "name": "Back-room-wall06",
    "role": "floor",
    "file": "images/background/Back-room-wall06.png",
    "w": 2,
    "h": 4
  },
  {
    "id": "tile_mvp8n5zs",
    "name": "Poolcore_LED",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_LED.png",
    "w": 2,
    "h": 1
  },
  {
    "id": "tile_mvp8nxz4",
    "name": "Poolcore_LED_glow",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_LED_glow.png",
    "w": 2,
    "h": 1
  },
  {
    "id": "tile_mvph143o",
    "name": "Poolcore_block_dwn_L",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_block_dwn_L.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_mvph19b4",
    "name": "Poolcore_block_dwn_M",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_block_dwn_M.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_mvph1e62",
    "name": "Poolcore_block_dwn_R",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_block_dwn_R.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_mvph1jix",
    "name": "Poolcore_block_up_L",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_block_up_L.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_mvph1odn",
    "name": "Poolcore_block_up_M",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_block_up_M.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_mvph1tds",
    "name": "Poolcore_block_up_R",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_block_up_R.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_mvpj1fdy",
    "name": "Poolcore_deep_area",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_deep_area.png",
    "w": 2,
    "h": 1
  },
  {
    "id": "tile_mvpj53ld",
    "name": "Poolcore_No_diving",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_No_diving.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_mvpj60hi",
    "name": "Poolcore_notice",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_notice.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_mvquvyy8",
    "name": "Poolcore_notice_slip",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_notice_slip.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_mvqv5agz",
    "name": "Poolcore_No_diving_02",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_No_diving_02.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_mvqyrysf",
    "name": "Poolcore_duck",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_duck.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_mvr11rba",
    "name": "Poolcore_notice_deep",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_notice_deep.png",
    "w": 2,
    "h": 4
  },
  {
    "id": "tile_mvr11zmd",
    "name": "Poolcore_No_diving_03",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_No_diving_03.png",
    "w": 2,
    "h": 4
  },
  {
    "id": "tile_mvr2fi62",
    "name": "Poolcore-pool_stair_block_02",
    "role": "floor",
    "file": "images/Poolcore/Poolcore-pool_stair_block_02.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_mvr2g292",
    "name": "Poolcore-pool_stair_block",
    "role": "floor",
    "file": "images/Poolcore/Poolcore-pool_stair_block.png",
    "w": 2,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_mvr32pqo",
    "name": "Poolcore-pool_stair_block_01",
    "role": "floor",
    "file": "images/Poolcore/Poolcore-pool_stair_block_01.png",
    "w": 2,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_mvr3kqob",
    "name": "Poolcore-stair_full",
    "role": "floor",
    "file": "images/Poolcore/Poolcore-stair_full.png",
    "w": 4,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_mvr3la0q",
    "name": "Poolcore-stair_middle",
    "role": "floor",
    "file": "images/Poolcore/Poolcore-stair_middle.png",
    "w": 4,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_mvr3nuyx",
    "name": "Poolcore-stair_full_02",
    "role": "floor",
    "file": "images/Poolcore/Poolcore-stair_full_02.png",
    "w": 4,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_mvr40sp8",
    "name": "Poolcore-pool_stair_block_Straight",
    "role": "floor",
    "file": "images/Poolcore/Poolcore-pool_stair_block_Straight.png",
    "w": 1,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_halloween_pumpkin_large",
    "name": "南瓜燈（大）",
    "attach": true,
    "role": "floor",
    "file": "images/萬聖節裝飾/halloween-pumpkin-large.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_halloween_pumpkin_medium",
    "name": "南瓜燈（中）",
    "attach": true,
    "role": "floor",
    "file": "images/萬聖節裝飾/halloween-pumpkin-medium.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_halloween_pumpkin_small",
    "name": "南瓜燈（小）",
    "role": "floor",
    "file": "images/萬聖節裝飾/halloween-pumpkin-small.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_halloween_pumpkin_pile",
    "name": "南瓜燈堆",
    "attach": true,
    "role": "floor",
    "file": "images/萬聖節裝飾/halloween-pumpkin-pile.png",
    "w": 2,
    "h": 1
  },
  {
    "id": "tile_halloween_bat",
    "name": "蝙蝠",
    "attach": true,
    "role": "floor",
    "file": "images/萬聖節裝飾/halloween-bat.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_halloween_spider_web",
    "name": "蜘蛛網",
    "attach": true,
    "role": "floor",
    "file": "images/萬聖節裝飾/halloween-spider-web.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_halloween_bunting",
    "name": "萬聖節三角旗",
    "attach": true,
    "role": "floor",
    "file": "images/萬聖節裝飾/halloween-bunting.png",
    "w": 4,
    "h": 1
  },
  {
    "id": "tile_mvwilme2",
    "name": "floor-03",
    "role": "floor",
    "file": "images/01-station-hall/floor-03.png",
    "w": 2,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_mvwj8b1i",
    "name": "glass-floor",
    "role": "floor",
    "file": "images/background/glass-floor.png",
    "w": 2,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_mvxf5so7",
    "name": "Poolcore_round_arch",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_round_arch.png",
    "w": 14,
    "h": 8
  },
  {
    "id": "tile_mvxgf9gt",
    "name": "Poolcore_Pillar_cut",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_Pillar_cut.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_mvybeuxg",
    "name": "Poolcore_wall_coner_01",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_wall_coner_01.png",
    "w": 3,
    "h": 5
  },
  {
    "id": "tile_mvyf045t",
    "name": "Return Area",
    "role": "floor",
    "file": "images/餐廳/Return Area.png",
    "w": 2,
    "h": 1
  },
  {
    "id": "tile_mvymwgxl",
    "name": "Poolcore_ammo-crate",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_ammo-crate.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_mvyo15bc",
    "name": "Poolcore_power-switch-off",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_power-switch-off.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_poolcore_power_switch_on",
    "name": "Poolcore_power-switch-on",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_power-switch-on.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_poolcore_valve_switch_off",
    "name": "Poolcore_valve-switch-off",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_valve-switch-off.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_poolcore_valve_switch_on",
    "name": "Poolcore_valve-switch-on",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_valve-switch-on.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_mvyw7lrk",
    "name": "mrt-room-wall-straight",
    "role": "floor",
    "file": "images/捷運車站/mrt-room-wall-straight.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_mvzbgmzf",
    "name": "Poolcore_wall_coner_L_up",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_wall_coner_L_up.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_mvzbmx47",
    "name": "Poolcore_wall_coner_L_up",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_wall_coner_L_up.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_mvzbn4vv",
    "name": "Poolcore_wall_coner_R_dwn",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_wall_coner_R_dwn.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_mvzbna04",
    "name": "Poolcore_wall_coner_R_up",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_wall_coner_R_up.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_mvzbolt4",
    "name": "Poolcore_wall_coner_L_dwn",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_wall_coner_L_dwn.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_mvzbvnsy",
    "name": "Poolcore_wall_coner_03",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_wall_coner_03.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_mvzc5x73",
    "name": "Poolcore_wall_coner_02",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_wall_coner_02.png",
    "w": 3,
    "h": 2
  },
  {
    "id": "tile_forest_bg_forest",
    "name": "bg_forest",
    "role": "decor",
    "file": "images/森林/bg_forest.png",
    "w": 18,
    "h": 14,
    "flat": true
  },
  {
    "id": "tile_forest_bg_forest_light",
    "name": "bg_forest_light",
    "role": "decor",
    "file": "images/森林/bg_forest_light.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_forest_bg_forest_nest",
    "name": "bg_forest_Nest",
    "role": "decor",
    "file": "images/森林/bg_forest_Nest.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_forest_bg_forest_nest_egg",
    "name": "bg_forest_Nest_egg",
    "role": "decor",
    "file": "images/森林/bg_forest_Nest_egg.png",
    "w": 2,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_forest_bg_forest_night",
    "name": "bg_forest_night",
    "role": "decor",
    "file": "images/森林/bg_forest_night.png",
    "w": 18,
    "h": 14,
    "flat": true
  },
  {
    "id": "tile_forest_bg_outside",
    "name": "bg_outside",
    "role": "decor",
    "file": "images/森林/bg_outside.png",
    "w": 18,
    "h": 14,
    "flat": true
  },
  {
    "id": "tile_forest_bg_outside_farm01",
    "name": "bg_outside_farm01",
    "role": "decor",
    "file": "images/森林/bg_outside_farm01.png",
    "w": 6,
    "h": 4,
    "flat": true
  },
  {
    "id": "tile_forest_bg_outside_house",
    "name": "bg_outside_house",
    "role": "decor",
    "file": "images/森林/bg_outside_house.png",
    "w": 9,
    "h": 9
  },
  {
    "id": "tile_forest_bg_outside_tree02",
    "name": "bg_outside_tree02",
    "role": "decor",
    "file": "images/森林/bg_outside_tree02.png",
    "w": 3,
    "h": 4
  },
  {
    "id": "tile_forest_layer_114_copy_7",
    "name": "forest_layer_114_copy_7",
    "role": "decor",
    "file": "images/森林/forest_layer_114_copy_7.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_forest_layer_115_copy_15",
    "name": "forest_layer_115_copy_15",
    "role": "decor",
    "file": "images/森林/forest_layer_115_copy_15.png",
    "w": 4,
    "h": 2
  },
  {
    "id": "tile_forest_layer_117",
    "name": "forest_layer_117",
    "role": "decor",
    "file": "images/森林/forest_layer_117.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_forest_layer_123",
    "name": "forest_layer_123",
    "role": "decor",
    "file": "images/森林/forest_layer_123.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_forest_layer_124_copy",
    "name": "forest_layer_124_copy",
    "role": "decor",
    "file": "images/森林/forest_layer_124_copy.png",
    "w": 2,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_forest_layer_125",
    "name": "forest_layer_125",
    "role": "decor",
    "file": "images/森林/forest_layer_125.png",
    "w": 2,
    "h": 1
  },
  {
    "id": "tile_forest_layer_126",
    "name": "forest_layer_126",
    "role": "decor",
    "file": "images/森林/forest_layer_126.png",
    "w": 2,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_forest_layer_127",
    "name": "forest_layer_127",
    "role": "decor",
    "file": "images/森林/forest_layer_127.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_forest_layer_130",
    "name": "forest_layer_130",
    "role": "decor",
    "file": "images/森林/forest_layer_130.png",
    "w": 2,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_forest_layer_131",
    "name": "forest_layer_131",
    "role": "decor",
    "file": "images/森林/forest_layer_131.png",
    "w": 2,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_forest_layer_132",
    "name": "forest_layer_132",
    "role": "decor",
    "file": "images/森林/forest_layer_132.png",
    "w": 2,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_forest_layer_133",
    "name": "forest_layer_133",
    "role": "decor",
    "file": "images/森林/forest_layer_133.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_forest_layer_134",
    "name": "forest_layer_134",
    "role": "decor",
    "file": "images/森林/forest_layer_134.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_forest_layer_135",
    "name": "forest_layer_135",
    "role": "decor",
    "file": "images/森林/forest_layer_135.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_forest_layer_136",
    "name": "forest_layer_136",
    "role": "decor",
    "file": "images/森林/forest_layer_136.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_forest_layer_149",
    "name": "forest_layer_149",
    "role": "decor",
    "file": "images/森林/forest_layer_149.png",
    "w": 6,
    "h": 5
  },
  {
    "id": "tile_forest_layer_150",
    "name": "forest_layer_150",
    "role": "decor",
    "file": "images/森林/forest_layer_150.png",
    "w": 5,
    "h": 6
  },
  {
    "id": "tile_forest_layer_151",
    "name": "forest_layer_151",
    "role": "decor",
    "file": "images/森林/forest_layer_151.png",
    "w": 4,
    "h": 6
  },
  {
    "id": "tile_forest_layer_152",
    "name": "forest_layer_152",
    "role": "decor",
    "file": "images/森林/forest_layer_152.png",
    "w": 3,
    "h": 2
  },
  {
    "id": "tile_forest_layer_153",
    "name": "forest_layer_153",
    "role": "decor",
    "file": "images/森林/forest_layer_153.png",
    "w": 5,
    "h": 3
  },
  {
    "id": "tile_forest_layer_155",
    "name": "forest_layer_155",
    "role": "decor",
    "file": "images/森林/forest_layer_155.png",
    "w": 3,
    "h": 3
  },
  {
    "id": "tile_forest_layer_157_copy_2",
    "name": "forest_layer_157_copy_2",
    "role": "decor",
    "file": "images/森林/forest_layer_157_copy_2.png",
    "w": 7,
    "h": 7,
    "flat": true
  },
  {
    "id": "tile_forest_layer_157_copy_3",
    "name": "forest_layer_157_copy_3",
    "role": "decor",
    "file": "images/森林/forest_layer_157_copy_3.png",
    "w": 9,
    "h": 10,
    "flat": true
  },
  {
    "id": "tile_forest_layer_157_copy",
    "name": "forest_layer_157_copy",
    "role": "decor",
    "file": "images/森林/forest_layer_157_copy.png",
    "w": 5,
    "h": 4,
    "flat": true
  },
  {
    "id": "tile_forest_layer_158",
    "name": "forest_layer_158",
    "role": "decor",
    "file": "images/森林/forest_layer_158.png",
    "w": 4,
    "h": 3
  },
  {
    "id": "tile_forest_layer_159",
    "name": "forest_layer_159",
    "role": "decor",
    "file": "images/森林/forest_layer_159.png",
    "w": 6,
    "h": 9
  },
  {
    "id": "tile_forest_layer_160",
    "name": "forest_layer_160",
    "role": "decor",
    "file": "images/森林/forest_layer_160.png",
    "w": 4,
    "h": 9
  },
  {
    "id": "tile_forest_layer_161",
    "name": "forest_layer_161",
    "role": "decor",
    "file": "images/森林/forest_layer_161.png",
    "w": 8,
    "h": 10
  },
  {
    "id": "tile_forest_layer_162",
    "name": "forest_layer_162",
    "role": "decor",
    "file": "images/森林/forest_layer_162.png",
    "w": 8,
    "h": 9
  },
  {
    "id": "tile_forest_layer_166",
    "name": "forest_layer_166",
    "role": "decor",
    "file": "images/森林/forest_layer_166.png",
    "w": 4,
    "h": 3,
    "flat": true
  },
  {
    "id": "tile_forest_layer_167",
    "name": "forest_layer_167",
    "role": "decor",
    "file": "images/森林/forest_layer_167.png",
    "w": 3,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_forest_layer_168",
    "name": "forest_layer_168",
    "role": "decor",
    "file": "images/森林/forest_layer_168.png",
    "w": 2,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_forest_layer_34_copy_4",
    "name": "forest_layer_34_copy_4",
    "role": "decor",
    "file": "images/森林/forest_layer_34_copy_4.png",
    "w": 4,
    "h": 1
  },
  {
    "id": "tile_forest_layer_45_copy",
    "name": "forest_layer_45_copy",
    "role": "decor",
    "file": "images/森林/forest_layer_45_copy.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_forest_layer_46_copy",
    "name": "forest_layer_46_copy",
    "role": "decor",
    "file": "images/森林/forest_layer_46_copy.png",
    "w": 2,
    "h": 1
  },
  {
    "id": "tile_forest_layer_48_copy",
    "name": "forest_layer_48_copy",
    "role": "decor",
    "file": "images/森林/forest_layer_48_copy.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_forest_layer_49_copy",
    "name": "forest_layer_49_copy",
    "role": "decor",
    "file": "images/森林/forest_layer_49_copy.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_forest_gradient",
    "name": "forest_gradient",
    "role": "decor",
    "file": "images/森林/forest_gradient.png",
    "w": 1,
    "h": 3,
    "flat": true
  },
  {
    "id": "tile_forest_group_13_1",
    "name": "forest_group_13_1",
    "role": "decor",
    "file": "images/森林/forest_group_13_1.png",
    "w": 3,
    "h": 3,
    "flat": true
  },
  {
    "id": "tile_forest_group_13",
    "name": "forest_group_13",
    "role": "decor",
    "file": "images/森林/forest_group_13.png",
    "w": 2,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_forest_group_19",
    "name": "forest_group_19",
    "role": "decor",
    "file": "images/森林/forest_group_19.png",
    "w": 10,
    "h": 12
  },
  {
    "id": "tile_forest_group_20",
    "name": "forest_group_20",
    "role": "decor",
    "file": "images/森林/forest_group_20.png",
    "w": 7,
    "h": 5
  },
  {
    "id": "tile_forest_group_2002",
    "name": "forest_group_2002",
    "role": "decor",
    "file": "images/森林/forest_group_2002.png",
    "w": 7,
    "h": 5
  },
  {
    "id": "tile_forest_group_7_copy_12",
    "name": "forest_group_7_copy_12",
    "role": "decor",
    "file": "images/森林/forest_group_7_copy_12.png",
    "w": 3,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_forest_group_8_copy_2",
    "name": "forest_group_8_copy_2",
    "role": "decor",
    "file": "images/森林/forest_group_8_copy_2.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_forest_group_8_copy",
    "name": "forest_group_8_copy",
    "role": "decor",
    "file": "images/森林/forest_group_8_copy.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_mw47qirk",
    "name": "Poolcore_slide",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_slide.png",
    "w": 3,
    "h": 6
  },
  {
    "id": "tile_mw49f97t",
    "name": "poolcore_ladder",
    "role": "floor",
    "file": "images/Poolcore/poolcore_ladder.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_mw4d9qnu",
    "name": "Poolcore_swimring",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_swimring.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_mw4mgrxq",
    "name": "Army_box",
    "role": "floor",
    "file": "images/研究部/Army_box.png",
    "w": 3,
    "h": 3
  },
  {
    "id": "tile_mw4rtg2b",
    "name": "Furniture",
    "role": "floor",
    "file": "images/scene-props/Furniture.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_prop_furniture_173",
    "name": "長沙發",
    "role": "floor",
    "file": "images/scene-props/Furniture (173).png",
    "w": 2,
    "h": 1
  },
  {
    "id": "tile_prop_furniture_438",
    "name": "木矮櫃",
    "role": "floor",
    "file": "images/scene-props/Furniture (438).png",
    "w": 2,
    "h": 1
  },
  {
    "id": "tile_prop_furniture_475",
    "name": "書櫃",
    "role": "floor",
    "file": "images/scene-props/Furniture (475).png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_forest_ancient_tree",
    "name": "forest_ancient_tree",
    "role": "decor",
    "file": "images/森林/forest_ancient_tree.png",
    "w": 12,
    "h": 11
  },
  {
    "id": "tile_forest_ancient_tree_crimson_small",
    "name": "forest_ancient_tree_crimson_small",
    "role": "decor",
    "file": "images/森林/forest_ancient_tree_crimson_small.png",
    "w": 12,
    "h": 11
  },
  {
    "id": "tile_forest_small_tree",
    "name": "forest_small_tree",
    "role": "decor",
    "file": "images/森林/forest_small_tree.png",
    "w": 4,
    "h": 6
  },
  {
    "id": "tile_forest_tree_door",
    "name": "forest_tree_door",
    "role": "decor",
    "file": "images/森林/forest_tree_door.png",
    "w": 12,
    "h": 11
  },
  {
    "id": "tile_forest_twisted_tree_crimson_small",
    "name": "forest_twisted_tree_crimson_small",
    "role": "decor",
    "file": "images/森林/forest_twisted_tree_crimson_small.png",
    "w": 8,
    "h": 11
  },
  {
    "id": "tile_forest_twisted_tree_dark",
    "name": "forest_twisted_tree_dark",
    "role": "decor",
    "file": "images/森林/forest_twisted_tree_dark.png",
    "w": 8,
    "h": 11
  },
  {
    "id": "tile_forest_twisted_tree_dark_crystal",
    "name": "forest_twisted_tree_dark_crystal",
    "role": "decor",
    "file": "images/森林/forest_twisted_tree_dark_crystal.png",
    "w": 8,
    "h": 11
  },
  {
    "id": "tile_forest_bg_outside_tree02_crimson",
    "name": "bg_outside_tree02_crimson",
    "role": "decor",
    "file": "images/森林/bg_outside_tree02_crimson.png",
    "w": 3,
    "h": 4
  },
  {
    "id": "tile_forest_group_19_crimson",
    "name": "forest_group_19_crimson",
    "role": "decor",
    "file": "images/森林/forest_group_19_crimson.png",
    "w": 10,
    "h": 12
  },
  {
    "id": "tile_forest_layer_149_crimson",
    "name": "forest_layer_149_crimson",
    "role": "decor",
    "file": "images/森林/forest_layer_149_crimson.png",
    "w": 6,
    "h": 5
  },
  {
    "id": "tile_forest_layer_150_crimson",
    "name": "forest_layer_150_crimson",
    "role": "decor",
    "file": "images/森林/forest_layer_150_crimson.png",
    "w": 5,
    "h": 6
  },
  {
    "id": "tile_forest_layer_151_crimson",
    "name": "forest_layer_151_crimson",
    "role": "decor",
    "file": "images/森林/forest_layer_151_crimson.png",
    "w": 4,
    "h": 6
  },
  {
    "id": "tile_forest_layer_159_crimson",
    "name": "forest_layer_159_crimson",
    "role": "decor",
    "file": "images/森林/forest_layer_159_crimson.png",
    "w": 3,
    "h": 9
  },
  {
    "id": "tile_forest_layer_160_crimson",
    "name": "forest_layer_160_crimson",
    "role": "decor",
    "file": "images/森林/forest_layer_160_crimson.png",
    "w": 4,
    "h": 9
  },
  {
    "id": "tile_forest_layer_161_crimson",
    "name": "forest_layer_161_crimson",
    "role": "decor",
    "file": "images/森林/forest_layer_161_crimson.png",
    "w": 6,
    "h": 10
  },
  {
    "id": "tile_forest_layer_16202",
    "name": "forest_layer_16202",
    "role": "decor",
    "file": "images/森林/forest_layer_16202.png",
    "w": 9,
    "h": 12
  },
  {
    "id": "tile_forest_layer_16202_crimson",
    "name": "forest_layer_16202_crimson",
    "role": "decor",
    "file": "images/森林/forest_layer_16202_crimson.png",
    "w": 9,
    "h": 12
  },
  {
    "id": "tile_forest_layer_162_crimson",
    "name": "forest_layer_162_crimson",
    "role": "decor",
    "file": "images/森林/forest_layer_162_crimson.png",
    "w": 6,
    "h": 9
  },
  {
    "id": "tile_forest_small_tree_crimson",
    "name": "forest_small_tree_crimson",
    "role": "decor",
    "file": "images/森林/forest_small_tree_crimson.png",
    "w": 4,
    "h": 6
  },
  {
    "id": "tile_forest_tree_door_crimson",
    "name": "forest_tree_door_crimson",
    "role": "decor",
    "file": "images/森林/forest_tree_door_crimson.png",
    "w": 12,
    "h": 11
  },
  {
    "id": "tile_forest_wood_bridge_short",
    "name": "forest_wood_bridge_short",
    "role": "decor",
    "file": "images/森林/forest_wood_bridge_short.png",
    "w": 3,
    "h": 4,
    "flat": true
  },
  {
    "id": "tile_forest_wood_bridge_long",
    "name": "forest_wood_bridge_long",
    "role": "decor",
    "file": "images/森林/forest_wood_bridge_long.png",
    "w": 3,
    "h": 6,
    "flat": true
  },
  {
    "id": "tile_mw5ha8w3",
    "name": "Furniture (422)",
    "role": "floor",
    "file": "images/scene-props/Furniture (422).png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_prop_furniture_422",
    "name": "L 型沙發",
    "role": "floor",
    "file": "images/scene-props/Furniture (422).png",
    "w": 2,
    "h": 1
  },
  {
    "id": "tile_mw5jkg1u",
    "name": "restaurant-gasstove",
    "role": "floor",
    "file": "images/餐廳/restaurant-gasstove.png",
    "w": 3,
    "h": 3
  },
  {
    "id": "tile_mw5yx368",
    "name": "banquet-buffet-01",
    "role": "floor",
    "file": "images/餐廳/慶功宴/banquet-buffet-01.png",
    "w": 4,
    "h": 2
  },
  {
    "id": "tile_mw5zi7xa",
    "name": "banquet-bunting-2",
    "role": "floor",
    "file": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKAAAAAoCAYAAAB5LPGYAAAACXBIWXMAAAsSAAALEgHS3X78AAAAG3RFWHRTb2Z0d2FyZQBDZWxzeXMgU3R1ZGlvIFRvb2zBp+F8AAAI3klEQVR42u2ae3BUVx3Hv79z795NlvBIeSS0IG0THUVxghaoMrQzDEjUQR4tNDBATaFJWymhlDiBIC0VaDUp0yBDmrQlQihFEWyloyAWRWp5VjKiODqJbRQkQNvwCJvs456ff+zu3d3svbt5qCg935nMPbn3nHPPOb/P+Z3zO3uJmaGkdKNECkAlBaCSAlBJSQGopABUUlIAKikAlZQUgEoKQCWl/yqAWR5iALjsJ/iCktQQKfVGbl3wACPE2AUvU0oAZ44iXrL8GQDA0m+vRsMFVhAq9UgD0wXvfnENAGBj5WrsOd0FANN14v116yClCWmamLN4jS25SkrJlOUhfm3TUxCaBiE0zCou75oHBAAiYo8OVK+Yh7xxE/ClmcUwTSDdAFoVjEoOMjRiQYCmAUf21KDh2GGUbdiOluuAZHtuHIOQND20F6xdGYKQmRHw+zDmvhJ4DMA0gYAETKmA/LgqTSf2S0AjICiBE7ur4DLcICI0HDuMovXbAQAdQWdGbAFM04l/trkcbncapiz8DmpXzoOUJlyGG5/7wt0QghAMBGCapgUkAHj9oWuGC7jmV2DeLOprELcFQulYW5/YXQVN06C7XJCS8cffH0XA74MQGorWb8f+V74Ln68D33hsnSOEtlHwnpefg9/vgzQlNF3D1IdXw2SB346SuOYDDAHoBARNYNDGrQgGAuG1XiAYCMB7vQ1j718KtxZyx6YZqttnwrrn9QOZOtAaBAQBLgI0QQhKwC8ZGoB0g3DNpyLxHoPjFtzuZ5gADEHQBWBKRoABydHxNwgwEbpHCP25w6uczwSO/+QFePpkhEGTkKYJ3eXCB0sehK4BQQb8EujrBu45LaCRxN6XnoEZNCE0AcNwY+aistR7QLcu+EDdWgDAVwrL8dnBQFXls5j68Aq0epkMQewv1gC/BEsGiHD8ZDzA2tNVvTsXEgK67oLQBMCMu2cUA4gu+XbSCPCbHx+Pa2jEZpLjW0EEQ2cc/WkNQARpSgSDAbCUvXqv+XRJ3P9j7yKAGSQIMASMGhN+yZTpId770rMoWb4Cf7oE/LJuHQBgcuGqhKM9Ww/YZgJFE5C95wRadtZWYP6jpWj8KGRgImJ+iMAEEBhSEogAMMMfJAzeEa2vQ+g4lPdE0k6NP1EBEsIanAOrhsU9HzRuFYhCbU7cLjCklAj4fZi6YFkIRgF82B6exhy+Ri/hUmFDiegNouh9iskTedZdcad3x9Ud8yzChF37rPYzQILAzBhgAHu3bYDLcEMI0akk4sZqTfmHcc9e/0O5NclZSix7ZCXe+NWPAQDTJs1OSDc3v480GbTKX5obAhtEYAaEYDAIxABtYXA40Mi9hbi+ugIFRaWYOQbZtYfRkqGh61FwRIPTiXdsXIV5JWutwiP7EZ+ZRZDMIAJIAAhD3eEmzNrH2Pu3KOVExO+MKUXOvV+0fUfToXfx5RMVVuOHeojP/7rUev7Wm68lNfSktWcxtA/wxtYXYLjTbnrv5/d14J6CpegIAjM+vy5p3vwpX7fST23Kw3lv1Ink5uai/uWdmL+oAACsdOTa2Nho2QQApt4peFc+Ic0X5kUwWIYmkyDCyF2MM1dD+d264Dery1G2ei3ePZ98ZUoKYOQUuzO5miA2CwkMBgMQ4VmYto3QETATXujxePj9b9XZnxdVFsR11PKyR0tt818cVoYhZ5+LBkzjK+AL7zE/NWp3SgP+9fR9yJtf0i2j/2VnFW4bkevoKTqnzzU34vGN47r1ju8/egz7PjE4Zb78v18K2UYDNi5rAABMLxmO16v+YZt/eslwZA0baDvGR35z0hbAiV+dAK/Xm2DHNJfGHQtCvEhweL9I0Oo44TTErQsGkPLXtB79FuwxiL3z4+vtX8+44hD5aprG55ftsK1rzNYiNF+8Qp2j8I7flcbB1hm8CHyR6IqIuPjxlqTtfnXrJ/GZvgF55qJPFO/4RZf6Wj0330rfNsLea8SmzzU3Wvm3HCjr0jsWTf4eRg5xyz9fc4m359yfNG9eTZ0FU5pOHIEwFrjOMC7ZkJcQhY4Y0p9/tOugLYDjJ46FaZq2tuxvEF/pZHtPPcPbw1OPHn+MIASxLCRAAKYAvrYP2N9sT3vWoEw+Xfhiwv3sygLHA8oIhE7qN6ECV/2JszoZhHXVt8IX9tAZhuBUEG56IB++mODGYxAfPHDSEcCJk++KM4RbI956sCwlfG3+0Li5XRofX/hgl+CzxsEgrlza4FjGDr6YYIVzcnPj+jJt0mzU79qMCx+02paZMkLwz/MBTQKQgKhjyF6cBffqa5hbNOJ/LkhH5vZ2tAeSN0IIwS1PRvdzuTVFSNfk5Qut1zIdPa1O7HXwhHYADshI44KHmm3r2ln/aVxujR/UZBBWz81PmNXJAJw2aTY2v7LetoyTJ4yFz+pDZiYfemCGbf57t+/A5bYORwBjvd/0kuG4fcRAeJMcAmdl9m1tN8WArKwhVl+ampogZfJlM91F3DovHbdua8dHvTx96PXnWBku4rZA6kYYus5nn3jV+n/o83Ngpuiokxe0gy/WMxctTvSCtZuG2g6sE4TVBfm2xvMYxJH9YCyA55obbZchj0685a2yLsEXmainir6ZkH90bZ2jp3Hygsm8X3Q/L/jOnJxo5Pvee/AHg/Tvsvt/HMDuLtstT+5E9vNzUs6yiPq4iK+/XWp5v9w7BjrCF7u0FMUsxbU/yHZc6u0gtPN+dhBGjOYEn5MXdIIvtv2niguj8NXUJW2/nSe84/aBuN5FQIQQnJOTg6amxl4tp//zAFoRLnevk0IIlkeWo9/4ClwNpi4buxes35KD621tqWd0GMJU8MVC9djClbbLbjIIU8FnTbyMDH5n3mzHvZ8thDpx5bIGPFI5ussTvDd2+b8EsKdyCeJAN2anEIKLFp9H7absLs/qDENwV+CIOw3oRvTXnfqFID5VVIjRtT/sFkzdHacbrZv6k/wbNatV+xWASgpAJSUFoJICUElJAaikAFRSUgAqKQCVlBSASgpAJSUFoNIN1r8AacLS7RfgT0kAAAAASUVORK5CYII=",
    "w": 4,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_mw60u20k",
    "name": "banquet-buffet-02",
    "role": "floor",
    "file": "images/餐廳/慶功宴/banquet-buffet-02.png",
    "w": 4,
    "h": 2
  },
  {
    "id": "tile_mw628w22",
    "name": "banquet-buffet-03",
    "role": "floor",
    "file": "images/餐廳/慶功宴/banquet-buffet-03.png",
    "w": 4,
    "h": 2
  },
  {
    "id": "tile_mw6x68fi",
    "name": "birthday-cake",
    "role": "floor",
    "file": "images/餐廳/birthday-cake.png",
    "w": 2,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_forestblue_bg_forest_nest",
    "name": "bg_forest_Nest_blue",
    "role": "decor",
    "file": "images/森林藍/bg_forest_Nest_blue.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_forestblue_bg_forest_nest_egg",
    "name": "bg_forest_Nest_egg_blue",
    "role": "decor",
    "file": "images/森林藍/bg_forest_Nest_egg_blue.png",
    "w": 2,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_forestblue_bg_forest",
    "name": "bg_forest_blue",
    "role": "decor",
    "file": "images/森林藍/bg_forest_blue.png",
    "w": 18,
    "h": 14,
    "flat": true
  },
  {
    "id": "tile_forestblue_bg_forest_light",
    "name": "bg_forest_light_blue",
    "role": "decor",
    "file": "images/森林藍/bg_forest_light_blue.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_forestblue_bg_forest_night",
    "name": "bg_forest_night_blue",
    "role": "decor",
    "file": "images/森林藍/bg_forest_night_blue.png",
    "w": 18,
    "h": 14,
    "flat": true
  },
  {
    "id": "tile_forestblue_bg_outside",
    "name": "bg_outside_blue",
    "role": "decor",
    "file": "images/森林藍/bg_outside_blue.png",
    "w": 18,
    "h": 14,
    "flat": true
  },
  {
    "id": "tile_forestblue_bg_outside_farm01",
    "name": "bg_outside_farm01_blue",
    "role": "decor",
    "file": "images/森林藍/bg_outside_farm01_blue.png",
    "w": 6,
    "h": 4,
    "flat": true
  },
  {
    "id": "tile_forestblue_bg_outside_house",
    "name": "bg_outside_house_blue",
    "role": "decor",
    "file": "images/森林藍/bg_outside_house_blue.png",
    "w": 9,
    "h": 9
  },
  {
    "id": "tile_forestblue_bg_outside_tree02",
    "name": "bg_outside_tree02_blue",
    "role": "decor",
    "file": "images/森林藍/bg_outside_tree02_blue.png",
    "w": 3,
    "h": 4
  },
  {
    "id": "tile_forestblue_bg_outside_tree02_crimson",
    "name": "bg_outside_tree02_crimson_blue",
    "role": "decor",
    "file": "images/森林藍/bg_outside_tree02_crimson_blue.png",
    "w": 3,
    "h": 4
  },
  {
    "id": "tile_forestblue_ancient_tree",
    "name": "forest_ancient_tree_blue",
    "role": "decor",
    "file": "images/森林藍/forest_ancient_tree_blue.png",
    "w": 12,
    "h": 11
  },
  {
    "id": "tile_forestblue_ancient_tree_crimson_small",
    "name": "forest_ancient_tree_crimson_small_blue",
    "role": "decor",
    "file": "images/森林藍/forest_ancient_tree_crimson_small_blue.png",
    "w": 12,
    "h": 11
  },
  {
    "id": "tile_forestblue_gradient",
    "name": "forest_gradient_blue",
    "role": "decor",
    "file": "images/森林藍/forest_gradient_blue.png",
    "w": 1,
    "h": 3
  },
  {
    "id": "tile_forestblue_group_13_1",
    "name": "forest_group_13_1_blue",
    "role": "decor",
    "file": "images/森林藍/forest_group_13_1_blue.png",
    "w": 3,
    "h": 3,
    "flat": true
  },
  {
    "id": "tile_forestblue_group_13",
    "name": "forest_group_13_blue",
    "role": "decor",
    "file": "images/森林藍/forest_group_13_blue.png",
    "w": 2,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_forestblue_group_19",
    "name": "forest_group_19_blue",
    "role": "decor",
    "file": "images/森林藍/forest_group_19_blue.png",
    "w": 10,
    "h": 12
  },
  {
    "id": "tile_forestblue_group_19_crimson",
    "name": "forest_group_19_crimson_blue",
    "role": "decor",
    "file": "images/森林藍/forest_group_19_crimson_blue.png",
    "w": 10,
    "h": 12
  },
  {
    "id": "tile_forestblue_group_2002",
    "name": "forest_group_2002_blue",
    "role": "decor",
    "file": "images/森林藍/forest_group_2002_blue.png",
    "w": 7,
    "h": 4
  },
  {
    "id": "tile_forestblue_group_20",
    "name": "forest_group_20_blue",
    "role": "decor",
    "file": "images/森林藍/forest_group_20_blue.png",
    "w": 7,
    "h": 4
  },
  {
    "id": "tile_forestblue_group_7_copy_12",
    "name": "forest_group_7_copy_12_blue",
    "role": "decor",
    "file": "images/森林藍/forest_group_7_copy_12_blue.png",
    "w": 3,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_forestblue_group_8_copy_2",
    "name": "forest_group_8_copy_2_blue",
    "role": "decor",
    "file": "images/森林藍/forest_group_8_copy_2_blue.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_forestblue_group_8_copy",
    "name": "forest_group_8_copy_blue",
    "role": "decor",
    "file": "images/森林藍/forest_group_8_copy_blue.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_forestblue_layer_114_copy_7",
    "name": "forest_layer_114_copy_7_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_114_copy_7_blue.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_forestblue_layer_115_copy_15",
    "name": "forest_layer_115_copy_15_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_115_copy_15_blue.png",
    "w": 4,
    "h": 2
  },
  {
    "id": "tile_forestblue_layer_117",
    "name": "forest_layer_117_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_117_blue.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_forestblue_layer_123",
    "name": "forest_layer_123_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_123_blue.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_forestblue_layer_124_copy",
    "name": "forest_layer_124_copy_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_124_copy_blue.png",
    "w": 2,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_forestblue_layer_125",
    "name": "forest_layer_125_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_125_blue.png",
    "w": 2,
    "h": 1
  },
  {
    "id": "tile_forestblue_layer_126",
    "name": "forest_layer_126_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_126_blue.png",
    "w": 2,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_forestblue_layer_127",
    "name": "forest_layer_127_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_127_blue.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_forestblue_layer_130",
    "name": "forest_layer_130_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_130_blue.png",
    "w": 2,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_forestblue_layer_131",
    "name": "forest_layer_131_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_131_blue.png",
    "w": 2,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_forestblue_layer_132",
    "name": "forest_layer_132_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_132_blue.png",
    "w": 2,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_forestblue_layer_133",
    "name": "forest_layer_133_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_133_blue.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_forestblue_layer_134",
    "name": "forest_layer_134_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_134_blue.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_forestblue_layer_135",
    "name": "forest_layer_135_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_135_blue.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_forestblue_layer_136",
    "name": "forest_layer_136_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_136_blue.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_forestblue_layer_149",
    "name": "forest_layer_149_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_149_blue.png",
    "w": 6,
    "h": 5
  },
  {
    "id": "tile_forestblue_layer_149_crimson",
    "name": "forest_layer_149_crimson_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_149_crimson_blue.png",
    "w": 6,
    "h": 5
  },
  {
    "id": "tile_forestblue_layer_150",
    "name": "forest_layer_150_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_150_blue.png",
    "w": 5,
    "h": 6
  },
  {
    "id": "tile_forestblue_layer_150_crimson",
    "name": "forest_layer_150_crimson_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_150_crimson_blue.png",
    "w": 5,
    "h": 6
  },
  {
    "id": "tile_forestblue_layer_151",
    "name": "forest_layer_151_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_151_blue.png",
    "w": 4,
    "h": 6
  },
  {
    "id": "tile_forestblue_layer_151_crimson",
    "name": "forest_layer_151_crimson_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_151_crimson_blue.png",
    "w": 4,
    "h": 6
  },
  {
    "id": "tile_forestblue_layer_152",
    "name": "forest_layer_152_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_152_blue.png",
    "w": 3,
    "h": 2
  },
  {
    "id": "tile_forestblue_layer_153",
    "name": "forest_layer_153_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_153_blue.png",
    "w": 5,
    "h": 3
  },
  {
    "id": "tile_forestblue_layer_155",
    "name": "forest_layer_155_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_155_blue.png",
    "w": 3,
    "h": 3
  },
  {
    "id": "tile_forestblue_layer_157_copy_2",
    "name": "forest_layer_157_copy_2_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_157_copy_2_blue.png",
    "w": 7,
    "h": 7,
    "flat": true
  },
  {
    "id": "tile_forestblue_layer_157_copy_3",
    "name": "forest_layer_157_copy_3_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_157_copy_3_blue.png",
    "w": 9,
    "h": 10,
    "flat": true
  },
  {
    "id": "tile_forestblue_layer_157_copy",
    "name": "forest_layer_157_copy_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_157_copy_blue.png",
    "w": 5,
    "h": 4,
    "flat": true
  },
  {
    "id": "tile_forestblue_layer_158",
    "name": "forest_layer_158_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_158_blue.png",
    "w": 4,
    "h": 3
  },
  {
    "id": "tile_forestblue_layer_159",
    "name": "forest_layer_159_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_159_blue.png",
    "w": 6,
    "h": 9
  },
  {
    "id": "tile_forestblue_layer_159_crimson",
    "name": "forest_layer_159_crimson_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_159_crimson_blue.png",
    "w": 3,
    "h": 9
  },
  {
    "id": "tile_forestblue_layer_160",
    "name": "forest_layer_160_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_160_blue.png",
    "w": 4,
    "h": 9
  },
  {
    "id": "tile_forestblue_layer_160_crimson",
    "name": "forest_layer_160_crimson_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_160_crimson_blue.png",
    "w": 4,
    "h": 9
  },
  {
    "id": "tile_forestblue_layer_161",
    "name": "forest_layer_161_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_161_blue.png",
    "w": 8,
    "h": 10
  },
  {
    "id": "tile_forestblue_layer_161_crimson",
    "name": "forest_layer_161_crimson_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_161_crimson_blue.png",
    "w": 6,
    "h": 10
  },
  {
    "id": "tile_forestblue_layer_16202",
    "name": "forest_layer_16202_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_16202_blue.png",
    "w": 9,
    "h": 12
  },
  {
    "id": "tile_forestblue_layer_16202_crimson",
    "name": "forest_layer_16202_crimson_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_16202_crimson_blue.png",
    "w": 9,
    "h": 12
  },
  {
    "id": "tile_forestblue_layer_162",
    "name": "forest_layer_162_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_162_blue.png",
    "w": 8,
    "h": 9
  },
  {
    "id": "tile_forestblue_layer_162_crimson",
    "name": "forest_layer_162_crimson_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_162_crimson_blue.png",
    "w": 6,
    "h": 9
  },
  {
    "id": "tile_forestblue_layer_166",
    "name": "forest_layer_166_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_166_blue.png",
    "w": 4,
    "h": 3,
    "flat": true
  },
  {
    "id": "tile_forestblue_layer_167",
    "name": "forest_layer_167_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_167_blue.png",
    "w": 3,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_forestblue_layer_168",
    "name": "forest_layer_168_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_168_blue.png",
    "w": 2,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_forestblue_layer_34_copy_4",
    "name": "forest_layer_34_copy_4_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_34_copy_4_blue.png",
    "w": 4,
    "h": 1
  },
  {
    "id": "tile_forestblue_layer_45_copy",
    "name": "forest_layer_45_copy_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_45_copy_blue.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_forestblue_layer_46_copy",
    "name": "forest_layer_46_copy_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_46_copy_blue.png",
    "w": 2,
    "h": 1
  },
  {
    "id": "tile_forestblue_layer_48_copy",
    "name": "forest_layer_48_copy_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_48_copy_blue.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_forestblue_layer_49_copy",
    "name": "forest_layer_49_copy_blue",
    "role": "decor",
    "file": "images/森林藍/forest_layer_49_copy_blue.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_forestblue_small_tree",
    "name": "forest_small_tree_blue",
    "role": "decor",
    "file": "images/森林藍/forest_small_tree_blue.png",
    "w": 4,
    "h": 6
  },
  {
    "id": "tile_forestblue_small_tree_crimson",
    "name": "forest_small_tree_crimson_blue",
    "role": "decor",
    "file": "images/森林藍/forest_small_tree_crimson_blue.png",
    "w": 4,
    "h": 6
  },
  {
    "id": "tile_forestblue_tree_door",
    "name": "forest_tree_door_blue",
    "role": "decor",
    "file": "images/森林藍/forest_tree_door_blue.png",
    "w": 12,
    "h": 11
  },
  {
    "id": "tile_forestblue_tree_door_crimson",
    "name": "forest_tree_door_crimson_blue",
    "role": "decor",
    "file": "images/森林藍/forest_tree_door_crimson_blue.png",
    "w": 12,
    "h": 11
  },
  {
    "id": "tile_forestblue_twisted_tree_crimson_small",
    "name": "forest_twisted_tree_crimson_small_blue",
    "role": "decor",
    "file": "images/森林藍/forest_twisted_tree_crimson_small_blue.png",
    "w": 8,
    "h": 11
  },
  {
    "id": "tile_forestblue_twisted_tree_dark",
    "name": "forest_twisted_tree_dark_blue",
    "role": "decor",
    "file": "images/森林藍/forest_twisted_tree_dark_blue.png",
    "w": 8,
    "h": 11
  },
  {
    "id": "tile_forestblue_twisted_tree_dark_crystal",
    "name": "forest_twisted_tree_dark_crystal_blue",
    "role": "decor",
    "file": "images/森林藍/forest_twisted_tree_dark_crystal_blue.png",
    "w": 8,
    "h": 11
  },
  {
    "id": "tile_forestblue_wood_bridge_long",
    "name": "forest_wood_bridge_long_blue",
    "role": "decor",
    "file": "images/森林藍/forest_wood_bridge_long_blue.png",
    "w": 3,
    "h": 6,
    "flat": true
  },
  {
    "id": "tile_forestblue_wood_bridge_short",
    "name": "forest_wood_bridge_short_blue",
    "role": "decor",
    "file": "images/森林藍/forest_wood_bridge_short_blue.png",
    "w": 3,
    "h": 4,
    "flat": true
  },
  {
    "id": "tile_forestblue_backroom_pillar",
    "name": "Back-room-Pillar_blue",
    "role": "floor",
    "file": "images/森林藍/Back-room-Pillar_blue.png",
    "w": 1,
    "h": 4
  },
  {
    "id": "tile_forestblue_backroom_door",
    "name": "Back-room-door-v2_blue",
    "role": "floor",
    "file": "images/森林藍/Back-room-door-v2_blue.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_forestblue_backroom_wall_04",
    "name": "Back-room-wall - 04_blue",
    "role": "floor",
    "file": "images/森林藍/Back-room-wall - 04_blue.png",
    "w": 1,
    "h": 3,
    "flat": true
  },
  {
    "id": "tile_forestblue_backroom_wall05",
    "name": "Back-room-wall05_blue",
    "role": "floor",
    "file": "images/森林藍/Back-room-wall05_blue.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_forestblue_backroom_wall06",
    "name": "Back-room-wall06_blue",
    "role": "floor",
    "file": "images/森林藍/Back-room-wall06_blue.png",
    "w": 2,
    "h": 4
  },
  {
    "id": "tile_mw7ooxaw",
    "name": "moonlake",
    "role": "floor",
    "file": "images/森林/moonlake.png",
    "w": 24,
    "h": 38,
    "flat": true
  },
  {
    "id": "tile_mw7p831v",
    "name": "Back-room-wall-blue",
    "role": "floor",
    "file": "images/森林藍/Back-room-wall-blue.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_forest_time_circle",
    "name": "時間法陣",
    "role": "decor",
    "file": "images/森林/forest_time_circle.png",
    "w": 12,
    "h": 10,
    "flat": true
  },
  {
    "id": "tile_mw9j55ks",
    "name": "time-sigil-320",
    "role": "floor",
    "file": "images/森林/time-sigil-320.png",
    "w": 10,
    "h": 8,
    "flat": true
  },
  {
    "id": "tile_delin_bg_lobby_night",
    "name": "德林小屋大廳（夜）",
    "role": "decor",
    "file": "images/德林小屋/bg_lobby_night.png",
    "w": 12,
    "h": 9,
    "flat": true
  },
  {
    "id": "tile_delin_bg_room_night",
    "name": "德林小屋房間（夜）",
    "role": "decor",
    "file": "images/德林小屋/bg_room_night.png",
    "w": 11,
    "h": 9,
    "flat": true
  },
  {
    "id": "tile_delin_bg_room_night_snow",
    "name": "德林小屋房間（夜・下雪）",
    "role": "decor",
    "file": "images/德林小屋/bg_room_night_snow.png",
    "w": 11,
    "h": 9,
    "flat": true
  },
  {
    "id": "tile_delin_bg_lobby_counter",
    "name": "德林小屋櫃台",
    "role": "decor",
    "file": "images/德林小屋/bg_lobby_counter.png",
    "w": 7,
    "h": 3
  },
  {
    "id": "tile_delin_bg_lobby_table",
    "name": "德林小屋桌子",
    "role": "decor",
    "file": "images/德林小屋/bg_lobby_table.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_delin_bg_lobby_chair",
    "name": "德林小屋椅子",
    "role": "decor",
    "file": "images/德林小屋/bg_lobby_chair.png",
    "w": 1,
    "h": 3
  },
  {
    "id": "tile_delin_bg_room_bed",
    "name": "德林小屋床",
    "role": "decor",
    "file": "images/德林小屋/bg_room_bed.png",
    "w": 3,
    "h": 3
  },
  {
    "id": "tile_delin_bg_room_bed02",
    "name": "德林小屋床02",
    "role": "decor",
    "file": "images/德林小屋/bg_room_bed02.png",
    "w": 3,
    "h": 3
  },
  {
    "id": "tile_delin_bg_room_bedside_table",
    "name": "德林小屋床頭櫃",
    "role": "decor",
    "file": "images/德林小屋/bg_room_bedside table.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_delin_bg_room_dhair01",
    "name": "德林小屋椅子01",
    "role": "decor",
    "file": "images/德林小屋/bg_room_dhair01.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_delin_bg_room_dhair02",
    "name": "德林小屋椅子02",
    "role": "decor",
    "file": "images/德林小屋/bg_room_dhair02.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_mwawwm0n",
    "name": "mrt-rail-track25",
    "role": "floor",
    "file": "images/捷運車站/mrt-rail-track25.png",
    "w": 3,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_mwayj4gp",
    "name": "mrt-room-wall-02",
    "role": "floor",
    "file": "images/捷運車站/mrt-room-wall-02.png",
    "w": 1,
    "h": 4
  },
  {
    "id": "tile_mwbro91n",
    "name": "dynamo-close",
    "role": "floor",
    "file": "images/捷運車站/dynamo-close.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_mweumhnv",
    "name": "dynamo-open",
    "role": "floor",
    "file": "images/捷運車站/dynamo-open.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_mwdka8vr",
    "name": "Poolcore_Traffic_cone",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_Traffic_cone.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_mwdkb1l7",
    "name": "Poolcore_pool_1",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_pool_1.png",
    "w": 3,
    "h": 3,
    "flat": true
  },
  {
    "id": "tile_mwdkcaac",
    "name": "Poolcore_pool_2",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_pool_2.png",
    "w": 4,
    "h": 3,
    "flat": true
  },
  {
    "id": "tile_mwdkcn5r",
    "name": "Poolcore_pool_3",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_pool_3.png",
    "w": 3,
    "h": 3,
    "flat": true
  },
  {
    "id": "tile_mwdkcymx",
    "name": "Poolcore_pool_1_dwn",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_pool_1_dwn.png",
    "w": 3,
    "h": 3,
    "flat": true
  },
  {
    "id": "tile_mwdklejx",
    "name": "Poolcore_pool_2_dwn",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_pool_2_dwn.png",
    "w": 4,
    "h": 3,
    "flat": true
  },
  {
    "id": "tile_mwdlevxi",
    "name": "Poolcore_pool_2_middle",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_pool_2_middle.png",
    "w": 4,
    "h": 3,
    "flat": true
  },
  {
    "id": "tile_mwdqrv1c",
    "name": "Poolcore_wall_shadow",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_wall_shadow.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_mwfznsi8",
    "name": "cozy-plant-fern",
    "role": "floor",
    "file": "images/辦公室裝飾/cozy-plant-fern.png",
    "w": 1.6,
    "h": 1.6
  },
  {
    "id": "tile_mwfznsi9",
    "name": "office-flower-vase",
    "role": "floor",
    "file": "images/辦公室裝飾/office-flower-vase.png",
    "w": 0.8,
    "h": 0.9
  },
  {
    "id": "tile_mwfznsia",
    "name": "office-plant-hanging",
    "attach": true,
    "role": "floor",
    "file": "images/辦公室裝飾/office-plant-hanging.png",
    "w": 0.9,
    "h": 1.4
  },
  {
    "id": "tile_mwfznsib",
    "name": "office-plant-large",
    "role": "floor",
    "file": "images/辦公室裝飾/office-plant-large.png",
    "w": 1.6,
    "h": 1.6
  },
  {
    "id": "tile_mwfznsic",
    "name": "office-plant-medium",
    "role": "floor",
    "file": "images/辦公室裝飾/office-plant-medium.png",
    "w": 1.025,
    "h": 1.1
  },
  {
    "id": "tile_mwfznsid",
    "name": "office-plant-small",
    "role": "floor",
    "file": "images/辦公室裝飾/office-plant-small.png",
    "w": 0.7,
    "h": 0.8
  },
  {
    "id": "tile_mwfznsie",
    "name": "office-plant-vine",
    "attach": true,
    "role": "floor",
    "file": "images/辦公室裝飾/office-plant-vine.png",
    "w": 0.9,
    "h": 1.4
  },
  {
    "id": "tile_mwg0mkxt",
    "name": "cozy-armchair-green-left",
    "role": "floor",
    "file": "images/辦公室裝飾/cozy-armchair-green-left.png",
    "w": 1.6,
    "h": 1.6
  },
  {
    "id": "tile_mwg0mkxu",
    "name": "cozy-bookshelf-narrow",
    "role": "floor",
    "file": "images/辦公室裝飾/cozy-bookshelf-narrow.png",
    "w": 1.175,
    "h": 1.8
  },
  {
    "id": "tile_mwg0mkxv",
    "name": "cozy-lamp-desk",
    "role": "floor",
    "file": "images/辦公室裝飾/cozy-lamp-desk.png",
    "w": 0.7,
    "h": 0.8
  },
  {
    "id": "tile_mwg0mkxw",
    "name": "cozy-lamp-floor-arc",
    "role": "floor",
    "file": "images/辦公室裝飾/cozy-lamp-floor-arc.png",
    "w": 1.6,
    "h": 2.4
  },
  {
    "id": "tile_mwg0mkxx",
    "name": "cozy-low-cabinet",
    "role": "floor",
    "file": "images/辦公室裝飾/cozy-low-cabinet.png",
    "w": 2.4,
    "h": 1.6
  },
  {
    "id": "tile_mwg0mkxz",
    "name": "cozy-room-divider",
    "role": "floor",
    "file": "images/辦公室裝飾/cozy-room-divider.png",
    "w": 1.6,
    "h": 1.6
  },
  {
    "id": "tile_mwg0mky0",
    "name": "cozy-rug-cream",
    "role": "floor",
    "file": "images/辦公室裝飾/cozy-rug-cream.png",
    "w": 2.8,
    "h": 1.775,
    "flat": true
  },
  {
    "id": "tile_mwg0mky1",
    "name": "office-armchair",
    "role": "floor",
    "file": "images/辦公室裝飾/office-armchair.png",
    "w": 1.2,
    "h": 1.375
  },
  {
    "id": "tile_mwg0mky2",
    "name": "office-board-chart",
    "role": "floor",
    "file": "images/辦公室裝飾/office-board-chart.png",
    "w": 2.4,
    "h": 1.525
  },
  {
    "id": "tile_mwg0mky3",
    "name": "office-bookshelf",
    "role": "floor",
    "file": "images/辦公室裝飾/office-bookshelf.png",
    "w": 2.4,
    "h": 2.4
  },
  {
    "id": "tile_mwg0mky4",
    "name": "office-coffee-counter",
    "role": "floor",
    "file": "images/辦公室裝飾/office-coffee-counter.png",
    "w": 1.6,
    "h": 1.6
  },
  {
    "id": "tile_mwg0mky5",
    "name": "office-coffee-table",
    "role": "floor",
    "file": "images/辦公室裝飾/office-coffee-table.png",
    "w": 2.4,
    "h": 1.6
  },
  {
    "id": "tile_mwg0mky6",
    "name": "office-cup-shelf",
    "attach": true,
    "role": "floor",
    "file": "images/辦公室裝飾/office-cup-shelf.png",
    "w": 1.6,
    "h": 0.6
  },
  {
    "id": "tile_mwg0mky7",
    "name": "office-desk",
    "role": "floor",
    "file": "images/辦公室裝飾/office-desk.png",
    "w": 3.2,
    "h": 1.6
  },
  {
    "id": "tile_mwg0mky8",
    "name": "office-desk02",
    "role": "floor",
    "file": "images/辦公室裝飾/office-desk02.png",
    "w": 2.4,
    "h": 1.6
  },
  {
    "id": "tile_mwg0mkya",
    "name": "office-fridge",
    "role": "floor",
    "file": "images/辦公室裝飾/office-fridge.png",
    "w": 1.6,
    "h": 2.4
  },
  {
    "id": "tile_mwg0mkyb",
    "name": "office-kitchen-sink",
    "role": "floor",
    "file": "images/辦公室裝飾/office-kitchen-sink.png",
    "w": 2.4,
    "h": 1.6
  },
  {
    "id": "tile_mwg0mkyc",
    "name": "office-lamp-floor",
    "role": "floor",
    "file": "images/辦公室裝飾/office-lamp-floor.png",
    "w": 0.65,
    "h": 1.5
  },
  {
    "id": "tile_mwg0mkyd",
    "name": "office-lamp-wall",
    "role": "floor",
    "file": "images/辦公室裝飾/office-lamp-wall.png",
    "w": 0.625,
    "h": 0.6
  },
  {
    "id": "tile_mwg0mkye",
    "name": "office-low-shelf",
    "role": "floor",
    "file": "images/辦公室裝飾/office-low-shelf.png",
    "w": 2.4,
    "h": 1.6
  },
  {
    "id": "tile_mwg0mkyk",
    "name": "office-pouf",
    "role": "floor",
    "file": "images/辦公室裝飾/office-pouf.png",
    "w": 0.8,
    "h": 0.8
  },
  {
    "id": "tile_mwg0mkyl",
    "name": "office-round-table",
    "role": "floor",
    "file": "images/辦公室裝飾/office-round-table.png",
    "w": 1.5,
    "h": 1.3
  },
  {
    "id": "tile_mwg0mkym",
    "name": "office-stool",
    "role": "floor",
    "file": "images/辦公室裝飾/office-stool.png",
    "w": 0.8,
    "h": 0.8
  },
  {
    "id": "tile_mwg0mkyn",
    "name": "rug_central_teal_gold_112x88",
    "role": "floor",
    "file": "images/辦公室裝飾/rug_central_teal_gold_112x88.png",
    "w": 2.8,
    "h": 2.2,
    "flat": true
  },
  {
    "id": "tile_mwg0mkyo",
    "name": "rug_desk_sage_128x56",
    "role": "floor",
    "file": "images/辦公室裝飾/rug_desk_sage_128x56.png",
    "w": 3.2,
    "h": 1.4,
    "flat": true
  },
  {
    "id": "tile_mwg0mkyp",
    "name": "rug_discussion_red_216x136",
    "role": "floor",
    "file": "images/辦公室裝飾/rug_discussion_red_216x136.png",
    "w": 5.4,
    "h": 3.4,
    "flat": true
  },
  {
    "id": "tile_mwg0mkyq",
    "name": "rug_lounge_ivory_160x88",
    "role": "floor",
    "file": "images/辦公室裝飾/rug_lounge_ivory_160x88.png",
    "w": 4,
    "h": 2.2,
    "flat": true
  },
  {
    "id": "tile_mwg0mkyr",
    "name": "rug_meeting_a_sage_176x144",
    "role": "floor",
    "file": "images/辦公室裝飾/rug_meeting_a_sage_176x144.png",
    "w": 4.4,
    "h": 3.6,
    "flat": true
  },
  {
    "id": "tile_mwg0mkys",
    "name": "rug_meeting_b_oval_128x96",
    "role": "floor",
    "file": "images/辦公室裝飾/rug_meeting_b_oval_128x96.png",
    "w": 3.2,
    "h": 2.4,
    "flat": true
  },
  {
    "id": "tile_mwg0mkyt",
    "name": "rug_reception_teal_160x44",
    "role": "floor",
    "file": "images/辦公室裝飾/rug_reception_teal_160x44.png",
    "w": 4,
    "h": 1.1,
    "flat": true
  },
  {
    "id": "tile_mwg0mkyu",
    "name": "rug_tea_room_runner_96x24",
    "role": "floor",
    "file": "images/辦公室裝飾/rug_tea_room_runner_96x24.png",
    "w": 2.4,
    "h": 0.6,
    "flat": true
  },
  {
    "id": "tile_mwg0mkyv",
    "name": "rug_work_zone_oatmeal_152x64",
    "role": "floor",
    "file": "images/辦公室裝飾/rug_work_zone_oatmeal_152x64.png",
    "w": 3.8,
    "h": 1.6,
    "flat": true
  },
  {
    "id": "tile_mwg0mkyw",
    "name": "rug_woven_round_104x72",
    "role": "floor",
    "file": "images/辦公室裝飾/rug_woven_round_104x72.png",
    "w": 2.6,
    "h": 1.8,
    "flat": true
  },
  {
    "id": "tile_mwgchw5x",
    "name": "Poolcore_lane line",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_lane line.png",
    "w": 3,
    "h": 1
  },
  {
    "id": "tile_mwgdh193",
    "name": "Poolcore_wall_break",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_wall_break.png",
    "w": 4,
    "h": 4,
    "flat": true
  },
  {
    "id": "tile_mwgdrgpy",
    "name": "Poolcore_mrt-exit-2",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_mrt-exit-2.png",
    "w": 5,
    "h": 6,
    "flat": true
  },
  {
    "id": "tile_mwggq9a4",
    "name": "Poolcore_water",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_water_solid.png",
    "w": 2,
    "h": 2,
    "flat": true,
    "water": {
      "depth": 20,
      "speed": 40,
      "see": 45
    }
  },
  {
    "id": "tile_mwgiwd63",
    "name": "Poolcore_water_deep",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_water_deep.png",
    "w": 2,
    "h": 2,
    "flat": true,
    "water": {
      "depth": 10,
      "speed": 40,
      "see": 45
    }
  },
  {
    "id": "tile_poolwater_dark",
    "name": "Poolcore_water_dark",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_water_dark_solid.png",
    "w": 2,
    "h": 2,
    "flat": true,
    "water": {
      "depth": 20,
      "speed": 40,
      "see": 45
    }
  },
  {
    "id": "tile_poolwater_deep_dark",
    "name": "Poolcore_water_deep_dark",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_water_deep_dark_solid.png",
    "w": 2,
    "h": 2,
    "flat": true,
    "water": {
      "depth": 10,
      "speed": 40,
      "see": 45
    }
  },
  {
    "id": "tile_mwgn2tt1",
    "name": "Poolcore_water_S",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_water_S_solid.png",
    "w": 1,
    "h": 1,
    "water": {
      "depth": 25,
      "speed": 40,
      "see": 45
    },
    "flat": true
  },
  {
    "id": "tile_poolwater_s_dark",
    "name": "Poolcore_water_S_dark",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_water_S_dark_solid.png",
    "w": 1,
    "h": 1,
    "water": {
      "depth": 25,
      "speed": 40,
      "see": 45
    },
    "flat": true
  },
  {
    "id": "tile_mwgnngo0",
    "name": "Poolcore_mrt-exit-2-sealed",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_mrt-exit-2-sealed.png",
    "w": 5,
    "h": 6
  },
  {
    "id": "tile_mwuj8w8i",
    "name": "Poolcore_pool_4",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_pool_4.png",
    "w": 4,
    "h": 3,
    "flat": true
  },
  {
    "id": "tile_mwujtpva",
    "name": "Poolcore-pool_stair_block_Straight02",
    "role": "floor",
    "file": "images/Poolcore/Poolcore-pool_stair_block_Straight02.png",
    "w": 2,
    "h": 2,
    "flat": true
  },
  {
    "id": "tile_mwuke4ee",
    "name": "Poolcore_pool_3 -02",
    "role": "floor",
    "file": "images/Poolcore/Poolcore_pool_3 -02.png",
    "w": 3,
    "h": 3,
    "flat": true
  },
  {
    "id": "tile_mwxvauz0",
    "name": "poolcore-deep-water-gradientx5",
    "role": "floor",
    "file": "images/Poolcore/poolcore-deep-water-gradientx5.png",
    "w": 5,
    "h": 7,
    "flat": true
  },
  {
    "id": "tile_mx4373k4",
    "name": "BG01",
    "role": "floor",
    "file": "images/01-station-hall/BG01.png",
    "w": 43,
    "h": 24,
    "flat": true
  },
  {
    "id": "tile_mx437aes",
    "name": "BG01-crack01",
    "role": "floor",
    "file": "images/01-station-hall/BG01-crack01.png",
    "w": 43,
    "h": 24,
    "flat": true
  },
  {
    "id": "tile_mx439ehw",
    "name": "BG01-crack02",
    "role": "floor",
    "file": "images/01-station-hall/BG01-crack02.png",
    "w": 43,
    "h": 24,
    "flat": true
  },
  {
    "id": "tile_mx43a6hp",
    "name": "Poolcore-stair_middle - gary",
    "role": "floor",
    "file": "images/Poolcore/Poolcore-stair_middle - gary.png",
    "w": 2,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_mx49ksir",
    "name": "BG01-water",
    "role": "floor",
    "file": "images/01-station-hall/BG01-water.png",
    "w": 43,
    "h": 21
  },
  {
    "id": "tile_mx5vbbzy",
    "name": "pillar_core01",
    "role": "floor",
    "file": "images/01-station-hall/pillar_core01.png",
    "w": 4,
    "h": 11
  },
  {
    "id": "tile_pillar_core02",
    "name": "pillar_core02",
    "role": "floor",
    "file": "images/01-station-hall/pillar_core02.png",
    "w": 4,
    "h": 11
  },
  {
    "id": "tile_pillar_core03",
    "name": "pillar_core03",
    "role": "floor",
    "file": "images/01-station-hall/pillar_core03.png",
    "w": 4,
    "h": 11
  },
  {
    "id": "tile_mx3h793i",
    "name": "Crack",
    "role": "floor",
    "file": "images/01-station-hall/Crack.png",
    "w": 50,
    "h": 14,
    "flat": true
  },
  {
    "id": "tile_mx3lykf6",
    "name": "Poolcore-stair_middle - gary",
    "role": "floor",
    "file": "images/Poolcore/Poolcore-stair_middle - gary.png",
    "w": 2,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_mx3m4h65",
    "name": "BG01",
    "role": "floor",
    "file": "images/01-station-hall/BG01.png",
    "w": 43,
    "h": 24,
    "flat": true
  },
  {
    "id": "tile_mx3m4owi",
    "name": "BG01-crack01",
    "role": "floor",
    "file": "images/01-station-hall/BG01-crack01.png",
    "w": 43,
    "h": 24,
    "flat": true
  },
  {
    "id": "tile_mx3m4um7",
    "name": "BG01-crack02",
    "role": "floor",
    "file": "images/01-station-hall/BG01-crack02.png",
    "w": 43,
    "h": 24,
    "flat": true
  },
  {
    "id": "tile_ruined_glass_door",
    "name": "玻璃門（雙開・毀壞）",
    "role": "floor",
    "file": "images/收容觀察室/毀壞/containment-glass-door-ruined.png",
    "w": 5,
    "h": 3
  },
  {
    "id": "tile_ruined_bed_vertical",
    "name": "直向床（毀壞）",
    "role": "floor",
    "file": "images/收容觀察室/毀壞/bed-vertical-ruined.png",
    "w": 2,
    "h": 4
  },
  {
    "id": "tile_ruined_table",
    "name": "桌子（毀壞）",
    "role": "floor",
    "file": "images/收容觀察室/毀壞/containment-table-ruined.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_ruined_tall_cabinet",
    "name": "高櫃（毀壞）",
    "role": "floor",
    "file": "images/收容觀察室/毀壞/containment-tall-cabinet-ruined.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_ruined_equipment_cabinets",
    "name": "設備櫃組（毀壞）",
    "role": "floor",
    "file": "images/收容觀察室/毀壞/containment-equipment-cabinets-ruined.png",
    "w": 2,
    "h": 4
  },
  {
    "id": "tile_ruined_medical_cart",
    "name": "醫療儀器推車（毀壞）",
    "role": "floor",
    "file": "images/收容觀察室/毀壞/containment-medical-monitor-cart-ruined.png",
    "w": 2,
    "h": 3
  },
  {
    "id": "tile_ruined_wall_1",
    "name": "收容室牆面（毀壞1）",
    "role": "floor",
    "file": "images/收容觀察室/毀壞/containment-wall-ruined-1.png",
    "w": 1,
    "h": 4
  },
  {
    "id": "tile_ruined_wall_2",
    "name": "收容室牆面（毀壞2）",
    "role": "floor",
    "file": "images/收容觀察室/毀壞/containment-wall-ruined-2.png",
    "w": 1,
    "h": 4
  },
  {
    "id": "tile_ruined_wall_3",
    "name": "收容室牆面（毀壞3）",
    "role": "floor",
    "file": "images/收容觀察室/毀壞/containment-wall-ruined-3.png",
    "w": 1,
    "h": 4
  },
  {
    "id": "tile_ruined_floor_1",
    "name": "收容室地板（腐蝕1）",
    "role": "floor",
    "file": "images/收容觀察室/毀壞/containment-floor-tile-ruined-1.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_ruined_floor_2",
    "name": "收容室地板（腐蝕2）",
    "role": "floor",
    "file": "images/收容觀察室/毀壞/containment-floor-tile-ruined-2.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_ruined_floor_3",
    "name": "收容室地板（腐蝕3）",
    "role": "floor",
    "file": "images/收容觀察室/毀壞/containment-floor-tile-ruined-3.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_ruined_chair_back",
    "name": "折疊椅（背面・毀壞）",
    "role": "floor",
    "file": "images/收容觀察室/毀壞/folding-chair-back-ruined.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_ruined_chair_fallen",
    "name": "折疊椅（倒下）",
    "role": "floor",
    "file": "images/收容觀察室/毀壞/folding-chair-fallen.png",
    "w": 2,
    "h": 1
  },
  {
    "id": "tile_ruined_desk_lamp",
    "name": "桌燈（倒下）",
    "attach": true,
    "role": "floor",
    "file": "images/收容觀察室/毀壞/desk-lamp-fallen.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_ruined_book_stack",
    "name": "書堆（毀壞）",
    "attach": true,
    "role": "floor",
    "file": "images/收容觀察室/毀壞/book-stack-ruined.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_ruined_security_camera",
    "name": "監視器（壞掉）",
    "attach": true,
    "role": "floor",
    "file": "images/收容觀察室/毀壞/security-camera-ruined.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_mx8uwcs8",
    "name": "EmergencyLight",
    "attach": true,
    "role": "floor",
    "file": "images/收容觀察室/EmergencyLight.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_kitchen_night_bg",
    "name": "小屋廚房（夜・整間背景）",
    "role": "floor",
    "file": "images/bg_kitchen_night/bg_kitchen_night.png",
    "w": 11,
    "h": 9,
    "flat": true
  },
  {
    "id": "tile_kitchen_night_bg_snow",
    "name": "小屋廚房（夜・下雪・整間背景）",
    "role": "floor",
    "file": "images/bg_kitchen_night/bg_kitchen_night_snow.png",
    "w": 11,
    "h": 9,
    "flat": true
  },
  {
    "id": "tile_kitchen_stove",
    "name": "火爐（會動）",
    "role": "floor",
    "file": "images/bg_kitchen_night/bg_kitchen_stove.png",
    "w": 4,
    "h": 4,
    "anim": {
      "file": "images/bg_kitchen_night/bg_kitchen_stove_anim.png",
      "frames": 8,
      "fps": 8
    }
  },
  {
    "id": "tile_kitchen_stove_cook",
    "name": "火爐・煮湯（會動）",
    "role": "floor",
    "file": "images/bg_kitchen_night/bg_kitchen_stove_cook.png",
    "w": 4,
    "h": 4,
    "anim": {
      "file": "images/bg_kitchen_night/bg_kitchen_stove_cook_anim.png",
      "frames": 8,
      "fps": 8
    }
  },
  {
    "id": "tile_kitchen_table",
    "name": "小圓桌（蠟燭、杯子）",
    "role": "floor",
    "file": "images/bg_kitchen_night/bg_kitchen_table.png",
    "w": 3,
    "h": 2
  },
  {
    "id": "tile_kitchen_table_cup",
    "name": "小圓桌（只有杯子，蠟燭台拆出去）",
    "role": "floor",
    "file": "images/bg_kitchen_night/bg_kitchen_table_cup.png",
    "w": 3,
    "h": 2
  },
  {
    "id": "tile_kitchen_chair",
    "name": "小圓凳",
    "role": "floor",
    "file": "images/bg_kitchen_night/bg_kitchen_chair.png",
    "w": 1,
    "h": 2
  },
  {
    "id": "tile_kitchen_items",
    "name": "水桶與麻袋",
    "role": "floor",
    "file": "images/bg_kitchen_night/bg_kitchen_items.png",
    "w": 3,
    "h": 2
  },
  {
    "id": "tile_kitchen_food_01",
    "name": "一碗濃湯",
    "attach": true,
    "role": "floor",
    "file": "images/bg_kitchen_night/food_01.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_kitchen_food_02",
    "name": "一碗紫色的湯",
    "role": "floor",
    "file": "images/bg_kitchen_night/food_02.png",
    "w": 2,
    "h": 2
  },
  {
    "id": "tile_mxj35pg6",
    "name": "relics",
    "role": "floor",
    "file": "images/回憶場景/relics.png",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_mxj36yc0",
    "name": "relics02",
    "role": "floor",
    "file": "images/回憶場景/relics02.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_mxj41cxx",
    "name": "Medicine_red -02",
    "role": "floor",
    "file": "images/德林小屋/Medicine_red -02.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_mxj42rs7",
    "name": "bouquet",
    "role": "floor",
    "file": "images/德林小屋/bouquet.png",
    "w": 1,
    "h": 1
  },
  {
    "id": "tile_mxj4a4ys",
    "name": "forget_circle_black_120",
    "role": "floor",
    "file": "images/德林小屋/forget_circle_black_120.png",
    "w": 3,
    "h": 3,
    "flat": true
  },
  {
    "id": "color_mxj4f9id",
    "name": "色塊",
    "role": "floor",
    "color": "#8f8f8f",
    "w": 1,
    "h": 1,
    "systemColor": true,
    "flat": true
  },
  {
    "id": "tile_mxj4pbyo",
    "name": "winterA_knuckles_item-02",
    "role": "floor",
    "file": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoCAYAAACM/rhtAAAACXBIWXMAAAsTAAALEwEAmpwYAAAGs2lUWHRYTUw6Y29tLmFkb2JlLnhtcAAAAAAAPD94cGFja2V0IGJlZ2luPSLvu78iIGlkPSJXNU0wTXBDZWhpSHpyZVN6TlRjemtjOWQiPz4gPHg6eG1wbWV0YSB4bWxuczp4PSJhZG9iZTpuczptZXRhLyIgeDp4bXB0az0iQWRvYmUgWE1QIENvcmUgNi4wLWMwMDIgNzkuMTY0NDg4LCAyMDIwLzA3LzEwLTIyOjA2OjUzICAgICAgICAiPiA8cmRmOlJERiB4bWxuczpyZGY9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkvMDIvMjItcmRmLXN5bnRheC1ucyMiPiA8cmRmOkRlc2NyaXB0aW9uIHJkZjphYm91dD0iIiB4bWxuczp4bXA9Imh0dHA6Ly9ucy5hZG9iZS5jb20veGFwLzEuMC8iIHhtbG5zOmRjPSJodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLyIgeG1sbnM6cGhvdG9zaG9wPSJodHRwOi8vbnMuYWRvYmUuY29tL3Bob3Rvc2hvcC8xLjAvIiB4bWxuczp4bXBNTT0iaHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyIgeG1sbnM6c3RFdnQ9Imh0dHA6Ly9ucy5hZG9iZS5jb20veGFwLzEuMC9zVHlwZS9SZXNvdXJjZUV2ZW50IyIgeG1wOkNyZWF0b3JUb29sPSJBZG9iZSBQaG90b3Nob3AgMjcuMTEgKFdpbmRvd3MpIiB4bXA6Q3JlYXRlRGF0ZT0iMjAyNi0xMi0xMFQxMzozNzoxOSswODowMCIgeG1wOk1vZGlmeURhdGU9IjIwMjYtMTItMTFUMjM6MTU6NTQrMDg6MDAiIHhtcDpNZXRhZGF0YURhdGU9IjIwMjYtMTItMTFUMjM6MTU6NTQrMDg6MDAiIGRjOmZvcm1hdD0iaW1hZ2UvcG5nIiBwaG90b3Nob3A6Q29sb3JNb2RlPSIzIiBwaG90b3Nob3A6SUNDUHJvZmlsZT0ic1JHQiBJRUM2MTk2Ni0yLjEiIHhtcE1NOkluc3RhbmNlSUQ9InhtcC5paWQ6MjQ0ZmIxMzctY2FhMi03ODRiLWE3NzgtN2RmMWYxZmFjODY3IiB4bXBNTTpEb2N1bWVudElEPSJ4bXAuZGlkOjRjYTdmN2NlLTYzMmMtNzQ0MC04MDgwLWMwYmYwNTQyMWZkNiIgeG1wTU06T3JpZ2luYWxEb2N1bWVudElEPSJ4bXAuZGlkOjRjYTdmN2NlLTYzMmMtNzQ0MC04MDgwLWMwYmYwNTQyMWZkNiI+IDx4bXBNTTpIaXN0b3J5PiA8cmRmOlNlcT4gPHJkZjpsaSBzdEV2dDphY3Rpb249ImNyZWF0ZWQiIHN0RXZ0Omluc3RhbmNlSUQ9InhtcC5paWQ6NGNhN2Y3Y2UtNjMyYy03NDQwLTgwODAtYzBiZjA1NDIxZmQ2IiBzdEV2dDp3aGVuPSIyMDI2LTEyLTEwVDEzOjM3OjE5KzA4OjAwIiBzdEV2dDpzb2Z0d2FyZUFnZW50PSJBZG9iZSBQaG90b3Nob3AgMjcuMTEgKFdpbmRvd3MpIi8+IDxyZGY6bGkgc3RFdnQ6YWN0aW9uPSJzYXZlZCIgc3RFdnQ6aW5zdGFuY2VJRD0ieG1wLmlpZDo4MjQ0NzcwZS1hODU2LWE3NDktOTE4YS04YWJjZTMyOTdhZmMiIHN0RXZ0OndoZW49IjIwMjYtMTItMTBUMTQ6MDM6NTkrMDg6MDAiIHN0RXZ0OnNvZnR3YXJlQWdlbnQ9IkFkb2JlIFBob3Rvc2hvcCAyNy4xMSAoV2luZG93cykiIHN0RXZ0OmNoYW5nZWQ9Ii8iLz4gPHJkZjpsaSBzdEV2dDphY3Rpb249InNhdmVkIiBzdEV2dDppbnN0YW5jZUlEPSJ4bXAuaWlkOjI0NGZiMTM3LWNhYTItNzg0Yi1hNzc4LTdkZjFmMWZhYzg2NyIgc3RFdnQ6d2hlbj0iMjAyNi0xMi0xMVQyMzoxNTo1NCswODowMCIgc3RFdnQ6c29mdHdhcmVBZ2VudD0iQWRvYmUgUGhvdG9zaG9wIDIyLjAgKFdpbmRvd3MpIiBzdEV2dDpjaGFuZ2VkPSIvIi8+IDwvcmRmOlNlcT4gPC94bXBNTTpIaXN0b3J5PiA8L3JkZjpEZXNjcmlwdGlvbj4gPC9yZGY6UkRGPiA8L3g6eG1wbWV0YT4gPD94cGFja2V0IGVuZD0iciI/Pm2/NQQAAAHKSURBVFiF7ZYxT9tAFIC/OxES46QegoSERCAbydbf0B/RoaqQyMJCB6QM9Ad07FBVFUumqAMS/AbWbmztCAkSS8mQlhhcGT+GKMauisr5pDbDfZutd/e+e/eebCUizDP6fwv8DSdoixO0xQna4gRtcYK2OEFbnKAtcy+4UGTRab0OwPPRiFbgi1aK8EcIwLmIt6HUDUxPnwBnSaKKCqoif9RNrUUBAnTK+dyH5SVeRmHuXS8SZvGmssYVbGotH/2HZafxHb3o4ZAdwvxzWZGNb2otJpJGPTiTu9xapatLdHUp3eRcJE1aqXmcJYmabb47ienqEpdbq5wcv6AVVJ98bcYV/BLfcdz/ztfxRLUDXyKmfbahVC5pK6jKYs0j+nVLpeal8ab5Cg1JLEI78GV/e4XBwSDtw/WddQDeZmIHBwP2t1doB77EBfrdaEiUUmw+82Xv9XLu/btPQyq1pT+u+T32ff+Kb+PrJ/dgoSluBdVU8sPnEdfjyaOCC1rx5lWdYe+Co0XPSA4KXnGWafKQRqZSw94Fjc5aLq7RWYP+lfH+hSoI5Cbx9mf4aAWzmFYPLAT/FXP/LXaCtjhBW5ygLU7QFidoy9wL3gMHYJuv39BT2wAAAABJRU5ErkJggg==",
    "w": 1,
    "h": 1,
    "flat": true
  },
  {
    "id": "tile_mxj58zei",
    "name": "guagua",
    "attach": true,
    "role": "floor",
    "file": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoCAYAAACM/rhtAAAACXBIWXMAAAsTAAALEwEAmpwYAAAFFmlUWHRYTUw6Y29tLmFkb2JlLnhtcAAAAAAAPD94cGFja2V0IGJlZ2luPSLvu78iIGlkPSJXNU0wTXBDZWhpSHpyZVN6TlRjemtjOWQiPz4gPHg6eG1wbWV0YSB4bWxuczp4PSJhZG9iZTpuczptZXRhLyIgeDp4bXB0az0iQWRvYmUgWE1QIENvcmUgNi4wLWMwMDIgNzkuMTY0NDg4LCAyMDIwLzA3LzEwLTIyOjA2OjUzICAgICAgICAiPiA8cmRmOlJERiB4bWxuczpyZGY9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkvMDIvMjItcmRmLXN5bnRheC1ucyMiPiA8cmRmOkRlc2NyaXB0aW9uIHJkZjphYm91dD0iIiB4bWxuczp4bXA9Imh0dHA6Ly9ucy5hZG9iZS5jb20veGFwLzEuMC8iIHhtbG5zOmRjPSJodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLyIgeG1sbnM6cGhvdG9zaG9wPSJodHRwOi8vbnMuYWRvYmUuY29tL3Bob3Rvc2hvcC8xLjAvIiB4bWxuczp4bXBNTT0iaHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyIgeG1sbnM6c3RFdnQ9Imh0dHA6Ly9ucy5hZG9iZS5jb20veGFwLzEuMC9zVHlwZS9SZXNvdXJjZUV2ZW50IyIgeG1wOkNyZWF0b3JUb29sPSJBZG9iZSBQaG90b3Nob3AgMjIuMCAoV2luZG93cykiIHhtcDpDcmVhdGVEYXRlPSIyMDI2LTEyLTExVDIzOjI5OjMyKzA4OjAwIiB4bXA6TW9kaWZ5RGF0ZT0iMjAyNi0xMi0xMVQyMzozMDo1MiswODowMCIgeG1wOk1ldGFkYXRhRGF0ZT0iMjAyNi0xMi0xMVQyMzozMDo1MiswODowMCIgZGM6Zm9ybWF0PSJpbWFnZS9wbmciIHBob3Rvc2hvcDpDb2xvck1vZGU9IjMiIHBob3Rvc2hvcDpJQ0NQcm9maWxlPSJzUkdCIElFQzYxOTY2LTIuMSIgeG1wTU06SW5zdGFuY2VJRD0ieG1wLmlpZDo4MWVmNDA1Yy05YjZhLTJkNDMtOTE0MS04OGFiM2E1YWMzZjQiIHhtcE1NOkRvY3VtZW50SUQ9InhtcC5kaWQ6ODFlZjQwNWMtOWI2YS0yZDQzLTkxNDEtODhhYjNhNWFjM2Y0IiB4bXBNTTpPcmlnaW5hbERvY3VtZW50SUQ9InhtcC5kaWQ6ODFlZjQwNWMtOWI2YS0yZDQzLTkxNDEtODhhYjNhNWFjM2Y0Ij4gPHhtcE1NOkhpc3Rvcnk+IDxyZGY6U2VxPiA8cmRmOmxpIHN0RXZ0OmFjdGlvbj0iY3JlYXRlZCIgc3RFdnQ6aW5zdGFuY2VJRD0ieG1wLmlpZDo4MWVmNDA1Yy05YjZhLTJkNDMtOTE0MS04OGFiM2E1YWMzZjQiIHN0RXZ0OndoZW49IjIwMjYtMTItMTFUMjM6Mjk6MzIrMDg6MDAiIHN0RXZ0OnNvZnR3YXJlQWdlbnQ9IkFkb2JlIFBob3Rvc2hvcCAyMi4wIChXaW5kb3dzKSIvPiA8L3JkZjpTZXE+IDwveG1wTU06SGlzdG9yeT4gPC9yZGY6RGVzY3JpcHRpb24+IDwvcmRmOlJERj4gPC94OnhtcG1ldGE+IDw/eHBhY2tldCBlbmQ9InIiPz55Ta+eAAACEUlEQVRYhe2YP2gTURzHPyciDkILrUskVEgxlZSkYF1SFAShLS6Ncwk4dIjW0sFBcA4uDsGqGTq0BGebpbRCQLA0Q22hlmQoKBiKWXTJFlzOIdx5f967y/kEM7zP8n73vffufXjv4B5nmKbJIHPufwuEoQVV0YKqaEFVtKAqWlCV87IbhmGQyY5G+lB/rv80rG/75fitSGN/nO0ZkQQz2VHzdeVhlDl4lH9jAvZEhxe+ue6PfT0DoJWIu/LpX1elz5QKAnz6chhJUIRIysq8uYjQd3B+pcH8SsOXr5fzrJfzoYJXUo99tbdVEhThFAuT/N5cs0Ws2tmGEbjFADsvJ6VyzmypUBGObyXi1D11K1G1W2XB1dltAErv7wGwVKiwGlt09Sm13wrHXtp5xVBsik77OLDl+qJwPPzlFt+5XxDWXvqR67SPA+cKXUFr5Zx8eFd21bIV7EduKDalJujlwccGHZ66M2Dj9qSvryWRztWAGidbd6NO18c7OPPCHcxIOu4/8UV/5KDerZLOwcmWf+uVBC1Ob8wBkDzatWvrWkZv+2rUu1U7S+dqPsl/IugUCZJyknneBSB7ccGWHF5YZuRaktSzU2CCZnFMTbAk2Lp+aRaTpFjuSVZ7clEJFLw5Ph3pYZscuK57q+QWbRaTdu7sI8OQ/foYlOOWVHBQGPgTtRZURQuqogVV0YKqaEFVfgP5CN4eRdsoegAAAABJRU5ErkJggg==",
    "w": 1,
    "h": 1
  }
];
