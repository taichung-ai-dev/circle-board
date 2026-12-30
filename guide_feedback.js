/* ==========================================================================
   guide_feedback.js — 圈圈板「全站專欄真實民意回饋」外掛
   v20261208_2（2026-12-08，數發部長）
   --------------------------------------------------------------------------
   v20261208_2 新增：文末「🧭 這個生活圈還能這樣玩（四大核心功能直達入口）」，
     自動辨識本文圈層 → 4 個直達鈕帶 ?circle=<CODE>&cname=<圈層名>&compose=<類型>
     回首頁，由 circleboard_v2.js 接力自動篩選＋選好發文類型＋聚焦發文框。
   --------------------------------------------------------------------------
   掛載於所有 posts/*.html 專欄文章底部，讓讀者「免跳離文章」即可：
     👍 實測有用（正向票）   👎 資訊有誤／不好用（負向票）   💬 真實體驗留言
   --------------------------------------------------------------------------
   資料落地（唯一真相 = Supabase，前端僅呈現，不做假數字）：
     ‧ forum_posts       ：post_type='GUIDE_FEEDBACK'，一篇文章一列，
                           以 external_url（文章正規化 URL）為唯一鍵；計分欄位
                           upvotes（👍）與 downvote_flags（👎）。
     ‧ forum_comments     ：post_id = 該 GUIDE_FEEDBACK 列的 id。
   實測確認的 schema（2026-12-08 以 REST 探測）：
     forum_posts     具 author_id(NOT NULL) / author_name / country_code /
                     region / circle_code / post_type / title / content /
                     external_url / upvotes / downvote_flags / reports /
                     is_hidden / is_pinned_official / is_pinned_paid /
                     lang_code / image_urls …
     forum_comments  只有 id / post_id / author_id / content / upvotes /
                     is_accepted_answer / created_at
                     ★ 沒有 author_name、沒有 parent_id、沒有 is_hidden
                       → 送出留言時「絕對不可」帶 author_name（會回 PGRST204）。
   ★ RLS 實測（重要）：forum_posts 對 anon 的政策等於 `is_hidden = false`；
     設 is_hidden=true 的列 anon 完全讀不到。因此本外掛一律 is_hidden=false，
     改由 circleboard_v2.js 的 fetch 攔截器在討論區列表中排除 GUIDE_FEEDBACK，
     避免回饋計分列出現在佈告欄上。
   ※ 鐵律：不觸及 OAuth 登入流程；只「讀取」既有的 localStorage session 作為
     投票/留言的授權來源（兩站同源，登入狀態自然共用）。
   ========================================================================== */
(function () {
  'use strict';

  var SUPA_URL = 'https://kvicwvqjrfygnvqrzhah.supabase.co';
  var SUPA_KEY = 'sb_publishable_f0zl8u-g5aUnvODo_UoQlg_Io7dRsA3';
  var TOKEN_KEY = 'sb-kvicwvqjrfygnvqrzhah-auth-token';
  var REST = SUPA_URL + '/rest/v1';
  var TYPE = 'GUIDE_FEEDBACK';
  var MAIN_SITE = 'https://taichung-ai-dev.github.io/circle-board/';

  /* 防詐：與圈圈板一致的攔截字（憲法第 7 條：第一階段零金流） */
  var DANGER = ['假賣貨便', '賣貨便', '先匯款', '投資穩賺', '穩賺不賠', '高報酬',
    '保證獲利', '轉帳到', 'bit.ly', 'tinyurl', 'goo.gl', 'reurl.cc', '短網址', '加LINE私聊'];

  /* ---------------- 基本工具 ---------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  }
  function tokens() {
    try {
      var raw = localStorage.getItem(TOKEN_KEY);
      if (!raw) { return null; }
      var o = JSON.parse(raw);
      return (o && o.access_token) ? o : null;
    } catch (e) { return null; }
  }
  function myId() {
    var t = tokens();
    return (t && t.user && t.user.id) ? t.user.id : null;
  }
  function headers(extra) {
    var t = tokens();
    var h = { 'apikey': SUPA_KEY, 'Authorization': 'Bearer ' + ((t && t.access_token) || SUPA_KEY), 'Content-Type': 'application/json' };
    if (extra) { for (var k in extra) { h[k] = extra[k]; } }
    return h;
  }
  function rest(path, opts) {
    opts = opts || {};
    return fetch(REST + path, {
      method: opts.method || 'GET',
      headers: headers(opts.prefer ? { 'Prefer': opts.prefer } : null),
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (r) {
      return r.text().then(function (txt) {
        var data = null;
        try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = null; }
        return { ok: r.ok, status: r.status, data: data, raw: txt };
      });
    }, function (e) {
      return { ok: false, status: 0, data: null, raw: '', err: String(e && e.message || e) };
    });
  }

  /* ---------------- 文章身分 ---------------- */
  var CANON = (function () {
    try {
      return location.origin + location.pathname.replace(/\/index\.html$/, '/');
    } catch (e) { return String(location.href || ''); }
  })();
  var SLUG = (function () {
    var m = String(location.pathname || '').match(/([^\/]+)\.html$/);
    return m ? m[1] : 'article';
  })();

  var ROW = null;          /* 目前的 GUIDE_FEEDBACK 列 */
  var COMMENTS = [];
  var BUSY = false;
  var NOTE = '';
  /* 計分列的查找鍵：使用「與來源無關」的 slug 而非完整 URL。
     ★ 原本用 external_url 當鍵，會讓同一篇文章在 github.io／自訂網域／本機
       變成三筆不同的紀錄（本機測試時就抓到票數對不上）。slug 則穩定唯一。 */
  var ROW_TITLE = 'GUIDE_FEEDBACK::' + SLUG;

  /* ---------------- 讀取 / 建立計分列 ---------------- */
  function findRow() {
    return rest('/forum_posts?select=id,upvotes,downvote_flags,title&post_type=eq.' + TYPE +
      '&title=eq.' + encodeURIComponent(ROW_TITLE) + '&limit=1').then(function (r) {
        if (r.ok && Array.isArray(r.data) && r.data.length) { return r.data[0]; }
        return null;
      });
  }
  function createRow() {
    var uid = myId();
    if (!uid) { return Promise.resolve(null); }
    var payload = {
      author_id: uid,
      author_name: '圈圈板官方專欄',
      country_code: 'TW',
      lang_code: 'zh-TW',
      region: '台中市',
      circle_code: 'ALL',
      post_type: TYPE,
      title: ROW_TITLE,
      content: '專欄文章真實民意回饋計分板：' + CANON,
      external_url: CANON,
      upvotes: 0,
      downvote_flags: 0,
      reports: 0,
      /* ★ 必須 false：is_hidden=true 會被 RLS 擋掉，anon 完全讀不到（已實測） */
      is_hidden: false,
      is_pinned_official: false
    };
    return rest('/forum_posts', { method: 'POST', body: payload, prefer: 'return=representation' })
      .then(function (r) {
        if (r.ok && Array.isArray(r.data) && r.data.length) { return r.data[0]; }
        if (r.ok && r.data && r.data.id) { return r.data; }
        return null;
      }, function () { return null; });
  }
  function ensureRow() {
    return findRow().then(function (row) {
      if (row) { return row; }
      return createRow();
    });
  }

  /* ---------------- 讀取留言 ---------------- */
  function loadComments() {
    if (!ROW) { return Promise.resolve([]); }
    return rest('/forum_comments?select=id,author_id,content,created_at&post_id=eq.' + encodeURIComponent(ROW.id) +
      '&order=created_at.asc&limit=200').then(function (r) {
        if (r.ok && Array.isArray(r.data)) { return r.data; }
        return [];
      }, function () { return []; });
  }
  /* 顯示名稱：本人 → 「你」；其他人嘗試 users_profile，取不到則「圈友」 */
  function nameMap(ids, cb) {
    var uniq = ids.filter(function (v, i, a) { return v && a.indexOf(v) === i; });
    if (!uniq.length) { return cb({}); }
    rest('/users_profile?select=id,nickname&id=in.(' + uniq.map(encodeURIComponent).join(',') + ')')
      .then(function (r) {
        var m = {};
        if (r.ok && Array.isArray(r.data)) { r.data.forEach(function (p) { m[p.id] = p.nickname; }); }
        cb(m);
      }, function () { cb({}); });
  }

  /* ---------------- 樣式（沿用專欄頁深色毛玻璃基調） ---------------- */
  function style() {
    if (document.getElementById('gfbStyle')) { return; }
    var css = ''
      + '.gfb-actions{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0 4px;}'
      + '.gfb-btn{flex:1 1 190px;display:flex;align-items:center;justify-content:center;gap:8px;'
      + 'padding:14px 16px;border-radius:14px;border:1px solid rgba(255,255,255,.16);cursor:pointer;'
      + 'font-size:.95rem;font-weight:800;color:#f1f5f9;background:rgba(255,255,255,.05);'
      + 'transition:transform .15s,border-color .15s,background .15s;}'
      + '.gfb-btn:hover{transform:translateY(-1px);}'
      + '.gfb-btn[data-on="1"]{border-color:#34d399;background:rgba(52,211,153,.16);}'
      + '.gfb-btn.down[data-on="1"]{border-color:#fb7185;background:rgba(251,113,133,.16);}'
      + '.gfb-btn .n{font-variant-numeric:tabular-nums;opacity:.9;}'
      + '.gfb-up{color:#34d399;}'
      + '.gfb-down{color:#fb7185;}'
      + '.gfb-note{font-size:.8rem;color:#9ca3af;margin-top:8px;line-height:1.6;}'
      + '.gfb-note.warn{color:#fbbf24;}'
      + '.gfb-hr{height:1px;background:rgba(255,255,255,.10);margin:18px 0 14px;}'
      + '.gfb-cm{border-left:3px solid rgba(249,115,22,.55);background:rgba(255,255,255,.045);'
      + 'border-radius:0 8px 8px 0;padding:8px 12px;margin:8px 0;font-size:.88rem;color:#e5e7eb;}'
      + '.gfb-cm b{color:#fb923c;font-weight:700;}'
      + '.gfb-cm .t{display:block;font-size:.7rem;color:#6b7280;margin-top:3px;}'
      + '.gfb-input{width:100%;background:#0b0e14;color:#e5e7eb;border:1px solid rgba(255,255,255,.16);'
      + 'border-radius:10px;padding:11px 13px;font-size:.9rem;outline:none;font-family:inherit;}'
      + '.gfb-input:focus{border-color:#f97316;}'
      + '.gfb-cta{margin-top:10px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;}'
      + '.gfb-send{background:linear-gradient(135deg,#f97316,#ec4899);color:#fff;border:none;'
      + 'border-radius:999px;padding:10px 20px;font-weight:800;font-size:.88rem;cursor:pointer;}'
      + '.gfb-send:disabled{opacity:.55;cursor:not-allowed;}'
      + '.gfb-hint{font-size:.78rem;color:#9ca3af;}'
      + '.gfb-empty{font-size:.85rem;color:#9ca3af;margin:6px 0;}'
      /* 🧭 四大核心功能直達入口（同圈層專屬情境） */
      + '.gfb-play{border:1px solid rgba(249,115,22,.38);border-radius:16px;padding:16px;margin:0 0 20px;'
      + 'background:linear-gradient(160deg,rgba(249,115,22,.12),rgba(236,72,153,.06));}'
      + '.gfb-play h2{font-size:1.06rem;margin:0 0 5px;color:#fdba74;}'
      + '.gfb-play .sub{font-size:.84rem;color:#9ca3af;margin:0 0 13px;line-height:1.6;}'
      + '.gfb-play .sub b{color:#fbbf24;}'
      + '.gfb-play-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;}'
      + '.gfb-play-btn{display:flex;align-items:center;gap:11px;padding:12px 14px;border-radius:12px;'
      + 'border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.055);text-decoration:none;'
      + 'color:#f1f5f9;transition:transform .15s,border-color .15s,background .15s;}'
      + '.gfb-play-btn:hover{transform:translateY(-1px);border-color:#f97316;background:rgba(249,115,22,.16);}'
      + '.gfb-play-btn .ic{font-size:1.4rem;line-height:1;flex:0 0 auto;}'
      + '.gfb-play-btn .tx{display:flex;flex-direction:column;min-width:0;flex:1 1 auto;}'
      + '.gfb-play-btn .tx b{font-size:.9rem;font-weight:800;color:#f8fafc;}'
      + '.gfb-play-btn .tx small{font-size:.755rem;color:#9ca3af;margin-top:3px;line-height:1.5;}'
      + '.gfb-play-btn .go{font-size:.72rem;color:#fdba74;white-space:nowrap;flex:0 0 auto;}'
      + '@media(max-width:560px){.gfb-play{padding:13px;}.gfb-play-grid{grid-template-columns:1fr;}}';
    var s = document.createElement('style');
    s.id = 'gfbStyle';
    s.textContent = css;
    document.head.appendChild(s);
  }

  /* ==========================================================================
     🧭 四大核心功能直達入口（同圈層專屬情境引導）
     --------------------------------------------------------------------------
     讀者從搜尋引擎／社群進到專欄，讀完後最需要的是「下一步去哪」。
     這裡在真實民意投票區上方，給 4 個貼合本圈層痛點的直達鈕：
       ❓ 同圈專業問答   🤝 同城純面交市集   🎨 AI 創作展示   ⚡ 同城拼單揪團
     圈層辨識（可自動適應未來新文章）：
       ① 掃描本文內所有 ?c=CODE 連結（文章 CTA 已帶圈層代碼）
       ② 找不到才退回 slug 對照表
     ★ 為何 URL 要帶 cname：圈圈板首頁 circleSelect 只有 36 個圈層，部分專欄圈層
       （FOODIE_EXPLORE／PET_LOVER／PHOTO_ART／FREELANCE_STUDY／FITNESS_GYM）
       不在 DOMAINS 內 → 由 circleboard_v2.js 依 cname 動態補上選項，
       否則 circleSelect.value 會靜默失敗、篩選不會生效。
     ========================================================================== */
  var HOME = MAIN_SITE;
  var PLAY_TYPES = [
    { k: 'QA',          ic: '❓', t: '同圈專業問答' },
    { k: 'MARKET',      ic: '🤝', t: '同城純面交市集' },
    { k: 'AI_SHOWCASE', ic: '🎨', t: 'AI 創作展示' },
    { k: 'MEETUP',      ic: '⚡', t: '同城拼單揪團' }
  ];
  var PLAY = {
    TECH_DEV: { n: '💻 科技爆肝研發圈',
      qa: '詢問中科通勤動線、加班續命咖啡與插座',
      market: '出清二手螢幕／鍵盤／開發板',
      ai: '曬出你自己寫的 AI 小工具與 Prompt',
      meetup: '揪團合購咖啡豆／約週末技術小聚' },
    NIGHT_OWL: { n: '🌙 深夜微光大夜班族',
      qa: '詢問凌晨還開著的續命補給點',
      market: '交換／出清夜班必備小物',
      ai: '用 AI 生成深夜歌單與電台腳本',
      meetup: '揪團合購宵夜／約下班後小聚' },
    FOODIE_EXPLORE: { n: '🍜 巷弄美食探店圈',
      qa: '詢問口袋名單與最新營業／公休現況',
      market: '出清／徵求限量餐券與二手餐廚好物',
      ai: '用 AI 生成台中美食地圖與探店腳本',
      meetup: '揪團合訂人氣甜點／約週末巷弄美食團' },
    FITNESS_GYM: { n: '💪 健身運動自律圈',
      qa: '詢問練後補給與健身房尖峰時段',
      market: '出清二手健身器材／乳清蛋白',
      ai: '用 AI 排訓練課表與飲食計畫',
      meetup: '揪團合購高蛋白／拼單健康餐' },
    PET_LOVER: { n: '🐾 毛孩鏟屎官',
      qa: '詢問夜間急診經驗與推薦獸醫',
      market: '交換閒置寵物推車／用品',
      ai: '用 AI 生成毛孩似顏繪與成長紀錄',
      meetup: '揪團合購飼料罐頭／約週末大狗公園放風' },
    PHOTO_ART: { n: '📷 底片攝影／城市街拍藝術圈',
      qa: '詢問機位現況、腳架規範與最佳時段',
      market: '出清二手鏡頭／底片／機身',
      ai: '曬出夜景機位實拍與 Prompt 參數',
      meetup: '約週末藍調夜景外拍團' },
    FREELANCE_STUDY: { n: '📖 考試上岸／自由接案備考圈',
      qa: '詢問自習室現況／分享私藏座位',
      market: '台中純面交：出清／徵求二手國考書',
      ai: '用 AI 做重點整理與口試模擬',
      meetup: '揪團包月自習室／約週末讀書會' },
    _d: { n: '這個生活圈',
      qa: '問問同圈前輩的親身經驗',
      market: '同城純面交：出清／徵求二手好物',
      ai: '曬出你的 AI 創作與 Prompt',
      meetup: '揪團合購／約同城小聚' }
  };
  var SLUG_MAP = {
    'taichung-ctsp-tech-guide': 'TECH_DEV',
    'taichung-night-owl-guide': 'NIGHT_OWL',
    'taichung-alley-foodie-guide': 'FOODIE_EXPLORE',
    'taichung-fitness-protein-guide': 'FITNESS_GYM',
    'taichung-pet-emergency-park-guide': 'PET_LOVER',
    'taichung-photo-spots-guide': 'PHOTO_ART',
    'taichung-study-space-guide': 'FREELANCE_STUDY'
  };

  function detectCircle() {
    try {
      var as = document.querySelectorAll('a[href*="?c="]');
      for (var i = 0; i < as.length; i++) {
        var m = /[?&]c=([A-Za-z_]+)/.exec(as[i].getAttribute('href') || '');
        if (m) { return m[1].toUpperCase(); }
      }
    } catch (e) { /* 保底 */ }
    return SLUG_MAP[SLUG] || '';
  }
  function playInfo() {
    var code = detectCircle();
    return { code: code, info: PLAY[code] || PLAY._d };
  }
  function playHtml() {
    var p = playInfo();
    var code = p.code, info = p.info;
    var btns = PLAY_TYPES.map(function (t) {
      var key = (t.k === 'QA') ? 'qa' : (t.k === 'MARKET') ? 'market' : (t.k === 'AI_SHOWCASE') ? 'ai' : 'meetup';
      var href = HOME + '?circle=' + encodeURIComponent(code) +
        '&cname=' + encodeURIComponent(info.n) +
        '&compose=' + t.k;
      return '<a class="gfb-play-btn" href="' + href + '" data-play="' + t.k + '">' +
        '<span class="ic">' + t.ic + '</span>' +
        '<span class="tx"><b>' + t.t + '</b><small>' + esc(info[key]) + '</small></span>' +
        '<span class="go">前往 →</span></a>';
    }).join('');
    return '<div class="gfb-play" id="gfbPlay">' +
      '<h2>🧭 這個生活圈還能這樣玩</h2>' +
      '<p class="sub">你是「<b>' + esc(info.n) + '</b>」的同好嗎？圈圈板有 4 個專屬入口，點一下直接帶你進去：</p>' +
      '<div class="gfb-play-grid">' + btns + '</div>' +
      '</div>';
  }

  /* ---------------- 渲染 ---------------- */
  function timeShort(iso) {
    try {
      var d = new Date(iso);
      if (isNaN(d.getTime())) { return ''; }
      function p(n) { return (n < 10 ? '0' : '') + n; }
      return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
    } catch (e) { return ''; }
  }
  function myVote() {
    try { return localStorage.getItem('cm_gfb_vote_' + SLUG) || ''; } catch (e) { return ''; }
  }
  function setMyVote(v) { try { localStorage.setItem('cm_gfb_vote_' + SLUG, v); } catch (e) {} }

  function mount() {
    var wrap = document.querySelector('.wrap') || document.body;
    var box = document.getElementById('guideFeedback');
    if (!box) {
      box = document.createElement('div');
      box.id = 'guideFeedback';
      box.className = 'card';
      var foot = document.querySelector('.foot');
      if (foot && foot.parentNode) { foot.parentNode.insertBefore(box, foot); }
      else { wrap.appendChild(box); }
    }
    return box;
  }

  function render() {
    var box = mount();
    var up = ROW ? (ROW.upvotes || 0) : 0;
    var dn = ROW ? (ROW.downvote_flags || 0) : 0;
    var mv = myVote();
    var logged = !!myId();

    var html = playHtml()
      + '<h2>📊 這篇專欄對你有幫助嗎？</h2>'
      + '<p style="color:#9ca3af;font-size:.86rem;margin:0;">'
      + '你的每一票與每一則留言，都會直接決定這篇文章要不要留下、要不要重寫（真實數據寫入資料庫，非前端假數字）。</p>'
      + '<div class="gfb-actions">'
      + '  <button type="button" class="gfb-btn up" id="gfbUp" data-on="' + (mv === 'up' ? '1' : '0') + '" aria-label="實測有用">'
      + '    <span class="gfb-up">👍</span> 實測有用 <span class="n" id="gfbUpN">（' + up + '）</span></button>'
      + '  <button type="button" class="gfb-btn down" id="gfbDown" data-on="' + (mv === 'down' ? '1' : '0') + '" aria-label="資訊有誤或不好用">'
      + '    <span class="gfb-down">👎</span> 資訊有誤／不好用 <span class="n" id="gfbDownN">（' + dn + '）</span></button>'
      + '</div>'
      + '<div class="gfb-note' + (NOTE && NOTE.charAt(0) === '!' ? ' warn' : '') + '" id="gfbNote">'
      + (NOTE ? esc(NOTE.replace(/^!/, '')) : (logged ? '點一下即可投票，無需跳離本頁。' : '目前為訪客模式：可閱讀真實票數與留言；投票／留言請先登入圈圈板。'))
      + '</div>'
      + '<div class="gfb-hr"></div>'
      + '<h2 style="font-size:1.02rem;">💬 讀者真實體驗（<span id="gfbCmN">' + COMMENTS.length + '</span>）</h2>'
      + '<div id="gfbCmList"></div>'
      + '<textarea id="gfbCmInput" class="gfb-input" rows="3" placeholder="'
      + (logged ? '分享你的實際體驗（例如：這家真的公休了／價位已調整）…' : '登入後即可留言…')
      + '"' + (logged ? '' : ' disabled') + '></textarea>'
      + '<div class="gfb-cta"><button type="button" class="gfb-send" id="gfbSend"' + (logged ? '' : ' disabled') + '>送出留言</button>'
      + '<span class="gfb-hint" id="gfbSendHint"></span></div>';
    box.innerHTML = html;

    renderComments();

    var upBtn = document.getElementById('gfbUp'), dnBtn = document.getElementById('gfbDown');
    if (upBtn) { upBtn.addEventListener('click', function () { vote('up'); }); }
    if (dnBtn) { dnBtn.addEventListener('click', function () { vote('down'); }); }
    var send = document.getElementById('gfbSend');
    if (send) { send.addEventListener('click', function () { submitComment(); }); }
  }

  function renderComments() {
    var list = document.getElementById('gfbCmList');
    if (!list) { return; }
    if (!COMMENTS.length) {
      list.innerHTML = '<div class="gfb-empty">還沒有人留言——你的真實體驗會是第一個 🌱</div>';
      var n0 = document.getElementById('gfbCmN'); if (n0) { n0.textContent = '0'; }
      return;
    }
    var me = myId();
    var ids = COMMENTS.map(function (c) { return c.author_id; });
    nameMap(ids, function (map) {
      list.innerHTML = COMMENTS.map(function (c) {
        var nm = (me && c.author_id === me) ? '你' : (map[c.author_id] || '圈友');
        return '<div class="gfb-cm"><b>' + esc(nm) + '</b>：' + esc(c.content) +
          '<span class="t">' + esc(timeShort(c.created_at)) + '</span></div>';
      }).join('');
      var n = document.getElementById('gfbCmN'); if (n) { n.textContent = String(COMMENTS.length); }
    });
  }

  function setNote(txt, isWarn) {
    NOTE = (isWarn ? '!' : '') + txt;
    var el = document.getElementById('gfbNote');
    if (el) { el.textContent = txt; el.className = 'gfb-note' + (isWarn ? ' warn' : ''); }
  }

  /* ---------------- 投票 ---------------- */
  function vote(dir) {
    if (BUSY) { return; }
    if (!myId()) {
      setNote('投票需要先登入圈圈板（右上角可登入）——登入後回到本頁即可投票。', true);
      return;
    }
    var mv = myVote();
    if (mv === dir) { setNote('你已經投過這一票了（同一篇文章每種票限一次）。', true); return; }
    BUSY = true;
    var col = (dir === 'up') ? 'upvotes' : 'downvote_flags';
    var run = ROW ? Promise.resolve(ROW) : ensureRow();
    run.then(function (row) {
      ROW = row;
      if (!ROW) { throw new Error('無法建立回饋記錄（可能是資料庫權限限制）'); }
      var cur = (ROW[col] || 0);
      /* 換票：把先前那一票扣回，避免同一人重複累加 */
      var patch = {};
      if (mv === 'up') { patch.upvotes = Math.max(0, (ROW.upvotes || 0) - 1); }
      if (mv === 'down') { patch.downvote_flags = Math.max(0, (ROW.downvote_flags || 0) - 1); }
      var base = Object.assign({}, ROW, patch);
      patch[col] = (base[col] || 0) + 1;
      return rest('/forum_posts?id=eq.' + encodeURIComponent(ROW.id),
        { method: 'PATCH', body: patch, prefer: 'return=representation' }).then(function (r) {
          if (!r.ok) { throw new Error('投票寫入失敗（HTTP ' + r.status + '）'); }
          var updated = Array.isArray(r.data) ? r.data[0] : r.data;
          if (updated && updated.id) { ROW = updated; }
          else { ROW = Object.assign({}, base, patch); }
          setMyVote(dir);
          return true;
        });
    }).then(function () {
      BUSY = false;
      render();
      setNote('已記錄你的票 ✅（感謝你讓這篇文章變得可信）');
    }, function (e) {
      BUSY = false;
      setNote('投票未完成：' + (e && e.message || e) + '。已保留你的操作，稍後可再試。', true);
    });
  }

  /* ---------------- 留言 ---------------- */
  function submitComment() {
    if (BUSY) { return; }
    var uid = myId();
    if (!uid) { setNote('留言需要先登入圈圈板。', true); return; }
    var input = document.getElementById('gfbCmInput');
    var text = input ? String(input.value || '').trim() : '';
    if (!text) { return; }
    var low = text.toLowerCase();
    var bad = DANGER.filter(function (w) { return low.indexOf(w.toLowerCase()) !== -1; });
    if (bad.length) {
      setNote('⚠️ 留言含高風險關鍵字（' + bad.join('、') + '）已攔截。圈圈板第一階段為純面交、零金流，請勿留下匯款或外部導購資訊。', true);
      return;
    }
    BUSY = true;
    var hint = document.getElementById('gfbSendHint');
    if (hint) { hint.textContent = '送出中…'; }
    var run = ROW ? Promise.resolve(ROW) : ensureRow();
    run.then(function (row) {
      ROW = row;
      if (!ROW) { throw new Error('無法建立回饋記錄'); }
      /* ★ 只送實際存在的欄位：forum_comments 沒有 author_name（會回 PGRST204） */
      return rest('/forum_comments',
        { method: 'POST', body: { post_id: ROW.id, author_id: uid, content: text }, prefer: 'return=representation' });
    }).then(function (r) {
      if (!r || !r.ok) { throw new Error('留言寫入失敗（HTTP ' + (r && r.status) + '）'); }
      if (input) { input.value = ''; document.dispatchEvent(new CustomEvent('cb:draft:cleared', { detail: { field: '#gfbCmInput' } })); }
      if (hint) { hint.textContent = ''; }
      return loadComments();
    }).then(function (list) {
      COMMENTS = list || [];
      BUSY = false;
      render();
      setNote('留言已送出 ✅ 你的經驗已進入公開紀錄。');
    }, function (e) {
      BUSY = false;
      if (hint) { hint.textContent = ''; }
      setNote('留言未完成：' + (e && e.message || e), true);
    });
  }

  /* ---------------- 啟動 ---------------- */
  function boot() {
    style();
    render();                       /* 先畫（訪客也能看到版面） */
    ensureRow().then(function (row) {
      ROW = row;
      if (!ROW && myId()) {
        setNote('目前無法建立回饋記錄（資料庫權限限制），瀏覽票數與留言仍可正常使用。', true);
      }
      return loadComments();
    }).then(function (list) {
      COMMENTS = list || [];
      render();
    }).catch(function () { /* 保底：維持首屏，不讓頁面白畫面 */ });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else { boot(); }
})();
