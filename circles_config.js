/* ==========================================================================
   circles_config.js  —  36 生活圈層統一總字典 (v20261214_2)
   -----------------------------------------------------------------------
   36 個生活圈層的統一定義：英文代碼、中文名稱、專屬 Emoji、所屬大領域、顏色
   供 circleboard_v2.js、local_profile_hub.js、index.html 共用
   嚴禁修改既有結構，新增圈層只在這裡新增一行即可
   ========================================================================== */

var CIRCLES_CONFIG = {
  // 寵物關懷領域 (PET) - 紅色系
  PET_CARE:       { code: 'PET_CARE',       name: '毛孩急診救護',       emoji: '🏥', category: 'PET', color: '#ef4444' },
  PET_MEDICAL:    { code: 'PET_MEDICAL',    name: '寵物醫療專科',       emoji: '🏥', category: 'PET', color: '#ef4444' },
  PET_PARK:       { code: 'PET_PARK',       name: '毛孩公園放電',       emoji: '🌳', category: 'PET', color: '#ef4444' },
  PET_FRIENDLY:   { code: 'PET_FRIENDLY',   name: '寵物友善餐廳',       emoji: '🍽', category: 'PET', color: '#ef4444' },
  PET_GROOMING:   { code: 'PET_GROOMING',   name: '寵物美容造型',       emoji: '🛁', category: 'PET', color: '#ef4444' },
  PET_ADOPTION:   { code: 'PET_ADOPTION',   name: '領養代替購買',       emoji: '🤝', category: 'PET', color: '#ef4444' },

  // 科技咖啡領域 (TECH) - 藍色系
  TECH_COFFEE:    { code: 'TECH_COFFEE',    name: '不限時插座咖啡',      emoji: '☕', category: 'TECH', color: '#3b82f6' },
  TECH_DEV:       { code: 'TECH_DEV',       name: '科技爆肝研發圈',       emoji: '💻', category: 'TECH', color: '#3b82f6' },
  TECH_AI:        { code: 'TECH_AI',        name: 'AI 應用與提示詞',     emoji: '🎨', category: 'TECH', color: '#3b82f6' },
  TECH_STARTUP:   { code: 'TECH_STARTUP',   name: '創業與側專案',       emoji: '🚀', category: 'TECH', color: '#3b82f6' },
  TECH_GADGET:    { code: 'TECH_GADGET',    name: '3C 裝備與評測',       emoji: '📱', category: 'TECH', color: '#3b82f6' },
  TECH_REMOTE:    { code: 'TECH_REMOTE',    name: '遠端工作數位遊牧',     emoji: '🌍', category: 'TECH', color: '#3b82f6' },

  // 運動健身領域 (SPORT) - 綠色系
  SPORT_BADMINTON: { code: 'SPORT_BADMINTON', name: '羽球揪團找場',      emoji: '🏸', category: 'SPORT', color: '#22c55e' },
  SPORT_TENNIS:    { code: 'SPORT_TENNIS',    name: '網球約打找場',       emoji: '🎾', category: 'SPORT', color: '#22c55e' },
  SPORT_GYM:       { code: 'SPORT_GYM',       name: '健身房舉鐵',       emoji: '💪', category: 'SPORT', color: '#22c55e' },
  SPORT_CLIMBING:  { code: 'SPORT_CLIMBING',  name: '攀岩抱石揪團',       emoji: '🧗', category: 'SPORT', color: '#22c55e' },
  SPORT_CYCLING:   { code: 'SPORT_CYCLING',   name: '單車夜騎路線',       emoji: '🚴', category: 'SPORT', color: '#22c55e' },
  SPORT_HIKING:    { code: 'SPORT_HIKING',    name: '登山健行踏青',       emoji: '🥾', category: 'SPORT', color: '#22c55e' },

  // 親子家庭領域 (FAMILY) - 綠松石色系
  FAMILY_KIDS:    { code: 'FAMILY_KIDS',    name: '親子共讀陪伴',       emoji: '👶', category: 'FAMILY', color: '#10b981' },
  FAMILY_PLAY:    { code: 'FAMILY_PLAY',    name: '親子館室內樂園',     emoji: '🏰', category: 'FAMILY', color: '#10b981' },
  FAMILY_OUTDOOR: { code: 'FAMILY_OUTDOOR', name: '親子戶外踏青',       emoji: '🌈', category: 'FAMILY', color: '#10b981' },
  FAMILY_EDU:     { code: 'FAMILY_EDU',     name: '啟蒙教育資源',       emoji: '📚', category: 'FAMILY', color: '#10b981' },
  FAMILY_MOM:     { code: 'FAMILY_MOM',     name: '媽媽圈互助',         emoji: '🤱', category: 'FAMILY', color: '#10b981' },
  FAMILY_DAD:     { code: 'FAMILY_DAD',     name: '爸爸團互助',         emoji: '👨‍👧', category: 'FAMILY', color: '#10b981' },

  // 美食探店領域 (FOOD) - 橙色系
  FOODIE_ALLEY:   { code: 'FOODIE_ALLEY',   name: '巷弄隱藏美食',       emoji: '🍜', category: 'FOOD', color: '#f97316' },
  FOODIE_COFFEE:  { code: 'FOODIE_COFFEE',  name: '精品咖啡慢活',       emoji: '☕', category: 'FOOD', color: '#f97316' },
  FOODIE_DESSERT: { code: 'FOODIE_DESSERT', name: '甜點下午茶',         emoji: '🍰', category: 'FOOD', color: '#f97316' },
  FOODIE_NIGHT:   { code: 'FOODIE_NIGHT',   name: '夜市宵夜探店',       emoji: '🍻', category: 'FOOD', color: '#f97316' },
  FOODIE_VEGAN:   { code: 'FOODIE_VEGAN',   name: '植物基飲食',         emoji: '🌱', category: 'FOOD', color: '#f97316' },
  FOODIE_COOKING: { code: 'FOODIE_COOKING', name: '居家料理分享',       emoji: '🍳', category: 'FOOD', color: '#f97316' },

  // 生活風格領域 (LIFE) - 紫色系
  LIFE_READING:   { code: 'LIFE_READING',   name: '深夜閱讀靜心',       emoji: '📖', category: 'LIFE', color: '#a855f7' },
  LIFE_PHOTO:     { code: 'LIFE_PHOTO',     name: '街拍城市漫遊',       emoji: '📷', category: 'LIFE', color: '#a855f7' },
  LIFE_HANDMADE:  { code: 'LIFE_HANDMADE',  name: '手作體驗工坊',       emoji: '🎨', category: 'LIFE', color: '#a855f7' },
  LIFE_BOARDGAME: { code: 'LIFE_BOARDGAME', name: '桌遊劇本殺',         emoji: '🎲', category: 'LIFE', color: '#a855f7' },
  LIFE_VOLUNTEER: { code: 'LIFE_VOLUNTEER', name: '公益志工服務',       emoji: '🤝', category: 'LIFE', color: '#a855f7' },
  LIFE_DATING:    { code: 'LIFE_DATING',    name: '破冰約會破圈',       emoji: '💘', category: 'LIFE', color: '#a855f7' },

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