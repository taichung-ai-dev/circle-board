/* media_search_pro.js v20261225_1 — Circle Board 第 5A 步（51/52/48 講）
 * 容錯模糊搜尋 + 即時聯想下拉、浮動迷你播放器 + MediaSession、localStorage/sendBeacon 熱度向量。
 * 獨立 IIFE + 每段 try/catch；不改動 Auth、不覆蓋既有檔案、$0.00 免費算力。
 */
(function () {
  'use strict';
  if (window.__cbMediaSearchPro) return;
  window.__cbMediaSearchPro = { version: '20261225_1' };

  var VERSION = '20261225_1';
  var STYLE_ID = 'cbMediaSearchStyles';
  var PANEL_PREFIX = 'cbMediaSearchPanel';
  var DOCK_ID = 'cbMediaSearchDock';
  var HOT_KEY = 'cb_media_search_hot_vector_v1';
  var MANIFEST_URL = 'posts_manifest.json';
  var MAX_SUGGESTIONS = 5;
  var DEBOUNCE_MS = 150;
  var MAX_DISTANCE = 1;
  var BEACON_MIN_GAP_MS = 8000;
  var BEACON_FLUSH_MS = 20000;

  // 19 條舊版 manifest 缺 title/subtitle 的 guide，沿用 COL_DICT zh-TW 的 t1..t19。
  var MISSING_TITLES = {
    'posts/taichung-night-owl-guide.html': '深夜微光大夜班族｜台中夜班族的作息、健康與社交實用指南',
    'posts/taichung-alley-foodie-guide.html': '台中巷弄探店避坑實測表｜5 家只有懂吃的人才知道的隱藏版小店',
    'posts/taichung-ctsp-tech-guide.html': '台中中科下班放空與約會實測避坑表｜工程師才懂的充電地圖',
    'posts/taichung-fitness-protein-guide.html': '台中練後高蛋白餐廳與夜跑補給實測避坑表｜自律的人，懂得在哪裡好好吃一頓',
    'posts/taichung-pet-emergency-park-guide.html': '🐾 台中毛孩鏟屎官實用指南｜24H 夜間急診動物醫院 ＋ 大型犬公園實測避坑表',
    'posts/taichung-study-space-guide.html': '📖 台中備考自習空間實測避坑表｜可久坐整天的圖書館自習室與 K 書中心',
    'posts/taichung-photo-spots-guide.html': '📷 台中免門票街拍夜景機位實測指南｜光影絕佳、可安心架腳架的 5 個點',
    'posts/taichung-parenting-indoor-guide.html': '👶 台中親子室內樂園實測避坑表｜5 座親子館的門牌、時段與停車',
    'posts/taichung-indie-music-guide.html': '🎵 台中獨立音樂現場與練團室實測避坑表｜5 處 Live House／練團室',
    'posts/taichung-cycling-night-ride-guide.html': '🚴 台中單車夜騎實測避坑表｜5 條經典路線的起點、長度與夜間照明',
    'posts/taichung-free-parking-scenic-guide.html': '🚗 台中週末好停車景點與步道實測避坑表｜5 處免費或銅板價停車、不塞車好散步秘境',
    'posts/taichung-dropin-yoga-climbing-guide.html': '🧘 台中不綁年約・單次計費瑜伽與攀岩館實測表｜5 家零推銷壓力、新手友善場館',
    'posts/taichung-boardgame-private-cinema-guide.html': '🎲 台中桌遊館與包廂私人影院實測避坑表｜5 家環境乾淨、冷氣夠強、適合小團破冰據點',
    'posts/taichung-badminton-tennis-court-guide.html': '🏸 台中羽球館與網球場實測避坑表｜5 座冷氣夠強、地板好打、零推銷臨打友善場館',
    'posts/taichung-late-night-bookstore-quiet-guide.html': '📚 台中深夜閱讀空間與安靜不限時去處實測表｜5 處夜貓族獨處充電、零吵雜好去處',
    'posts/taichung-handmade-workshop-date-guide.html': '🎨 台中金工陶藝與香氛手作體驗實測表｜5 間作品質感高、零尷尬冷場的約會工坊',
    'posts/taichung-pet-friendly-cafe-guide.html': '🐕 台中寵物友善餐廳與毛孩聚會實測避坑表｜5 家可落地牽繩、空間寬敞、對毛孩真友善據點',
    'posts/taichung-24h-laundry-car-wash-guide.html': '🌙 台中 24H 自助洗車場與夜貓生活補給實測表｜5 處半夜燈光明亮、高壓水柱夠力、不排隊好停據點',
    'posts/taichung-volunteer-charity-public-welfare-guide.html': '🤝 台中合法動物之家與在地公益志工實測指南｜5 處透明可信、週末可參與的公益助養與服務據點'
  };

  var QUERY_SYNONYMS = {
    '夜貓': ['夜貓', '深夜', 'night', 'owl', 'night owl'],
    '夜貓子': ['夜貓', '深夜', 'night', 'owl'],
    '霄夜': ['宵夜', '夜貓', '深夜', 'night'],
    '宵夜': ['宵夜', '夜貓', '深夜', 'night'],
    '讀書': ['讀書', '自習', 'library', 'study', 'book'],
    '咖啡': ['咖啡', 'cafe', 'coffee'],
    '寵物': ['寵物', 'pet', 'dog', 'cat'],
    '瑜伽': ['瑜伽', 'yoga', 'climb', '攀岩'],
    '音樂': ['音樂', 'music', 'suno', '作品'],
    '作品': ['作品', '作品集', 'prompt', 'suno', 'ai', 'music'],
    '單車': ['單車', 'cycling', 'bike'],
    '面交': ['面交', '二手', 'scam', 'second hand']
  };

  var state = {
    manifest: null,
    index: [],
    manifestLoading: false,
    inputs: [],
    panels: new Map(),
    activeInput: null,
    activeIndex: -1,
    suggestions: [],
    debounceTimer: null,
    suppressRefresh: false,
    hot: null,
    lastBeaconAt: 0,
    beaconTimer: null,
    activeAudio: null,
    dock: null,
    dockPlaying: false,
    mediaSessionBound: false,
    mediaSessionHandlers: false,
    mounted: false
  };

  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function safe(fn) { try { return fn(); } catch (e) { return undefined; } }
  function norm(s) {
    return String(s == null ? '' : s).normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
  }
  function compact(s) { return norm(s).replace(/\s+/g, ''); }
  function fileName(u) {
    var s = String(u || '').split('?')[0].split('#')[0];
    return decodeURIComponent(s.split('/').pop() || '');
  }
  function dist(a, b, max) {
    if (a === b) return 0;
    var al = a.length, bl = b.length;
    if (Math.abs(al - bl) > max) return max + 1;
    if (!al) return bl;
    if (!bl) return al;
    var prev = new Array(bl + 1);
    for (var j = 0; j <= bl; j++) prev[j] = j;
    for (var i = 1; i <= al; i++) {
      var cur = [i];
      var rowMin = cur[0];
      for (var j2 = 1; j2 <= bl; j2++) {
        var cost = a.charCodeAt(i - 1) === b.charCodeAt(j2 - 1) ? 0 : 1;
        var v = Math.min(prev[j2] + 1, cur[j2 - 1] + 1, prev[j2 - 1] + cost);
        cur[j2] = v;
        if (v < rowMin) rowMin = v;
      }
      if (rowMin > max) return max + 1;
      prev = cur;
    }
    return prev[bl];
  }
  function termsFor(query) {
    var q = norm(query);
    if (!q) return [];
    var out = [q];
    var direct = QUERY_SYNONYMS[q];
    if (direct) out = out.concat(direct);
    else {
      Object.keys(QUERY_SYNONYMS).forEach(function (k) {
        if (q.indexOf(k) !== -1 || k.indexOf(q) !== -1) {
          QUERY_SYNONYMS[k].forEach(function (x) { if (out.indexOf(x) === -1) out.push(x); });
        }
      });
    }
    return out;
  }
  function score(query, item) {
    var qs = norm(query);
    if (!qs) return null;
    var terms = termsFor(qs);
    var title = norm(item.title || '');
    var hay = norm([item.title, item.subtitle, item.href, item.circle_code, item.emoji].filter(Boolean).join(' '));
    var best = null;
    terms.forEach(function (t) {
      var nt = norm(t);
      if (!nt) return;
      var ct = compact(nt), ch = compact(hay), ctitle = compact(title);
      var exact = title === nt || hay === nt;
      var starts = title.indexOf(nt) === 0 || ctitle.indexOf(ct) === 0;
      var includes = title.indexOf(nt) !== -1 || hay.indexOf(nt) !== -1;
      var d = dist(nt, title, MAX_DISTANCE);
      var dh = dist(nt, ch, MAX_DISTANCE);
      var score = 0;
      if (exact) score = 100;
      else if (starts) score = 80;
      else if (includes) score = 60;
      else if (d <= MAX_DISTANCE) score = 50 - (MAX_DISTANCE - d) * 10;
      else if (dh <= MAX_DISTANCE) score = 45;
      if (score > 0 && (!best || score > best.score)) best = { score: score, term: nt };
    });
    return best;
  }

  function circleLabel(code) {
    var c = String(code || '').toUpperCase();
    var map = {
      NIGHT_OWL: '夜貓生活', LIFE_MEETUP: '同城聚會', FOOD_ALLEY: '巷弄美食', FOOD_COFFEE: '咖啡',
      TECH_FREELANCE: '自由開發', TECH_AI: 'AI 創作', TECH_CAFE: '科技咖啡', SPORT_GYM: '健身',
      SPORT_CYCLING: '夜騎', SPORT_BADMINTON: '球坪', EXAM_STUDY: '自習', LIFE_PHOTO: '街拍',
      LIFE_HANDMADE: '手作', LIFE_BOARDGAME: '桌遊', PET_DAILY: '寵物日常', PET_MEDICAL: '寵物醫療',
      PET_PARK: '寵物公園', FAMILY_INDOOR: '親子室內', FAMILY_EDU: '親子教育'
    };
    return map[c] || String(code || '');
  }

  function normalizeArticle(a) {
    if (!a || !a.href) return null;
    var href = String(a.href);
    var title = String(a.title || MISSING_TITLES[href] || '');
    var subtitle = String(a.subtitle || '');
    var circle = a.circle_code || a.circle || '';
    var type = a.type || (a.GCM_INTERACTIVE === true || !!MISSING_TITLES[href] ? 'guide' : 'post');
    return {
      href: href,
      title: title,
      subtitle: subtitle,
      circle_code: circle,
      circle: circleLabel(circle),
      emoji: a.emoji || (title ? String(title).match(/^(\p{Extended_Pictographic}|\p{Emoji_Presentation})/u) : null) ? String(title).match(/^(\p{Extended_Pictographic}|\p{Emoji_Presentation})/u)[0] : '📄',
      type: type,
      haystack: norm([title, subtitle, href, circle].filter(Boolean).join(' '))
    };
  }

  function buildIndex() {
    var out = [];
    var seen = Object.create(null);
    function add(a) {
      var n = normalizeArticle(a);
      if (!n || seen[n.href]) return;
      seen[n.href] = true;
      out.push(n);
    }
    if (state.manifest && state.manifest.cities) {
      Object.keys(state.manifest.cities).forEach(function (city) {
        var arts = state.manifest.cities[city] && state.manifest.cities[city].articles;
        if (!Array.isArray(arts)) return;
        arts.forEach(add);
      });
    }
    // DOM fallback only when the manifest is unavailable/empty.
    if (!out.length) {
      qsa('a[href]').forEach(function (a) {
        var title = qs('h1, h2, h3, h4', a);
        if (!title) return;
        add({
          href: a.href,
          title: title.textContent,
          subtitle: '',
          circle_code: (a.getAttribute('data-circle') || (a.querySelector('.circle-badge') || {}).textContent || ''),
          GCM_INTERACTIVE: false
        });
      });
    }
    return out;
  }

  function loadManifest() {
    if (state.manifest) return Promise.resolve(state.manifest);
    if (window.__CB_MEDIA_MANIFEST) {
      state.manifest = window.__CB_MEDIA_MANIFEST;
      state.index = buildIndex();
      return Promise.resolve(state.manifest);
    }
    if (state.manifestLoading) return state.manifestPromise;
    state.manifestLoading = true;
    state.manifestPromise = fetch(MANIFEST_URL, { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (m) {
        state.manifest = m;
        state.index = buildIndex();
        return m;
      })
      .catch(function () { state.manifest = null; state.index = buildIndex(); return null; })
      .then(function (m) {
        state.manifestLoading = false;
        if (m) {
          state.inputs.forEach(function (input) { if (document.activeElement === input) refresh(input); });
        }
        return m;
      });
    return state.manifestPromise;
  }

  function ensureStyles() {
    if (qs('#' + STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = ''
      + '.' + PANEL_PREFIX + '{position:fixed;z-index:2147483000;display:none;min-width:280px;max-width:min(420px,calc(100vw - 24px));'
      + 'max-height:min(60vh,420px);overflow:auto;padding:8px;border-radius:16px;box-sizing:border-box;'
      + 'background:rgba(11,14,20,.96);border:1px solid rgba(255,255,255,.14);box-shadow:0 24px 70px rgba(0,0,0,.62);'
      + 'color:#e5e7eb;font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;backdrop-filter:blur(18px);}'
      + '.' + PANEL_PREFIX + '.is-open{display:block}'
      + '.' + PANEL_PREFIX + ' .cb-ms-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 6px 8px;font-size:.72rem;font-weight:800;color:#94a3b8;letter-spacing:.04em}'
      + '.' + PANEL_PREFIX + ' .cb-ms-list{display:flex;flex-direction:column;gap:4px}'
      + '.' + PANEL_PREFIX + ' .cb-ms-option{display:flex;align-items:flex-start;gap:10px;width:100%;text-align:left;border:0;border-radius:12px;background:transparent;color:inherit;padding:9px 10px;cursor:pointer;line-height:1.35}'
      + '.' + PANEL_PREFIX + ' .cb-ms-option:hover,.cb-ms-option.is-active{background:rgba(249,115,22,.16);outline:2px solid rgba(249,115,22,.55);outline-offset:-2px}'
      + '.' + PANEL_PREFIX + ' .cb-ms-icon{flex:0 0 28px;width:28px;height:28px;display:grid;place-items:center;border-radius:9px;background:rgba(255,255,255,.08);font-size:15px}'
      + '.' + PANEL_PREFIX + ' .cb-ms-main{min-width:0;flex:1}'
      + '.' + PANEL_PREFIX + ' .cb-ms-title{display:block;font-size:.86rem;font-weight:800;color:#f8fafc;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
      + '.' + PANEL_PREFIX + ' .cb-ms-sub{display:block;margin-top:2px;font-size:.7rem;color:#94a3b8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
      + '.' + PANEL_PREFIX + ' .cb-ms-badge{flex:0 0 auto;margin-left:4px;padding:2px 7px;border-radius:999px;background:rgba(56,189,248,.14);border:1px solid rgba(56,189,248,.32);color:#7dd3fc;font-size:.62rem;font-weight:800;white-space:nowrap}'
      + '.' + PANEL_PREFIX + ' .cb-ms-empty{padding:14px;color:#94a3b8;font-size:.78rem;line-height:1.5}'
      + '#cbMediaSearchDock{position:fixed;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483001;display:none;align-items:center;gap:8px;width:min(340px,calc(100vw - 24px));'
      + 'padding:8px 10px;border-radius:18px;box-sizing:border-box;background:rgba(10,13,20,.94);border:1px solid rgba(255,255,255,.16);'
      + 'box-shadow:0 20px 60px rgba(0,0,0,.62);color:#e5e7eb;font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;backdrop-filter:blur(20px)}'
      + '#cbMediaSearchDock.is-open{display:flex;animation:cbMediaDockIn .18s ease-out}'
      + '#cbMediaSearchDock .cb-ms-cover{flex:0 0 42px;width:42px;height:42px;border-radius:11px;overflow:hidden;background:linear-gradient(140deg,#312e81,#0f766e);display:grid;place-items:center;font-size:19px}'
      + '#cbMediaSearchDock .cb-ms-cover img{width:100%;height:100%;object-fit:cover;display:block}'
      + '#cbMediaSearchDock .cb-ms-main{min-width:0;flex:1}'
      + '#cbMediaSearchDock .cb-ms-dock-title{font-size:.8rem;font-weight:800;color:#f8fafc;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
      + '#cbMediaSearchDock .cb-ms-dock-sub{font-size:.66rem;color:#94a3b8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
      + '#cbMediaSearchDock .cb-ms-dock-progress{height:3px;border-radius:999px;background:rgba(255,255,255,.12);margin-top:5px;overflow:hidden}'
      + '#cbMediaSearchDock .cb-ms-dock-progress i{display:block;height:100%;width:0;border-radius:999px;background:linear-gradient(90deg,#f59e0b,#22d3ee);transition:width .2s linear}'
      + '#cbMediaSearchDock button{flex:0 0 auto;border:0;border-radius:999px;cursor:pointer;display:grid;place-items:center;transition:transform .12s cubic-bezier(.22,1,.36,1),background .12s}'
      + '#cbMediaSearchDock button:hover{background:rgba(255,255,255,.1)}'
      + '#cbMediaSearchDock button:active{transform:scale(.97)}'
      + '#cbMediaSearchDock .cb-ms-play{width:36px;height:36px;background:linear-gradient(140deg,#f59e0b,#22d3ee);color:#0b0e14;font-size:14px;font-weight:900}'
      + '#cbMediaSearchDock .cb-ms-close{width:28px;height:28px;color:#94a3b8;font-size:14px}'
      + '@media (max-width:520px){#cbMediaSearchDock{left:12px;right:12px;width:auto;bottom:calc(10px + env(safe-area-inset-bottom))}}'
      + '@keyframes cbMediaDockIn{from{opacity:0;transform:translateY(8px) scale(.98)}to{opacity:1;transform:none}}';
    (document.head || document.documentElement).appendChild(st);
  }

  function panelFor(input) {
    if (state.panels.has(input)) return state.panels.get(input);
    ensureStyles();
    var id = PANEL_PREFIX + '_' + (state.inputs.indexOf(input) >= 0 ? state.inputs.indexOf(input) : 'x');
    var p = document.createElement('div');
    p.id = id;
    p.className = PANEL_PREFIX;
    p.setAttribute('role', 'listbox');
    p.setAttribute('aria-label', '即時聯想');
    p.setAttribute('aria-multiselectable', 'false');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-controls', id);
    input.setAttribute('aria-expanded', 'false');
    p.addEventListener('mousedown', function (e) { e.preventDefault(); });
    p.addEventListener('pointerdown', function (e) { e.preventDefault(); });
    p.addEventListener('click', function (e) {
      var opt = e.target.closest ? e.target.closest('.cb-ms-option') : null;
      if (!opt) return;
      var idx = Number(opt.getAttribute('data-index'));
      activate(input, idx);
    });
    document.body.appendChild(p);
    state.panels.set(input, p);
    return p;
  }

  function positionPanel(input, p) {
    var r = input.getBoundingClientRect();
    var pw = p.offsetWidth || 320;
    var ph = p.offsetHeight || 240;
    var left = Math.max(8, Math.min(r.left, window.innerWidth - pw - 8));
    var top = r.bottom + 6;
    if (top + ph > window.innerHeight - 8) top = Math.max(8, r.top - ph - 6);
    p.style.left = Math.max(8, Math.min(left, window.innerWidth - pw - 8)) + 'px';
    p.style.top = Math.max(8, top) + 'px';
  }

  function renderSuggestions(input, suggestions) {
    var p = panelFor(input);
    var id = p.id;
    p.innerHTML = '';
    var head = document.createElement('div');
    head.className = 'cb-ms-head';
    head.textContent = '即時聯想';
    p.appendChild(head);
    if (!suggestions.length) {
      var empty = document.createElement('div');
      empty.className = 'cb-ms-empty';
      empty.textContent = '沒有找到相關結果，試試「夜貓」「宵夜」「讀書」「咖啡」「寵物」';
      p.appendChild(empty);
      p.classList.remove('is-open');
      input.setAttribute('aria-expanded', 'false');
      state.activeIndex = -1;
      return;
    }
    var list = document.createElement('div');
    list.className = 'cb-ms-list';
    suggestions.forEach(function (c, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'cb-ms-option';
      b.setAttribute('role', 'option');
      b.id = id + '_opt_' + i;
      b.setAttribute('aria-selected', 'false');
      b.setAttribute('data-index', String(i));
      var icon = document.createElement('span');
      icon.className = 'cb-ms-icon';
      icon.textContent = c.emoji || '📄';
      var main = document.createElement('span');
      main.className = 'cb-ms-main';
      var title = document.createElement('span');
      title.className = 'cb-ms-title';
      title.textContent = c.title;
      var sub = document.createElement('span');
      sub.className = 'cb-ms-sub';
      sub.textContent = (c.circle ? c.circle + ' · ' : '') + (c.subtitle || (c.type === 'guide' ? '指南' : '貼文'));
      main.appendChild(title);
      main.appendChild(sub);
      b.appendChild(icon);
      b.appendChild(main);
      if (c.circle) {
        var badge = document.createElement('span');
        badge.className = 'cb-ms-badge';
        badge.textContent = c.circle;
        b.appendChild(badge);
      }
      list.appendChild(b);
    });
    p.appendChild(list);
    p.classList.add('is-open');
    input.setAttribute('aria-expanded', 'true');
    state.activeIndex = -1;
    positionPanel(input, p);
  }

  function refresh(input) {
    if (!input) return;
    var q = norm(input.value);
    if (!q) {
      var p0 = panelFor(input);
      p0.classList.remove('is-open');
      input.setAttribute('aria-expanded', 'false');
      state.activeInput = input;
      state.activeIndex = -1;
      state.suggestions = [];
      return;
    }
    var scored = state.index.map(function (item) { return { item: item, score: score(q, item) }; })
      .filter(function (x) { return x.score && x.score.score > 0; })
      .sort(function (a, b) { return b.score.score - a.score.score || a.item.title.localeCompare(b.item.title); })
      .slice(0, MAX_SUGGESTIONS)
      .map(function (x) { return x.item; });
    state.activeInput = input;
    state.suggestions = scored;
    state.activeIndex = -1;
    renderSuggestions(input, scored);
  }

  function move(delta) {
    if (!state.activeInput || !state.suggestions.length) return;
    var p = panelFor(state.activeInput);
    var id = p.id;
    var n = state.suggestions.length;
    state.activeIndex = (state.activeIndex + delta + n) % n;
    qsa('.cb-ms-option', p).forEach(function (el, i) {
      el.classList.toggle('is-active', i === state.activeIndex);
      el.setAttribute('aria-selected', i === state.activeIndex ? 'true' : 'false');
    });
    if (state.activeInput) state.activeInput.setAttribute('aria-activedescendant', id + '_opt_' + state.activeIndex);
    var active = qsa('.cb-ms-option.is-active', p)[0];
    if (active && active.scrollIntoView) active.scrollIntoView({ block: 'nearest' });
  }

  function activate(input, idx) {
    if (!input) return;
    var c = state.suggestions[idx];
    if (!c) return;
    if (c.type === 'guide') {
      state.suppressRefresh = true;
      input.value = c.title;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      closePanel(input);
    } else {
      closePanel(input);
      if (c.href) window.location.href = c.href;
      else input.focus();
    }
  }

  function closePanel(input) {
    if (!input) return;
    var p = state.panels.get(input);
    if (p) p.classList.remove('is-open');
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    if (state.activeInput === input) { state.activeIndex = -1; state.suggestions = []; }
  }

  function bindInput(input) {
    if (!input || input.__cbMediaSearchBound) return;
    input.__cbMediaSearchBound = true;
    state.inputs.push(input);
    input.addEventListener('input', function () {
      if (state.suppressRefresh) {
        state.suppressRefresh = false;
        if (state.debounceTimer) { clearTimeout(state.debounceTimer); state.debounceTimer = null; }
        return;
      }
      if (state.debounceTimer) clearTimeout(state.debounceTimer);
      state.debounceTimer = setTimeout(function () {
        state.debounceTimer = null;
        refresh(input);
      }, DEBOUNCE_MS);
    });
    input.addEventListener('focus', function () { refresh(input); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closePanel(input); e.preventDefault(); return; }
      if (e.key === 'ArrowDown') {
        if (!state.suggestions.length) { refresh(input); return; }
        e.preventDefault(); move(1);
      } else if (e.key === 'ArrowUp') {
        if (!state.suggestions.length) return;
        e.preventDefault(); move(-1);
      } else if (e.key === 'Enter') {
        if (!state.suggestions.length) return;
        e.preventDefault(); activate(input, state.activeIndex < 0 ? 0 : state.activeIndex);
      } else if (e.key === 'Tab') {
        closePanel(input);
      }
    });
    input.addEventListener('blur', function () {
      setTimeout(function () {
        if (document.activeElement !== input) closePanel(input);
      }, 0);
    });
  }

  function mountInputs() {
    var selectors = ['#cbGuideSearchInput', '#searchInput', 'input[type="search"]', 'input[aria-label*="搜尋" i]'];
    var seen = new Set();
    selectors.forEach(function (sel) {
      qsa(sel).forEach(function (input) {
        if (seen.has(input)) return;
        seen.add(input);
        bindInput(input);
      });
    });
    if (!seen.size) {
      // 先不掛；由 MutationObserver 待 #cbGuideSearchInput 生成。
      return;
    }
  }

  function observeGuideInput() {
    if (state.observer) return;
    state.observer = new MutationObserver(function () {
      mountInputs();
    });
    state.observer.observe(document.documentElement, { childList: true, subtree: true });
    setTimeout(mountInputs, 50);
  }

  function ensureDock() {
    if (qs('#' + DOCK_ID)) return qs('#' + DOCK_ID);
    ensureStyles();
    var d = document.createElement('div');
    d.id = DOCK_ID;
    d.setAttribute('role', 'region');
    d.setAttribute('aria-label', '迷你播放器');
    d.innerHTML = ''
      + '<div class="cb-ms-cover">🎵</div>'
      + '<div class="cb-ms-main">'
      + '<div class="cb-ms-dock-title">未播放</div>'
      + '<div class="cb-ms-dock-sub">等待音訊</div>'
      + '<div class="cb-ms-dock-progress"><i></i></div>'
      + '</div>'
      + '<button class="cb-ms-play" type="button" aria-label="播放">▶</button>'
      + '<button class="cb-ms-close" type="button" aria-label="關閉">✕</button>';
    document.body.appendChild(d);
    d.querySelector('.cb-ms-play').addEventListener('click', function () {
      if (!state.activeAudio) return;
      if (state.activeAudio.paused) {
        var pr = state.activeAudio.play();
        if (pr && pr.catch) pr.catch(function () {});
      } else {
        state.activeAudio.pause();
      }
    });
    d.querySelector('.cb-ms-close').addEventListener('click', function () {
      if (state.activeAudio) {
        try { state.activeAudio.pause(); } catch (e) {}
      }
      d.classList.remove('is-open');
      state.dockPlaying = false;
    });
    return d;
  }

  function placeholderArtwork() {
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">'
      + '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#312e81"/><stop offset="1" stop-color="#0f766e"/></linearGradient></defs>'
      + '<rect width="512" height="512" rx="96" fill="url(#g)"/>'
      + '<path d="M160 160c48-24 96-24 144 0 48 24 48 72 0 96-48 24-96 24-144 0-48-24-48-72 0-96z" fill="rgba(255,255,255,.92)"/>'
      + '<path d="M210 220c24-12 48-12 72 0 24 12 24 48 0 60-24 12-48 12-72 0-24-12-24-48 0-60z" fill="rgba(255,255,255,.55)"/>'
      + '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function updateDock(a) {
    if (!a) return;
    var d = ensureDock();
    var title = a.dataset.title || a.getAttribute('data-title') || a.title || fileName(a.currentSrc || a.src) || '未標題作品';
    var artist = a.dataset.artist || a.getAttribute('data-artist') || '';
    var album = a.dataset.album || a.getAttribute('data-album') || '';
    var cover = a.dataset.cover || a.getAttribute('data-cover') || a.poster || '';
    var coverEl = d.querySelector('.cb-ms-cover');
    if (cover) {
      coverEl.textContent = '';
      var img = document.createElement('img');
      img.alt = '';
      img.loading = 'lazy';
      img.src = cover;
      img.addEventListener('error', function () { coverEl.textContent = '🎵'; }, { once: true });
      coverEl.appendChild(img);
    } else {
      coverEl.textContent = '🎵';
    }
    d.querySelector('.cb-ms-dock-title').textContent = title;
    d.querySelector('.cb-ms-dock-sub').textContent = (album ? album + ' · ' : '') + (artist || 'Circle Board');
    d.setAttribute('aria-label', '迷你播放器：' + title);
    d.classList.add('is-open');
    state.dockPlaying = !a.paused;
    var btn = d.querySelector('.cb-ms-play');
    btn.textContent = state.dockPlaying ? '❚❚' : '▶';
    btn.setAttribute('aria-label', state.dockPlaying ? '暫停' : '播放');
    updateProgress(a);
  }

  function updateProgress(a) {
    if (!a) return;
    var d = ensureDock();
    var bar = d.querySelector('.cb-ms-dock-progress i');
    if (!bar) return;
    var t = a.currentTime || 0;
    var dur = a.duration || 0;
    bar.style.width = (dur && dur > 0 ? Math.min(100, (t / dur) * 100) : 0) + '%';
  }

  function bindAudioEvents(a) {
    if (!a || a.__cbMediaSearchBound) return;
    a.__cbMediaSearchBound = true;
    a.addEventListener('loadedmetadata', function () { updateDock(a); setMediaMetadata(a); });
    a.addEventListener('timeupdate', function () { if (state.activeAudio === a) updateProgress(a); });
    a.addEventListener('pause', function () { if (state.activeAudio === a) { state.dockPlaying = false; updateDock(a); } });
    a.addEventListener('ended', function () { if (state.activeAudio === a) { state.dockPlaying = false; updateDock(a); setTimeout(function () { if (state.activeAudio === a) ensureDock().classList.remove('is-open'); }, 300); } });
  }

  function setMediaMetadata(a) {
    if (!a) return;
    if (typeof navigator === 'undefined' || !navigator.mediaSession || typeof MediaMetadata !== 'function') return;
    var title = a.dataset.title || a.getAttribute('data-title') || a.title || fileName(a.currentSrc || a.src) || '未標題作品';
    var artist = a.dataset.artist || a.getAttribute('data-artist') || '';
    var album = a.dataset.album || a.getAttribute('data-album') || '';
    var cover = a.dataset.cover || a.getAttribute('data-cover') || a.poster || '';
    try {
      var md = new MediaMetadata({
        title: title,
        artist: artist || 'Circle Board',
        album: album || 'Circle Board',
        artwork: cover ? [{ src: cover, sizes: '512x512', type: 'image/jpeg' }] : [{ src: placeholderArtwork(), sizes: '512x512', type: 'image/svg+xml' }]
      });
      navigator.mediaSession.metadata = md;
      if (!state.mediaSessionHandlers) {
        navigator.mediaSession.setActionHandler('play', function () { var x = state.activeAudio; if (x) { var p = x.play(); if (p && p.catch) p.catch(function () {}); } });
        navigator.mediaSession.setActionHandler('pause', function () { var x = state.activeAudio; if (x) x.pause(); });
        navigator.mediaSession.setActionHandler('stop', function () { var x = state.activeAudio; if (x) { try { x.pause(); x.currentTime = 0; } catch (e) {} } });
        state.mediaSessionHandlers = true;
      }
      state.mediaSessionBound = true;
    } catch (e) { /* silent: unsupported browser/actions */ }
  }

  function onPlay(e) {
    var a = e.target;
    if (!(a instanceof HTMLAudioElement)) return;
    if (state.activeAudio && state.activeAudio !== a) {
      try { state.activeAudio.pause(); } catch (err) {}
    }
    state.activeAudio = a;
    bindAudioEvents(a);
    updateDock(a);
    setMediaMetadata(a);
    record('play', a.dataset.id || fileName(a.currentSrc || a.src) || 'audio', a.dataset.circle || '', a.dataset.title || a.title || '');
  }

  function onPause(e) {
    if (e.target === state.activeAudio) { state.dockPlaying = false; updateDock(e.target); }
  }
  function onEnded(e) {
    if (e.target === state.activeAudio) { state.dockPlaying = false; updateDock(e.target); }
  }

  function loadHot() {
    try {
      var raw = localStorage.getItem(HOT_KEY);
      state.hot = raw ? JSON.parse(raw) : { version: 1, updatedAt: 0, views: 0, posts: {}, circles: {}, dwellMs: 0 };
      if (!state.hot || typeof state.hot !== 'object') state.hot = { version: 1, updatedAt: 0, views: 0, posts: {}, circles: {}, dwellMs: 0 };
    } catch (e) {
      state.hot = { version: 1, updatedAt: 0, views: 0, posts: {}, circles: {}, dwellMs: 0 };
    }
  }
  function saveHot() {
    if (!state.hot) return;
    state.hot.updatedAt = Date.now();
    try { localStorage.setItem(HOT_KEY, JSON.stringify(state.hot)); } catch (e) {}
  }
  function record(kind, id, circle, title) {
    if (!state.hot) loadHot();
    state.hot.views = (state.hot.views || 0) + 1;
    if (kind === 'play') {
      state.hot.posts[id] = (state.hot.posts[id] || 0) + 1;
      if (circle) state.hot.circles[circle] = (state.hot.circles[circle] || 0) + 1;
      saveHot();
      scheduleBeacon();
      return;
    }
    var key = 'post:' + id;
    state.hot.posts[key] = (state.hot.posts[key] || 0) + 1;
    if (circle) state.hot.circles[circle] = (state.hot.circles[circle] || 0) + 1;
    saveHot();
    scheduleBeacon();
  }
  function scheduleBeacon() {
    if (state.beaconTimer) clearTimeout(state.beaconTimer);
    state.beaconTimer = setTimeout(function () {
      state.beaconTimer = null;
      flushBeacon();
    }, 1200);
  }
  function beaconEndpoint() {
    return window.__CB_MEDIA_SEARCH_ENDPOINT
      || (document.documentElement && document.documentElement.getAttribute('data-beacon-endpoint'))
      || '';
  }
  function flushBeacon() {
    if (!state.hot) loadHot();
    saveHot();
    var endpoint = beaconEndpoint();
    if (!endpoint || !navigator.sendBeacon) return;
    if (Date.now() - state.lastBeaconAt < BEACON_MIN_GAP_MS) return;
    state.lastBeaconAt = Date.now();
    var payload = {
      v: 1,
      ts: Date.now(),
      page: location.pathname + location.search,
      views: state.hot.views || 0,
      posts: state.hot.posts || {},
      circles: state.hot.circles || {},
      dwellMs: state.hot.dwellMs || 0
    };
    try {
      navigator.sendBeacon(endpoint, new Blob([JSON.stringify(payload)], { type: 'application/json' }));
    } catch (e) { /* local-only fallback: keep the vector, never throw */ }
  }

  function bindHot() {
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var article = t.closest('article, [data-article], .post-card, .cb-col-card');
      if (!article) return;
      var id = article.getAttribute('data-article') || article.id || fileName(article.href || article.querySelector('a[href]') && article.querySelector('a[href]').href) || 'article';
      var circle = article.getAttribute('data-circle') || (article.querySelector('[data-circle], .circle-badge') || {}).textContent || '';
      record('click', id, circle, article.textContent.slice(0, 120));
    }, true);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) flushBeacon();
    });
    window.addEventListener('pagehide', flushBeacon);
    setInterval(function () { if (document.visibilityState === 'visible') flushBeacon(); }, BEACON_FLUSH_MS);
  }

  function init() {
    try {
      loadHot();
      observeGuideInput();
      loadManifest();
      bindHot();
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mountInputs, { once: true });
      } else {
        mountInputs();
      }
      document.addEventListener('play', onPlay, true);
      document.addEventListener('pause', onPause, true);
      document.addEventListener('ended', onEnded, true);
      window.addEventListener('resize', function () {
        if (state.activeInput) {
          var p = state.panels.get(state.activeInput);
          if (p && p.classList.contains('is-open')) positionPanel(state.activeInput, p);
        }
      }, { passive: true });
      document.addEventListener('scroll', function () {
        if (state.activeInput) {
          var p = state.panels.get(state.activeInput);
          if (p && p.classList.contains('is-open')) positionPanel(state.activeInput, p);
        }
      }, true);
      // 測試/除錯用最小 API（不暴露內部狀態）
      window.__cbMediaSearchPro.getSuggestions = function (q) {
        return state.index.map(function (item) { return { item: item, score: score(q, item) }; })
          .filter(function (x) { return x.score && x.score.score > 0; })
          .sort(function (a, b) { return b.score.score - a.score.score; })
          .slice(0, MAX_SUGGESTIONS)
          .map(function (x) { return x.item; });
      };
      window.__cbMediaSearchPro.flushBeacon = flushBeacon;
      window.__cbMediaSearchPro.getHot = function () { return state.hot; };
    } catch (e) {
      // 水密隔艙：任何初始化錯誤都不得影響核心頁面。
      if (window.console && console.debug) console.debug('media_search_pro skipped', e);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
