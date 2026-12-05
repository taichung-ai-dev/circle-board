/* ==========================================================================
   circleboard_v2.js  —  圈圈板品牌升級與缺陷修復
   v20261205_1   （數發部長）
   --------------------------------------------------------------------------
   1) 統一全站品牌視覺為「深色毛玻璃 Dark Mode」（與交友主站一致）
   2) 首頁頂部「3 秒看懂大招牌」＋ 導流交友主站漸層按鈕
   3) 修復未登入點「只看我的圈層」一片空白的缺陷 → 改顯示登入引導卡
   ※ 鐵律：嚴禁干涉 OAuth 登入與網址列 token；本檔不觸及任何驗證流程。
   ========================================================================== */
(function () {
  'use strict';

  var MAIN_SITE = 'https://taichung-ai-dev.github.io/taichung-dating-mvp/';
  var LOGIN_BTN_ID = 'cbV2GuestArea';

  /* ---------------- 1) 深色毛玻璃主題 ---------------- */
  function injectStyles() {
    if (document.getElementById('cbV2Style')) { return; }
    var css = ''
      /* 底色：深邃暗黑 + 頂部微光 */
      + 'html,body{background:#050608 !important;color:#e5e7eb !important;}'
      + 'body{background:radial-gradient(1200px 600px at 50% -10%,#1b2030 0%,#0b0c10 55%,#050608 100%) fixed !important;}'
      /* 導覽列 */
      + 'nav.bg-white{background:rgba(15,17,23,.92) !important;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);'
      + 'border-bottom:1px solid rgba(255,255,255,.10) !important;box-shadow:0 6px 24px rgba(0,0,0,.5) !important;}'
      + '.text-sky-700{color:#fb923c !important;}'
      /* 卡片：半透明微光邊框 */
      + '.card,.bg-white{background:linear-gradient(160deg,rgba(30,32,42,.92),rgba(18,19,26,.95)) !important;'
      + 'border:1px solid rgba(255,255,255,.10) !important;box-shadow:0 12px 32px rgba(0,0,0,.45) !important;color:#e5e7eb !important;}'
      + '.bg-slate-50,.bg-slate-100,.bg-slate-200{background:rgba(255,255,255,.045) !important;}'
      + '.border,.border-slate-200,.border-slate-100{border-color:rgba(255,255,255,.12) !important;}'
      /* 文字 */
      + '.text-slate-800,.text-gray-800,.text-black{color:#f1f5f9 !important;}'
      + '.text-slate-700,.text-gray-700{color:#d1d5db !important;}'
      + '.text-slate-600,.text-gray-600{color:#cbd5e1 !important;}'
      + '.text-slate-500,.text-gray-500{color:#9ca3af !important;}'
      + '.text-slate-400,.text-gray-400{color:#8b95a5 !important;}'
      /* 表單與按鈕 */
      + '.sel,select,input,textarea{background:#0b0e14 !important;color:#e5e7eb !important;border:1px solid rgba(255,255,255,.16) !important;}'
      + '.sel option,select option{background:#12141b !important;color:#e5e7eb !important;}'
      + 'input::placeholder,textarea::placeholder{color:#6b7280 !important;}'
      + '.btn-ghost{background:rgba(255,255,255,.06) !important;color:#cbd5e1 !important;border:1px solid rgba(255,255,255,.14) !important;}'
      + '.btn-primary{background:linear-gradient(135deg,#f97316,#ec4899) !important;border:none !important;}'
      + '.vote-btn,button[onclick^="openDm"]{background:rgba(255,255,255,.06) !important;color:#e5e7eb !important;border:1px solid rgba(255,255,255,.18) !important;}'
      + '.vote-btn:hover,button[onclick^="openDm"]:hover{background:rgba(255,255,255,.13) !important;}'
      /* 標籤 chips：深色半透明版 */
      + '.chip{background:rgba(255,255,255,.08) !important;color:#cbd5e1 !important;}'
      + '.chip-qa{background:rgba(59,130,246,.18) !important;color:#93c5fd !important;}'
      + '.chip-market{background:rgba(16,185,129,.18) !important;color:#6ee7b7 !important;}'
      + '.chip-ai{background:rgba(168,85,247,.20) !important;color:#d8b4fe !important;}'
      + '.chip-meetup{background:rgba(245,158,11,.20) !important;color:#fcd34d !important;}'
      + '.chip-circle{background:rgba(16,185,129,.16) !important;color:#6ee7b7 !important;}'
      /* 留言 / 警告 / 燈箱 / 私訊面板 */
      + '.comment{background:rgba(255,255,255,.04) !important;border-left:3px solid rgba(255,255,255,.16) !important;color:#cbd5e1 !important;}'
      + '.warn,.tg-warn,.fraud-banner{background:rgba(239,68,68,.12) !important;border-color:rgba(239,68,68,.35) !important;color:#fca5a5 !important;}'
      + '.dm-panel{background:linear-gradient(160deg,rgba(30,32,42,.98),rgba(18,19,26,.99)) !important;color:#e5e7eb !important;border:1px solid rgba(255,255,255,.12) !important;}'
      + '.dm-other{background:rgba(255,255,255,.08) !important;color:#e5e7eb !important;}'
      + '.gal-slide{background:#20232e !important;}'
      + '.ad-banner{background:linear-gradient(135deg,#111423,#232838) !important;border:1px solid rgba(255,255,255,.10) !important;}'
      /* 大招牌 Banner */
      + '.text-center.mb-6 p,[data-i18n="heroSub"]{margin-bottom:16px !important;line-height:1.5 !important;display:block !important;}'
      + '.ai-hero{margin-top:0 !important;}'
      + '.cb-v2-banner{background:linear-gradient(135deg,#f97316 0%,#ec4899 100%);border-radius:18px;padding:24px 20px;margin-bottom:18px;'
      + 'color:#fff;box-shadow:0 16px 40px rgba(236,72,153,.30);text-align:center;}'
      + '.cb-v2-banner h2{margin:0 0 8px;font-size:1.5rem;font-weight:800;line-height:1.3;}'
      + '.cb-v2-banner p{margin:0 0 16px;font-size:.92rem;opacity:.95;line-height:1.6;}'
      + '.cb-v2-cta{display:inline-block;background:#0b0c10;color:#fff !important;font-weight:800;text-decoration:none;'
      + 'padding:14px 22px;border-radius:999px;font-size:.92rem;box-shadow:0 8px 22px rgba(0,0,0,.4);}'
      + '.cb-v2-cta:hover{opacity:.92;}'
      /* 未登入引導卡 */
      + '.cb-v2-guide{background:linear-gradient(160deg,rgba(30,32,42,.94),rgba(18,19,26,.96)) !important;'
      + 'border:1px solid rgba(255,255,255,.12) !important;border-radius:16px;padding:28px 18px;text-align:center;'
      + 'color:#e5e7eb !important;font-size:.98rem;line-height:1.7;}'
      + '.cb-v2-guide-btn{margin-top:16px;background:linear-gradient(135deg,#f97316,#ec4899);color:#fff;border:none;'
      + 'border-radius:999px;padding:13px 24px;font-weight:800;cursor:pointer;font-size:.9rem;}'
      + '.cb-v2-guide-btn:hover{opacity:.92;}';
    var st = document.createElement('style'); st.id = 'cbV2Style'; st.textContent = css;
    document.head.appendChild(st);
  }

  /* ---------------- 2) 3 秒看懂大招牌 + 導流主站 ---------------- */
  function buildBanner() {
    if (document.getElementById('cbV2Banner')) { return; }
    var main = document.querySelector('main');
    if (!main) { return; }
    var b = document.createElement('div');
    b.id = 'cbV2Banner';
    b.className = 'cb-v2-banner';
    b.innerHTML =
      '<h2>找到懂你生活節奏的人</h2>' +
      '<p>36 個生活圈的私房情報與同好交流站</p>' +
      '<a class="cb-v2-cta" href="' + MAIN_SITE + '">🔥 加入同圈層認識朋友（前往圈圈 CircleMatch 主站 →）</a>';
    main.insertBefore(b, main.firstChild);
  }

  /* ---------------- 3) 修復未登入「只看我的圈層」空白 ---------------- */
  function isLoggedIn() {
    try { return !!(window.currentUser && window.currentUser.id); } catch (e) { return false; }
  }
  function showMyCircleGuide() {
    var list = document.getElementById('postList');
    var allBtn = document.getElementById('viewAllBtn');
    var myBtn = document.getElementById('viewMyBtn');
    if (list) {
      list.classList.remove('hidden');
      list.innerHTML =
        '<div class="cb-v2-guide">🔒 登入後即可專屬篩選你所屬生活圈層的私房貼文' +
        '<br><button type="button" class="cb-v2-guide-btn" onclick="onGoogleLogin()">立即使用 Google 登入</button></div>';
    }
    if (allBtn) { allBtn.classList.remove('hidden'); }
    if (myBtn) { myBtn.classList.add('hidden'); }
  }
  function wrapSetView() {
    if (typeof window.setView !== 'function' || window.setView.__cbV2) { return; }
    var _set = window.setView;
    var w = function (view) {
      if (view === 'my' && !isLoggedIn()) { showMyCircleGuide(); return; }
      return _set.apply(this, arguments);
    };
    w.__cbV2 = true;
    window.setView = w;
  }

  /* ---------------- 啟動 ---------------- */
  function boot() {
    injectStyles();
    buildBanner();
    wrapSetView();
    /* 保險：若登入狀態稍後才載入，仍保持正確（不做任何 token/OAuth 操作） */
    setInterval(function () {
      try {
        if (document.getElementById('viewAllBtn') && document.getElementById('viewMyBtn')) {
          var list = document.getElementById('postList');
          /* 若目前顯示的是我的圈層引導卡，而使用者已登入，則清掉引導卡讓其可正常使用 */
          if (isLoggedIn() && list && list.querySelector('.cb-v2-guide')) { list.innerHTML = ''; }
        }
      } catch (e) {}
    }, 2000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
