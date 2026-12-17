/* ==========================================================================
   local_profile_hub.js  —  🎮 遊戲角色面板風・零名額本機個人圈層主控台
   v20261214_3   （數發部長）
   ----------------------------------------------------------------------
   設計鐵律（《創辦人總憲法》＋ 兩階段定位）：
     1) **嚴格消耗 0 個 Supabase 會員名額** —— 完全基於瀏覽器 LocalStorage，
        完全開放的訪客在 0 秒內即自動開通，不需要任何登入。
     2) **嚴禁干涉 OAuth 登入與網址列 token** —— 本檔不呼叫、不包裝、不讀寫
        任何 Supabase 驗證流程；與全站登入狀態、資料庫客戶端完全無關。
     3) 任何 Supabase 壞掉、離線、未登入都必須正常運作（純本機、零依賴）。
     4) 讀取 circles_config.js 統一 36 圈層總字典，頭像網格升級為 6×6 響應式網格
   ----------------------------------------------------------------------
   對外 API（window.CBHub）：
     CBHub.data()                 取得目前存檔
     CBHub.pocketAdd({id,title,url,cname,color})
     CBHub.pocketRemove(id)
     CBHub.open()                 開啟主控台
     CBHub.xp(n)                  增加探索經驗
   ========================================================================== */
(function () {
  'use strict';

  var KEY = 'cb_hub_v1';
  var SRC = 'local_profile_hub.js?v=20261214_3';

  /* ---------------- 存檔模型 ---------------- */
  var DEFAULT = {
    v: 1,
    nick: '',
    avatar: '🦊',
    badge: '',          // 10 秒靈魂測驗得到的本命生活圈徽章（例：💻 科技爆肝研發圈）
    xp: 0,
    pocket: [],         // [{id,title,url,cname,color,at}]
    quizAt: 0,
    created: 0
  };

  function load() {
    var d = null;
    try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { d = null; }
    if (!d || typeof d !== 'object') { d = {}; }
    var out = {};
    for (var k in DEFAULT) { out[k] = (k in d && d[k] !== undefined && d[k] !== null) ? d[k] : DEFAULT[k]; }
    if (!Array.isArray(out.pocket)) { out.pocket = []; }
    if (!out.created) { out.created = Date.now(); }
    if (!out.nick) { out.nick = guestNick(); }
    return out;
  }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }

  function guestNick() {
    var A = ['晨光', '巷弄', '霓虹', '草悟', '夜巡', '晴日', '微風', '星野', '小滿', '沐夏'];
    var B = ['探險家', '旅人', '走讀者', '觀察家', '探路者', '夜行客'];
    var pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
    return pick(A) + pick(B);
  }

  /* ---------------- 等級／稱號 ---------------- */
  var TITLES = [
    '台中新進探險家', '巷弄探路者', '圈層見習生', '城市觀察家',
    '台中生活玩家', '三十六圈嚮導', '深夜傳說', '圈圈板開拓者'
  ];
  function levelOf(xp) {
    var L = 1;
    var need = 120;
    var acc = 0;
    while (xp >= acc + need && L < 99) { acc += need; L++; need = Math.round(need * 1.35); }
    return { lv: L, title: TITLES[Math.min(L - 1, TITLES.length - 1)], cur: xp - acc, need: need };
  }

  // 依頭像 emoji 取得「【領域】完整圈層名稱」標籤
  function getCurrentAvatarLabel(emoji) {
    if (!emoji) { return '—'; }
    var found = null;
    Object.keys(CIRCLES_CONFIG).forEach(function(key) {
      var circle = CIRCLES_CONFIG[key];
      if (circle && circle.emoji === emoji) {
        found = circle;
      }
    });
    if (found) {
      return '【' + CIRCLES_CONFIG.CATEGORY_NAMES[found.category] + '】' + found.name;
    }
    return emoji;
  }

  /* ---------------- ① 頂部導覽列：🎮 我的主控台 膠囊 ---------------- */
  function pillHost() {
    /* 主站：導覽列右側工具區；專欄頁：.nav */
    var a = document.querySelector('nav .max-w-7xl .flex.flex-wrap.items-center.gap-2');
    if (a) { return { host: a, mode: 'index' }; }
    var b = document.querySelector('#butterflyHost') || null;
    if (b) { return { host: b, mode: 'index' }; }
    var c = document.querySelector('.nav');
    if (c) { return { host: c, mode: 'post' }; }
    return null;
  }

  function injectPill() {
    var loc = pillHost();
    if (!loc) { return; }
    if (document.getElementById('cbHubPill')) { return; }
    var d = load();
    var lv = levelOf(d.xp);
    var b = document.createElement(loc.mode === 'post' ? 'a' : 'button');
    b.id = 'cbHubPill';
    b.className = 'cb-hub-pill';
    b.setAttribute('data-cb-hub', 'open');
    b.innerHTML = '<span class="cb-hub-ico">🎮</span><span class="cb-hub-tx">我的主控台</span>'
      + '<span class="cb-hub-lv">Lv.' + lv.lv + '</span>';
    b.title = 'Lv.' + lv.lv + ' ' + lv.title + ' ・零名額本機存檔';
    if (loc.mode === 'post') { b.href = 'javascript:void(0)'; }
    loc.host.appendChild(b);
    document.body.classList.add('cb-hub-has-pill');
  }

  /* ---------------- ② 專欄頁：⭐ 收藏進我的口袋 ---------------- */
  function syncPocketButtons() {
    var d = load();
    var has = {};
    d.pocket.forEach(function (x) { has[x.id] = 1; });
    var btns = document.querySelectorAll('[data-cb-pocket]');
    for (var i = 0; i < btns.length; i++) {
      var id = btns[i].getAttribute('data-cb-pocket');
      var on = !!has[id];
      btns[i].classList.toggle('cb-pocket-on', on);
      btns[i].innerHTML = on ? '✅ 已收進口袋' : '⭐ 收藏進我的口袋主控台';
    }
  }

  function pageMeta(el) {
    var id = el.getAttribute('data-cb-pocket') || (location.pathname.split('/').pop() || 'index');
    var title = el.getAttribute('data-cb-title')
      || (document.querySelector('h1') ? document.querySelector('h1').textContent.trim() : document.title);
    var cname = el.getAttribute('data-cb-cname')
      || (document.querySelector('meta[name="cb-circle-name"]') ? document.querySelector('meta[name="cb-circle-name"]').content : '台中實測指南');
    var color = el.getAttribute('data-cb-color') || '#f97316';
    return { id: id, title: title, cname: cname, color: color, url: location.href, at: Date.now() };
  }

  function onPocketClick(el) {
    var meta = pageMeta(el);
    var d = load();
    var before = d.pocket.length;
    d.pocket = d.pocket.filter(function (x) { return x.id !== meta.id; });
    if (d.pocket.length === before) {
      d.pocket.unshift(meta);
      d.xp += 25;
      toast('⭐ 已收進口袋！' + '<b>+' + 25 + ' 探索經驗</b>');
    } else {
      toast('已從口袋移除');
    }
    save(d);
    syncPocketButtons();
    injectPill();
    refreshPill();
  }

  function refreshPill() {
    var p = document.getElementById('cbHubPill');
    if (!p) { return; }
    var d = load(), lv = levelOf(d.xp);
    var tx = p.querySelector('.cb-hub-tx');
    var lvEl = p.querySelector('.cb-hub-lv');
    if (tx) { tx.textContent = d.nick ? d.nick : '我的主控台'; }
    if (lvEl) { lvEl.textContent = 'Lv.' + lv.lv; }
    p.title = 'Lv.' + lv.lv + ' ' + lv.title + ' ・口袋 ' + d.pocket.length + ' 篇';
  }

  /* ---------------- ③ HUD 樣式 ---------------- */
  // 36 圈層專屬頭像（與 circles_config.js 同步，直接遍歷 CIRCLES_CONFIG）
  var CIRCLE_AVATARS = {};
  var CIRCLE_SHORT_NAMES = {};
  Object.keys(CIRCLES_CONFIG).forEach(function(key) {
    var circle = CIRCLES_CONFIG[key];
    if (circle && circle.code && circle.emoji) {
      CIRCLE_AVATARS[circle.code] = circle.emoji;
      // 4 字短名：取前 4 個字元
      CIRCLE_SHORT_NAMES[circle.code] = (circle.name || '').slice(0, 4);
    }
  });
  var AVATARS = Object.values(CIRCLE_AVATARS);

  function injectCSS() {
    if (document.getElementById('cbHubStyle')) { return; }
    var css = ''
      /* 膠囊 */
      + '.cb-hub-pill{display:inline-flex;align-items:center;gap:6px;cursor:pointer;text-decoration:none;'
      + 'border:1px solid rgba(56,189,248,.55);border-radius:999px;padding:7px 13px;font-size:.85rem;font-weight:800;'
      + 'color:#e0f2fe;background:linear-gradient(140deg,rgba(14,165,233,.30),rgba(168,85,247,.26));'
      + 'box-shadow:0 0 0 1px rgba(255,255,255,.06) inset,0 6px 18px rgba(14,165,233,.30);'
      + 'animation:cbHubPulse 3.2s ease-in-out infinite;font-family:inherit;white-space:nowrap;}'
      + '.cb-hub-pill:hover{background:linear-gradient(140deg,rgba(14,165,233,.46),rgba(168,85,247,.40));}'
      + '.cb-hub-pill .cb-hub-lv{background:rgba(5,6,8,.55);border-radius:999px;padding:2px 8px;font-size:.72rem;color:#7dd3fc;}'
      + '@keyframes cbHubPulse{0%,100%{box-shadow:0 0 0 1px rgba(255,255,255,.06) inset,0 6px 18px rgba(14,165,233,.26);}'
      + '50%{box-shadow:0 0 0 1px rgba(255,255,255,.10) inset,0 6px 26px rgba(168,85,247,.42);}}'
      /* 專欄頁口袋鈕 */
      + '.cb-pocket-btn{display:block;width:100%;margin:0 0 18px;padding:14px 18px;cursor:pointer;'
      + 'border-radius:14px;font-size:.96rem;font-weight:800;font-family:inherit;'
      + 'border:1px solid rgba(249,115,22,.55);color:#ffe4c7;'
      + 'background:linear-gradient(140deg,rgba(249,115,22,.24),rgba(236,72,153,.16));'
      + 'box-shadow:0 10px 26px rgba(0,0,0,.42);transition:transform .14s ease,background .2s ease;}'
      + '.cb-pocket-btn:hover{transform:translateY(-2px);background:linear-gradient(140deg,rgba(249,115,22,.38),rgba(236,72,153,.28));}'
      + '.cb-pocket-btn.cb-pocket-on{border-color:rgba(16,185,129,.65);color:#bbf7d0;'
      + 'background:linear-gradient(140deg,rgba(16,185,129,.26),rgba(5,150,105,.18));}'
      /* 遮罩 → 整頁大視窗（Full-Page View，1080px 雜誌版心）
         ★ 2026-12-10 依創辦人指示：取消原本置中 560px 小彈窗限制，
           改為鋪滿主畫面的寬幅整頁視窗、左右多欄網格、頂部「← 返回討論牆」。 */
      + '#cbHubMask{position:fixed;inset:0;z-index:2147483000;display:block;overflow-y:auto;'
      + 'background:#050608;'
      + 'opacity:0;pointer-events:none;transition:opacity .2s ease;}'
      + '#cbHubMask.cb-on{opacity:1;pointer-events:auto;}'
      /* HUD 面板：整頁寬幅（1080px 雜誌版心），非彈窗 */
      + '#cbHubBox{width:100%;min-height:100vh;display:flex;flex-direction:column;'
      + 'background:radial-gradient(1200px 600px at 50% -10%,#141a26 0%,#0b0c10 55%,#050608 100%);color:#e5e7eb;'
      + 'border:0;box-shadow:none;transform:translateY(10px);transition:transform .22s ease;}'
      + '#cbHubMask.cb-on #cbHubBox{transform:none;}'
      + '.cb-hub-scan{height:3px;flex:0 0 3px;background:linear-gradient(90deg,#22d3ee,#a855f7,#f97316,#22d3ee);'
      + 'background-size:300% 100%;animation:cbHubScan 4s linear infinite;}'
      + '@keyframes cbHubScan{0%{background-position:0% 0;}100%{background-position:300% 0;}}'
      /* 1080 雜誌版心容器 */
      + '.cb-hub-inner{width:100%;max-width:1080px;margin:0 auto;padding:0 22px;}'
      + '.cb-hub-topbar{position:sticky;top:0;z-index:5;background:rgba(8,10,15,.86);'
      + '-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border-bottom:1px solid rgba(255,255,255,.10);}'
      + '.cb-hub-topbar .cb-hub-inner{display:flex;align-items:center;gap:12px;padding:14px 22px;}'
      + '.cb-hub-back{display:inline-flex;align-items:center;gap:7px;cursor:pointer;text-decoration:none;'
      + 'border:1px solid rgba(56,189,248,.55);border-radius:999px;padding:9px 16px;font-size:.86rem;font-weight:800;'
      + 'color:#e0f2fe;background:linear-gradient(140deg,rgba(14,165,233,.28),rgba(168,85,247,.24));font-family:inherit;white-space:nowrap;}'
      + '.cb-hub-back:hover{background:linear-gradient(140deg,rgba(14,165,233,.46),rgba(168,85,247,.40));}'
      + '.cb-hub-title{font-size:1.02rem;font-weight:900;color:#f8fafc;letter-spacing:.02em;}'
      + '.cb-hub-title small{display:block;font-size:.7rem;font-weight:600;color:#8b95a5;letter-spacing:0;}'
      /* 角色 HUD 卡（橫幅） */
      + '.cb-hub-hero{display:flex;flex-wrap:wrap;align-items:center;gap:18px;margin:22px 0 4px;padding:20px 22px;border-radius:18px;'
      + 'background:linear-gradient(150deg,rgba(56,189,248,.14),rgba(168,85,247,.10));border:1px solid rgba(56,189,248,.32);'
      + 'box-shadow:0 0 0 1px rgba(168,85,247,.16) inset,0 18px 48px rgba(0,0,0,.5);}'
      + '.cb-hub-av{width:78px;height:78px;flex:0 0 78px;border-radius:20px;display:flex;align-items:center;justify-content:center;'
      + 'font-size:2.6rem;background:linear-gradient(150deg,rgba(56,189,248,.26),rgba(168,85,247,.24));'
      + 'border:1px solid rgba(56,189,248,.45);box-shadow:0 0 26px rgba(56,189,248,.28);}'
      + '.cb-hub-meta{flex:1 1 240px;min-width:0;}'
      + '.cb-hub-nm{font-size:1.5rem;font-weight:900;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}'
      + '.cb-hub-ti{font-size:.9rem;color:#7dd3fc;font-weight:800;margin-top:3px;}'
      + '.cb-hub-bdg{font-size:.8rem;color:#fcd34d;margin-top:5px;font-weight:700;}'
      + '.cb-hub-xwrap{flex:1 1 100%;}'
      + '.cb-hub-xw{margin:0;height:11px;border-radius:999px;background:rgba(255,255,255,.09);overflow:hidden;}'
      + '.cb-hub-xp{height:100%;width:0;border-radius:999px;background:linear-gradient(90deg,#22d3ee,#a855f7);'
      + 'box-shadow:0 0 14px rgba(56,189,248,.6);transition:width .45s ease;}'
      + '.cb-hub-xl{margin:7px 0 0;font-size:.76rem;color:#94a3b8;display:flex;justify-content:space-between;gap:10px;}'
      /* 分頁列（整頁版：靠左、寬膠囊） */
      + '.cb-hub-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:20px 0 14px;}'
      + '.cb-hub-tab{cursor:pointer;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);'
      + 'color:#cbd5e1;border-radius:999px;padding:10px 18px;font-size:.86rem;font-weight:800;font-family:inherit;}'
      + '.cb-hub-tab.on{color:#e0f2fe;border-color:rgba(56,189,248,.6);background:linear-gradient(140deg,rgba(56,189,248,.24),rgba(168,85,247,.20));}'
      + '.cb-hub-body{flex:1;padding-bottom:60px;}'
      + '.cb-hub-sec{font-size:.76rem;font-weight:800;color:#94a3b8;letter-spacing:.06em;margin:0 0 12px;}'
      /* 多欄網格（口袋 / 頭像） */
      + '.cb-hub-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px;}'
      + '.cb-hub-item{display:flex;flex-direction:column;gap:8px;padding:16px 16px 14px;border-radius:15px;'
      + 'background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.10);border-left:4px solid var(--c,#f97316);}'
      + '.cb-hub-item .t a{color:#f1f5f9;font-weight:800;font-size:1rem;text-decoration:none;display:block;line-height:1.5;}'
      + '.cb-hub-item .t a:hover{color:#fdba74;text-decoration:underline;}'
      + '.cb-hub-item .c{font-size:.78rem;color:#9ca3af;margin-top:4px;}'
      + '.cb-hub-item .x{align-self:flex-start;cursor:pointer;border:1px solid rgba(239,68,68,.4);background:rgba(239,68,68,.14);'
      + 'color:#fca5a5;border-radius:9px;padding:6px 12px;font-size:.75rem;font-weight:800;font-family:inherit;white-space:nowrap;}'
      /* 角色分頁：兩欄（頭像 / 暱稱＋徽章＋經驗） */
      + '.cb-hub-2col{display:grid;grid-template-columns:1fr;gap:18px;}'
      + '@media (min-width:900px){.cb-hub-2col{grid-template-columns:1.15fr .85fr;}}'
      + '.cb-hub-panel{padding:18px;border-radius:16px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.10);}'
      + '.cb-hub-avs{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;}'
      + '@media (max-width:1200px){.cb-hub-avs{grid-template-columns:repeat(4,1fr);}}'
      + '@media (max-width:800px){.cb-hub-avs{grid-template-columns:repeat(3,1fr);}}'
      + '@media (max-width:500px){.cb-hub-avs{grid-template-columns:repeat(2,1fr);}}'
      + '.cb-hub-av-hint{display:flex;align-items:center;gap:8px;margin:0 0 12px;padding:10px 14px;border-radius:10px;'
      + 'background:rgba(56,189,248,.12);border:1px solid rgba(56,189,248,.35);color:#e0f2fe;font-size:.82rem;font-weight:700;}'
      + '.cb-hub-av-hint .cat{color:#22d3ee;}'
      + '.cb-hub-av-hint .name{color:#fde68a;}'
      + '.cb-hub-avc{cursor:pointer;aspect-ratio:1;border-radius:13px;display:flex;flex-direction:column;align-items:center;justify-content:center;'
      + 'font-size:1.5rem;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);padding:8px 4px;}'
      + '.cb-hub-avc .cb-hub-av-name{font-size:.7rem;color:#cbd5e1;margin-top:3px;white-space:nowrap;overflow:visible;max-width:none;line-height:1.2;}'
      + '.cb-hub-avc.on{border-color:rgba(56,189,248,.75);background:linear-gradient(140deg,rgba(56,189,248,.24),rgba(168,85,247,.20));'
      + 'box-shadow:0 0 18px rgba(56,189,248,.4);}'
      + '.cb-hub-in{width:100%;background:rgba(9,11,16,.85);border:1px solid rgba(255,255,255,.14);border-radius:11px;'
      + 'color:#f1f5f9;padding:12px 14px;font-size:.92rem;font-family:inherit;outline:none;}'
      + '.cb-hub-in:focus{border-color:rgba(56,189,248,.7);}'
      + '.cb-hub-bt{width:100%;cursor:pointer;margin-top:12px;border:none;border-radius:12px;padding:13px;font-size:.9rem;'
      + 'font-weight:800;font-family:inherit;color:#04121b;background:linear-gradient(135deg,#22d3ee,#a855f7);}'
      + '.cb-hub-bt.ghost{background:rgba(255,255,255,.08);color:#cbd5e1;border:1px solid rgba(255,255,255,.14);}'
      + '.cb-hub-badge-big{padding:16px;border-radius:14px;text-align:center;font-weight:800;font-size:.96rem;'
      + 'background:linear-gradient(140deg,rgba(252,211,77,.18),rgba(249,115,22,.14));border:1px solid rgba(252,211,77,.42);color:#fde68a;}'
      + '.cb-hub-note{font-size:.78rem;color:#94a3b8;line-height:1.75;margin-top:12px;}'
      + '.cb-hub-code{width:100%;height:120px;resize:vertical;background:rgba(9,11,16,.9);border:1px solid rgba(255,255,255,.14);'
      + 'border-radius:11px;color:#a5f3fc;padding:12px;font-size:.76rem;font-family:ui-monospace,Consolas,monospace;word-break:break-all;}'
      + '.cb-hub-empty{text-align:center;color:#8b95a5;font-size:.92rem;padding:44px 10px;line-height:1.9;'
      + 'border:1px dashed rgba(255,255,255,.14);border-radius:16px;}'
      /* toast */
      + '#cbHubToast{position:fixed;left:50%;bottom:26px;transform:translate(-50%,14px);z-index:2147483001;'
      + 'padding:11px 18px;border-radius:12px;font-size:.86rem;font-weight:700;color:#e5e7eb;'
      + 'background:rgba(15,17,23,.96);border:1px solid rgba(56,189,248,.45);box-shadow:0 14px 40px rgba(0,0,0,.6);'
      + 'opacity:0;pointer-events:none;transition:opacity .2s,transform .2s;}'
      + '#cbHubToast.cb-on{opacity:1;transform:translate(-50%,0);}'
      + '#cbHubToast b{color:#fcd34d;}';
    var s = document.createElement('style');
    s.id = 'cbHubStyle';
    s.textContent = css;
    document.head.appendChild(s);
  }

  function toast(html) {
    var t = document.getElementById('cbHubToast');
    if (!t) { t = document.createElement('div'); t.id = 'cbHubToast'; document.body.appendChild(t); }
    t.innerHTML = html;
    t.classList.add('cb-on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('cb-on'); }, 2100);
  }

  /* ---------------- ④ HUD 面板 ---------------- */
  var TAB = 'pocket';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function ensureHub() {
    if (document.getElementById('cbHubMask')) { return; }
    var m = document.createElement('div');
    m.id = 'cbHubMask';
    m.innerHTML = '<div id="cbHubBox" role="dialog" aria-label="我的主控台">'
      + '<div class="cb-hub-scan"></div>'
      + '<div class="cb-hub-topbar"><div class="cb-hub-inner">'
      + '<button class="cb-hub-back" data-cb-hub="close" type="button">← 返回討論牆</button>'
      + '<div class="cb-hub-title">🎮 我的主控台<small>零名額本機個人圈層主控台 · 存於這台裝置，不需登入</small></div>'
      + '</div></div>'
      + '<div class="cb-hub-inner" style="flex:1;display:flex;flex-direction:column;">'
      + '<div class="cb-hub-hero">'
      + '<div class="cb-hub-av" id="cbHubAv">🦊</div>'
      + '<div class="cb-hub-meta"><div class="cb-hub-nm" id="cbHubNm">—</div>'
      + '<div class="cb-hub-ti" id="cbHubTi">—</div>'
      + '<div class="cb-hub-bdg" id="cbHubBdg"></div></div>'
      + '<div class="cb-hub-xwrap"><div class="cb-hub-xw"><div class="cb-hub-xp" id="cbHubXp"></div></div>'
      + '<div class="cb-hub-xl"><span id="cbHubXl">—</span><span id="cbHubXr">—</span></div></div>'
      + '</div>'
      + '<div class="cb-hub-tabs">'
        + '<button class="cb-hub-tab" data-cb-tab="pocket" type="button">🎒 口袋指南庫</button>'
        + '<button class="cb-hub-tab" data-cb-tab="char" type="button">🧬 角色與圈層檔案</button>'
        + '<button class="cb-hub-tab" data-cb-tab="radar" type="button">🧭 同頻雷達圖鑑</button>'
        + '<button class="cb-hub-tab" data-cb-tab="save" type="button">🔑 存檔通行碼</button>'
        + '</div>'
      + '<div class="cb-hub-body" id="cbHubBody"></div>'
      + '</div></div>';
    document.body.appendChild(m);
  }

  function renderHub() {
    var d = load(), lv = levelOf(d.xp);
    var set = function (id, v) { var e = document.getElementById(id); if (e) { e.textContent = v; } };
    set('cbHubAv', d.avatar || '🦊');
    set('cbHubNm', d.nick);
    set('cbHubTi', 'Lv.' + lv.lv + ' ' + lv.title);
    set('cbHubBdg', d.badge ? ('本命圈層：' + d.badge) : '本命圈層：尚未測驗');
    var xp = document.getElementById('cbHubXp');
    if (xp) { xp.style.width = Math.max(4, Math.round(lv.cur / lv.need * 100)) + '%'; }
    set('cbHubXl', '探索經驗 ' + d.xp + ' XP');
    set('cbHubXr', lv.cur + ' / ' + lv.need + ' → Lv.' + (lv.lv + 1));

    var tabs = document.querySelectorAll('.cb-hub-tab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].classList.toggle('on', tabs[i].getAttribute('data-cb-tab') === TAB);
    }
    document.getElementById('cbHubBody').innerHTML = BODY[TAB]();
    if (TAB === 'char') { wireChar(); } else if (TAB === 'save') { wireSave(); } else if (TAB === 'radar') { wireRadar(); }
  }

  var BODY = {
    pocket: function () {
      var d = load();
      if (!d.pocket.length) {
        return '<div class="cb-hub-empty">🎒 口袋還是空的。<br>到任一專欄頁點 <b>「⭐ 收藏進我的口袋主控台」</b>，<br>這裡就會變成你的專屬台中實測指南庫。</div>';
      }
      return '<div class="cb-hub-sec">已收藏 ' + d.pocket.length + ' 篇・點標題直達閱讀</div>'
        + '<div class="cb-hub-grid">'
        + d.pocket.map(function (x) {
          return '<div class="cb-hub-item" style="--c:' + esc(x.color || '#f97316') + '">'
            + '<div class="t"><a href="' + esc(x.url) + '">' + esc(x.title) + '</a>'
            + '<div class="c">' + esc(x.cname || '台中實測指南') + '</div></div>'
            + '<button class="x" data-cb-drop="' + esc(x.id) + '" type="button">🗑 移除</button></div>';
        }).join('')
        + '</div>'
        + '<div class="cb-hub-note">口袋清單 100% 存在你這台裝置的瀏覽器裡，不需要登入、不佔 Supabase 名額。</div>';
    },
    char: function () {
      var d = load();
      // 建立 36 圈層頭像網格，直接遍歷 CIRCLES_CONFIG
      var avatarHtml = '';
      var categories = ['PET', 'TECH', 'SPORT', 'FAMILY', 'FOOD', 'LIFE'];
      categories.forEach(function(cat) {
        var circles = CIRCLES_CONFIG.getByCategory(cat);
        Object.keys(circles).forEach(function(key) {
          var circle = circles[key];
          var emoji = circle.emoji;
          // 使用完整名稱，不截斷（修復 "AI 創作"、"3C 評測" 等 4 字名稱被切斷）
          var shortName = CIRCLE_SHORT_NAMES[circle.code] || circle.name;
          var isSelected = d.avatar === emoji;
          avatarHtml += '<div class="cb-hub-avc' + (isSelected ? ' on' : '') + '" data-cb-av="' + esc(emoji) + '" title="' + esc(cat + '｜' + circle.name) + '">'
            + esc(emoji)
            + '<span class="cb-hub-av-name">' + esc(shortName) + '</span></div>';
        });
      });

      return '<div class="cb-hub-2col">'
        + '<div class="cb-hub-panel">'
        + '<div class="cb-hub-sec">挑一個代表你的生活圈頭像</div>'
        + '<div class="cb-hub-av-hint"><span class="cat">目前代表圈層：</span><span class="name" id="cbHubAvHintName">' + esc(getCurrentAvatarLabel(d.avatar)) + '</span></div>'
        + '<div class="cb-hub-avs">' + avatarHtml + '</div>'
        + '<div class="cb-hub-sec" style="margin-top:18px;">顯示暱稱</div>'
        + '<input class="cb-hub-in" id="cbHubNickIn" maxlength="16" value="' + esc(d.nick) + '" placeholder="輸入你的暱稱">'
        + '<button class="cb-hub-bt" id="cbHubNickSave" type="button">儲存暱稱</button></div>'
        + '<div class="cb-hub-panel"><div class="cb-hub-sec">本命生活圈徽章（來自 10 秒靈魂測驗）</div>'
        + '<div class="cb-hub-badge-big">' + esc(d.badge || '尚未測驗 — 回首頁做「10 秒靈魂測驗」即可獲得') + '</div>'
        + '<div class="cb-hub-sec" style="margin-top:18px;">探索經驗條</div>'
        + '<div class="cb-hub-note">目前 <b>' + d.xp + ' XP</b>。收藏專欄 <b>+25</b>、完成靈魂測驗 <b>+100</b>、'
        + '開啟主控台查看 <b>+5</b>（每日一次）。等級完全本機計算，永不外洩。</div></div>'
        + '</div>';
    },
    radar: function () {
      var d = load();
      var radar = [];
      try { radar = JSON.parse(localStorage.getItem('cb_resonance_radar_v1') || '[]'); } catch (e) { radar = []; }
      
      // 統計已點亮的圈層（去重）
      var circleSet = new Set();
      radar.forEach(function(r) { if (r.circleCode) { circleSet.add(r.circleCode); } });
      
      if (!radar.length) {
        return '<div class="cb-hub-empty">🧭 雷達圖鑑是空的。<br>在討論牆看到聊得來的同好，點擊 <b>「✨ 同頻收藏」</b>，<br>這裡就會變成你的專屬同頻夥伴名冊！</div>';
      }
      
      var circleLabelMap = {};
      try {
        if (typeof CIRCLES_CONFIG !== 'undefined') {
          Object.keys(CIRCLES_CONFIG).forEach(function(key) {
            var circle = CIRCLES_CONFIG[key];
            if (circle && circle.code && circle.name) {
              circleLabelMap[circle.code] = circle.emoji + ' ' + circle.name;
            }
          });
        }
      } catch (e) {}
      
      return '<div class="cb-hub-sec">已收藏 <b>' + radar.length + '</b> 位同頻夥伴・已點亮 <b>' + circleSet.size + '</b> 個生活圈雷達</div>'
        + '<div class="cb-hub-grid">'
        + radar.map(function (r) {
          var circleName = circleLabelMap[r.circleCode] || r.circleCode || '未知圈層';
          var cityName = r.cityCode ? (function(c) {
            var map = { taichung: '台中', taipei: '台北', kaohsiung: '高雄', tainan: '台南', taoyuan: '桃園', newtaipei: '新北', hsinchu: '新竹' };
            return map[c] || c;
          })(r.cityCode) : '未知城市';
          var timeStr = r.at ? new Date(r.at).toLocaleDateString('zh-TW', {month:'short', day:'numeric', hour:'2-digit', minute:'2-digit'}) : '未知時間';
          return '<div class="cb-hub-item" style="--c:' + (r.color || '#a855f7') + '">'
            + '<div class="t"><b>' + esc(r.authorName || '匿名圈友') + '</b></div>'
            + '<div class="c">' + circleName + ' · ' + cityName + '</div>'
            + '<div class="c" style="font-size:.7rem;color:#9ca3af;">收藏於 ' + timeStr + '</div>'
            + '<div style="display:flex;gap:8px;margin-top:10px;">'
            + '<button class="cb-hub-bt" style="flex:1;background:linear-gradient(135deg,#a855f7,#ec4899);" onclick="window.open(\'https://taichung-ai-dev.github.io/taichung-dating-mvp/?circle=' + esc(r.circleCode || '') + '&city=' + esc(r.cityCode || '') + '\', \'_blank\')" type="button">👉 去 CircleMatch 認識同頻夥伴</button>'
            + '<button class="cb-hub-bt ghost" onclick="removeResonance(\'' + esc(r.postId) + '\')" type="button">🗑 移除</button>'
            + '</div></div>';
        }).join('')
        + '</div>'
        + '<div class="cb-hub-note">同頻雷達 100% 存在你這台裝置的瀏覽器裡，不需登入、不佔 Supabase 名額、不發任何通知給對方。</div>';
    },
    save: function () {
      return '<div class="cb-hub-2col">'
        + '<div class="cb-hub-panel"><div class="cb-hub-sec">① 複製存檔通行碼</div>'
        + '<textarea class="cb-hub-code" id="cbHubCodeOut" readonly></textarea>'
        + '<button class="cb-hub-bt" id="cbHubCopy" type="button">📋 一鍵複製通行碼</button>'
        + '<div class="cb-hub-note">通行碼是你整份存檔（暱稱／頭像／圈層徽章／經驗／口袋清單）的 Base64 編碼，'
        + '不含任何帳號或密碼。</div></div>'
        + '<div class="cb-hub-panel"><div class="cb-hub-sec">② 貼上通行碼還原存檔（換手機 100% 繼承）</div>'
        + '<textarea class="cb-hub-code" id="cbHubCodeIn" placeholder="把通行碼貼在這裡…"></textarea>'
        + '<button class="cb-hub-bt" id="cbHubRestore" type="button">🔓 還原我的主控台</button>'
        + '<button class="cb-hub-bt ghost" id="cbHubWipe" type="button">🧹 清空本機存檔（重新開始）</button>'
        + '<div class="cb-hub-note">貼到新裝置即可完整繼承進度，不需要註冊、不佔任何名額。</div></div>'
        + '</div>';
    }
  };

  function encode(d) {
    var slim = { v: 1, nick: d.nick, avatar: d.avatar, badge: d.badge, xp: d.xp, pocket: d.pocket };
    var j = JSON.stringify(slim);
    try {
      return btoa(unescape(encodeURIComponent(j)));
    } catch (e) {
      try { return btoa(j); } catch (e2) { return ''; }
    }
  }
  function decode(code) {
    var j = '';
    try { j = decodeURIComponent(escape(atob(code))); }
    catch (e) { try { j = atob(code); } catch (e2) { return null; } }
    try { return JSON.parse(j); } catch (e) { return null; }
  }

  function wireChar() {
    var d = load();
    var avs = document.querySelectorAll('[data-cb-av]');
    for (var i = 0; i < avs.length; i++) {
      avs[i].onclick = function () {
        d.avatar = this.getAttribute('data-cb-av');
        save(d); renderHub(); refreshPill();
        // 更新動態提示條
        var hint = document.getElementById('cbHubAvHintName');
        if (hint) { hint.textContent = getCurrentAvatarLabel(d.avatar); }
        toast('已套用新頭像 ' + d.avatar);
      };
    }
    var b = document.getElementById('cbHubNickSave');
    if (b) {
      b.onclick = function () {
        var v = (document.getElementById('cbHubNickIn').value || '').trim();
        if (!v) { toast('暱稱不能留空'); return; }
        d.nick = v.slice(0, 16); save(d); renderHub(); refreshPill();
        toast('暱稱已更新為 <b>' + esc(d.nick) + '</b>');
      };
    }
  }

  function wireSave() {
    var out = document.getElementById('cbHubCodeOut');
    if (out) { out.value = encode(load()); }
    var cp = document.getElementById('cbHubCopy');
    if (cp) {
      cp.onclick = function () {
        var v = encode(load());
        var done = function () { toast('📋 通行碼已複製，貼到新手機即可完整繼承'); };
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(v).then(done, function () { fallbackCopy(v, done); });
          } else { fallbackCopy(v, done); }
        } catch (e) { fallbackCopy(v, done); }
      };
    }
    var rs = document.getElementById('cbHubRestore');
    if (rs) {
      rs.onclick = function () {
        var raw = (document.getElementById('cbHubCodeIn').value || '').trim();
        if (!raw) { toast('請先貼上通行碼'); return; }
        var o = decode(raw.replace(/\s+/g, ''));
        if (!o || typeof o !== 'object') { toast('❌ 通行碼格式不正確'); return; }
        var d = load();
        if (typeof o.nick === 'string' && o.nick) { d.nick = o.nick.slice(0, 16); }
        if (typeof o.avatar === 'string' && o.avatar) { d.avatar = o.avatar; }
        if (typeof o.badge === 'string') { d.badge = o.badge; }
        if (isFinite(Number(o.xp))) { d.xp = Math.max(0, parseInt(o.xp, 10) || 0); }
        if (Array.isArray(o.pocket)) { d.pocket = o.pocket.slice(0, 200); }
        save(d); renderHub(); refreshPill(); syncPocketButtons();
        toast('✅ 存檔已還原！口袋 <b>' + d.pocket.length + '</b> 篇・' + d.xp + ' XP');
      };
    }
    var wp = document.getElementById('cbHubWipe');
    if (wp) {
      wp.onclick = function () {
        if (!window.confirm('確定清空本機主控台存檔？此動作無法復原。')) { return; }
        try { localStorage.removeItem(KEY); } catch (e) {}
        renderHub(); refreshPill(); syncPocketButtons();
        toast('已清空，重新開始');
      };
    }
    }

    /* ✨ 雷達圖鑑：綁定移除按鈕 */
    function wireRadar() {
    document.querySelectorAll('[onclick^="removeResonance"]').forEach(function(btn) {
      btn.onclick = function() {
        var postId = this.getAttribute('onclick').match(/removeResonance\('([^']+)'/)[1];
        removeResonance(postId);
      };
    });
    }

    /* ✨ 移除同頻收藏 */
    function removeResonance(postId) {
    var arr = [];
    try { arr = JSON.parse(localStorage.getItem('cb_resonance_radar_v1') || '[]'); } catch(e) {}
    arr = arr.filter(function(x) { return x.postId !== postId; });
    try { localStorage.setItem('cb_resonance_radar_v1', JSON.stringify(arr)); } catch(e) {}
    renderHub();
    toast('已從雷達圖鑑移除');
    }

    function fallbackCopy(v, done) {
    try {
      var ta = document.createElement('textarea');
      ta.value = v; ta.style.position = 'fixed'; ta.style.left = '-9999px';
      document.body.appendChild(ta); ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      done();
    } catch (e) { toast('請手動選取上方通行碼複製'); }
  }

  /* 開啟：每日首次 +5 XP */
  function bumpVisit() {
    var d = load();
    var today = new Date().toISOString().slice(0, 10);
    if (d.lastVisit !== today) { d.lastVisit = today; d.xp += 5; save(d); }
  }

  /* ---------------- ⑤ 事件委派（單一入口，零 inline） ---------------- */
  document.addEventListener('click', function (e) {
    var t = e.target;
    /* 口袋鈕 */
    var pk = t.closest ? t.closest('[data-cb-pocket]') : null;
    if (pk) { e.preventDefault(); onPocketClick(pk); return; }
    /* 膠囊 */
    var hp = t.closest ? t.closest('[data-cb-hub="open"]') : null;
    if (hp) { e.preventDefault(); open(); return; }
    /* 關閉（整頁版：不再「點空白處即關閉」——整頁背景就是空白，會誤關） */
    if (t.closest && t.closest('[data-cb-hub="close"]')) { close(); return; }
    /* 分頁切換 */
    var tb = t.closest ? t.closest('[data-cb-tab]') : null;
    if (tb) { TAB = tb.getAttribute('data-cb-tab'); renderHub(); return; }
    /* 口袋移除 */
    var dr = t.closest ? t.closest('[data-cb-drop]') : null;
    if (dr) {
      var d = load();
      d.pocket = d.pocket.filter(function (x) { return x.id !== dr.getAttribute('data-cb-drop'); });
      save(d); renderHub(); refreshPill(); syncPocketButtons();
      toast('已從口袋移除');
      return;
    }
  }, true);

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { close(); }
  });

  function open() {
    ensureHub(); bumpVisit(); renderHub(); injectPill(); refreshPill();
    document.getElementById('cbHubMask').classList.add('cb-on');
    try { document.body.style.overflow = 'hidden'; } catch (e) {}   /* 整頁視窗自行捲動，鎖住底層頁面 */
  }
  function close() {
    var m = document.getElementById('cbHubMask');
    if (m) { m.classList.remove('cb-on'); m.scrollTop = 0; }
    try { document.body.style.overflow = ''; } catch (e) {}
  }

  /* ---------------- ⑥ 對外 API ---------------- */
  window.CBHub = {
    KEY: KEY,
    data: load,
    save: save,
    level: function () { return levelOf(load().xp); },
    xp: function (n) { var d = load(); d.xp = Math.max(0, d.xp + (parseInt(n, 10) || 0)); save(d); refreshPill(); return d.xp; },
    pocketAdd: function (o) {
      var d = load();
      d.pocket = d.pocket.filter(function (x) { return x.id !== (o && o.id); });
      d.pocket.unshift(o || {});
      save(d); syncPocketButtons(); refreshPill(); return d.pocket.length;
    },
    pocketRemove: function (id) {
      var d = load();
      d.pocket = d.pocket.filter(function (x) { return x.id !== id; });
      save(d); syncPocketButtons(); refreshPill(); return d.pocket.length;
    },
    pocketHas: function (id) {
      var d = load();
      return d.pocket.some(function (x) { return x.id === id; });
    },
    setBadge: function (b) { var d = load(); if (b && d.badge !== b) { d.badge = b; d.xp += 100; save(d); refreshPill(); } return load().badge; },
    open: open,
    close: close,
    refresh: function () { injectPill(); refreshPill(); syncPocketButtons(); }
  };

  /* ---------------- ⑦ 啟動（持續維持） ---------------- */
  function boot() {
    injectCSS();
    injectPill();
    refreshPill();
    syncPocketButtons();
    setInterval(function () {
      injectPill();
      refreshPill();
      syncPocketButtons();
    }, 1800);
    /* 若 soul_quiz.js 有算出本命圈層，自動徽章化（純本機讀取，互不干涉） */
    try {
      var q = localStorage.getItem('cb_quiz_result') || localStorage.getItem('soul_quiz_result');
      if (q) {
        var o = JSON.parse(q);
        var name = o && (o.circleName || o.circle || o.name);
        if (name) { window.CBHub.setBadge(String(name).slice(0, 40)); }
      }
    } catch (e) {}
  }

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', boot); } else { boot(); }
})();
