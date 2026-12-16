/* ==========================================================================
   circles_config.js  —  36 生活圈層統一總字典 (v20261214_3)
   -----------------------------------------------------------------------
   36 個生活圈層的統一定義：英文代碼、中文名稱、專屬 Emoji、所屬大領域、顏色
   供 circleboard_v2.js、local_profile_hub.js、index.html 共用
   嚴禁修改既有結構，新增圈層只在這裡新增一行即可
   36 個 Emoji 必須 100% 互不重複，與首頁 (circleboard_v2.js) 顯示的 36 個圈層名稱與圖示完全一致
   ========================================================================== */

var CIRCLES_CONFIG = {
  // 寵物關懷領域 (PET) - 紅色系
  PET_DAILY:     { code: 'PET_DAILY',     name: '毛孩日常',       emoji: '🐾', category: 'PET', color: '#ef4444' },
  PET_MEDICAL:   { code: 'PET_MEDICAL',   name: '醫療急救',       emoji: '🏥', category: 'PET', color: '#ef4444' },
  PET_PARK:      { code: 'PET_PARK',      name: '公園放電',       emoji: '🌳', category: 'PET', color: '#ef4444' },
  PET_FRIENDLY:  { code: 'PET_FRIENDLY',  name: '友善住宿',       emoji: '🏨', category: 'PET', color: '#ef4444' },
  PET_GROOMING:  { code: 'PET_GROOMING',  name: '美容洗澡',       emoji: '✂️', category: 'PET', color: '#ef4444' },
  PET_ADOPTION:  { code: 'PET_ADOPTION',  name: '浪浪公益',       emoji: '🧡', category: 'PET', color: '#ef4444' },

  // 科技咖啡領域 (TECH) - 藍色系
  TECH_FREELANCE: { code: 'TECH_FREELANCE', name: '自由工作',     emoji: '🦉', category: 'TECH', color: '#3b82f6' },
  TECH_CAFE:      { code: 'TECH_CAFE',      name: '充電地圖',     emoji: '💻', category: 'TECH', color: '#3b82f6' },
  TECH_AI:        { code: 'TECH_AI',        name: 'AI 創作',      emoji: '🤖', category: 'TECH', color: '#3b82f6' },
  TECH_STARTUP:   { code: 'TECH_STARTUP',   name: '創業實戰',     emoji: '🚀', category: 'TECH', color: '#3b82f6' },
  TECH_GADGET:    { code: 'TECH_GADGET',    name: '3C 評測',      emoji: '📱', category: 'TECH', color: '#3b82f6' },
  TECH_NOMAD:     { code: 'TECH_NOMAD',     name: '數位遊牧',     emoji: '✈️', category: 'TECH', color: '#3b82f6' },

  // 運動健身領域 (SPORT) - 綠色系
  SPORT_BADMINTON: { code: 'SPORT_BADMINTON', name: '羽球夥伴',   emoji: '🏸', category: 'SPORT', color: '#22c55e' },
  SPORT_TENNIS:    { code: 'SPORT_TENNIS',    name: '網球約打',   emoji: '🎾', category: 'SPORT', color: '#22c55e' },
  SPORT_GYM:       { code: 'SPORT_GYM',       name: '健身早鳥',   emoji: '💪', category: 'SPORT', color: '#22c55e' },
  SPORT_CLIMBING:  { code: 'SPORT_CLIMBING',  name: '攀岩抱石',   emoji: '🧗', category: 'SPORT', color: '#22c55e' },
  SPORT_CYCLING:   { code: 'SPORT_CYCLING',   name: '夜騎路線',   emoji: '🚴', category: 'SPORT', color: '#22c55e' },
  SPORT_HIKING:    { code: 'SPORT_HIKING',    name: '山林健行',   emoji: '🥾', category: 'SPORT', color: '#22c55e' },

  // 親子家庭領域 (FAMILY) - 綠松石色系
  FAMILY_NEW:      { code: 'FAMILY_NEW',      name: '新手爸媽',   emoji: '👶', category: 'FAMILY', color: '#10b981' },
  FAMILY_INDOOR:   { code: 'FAMILY_INDOOR',   name: '室內樂園',   emoji: '🎪', category: 'FAMILY', color: '#10b981' },
  FAMILY_CAMPING:  { code: 'FAMILY_CAMPING',  name: '戶外露營',   emoji: '⛺', category: 'FAMILY', color: '#10b981' },
  FAMILY_EDU:      { code: 'FAMILY_EDU',      name: '育兒交流',   emoji: '📚', category: 'FAMILY', color: '#10b981' },
  FAMILY_MOM:      { code: 'FAMILY_MOM',      name: '孕媽互助',   emoji: '🤰', category: 'FAMILY', color: '#10b981' },
  FAMILY_GRAND:    { code: 'FAMILY_GRAND',    name: '爺奶帶娃',   emoji: '👵', category: 'FAMILY', color: '#10b981' },

  // 美食探店領域 (FOOD) - 橙色系
  FOOD_ALLEY:     { code: 'FOOD_ALLEY',     name: '巷弄美食',   emoji: '🍜', category: 'FOOD', color: '#f97316' },
  FOOD_COFFEE:    { code: 'FOOD_COFFEE',    name: '精品咖啡',   emoji: '☕', category: 'FOOD', color: '#f97316' },
  FOOD_DESERT:   { code: 'FOOD_DESERT',   name: '甜點午茶',   emoji: '🍰', category: 'FOOD', color: '#f97316' },
  FOOD_NIGHT:     { code: 'FOOD_NIGHT',     name: '深夜食堂',   emoji: '🍻', category: 'FOOD', color: '#f97316' },
  FOOD_VEGAN:     { code: 'FOOD_VEGAN',     name: '植物飲食',   emoji: '🥗', category: 'FOOD', color: '#f97316' },
  FOOD_COOKING:   { code: 'FOOD_COOKING',   name: '居家料理',   emoji: '🍳', category: 'FOOD', color: '#f97316' },

  // 生活風格領域 (LIFE) - 紫色系
  NIGHT_OWL:      { code: 'NIGHT_OWL',      name: '夜貓生活',   emoji: '🌙', category: 'LIFE', color: '#a855f7' },
  LIFE_PHOTO:     { code: 'LIFE_PHOTO',     name: '街拍夜景',   emoji: '📷', category: 'LIFE', color: '#a855f7' },
  LIFE_HANDMADE:  { code: 'LIFE_HANDMADE',  name: '手作體驗',   emoji: '🎨', category: 'LIFE', color: '#a855f7' },
  LIFE_BOARDGAME: { code: 'LIFE_BOARDGAME', name: '桌遊劇本',   emoji: '🎲', category: 'LIFE', color: '#a855f7' },
  LIFE_VOLUNTEER: { code: 'LIFE_VOLUNTEER', name: '志工夥伴',   emoji: '🤝', category: 'LIFE', color: '#a855f7' },
  LIFE_MEETUP:    { code: 'LIFE_MEETUP',    name: '同城揪團',   emoji: '🎬', category: 'LIFE', color: '#a855f7' },

  // 分類顏色對照表（供 UI 使用）
  CATEGORY_COLORS: {
    PET:    '#ef4444',
    TECH:   '#3b82f6',
    SPORT:  '#22c55e',
    FAMILY: '#10b981',
    FOOD:   '#f97316',
    LIFE:   '#a855f7'
  },

  // 分類中文名稱
  CATEGORY_NAMES: {
    PET:    '寵物關懷',
    TECH:   '科技咖啡',
    SPORT:  '運動健身',
    FAMILY: '親子家庭',
    FOOD:   '美食探店',
    LIFE:   '生活風格'
  },

  // 分類圖示
  CATEGORY_ICONS: {
    PET:    '🐾',
    TECH:   '💻',
    SPORT:  '💪',
    FAMILY: '👶',
    FOOD:   '🍜',
    LIFE:   '🎨'
  },

  // 取得所有圈層代碼陣列
  getAllCodes: function() {
    return Object.keys(this).filter(function(key) {
      return typeof this[key] === 'object' && this[key].code;
    }, this);
  },

  // 取得特定分類的圈層
  getByCategory: function(category) {
    var result = {};
    Object.keys(this).forEach(function(key) {
      var circle = this[key];
      if (circle && circle.category === category) {
        result[key] = circle;
      }
    }, this);
    return result;
  },

  // 依代碼取得圈層資訊
  get: function(code) {
    return this[code] || null;
  },

  // 取得所有圈層陣列（供下拉選單、篩選器使用）
  getAllList: function() {
    var list = [];
    Object.keys(this).forEach(function(key) {
      var circle = this[key];
      if (circle && circle.code) {
        list.push({
          code: circle.code,
          name: circle.name,
          emoji: circle.emoji,
          category: circle.category,
          color: circle.color
        });
      }
    }, this);
    return list;
  },

  // 取得分類列表（依順序）
  getCategories: function() {
    return ['PET', 'TECH', 'SPORT', 'FAMILY', 'FOOD', 'LIFE'];
  }
};

// 匯出給全域使用
window.CIRCLES_CONFIG = CIRCLES_CONFIG;

// 向後相容：CIRCLE_KEYS 陣列
var CIRCLE_KEYS = Object.keys(CIRCLES_CONFIG).filter(function(k) {
  return typeof CIRCLES_CONFIG[k] === 'object' && CIRCLES_CONFIG[k].code;
});

// 圈層索引（供 circleboard_v2.js 使用）
var CIRCLE_INDEX = {};
Object.keys(CIRCLES_CONFIG).forEach(function(key) {
  var circle = CIRCLES_CONFIG[key];
  if (circle && circle.code) {
    CIRCLE_INDEX[circle.code] = circle;
  }
});

var CIRCLE_KEYS = Object.keys(CIRCLES_CONFIG).filter(function(k) {
  return typeof CIRCLES_CONFIG[k] === 'object' && CIRCLES_CONFIG[k].code;
});

// 分類顏色對照表
var CIRCLE_CAT_COLORS = CIRCLES_CONFIG.CATEGORY_COLORS;
var CIRCLE_CAT_NAMES = CIRCLES_CONFIG.CATEGORY_NAMES;
var CIRCLE_CAT_ICONS = CIRCLES_CONFIG.CATEGORY_ICONS;

// 為了不污染全域命名空間，僅暴露必要變數
window.CIRCLES_CONFIG = CIRCLES_CONFIG;
window.CIRCLE_INDEX = CIRCLE_INDEX;
window.CIRCLE_KEYS = CIRCLE_KEYS;
window.CIRCLE_CAT_COLORS = CIRCLE_CAT_COLORS;
window.CIRCLE_CAT_NAMES = CIRCLE_CAT_NAMES;
window.CIRCLE_CAT_ICONS = CIRCLE_CAT_ICONS;