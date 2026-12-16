/* ==========================================================================
   circles_config.js  --  44 生活圈層統一總字典 (v20261215_5)
   ------------------------------------------------------------------------
   Core active circles: 36 (frontend primary display)
   Reserve circles: 8 (permanent code retention, not shown in primary menu)
   Total: 44 circles
   Shared by circleboard_v2.js, local_profile_hub.js, index.html, Dating_MVP
   ========================================================================== */

var CIRCLES_CONFIG = {
  // PET - Red
  PET_DAILY:     { code: 'PET_DAILY',     name: '毛孩日常',       emoji: '🐾', category: 'PET', color: '#ef4444', reserve: false },
  PET_MEDICAL:   { code: 'PET_MEDICAL',   name: '醫療急救',       emoji: '🏥', category: 'PET', color: '#ef4444', reserve: false },
  PET_PARK:      { code: 'PET_PARK',      name: '公園放電',       emoji: '🌳', category: 'PET', color: '#ef4444', reserve: false },
  PET_FRIENDLY:  { code: 'PET_FRIENDLY',  name: '友善住宿',       emoji: '🏨', category: 'PET', color: '#ef4444', reserve: false },
  PET_GROOMING:  { code: 'PET_GROOMING',  name: '美容洗澡',       emoji: '✂️', category: 'PET', color: '#ef4444', reserve: true },
  PET_ADOPTION:  { code: 'PET_ADOPTION',  name: '浪浪公益',       emoji: '🧡', category: 'PET', color: '#ef4444', reserve: false },

  // TECH - Blue
  TECH_FREELANCE: { code: 'TECH_FREELANCE', name: '自由工作',     emoji: '🦉', category: 'TECH', color: '#3b82f6', reserve: false },
  TECH_CAFE:      { code: 'TECH_CAFE',      name: '充電地圖',     emoji: '💻', category: 'TECH', color: '#3b82f6', reserve: false },
  TECH_AI:        { code: 'TECH_AI',        name: 'AI 創作',      emoji: '🤖', category: 'TECH', color: '#3b82f6', reserve: false },
  TECH_STARTUP:   { code: 'TECH_STARTUP',   name: '創業實戰',     emoji: '🚀', category: 'TECH', color: '#3b82f6', reserve: false },
  TECH_GADGET:    { code: 'TECH_GADGET',    name: '3C 評測',      emoji: '📱', category: 'TECH', color: '#3b82f6', reserve: false },
  TECH_NOMAD:     { code: 'TECH_NOMAD',     name: '數位遊牧',     emoji: '✈️', category: 'TECH', color: '#3b82f6', reserve: false },

  // SPORT - Green
  SPORT_BADMINTON: { code: 'SPORT_BADMINTON', name: '羽球夥伴',   emoji: '🏸', category: 'SPORT', color: '#22c55e', reserve: false },
  SPORT_TENNIS:    { code: 'SPORT_TENNIS',    name: '網球約打',   emoji: '🎾', category: 'SPORT', color: '#22c55e', reserve: false },
  SPORT_GYM:       { code: 'SPORT_GYM',       name: '健身早鳥',   emoji: '💪', category: 'SPORT', color: '#22c55e', reserve: false },
  SPORT_CLIMBING:  { code: 'SPORT_CLIMBING',  name: '攀岩抱石',   emoji: '🧗', category: 'SPORT', color: '#22c55e', reserve: false },
  SPORT_CYCLING:   { code: 'SPORT_CYCLING',   name: '夜騎路線',   emoji: '🚴', category: 'SPORT', color: '#22c55e', reserve: false },
  SPORT_HIKING:    { code: 'SPORT_HIKING',    name: '山林健行',   emoji: '🥾', category: 'SPORT', color: '#22c55e', reserve: false },

  // FAMILY - Teal
  FAMILY_NEW:      { code: 'FAMILY_NEW',      name: '新手爸媽',   emoji: '👶', category: 'FAMILY', color: '#10b981', reserve: true },
  FAMILY_INDOOR:   { code: 'FAMILY_INDOOR',   name: '室內樂園',   emoji: '🎪', category: 'FAMILY', color: '#10b981', reserve: true },
  FAMILY_CAMPING:  { code: 'FAMILY_CAMPING',  name: '戶外露營',   emoji: '⛺', category: 'FAMILY', color: '#10b981', reserve: false },
  FAMILY_EDU:      { code: 'FAMILY_EDU',      name: '育兒交流',   emoji: '📚', category: 'FAMILY', color: '#10b981', reserve: true },
  FAMILY_MOM:      { code: 'FAMILY_MOM',      name: '孕媽互助',   emoji: '🤰', category: 'FAMILY', color: '#10b981', reserve: true },
  FAMILY_GRAND:    { code: 'FAMILY_GRAND',    name: '爺奶帶娃',   emoji: '👵', category: 'FAMILY', color: '#10b981', reserve: true },

  // FOOD - Orange
  FOOD_ALLEY:     { code: 'FOOD_ALLEY',     name: '巷弄美食',   emoji: '🍜', category: 'FOOD', color: '#f97316', reserve: false },
  FOOD_COFFEE:    { code: 'FOOD_COFFEE',    name: '精品咖啡',   emoji: '☕', category: 'FOOD', color: '#f97316', reserve: false },
  FOOD_DESERT:    { code: 'FOOD_DESERT',    name: '甜點午茶',   emoji: '🍰', category: 'FOOD', color: '#f97316', reserve: false },
  FOOD_NIGHT:     { code: 'FOOD_NIGHT',     name: '深夜食堂',   emoji: '🍻', category: 'FOOD', color: '#f97316', reserve: false },
  FOOD_VEGAN:     { code: 'FOOD_VEGAN',     name: '植物飲食',   emoji: '🥗', category: 'FOOD', color: '#f97316', reserve: false },
  FOOD_COOKING:   { code: 'FOOD_COOKING',   name: '居家料理',   emoji: '🍳', category: 'FOOD', color: '#f97316', reserve: true },

  // LIFE - Purple
  NIGHT_OWL:      { code: 'NIGHT_OWL',      name: '夜貓生活',   emoji: '🌙', category: 'LIFE', color: '#a855f7', reserve: false },
  LIFE_PHOTO:     { code: 'LIFE_PHOTO',     name: '街拍夜景',   emoji: '📷', category: 'LIFE', color: '#a855f7', reserve: false },
  LIFE_HANDMADE:  { code: 'LIFE_HANDMADE',  name: '手作體驗',   emoji: '🎨', category: 'LIFE', color: '#a855f7', reserve: false },
  LIFE_BOARDGAME: { code: 'LIFE_BOARDGAME', name: '桌遊劇本',   emoji: '🎲', category: 'LIFE', color: '#a855f7', reserve: false },
  LIFE_VOLUNTEER: { code: 'LIFE_VOLUNTEER', name: '志工夥伴',   emoji: '🤝', category: 'LIFE', color: '#a855f7', reserve: false },
  LIFE_MEETUP:    { code: 'LIFE_MEETUP',    name: '同城揪團',   emoji: '🎬', category: 'LIFE', color: '#a855f7', reserve: false },

  // Core state circles (campus, exam, career, research) - 4-char format, reserve: false
  CAMPUS_LIFE:    { code: 'CAMPUS_LIFE',    name: '校園學生',   emoji: '🎓', category: 'LIFE', color: '#a855f7', reserve: false },
  GRAD_RESEARCH:  { code: 'GRAD_RESEARCH',  name: '碩博研究',   emoji: '📚', category: 'LIFE', color: '#a855f7', reserve: false },
  EXAM_STUDY:     { code: 'EXAM_STUDY',     name: '備考充電',   emoji: '✍️', category: 'LIFE', color: '#a855f7', reserve: false },
  CAREER_SHIFT:   { code: 'CAREER_SHIFT',   name: '轉職探索',   emoji: '🧭', category: 'LIFE', color: '#a855f7', reserve: false },

  // 新增四大影音核心圈層 - 4-char format, reserve: false
  MOVIE_DRAMA:    { code: 'MOVIE_DRAMA',    name: '電影追劇',   emoji: '🎬', category: 'LIFE', color: '#a855f7', reserve: false },
  INDIE_MUSIC:    { code: 'INDIE_MUSIC',    name: '聽團音樂',   emoji: '🎸', category: 'LIFE', color: '#a855f7', reserve: false },
  ACG_GAMING:     { code: 'ACG_GAMING',     name: '動漫電玩',   emoji: '🎮', category: 'LIFE', color: '#a855f7', reserve: false },
  PODCAST_TALK:   { code: 'PODCAST_TALK',   name: '說書聊天',   emoji: '🎙️', category: 'LIFE', color: '#a855f7', reserve: false },

  // Category colors
  CATEGORY_COLORS: {
    PET:    '#ef4444',
    TECH:   '#3b82f6',
    SPORT:  '#22c55e',
    FAMILY: '#10b981',
    FOOD:   '#f97316',
    LIFE:   '#a855f7'
  },

  // Category names
  CATEGORY_NAMES: {
    PET:    '寵物關懷',
    TECH:   '科技咖啡',
    SPORT:  '運動健身',
    FAMILY: '親子家庭',
    FOOD:   '美食探店',
    LIFE:   '生活風格'
  },

  // Category icons
  CATEGORY_ICONS: {
    PET:    '🐾',
    TECH:   '💻',
    SPORT:  '💪',
    FAMILY: '👶',
    FOOD:   '🍜',
    LIFE:   '🎨'
  },

  // Get all circle codes (including reserve)
  getAllCodes: function() {
    return Object.keys(this).filter(function(key) {
      return typeof this[key] === 'object' && this[key].code;
    }, this);
  },

  // Get active circle codes (frontend primary menu)
  getActiveCodes: function() {
    return Object.keys(this).filter(function(key) {
      var c = this[key];
      return c && c.code && c.reserve === false;
    }, this);
  },

  // Get reserve circle codes
  getReserveCodes: function() {
    return Object.keys(this).filter(function(key) {
      var c = this[key];
      return c && c.code && c.reserve === true;
    }, this);
  },

  // Get circles by category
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

  // Get circle by code
  get: function(code) {
    return this[code] || null;
  },

  // Get all circles list (for dropdowns, filters, default active only)
  getAllList: function(includeReserve) {
    var list = [];
    Object.keys(this).forEach(function(key) {
      var circle = this[key];
      if (circle && circle.code && (includeReserve || circle.reserve !== true)) {
        list.push({
          code: circle.code,
          name: circle.name,
          emoji: circle.emoji,
          category: circle.category,
          color: circle.color,
          reserve: circle.reserve || false
        });
      }
    }, this);
    return list;
  },

  // Get categories list (in order)
  getCategories: function() {
    return ['PET', 'TECH', 'SPORT', 'FAMILY', 'FOOD', 'LIFE'];
  }
};

// Export to global
window.CIRCLES_CONFIG = CIRCLES_CONFIG;

// Backward compatible: CIRCLE_KEYS array (including reserve for parsing)
var CIRCLE_KEYS = Object.keys(CIRCLES_CONFIG).filter(function(k) {
  return typeof CIRCLES_CONFIG[k] === 'object' && CIRCLES_CONFIG[k].code;
});

// Active circle KEYS (frontend primary menu)
var CIRCLE_ACTIVE_KEYS = Object.keys(CIRCLES_CONFIG).filter(function(k) {
  var c = CIRCLES_CONFIG[k];
  return c && c.code && c.reserve === false;
});

// Reserve circle KEYS
var CIRCLE_RESERVE_KEYS = Object.keys(CIRCLES_CONFIG).filter(function(k) {
  var c = CIRCLES_CONFIG[k];
  return c && c.code && c.reserve === true;
});

// Circle index (for circleboard_v2.js, including reserve)
var CIRCLE_INDEX = {};
Object.keys(CIRCLES_CONFIG).forEach(function(key) {
  var circle = CIRCLES_CONFIG[key];
  if (circle && circle.code) {
    CIRCLE_INDEX[circle.code] = circle;
  }
});

// Category color/name/icon maps
var CIRCLE_CAT_COLORS = CIRCLES_CONFIG.CATEGORY_COLORS;
var CIRCLE_CAT_NAMES = CIRCLES_CONFIG.CATEGORY_NAMES;
var CIRCLE_CAT_ICONS = CIRCLES_CONFIG.CATEGORY_ICONS;

// Export necessary variables
window.CIRCLES_CONFIG = CIRCLES_CONFIG;
window.CIRCLE_INDEX = CIRCLE_INDEX;
window.CIRCLE_KEYS = CIRCLE_KEYS;
window.CIRCLE_ACTIVE_KEYS = CIRCLE_ACTIVE_KEYS;
window.CIRCLE_RESERVE_KEYS = CIRCLE_RESERVE_KEYS;
window.CIRCLE_CAT_COLORS = CIRCLE_CAT_COLORS;
window.CIRCLE_CAT_NAMES = CIRCLE_CAT_NAMES;
window.CIRCLE_CAT_ICONS = CIRCLE_CAT_ICONS;
