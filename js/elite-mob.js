/* ===== 菁英體：一般怪物的加強版（不是 BOSS）=====
   - 外觀：跟金蕉大王帶的大隻隊員一樣，整隻放大（沒有 BOSS 血條、不放 BOSS 音樂、不算 BOSS 難度倍率）。
   - 史萊姆的菁英體＝巨型史萊姆（makeEliteSlime）；編輯器勾掉「可以當菁英」的種類（off）不會變。
   - 比一般的：體型大 scale 倍、走路慢 slow 倍、攻擊間隔長 slow 倍、攻擊力 atk 倍、血量 hp 倍、掉的結晶碎片 reward 倍。
   - 數字都在 data/monsters.js 的 ELITE_SETTINGS_DEFAULT（怪物編輯器「⭐ 菁英體」改；共用一組，每種怪物可以個別覆寫），
     讀法在 js/monster-data.js 的 eliteFor。
   - 怎麼出現：
       1. 核心召喚的一般怪物，有 chance 的機率直接是菁英體（js/anomalous-core.js 的 spawnCoreGroup 呼叫 rollEliteMob）。
       2. 營地被定時突襲時，小隊裡挑一隻當菁英隊長（js/camp-raid.js 的 launchCampRaid 呼叫 makeEliteMob）。
   - 身上記 e.eliteMob = true、e.eliteSlow＝攻擊間隔要乘幾倍（js/enemy-ai.js 打人、打隊員、打建築時用）。
     注意：e.elite（沒有 Mob）是鳥頭大隊長那種「地圖 BOSS」，跟這裡的菁英體不一樣。 */

// 這隻怪物能不能變成菁英體：BOSS、BOSS 帶的隊員、已經放大過的、巨型／小史萊姆、練習用的、劇情演出用的都不行
function canBeEliteMob(e) {
  if (!e || e.eliteMob || e.hp <= 0 || e.dummy || e.practice || e.ratKingHand || e.beBig || e.beOwner || e.bkSquad) return false;
  if (typeof isDifficultyBoss === 'function' && isDifficultyBoss(e)) return false;
  if (e.type === 'slime' && (e.variant === 'giant' || e.variant === 'mini')) return false;
  if (typeof eliteFor === 'function' && eliteFor(e.type).off) return false;   // 編輯器勾掉的（例如小虱目魚小子、小丑魚幼體）
  return true;
}

// 把一隻怪物變成菁英體；回傳有沒有變成
function makeEliteMob(e) {
  if (!canBeEliteMob(e)) return false;
  if (e.type === 'slime') return makeEliteSlime(e);   // 史萊姆的菁英體＝巨型史萊姆
  const g = eliteFor(e.type);
  // 放大（史萊姆的影子跟著 sizeMul 變大）
  e.drawWidth = Math.round((e.drawWidth || 42) * g.scale); e.drawHeight = Math.round((e.drawHeight || 33) * g.scale);
  if (e.sizeMul) e.sizeMul *= g.scale;
  // 變慢：走路速度除以 slow；攻擊間隔乘 slow（js/enemy-ai.js 讀 e.eliteSlow）
  e.speed /= g.slow; e.eliteSlow = g.slow;
  // 打人更痛、血更多（已經算好難度的數字再乘）
  for (const k of ['playerDamage', 'sentryDamage', 'buildingDamage']) if (typeof e[k] === 'number') e[k] = Math.round(e[k] * g.atk);
  e.eliteAtk = g.atk;   // 自爆史萊姆的爆炸這種「招式自己帶傷害數字」的也乘（js/combat-feel.js 的 slimeExplodeNow）
  const ratio = e.maxhp > 0 ? e.hp / e.maxhp : 1;
  e.maxhp = Math.max(1, Math.round(e.maxhp * g.hp)); e.hp = Math.max(1, Math.round(e.maxhp * ratio));
  // 掉比較多（結晶碎片；經費欄位也一起乘，之後如果打怪會給錢也照倍率）
  if (typeof e.crystals === 'number') e.crystals = Math.round(e.crystals * g.reward);
  else e.crystals = Math.round(3 * g.reward);   // 沒寫的怪物死掉時照 3 顆算（js/game.js）
  if (typeof e.reward === 'number') e.reward = Math.round(e.reward * g.reward);
  // 很重：比較不會被打退（跟金蕉大王的大隻隊員一樣）
  e.knockMul = (e.knockMul ?? 1) * .3;
  // 菁英體一律算大型怪物：一格寬的門口、窄走廊擠不過去，也不能穿過停著的捷運車廂（js/enemy-ai.js、js/mrt-train.js 看 e.wide）
  e.wide = true;
  e.eliteMob = true;
  return true;
}

// 史萊姆的菁英體：直接變成巨型史萊姆（數值照「🟢 史萊姆種類」的巨型史萊姆，js/combat-feel.js 的 SLIME_VARIANTS.giant）
function makeEliteSlime(e) {
  const spec = ACTIVE_MONSTERS.find(m => m.id === 'slime'); if (!spec) return false;
  const g = createMonster(spec, e.x, e.y, 'giant');   // 照巨型史萊姆生一隻，再把數值搬到原本這隻身上（位置、狀態不變）
  const ratio = e.maxhp > 0 ? e.hp / e.maxhp : 1;
  for (const k of ['variant', 'tint', 'sizeMul', 'wide', 'maxhp', 'speed', 'playerDamage', 'sentryDamage', 'buildingDamage', 'reward', 'crystals', 'drawWidth', 'drawHeight']) e[k] = g[k];
  e.hp = Math.max(1, Math.round(e.maxhp * ratio));
  e.eliteMob = true;
  return true;
}

// 核心剛召喚出來的怪物：照機率變成菁英體
function rollEliteMob(e) {
  if (!canBeEliteMob(e)) return false;
  const chance = eliteFor(e.type).chance;
  return chance > 0 && Math.random() < chance ? makeEliteMob(e) : false;
}
