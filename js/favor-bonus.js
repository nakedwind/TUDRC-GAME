// ============================================================
//  好感度加成（遊戲和「💗 好感編輯器」共用這一份，數字才不會兩邊不一樣）
//  ・好感度等級、每一級的出勤加成寫在 data/gifts.js 的 FAVOR_LEVELS（用好感編輯器改）。
//  ・加成是「到這一級就有這些」，不是一級一級疊上去：例如羈絆寫攻擊 +8%，就是 +8%。
//  ・效果種類跟出勤補給一樣（data/supplies.js 的 SORTIE_BUFF_KINDS）：攻擊、攻速、防禦、生命上限、負荷累積（嚮導是疏導量）。
//  ・戰鬥裡讀加成的地方都走 js/sortie-supply.js 的 sortieBuff，它會把這裡的好感度加成一起算進去；
//    生命上限在隊員出場時一次算好（applySortieBuff）。
// ============================================================
const FAVOR_BONUS_KEYS = ['atk', 'spd', 'def', 'hp', 'calm'];

// 某個角色的等級表：大家共用的 FAVOR_LEVELS，再加上這個角色自己多出來的等級
//（data/gifts.js 的 FAVOR_EXTRA_LEVELS，例如雷德的「特別」；好感編輯器「⭐ 角色專屬等級」改）
function favorLevelsOf(id) {
  const extra = (typeof FAVOR_EXTRA_LEVELS !== 'undefined' && id && FAVOR_EXTRA_LEVELS[id]) || [];
  return extra.length ? FAVOR_LEVELS.concat(extra).sort((a, b) => a.need - b.need) : FAVOR_LEVELS;
}
// 畫面上寫的好感度上限：一律是共用等級的最高點數（100）。
// 雷德這種有專屬等級的人，超過 100 還能再升（隱藏小彩蛋），但畫面上不先講、不劇透
function favorShownMax() { return Math.max(1, FAVOR_LEVELS[FAVOR_LEVELS.length - 1].need); }
// 好感度真正的上限：這個角色最高一級的點數（一般角色 100；雷德有專屬等級「特別」，所以是 120），到了就不再增加。
// 不另外寫數字：好感編輯器改了最高一級的點數，上限就跟著變
function favorMax(id) { const L = favorLevelsOf(id); return Math.max(1, L[L.length - 1].need); }
// 畫面上要提示的「下一級」：專屬的隱藏等級不提示（回傳 null，就會寫成「已經是最高等級」）
function favorShownNext(id, lv) {
  const next = favorLevelsOf(id)[lv + 1];
  return next && next.need <= favorShownMax() ? next : null;
}
// 好感點數 → 第幾級（0＝第一級）；id＝哪個角色（有專屬等級的人等級表比較長）
function favorLevel(points, id) {
  let lv = 0;
  favorLevelsOf(id).forEach((level, i) => { if ((points || 0) >= level.need) lv = i; });
  return lv;
}
// 某一級的顏色（data/gifts.js 每一級的 color，好感編輯器改）；沒寫顏色就用粉紅色
const FAVOR_DEFAULT_COLOR = '#ff9ccf';
const favorColorOf = level => (level && /^#[0-9a-f]{6}$/i.test(level.color || '') ? level.color : FAVOR_DEFAULT_COLOR);
// 第幾級的加成（沒寫＝沒有加成）
const favorBonusAt = (lv, id) => { const L = favorLevelsOf(id)[lv]; return (L && L.bonus) || {}; };
// 某位隊員現在的加成（照他目前的好感度；溫特是玩家自己，沒有）
// 可以出勤的人（data/balance.js 的 ROSTER）才有好感度加成；不能出勤的人（例如諾亞、亞許）好感度照樣升，但沒有加成、也不提示加成
// 編輯器沒有載入 ROSTER 時一律當作可以（編輯器要看得到每一級的加成）
function favorCanSortie(id) { return typeof ROSTER === 'undefined' || ROSTER.includes(id); }
function favorBonusOf(type) {
  if (!type || type === 'winter' || typeof favorPoints === 'undefined' || !favorCanSortie(type)) return {};
  return favorBonusAt(favorLevel(favorPoints[type] || 0, type), type);
}
// 戰鬥裡讀某一種加成（t＝隊員；key＝atk／spd／def／hp／calm）
const favorBuff = (t, key) => (t && favorBonusOf(t.type)[key]) || 0;

// 加成寫成一行字，例如「⚔️ 攻擊 +5%　🛡️ 防禦 +3%」；guide＝嚮導（負荷累積改說疏導量）
function favorBonusText(bonus, guide) {
  const kinds = typeof SORTIE_BUFF_KINDS !== 'undefined' ? SORTIE_BUFF_KINDS : {};
  return FAVOR_BONUS_KEYS.filter(k => (bonus || {})[k] > 0).map(k => {
    const kind = kinds[k] || { name: k, icon: '' }, pct = Math.round(bonus[k] * 100) + '%';
    if (k === 'calm' && guide) return kind.icon + ' 疏導量 +' + pct;
    return kind.icon + ' ' + kind.name + (kind.minus ? ' −' : ' +') + pct;
  }).join('　');
}

// 找他說話：照好感度挑「平常說話」要從哪些台詞裡抽（data/dialogues.js）
//   talk4＝升到這個角色的專屬等級（只有 FAVOR_EXTRA_LEVELS 裡的人才有）、talk3＝好感度 FAVOR_TALK_TIERS.talk3 以上（第三階段）、
//   talk2＝talk2 以上（第二階段）、talk＝原本的（第一階段）。
//   混著說：升階後，大部分（FAVOR_TALK_TIERS.newChance，預設 70%）說「目前這一階段」的台詞，其他時候說「以前階段」的台詞（全部混在一起抽）。
//   還沒寫台詞的階段直接跳過，所以不會因為某一格空著就不說話。門檻、比例都用好感編輯器改。
function favorTalkPool(d, id) {
  const pts = typeof favorPoints !== 'undefined' ? favorPoints[id] || 0 : 0, T = typeof FAVOR_TALK_TIERS !== 'undefined' ? FAVOR_TALK_TIERS : {};
  const order = [], extra = (typeof FAVOR_EXTRA_LEVELS !== 'undefined' && FAVOR_EXTRA_LEVELS[id]) || [];
  if (extra.length && pts >= Math.min(...extra.map(l => l.need))) order.push('talk4');   // 第四階段：升到這個角色的專屬等級（例如雷德的「特別」）
  if (T.talk3 != null && pts >= T.talk3) order.push('talk3');
  if (T.talk2 != null && pts >= T.talk2) order.push('talk2');
  order.push('talk');
  const tiers = order.map(k => (d && d[k]) || []).filter(list => list.length);   // 由高到低、有寫台詞的階段
  if (tiers.length <= 1) return tiers[0] || [];
  const newChance = T.newChance != null ? T.newChance : 0.7;
  return Math.random() < newChance ? tiers[0] : [].concat(...tiers.slice(1));
}
