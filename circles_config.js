/* ==========================================================================
   circles_config.js  —  全站唯一「36 生活圈層」統一總字典
   v20261214_1
   --------------------------------------------------------------------------
   設計哲學：全球通用英文代碼 ＋ 中文名稱 ＋ 專屬 Emoji ＋ 主題色
   - 任何新國家（如越南 vn_hanoi）只需切換語系皮膚，邏輯零改動
   - 雙維度頻道：?city=xxx&circle=yyy（城市 × 36 圈層）
   - 個人面板：36 個圈層一對一專屬頭像（6×6 響應式網格）
   - 圈層代碼嚴格全大寫底線格式，如 PET_CARE、TECH_COFFEE、FAMILY_KIDS
   ========================================================================== */
(function () {
  'use strict';

  window.CIRCLES = [
    /* ── 1~6：寵物與毛孩 ── */
    { code: 'PET_CARE',       name: '毛孩鏟屎官日常',     emoji: '🐾', color: '#ef4444', category: 'PET' },
    { code: 'PET_MEDICAL',    name: '寵物醫療急救',       emoji: '🏥', color: '#dc2626', category: 'PET' },
    { code: 'PET_PARK',       name: '寵物公園放電',       emoji: '🌳', color: '#16a34a', category: 'PET' },
    { code: 'PET_FRIENDLY',   name: '寵物友善餐飲',       emoji: '🍽', color: '#f97316', category: 'PET' },
    { code: 'PET_GROOMING',   name: '寵物美容洗澡',       emoji: '🛁', color: '#a855f7', category: 'PET' },
    { code: 'PET_ADOPTION',   name: '流浪領養公益',       emoji: '🤝', color: '#f59e0b', category: 'PET' },

    /* ── 7~12：科技、工作、夜貓 ── */
    { code: 'TECH_COFFEE',    name: '夜貓自由工作',       emoji: '☕', color: '#3b82f6', category: 'TECH' },
    { code: 'TECH_DEV',       name: '工程師充電地圖',     emoji: '💻', color: '#0ea5e9', category: 'TECH' },
    { code: 'TECH_AI',        name: 'AI 創作與提示詞',    emoji: '🎨', color: '#a855f7', category: 'TECH' },
    { code: 'TECH_STARTUP',   name: '創業側寫與資源',     emoji: '🚀', color: '#f97316', category: 'TECH' },
    { code: 'TECH_GADGET',    name: '3C 裝備測評',       emoji: '📱', color: '#6366f1', category: 'TECH' },
    { code: 'TECH_REMOTE',    name: '遠端數位遊牧',       emoji: '🌍', color: '#14b8a6', category: 'TECH' },

    /* ── 13~18：運動、戶外、健身 ── */
    { code: 'SPORT_BADMINTON', name: '羽球館尋伴',        emoji: '🏸', color: '#f97316', category: 'SPORT' },
    { code: 'SPORT_TENNIS',    name: '網球場約打',        emoji: '🎾', color: '#22c55e', category: 'SPORT' },
    { code: 'SPORT_GYM',       name: '健身房舉鐵',        emoji: '💪', color: '#ef4444', category: 'SPORT' },
    { code: 'SPORT_CLIMBING',  name: '攀岩抱石',         emoji: '🧗', color: '#f59e0b', category: 'SPORT' },
    { code: 'SPORT_CYCLING',   name: '單車夜騎路線',      emoji: '🚴', color: '#3b82f6', category: 'SPORT' },
    { code: 'SPORT_HIKING',    name: '山林步道健行',      emoji: '🥾', color: '#16a34a', category: 'SPORT' },

    /* ── 19~24：親子、家庭、育兒 ── */
    { code: 'FAMILY_KIDS',     name: '新手爸媽親子',       emoji: '👶', color: '#10b981', category: 'FAMILY' },
    { code: 'FAMILY_PLAY',     name: '親子館室內樂園',     emoji: '🏰', color: '#ec4899', category: 'FAMILY' },
    { code: 'FAMILY_OUTDOOR',  name: '親子戶外踏青',       emoji: '🌈', color: '#f97316', category: 'FAMILY' },
    { code: 'FAMILY_EDU',      name: '育兒經驗交流',       emoji: '📚', color: '#3b82f6', category: 'FAMILY' },
    { code: 'FAMILY_MOM',      name: '媽媽圈互助',        emoji: '🤱', color: '#ec4899', category: 'FAMILY' },
    { code: 'FAMILY_DAD',      name: '爸爸帶娃日常',       emoji: '👨‍👧', color: '#6366f1', category: 'FAMILY' },

    /* ── 25~30：美食、探店、飲品 ── */
    { code: 'FOODIE_ALLEY',    name: '巷弄隱藏美食',       emoji: '🍜', color: '#f97316', category: 'FOOD' },
    { code: 'FOODIE_COFFEE',   name: '精品咖啡手沖',       emoji: '☕', color: '#a16207', category: 'FOOD' },
    { code: 'FOODIE_DESSERT',  name: '甜點下午茶',         emoji: '🍰', color: '#ec4899', category: 'FOOD' },
    { code: 'FOODIE_NIGHT',    name: '深夜食堂酒精',       emoji: '🍻', color: '#ef4444', category: 'FOOD' },
    { code: 'FOODIE_VEGAN',    name: '植物基飲食',         emoji: '🌱', color: '#16a34a', category: 'FOOD' },
    { code: 'FOODIE_COOKING',  name: '居家料理分享',       emoji: '🍳', color: '#f59e0b', category: 'FOOD' },

    /* ── 31~36：生活風格、興趣、社交 ── */
    { code: 'LIFE_READING',    name: '深夜閱讀靜心',       emoji: '📖', color: '#6366f1', category: 'LIFE' },
    { code: 'LIFE_PHOTO',      name: '街拍夜景機位',       emoji: '📷', color: '#a855f7', category: 'LIFE' },
    { code: 'LIFE_HANDMADE',   name: '手作體驗工坊',       emoji: '🎨', color: '#f97316', category: 'LIFE' },
    { code: 'LIFE_BOARDGAME',  name: '桌遊劇本殺',        emoji: '🎲', color: '#f59e0b', category: 'LIFE' },
    { code: 'LIFE_VOLUNTEER',  name: '公益志工夥伴',       emoji: '🤝', color: '#10b981', category: 'LIFE' },
    { code: 'LIFE_DATING',     name: '同城約會揪團',       emoji: '💘', color: '#ec4899', category: 'LIFE' }
  ];

  /* ---------- 快速查找索引（編譯期一次建立） ---------- */
  window.CIRCLE_INDEX = {};
  window.CIRCLES.forEach(function (c, i) {
    window.CIRCLE_INDEX[c.code] = Object.assign({}, c, { order: i });
  });

  /* ---------- 輔助函式 ---------- */
  window.getCircle = function (code) {
    return window.CIRCLE_INDEX[code] || null;
  };

  window.getCirclesByCategory = function (cat) {
    return window.CIRCLES.filter(function (c) { return c.category === cat; });
  };

  window.getAllCircleCodes = function () {
    return window.CIRCLES.map(function (c) { return c.code; });
  };

  window.getCircleEmoji = function (code) {
    var c = window.CIRCLE_INDEX[code];
    return c ? c.emoji : '📍';
  };

  window.getCircleColor = function (code) {
    var c = window.CIRCLE_INDEX[code];
    return c ? c.color : '#6b7280';
  };

  window.getCircleName = function (code) {
    var c = window.CIRCLE_INDEX[code];
    return c ? c.name : code;
  };

  /* ---------- 類別常數 ---------- */
  window.CIRCLE_CATEGORIES = [
    { key: 'PET',    label: '🐾 寵物毛孩',     color: '#ef4444' },
    { key: 'TECH',   label: '💻 科技夜貓',     color: '#3b82f6' },
    { key: 'SPORT',  label: '🏸 運動健身',     color: '#22c55e' },
    { key: 'FAMILY', label: '👶 親子家庭',     color: '#10b981' },
    { key: 'FOOD',   label: '🍜 美食探店',     color: '#f97316' },
    { key: 'LIFE',   label: '🎨 生活風格',     color: '#a855f7' }
  ];

})();