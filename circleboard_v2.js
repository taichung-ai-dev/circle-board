/* ==========================================================================
   circleboard_v2.js  —  圈圈板品牌升級與缺陷修復
   v20261215_7   （數發部長）
   ----------------------------------------------------------------------
   1) 統一全站品牌視覺為「深色毛玻璃 Dark Mode」（與交友主站一致）
   2) 首頁頂部「3 秒看懂大招牌」＋ 導流交友主站漸層按鈕
   3) 修復未登入點「只看我的圈層」一片空白的缺陷 → 改顯示登入引導卡
   4) 新增「城市 × 36 圈層」雙維度動態頻道（?city=xxx&circle=yyy），首頁頂部城市列下方增加橫向可滑動的「36 圈層篩選膠囊列」
   5) 文章區、討論牆、發文框預設圈層自動 100% 對齊當前選擇的城市與圈層
   6) 載入 circles_config.js 統一 36 圈層總字典
   7) 新增台南市（tainan）城市支援，3 篇首發指南上線
   8) 新增桃園市（taoyuan）城市支援，3 篇首發指南上線
   9) 新增新北市（newtaipei）城市支援，3 篇首發指南上線
   10) 城市導航列改為動態讀取 posts_manifest.json，六都全部亮燈，響應式 flex-wrap 自動換行
   11) 六大直轄市專屬地標建築 SVG 向量小圖示（16×16px, stroke=currentColor，跟隨按鈕高亮自動變色）
   12) 總架構師陸奇精準手寫極簡幾何建築 SVG 替換，去除 Emoji，橫向並排樣式修正
   13) 恢復「🌆 城市」標題、強制精緻彩色圓角膠囊橫排、各城專屬建築主題色、選中高亮發光
   14) 修正台北 101 為真正倒梯形竹節（上寬下窄 `_/\\_` 斗笠狀），其餘五都維持精準幾何
   15) 修復 getCityEmoji 缺失導致 ReferenceError、全 6 都建築 SVG 子元素補 fill="none"、台中歌劇院與高雄蜂巢中心重繪
   16) 高雄建築 SVG 依白底實景照校準：緊密立體蜂巢六角高塔 ＋ 右側斜向幾何海音館
   17) 新增新竹市（hsinchu）城市支援：首發急診指南上線、竹塹城迎曦門雙層城樓剪影 SVG、主題色琥珀金
   18) 新竹迎曦門 SVG 依實景正面照校準：高聳城台＋水平女兒牆橫帶＋大圓拱門＋重簷雙層飛簷
   ※ 鐵律：嚴禁干涉 OAuth 登入與網址列 token；本檔不觸及任何驗證流程。
   ========================================================================== */
(function () {
  'use strict';

  var MAIN_SITE = 'https://taichung-ai-dev.github.io/taichung-dating-mvp/';
  var LOGIN_BTN_ID = 'cbV2GuestArea';

  /* 目前選中的圈層 → 交友站 URL；無圈層時才用裸主站 */
  window.cbCircleHref = function () {
    var el = document.getElementById('circleSelect');
    var c = el && el.value ? el.value : '';
    return MAIN_SITE + (c ? '?c=' + encodeURIComponent(c) : '');
  };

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
      /* ★ C-1 四類型本體視覺分流（2026-12-09）：4px 類型色左側邊條 ＋ 極淡同色底襯（rgba .04）。
         置於此處（在 .card 之後）並提高 specificity 為 .card.xxx，確保勝過上方 .card 的 !important。
         底色採「雙層 background-image」：上層為 4% 淡色、下層沿用原深色面板 → 保留質感僅微染色。 */
      + '.card.cb-t-qa{background-image:linear-gradient(rgba(59,130,246,.04),rgba(59,130,246,.04)),linear-gradient(160deg,rgba(30,32,42,.92),rgba(18,19,26,.95)) !important;border-left:4px solid #3b82f6 !important;}'
      + '.card.cb-t-market{background-image:linear-gradient(rgba(16,185,129,.04),rgba(16,185,129,.04)),linear-gradient(160deg,rgba(30,32,42,.92),rgba(18,19,26,.95)) !important;border-left:4px solid #10b981 !important;}'
      + '.card.cb-t-ai{background-image:linear-gradient(rgba(168,85,247,.04),rgba(168,85,247,.04)),linear-gradient(160deg,rgba(30,32,42,.92),rgba(18,19,26,.95)) !important;border-left:4px solid #a855f7 !important;}'
      + '.card.cb-t-meetup{background-image:linear-gradient(rgba(245,158,11,.04),rgba(245,158,11,.04)),linear-gradient(160deg,rgba(30,32,42,.92),rgba(18,19,26,.95)) !important;border-left:4px solid #f59e0b !important;}'
      + '.card.cb-t-media{background-image:linear-gradient(rgba(14,165,233,.04),rgba(14,165,233,.04)),linear-gradient(160deg,rgba(30,32,42,.92),rgba(18,19,26,.95)) !important;border-left:4px solid #0ea5e9 !important;}'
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
      + '.chip-media{background:rgba(14,165,233,.18) !important;color:#7dd3fc !important;}'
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
      + '.vote-btn:hover,button[onclick^="openDm"]:hover{background:rgba(255,255,255,.13) !important;}'
      /* ✨ 同頻收藏按鈕 */
      + '.cb-resonance-btn{background:rgba(168,85,247,.12) !important;color:#e9d5ff !important;border:1px solid rgba(168,85,247,.35) !important;}'
      + '.cb-resonance-btn:hover{background:rgba(168,85,247,.24) !important;}'
      + '.cb-resonance-btn.cb-on{background:linear-gradient(135deg,#ec4899,#a855f7) !important;color:#fff !important;border-color:transparent !important;}'
      + '.cb-resonance-btn.cb-on::before{content:"💖 ";}';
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
      '<a class="cb-v2-cta" href="' + window.cbCircleHref() + '">🔥 加入同圈層認識朋友（前往圈圈 CircleMatch 主站 →）</a>';
    main.insertBefore(b, main.firstChild);
    syncBannerCta();
  }

  function syncBannerCta() {
    var a = document.querySelector('.cb-v2-cta');
    if (a) { a.setAttribute('href', window.cbCircleHref()); }
  }

  function watchCircleSelect() {
    var el = document.getElementById('circleSelect');
    if (!el) { return; }
    syncBannerCta();
    el.addEventListener('change', syncBannerCta);
    el.addEventListener('input', syncBannerCta);
    /* 頁面其他地方以程式方式改圈層時，onFilterChange 會被包一層再同步 */
    if (typeof window.onFilterChange === 'function' && !window.onFilterChange.__cbBannerSync) {
      var _of = window.onFilterChange;
      var wrapped = function () {
        var r = _of.apply(this, arguments);
        syncBannerCta();
        return r;
      };
      wrapped.__cbBannerSync = true;
      window.onFilterChange = wrapped;
    }
  }

  /* ---------------- 3) 修復未登入「只看我的圈層」空白 ---------------- */
  function isLoggedIn() {
    try { if (typeof currentUser !== 'undefined' && currentUser && currentUser.id) { return true; } } catch (e) {}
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
    watchCircleSelect();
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

/* ==========================================================================
   circleboard_v2.js — 追加：9 語系介面即時翻譯引擎（i18n9）
   （2026-12-05，數發部長；v20261205_4）
   - 擴充左上「介面語言」選單為 9 國語系（依國家優先序）
   - 切換即時翻譯：暖橘大招牌、紫色 AI 展示基地、篩選器提示、發文框
   - 記住選擇於 localStorage('cb_lang')；右側國家選單加 📍 以區分「篩選國家貼文」
   ※ 不觸及 OAuth / 網址列 token。
   ========================================================================== */
(function () {
  'use strict';

  var LANGS = [
    ['zh-TW', '繁體中文'],
    ['ja', '日本語'],
    ['en', 'English'],
    ['ko', '한국어'],
    ['vi', 'Tiếng Việt'],
    ['th', 'ภาษาไทย'],
    ['id', 'Bahasa Indonesia'],
    ['fil', 'Filipino'],
    ['hi', 'हिन्दी']
  ];

  var I18N9 = {
    'zh-TW': { login:'Google 登入', heroTitle:'全球分圈生活佈告欄', heroSub:'同城純面交・專業問答・AI 創作・揪團，零商業垃圾廣告', postNew:'發布新貼文',
      bannerTitle:'找到懂你生活節奏的人', bannerSub:'36 個生活圈的私房情報與同好交流站', bannerCta:'🔥 加入同圈層認識朋友（前往圈圈 CircleMatch 主站 →）',
      aiTitle:'🎨 AI 創作無偏見展示基地', aiSub:'歡迎分享 AI 畫作、Suno 歌曲、AI 開發的小網站與提示詞（Prompt）交流', aiBtn:'✨ 發表我的 AI 作品',
      fRegion:'全台灣', fDomain:'全部領域', fCircle:'全部圈層', fType:'全部類型', summaryPrefix:'篩選：',
      phTitle:'標題', phContent:'內容（AI 作品可附提示詞）', btnPublish:'發布' },
    'ja': { login:'Google ログイン', heroTitle:'世界のサークル生活掲示板', heroSub:'同城手渡し・専門Q&A・AI創作・オフ会、迷惑広告ゼロ', postNew:'新規投稿',
      bannerTitle:'あなたの生活リズムを理解してくれる人を見つけよう', bannerSub:'36の生活サークルの裏情報と仲間の交流ステーション', bannerCta:'🔥 同サークルの友達を作る（CircleMatch 本サイトへ →）',
      aiTitle:'🎨 AI創作 偏見なし展示基地', aiSub:'AIアート、Suno楽曲、AI製サイト、プロンプトの交流を歓迎', aiBtn:'✨ 私のAI作品を発表',
      fRegion:'全地域', fDomain:'全分野', fCircle:'全サークル', fType:'全タイプ', summaryPrefix:'絞り込み：',
      phTitle:'タイトル', phContent:'内容（AI作品はプロンプトも）', btnPublish:'投稿' },
    'en': { login:'Google Sign-in', heroTitle:'Global Circle Life Boards', heroSub:'Local meetups · Q&A · AI showcases · group-ups, zero spam ads', postNew:'New Post',
      bannerTitle:'Find someone who gets your rhythm of life', bannerSub:'Insider tips & fellow members across 36 lifestyle circles', bannerCta:'🔥 Meet people in your circle (go to CircleMatch →)',
      aiTitle:'🎨 AI Creators Showcase (bias-free)', aiSub:'Share AI art, Suno songs, AI-built sites and prompts', aiBtn:'✨ Publish my AI work',
      fRegion:'All regions', fDomain:'All fields', fCircle:'All circles', fType:'All types', summaryPrefix:'Filter: ',
      phTitle:'Title', phContent:'Content (add prompt for AI works)', btnPublish:'Publish' },
    'ko': { login:'Google 로그인', heroTitle:'글로벌 관심사 생활 게시판', heroSub:'동네 직거래・전문 Q&A・AI 창작・모임, 광고 없는 게시판', postNew:'새 글 작성',
      bannerTitle:'당신의 생활 리듬을 이해하는 사람 찾기', bannerSub:'36개 생활 서클의 정보와 동호인 교류 스테이션', bannerCta:'🔥 같은 서클 친구 만들기 (CircleMatch 본사이트 →)',
      aiTitle:'🎨 AI 창작 무편견 전시 기지', aiSub:'AI 그림, Suno 음악, AI 웹사이트, 프롬프트 교류 환영', aiBtn:'✨ 내 AI 작품 게시',
      fRegion:'전체 지역', fDomain:'전체 분야', fCircle:'전체 서클', fType:'전체 유형', summaryPrefix:'필터: ',
      phTitle:'제목', phContent:'내용 (AI 작품은 프롬프트 포함)', btnPublish:'게시' },
    'vi': { login:'Đăng nhập Google', heroTitle:'Bảng tin nhóm sống toàn cầu', heroSub:'Giao dịch trực tiếp・Q&A chuyên môn・Sáng tạo AI・Gặp nhóm, không quảng cáo rác', postNew:'Đăng bài mới',
      bannerTitle:'Tìm người hiểu nhịp sống của bạn', bannerSub:'Thông tin & giao lưu cùng người trong 36 nhóm sở thích', bannerCta:'🔥 Kết bạn cùng nhóm (đến CircleMatch →)',
      aiTitle:'🎨 Khu trưng bày sáng tạo AI', aiSub:'Chia sẻ tranh AI, nhạc Suno, web do AI tạo và prompt', aiBtn:'✨ Đăng tác phẩm AI của tôi',
      fRegion:'Tất cả khu vực', fDomain:'Tất cả lĩnh vực', fCircle:'Tất cả nhóm', fType:'Tất cả loại', summaryPrefix:'Lọc: ',
      phTitle:'Tiêu đề', phContent:'Nội dung (kèm prompt nếu là tác phẩm AI)', btnPublish:'Đăng' },
    'th': { login:'เข้าสู่ระบบ Google', heroTitle:'กระดานชีวิตกลุ่มทั่วโลก', heroSub:'ซื้อขายเจอกัน・ถามตอบ専門・สร้างสรรค์ AI・รวมกลุ่ม ไม่มีโฆษณาขยะ', postNew:'โพสต์ใหม่',
      bannerTitle:'พบคนที่เข้าใจจังหวะชีวิตของคุณ', bannerSub:'ข้อมูลและเพื่อนใน 36 กลุ่มไลฟ์สไตล์', bannerCta:'🔥 หาเพื่อนกลุ่มเดียวกัน (ไปที่ CircleMatch →)',
      aiTitle:'🎨 แหล่งจัดแสดงงานสร้างสรรค์ AI', aiSub:'แชร์ภาพ AI เพลง Suno เว็บที่ AI สร้าง และพรอมต์', aiBtn:'✨ เผยแพร่งาน AI ของฉัน',
      fRegion:'ทุกพื้นที่', fDomain:'ทุกสาขา', fCircle:'ทุกกลุ่ม', fType:'ทุกประเภท', summaryPrefix:'ตัวกรอง: ',
      phTitle:'หัวข้อ', phContent:'เนื้อหา (งาน AI ใส่พรอมต์ได้)', btnPublish:'โพสต์' },
    'id': { login:'Masuk Google', heroTitle:'Papan Kehidupan Lingkar Global', heroSub:'Transaksi COD・Tanya-jawab profesional・Karya AI・Kopdar, tanpa iklan sampah', postNew:'Posting Baru',
      bannerTitle:'Temukan orang yang paham irama hidupmu', bannerSub:'Info & teman dari 36 lingkar gaya hidup', bannerCta:'🔥 Kenalan di lingkar yang sama (ke CircleMatch →)',
      aiTitle:'🎨 Galeri Karya AI tanpa bias', aiSub:'Bagikan seni AI, lagu Suno, situs buatan AI, dan prompt', aiBtn:'✨ Publikasikan karya AI saya',
      fRegion:'Semua wilayah', fDomain:'Semua bidang', fCircle:'Semua lingkar', fType:'Semua jenis', summaryPrefix:'Filter: ',
      phTitle:'Judul', phContent:'Isi (sertakan prompt untuk karya AI)', btnPublish:'Terbitkan' },
    'fil': { login:'Mag-sign in sa Google', heroTitle:'Pandaigdigang Board ng Buhay Circle', heroSub:'COD meetup・Propesyonal na Q&A・AI showcase・Group-up, walang spam', postNew:'Bagong Post',
      bannerTitle:'Maghanap ng taong nakakaintindi sa ritmo ng buhay mo', bannerSub:'Info at kapwa miyembro sa 36 na circle ng lifestyle', bannerCta:'🔥 Makipagkaibigan sa parehong circle (pumunta sa CircleMatch →)',
      aiTitle:'🎨 Showcase ng AI Creation (walang bias)', aiSub:'Ibahagi ang AI art, Suno kanta, AI-built sites at prompts', aiBtn:'✨ I-publish ang AI work ko',
      fRegion:'Lahat ng rehiyon', fDomain:'Lahat ng larangan', fCircle:'Lahat ng circle', fType:'Lahat ng uri', summaryPrefix:'Filter: ',
      phTitle:'Pamagat', phContent:'Nilalaman (ilagay ang prompt para sa AI works)', btnPublish:'I-publish' },
    'hi': { login:'Google साइन-इन', heroTitle:'वैश्विक सर्कल जीवन बोर्ड', heroSub:'लोकल मीटअप・प्रो Q&A・AI क्रिएशन・ग्रुप, शून्य स्पैम विज्ञापन', postNew:'नई पोस्ट',
      bannerTitle:'ऐसा व्यक्ति खोजें जो आपकी जीवन-लय समझे', bannerSub:'36 जीवन-शैली सर्कल्स की जानकारी और साथियों का संगम', bannerCta:'🔥 अपने सर्कल में दोस्त बनाएं (CircleMatch पर जाएं →)',
      aiTitle:'🎨 AI रचना निष्पक्ष प्रदर्शनी', aiSub:'AI कला, Suno गाने, AI-निर्मित साइट और प्रॉम्प्ट साझा करें', aiBtn:'✨ मेरा AI कार्य प्रकाशित करें',
      fRegion:'सभी क्षेत्र', fDomain:'सभी श्रेणियाँ', fCircle:'सभी सर्कल', fType:'सभी प्रकार', summaryPrefix:'फ़िल्टर: ',
      phTitle:'शीर्षक', phContent:'सामग्री (AI कार्य हेतु प्रॉम्प्ट जोड़ें)', btnPublish:'प्रकाशित करें' }
  };

  function setText(sel, txt) { var e = document.querySelector(sel); if (e && txt != null) { e.textContent = txt; } }
  function curLang() { var ls = document.getElementById('langSelect'); return (ls && ls.value) ? ls.value : 'zh-TW'; }
  function dict(l) { return I18N9[l] || I18N9['zh-TW']; }

  function relabelFilters(d) {
    var r = document.getElementById('regionSelect'); if (r && r.options[0]) { r.options[0].textContent = d.fRegion; }
    var dm = document.getElementById('domainSelect'); if (dm && dm.options[0]) { dm.options[0].textContent = d.fDomain; }
    var ci = document.getElementById('circleSelect'); if (ci && ci.options[0]) { ci.options[0].textContent = d.fCircle; }
    var ty = document.getElementById('typeSelect'); if (ty && ty.options[0]) { ty.options[0].textContent = d.fType; }
    var fs = document.getElementById('filterSummary');
    if (fs) {
      fs.textContent = fs.textContent
        .replace(/篩選：|Filter:|Lọc:|絞り込み：|필터: |ตัวกรอง: |फ़िल्टर: /g, d.summaryPrefix)
        .replace(/全部圈層|All circles|Tất cả nhóm|全サークル|전체 서클|ทุกกลุ่ม|Semua lingkar|Lahat ng circle|सभी सर्कल/g, d.fCircle)
        .replace(/全部類型|All types|Tất cả loại|全タイプ|전체 유형|ทุกประเภท|Semua jenis|Lahat ng uri|सभी प्रकार/g, d.fType)
        .replace(/全台灣|All regions|Tất cả khu vực|全地域|전체 지역|ทุกพื้นที่|Semua wilayah|Lahat ng rehiyon|सभी क्षेत्र/g, d.fRegion);
    }
  }

  function applyTranslations(l) {
    l = I18N9[l] ? l : 'zh-TW';
    var d = dict(l);
    try { document.documentElement.lang = l; } catch (e) {}
    try { localStorage.setItem('cb_lang', l); } catch (e) {}
    /* (a) 併入站方 I18N，讓 [data-i18n] 元素（標題/副標/登入/發布新貼文）同步 */
    try {
      if (typeof I18N !== 'undefined' && I18N) {
        I18N[l] = Object.assign({}, I18N[l] || {}, { login: d.login, heroTitle: d.heroTitle, heroSub: d.heroSub, postNew: d.postNew });
        if (typeof applyI18n === 'function') { applyI18n(); }
      }
    } catch (e) {}
    /* (b) 暖橘大招牌 */
    setText('.cb-v2-banner h2', d.bannerTitle);
    setText('.cb-v2-banner p', d.bannerSub);
    var cta = document.querySelector('.cb-v2-cta'); if (cta) { cta.textContent = d.bannerCta; }
    /* (c) 紫色 AI 展示基地 */
    var ai = document.querySelector('.ai-hero');
    if (ai) { var h = ai.querySelector('h2'); if (h) { h.textContent = d.aiTitle; } var p = ai.querySelector('p'); if (p) { p.textContent = d.aiSub; } }
    var aiBtn = document.getElementById('aiPublishBtn'); if (aiBtn) { aiBtn.textContent = d.aiBtn; }
    /* (d) 篩選器 */
    relabelFilters(d);
    /* (e) 發文框 */
    var ti = document.getElementById('postTitle'); if (ti) { ti.placeholder = d.phTitle; }
    var co = document.getElementById('postContent'); if (co) { co.placeholder = d.phContent; }
    var pb = document.querySelector('#composeBox button[onclick="submitPost()"]'); if (pb) { pb.textContent = d.btnPublish; }
  }

  function buildLangSelect() {
    var ls = document.getElementById('langSelect'); if (!ls) { return; }
    ls.innerHTML = LANGS.map(function (x) { return '<option value="' + x[0] + '">' + x[1] + '</option>'; }).join('');
  }

  function addCountryPin() {
    var cs = document.getElementById('countrySelect');
    if (cs && cs.parentNode && !document.getElementById('cbV2Pin')) {
      var sp = document.createElement('span'); sp.id = 'cbV2Pin'; sp.textContent = '📍'; sp.style.fontSize = '1rem';
      cs.parentNode.insertBefore(sp, cs);
    }
  }

  function wrapFns() {
    ['renderRegions', 'renderDomainFilter', 'onDomainFilterChange', 'updateSummary'].forEach(function (fn) {
      var f = window[fn];
      if (typeof f === 'function' && !f.__cbI18n) {
        var w = function () { var r = f.apply(this, arguments); try { relabelFilters(dict(curLang())); } catch (e) {} return r; };
        w.__cbI18n = true; window[fn] = w;
      }
    });
    if (typeof window.onLangChange === 'function' && !window.onLangChange.__cbI18n) {
      var _ol = window.onLangChange;
      var w2 = function () { var r = _ol.apply(this, arguments); try { applyTranslations(curLang()); } catch (e) {} return r; };
      w2.__cbI18n = true; window.onLangChange = w2;
    }
  }

  function boot() {
    buildLangSelect();
    addCountryPin();
    wrapFns();
    var ls = document.getElementById('langSelect');
    var saved = null; try { saved = localStorage.getItem('cb_lang'); } catch (e) {}
    if (ls && saved && LANGS.some(function (x) { return x[0] === saved; })) { ls.value = saved; }
    if (ls && !ls.__cbListener) { ls.__cbListener = true; ls.addEventListener('change', function () { applyTranslations(ls.value); }); }
    /* 套用（並讓站方 lexical lang 同步） */
    try { if (typeof window.onLangChange === 'function' && ls) { ls.value = ls.value || 'zh-TW'; window.onLangChange(); } } catch (e) {}
    applyTranslations(curLang());
  }

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', boot); } else { boot(); }
})();

/* ==========================================================================
   circleboard_v2.js — 追加：安全 YouTube / Shorts Click-to-Play 解析器
   (2026-12-18，數發部長)
   - 先 HTML 轉義 → 再解析 YouTube URL → 渲染縮圖卡片 → 點擊才換成 iframe
   - 支援 youtube.com/watch?v=, youtu.be/, youtube.com/shorts/, m.youtube.com/watch?v=
   - 嚴格驗證 11 位 videoId: ^[a-zA-Z0-9_-]{11}$
   - 每則貼文/留言最多渲染第 1 支有效影片
   - 使用 youtube-nocookie.com 零 Cookie 嵌入
   ========================================================================== */
(function () {
  'use strict';

  // 共用 HTML 轉義（優先用全域 window.esc，否則自備）
  function safeEsc(s) {
    if (typeof window.esc === 'function') { return window.esc(s); }
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  }

  // 嚴格 URL 解析：支援 youtube.com/watch?v=, youtu.be/, shorts/, live/,
  // embed/, m.youtube.com/, music.youtube.com/, youtube-nocookie.com/embed/
  // 並驗證 11 位 [A-Za-z0-9_-]{11} video ID；回傳物件補上 vid。
  var YT_CANDIDATE_RE = /(?:https?:\/\/)?(?:www\.|m\.|music\.)?(?:youtube(?:-nocookie)?\.com|youtu\.be)\/[^\s"'<>()\[\]]+/;

  function isValidVideoId(id) {
    return /^[A-Za-z0-9_-]{11}$/.test(id);
  }

  function parseYouTubeId(raw) {
    var s = String(raw || '').trim();
    if (!s) return '';
    if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
    var re = new RegExp(YT_CANDIDATE_RE.source, 'gi');
    var m;
    while ((m = re.exec(s)) !== null) {
      var rawUrl = m[0].replace(/[),.;:!?]+$/, '');
      var url;
      try { url = new URL(rawUrl.indexOf('://') >= 0 ? rawUrl : 'https://' + rawUrl); } catch (e) { continue; }
      var host = url.hostname.toLowerCase();
      if (host === 'm.youtube.com' || host === 'music.youtube.com' || host === 'www.youtube.com') host = 'youtube.com';
      else if (host === 'm.youtube-nocookie.com' || host === 'music.youtube-nocookie.com' || host === 'www.youtube-nocookie.com') host = 'youtube-nocookie.com';
      if (host === 'youtu.be') {
        var id = url.pathname.split('/').filter(Boolean)[0] || '';
        if (isValidVideoId(id)) return id;
        continue;
      }
      if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
        var vid = '';
        if (url.pathname === '/watch') vid = url.searchParams.get('v') || '';
        else {
          var mm = url.pathname.match(/^\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})(?:\/|$)/);
          if (mm) vid = mm[1];
        }
        if (isValidVideoId(vid)) return vid;
      }
    }
    return '';
  }

  // 判斷是否為 Shorts（直式 9:16）
  function isShorts(url) {
    return /\/shorts\//i.test(String(url || ''));
  }

  // 產生縮圖 URL（hqdefault.jpg 較穩定）
  function getThumbUrl(vid) {
    return 'https://i.ytimg.com/vi/' + vid + '/hqdefault.jpg';
  }

  // 產生嵌入 iframe URL（youtube-nocookie.com，零 Cookie）
  function getEmbedUrl(vid) {
    return 'https://www.youtube-nocookie.com/embed/' + vid + '?autoplay=1&rel=0&modestbranding=1';
  }

  // 核心：解析文字，回傳 { html, hasVideo, vid }
  // - 先完整 HTML 轉義
  // - 偵測第一個有效 YouTube URL
  // - 回傳已插入預覽卡片的 HTML 字串
  window.renderSafeYouTubeEmbed = function (rawText) {
    if (!rawText || typeof rawText !== 'string') {
      return { html: '', hasVideo: false, vid: '' };
    }

    // 1. 先完整 HTML 轉義（防 XSS）
    var escaped = safeEsc(rawText);

    // 2. 解析第一個有效 YouTube videoId（URL 嚴格解析 + 11 位驗證）
    var vid = parseYouTubeId(rawText);
    if (!vid) {
      return { html: escaped, hasVideo: false, vid: '' };
    }

    var isShort = isShorts(rawText);
    var thumbUrl = getThumbUrl(vid);
    var embedUrl = getEmbedUrl(vid);
    var aspectClass = isShort ? 'yt-short' : 'yt-standard';

    // 3. 組裝 Click-to-Play 預覽卡片 HTML
    //    - 使用 data-yt-vid 儲存 videoId，點擊時動態替換為 iframe
    //    - 縮圖加 loading="lazy"，iframe 也加 loading="lazy"
    var previewHtml = ''
      + '<div class="yt-preview ' + aspectClass + '" data-yt-vid="' + vid + '" role="button" tabindex="0" aria-label="播放 YouTube 影片">'
      + '  <img class="yt-thumb" src="' + thumbUrl + '" alt="YouTube 影片預覽" loading="lazy" decoding="async">'
      + '  <div class="yt-play-btn" aria-hidden="true">▶</div>'
      + '  <div class="yt-badge">' + (isShort ? 'Shorts' : 'YouTube') + '</div>'
      + '</div>';

    // 4. 只替換第一個與所選 vid 相同的 URL；其餘文字/影片保持原樣
    var re = new RegExp(YT_CANDIDATE_RE.source, 'gi');
    var replaced = false;
    var finalHtml = escaped.replace(re, function (match) {
      if (replaced) return match;
      if (parseYouTubeId(match) === vid) {
        replaced = true;
        return previewHtml;
      }
      return match;
    });

    if (!replaced) {
      // 理論上不會發生；退回只轉義的文字，避免宣稱有播放器卻沒有卡片
      return { html: escaped, hasVideo: false, vid: '' };
    }
    return { html: finalHtml, hasVideo: true, vid: vid };
  };

  // Click-to-Play 事件委派：點擊 .yt-preview 時動態替換為 iframe
  function initYouTubeClickHandler() {
    if (window.__ytClickInited) { return; }
    window.__ytClickInited = true;

    document.addEventListener('click', function (e) {
      var preview = e.target.closest('.yt-preview');
      if (!preview) { return; }
      var vid = preview.getAttribute('data-yt-vid');
      if (!vid || !isValidVideoId(vid)) { return; }

      // 替換為 iframe
      var isShort = preview.classList.contains('yt-short');
      var embedUrl = getEmbedUrl(vid);
      var iframeHtml = ''
        + '<iframe class="yt-iframe ' + (isShort ? 'yt-short' : 'yt-standard') + '"'
        + ' src="' + embedUrl + '"'
        + ' title="YouTube 影片播放器"'
        + ' allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"'
        + ' allowfullscreen'
        + ' loading="lazy"'
        + '></iframe>';
      preview.outerHTML = iframeHtml;
    }, true); // capture phase，確保優先處理

    // 鍵盤無障礙：Enter/Space 觸發播放
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') { return; }
      var preview = e.target.closest('.yt-preview');
      if (!preview) { return; }
      e.preventDefault();
      preview.click();
    }, true);
  }

  // 監聽 DOM 變化，自動綁定（SPA 路由切換、留言動態載入等）
  function observeYouTubePreviews() {
    if (window.__ytObserver) { return; }
    var observer = new MutationObserver(function (mutations) {
      mutations.forEach(function (m) {
        m.addedNodes.forEach(function (node) {
          if (node.nodeType === 1 && node.querySelectorAll) {
            if (node.querySelector('.yt-preview') || node.classList.contains('yt-preview')) {
              initYouTubeClickHandler();
            }
          }
        });
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });
    window.__ytObserver = observer;
  }

  // 樣式注入
  function injectYouTubeStyles() {
    if (document.getElementById('cbYTStyle')) { return; }
    var css = ''
      // 縮圖容器
      + '.yt-preview{position:relative;display:inline-block;max-width:480px;width:100%;border-radius:12px;overflow:hidden;background:#111318;cursor:pointer;border:1px solid rgba(255,255,255,.08);box-shadow:0 8px 24px rgba(0,0,0,.35);transition:transform .15s,border-color .15s,box-shadow .15s;}'
      + '.yt-preview:hover{transform:scale(1.01);border-color:rgba(239,68,68,.6);box-shadow:0 12px 32px rgba(239,68,68,.25);}'
      + '.yt-preview.yt-short{max-width:280px;}'
      + '.yt-preview:focus{outline:2px solid #ef4444;outline-offset:2px;}'
      // 縮圖圖片
      + '.yt-thumb{display:block;width:100%;height:auto;transition:opacity .2s;}'
      // 紅色播放按鈕（置中）
      + '.yt-play-btn{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:clamp(2.5rem,8vw,4rem);color:#fff;text-shadow:0 4px 16px rgba(0,0,0,.7);background:radial-gradient(circle at center,rgba(239,68,68,.25) 0%,transparent 70%);pointer-events:none;transition:transform .2s,opacity .2s;}'
      + '.yt-preview:hover .yt-play-btn{transform:scale(1.15);}'
      // Shorts / Standard 徽章
      + '.yt-badge{position:absolute;bottom:8px;right:8px;padding:2px 8px;font-size:.65rem;font-weight:800;color:#fff;background:rgba(0,0,0,.7);border-radius:999px;backdrop-filter:blur(4px);pointer-events:none;}'
      // 比例控制：Standard 16:9, Shorts 9:16
      + '.yt-standard .yt-thumb{aspect-ratio:16/9;object-fit:cover;}'
      + '.yt-short .yt-thumb{aspect-ratio:9/16;object-fit:cover;}'
      // iframe 同比例
      + '.yt-iframe{display:block;width:100%;border:none;border-radius:12px;background:#000;}'
      + '.yt-standard .yt-iframe{aspect-ratio:16/9;}'
      + '.yt-short .yt-iframe{aspect-ratio:9/16;min-height:320px;}';
    var st = document.createElement('style');
    st.id = 'cbYTStyle';
    st.textContent = css;
    document.head.appendChild(st);
  }

  // 初始化
  function bootYT() {
    injectYouTubeStyles();
    initYouTubeClickHandler();
    observeYouTubePreviews();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootYT);
  } else {
    bootYT();
  }
})();

/* ==========================================================================
   circleboard_v2.js — 追加：AI 作品發表彈窗（修復 #aiPublishBtn 點擊無反應）
   （2026-12-05，數發部長；v20261205_5）
   根因：原按鈕 inline onclick 呼叫未定義的 switchType('AI_SHOWCASE') → ReferenceError。
   作法：移除 inline onclick，改綁自建「✨ 發表我的 AI 作品」深色毛玻璃彈窗，
         寫入 Supabase `forum_posts`（post_type='AI_SHOWCASE'），成功後關閉並刷新列表。
   ※ 不觸及 OAuth / 網址列 token。
   ========================================================================== */
(function () {
  'use strict';
  function q(id) { return document.getElementById(id); }
  function esc(s) {
    if (typeof window.esc === 'function') { return window.esc(s); }
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  }
  function getSb() { return window.sbClient || (typeof sbClient !== 'undefined' ? sbClient : null); }
  function getU() {
    try { if (typeof currentUser !== 'undefined' && currentUser && currentUser.id) { return currentUser; } } catch (e) {}
    return window.currentUser || null;
  }
  function isLoggedIn() { var u = getU(); return !!(u && u.id); }

  function injectStyles() {
    if (document.getElementById('cbAiStyle')) { return; }
    var css = ''
      + '#cbAiModal{position:fixed;inset:0;z-index:100060;display:none;align-items:center;justify-content:center;padding:18px;'
      + 'background:rgba(5,6,8,.78);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);}'
      + '#cbAiModal.show{display:flex;}'
      + '.cb-ai-card{width:100%;max-width:430px;max-height:90vh;overflow:auto;border-radius:20px;padding:22px 18px;color:#e5e7eb;'
      + 'background:linear-gradient(160deg,rgba(30,32,42,.97),rgba(16,17,24,.98));border:1px solid rgba(255,255,255,.12);'
      + 'box-shadow:0 24px 60px rgba(0,0,0,.6);}'
      + '.cb-ai-card h3{margin:0 0 4px;font-size:1.25rem;}'
      + '.cb-ai-sub{margin:0 0 16px;font-size:.82rem;color:#9ca3af;}'
      + '.cb-ai-field{margin-bottom:12px;}'
      + '.cb-ai-field label{display:block;font-size:.78rem;color:#9ca3af;margin-bottom:6px;font-weight:700;}'
      + '.cb-ai-card input,.cb-ai-card select,.cb-ai-card textarea{width:100%;box-sizing:border-box;background:#0b0e14;color:#e5e7eb;'
      + 'border:1px solid rgba(255,255,255,.16);border-radius:11px;padding:11px 12px;font-size:.9rem;outline:none;font-family:inherit;}'
      + '.cb-ai-card textarea{min-height:92px;resize:vertical;line-height:1.6;}'
      + '.cb-ai-card input::placeholder,.cb-ai-card textarea::placeholder{color:#6b7280;}'
      + '.cb-ai-actions{display:flex;gap:10px;margin-top:8px;}'
      + '.cb-ai-actions button{flex:1;border:none;border-radius:999px;padding:13px;font-size:.92rem;font-weight:800;cursor:pointer;}'
      + '.cb-ai-cancel{background:rgba(255,255,255,.08);color:#cbd5e1;}'
      + '.cb-ai-ok{background:linear-gradient(135deg,#f97316,#ec4899);color:#fff;box-shadow:0 10px 26px rgba(236,72,153,.32);}'
      + '.cb-ai-ok:disabled{opacity:.5;cursor:not-allowed;}';
    var st = document.createElement('style'); st.id = 'cbAiStyle'; st.textContent = css;
    document.head.appendChild(st);
  }

  function ensureModal() {
    if (document.getElementById('cbAiModal')) { return; }
    var m = document.createElement('div');
    m.id = 'cbAiModal';
    m.innerHTML =
      '<div class="cb-ai-card">' +
        '<h3>✨ 發表我的 AI 作品</h3>' +
        '<p class="cb-ai-sub">分享你的 AI 創作，讓同好一起交流提示詞與靈感。</p>' +
        '<div class="cb-ai-field"><label>作品標題</label>' +
          '<input id="cbAiTitle" type="text" placeholder="例：深夜微光的城市繪本"></div>' +
        '<div class="cb-ai-field"><label>作品類型</label>' +
          '<select id="cbAiType">' +
            '<option value="AI 畫作">🎨 AI 畫作</option>' +
            '<option value="Suno 音樂">🎵 Suno 音樂</option>' +
            '<option value="AI 開發小工具">🛠️ AI 開發小工具</option>' +
          '</select></div>' +
        '<div class="cb-ai-field"><label>作品連結（Suno / GitHub / 圖片網址）</label>' +
          '<input id="cbAiLink" type="text" placeholder="https://..."></div>' +
        '<div class="cb-ai-field"><label>提示詞或創作心得</label>' +
          '<textarea id="cbAiDesc" placeholder="例：使用 Midjourney 生成，Prompt：a rainy night city ..."></textarea></div>' +
        '<div class="cb-ai-actions">' +
          '<button type="button" class="cb-ai-cancel" id="cbAiCancel">取消</button>' +
          '<button type="button" class="cb-ai-ok" id="cbAiPublish">立即發布作品</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(m);
    m.addEventListener('click', function (ev) { if (ev.target === m) { closeModal(); } });
    document.getElementById('cbAiCancel').addEventListener('click', closeModal);
    document.getElementById('cbAiPublish').addEventListener('click', publish);
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') { closeModal(); } });
  }
  function openModal() {
    ensureModal();
    var t = q('cbAiTitle'); if (t) { t.value = ''; }
    var l = q('cbAiLink'); if (l) { l.value = ''; }
    var d = q('cbAiDesc'); if (d) { d.value = ''; }
    var ty = q('cbAiType'); if (ty) { ty.value = 'AI 畫作'; }
    q('cbAiModal').classList.add('show');
    if (t && t.focus) { setTimeout(function () { try { if (t && t.focus) { t.focus(); } } catch (e) {} }, 60); }
  }
  function closeModal() { var m = q('cbAiModal'); if (m) { m.classList.remove('show'); } }

  async function publish() {
    if (!isLoggedIn()) { alert('請先使用 Google 登入再發布作品'); return; }
    var sb = getSb();
    if (!sb) { alert('系統尚未就緒，請稍後再試'); return; }
    var title = (q('cbAiTitle') ? q('cbAiTitle').value : '').trim();
    var type = q('cbAiType') ? q('cbAiType').value : 'AI 畫作';
    var link = (q('cbAiLink') ? q('cbAiLink').value : '').trim();
    var desc = (q('cbAiDesc') ? q('cbAiDesc').value : '').trim();
    if (!title) { alert('請填寫作品標題'); return; }
    if (!desc) { alert('請填寫提示詞或創作心得'); return; }
    var u = getU();
    if (!u || !u.id) { alert('請先使用 Google 登入再發布作品'); return; }
    var content = '作品類型：' + type + '\n' + desc;
    var payload = {
      author_id: u.id,
      author_name: (u.user_metadata && u.user_metadata.full_name) || (u.email ? u.email.split('@')[0] : '圈友'),
      country_code: q('countrySelect') ? q('countrySelect').value : null,
      lang_code: q('langSelect') ? q('langSelect').value : null,
      region: q('regionSelect') ? q('regionSelect').value : null,
      domain_id: (q('domainSelect') && q('domainSelect').value) || null,
      circle_code: (q('circleSelect') && q('circleSelect').value) || null,
      post_type: 'AI_SHOWCASE',
      title: title,
      content: content,
      price: null,
      image_url: (type === 'AI 畫作' && link) ? link : null,
      external_url: link || null,
      tool_name: type,
      upvotes: 0, reports: 0, is_hidden: false
    };
    var btn = q('cbAiPublish'); if (btn) { btn.disabled = true; btn.textContent = '發布中...'; }
    var r = await sb.from('forum_posts').insert(payload);
    if (btn) { btn.disabled = false; btn.textContent = '立即發布作品'; }
    if (r && r.error) { alert('發布失敗：' + r.error.message); return; }
         closeModal();
         document.dispatchEvent(new CustomEvent('cb:draft:cleared', { detail: { field: '#cbAiDesc' } }));
         if (typeof window.loadPosts === 'function') { window.loadPosts(); }
    alert('✨ 作品已發布到「AI 創作展示」！');
  }

  function bindBtn() {
    var btns = document.querySelectorAll('#aiPublishBtn, button');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (b.__cbAi) { continue; }
      var isAi = (b.id === 'aiPublishBtn') || ((b.textContent || '').indexOf('發表我的 AI 作品') !== -1);
      if (!isAi) { continue; }
      b.__cbAi = true;
      b.onclick = null;
      b.removeAttribute('onclick');
      b.addEventListener('click', function (e) { e.preventDefault(); openModal(); });
    }
  }

  function boot() { injectStyles(); bindBtn(); setInterval(bindBtn, 1500); }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', boot); } else { boot(); }
})();

/* ==========================================================================
   circleboard_v2.js — 追加：window 橋接 + 精選生活圈專欄導覽卡片
   （2026-12-05，數發部長；v20261205_7）
   ※ v20261206_1：新增第二篇文章「台中巷弄探店避坑實測表」至精選生活圈專欄（FOODIE_EXPLORE）。
   ※ v20261206_2：新增第三篇文章「台中中科下班放空與約會實測避坑表」至精選生活圈專欄（TECH_DEV）。
   ※ v20261206_3：新增第四篇文章「台中練後高蛋白餐廳與夜跑補給實測避坑表」至精選生活圈專欄（FITNESS_GYM）。
   1) 站方 const sbClient / let currentUser 為 lexical（非 window 屬性），
      導致站方 confirmCircle() 與 addon.js 讀 window.currentUser 失效。
      以 Object.defineProperty 定義 getter 動態橋接，零修改舊檔即修通。
   2) 首頁紫色 AI 區塊下方新增「📚 精選生活圈專欄」卡片，連到 posts/ 文章，
      同時增加內部連結權重。
   ※ 不觸及 OAuth / 網址列 token。
   ========================================================================== */
(function () {
  'use strict';

  /* ---- 1) 橋接 lexical currentUser / sbClient 到 window ---- */
  function bridge() {
    try {
      if (!window.__cbBridgeCU) {
        Object.defineProperty(window, 'currentUser', {
          configurable: true,
          get: function () { try { return (typeof currentUser !== 'undefined') ? currentUser : undefined; } catch (e) { return undefined; } },
          set: function () { /* 唯讀橋接：站方以 lexical currentUser 為準 */ }
        });
        window.__cbBridgeCU = true;
      }
    } catch (e) { console.warn('[bridge currentUser]', e && e.message); }
    try {
      if (!window.__cbBridgeSB) {
        Object.defineProperty(window, 'sbClient', {
          configurable: true,
          get: function () { try { return (typeof sbClient !== 'undefined') ? sbClient : undefined; } catch (e) { return undefined; } },
          set: function () {}
        });
        window.__cbBridgeSB = true;
      }
    } catch (e) { console.warn('[bridge sbClient]', e && e.message); }
  }

  /* ---- 2) 精選生活圈專欄導覽區塊（彈性網格 + 9 語系標題）---- */
  var COL_DICT = {
    'zh-TW': { head:'📚 精選生活圈專欄', sub:'一進首頁就能讀的高質感長文，深入每個生活圈的真實痛點。', read:'閱讀 →',
      t1:'深夜微光大夜班族｜台中夜班族的作息、健康與社交實用指南', d1:'睡眠分段、深夜飲食、身心照顧，到在作息時差裡找到同頻的人。',
      t2:'台中巷弄探店避坑實測表｜5 家只有懂吃的人才知道的隱藏版小店', d2:'營業時間、停車、人均、必點招牌一次看，避開踩雷的巷弄美食。',
      t3:'台中中科下班放空與約會實測避坑表｜工程師才懂的充電地圖', d3:'中科下班順路 5 家質感小店：營業時間、停車、插座／安靜度、人均、必點招牌一次看。',
      t4:'台中練後高蛋白餐廳與夜跑補給實測避坑表｜自律的人，懂得在哪裡好好吃一頓', d4:'北屯崇德、西屯福康、南屯向心路 5 家高蛋白名店：門牌、營業時間、停車、蛋白質估算與深聊環境一次看。',
      t5:'🐾 台中毛孩鏟屎官實用指南｜24H 夜間急診動物醫院 ＋ 大型犬公園實測避坑表', d5:'3 家 24H／夜間急診動物醫院 ＋ 2 座動保處認證大型犬公園：精準門牌、營業時間、收費與停車實測一次看。',
      t6:'📖 台中備考自習空間實測避坑表｜可久坐整天的圖書館自習室與 K 書中心', d6:'5 間市立圖書館自習室與 K 書中心：席數、插座、安靜度、開放時間與門牌一次看。',
      t7:'📷 台中免門票街拍夜景機位實測指南｜光影絕佳、可安心架腳架的 5 個點', d7:'中央公園抹茶湖、哈漁碼頭、審計新村、高美濕地、麗水漁港：最佳時段、腳架規範與官方來源一次看。',
      t8:'👶 台中親子室內樂園實測避坑表｜5 座親子館的門牌、時段與停車', d8:'北區、南屯、西屯、大里、中區 5 座親子館：門牌、開館時段、週一休館、年齡與預約、無障礙停車一次看。', t9:'🎵 台中獨立音樂現場與練團室實測避坑表｜5 處 Live House／練團室', d9:'Legacy Taichung、迴響、浮現、大鼻子、補給站：門牌、營業時段、售票與練團收費、音響停車一次看。', t10:'🚴 台中單車夜騎實測避坑表｜5 條經典路線的起點、長度與夜間照明', d10:'潭雅神、綠空廊道、旱溪、望高寮、中央公園環園道：起點座標、長度坡度、夜間照明與 YouBike／停車一次看。',
      t11:'🚗 台中週末好停車景點與步道實測避坑表｜5 處免費或銅板價停車、不塞車好散步秘境', d11:'大坑 6／7 號步道、鰲峰山運動公園、知高圳步道、沙鹿休閒景觀步道：門牌、開放時間、停車實測與官方來源一次看。', t12:'🧘 台中不綁年約・單次計費瑜伽與攀岩館實測表｜5 家零推銷壓力、新手友善場館', d12:'慕卡莎瑜珈、52sYoga 民權教室、恆河瑜珈、B-plus 攀岩館環中店、Dapro 室內攀岩場：門牌、計費方式與新手友善度一次看。', t13:'🎲 台中桌遊館與包廂私人影院實測避坑表｜5 家環境乾淨、冷氣夠強、適合小團破冰據點', d13:'快樂小屋梅亭店、遊麻地、勃根地大忠店、嘻憩所聚會空間、亞伯特桌遊基地：門牌、消費方式與環境設備一次看。',
      t14:'🏸 台中羽球館與網球場實測避坑表｜5 座冷氣夠強、地板好打、零推銷臨打友善場館', d14:'傳羽運動館、ALL IN 羽球運動館、北區國民運動中心、台中市國際網球中心、沙鹿區網球場：門牌、場地規格與收費一次看。', t15:'📚 台中深夜閱讀空間與安靜不限時去處實測表｜5 處夜貓族獨處充電、零吵雜好去處', d15:'墊腳石台中旗艦店、給孤獨者書店、晨熹社、潮返書店、TSUTAYA BOOKSTORE 台中店：門牌、空間性質與營業時間一次看。', t16:'🎨 台中金工陶藝與香氛手作體驗實測表｜5 間作品質感高、零尷尬冷場的約會工坊', d16:'Daz.work 金工、早木陶藝、D Zack 遇調香、昕室金工、華山窯：門牌、體驗項目與預約方式一次看。',
      t17:'🐕 台中寵物友善餐廳與毛孩聚會實測避坑表｜5 家可落地牽繩、空間寬敞、對毛孩真友善據點', d17:'Momori Café、Homecafe、森林小徑、PAT\'s KITCHEN、Bullet Burger：門牌、營業時間、寵物規定與停車一次看。', t18:'🌙 台中 24H 自助洗車場與夜貓生活補給實測表｜5 處半夜燈光明亮、高壓水柱夠力、不排隊好停據點', d18:'XMOTO 台灣大道店、XMOTO 西區公益店、Cartisans 豐原店、車聚北屯店、車多樂烏日店：門牌、設備規格與夜間照明一次看。', t19:'🤝 台中合法動物之家與在地公益志工實測指南｜5 處透明可信、週末可參與的公益助養與服務據點', d19:'南屯動物之家、后里動物之家、TUAPA 物資代收處、SAVE 協會、動保志工隊：門牌、開放參觀時段、志工服務與官方來源一次看。' },
    'ja': { head:'📚 特集・生活サークルコラム', sub:'トップからすぐ読める読み応えのある長文。各サークルのリアルな悩みに迫ります。', read:'読む →',
      t1:'深夜微光大夜勤族｜台中の夜勤者の生活リズム・健康・交流ガイド', d1:'分割睡眠・深夜の食事・心身のケア、そして時差の中での出会いまで。',
      t2:'台中路地裏グルメ探訪ガイド｜本當に美味しい人だけが知る隠れ家5軒', d2:'営業時間・駐車・予算・看板メニューを一覧で。失敗しない路地裏グルメ。',
      t3:'台中中科の仕事帰りリフレッシュ＆デート実測ガイド｜エンジニアだけが知る充電地図', d3:'中科帰りに寄れる5軒：営業時間・駐車・コンセント／静かさ・予算・看板メニューを一覧で。',
      t4:'台中トレ後ハイプロテイン＆夜ラン補給 実測ガイド｜自律する人のための一食', d4:'北屯・西屯・南屯の5軒：住所・営業時間・駐車・たんぱく質目安・落ち着ける環境を一覧で。',
      t5:'🐾 台中ペット家族実用ガイド｜24時間・夜間救急動物病院＋大型犬公園 実測ガイド', d5:'24時間／夜間救急の動物病院3軒＋動保処公認の大型犬公園2か所：住所・営業時間・料金・駐車を一覧で。',
      t6:'📖 台中 受験・自習スペース実測ガイド｜一日中座れる図書館自習室とK書中心', d6:'市立図書館の自習室とK書中心5か所：席数・コンセント・静かさ・開館時間・住所を一覧で。',
      t7:'📷 台中 無料の街撮り・夜景スポット実測ガイド｜光が美しく三脚も安心の5か所', d7:'中央公園抹茶湖・哈漁碼頭・審計新村・高美湿地・麗水漁港：ベスト時間帯・三脚規定・公式出典を一覧で。',
      t8:'👶 台中 親子インドア実測ガイド｜親子館5か所の住所・時間・駐車', d8:'北区・南屯・西屯・大里・中区の親子館5か所：住所・開館時間・月曜休館・年齢と予約・バリアフリー駐車を一覧で。', t9:'🎵 台中 インディー音楽ライブ＆練習室 実測ガイド｜ライブハウス／練習室5か所', d9:'Legacy Taichung・迴響・浮現・大鼻子・補給站：住所・営業時間・チケットと練習室料金・音響と駐車を一覧で。', t10:'🚴 台中 ナイトライド実測ガイド｜定番5ルートの起点・距離・夜間照明', d10:'潭雅神・緑空廊道・旱溪・望高寮・中央公園環園道：起点座標・距離と勾配・夜間照明・YouBike／駐車を一覧で。',
      t11:'🚗 台中 週末 駐車しやすいスポット＆歩道 実測ガイド｜無料・格安駐車の5か所、混まない散歩秘境', d11:'大坑6/7号歩道・鰲峰山運動公園・知高圳歩道・沙鹿休閒景観歩道：住所・開放時間・駐車実測と公式出典を一覧で。', t12:'🧘 台中 年契約なし・都度払い ヨガ＆クライミングジム 実測ガイド｜勧誘なし・初心者に優しい5施設', d12:'ムカサヨガ・52sYoga民権教室・ガンガーヨガ・B-plus環中店・Dapro：住所・料金体系と初心者対応を一覧で。', t13:'🎲 台中 ボードゲーム店＆個室シアター 実測ガイド｜清潔・冷房快適・少人数に最適な5店', d13:'快樂小屋梅亭店・遊麻地・勃根地大忠店・嘻憩所・亞伯特：住所・料金体系と設備を一覧で。',
      t14:'🏸 台中 バドミントン＆テニス場 実測ガイド｜冷房完備・床が良い・勧誘なしの5施設', d14:'傳羽スポーツ館、ALL IN、北区国民運動中心、台中市国際テニスセンター、沙鹿区テニスコート：住所・施設仕様・料金一覧。', t15:'📚 台中 深夜の読書空間＆静かな時間 実測ガイド｜夜型のための5スポット', d15:'墊腳石台中旗艦店、給孤獨者書店、晨熹社、潮返書店、TSUTAYA BOOKSTORE 台中店：住所・空間の性質・営業時間一覧。', t16:'🎨 台中 金工・陶芸・調香 手作り体験 実測ガイド｜作品クオリティ高・気まずさゼロの5工房', d16:'Daz.work、早木陶芸、D Zack 調香、昕室、華山窯：住所・体験内容・予約方法一覧。',
      t17:'🐕 台中ペット家族実用ガイド｜ペット可カフェ・毛玉会実測ガイド｜5軒', d17:'Momori Café、Homecafe、森林小徑、PAT\'s KITCHEN、Bullet Burger：住所・営業時間・ペットルール・駐車一覧。', t18:'🌙 台中 24時間自助洗車場＆夜型生活補給実測ガイド｜5か所', d18:'XMOTO 台灣大道店、XMOTO 西區公益店、Cartisans 豐原店、車聚北屯店、車多樂烏日店：住所・設備仕様・夜間照明一覧。', t19:'🤝 台中合法動物之家與在地公益志工実測ガイド｜5か所', d19:'南屯動物之家、后里動物之家、TUAPA 物資代収處、SAVE 協会、動保志工隊：住所・開放参観時間・志工サービス・公式出典一覧。' },
    'en': { head:'📚 Featured Circle Columns', sub:'In-depth reads you can open right from the homepage — the real pain points of each circle.', read:'Read →',
      t1:'Night Owl Circle | A Taichung night-shift guide to rhythm, health & social life', d1:'Segment sleep, late-night eating, self-care, and finding like-minded people.',
      t2:'Taichung Alley Foodie Guide | 5 hidden gems only real foodies know', d2:'Hours, parking, budget and must-order dishes at a glance — skip the duds.',
      t3:'Taichung CTSP After-Work Guide | The engineer recharge map', d3:'5 spots near the science park: hours, parking, outlets, quietness, budget and must-order dishes.',
      t4:'Taichung Post-Workout Protein & Night-Run Guide | Where disciplined people eat well', d4:'5 high-protein spots in Beitun/Xitun/Nantun: address, hours, parking, protein estimate and a chat-friendly setting.',
      t5:'🐾 Taichung Pet-Parent Guide | 24h/night emergency vets + big-dog parks', d5:'3 vets with 24h/night emergency + 2 certified big-dog parks: exact address, hours, fees and parking at a glance.',
      t6:'📖 Taichung Study-Space Guide | Library study rooms and study centres you can sit in all day', d6:'5 city-library study rooms and study centres: seat count, outlets, quietness, hours and address at a glance.',
      t7:'📷 Taichung Free Street & Night Photo Spots | 5 spots with great light and tripod-friendly rules', d7:'Central Park Matcha Lake, Huyu Wharf, Shenji New Village, Gaomei Wetland, Lishui Harbour: best hours, tripod rules and official sources.',
      t8:'👶 Taichung Indoor Parenting Guide | 5 parent-child centres: address, hours & parking', d8:'5 centres in Beitun/Nantun/Xitun/Dali/Central: address, hours, Monday closure, age & booking, accessible parking at a glance.', t9:'🎵 Taichung Indie Music & Rehearsal Guide | 5 live houses / rehearsal rooms', d9:'Legacy Taichung, SOUND, Emerge, Big Nose, Supply Station: address, hours, ticketing & rehearsal fees, sound and parking at a glance.', t10:'🚴 Taichung Night-Ride Guide | 5 classic routes: start, length & night lighting', d10:'Tanyashen, Green Corridor, Hanxi, Wanggaoliao, Central Park loop: start point, length & gradient, night lighting and YouBike/parking at a glance.',
      t11:'🚗 Taichung Weekend Easy-Parking Spots & Trails | 5 free or cheap-parking, uncrowded walks', d11:'Daken No.6/7 trails, Aofengshan Park, Zhigaozhen Trail, Shalu Trail: address, hours, parking test and official sources at a glance.', t12:'🧘 Taichung No-Contract Drop-in Yoga & Climbing Gyms | 5 no-pressure, beginner-friendly venues', d12:'Mukasa Yoga, 52sYoga, Ganga Yoga, B-plus, Dapro: address, pricing and beginner-friendliness at a glance.', t13:'🎲 Taichung Board-Game Cafes & Private Cinema Rooms | 5 clean, cool, small-group icebreaker spots', d13:'Joy House, Yaumatei, Bourgogne, See Chill Soul, Albert: address, pricing and facilities at a glance.',
      t14:'🏸 Taichung Badminton & Tennis Courts Guide | 5 air-conditioned, no-pressure venues', d14:'Chuanyu Sports Hall, ALL IN, North District Sports Center, Taichung Tennis Center, Shalu Tennis Courts: address, specs and fees at a glance.', t15:'📚 Taichung Late-Night Reading & Quiet Spots Guide | 5 places for night owls', d15:'Stepping Stone Taichung, Anathapindika Books, Asahikari, Chaofan Books, TSUTAYA BOOKSTORE: address, type and hours at a glance.', t16:'🎨 Taichung Metalwork, Pottery & Perfume Workshop Guide | 5 high-quality date studios', d16:'Daz.work, Zaomu Pottery, D Zack Perfume, Sunny Side Studio, Huashan Kiln: address, activities and booking at a glance.',
      t17:'🐕 Taichung Pet-Friendly Cafe & Meetup Guide | 5 spots for leashed pets, spacious & truly pet-friendly', d17:'Momori Café, Homecafe, Forest Path, PAT\'s KITCHEN, Bullet Burger: address, hours, pet rules and parking at a glance.', t18:'🌙 Taichung 24H Self-Service Car Wash & Night Owl Life Guide | 5 spots with bright lights, strong water pressure, no queue, easy parking', d18:'XMOTO Taiwan Blvd, XMOTO West Gongyi, Cartisans Fengyuan, CheJu Beitun, CarDuo Wuri: address, equipment specs and night lighting at a glance.', t19:'🤝 Taichung Legal Animal Shelters & Local Charity Volunteer Guide | 5 transparent, trustworthy, weekend-accessible welfare & service spots', d19:'Nantun Animal Shelter, Houli Animal Shelter, TUAPA Supply Depot, SAVE Association, Animal Protection Volunteers: address, visiting hours, volunteer services and official sources at a glance.' },
    'ko': { head:'📚 추천 생활 서클 칼럼', sub:'홈에서 바로 읽는 깊이 있는 글. 각 서클의 진짜 고민을 다룹니다.', read:'읽기 →',
      t1:'심야 미광 대야근족｜타이중 야간 근무자의 생활·건강·교류 가이드', d1:'분할수면, 심야 식사, 몸과 마음 돌봄, 그리고 시차 속 동행 찾기까지.',
      t2:'타이중 골목 맛집 탐방 가이드｜진짜 미식가만 아는 숨은 맛집 5곳', d2:'영업시간·주차·1인 예산·대표 메뉴를 한눈에. 실패 없는 골목 맛집.',
      t3:'타이중 중커 퇴근 후 힐링·데이트 실측 가이드｜엔지니어만 아는 충전 지도', d3:'중커 퇴근길 5곳: 영업시간·주차·콘센트/조용함·예산·대표 메뉴를 한눈에.',
      t4:'타이중 운동 후 고단백·야간 러닝 보급 실측 가이드｜자기관리하는 사람의 한 끼', d4:'베이툰·시툰·난툰 5곳: 주소·영업시간·주차·단백질 추정·대화하기 좋은 환경 한눈에.',
      t5:'🐾 타이중 반려가족 가이드｜24시간·야간 응급 동물병원 ＋ 대형견 공원 실측', d5:'24시간/야간 응급 동물병원 3곳 ＋ 인증 대형견 공원 2곳: 주소·영업시간·요금·주차 한눈에.',
      t6:'📖 타이중 수험·자습 공간 실측 가이드｜하루 종일 앉을 수 있는 도서관 열람실과 K서재', d6:'시립도서관 열람실·K서재 5곳: 좌석 수·콘센트·조용함·개관시간·주소 한눈에.',
      t7:'📷 타이중 무료 스냅·야경 명소 실측 가이드｜빛 좋고 삼각대도 안심인 5곳', d7:'중앙공원 말차호, 哈漁碼頭, 審計新村, 高美습지, 麗水항: 최적 시간대·삼각대 규정·공식 출처.',
      t8:'👶 타이중 실내 육아 가이드｜육아센터 5곳 주소·시간·주차', d8:'베이툰·난툰·시툰·다리·중구 육아센터 5곳: 주소·개관시간·월요일 휴관·연령과 예약·배리어프리 주차 한눈에.', t9:'🎵 타이중 인디 음악 라이브·합주실 가이드｜라이브하우스/합주실 5곳', d9:'Legacy Taichung·迴響·浮現·大鼻子·補給站: 주소·영업시간·티켓과 합주실 요금·음향과 주차 한눈에.', t10:'🚴 타이중 야간 라이딩 가이드｜대표 5루트 시작점·거리·야간 조명', d10:'탄야선·녹공랑도·한시·왕가오랴오·중앙공원 환원도: 시작점 좌표·거리와 경사·야간 조명·YouBike/주차 한눈에.',
      t11:'🚗 타이중 주말 주차 편한 명소·산책로 실측 가이드｜무료·저렴 주차 5곳, 안 붐비는 산책지', d11:'다컹 6/7호 산책로, 아오펑산 공원, 즈다오전 산책로, 사루 산책로: 주소·개방시간·주차 실측·공식 출처 한눈에.', t12:'🧘 타이중 연계약 없는 단건 요가·클라이밍 실측 가이드｜권유 부담 없는 초보 친화 5곳', d12:'무카사 요가, 52sYoga, 강가 요가, B-plus, 다프로: 주소·요금제·초보 대응 한눈에.', t13:'🎲 타이중 보드게임 카페·프라이빗 시네마 실측 가이드｜깨끗하고 냉방 좋은 소규모 모임 5곳', d13:'쾌락소옥, 유마지, 부르고뉴, 희기소, 앨버트: 주소·이용 방식·시설 한눈에.',
      t14:'🏸 타이중 배드민턴·테니스장 실측 가이드｜냉방 완비·바닥 좋은 친절한 5곳', d14:'傳羽 스포츠관, ALL IN, 북구 국민운동센터, 타이중 국제테니스센터, 사루 테니스장: 주소·시설·요금 한눈에.', t15:'📚 타이중 심야 독서·조용한 공간 실측 가이드｜야행성을 위한 5곳', d15:'墊腳石 타이중 플래그십, 給孤獨者書店, 晨熹社, 潮返書店, TSUTAYA BOOKSTORE: 주소·공간 성격·영업시간 한눈에.', t16:'🎨 타이중 금공예·도예·조향 체험 실측 가이드｜작품 퀄리티 높은 데이트 공방 5곳', d16:'Daz.work, 早木陶藝, D Zack 조향, 昕室, 華山窯: 주소·체험 항목·예약 방법 한눈에.',
      t17:'🐕 타이중 펫 프렌들리 카페·모임 실측 가이드｜낙지牽繩 가능·넓은 공간·진짜 펫 프렌들리 5곳', d17:'Momori Café、Homecafe、森林小徑、PAT\'s KITCHEN、Bullet Burger: 주소·영업시간·펫 규정·주차 한눈에.', t18:'🌙 타이중 24H 셀프 세차장·밤올빼미 생활 보급 실측표｜심야 조명 밝고·수압 강하고·대기 없는 좋은 주차 5곳', d18:'XMOTO 타이완 다오 점、XMOTO 서구 공익 점、Cartisans 펑위안 점、CheJu 베이툰 점、CarDuo 우르 점: 주소·설비 사양·야간 조명 한눈에.', t19:'🤝 타이중 합법 동물의 집·지역 공익 봉사 실측 가이드｜투명하고 신뢰할 수 있는 주말 참여 가능 공익 양육·서비스 거점 5곳', d19:'난툰 동물의 집、후리 동물의 집、TUAPA 물자 대수처、SAVE 협회、동보 자원봉사대: 주소·개방 관람 시간·자원봉사 서비스·공식 출처 한눈에.' },
    'vi': { head:'📚 Chuyên mục cộng đồng nổi bật', sub:'Bài đọc sâu mở ngay từ trang chủ — nỗi lòng thật của từng cộng đồng.', read:'Đọc →',
      t1:'Cú đêm ánh sáng đêm｜Cẩm nang nhịp sống, sức khỏe & giao tiếp cho người làm ca đêm ở Đài Trung', d1:'Ngủ phân đoạn, ăn đêm, chăm sóc thân tâm, và tìm người đồng điệu.',
      t2:'Cẩm nang khám phá quán ăn trong hẻm Đài Trung｜5 quán ẩn chỉ dân sành ăn biết', d2:'Giờ mở cửa, chỗ đỗ xe, chi phí và món tủ — xem một lần, tránh quán dở.',
      t3:'Cẩm nang tan ca & hẹn hò ở Khu KHCN Trung bộ Đài Trung｜Bản đồ sạc pin của dân kỹ thuật', d3:'5 quán gần khu công nghệ: giờ mở cửa, đỗ xe, ổ cắm/độ yên tĩnh, chi phí và món tủ.',
      t4:'Cẩm nang bổ sung protein sau tập & chạy đêm ở Đài Trung｜Bữa ăn của người kỷ luật', d4:'5 quán giàu protein ở Beitun/Xitun/Nantun: địa chỉ, giờ mở cửa, đỗ xe, ước lượng protein và không gian trò chuyện.',
      t5:'🐾 Cẩm nang chủ nuôi thú cưng Đài Trung｜Bệnh viện thú y cấp cứu 24h/ban đêm ＋ công viên chó lớn', d5:'3 bệnh viện cấp cứu 24h/ban đêm ＋ 2 công viên chó lớn được chứng nhận: địa chỉ, giờ mở cửa, phí và chỗ đỗ xe.',
      t6:'📖 Cẩm nang không gian tự học Đài Trung｜Phòng tự học thư viện & trung tâm học cả ngày', d6:'5 phòng tự học thư viện và trung tâm: số chỗ, ổ cắm, độ yên tĩnh, giờ mở cửa và địa chỉ.',
      t7:'📷 Cẩm nang điểm chụp ảnh đường phố & đêm miễn phí Đài Trung｜5 điểm sáng đẹp, an tâm dùng tripod', d7:'Hồ Matcha công viên trung tâm, bến Huyu, Shenji, đất ngập nước Gaomei, cảng Lishui: giờ đẹp, quy định tripod và nguồn chính thức.',
      t8:'👶 Cẩm nang không gian trong nhà cho bé Đài Trung｜5 nhà văn hóa thiếu nhi: địa chỉ, giờ & đỗ xe', d8:'5 trung tâm ở Beitun/Nantun/Xitun/Dali/Trung: địa chỉ, giờ mở, nghỉ thứ Hai, độ tuổi & đặt chỗ, đỗ xe không rào cản.', t9:'🎵 Cẩm nang nhạc indie & phòng tập Đài Trung｜5 live house / phòng tập', d9:'Legacy Taichung, SOUND, Emerge, Big Nose, Supply Station: địa chỉ, giờ mở, vé & phí phòng tập, âm thanh và đỗ xe.', t10:'🚴 Cẩm nang đạp đêm Đài Trung｜5 cung đường kinh điển: điểm đầu, độ dài & chiếu sáng', d10:'Tanyashen, Green Corridor, Hanxi, Wanggaoliao, vòng công viên trung tâm: điểm đầu, độ dài & dốc, chiếu sáng đêm và YouBike/đỗ xe.',
      t11:'🚗 Cẩm nang điểm dễ đỗ xe & đường đi bộ cuối tuần ở Đài Trung｜5 nơi đỗ miễn phí/rẻ, ít đông', d11:'Đường bộ hành Daken 6/7, công viên Aofengshan, đường Zhigaozhen, Shalu: địa chỉ, giờ mở, thử đỗ xe và nguồn chính thức.', t12:'🧘 Cẩm nang yoga & leo núi trả theo buổi, không hợp đồng năm｜5 chỗ thân thiện người mới', d12:'Mukasa, 52sYoga, Ganga Yoga, B-plus, Dapro: địa chỉ, cách tính phí và mức độ thân thiện người mới.', t13:'🎲 Cẩm nang quán board game & phòng chiếu riêng ở Đài Trung｜5 chỗ sạch, mát, hợp nhóm nhỏ', d13:'Joy House, Yaumatei, Bourgogne, See Chill Soul, Albert: địa chỉ, cách tính phí và tiện nghi.',
      t14:'🏸 Cẩm nang sân cầu lông & tennis Đài Trung｜5 sân máy lạnh, sàn tốt, thân thiện người mới', d14:'Chuanyu, ALL IN, Trung tâm thể thao Bắc Khu, Trung tâm tennis quốc tế, Sân tennis Shalu: địa chỉ, tiện nghi và phí.', t15:'📚 Cẩm nang không gian đọc khuya & yên tĩnh ở Đài Trung｜5 chỗ cho người thức khuya', d15:'Stepping Stone, Anathapindika, Asahikari, Chaofan, TSUTAYA BOOKSTORE: địa chỉ, loại không gian và giờ mở cửa.', t16:'🎨 Cẩm nang workshop kim khí, gốm & nước hoa Đài Trung｜5 xưởng chất lượng cao cho buổi hẹn', d16:'Daz.work, Zaomu, D Zack, Sunny Side Studio, Huashan: địa chỉ, hoạt động và cách đặt chỗ.',
      t17:'🐕 Cẩm nang quán pet-friendly & tụ hội bạn nuôi Đài Trung｜5 quán cho thả dây, không gian rộng, thật pet-friendly', d17:'Momori Café, Homecafe, Forest Path, PAT\'s KITCHEN, Bullet Burger: địa chỉ, giờ mở cửa, quy định pet và chỗ đỗ xe.', t18:'🌙 Cẩm nang trạm rửa xe tự phục vụ 24H & bổ sung sống đêm Đài Trung｜5 chỗ đèn sáng, áp lực nước mạnh, không xếp hàng, đỗ xe dễ', d18:'XMOTO Đại lộ Đài Trung, XMOTO Tây Cường Nghị, Cartisans Phú Nguyên, CheJu Bắc Luyện, CarDuo Vũ Nhật: địa chỉ, thiết bị và đèn đêm.', t19:'🤝 Cẩm nang nhà bảo hộ động vật hợp pháp & tình nguyện viên địa phương Đài Trung｜5 nơi minh bạch, tin cậy, cuối tuần có thể tham gia', d19:'Trung tâm động vật Nam Luyện, Trung tâm động vật Hậu Lý, Điểm nhận vật tư TUAPA, Hội SAVE, Tình nguyện viên bảo hộ động vật: địa chỉ, giờ mở cửa tham quan, dịch vụ tình nguyện và nguồn chính thức.' },
    'th': { head:'📚 คอลัมน์กลุ่มไลฟ์สไตล์คัดสรร', sub:'บทความเจาะลึกที่เปิดอ่านได้จากหน้าแรก — ปัญหาจริงของแต่ละกลุ่ม', read:'อ่าน →',
      t1:'ชาวกะดึกแสงไฟยามค่ำ｜คู่มือจังหวะชีวิต สุขภาพ และสังคมของคนทำงานกะดึกในไทจง', d1:'การนอนเป็นช่วง กินดึก ดูแลกายใจ และหาเพื่อนที่เข้าใจในยามวิกาล',
      t2:'คู่มือตะลุยร้านอาหารในซอยไทจง｜5 ร้านลับที่นักกินตัวจริงเท่านั้นที่รู้', d2:'เวลาเปิด-ปิด ที่จอดรถ งบต่อคน และเมนูเด็ด ดูจบไม่พลาดร้านแย่',
      t3:'คู่มือพักผ่อน-เดทหลังเลิกงานย่านวิทยาศาสตร์ไทจง｜แผนที่ชาร์จพลังของวิศวกร', d3:'5 ร้านใกล้เขตวิทยาศาสตร์: เวลาเปิด-ปิด ที่จอดรถ ปลั๊ก/ความเงียบ งบ และเมนูเด็ด',
      t4:'คู่มือโปรตีนหลังเวท&วิ่งกลางคืนที่ไทจง｜มื้อดีๆ ของคนมีวินัย', d4:'5 ร้านโปรตีนสูงในเป่ยถุน/ซีถุน/หนานถุน: ที่อยู่ เวลาเปิด-ปิด ที่จอดรถ โปรตีนโดยประมาณ และบรรยากาศนั่งคุย',
      t5:'🐾 คู่มือครอบครัวสัตว์เลี้ยงไทจง｜โรงพยาบาลสัตว์ฉุกเฉิน 24 ชม./กลางคืน ＋ สวนสุนัขใหญ่', d5:'โรงพยาบาลสัตว์ฉุกเฉิน 24 ชม./กลางคืน 3 แห่ง ＋ สวนสุนัขใหญ่ที่ได้รับการรับรอง 2 แห่ง: ที่อยู่ เวลาเปิด ค่าใช้จ่าย และที่จอดรถ',
      t6:'📖 คู่มือพื้นที่อ่านหนังสือไทจง｜ห้องอ่านหนังสือในห้องสมุด & ศูนย์กวดวิชาที่นั่งได้ทั้งวัน', d6:'ห้องอ่านหนังสือห้องสมุดและศูนย์ 5 แห่ง: จำนวนที่นั่ง ปลั๊ก ความเงียบ เวลาเปิด และที่อยู่',
      t7:'📷 คู่มือจุดถ่ายภาพกลางคืน/สตรีทฟรีไทจง｜5 จุดแสงสวย ใช้ขาตั้งได้อย่างสบายใจ', d7:'สระมัทฉะสวนสาธารณะกลาง, ท่าเรือฮูยวี่, เชินจี๋ซินชุน, ทุ่งกวนเหม่ย์, ท่าเรือลี่สุ่ย: เวลาที่ดี กฎขาตั้ง และแหล่งข้อมูลทางการ',
      t8:'👶 คู่มือพื้นที่ในร่มสำหรับเด็กไทจง｜5 ศูนย์เด็ก: ที่อยู่ เวลา และที่จอดรถ', d8:'5 ศูนย์ในเป่ยถุน/หนานถุน/ซีถุน/ต้าลี่/กลาง: ที่อยู่ เวลาเปิด ปิดวันจันทร์ อายุและการจอง ที่จอดรถเพื่อการเข้าถึง', t9:'🎵 คู่มือดนตรีอินดี้และห้องซ้อมไทจง｜5 ไลฟ์เฮาส์/ห้องซ้อม', d9:'Legacy Taichung, SOUND, Emerge, Big Nose, Supply Station: ที่อยู่ เวลาเปิด ตั๋วและค่าห้องซ้อม เสียงและที่จอดรถ', t10:'🚴 คู่มือปั่นกลางคืนไทจง｜5 เส้นทางคลาสสิก: จุดเริ่ม ระยะทาง และไฟส่องสว่าง', d10:'ถานหย่าเสิน, กรีนคอร์ริดอร์, ฮั่นซี, หวังเกาหลียว, ทางรอบสวนกลาง: จุดเริ่ม ระยะทางและความชัน ไฟกลางคืน และ YouBike/ที่จอดรถ',
      t11:'🚗 คู่มือจุดจอดง่ายและทางเดินสุดสัปดาห์ที่ไทจง｜5 จุดจอดฟรี/ถูก ไม่แออัด', d11:'ทางเดินต้าเขิง 6/7, สวนอ่าวเฟิงซาน, ทางจือเกาจวิ้น, ซาลู่: ที่อยู่ เวลาเปิด ผลทดสอบที่จอด และแหล่งทางการ', t12:'🧘 คู่มือโยคะและปีนผนังแบบจ่ายครั้งเดียว ไม่ผูกสัญญาปี｜5 แห่งเป็นมิตรกับมือใหม่', d12:'มูกะสะ, 52sYoga, คังคะโยคะ, B-plus, Dapro: ที่อยู่ วิธีคิดเงิน และความเป็นมิตรกับมือใหม่', t13:'🎲 คู่มือร้านบอร์ดเกมและห้องฉายส่วนตัวที่ไทจง｜5 ร้านสะอาด แอร์เย็น เหมาะกลุ่มเล็ก', d13:'Joy House, Yaumatei, Bourgogne, See Chill Soul, Albert: ที่อยู่ วิธีคิดเงิน และสิ่งอำนวยความสะดวก',
      t14:'🏸 คู่มือสนามแบดมินตันและเทนนิสไทจง｜5 สนามแอร์เย็น พื้นดี เป็นมิตรกับมือใหม่', d14:'傳羽, ALL IN, ศูนย์กีฬาเขตเหนือ, ศูนย์เทนนิสนานาชาติไทจง, สนามเทนนิสซาลู่: ที่อยู่ สิ่งอำนวยความสะดวก และค่าบริการ', t15:'📚 คู่มือพื้นที่อ่านหนังสือดึกและที่เงียบสงบที่ไทจง｜5 จุดสำหรับคนนอนดึก', d15:'墊腳石, 給孤獨者書店, 晨熹社, 潮返書店, TSUTAYA BOOKSTORE: ที่อยู่ ประเภทพื้นที่ และเวลาเปิด', t16:'🎨 คู่มือเวิร์กช็อปงานโลหะ เซรามิก และน้ำหอมที่ไทจง｜5 สตูดิโอคุณภาพสูงสำหรับเดต', d16:'Daz.work, 早木陶藝, D Zack, 昕室, 華山窯: ที่อยู่ กิจกรรม และวิธีจอง',
      t17:'🐕 คู่มือร้านสัตว์เลี้ยงเฟรนด์ลี่ และงานเลี้ยงขนขนไทจง｜5 ร้านปล่อยสายได้ พื้นที่กว้าง จริงใจกับขนขน', d17:'Momori Café, Homecafe, Forest Path, PAT\'s KITCHEN, Bullet Burger: ที่อยู่ เวลาเปิด-ปิด กฎขนขน และที่จอดรถ', t18:'🌙 คู่มือล้างรถเซลฟ์ 24 ชม. และชีวิตคนกลางคืนไทจง｜5 จุด ไฟสว่าง แรงดันน้ำแรง ไม่คิว จอดง่าย', d18:'XMOTO ทางหลวงไทยจง, XMOTO ตะวันตกกงอิจ, Cartisans พังโยล, CheJu เบียวถลุง, CarDuo อู่日: ที่อยู่ อุปกรณ์ และไฟกลางคืน', t19:'🤝 คู่มือสถานเลี้ยงสัตว์ช่วยเหลือที่ถูกต้องตามกฎหมาย และอาสาสมัครพัฒนาชุมชนไทจง｜5 แห่ง โปร่งใส เชื่อถือได้ สามารถเข้าร่วมวันหยุดสุดสัปดาห์', d19:'ศูนย์สัตว์นานทุน, ศูนย์สัตว์หัวหลี่, จุดรับบริจาค TUAPA, สมาคม SAVE, อาสาสมัครคุ้มครองสัตว์: ที่อยู่ เวลาเปิดเยี่ยมชม งานอาสา และแหล่งข้อมูลทางการ' },
    'id': { head:'📚 Kolom Lingkar Pilihan', sub:'Bacaan mendalam yang bisa dibuka dari beranda — masalah nyata tiap lingkar.', read:'Baca →',
      t1:'Lingkar Cahaya Malam｜Panduan ritme, kesehatan & sosial pekerja shift malam di Taichung', d1:'Tidur terbagi, makan malam, merawat diri, hingga mencari teman senada.',
      t2:'Panduan Kuliner Gang Taichung｜5 tempat tersembunyi yang hanya diketahui pencinta kuliner', d2:'Jam buka, parkir, budget, menu wajib — sekilas, hindari yang mengecewakan.',
      t3:'Panduan Pulang Kerja & Kencan di Kawasan Sains Taichung｜Peta recharge ala engineer', d3:'5 tempat dekat kawasan sains: jam buka, parkir, colokan/ketenangan, budget, menu wajib.',
      t4:'Panduan Protein Pasca-Latihan & Lari Malam di Taichung｜Makan layak bagi yang disiplin', d4:'5 tempat tinggi protein di Beitun/Xitun/Nantun: alamat, jam buka, parkir, perkiraan protein, dan suasana ngobrol.',
      t5:'🐾 Panduan Keluarga Hewan Taichung｜Dokter hewan gawat darurat 24 jam/malam ＋ taman anjing besar', d5:'3 klinik gawat darurat 24 jam/malam ＋ 2 taman anjing besar bersertifikat: alamat, jam buka, biaya, dan parkir.',
      t6:'📖 Panduan Ruang Belajar Taichung｜Ruang belajar perpustakaan & pusat belajar seharian', d6:'5 ruang belajar perpustakaan kota dan pusat belajar: jumlah kursi, colokan, ketenangan, jam buka, dan alamat.',
      t7:'📷 Panduan Spot Foto Jalanan & Malam Gratis Taichung｜5 spot cahaya bagus, aman pakai tripod', d7:'Danau Matcha Central Park, Dermaga Huyu, Shenji, Lahan Basah Gaomei, Pelabuhan Lishui: jam terbaik, aturan tripod, dan sumber resmi.',
      t8:'👶 Panduan Ruang Dalam untuk Anak Taichung｜5 pusat anak: alamat, jam & parkir', d8:'5 pusat di Beitun/Nantun/Xitun/Dali/Pusat: alamat, jam buka, tutup Senin, usia & reservasi, parkir ramah akses.', t9:'🎵 Panduan Musik Indie & Studio Latihan Taichung｜5 live house / ruang latihan', d9:'Legacy Taichung, SOUND, Emerge, Big Nose, Supply Station: alamat, jam buka, tiket & tarif latihan, suara dan parkir.', t10:'🚴 Panduan Gowes Malam Taichung｜5 rute klasik: titik awal, jarak & pencahayaan malam', d10:'Tanyashen, Green Corridor, Hanxi, Wanggaoliao, lingkar Central Park: titik awal, jarak & tanjakan, pencahayaan malam dan YouBike/parkir.',
      t11:'🚗 Panduan Spot Mudah Parkir & Jalur Jalan Kaki Akhir Pekan di Taichung｜5 lokasi parkir gratis/murah, tidak ramai', d11:'Jalur Daken 6/7, taman Aofengshan, jalur Zhigaozhen, Shalu: alamat, jam buka, uji parkir dan sumber resmi.', t12:'🧘 Panduan Yoga & Panjat Dinding Bayar per Sesi Tanpa Kontrak Tahunan｜5 tempat ramah pemula', d12:'Mukasa, 52sYoga, Ganga Yoga, B-plus, Dapro: alamat, cara tarif dan keramahan pemula.', t13:'🎲 Panduan Kafe Board Game & Bioskop Privat di Taichung｜5 tempat bersih, sejuk, cocok grup kecil', d13:'Joy House, Yaumatei, Bourgogne, See Chill Soul, Albert: alamat, cara tarif dan fasilitas.',
      t14:'🏸 Panduan Lapangan Bulu Tangkis & Tenis Taichung｜5 tempat ber-AC, lantai bagus, ramah pemula', d14:'Chuanyu, ALL IN, Pusat Olahraga Distrik Utara, Pusat Tenis Internasional, Lapangan Tenis Shalu: alamat, fasilitas dan tarif.', t15:'📚 Panduan Ruang Baca Malam & Tempat Tenang di Taichung｜5 tempat untuk kaum nocturnal', d15:'Stepping Stone, Anathapindika, Asahikari, Chaofan, TSUTAYA BOOKSTORE: alamat, jenis ruang dan jam buka.', t16:'🎨 Panduan Workshop Logam, Keramik & Parfum Taichung｜5 studio berkualitas untuk kencan', d16:'Daz.work, Zaomu, D Zack, Sunny Side Studio, Huashan: alamat, aktivitas dan cara memesan.',
      t17:'🐕 Panduan Kafe Ramah Hewan & Kumpul Anak Kucing Taichung｜5 tempat bebas tali, luas & benar-benar pet-friendly', d17:'Momori Café, Homecafe, Forest Path, PAT\'s KITCHEN, Bullet Burger: alamat, jam buka, aturan hewan & parkir.', t18:'🌙 Panduan Cuci Mobil Self-Service 24 Jam & Kehidupan Malam Taichung｜5 spot lampu terang, tekanan air kuat, nggak antri, parkir mudah', d18:'XMOTO Jalan Raya Taiwan, XMOTO Barat Gongyi, Cartisans Fengyuan, CheJu Beitun, CarDuo Wuri: alamat, spesifikasi peralatan & pencahayaan malam.', t19:'🤝 Panduan Tempat Penitipan Hewan Legal & Relawan Sosial Taichung｜5 tempat transparan, terpercaya, bisa ikut akhir pekan', d19:'Tempat Penitipan Hewan Nantun, Tempat Penitipan Hewan Houli, Depot Donasi TUAPA, Perkumpulan SAVE, Relawan Pelindung Hewan: alamat, jam kunjungan, layanan relawan & sumber resmi.' },
    'fil': { head:'📚 Mga Tampok na Column ng Circle', sub:'Malalim na babasahin mula sa homepage — tunay na problema ng bawat circle.', read:'Basahin →',
      t1:'Night Owl Circle｜Gabay sa ritmo, kalusugan at sosyal na buhay ng night-shift sa Taichung', d1:'Hatiang pagtulog, pagkain sa gabi, pangangalaga sa sarili, at paghanap ng ka-tugma.',
      t2:'Gabay sa Alley Foodie ng Taichung | 5 tagong kainan na alam lang ng tunay na foodie', d2:'Oras, paradahan, budget at must-order — isang tingin, iwas sa palpak.',
      t3:'Gabay sa After-Work & Date sa Taichung Science Park | Recharge map ng mga engineer', d3:'5 kainan malapit sa science park: oras, paradahan, saksakan/kaingay, budget, must-order.',
      t4:'Gabay sa Protein Pagkatapos ng Workout & Night Run sa Taichung | Kain ng disiplinado', d4:'5 high-protein na kainan sa Beitun/Xitun/Nantun: address, oras, paradahan, tantyang protein at maayos na usapan.',
      t5:'🐾 Gabay ng Pet Parent sa Taichung｜24h/gabi emergency vet ＋ malalaking dog park', d5:'3 vet na 24h/gabi emergency ＋ 2 sertipikadong dog park: address, oras, bayad at paradahan.',
      t6:'📖 Gabay sa Study Space sa Taichung｜Study room ng library & study center na pwedeng buong araw', d6:'5 study room ng city library at study center: bilang ng upuan, saksakan, katahimikan, oras at address.',
      t7:'📷 Gabay sa Libreng Street & Night Photo Spot sa Taichung｜5 spot na maganda ang liwanag, safe ang tripod', d7:'Central Park Matcha Lake, Huyu Wharf, Shenji, Gaomei Wetland, Lishui Harbour: pinakamagandang oras, patakaran sa tripod at opisyal na source.',
      t8:'👶 Gabay sa Indoor na Lugar para sa Bata sa Taichung｜5 child centre: address, oras at paradahan', d8:'5 centre sa Beitun/Nantun/Xitun/Dali/Gitna: address, oras, sarado Lunes, edad at booking, accessible na paradahan.', t9:'🎵 Gabay sa Indie Music at Rehearsal Room sa Taichung｜5 live house / rehearsal room', d9:'Legacy Taichung, SOUND, Emerge, Big Nose, Supply Station: address, oras, ticket at bayad sa rehearsal, tunog at paradahan.', t10:'🚴 Gabay sa Night Ride sa Taichung｜5 klasikong ruta: simula, haba at ilaw sa gabi', d10:'Tanyashen, Green Corridor, Hanxi, Wanggaoliao, Central Park loop: simula, haba at slope, ilaw sa gabi at YouBike/paradahan.',
      t11:'🚗 Gabay sa Madaling Paradahan at Walking Trail sa Weekend sa Taichung｜5 libre/murang paradahan, hindi siksikan', d11:'Daken 6/7 trail, Aofengshan park, Zhigaozhen trail, Shalu: address, oras, test ng paradahan at opisyal na source.', t12:'🧘 Gabay sa Yoga at Climbing na Bayad-per-session, Walang Taunang Kontrata｜5 lugar na friendly sa beginner', d12:'Mukasa, 52sYoga, Ganga Yoga, B-plus, Dapro: address, paraan ng bayad at pagiging friendly sa beginner.', t13:'🎲 Gabay sa Board Game Cafe at Pribadong Cinema sa Taichung｜5 lugar na malinis, malamig, bagay sa maliit na grupo', d13:'Joy House, Yaumatei, Bourgogne, See Chill Soul, Albert: address, paraan ng bayad at pasilidad.',
      t14:'🏸 Gabay sa Badminton at Tennis Court sa Taichung｜5 lugar may aircon, magandang sahig, friendly sa beginner', d14:'Chuanyu, ALL IN, North District Sports Center, International Tennis Center, Shalu Tennis Court: address, pasilidad at bayad.', t15:'📚 Gabay sa Late-Night Reading at Tahimik na Lugar sa Taichung｜5 lugar para sa night owls', d15:'Stepping Stone, Anathapindika, Asahikari, Chaofan, TSUTAYA BOOKSTORE: address, uri ng lugar at oras.', t16:'🎨 Gabay sa Metalwork, Pottery at Perfume Workshop sa Taichung｜5 studio para sa date', d16:'Daz.work, Zaomu, D Zack, Sunny Side Studio, Huashan: address, aktibidad at paraan ng booking.',
      t17:'🐕 Gabay sa Pet-Friendly Cafe & Pet Meetup sa Taichung｜5 spots na pwede mag-leash, malawak & tunay na pet-friendly', d17:'Momori Café, Homecafe, Forest Path, PAT\'s KITCHEN, Bullet Burger: address, oras, pet rules at parking.', t18:'🌙 Gabay sa 24H Self-Service Car Wash & Buhay Gabi sa Taichung｜5 spot na malakas ilaw, malakas pressure ng tubig, walang pila, madaling parkir', d18:'XMOTO Taiwan Blvd, XMOTO West Gongyi, Cartisans Fengyuan, CheJu Beitun, CarDuo Wuri: address, equipment specs at night lighting.', t19:'🤝 Gabay sa Legal Animal Shelter at Local Charity Volunteer sa Taichung｜5 transparent, mapagkakatiwalaan, weekend-accessible welfare & service spots', d19:'Nantun Animal Shelter, Houli Animal Shelter, TUAPA Supply Depot, SAVE Association, Animal Protection Volunteers: address, visiting hours, volunteer services at opisyal na sources.' },
    'hi': { head:'📚 चुनिंदा सर्कल कॉलम', sub:'होमपेज से सीधे पढ़ने योग्य गहन लेख — हर सर्कल की असली चुनौतियाँ।', read:'पढ़ें →',
      t1:'नाइट ऑउल सर्कल｜ताइचुंग के नाइट-शिफ्ट के लिए लय, स्वास्थ्य व सामाजिक गाइड', d1:'बँटी नींद, रात का भोजन, आत्म-देखभाल, और समान लय के साथी की तलाश।' ,
      t2:'ताइचुंग गली फूडी गाइड｜5 छिपे ठिकाने जो सिर्फ असली फूडी जानते हैं', d2:'समय, पार्किंग, बजट और मस्ट-ऑर्डर — एक नज़र में, बेकार जगहों से बचें।',
      t3:'ताइचुंग साइंस पार्क के बाद का गाइड｜इंजीनियर का रिचार्ज मैप', d3:'साइंस पार्क के पास 5 जगहें: समय, पार्किंग, सॉकेट/शांति, बजट और मस्ट-ऑर्डर।',
      t4:'ताइचुंग वर्कआउट-बाद प्रोटीन व नाइट-रन गाइड｜अनुशासित लोगों का भोजन', d4:'बेइतुन/शितुन/नानतुन में 5 हाई-प्रोटीन जगहें: पता, समय, पार्किंग, प्रोटीन अनुमान और बातचीत का माहौल।',
      t5:'🐾 ताइचुंग पेट-पैरेंट गाइड｜24 घंटे/रात्रि आपातकालीन पशु अस्पताल ＋ बड़े कुत्तों के पार्क', d5:'24 घंटे/रात्रि आपातकालीन 3 अस्पताल ＋ 2 प्रमाणित बड़े-कुत्ते पार्क: पता, समय, शुल्क और पार्किंग।',
      t6:'📖 ताइचुंग स्टडी-स्पेस गाइड｜पुस्तकालय अध्ययन कक्ष और अध्ययन केंद्र, पूरे दिन बैठ सकें', d6:'5 पुस्तकालय अध्ययन कक्ष और केंद्र: सीटें, सॉकेट, शांति, समय और पता।',
      t7:'📷 ताइचुंग मुफ्त स्ट्रीट व नाइट फोटो स्पॉट गाइड｜5 जगहें, बढ़िया रोशनी, ट्राइपॉड सुरक्षित', d7:'सेंट्रल पार्क माचा झील, हुयू व्हार्फ, शेनजी, गाओमेई वेटलैंड, लिशुई हार्बर: सर्वोत्तम समय, ट्राइपॉड नियम और आधिकारिक स्रोत।',
      t8:'👶 ताइचुंग इनडोर पेरेंटिंग गाइड｜5 चाइल्ड सेंटर: पता, समय और पार्किंग', d8:'बेइतुन/नानतुन/शितुन/दाली/सेंट्रल में 5 सेंटर: पता, समय, सोमवार बंद, आयु व बुकिंग, सुलभ पार्किंग।', t9:'🎵 ताइचुंग इंडी म्यूज़िक व रिहर्सल गाइड｜5 लाइव हाउस / रिहर्सल रूम', d9:'Legacy Taichung, SOUND, Emerge, Big Nose, Supply Station: पता, समय, टिकट व रिहर्सल शुल्क, साउंड और पार्किंग।', t10:'🚴 ताइचुंग नाइट-राइड गाइड｜5 क्लासिक रूट: शुरुआत, लंबाई व रात की रोशनी', d10:'तानयाशेन, ग्रीन कॉरिडोर, हानसी, वांगगाओलियाओ, सेंट्रल पार्क लूप: शुरुआत, लंबाई व ढलान, रात की रोशनी और YouBike/पार्किंग।',
      t11:'🚗 ताइचुंग वीकेंड आसान पार्किंग स्पॉट व वॉकिंग ट्रेल गाइड｜5 मुफ्त/सस्ती पार्किंग, कम भीड़', d11:'डाकेन 6/7 ट्रेल, आओफेंगशान पार्क, झिगाओझेन ट्रेल, शालू: पता, समय, पार्किंग परीक्षण और आधिकारिक स्रोत।', t12:'🧘 ताइचुंग बिना सालाना कॉन्ट्रैक्ट, प्रति-सत्र योग व क्लाइम्बिंग गाइड｜5 शुरुआती-अनुकूल स्थान', d12:'मुकासा, 52sYoga, गंगा योग, B-plus, डाप्रो: पता, शुल्क प्रणाली और शुरुआती-अनुकूलता।', t13:'🎲 ताइचुंग बोर्ड-गेम कैफे व निजी सिनेमा गाइड｜5 साफ, ठंडे, छोटे समूह के लिए उपयुक्त स्थान', d13:'जॉय हाउस, याउमाटेई, बुर्गोन, सी चिल सोल, अल्बर्ट: पता, शुल्क प्रणाली और सुविधाएँ।',
      t14:'🏸 ताइचुंग बैडमिंटन व टेनिस कोर्ट गाइड｜5 एयर-कंडीशन, बेहतर फर्श, शुरुआती-अनुकूल स्थान', d14:'चुआनयू, ALL IN, उत्तरी जिला खेल केंद्र, अंतर्राष्ट्रीय टेनिस केंद्र, शालू टेनिस कोर्ट: पता, सुविधाएँ और शुल्क।', t15:'📚 ताइचुंग देर रात पढ़ने व शांत जगह गाइड｜5 स्थान रात्रिचरों के लिए', d15:'स्टेपिंग स्टोन, अनाथापिंडिका, आसाहिकारी, चाओफान, TSUTAYA BOOKSTORE: पता, स्थान का प्रकार और समय।', t16:'🎨 ताइचुंग धातु, मिट्टी व इत्र कार्यशाला गाइड｜5 उच्च-गुणवत्ता स्टूडियो', d16:'Daz.work, ज़ाओमू, D Zack, सनी साइड, हुआशान: पता, गतिविधि और बुकिंग का तरीका。',
      t17:'🐕 ताइचुंग पेट-फ्रेंडली कैफे व पेट मीटअप गाइड｜5 स्थान जहाँ पट्टा बांध सकते हैं, विशाल व सच में पेट-फ्रेंडली', d17:'Momori Café, Homecafe, Forest Path, PAT\'s KITCHEN, Bullet Burger: पता, समय, पेट नियम और पार्किंग।', t18:'🌙 ताइचुंग 24घंटे सेल्फ-सर्विस कार वॉश व नाइट लाइफ गाइड｜5 स्पॉट जहाँ रोशनी तेज, पानी का प्रेशर मजबूत, कोई लाइन नहीं, पार्किंग आसान', d18:'XMOTO ताइवान ब्लव्ड, XMOTO वेस्ट गोंगयी, Cartisans फेंगयुआन, CheJu बेइतुन, CarDuo वूरी: पता, उपकरण स्पेक्स और नाइट लाइटिंग।', t19:'🤝 ताइचुंग लीगल एनिमल शेल्टर व लोकल चैरिटी वॉलंटियर गाइड｜5 पारदर्शी, भरोसेमंद, वीकेंड-एक्सेसिबल वेलफेयर व सर्विस स्पॉट', d19:'नानतुन एनिमल शेल्टर, हौली एनिमल शेल्टर, TUAPA सप्लाई डिपो, SAVE एसोसिएशन, एनिमल प्रोटेक्शन वॉलंटियर्स: पता, विजिटिंग आवर्स, वॉलंटियर सर्विसेस और ऑफिशियल सोर्सेज।' }
  };
  var GUIDE_ALIASES = [
    ['宵夜', '深夜', '夜貓', '凌晨', '半夜', '深夜食堂', 'night'],
    ['讀書', '自習', '自習室', '圖書館', 'k書', '備考', 'exam', 'study'],
    ['咖啡', '不限時', '插座', '遠端', '辦公', '中科', 'cafe'],
    ['運動', '健身', '重訓', '高蛋白', '羽球', '網球', '攀岩', '單車', '夜跑'],
    ['寵物', '毛孩', '狗', '貓', '動物醫院', '急診', '寵物友善'],
    ['親子', '小孩', '放電', '室內', '雨天', '露營'],
    ['作品', '作品集', '提示詞', 'prompt', 'suno', 'ai', '音樂', '畫作'],
    ['工具', '互測', 'side project', 'vibe coding', '獨立開發', 'github'],
    ['面交', '二手', '詐騙', '防詐', '拼單']
  ];

  function guideAliasTerms(q) {
    var raw = String(q || '').trim().toLowerCase();
    if (!raw) return [];
    var out = [raw];
    GUIDE_ALIASES.forEach(function (group) {
      if (group.indexOf(raw) !== -1) {
        group.forEach(function (x) {
          if (out.indexOf(x) === -1) out.push(x);
        });
      }
    });
    return out;
  }

  function getGuideIndex() {
    if (cbGuideIndex && cbGuideIndexManifest === cbManifest) return cbGuideIndex;
    var idx = [];
    if (cbManifest && cbManifest.cities) {
      var meta = metaByHref();
      var zh = COL_DICT['zh-TW'] || {};
      Object.keys(cbManifest.cities).forEach(function (city) {
        var arts = cbManifest.cities[city].articles || [];
        arts.forEach(function (a) {
          if (!a || !a.href) return;
          var man = meta[a.href] || {};
          var key = man.key || '';
          var title = a.title || (key ? zh[key] : '') || a.href;
          var subtitle = a.subtitle || (key ? zh[key + 'd'] : '') || '';
          var circle = a.circle_code || man.circle_code || '';
          idx.push({
            href: a.href,
            city: city,
            cityLabel: cityLabel(city),
            circle_code: circle,
            GCM_INTERACTIVE: a.GCM_INTERACTIVE === true,
            emoji: a.emoji || man.emoji || '📄',
            title: title,
            subtitle: subtitle,
            haystack: (title + ' ' + subtitle + ' ' + cityLabel(city) + ' ' + circle + ' ' + key).toLowerCase()
          });
        });
      });
    }
    cbGuideIndex = idx;
    cbGuideIndexManifest = cbManifest;
    return idx;
  }

  function injectGuideSearchStyle() {
    if (document.getElementById('cbGuideSearchStyle')) return;
    var css = ''
      + '.cb-guide-search{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:10px 0 12px;padding:10px;'
      + 'border-radius:16px;background:linear-gradient(160deg,rgba(30,32,42,.94),rgba(16,17,24,.98));'
      + 'border:1px solid rgba(255,255,255,.12);box-shadow:0 12px 32px rgba(0,0,0,.45);}'
      + '.cb-guide-search input{flex:1 1 240px;min-width:0;box-sizing:border-box;width:100%;'
      + 'background:#0b0e14;color:#e5e7eb;border:1px solid rgba(255,255,255,.16);border-radius:12px;'
      + 'padding:11px 12px;font-size:.9rem;outline:none;font-family:inherit;}'
      + '.cb-guide-search input::placeholder{color:#6b7280;}'
      + '.cb-guide-search input:focus{border-color:rgba(249,115,22,.65);box-shadow:0 0 0 3px rgba(249,115,22,.15);}'
      + '.cb-guide-search button{border:none;border-radius:999px;padding:10px 12px;font-size:.78rem;'
      + 'font-weight:800;cursor:pointer;white-space:nowrap;transition:.15s;}'
      + '.cb-guide-search .cb-guide-clear{background:rgba(255,255,255,.08);color:#cbd5e1;}'
      + '.cb-guide-search .cb-guide-clear:hover{background:rgba(239,68,68,.18);color:#fecaca;}'
      + '.cb-guide-search .cb-guide-scope{background:rgba(249,115,22,.14);color:#fdba74;border:1px solid rgba(249,115,22,.35);}'
      + '.cb-guide-search .cb-guide-scope:hover{background:rgba(249,115,22,.22);}'
      + '.cb-guide-results-head{margin:12px 0 8px;font-size:1rem;font-weight:800;color:#f1f5f9;}'
      + '.cb-guide-city{display:inline-block;margin:0 0 4px;padding:1px 7px;border-radius:999px;'
      + 'background:rgba(236,72,153,.16);border:1px solid rgba(244,114,182,.35);color:#f9a8d4;'
      + 'font-size:.65rem;font-weight:800;letter-spacing:.02em;}'
      + '@media (max-width:767px){.cb-guide-search input{flex:1 1 100%;}.cb-guide-search button{flex:1 1 auto;}}';
    var st = document.createElement('style'); st.id = 'cbGuideSearchStyle'; st.textContent = css;
    document.head.appendChild(st);
  }

  function placeGuideSearchBox(wrap, box) {
      var promo = wrap.querySelector('#cbPromo');
      var body = wrap.querySelector(':scope > .cb-cols-body');
      if (promo) {
        if (body && promo.nextSibling === body) {
          wrap.insertBefore(box, body);
        } else if (promo.nextSibling) {
          wrap.insertBefore(box, promo.nextSibling);
        } else {
          wrap.appendChild(box);
        }
      } else if (body) {
        wrap.insertBefore(box, body);
      } else {
        wrap.appendChild(box);
      }
    }

    function ensureGuideSearchUI() {
      var wrap = document.getElementById('cbColumns');
      if (!wrap) return;
      injectGuideSearchStyle();
      var box = document.getElementById('cbGuideSearchBox');
      if (!box) {
        box = document.createElement('div');
        box.id = 'cbGuideSearchBox';
        box.className = 'cb-guide-search';
        box.setAttribute('role', 'search');
        box.innerHTML =
          '<input id="cbGuideSearchInput" type="text" placeholder="🔍 秒搜七都避雷指南或工具教學（試試：宵夜、讀書、咖啡、寵物、面交、作品集...）" aria-label="搜尋指南">' +
          '<button id="cbGuideSearchClear" type="button" class="cb-guide-clear">✕ 清除</button>' +
          '<button id="cbGuideSearchScope" type="button" class="cb-guide-scope" aria-pressed="true">🌐 搜全台灣七都</button>';
        placeGuideSearchBox(wrap, box);

        var input = document.getElementById('cbGuideSearchInput');
        var clear = document.getElementById('cbGuideSearchClear');
        var scope = document.getElementById('cbGuideSearchScope');
        if (input) {
          input.addEventListener('input', function () {
            if (cbGuideTimer) clearTimeout(cbGuideTimer);
            cbGuideTimer = setTimeout(function () {
              cbGuideTimer = null;
              cbGuideQuery = input.value.trim();
              renderColumns(true);
            }, 250);
          });
        }
        if (clear) {
          clear.addEventListener('click', function () {
            if (cbGuideTimer) { clearTimeout(cbGuideTimer); cbGuideTimer = null; }
            if (input) input.value = '';
            cbGuideQuery = '';
            renderColumns(true);
            if (input && input.focus) input.focus();
          });
        }
        if (scope) {
          scope.addEventListener('click', function () {
            if (cbGuideTimer) { clearTimeout(cbGuideTimer); cbGuideTimer = null; }
            cbGuideQuery = input ? input.value.trim() : '';
            cbGuideScope = (cbGuideScope === 'all') ? 'city' : 'all';
            scope.textContent = (cbGuideScope === 'all') ? '🌐 搜全台灣七都' : '📍 僅搜當前城市';
            scope.setAttribute('aria-pressed', cbGuideScope === 'all' ? 'true' : 'false');
            renderColumns(true);
          });
        }
        return;
      }

      // 已建立：只在未建立、脫離或順序錯誤時校正；聚焦輸入時不得移動。
      var input = document.getElementById('cbGuideSearchInput');
      var body = wrap.querySelector(':scope > .cb-cols-body');
      if (!body) body = getGuideColumnsBody(wrap);
      var promo = wrap.querySelector('#cbPromo');
      var anchored = !!(promo && body &&
        box.previousElementSibling === promo &&
        box.nextElementSibling === body);
      if (!anchored && (!input || document.activeElement !== input)) {
        placeGuideSearchBox(wrap, box);
      }
    }

  function renderGuideResults() {
    var wrap = document.getElementById('cbColumns');
    if (!wrap) return;
    var body = getGuideColumnsBody(wrap);
    var lang = colLang();
    var d = COL_DICT[lang] || COL_DICT['zh-TW'];
    var terms = guideAliasTerms(cbGuideQuery);
    var idx = getGuideIndex();
    var scored = [];
    idx.forEach(function (it) {
      if (cbGuideScope === 'city' && it.city !== getCity()) return;
      var score = 0;
      terms.forEach(function (t) {
        if (it.haystack.indexOf(t) !== -1) {
          score += 3;
          if (it.title.toLowerCase().indexOf(t) !== -1) score += 6;
          if (it.subtitle.toLowerCase().indexOf(t) !== -1) score += 2;
          if (it.cityLabel.toLowerCase().indexOf(t) !== -1) score += 1;
        }
      });
      if (score > 0) scored.push({ item: it, score: score });
    });
    scored.sort(function (a, b) {
      return b.score - a.score || a.item.cityLabel.localeCompare(b.item.cityLabel) || a.item.title.localeCompare(b.item.title);
    });
    var cards = scored.map(function (x) {
      var it = x.item;
      var badge = cbGuideScope === 'all' ? '<span class="cb-guide-city">[' + esc2(it.cityLabel) + ']</span>' : '';
      return '<a class="cb-col-card" href="' + esc2(it.href) + '">' +
        '<span class="cb-col-emoji">' + esc2(it.emoji || '📄') + '</span>' +
        '<span class="cb-col-main">' + badge +
          '<b>' + esc2(it.title || it.href) + '</b>' +
          '<span class="cb-col-desc">' + esc2(it.subtitle || '') + '</span>' +
          '<span class="cb-col-go">' + esc2(d.read) + '</span>' +
        '</span></a>';
    }).join('');
    var head = '<div class="cb-guide-results-head">🔍 找到 ' + scored.length + ' 篇相關指南</div>';
    if (!scored.length) {
      head += '<p class="cb-cols-sub">沒有找到相關指南，試試：宵夜、讀書、咖啡、寵物、面交、作品集。</p>';
    }
    body.innerHTML = head + '<div class="cb-col-grid">' + (scored.length ? cards : '') + '</div>';
  }

  /* 日後新增文章：於此陣列追加 { emoji, href, key }，並在 COL_DICT 各語系補上 key/keyd 文案即可。 */
  var COL_ARTICLES = [ { emoji:'🌙', href:'posts/taichung-night-owl-guide.html', key:'t1' }, { emoji:'🍜', href:'posts/taichung-alley-foodie-guide.html', key:'t2' }, { emoji:'💻', href:'posts/taichung-ctsp-tech-guide.html', key:'t3' }, { emoji:'💪', href:'posts/taichung-fitness-protein-guide.html', key:'t4' }, { emoji:'🐾', href:'posts/taichung-pet-emergency-park-guide.html', key:'t5' }, { emoji:'📖', href:'posts/taichung-study-space-guide.html', key:'t6' }, { emoji:'📷', href:'posts/taichung-photo-spots-guide.html', key:'t7' }, { emoji:'👶', href:'posts/taichung-parenting-indoor-guide.html', key:'t8' }, { emoji:'🎵', href:'posts/taichung-indie-music-guide.html', key:'t9' }, { emoji:'🚴', href:'posts/taichung-cycling-night-ride-guide.html', key:'t10' }, { emoji:'🚗', href:'posts/taichung-free-parking-scenic-guide.html', key:'t11' }, { emoji:'🧘', href:'posts/taichung-dropin-yoga-climbing-guide.html', key:'t12' }, { emoji:'🎲', href:'posts/taichung-boardgame-private-cinema-guide.html', key:'t13' }, { emoji:'🏸', href:'posts/taichung-badminton-tennis-court-guide.html', key:'t14' }, { emoji:'📚', href:'posts/taichung-late-night-bookstore-quiet-guide.html', key:'t15' }, { emoji:'🎨', href:'posts/taichung-handmade-workshop-date-guide.html', key:'t16' }, { emoji:'🐕', href:'posts/taichung-pet-friendly-cafe-guide.html', key:'t17' }, { emoji:'🌙', href:'posts/taichung-24h-laundry-car-wash-guide.html', key:'t18' }, { emoji:'🤝', href:'posts/taichung-volunteer-charity-public-welfare-guide.html', key:'t19' } ];

  /* ---- 城市層（?city= / posts_manifest.json）：manifest 為資料來源，引擎此處過濾 ---- */
  // CITY_CONFIG：六大直轄市完整配置（依序：台中、台北、新北、桃園、台南、高雄）
  // 總架構師陸奇精準手寫極簡幾何建築 SVG（16×16px, viewBox="0 0 24 24", stroke="currentColor", fill="none", stroke-width="1.8"）
  // 每城含專屬建築主題色（未選中時 SVG 顯示此色，選中時統一變白 #fff）
  var CITY_CONFIG = [
    {
      key: 'taichung',
      label: '台中',
      color: '#fbbf24', // 暖金（台中國家歌劇院金黃曲牆）
      svg: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;flex-shrink:0;" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="1.5" fill="none"/><path d="M5 4c2.5 1.5 2.5 3.5 0 5.5-2 1.8-2 6 0 10.5" fill="none"/><path d="M11 4c-2.5 1.5-2.5 3.5 0 5.5 2 1.8 2 6 0 10.5" fill="none"/><path d="M14 4c2.5 1.5 2.5 3.5 0 5.5-2 1.8-2 6 0 10.5" fill="none"/><path d="M19 4c-2.5 1.5-2.5 3.5 0 5.5 2 1.8 2 6 0 10.5" fill="none"/></svg>'
    },
    {
      key: 'taipei',
      label: '台北',
      color: '#38bdf8', // 天空藍（台北 101：高張力向上外擴竹節階梯感）
      svg: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;flex-shrink:0;" aria-hidden="true"><path d="M12 1v2.2" fill="none"/><path d="M10.8 3.2h2.4v1.6h-2.4z" fill="none"/><path d="M9.8 4.8h4.4v1.6H9.8z" fill="none"/><path d="M8.4 6.4h7.2l-1.3 2.5H9.7z" fill="none"/><path d="M8.4 8.9h7.2l-1.3 2.5H9.7z" fill="none"/><path d="M8.4 11.4h7.2l-1.3 2.5H9.7z" fill="none"/><path d="M8.4 13.9h7.2l-1.3 2.5H9.7z" fill="none"/><path d="M9.5 16.4h5l1.2 5.6H8.3z" fill="none"/><circle cx="12" cy="18.3" r="1.1" fill="none"/><path d="M6 22h12" fill="none"/></svg>'
    },
    {
      key: 'newtaipei',
      label: '新北',
      color: '#a78bfa', // 紫羅蘭（女建築大師 Zaha Hadid 淡江大橋斜張塔）
      svg: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;flex-shrink:0;" aria-hidden="true"><path d="M2 18h20" fill="none"/><path d="M10 21L13 4" fill="none"/><path d="M12.6 6L4 18" fill="none"/><path d="M12.2 9L7 18" fill="none"/><path d="M13 6l8 12" fill="none"/><path d="M12.7 10l5 8" fill="none"/></svg>'
    },
    {
      key: 'taoyuan',
      label: '桃園',
      color: '#34d399', // 翡翠綠（華泰名品城聖誕村）
      svg: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;flex-shrink:0;" aria-hidden="true"><path d="M12 1.5v3M10.5 3h3" fill="none"/><path d="M10.5 5.5Q6 9 2 10.5" fill="none"/><path d="M13.5 5.5Q18 9 22 10.5" fill="none"/><path d="M12 5L8.5 10.5h7L12 5z" fill="none"/><path d="M10 10.5L7 15h10l-3-4.5" fill="none"/><path d="M8.5 15L5.5 19.5h13L15.5 15" fill="none"/><path d="M10.5 19.5v2h3v-2M4 21.5h16" fill="none"/></svg>'
    },
    {
      key: 'tainan',
      label: '台南',
      color: '#fb7185', // 古都紅（赤崁樓雙層燕尾飛簷）
      svg: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;flex-shrink:0;" aria-hidden="true"><path d="M3 8c4 1 6 0 9-3 3 3 5 4 9 3" fill="none"/><path d="M5 13c3 1 5 0 7-2 2 2 4 3 7 2" fill="none"/><path d="M7 13v7" fill="none"/><path d="M17 13v7" fill="none"/><path d="M4 20h16" fill="none"/></svg>'
    },
    {
      key: 'kaohsiung',
      label: '高雄',
      color: '#22d3ee', // 海洋青（高雄流行音樂中心：緊密立體蜂巢六角高塔 ＋ 右側斜向幾何海音館）
      svg: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;flex-shrink:0;" aria-hidden="true"><path d="M1.5 20.5h21" fill="none"/><polygon points="8.5 2.5 11.8 4.4 11.8 8.2 8.5 10.1 5.2 8.2 5.2 4.4" fill="none"/><polygon points="10.2 8.2 13.5 10.1 13.5 13.9 10.2 15.8 6.9 13.9 6.9 10.1" fill="none"/><polygon points="5.5 11.2 8.5 13 8.5 16.6 5.5 18.4 2.5 16.6 2.5 13" fill="none"/><path d="M3.5 17.5v3M8.5 16.6v3.9" fill="none"/><polyline points="13.5 12.8 18 12 22 13.6 21.5 20.5" fill="none"/><polyline points="12.5 15 15.2 20.5 18 14.5 20.5 20.5" fill="none"/></svg>'
    },
    {
      key: 'hsinchu',
      label: '新竹',
      color: '#f59e0b', // 琥珀金（竹塹城迎曦門：高聳城台＋水平女兒牆橫帶＋大圓拱門＋重簷雙層飛簷）
      svg: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;flex-shrink:0;" aria-hidden="true"><path d="M2 21.5h20" fill="none"/><path d="M4 21.5V12.5h16v9" fill="none"/><path d="M3.5 14h17" fill="none"/><path d="M9.5 21.5v-3.5a2.5 2.5 0 0 1 5 0v3.5" fill="none"/><path d="M2 9.5c3.5 1.3 6.5 1.5 10 1.5s6.5-.2 10-1.5" fill="none"/><path d="M6.5 10.8v1.7M17.5 10.8v1.7" fill="none"/><path d="M5 5.2c2.5 1.3 4.5 1.6 7 1.6s4.5-.3 7-1.6" fill="none"/><path d="M7.5 4.2c1.5.5 3 .6 4.5.6s3-.1 4.5-.6" fill="none"/><path d="M8 6.8v2.7M16 6.8v2.7" fill="none"/></svg>'
    }
  ];

  // 建立查找映射
  var CITY_CONFIG_MAP = {};
  CITY_CONFIG.forEach(function (c) { CITY_CONFIG_MAP[c.key] = c; });

  // 預設排序鍵（CITY_CONFIG 依序）
  var CITY_KEYS_FALLBACK = CITY_CONFIG.map(function (c) { return c.key; });
  var CITY_LABEL_FALLBACK = {};
  var CITY_SVG_FALLBACK = {};
  var CITY_COLOR_FALLBACK = {};
  CITY_CONFIG.forEach(function (c) {
    CITY_LABEL_FALLBACK[c.key] = c.label;
    CITY_SVG_FALLBACK[c.key] = c.svg;
    CITY_COLOR_FALLBACK[c.key] = c.color;
  });

  // 動態取得城市鍵值（優先從 manifest，未載入則用 fallback）
  function getCityKeys() {
    if (cbManifest && cbManifest.cities) {
      // 依 CITY_CONFIG 順序排序，確保台中、台北、新北、桃園、台南、高雄固定順序
      var manifestKeys = Object.keys(cbManifest.cities);
      return CITY_KEYS_FALLBACK.filter(function (k) { return manifestKeys.indexOf(k) !== -1; });
    }
    return CITY_KEYS_FALLBACK;
  }
  // 動態取得城市標籤
  function getCityLabel(c) {
    if (cbManifest && cbManifest.cities && cbManifest.cities[c] && cbManifest.cities[c].label) {
      return cbManifest.cities[c].label;
    }
    return CITY_LABEL_FALLBACK[c] || '台中';
  }
  // 動態取得城市 SVG 圖示
  function getCitySVG(c) {
    return CITY_SVG_FALLBACK[c] || '';
  }
  // 動態取得城市主題色
  function getCityColor(c) {
    return CITY_COLOR_FALLBACK[c] || '#94a3b8';
  }
  // 相容舊代碼：cityEmoji() 內部呼叫，回傳空字串避免 ReferenceError
  function getCityEmoji(c) {
    return '';
  }
  // 相容舊代碼（已移除 Emoji，保留空物件供參考）
  var CITY_KEYS = CITY_KEYS_FALLBACK;
  var CITY_LABEL = CITY_LABEL_FALLBACK;
  var CITY_EMOJI = {};

  // 36 圈層代碼（與 circles_config.js 同步）
  var CIRCLE_KEYS = [
    'PET_CARE','PET_MEDICAL','PET_PARK','PET_FRIENDLY','PET_GROOMING','PET_ADOPTION',
    'TECH_COFFEE','TECH_DEV','TECH_AI','TECH_STARTUP','TECH_GADGET','TECH_REMOTE',
    'SPORT_BADMINTON','SPORT_TENNIS','SPORT_GYM','SPORT_CLIMBING','SPORT_CYCLING','SPORT_HIKING',
    'FAMILY_KIDS','FAMILY_PLAY','FAMILY_OUTDOOR','FAMILY_EDU','FAMILY_MOM','FAMILY_DAD',
    'FOODIE_ALLEY','FOODIE_COFFEE','FOODIE_DESSERT','FOODIE_NIGHT','FOODIE_VEGAN','FOODIE_COOKING',
    'NIGHT_OWL','LIFE_PHOTO','LIFE_HANDMADE','LIFE_BOARDGAME','LIFE_VOLUNTEER','LIFE_DATING'
  ];

  var cbManifest = null;
  var cbGuideQuery = '';
  var cbGuideScope = 'all';
  var cbGuideTimer = null;
  var cbGuideIndex = null;
  var cbGuideIndexManifest = null;
  function getCity() {
    try {
      var sp = new URLSearchParams(location.search || '');
      var c = (sp.get('city') || '').toLowerCase();
      if (getCityKeys().indexOf(c) !== -1) { return c; }
    } catch (e) {}
    return 'taichung';
  }
  function getCircle() {
    try {
      var sp = new URLSearchParams(location.search || '');
      var c = sp.get('circle') || sp.get('c');
      if (c && CIRCLE_KEYS.indexOf(c.toUpperCase()) !== -1) { return c.toUpperCase(); }
      // 支援母圈層代碼（PET、TECH、SPORT、FAMILY、FOOD、LIFE）
      if (c && CIRCLES_CONFIG.CATEGORY_NAMES[c.toUpperCase()]) { return c.toUpperCase(); }
    } catch (e) {}
    return null;
  }
  function cityLabel(c) { return getCityLabel(c); }
  function cityEmoji(c) { return getCityEmoji(c); }
  function metaByHref() {
    var m = {};
    COL_ARTICLES.forEach(function (a) { m[a.href] = a; });
    return m;
  }
  function manifestArticlesByHref() {
    var m = {};
    if (cbManifest && cbManifest.cities) {
      Object.keys(cbManifest.cities).forEach(function (c) {
        var arr = cbManifest.cities[c].articles || [];
        arr.forEach(function (a) { if (a && a.href) { m[a.href] = a; } });
      });
    }
    return m;
  }
  function fetchManifest() {
    return fetch('posts_manifest.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }
  
  // 母圈層代碼對應的子圈層代碼集合
  var CIRCLE_CAT_TO_CODES = {
    'PET': ['PET_DAILY', 'PET_MEDICAL', 'PET_PARK', 'PET_FRIENDLY', 'PET_GROOMING', 'PET_ADOPTION'],
    'TECH': ['TECH_FREELANCE', 'TECH_CAFE', 'TECH_AI', 'TECH_STARTUP', 'TECH_GADGET', 'TECH_NOMAD'],
    'SPORT': ['SPORT_BADMINTON', 'SPORT_TENNIS', 'SPORT_GYM', 'SPORT_CLIMBING', 'SPORT_CYCLING', 'SPORT_HIKING'],
    'FAMILY': ['FAMILY_NEW', 'FAMILY_INDOOR', 'FAMILY_CAMPING', 'FAMILY_EDU', 'FAMILY_MOM', 'FAMILY_GRAND'],
    'FOOD': ['FOOD_ALLEY', 'FOOD_COFFEE', 'FOOD_DESERT', 'FOOD_NIGHT', 'FOOD_VEGAN', 'FOOD_COOKING'],
    'LIFE': ['NIGHT_OWL', 'LIFE_PHOTO', 'LIFE_HANDMADE', 'LIFE_BOARDGAME', 'LIFE_VOLUNTEER', 'LIFE_MEETUP']
  };
  
  // NIGHT_OWL（夜貓生活）特別聯動：納入深夜相關圈層
  var NIGHT_OWL_EXTENDED = ['NIGHT_OWL', 'TECH_CAFE', 'SPORT_CYCLING', 'FOOD_NIGHT', 'LIFE_MEETUP'];
  
  // 判斷文章是否屬於指定圈層（支援母圈層、NIGHT_OWL 聯動）
  function articleMatchesCircle(articleCircleCode, filterCircle) {
    if (!filterCircle || !articleCircleCode) return true;
    var f = filterCircle.toUpperCase();
    var a = articleCircleCode.toUpperCase();
    if (f === a) return true;
    // 母圈層篩選
    if (CIRCLE_CAT_TO_CODES[f] && CIRCLE_CAT_TO_CODES[f].indexOf(a) !== -1) return true;
    // NIGHT_OWL 聯動
    if (f === 'NIGHT_OWL' && NIGHT_OWL_EXTENDED.indexOf(a) !== -1) return true;
    return false;
  }
  
  function articlesFor(city) {
    var list = null;
    if (cbManifest && cbManifest.cities && cbManifest.cities[city] &&
        Array.isArray(cbManifest.cities[city].articles)) {
      list = cbManifest.cities[city].articles.map(function (a) { return a.href; });
    }
    if (!list) {
      list = (city === 'taichung') ? COL_ARTICLES.map(function (a) { return a.href; }) : [];
    }
    var meta = metaByHref();
    var mByHref = manifestArticlesByHref();
    var circle = getCircle();
    var arts = list.map(function (href) {
          var man = mByHref[href];
          // 工具教學（GCM_INTERACTIVE）專屬上方手冊區，不顯示在城市生活專欄
          if (man && man.GCM_INTERACTIVE === true) return null;
          // 圈層篩選：若有 circle 參數，只顯示該圈層（含母圈層、NIGHT_OWL 聯動）的文章
          if (circle && man && man.circle_code && !articleMatchesCircle(man.circle_code, circle)) {
            return null;
          }
          if (man && (man.title || man.subtitle)) {
            return { emoji: man.emoji || '📄', href: href, key: null, title: man.title, subtitle: man.subtitle };
          }
          return meta[href] || { emoji: '📄', href: href, key: null };
        }).filter(Boolean);
    
    // 防死板空白彈性補位：若當前城市匹配文章 < 2 篇，補入其他城市同圈層文章
    if (circle && arts.length < 2) {
      var otherArts = [];
      var allCities = Object.keys(cbManifest.cities || {});
      allCities.forEach(function (c) {
        if (c === city) return;
        var cityList = (cbManifest.cities[c] && cbManifest.cities[c].articles) || [];
        cityList.forEach(function (a) {
                  if (!a || !a.href) return;
                  var man = mByHref[a.href];
                  if (man && man.GCM_INTERACTIVE === true) return;
                  if (man && man.circle_code && articleMatchesCircle(man.circle_code, circle)) {
                    if (man && (man.title || man.subtitle)) {
                      otherArts.push({ emoji: man.emoji || '📄', href: a.href, key: null, title: man.title, subtitle: man.subtitle, city: c });
                    }
                  }
                });
      });
      if (otherArts.length > 0) {
        arts = arts.concat(otherArts.slice(0, 6)); // 最多補 6 篇
      }
    }
    return arts;
  }
  function ensureCityUI() {
    if (document.getElementById('cbCityCapsule')) { return; }
    var wrap = document.getElementById('cbColumns');
    if (!wrap) { return; }
    var city = getCity();
    var bar = document.createElement('div');
    bar.id = 'cbCityCapsule';
    bar.setAttribute('role', 'tablist');
    // 容器行內樣式：橫向彈性、自動換行、置中、間距
    bar.style.cssText = 'display:flex; flex-direction:row; flex-wrap:wrap; align-items:center; gap:8px; margin-bottom:10px;';
    // 最前面恢復「🌆 城市」標題
    var titleHtml = '<span style="color:#94a3b8;font-size:13px;font-weight:700;white-space:nowrap;display:inline-flex;align-items:center;gap:5px;">🌆 城市</span>';
    // 六都按鈕：強制彩色圓角膠囊，各城專屬建築主題色
    var btnHtml = getCityKeys().map(function (c) {
      var isSel = (c === city);
      var themeColor = getCityColor(c);
      var svgColor = isSel ? '#ffffff' : themeColor;
      var svgHtml = getCitySVG(c).replace('stroke="currentColor"', 'stroke="' + svgColor + '"');
      var baseStyle = 'display:inline-flex; flex-direction:row; align-items:center; gap:6px; white-space:nowrap; padding:6px 12px; border-radius:999px; font-size:13px; font-weight:600; cursor:pointer; text-decoration:none; transition:.15s;';
      var style = isSel
        ? baseStyle + ' background:linear-gradient(135deg,#ec4899,#8b5cf6); border:1px solid #f472b6; color:#ffffff; box-shadow:0 2px 10px rgba(236,72,153,0.35);'
        : baseStyle + ' background:rgba(30,41,59,0.85); border:1px solid rgba(148,163,184,0.28); color:#e2e8f0;';
      return '<a href="?city=' + c + '" data-city="' + c + '" role="tab" ' +
        (isSel ? 'aria-selected="true"' : 'aria-selected="false"') +
        ' style="' + style + '">' +
        svgHtml + cityLabel(c) + '</a>';
    }).join('');
    // 右側徽章
    var badgeSvg = getCitySVG(city).replace('stroke="currentColor"', 'stroke="#ffffff"');
    var badgeHtml = '<span id="cbCityBadge" style="display:inline-flex;align-items:center;gap:5px;color:#94a3b8;font-size:13px;font-weight:700;white-space:nowrap;">' + badgeSvg + cityLabel(city) + ' 版</span>';
    bar.innerHTML = titleHtml + btnHtml + badgeHtml;
    wrap.parentNode.insertBefore(bar, wrap);
    document.title = 'Circle Board · ' + cityLabel(city) + ' | 全球多語分圈生活佈告欄';
  }

  // 圈層篩選膠囊列（城市列下方）—— 9 大生活族群 × 每組 4 顆 = 36 顆
  function ensureCircleUI() {
    var wrap = document.getElementById('cbColumns');
    if (!wrap || !document.getElementById('cbCityCapsule')) { return; }
    if (document.getElementById('cbCircleCapsule')) { return; }
    var circle = getCircle();
    var bar = document.createElement('div');
    bar.id = 'cbCircleCapsule';
    bar.setAttribute('role', 'tablist');
    
    // 使用新的 DISPLAY_GROUPS（9 大生活族群 × 4 顆）
    var groups = CIRCLES_CONFIG.getDisplayGroups();
    
    var html = '<span class="cb-circle-label">🎯 生活族群</span>';
    groups.forEach(function(g) {
      var color = g.color || '#6b7280';
      var emoji = g.icon || '📍';
      var label = g.label || g.id;
      var circles = g.circles;
      var codes = circles.filter(function(code) {
        var ci = CIRCLES_CONFIG.get(code);
        return ci && ci.code && ci.reserve === false;
      });
      if (!codes.length) return;
      html += '<div class="cb-circle-cat" style="display:flex;align-items:center;gap:6px;margin-left:8px;padding-left:8px;border-left:2px solid ' + color + ';">';
      html += '<span class="cb-circle-cat-label" data-cb-category-label="true">' + emoji + ' ' + label + '</span>';
      codes.forEach(function(code) {
        var ci = CIRCLES_CONFIG.get(code);
        if (!ci || ci.reserve === true) { return; }
        var emoji = ci ? ci.emoji : '📍';
        var name = ci ? ci.name : code;
        var selected = (circle === code);
        html += '<a href="?city=' + getCity() + '&circle=' + code + '" data-circle="' + code + '" role="tab" ' +
          (selected ? 'aria-selected="true" style="background:' + color + ';border-color:' + color + ';color:#fff;"' : '') + '>' +
          emoji + ' ' + name + '</a>';
      });
      html += '</div>';
    });
    var bar = document.createElement('div');
    bar.id = 'cbCircleCapsule';
    bar.setAttribute('role', 'tablist');
    bar.innerHTML = html;
    var cityBar = document.getElementById('cbCityCapsule');
    if (cityBar && cityBar.parentNode) {
      cityBar.parentNode.insertBefore(bar, cityBar.nextSibling);
    }
    // 樣式
    if (!document.getElementById('cbCircleStyle')) {
      var style = document.createElement('style');
      style.id = 'cbCircleStyle';
      style.textContent =
        '.cb-circle-capsule{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:8px 0 12px;}' +
        '.cb-circle-label{font-size:.8rem;color:#9ca3af;font-weight:700;margin-right:4px;}' +
        '.cb-circle-cat{display:flex;flex-wrap:wrap;align-items:center;gap:4px;}' +
        '.cb-circle-cat-label{font-size:.62rem;line-height:1.35;font-weight:500;color:#94a3b8!important;letter-spacing:.04em;text-transform:none;display:inline-flex;align-items:center;gap:4px;white-space:nowrap;background:transparent!important;border:0!important;border-radius:0!important;box-shadow:none!important;padding:0!important;margin:0!important;}' +
        '.cb-circle-capsule a{display:inline-flex;align-items:center;gap:3px;padding:4px 10px;border-radius:999px;' +
        'background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);' +
        'color:#cbd5e1;text-decoration:none;font-size:.75rem;font-weight:700;transition:.15s;white-space:nowrap;}' +
        '.cb-circle-capsule a:hover{border-color:rgba(249,115,22,.55);color:#fdba74;}' +
        '.cb-circle-capsule a[aria-selected="true"]{color:#fff;}';
      document.head.appendChild(style);
    }
  }

  function esc2(s) {
    if (typeof window.esc === 'function') { return window.esc(s); }
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  }
  function colLang() {
    var ls = document.getElementById('langSelect'); var v = ls && ls.value;
    return (v && COL_DICT[v]) ? v : 'zh-TW';
  }

  function injectStyles() {
    if (document.getElementById('cbColStyle')) { return; }
    var css = ''
          + '#cbTopbar{padding-top:env(safe-area-inset-top,0px)!important;}'
          + '#cbTopbarInner{max-width:1200px;margin:0 auto;padding:6px 12px;display:flex;flex-direction:column;gap:6px;box-sizing:border-box;width:100%;}'
          + '#cbTopbarRow1,#cbTopbarRow2{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:nowrap;min-width:0;}'
          + '#cbTopbarTitle{min-width:0;font-size:16px;font-weight:900;color:#38bdf8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}'
          + '#cbTopbarActions{display:flex;align-items:center;gap:6px;flex:0 0 auto;min-width:0;}'
          + '#addonPortfolioBtn,#guestArea{min-height:36px!important;padding:0 10px!important;font-size:12px!important;line-height:1.2;border-radius:999px;white-space:nowrap;flex:0 0 auto;}'
          + '#userArea{display:inline-flex!important;align-items:center;gap:0;flex:0 0 auto;min-width:0;}'
          + '#userArea.hidden{display:none!important;}'
          + '#userBadge{display:inline-flex;align-items:center;max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px!important;line-height:1.2;padding:5px 10px!important;border-radius:999px;}'
          + '#cbTopbarRow2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px;align-items:center;}'
          + '.cb-select,#langSelect,#countrySelect{height:36px!important;min-height:36px!important;padding:0 8px!important;font-size:16px!important;line-height:1.2;border-radius:10px;box-sizing:border-box;width:100%;}'
          + '.cb-country-wrap{display:flex;align-items:center;gap:4px;min-width:0;}'
          + '.cb-country-wrap > select{flex:1 1 auto;min-width:0;}'
          + '.cb-cols{margin:18px 0;text-align:left;}'
      + '.cb-cols-title{margin:0 0 4px;font-size:1.15rem;color:#f1f5f9;font-weight:800;}'
      + '.cb-cols-sub{margin:0 0 12px;font-size:.82rem;color:#9ca3af;line-height:1.6;}'
      + '.cb-col-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px;}'
      + '.cb-col-card{display:flex;align-items:flex-start;gap:12px;text-decoration:none;'
      + 'background:linear-gradient(160deg,rgba(30,32,42,.94),rgba(18,19,26,.96));border:1px solid rgba(255,255,255,.10);'
      + 'border-radius:16px;padding:16px;box-shadow:0 12px 32px rgba(0,0,0,.45);transition:.18s;}'
      + '.cb-col-card:hover{border-color:rgba(249,115,22,.55);transform:translateY(-1px);}'
      + '.cb-col-emoji{font-size:1.7rem;line-height:1;flex:0 0 auto;}'
      + '.cb-col-main{display:flex;flex-direction:column;gap:5px;flex:1;min-width:0;}'
      + '.cb-col-main b{color:#e5e7eb;font-size:.92rem;line-height:1.45;}'
      + '.cb-col-desc{color:#9ca3af;font-size:.78rem;line-height:1.5;}'
      + '.cb-col-go{color:#fb923c;font-weight:800;font-size:.78rem;margin-top:2px;}';
    var st = document.createElement('style'); st.id = 'cbColStyle'; st.textContent = css;
    document.head.appendChild(st);
  }

  function getGuideColumnsBody(wrap) {
      var body = wrap.querySelector(':scope > .cb-cols-body');
      if (body) return body;
      body = document.createElement('div');
      body.className = 'cb-cols-body';
      var box = wrap.querySelector('#cbGuideSearchBox');
      if (box) {
        if (box.nextSibling) wrap.insertBefore(body, box.nextSibling);
        else wrap.appendChild(body);
        return body;
      }
      var promo = wrap.querySelector('#cbPromo');
      if (promo && promo.nextSibling) wrap.insertBefore(body, promo.nextSibling);
      else if (promo) wrap.appendChild(body);
      else wrap.prepend(body);
      return body;
    }

  function renderColumns(force) {
    var wrap = document.getElementById('cbColumns');
    if (!wrap) { return; }
    var lang = colLang();
    var city = getCity();
    var sig = lang + '|' + city + '|' + (getCircle() || '');
    if (!force && wrap.getAttribute('data-lang') === sig) { return; }
    wrap.setAttribute('data-lang', sig);
    ensureCityUI();
    ensureCircleUI();
    ensureGuideSearchUI();
    if (cbGuideQuery.trim()) { renderGuideResults(); return; }
    var d = COL_DICT[lang] || COL_DICT['zh-TW'];
    var arts = articlesFor(city);
    var badgeEl = document.getElementById('cbCityBadge');
    var circle = getCircle();
    if (badgeEl) { 
      var circleInfo = '';
      var clearBtnHtml = '';
      if (circle) {
        var ci = window.CIRCLE_INDEX && window.CIRCLE_INDEX[circle];
        var cEmoji = ci ? ci.emoji : '📍';
        var cName = ci ? ci.name : circle;
        circleInfo = ' · ' + cEmoji + ' ' + cName;
        // 清除圈層篩選按鈕
        clearBtnHtml = '<button id="cbClearCircleBtn" onclick="window.location.href=\'?city=' + city + '\'" style="margin-left:8px;padding:2px 8px;font-size:.65rem;border-radius:999px;background:rgba(249,115,22,.15);border:1px solid rgba(249,115,22,.4);color:#fb923c;font-weight:700;cursor:pointer;line-height:1.4;" title="清除圈層篩選，看全部城市專欄">✕ 清除圈層篩選</button>';
      }
      badgeEl.innerHTML = cityEmoji(city) + ' ' + cityLabel(city) + ' 版' + circleInfo + (arts.length ? ' · ' + arts.length + ' 篇' : ' · 即將上線') + clearBtnHtml; 
    }
    var cards = arts.length
      ? arts.map(function (a) {
        if (a.title) {
          return '<a class="cb-col-card" href="' + esc2(a.href) + '">' +
            '<span class="cb-col-emoji">' + (a.emoji || '📄') + '</span>' +
            '<span class="cb-col-main"><b>' + esc2(a.title) + '</b>' +
            '<span class="cb-col-desc">' + esc2(a.subtitle || '') + '</span>' +
            '<span class="cb-col-go">' + esc2(d.read) + '</span></span></a>';
        }
        if (!a.key) {
          return '<a class="cb-col-card" href="' + esc2(a.href) + '">' +
            '<span class="cb-col-emoji">' + a.emoji + '</span>' +
            '<span class="cb-col-main"><b>' + esc2(cityLabel(city) + ' 專欄') + '</b>' +
            '<span class="cb-col-desc">' + esc2('即將上線') + '</span>' +
            '<span class="cb-col-go">' + esc2(d.read) + '</span></span></a>';
        }
          return '<a class="cb-col-card" href="' + esc2(a.href) + '">' +
            '<span class="cb-col-emoji">' + a.emoji + '</span>' +
            '<span class="cb-col-main"><b>' + esc2(d[a.key]) + '</b>' +
            '<span class="cb-col-desc">' + esc2(d[a.key + 'd']) + '</span>' +
            '<span class="cb-col-go">' + esc2(d.read) + '</span></span>' +
          '</a>';
        }).join('')
      : '<p class="cb-cols-sub">' + esc2('此城市專欄暫無內容，將陸續上線。') + '</p>';
    getGuideColumnsBody(wrap).innerHTML =
      '<h3 class="cb-cols-title">' + esc2(d.head) + '</h3>' +
      '<p class="cb-cols-sub">' + esc2(d.sub) + '</p>' +
      '<div class="cb-col-grid">' + cards + '</div>';
  }

  function buildColumns() {
    var wrap = document.getElementById('cbColumns');
    if (!wrap) {
      var ai = document.querySelector('.ai-hero');
      if (!ai || !ai.parentNode) { return; }
      wrap = document.createElement('div');
      wrap.id = 'cbColumns';
      wrap.className = 'cb-cols';
      /* 插在「置中英雄區塊」(外層 .text-center) 之後，避免卡片文字被置中並維持全寬 */
      var box = null;
      try { box = (ai.closest && ai.closest('.text-center')) || null; } catch (e) {}
      if (box && box.parentNode) { box.parentNode.insertBefore(wrap, box.nextSibling); }
      else if (ai.nextSibling) { ai.parentNode.insertBefore(wrap, ai.nextSibling); }
      else { ai.parentNode.appendChild(wrap); }
    }
    renderColumns(false);
  }

  function boot() {
    bridge();
    injectStyles();
    buildColumns();
    fetchManifest().then(function (m) {
      cbManifest = m;
      window.__cbCircleBoardManifest = m || null;
      renderColumns(true);
    });
    var ls = document.getElementById('langSelect');
    if (ls && !ls.__cbColLang) {
      ls.__cbColLang = true;
      ls.addEventListener('change', function () { renderColumns(true); });
    }
    setInterval(function () { bridge(); buildColumns(); renderColumns(false); }, 1500);
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', boot); } else { boot(); }


})();

/* ==========================================================================
   v20261205_10（2026-12-06，數發部長）
   ① 貼文多圖相簿：橫向捲動 → 響應式網格（手機 2 欄、桌機 5 欄，10 張全亮）
   ② 修復 site_ads 查詢 400（欄位 active → 正確 is_active）
   ========================================================================== */
(function () {
  'use strict';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }

  /* ① 相簿網格覆寫（高權重，覆蓋 index.html 內既有 .gal-scroll/.gal-slide） */
  function injectGalleryCss() {
    if (document.getElementById('cbGalStyle')) { return; }
    var css = ''
      + '.gal-scroll{display:grid !important;grid-template-columns:repeat(2,1fr) !important;gap:8px !important;'
      + 'overflow:visible !important;scroll-snap-type:none !important;padding:0 !important;margin:10px 0 !important;height:auto !important;}'
      + '.gal-scroll::-webkit-scrollbar{display:none !important;}'
      + '.gal-slide{flex:none !important;width:100% !important;height:auto !important;aspect-ratio:1 / 1 !important;'
      + 'border-radius:10px !important;background:#0b0f19 !important;scroll-snap-align:none !important;}'
      + '.gal-slide img{width:100% !important;height:100% !important;max-width:none !important;'
      + 'object-fit:cover !important;border-radius:10px !important;display:block !important;}'
      + '.gal-slide .gal-num{font-size:10px !important;padding:2px 7px !important;}'
      + '.gal-scroll > .gal-slide:only-child{grid-column:1 / -1 !important;aspect-ratio:16 / 10 !important;}'
      + '@media (min-width:768px){.gal-scroll{grid-template-columns:repeat(5,1fr) !important;}}';
    var st = document.createElement('style'); st.id = 'cbGalStyle'; st.textContent = css;
    document.head.appendChild(st);
  }

  /* ②-a 全域 fetch 攔截：任何 site_ads 查詢把 active=eq. 改寫為 is_active=eq. */
  /* 領域 → 其所有 circle_code 清單（取自 index.html 的全域 DOMAINS） */
  function domainCodes(domId) {
    try {
      if (typeof DOMAINS !== 'undefined' && DOMAINS && DOMAINS.length) {
        for (var i = 0; i < DOMAINS.length; i++) {
          if (DOMAINS[i].id === domId && DOMAINS[i].circles) {
            return DOMAINS[i].circles.map(function (c) { return c.code; });
          }
        }
      }
    } catch (e) {}
    return [];
  }
  function patchFetch() {
    var _f = window.fetch;
    if (typeof _f !== 'function' || _f.__cbPatched) { return; }
    var patched = function (input, init) {
      var url = '';
      try {
        url = (typeof input === 'string') ? input : (input && input.url) || String(input);
        /* ②-a-1 forum_posts 的 domain_id 篩選修正：
           DB 的 domain_id 多為 null（貼文實際只填 circle_code），
           導致「選領域/圈層 → 尚無貼文」的假空集合。改為：
             ‧ 已指定 circle_code → 直接丟棄不可靠的 domain_id 條件；
             ‧ 僅指定領域      → 改以該領域所有 circle_code 的 in.() 集合查詢。 */
        if (url && url.indexOf('forum_posts') !== -1 && /[?&]domain_id=eq\./.test(url)) {
          var dm = url.match(/[?&]domain_id=eq\.([A-Za-z_]+)/);
          var domId = dm && dm[1];
          var codes = domId ? domainCodes(domId) : [];
          var hasCircle = /[?&]circle_code=eq\./.test(url);
          var rewritten = null;
          if (hasCircle) {
            rewritten = url.replace(/[?&]domain_id=eq\.[A-Za-z_]+/, '');
          } else if (codes.length) {
            rewritten = url.replace(/([?&])domain_id=eq\.[A-Za-z_]+/, '$1circle_code=in.(' + codes.join(',') + ')');
          }
          if (rewritten && rewritten !== url) {
            if (typeof input === 'string') { input = rewritten; url = rewritten; }
            else if (window.Request) { input = new Request(rewritten, input); url = rewritten; }
          }
        }
        if (url && url.indexOf('site_ads') !== -1 && /[?&]active=eq\./.test(url)) {
          var fixed = url.replace(/([?&])active=eq\./, '$1is_active=eq.');
          if (typeof input === 'string') { input = fixed; url = fixed; }
          else if (window.Request) { input = new Request(fixed, input); url = fixed; }
        }
        /* ②-a-2 排除「專欄民意計分列」：guide_feedback.js 會為每篇 posts/*.html
           在 forum_posts 建立一列 post_type='GUIDE_FEEDBACK' 的計分紀錄。
           （★ 該列必須 is_hidden=false —— 因為 RLS 對 anon 的政策等同 is_hidden=false，
             設 true 會讓讀者完全讀不到自己的票數；故改用前端攔截器排除。）
           若不清掉，這些計分列會混進佈告欄列表，且 typeChip() 查不到對應型別時
           會 fallback 成「❓ 問答」，讓版面出現一堆看不懂的假問答。
           已指定 post_type=eq.XXX 的查詢本就排除它們，故只在無 post_type 條件時補上。 */
        var _m = ((init && init.method) || 'GET').toUpperCase();
        if (_m === 'GET' && url && url.indexOf('forum_posts') !== -1 && !/[?&]post_type=/.test(url)) {
          var sep = (url.indexOf('?') === -1) ? '?' : '&';
          var excl = url + sep + 'post_type=neq.' + 'GUIDE_FEEDBACK';
          if (typeof input === 'string') { input = excl; url = excl; }
          else if (window.Request) { input = new Request(excl, input); url = excl; }
        }
      } catch (e) { /* 保底：不改寫，照原樣送出 */ }
      return _f.call(this, input, init).then(function (resp) {
        try {
          /* 優雅降級：anon 讀 users_profile 被拒（42501/401）時回空集合，消除紅色錯誤
             （未授權時本就取不到資料；未來 DB 授權後此分支自動失效） */
          if (resp && resp.status === 401 && url.indexOf('users_profile') !== -1) {
            return new Response('[]', { status: 200, statusText: 'OK', headers: { 'Content-Type': 'application/json' } });
          }
        } catch (e) {}
        return resp;
      });
    };
    patched.__cbPatched = true;
    window.fetch = patched;
  }

  /* ②-b 以正確欄位重定義 loadAds（inline 版用錯 active 欄位 → 400） */
  function fixedLoadAds() {
    var slot = document.getElementById('adSlot');
    if (!slot || !window.sbClient) { return; }
    var np = window.EdgeResilience && window.EdgeResilience.getNetworkProfile ? window.EdgeResilience.getNetworkProfile() : null;
    if (np && np.lite) { slot.classList.add('hidden'); return; }
    return window.sbClient.from('site_ads').select('*').eq('is_active', true).limit(3).then(function (r) {
      var data = r && r.data;
      if (!data || !data.length) { slot.classList.add('hidden'); return; }
      var dest = (typeof window.cbCircleHref === 'function') ? window.cbCircleHref()
                : ((typeof window.funnelUrl === 'function') ? window.funnelUrl() : 'https://taichung-ai-dev.github.io/taichung-dating-mvp/');
      slot.innerHTML = data.map(function (a) {
        return '<div class="flex flex-wrap justify-between items-center gap-3">'
          + '<div><b>' + esc(a.title || '站長推薦') + '</b>'
          + '<div class="text-xs opacity-80">' + esc(a.subtitle || '同圈同頻，遇見真正懂你的人') + '</div></div>'
          + '<a href="' + esc(dest) + '" class="btn btn-primary" style="background:#f97316">前往交友主站 →</a></div>';
      }).join('');
      slot.classList.remove('hidden');
    }, function () { slot.classList.add('hidden'); });
  }

  /* 立即安裝（parse 期執行，早於 addon.js 的 DOMContentLoaded 查詢，才能即時攔到 400/401） */
  injectGalleryCss();
  patchFetch();
  window.loadAds = fixedLoadAds;

  function boot() {
    try { fixedLoadAds(); } catch (e) {}   /* 用正確欄位補載一次廣告 */
    setInterval(function () {               /* 持續維持：相簿樣式存在、loadAds 為修正版 */
      injectGalleryCss();
      if (window.loadAds !== fixedLoadAds) { window.loadAds = fixedLoadAds; }
    }, 2000);
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', boot); } else { boot(); }
})();

/* ==========================================================================
   v20261207_2（2026-12-07，數發部長）
   「官方 1 分鐘導覽短影音」展示區塊（YouTube Shorts：hQHAFpkSWt4）
   ---------------------------------------------------------------------------
   ① 位置：「💘 36 生活圈層靈魂測驗」卡片正下方、「📚 精選生活圈專欄」標題正上方。
      ※ soul_quiz.js 的 place() 會強制把 #soulQuizEntry 緊貼在 #cbColumns 之前
        （條件 entry.nextElementSibling === cols），因此本區塊必須落在
        #cbColumns「內部的最頂端」，視覺上才會剛好夾在兩者之間且長期穩定。
      ※ renderColumns() 會覆寫 #cbColumns.innerHTML → 以 MutationObserver 監看，
        在 microtask（畫面重繪前）即時把同一個節點插回，播放器不會被重建或閃爍。
   ② 版面：深色毛玻璃卡片；桌機雙欄（播放器 280px ＋ 右側亮點導覽與分享鈕）；
      手機（≤768px）自動改單欄、播放器置中，390×844 不溢出。
   ③ 加值：🔗 複製短片連結（clipboard API ＋ execCommand 後備）＋ VideoObject JSON-LD
      （真實 metadata：uploadDate 2026-12-07T07:52:17-08:00、duration PT1M11S）。
   ※ 不觸及 OAuth / 網址列 token；未改動 index.html 主結構（僅版本號）。
   ========================================================================== */
(function () {
  'use strict';

  var VID = 'hQHAFpkSWt4';
  var SHARE_URL = 'https://www.youtube.com/shorts/' + VID;   /* 分享用 */
  var EMBED_URL = 'https://www.youtube.com/embed/' + VID;    /* 內嵌播放 */
  var VIDEO_TITLE = '台中練後高蛋白+夜跑補給+巷弄探店｜36生活圈層測驗｜VibeCoding #Shorts';

  /* ---- 9 語系文案（與 COL_DICT 同語系集；未知語系回退 zh-TW）---- */
  var DICT = {
    'zh-TW': { head: '🎬 官方 1 分鐘導覽短片 & 站內工具實戰手冊',
          sub: '60 秒看懂圈圈板：在地生活避雷指南 ＋ AI 創作與獨立工具展示牆',
          guideTitle: '📖 新手 3 分鐘圖文教學（點擊直接看圖解）',
          copy: '🔗 複製短片連結分享給朋友', copied: '✅ 已複製短片連結！' },
    'ja': { head: '🎬 公式 1分ツアー動画',
      sub: '60秒でわかるサークルボード：3つの生活サークル実測＋ソウル原型診斷。',
      h1: '🍜 路地裏グルメ探訪ガイド｜本當に美味しい人だけが知る隠れ家5軒',
      h2: '💻 中科 仕事帰り充電マップ｜エンジニアの時間無制限カフェとコンセント',
      h3: '💪 トレ後ハイプロテイン｜原形ステーキ35g・マクロスをグラム單位で',
      h4: '💘 36生活サークル ソウル診斷｜10秒で味覚とトレーニング原型が見える',
      copy: '🔗 動畫リンクをコピーして共有', copied: '✅ リンクをコピーしました！',
      note: 'スマホでの視聴がおすすめ｜縦9:16 HD' },
    'en': { head: '🎬 Official 1-Minute Tour',
      sub: 'See what Circle Board is in 60 seconds — three circle field guides plus the soul-archetype quiz.',
      h1: '🍜 Alley Foodie Guide | 5 hidden gems only real foodies know',
      h2: '💻 CTSP After-Work Recharge Map | Unlimited-hour coffee & outlets',
      h3: '💪 Post-Workout Protein | 35g whole-cut steak, macros to the gram',
      h4: '💘 36 Circle Soul Quiz | See your palate & training archetype in 10s',
      copy: '🔗 Copy the video link to share', copied: '✅ Link copied!',
      note: 'Best viewed on mobile | Vertical 9:16 HD' },
    'ko': { head: '🎬 공식 1분 투어 영상',
      sub: '60초로 보는 서클보드: 3대 생활 서클 실측 + 36 소울 원형 테스트.',
      h1: '🍜 골목 맛집 탐방 가이드｜진짜 미식가만 아는 숨은 맛집 5곳',
      h2: '💻 중커 퇴근 후 충전 지도｜엔지니어의 시간무제한 카페와 콘센트',
      h3: '💪 운동 후 고단백 보급｜원육 스테이크 35g, 그램 단위 매크로',
      h4: '💘 36 생활 서클 소울 테스트｜10초 만에 미각·운동 원형 확인',
      copy: '🔗 영상 링크 복사해서 공유', copied: '✅ 링크를 복사했습니다!',
      note: '모바일 시청 추천｜세로 9:16 HD' },
    'vi': { head: '🎬 Video tham quan 1 phút chính thức',
      sub: 'Hiểu Circle Board trong 60 giây: 3 cộng đồng thực đo + trắc nghiệm nguyên mẫu.',
      h1: '🍜 Cẩm nang quán ăn trong hẻm | 5 quán ẩn chỉ dân sành ăn biết',
      h2: '💻 Bản đồ sạc sau giờ làm ở khu KHCN | Cà phê không giới hạn giờ, có ổ cắm',
      h3: '💪 Protein sau tập | Bít tết nguyên khối 35g, macro chính xác từng gam',
      h4: '💘 Trắc nghiệm 36 cộng đồng | 10 giây thấy nguyên mẫu khẩu vị & tập luyện',
      copy: '🔗 Sao chép liên kết video để chia sẻ', copied: '✅ Đã sao chép liên kết!',
      note: 'Xem trên điện thoại rõ hơn | Dọc 9:16 HD' },
    'th': { head: '🎬 วิดีโอแนะนำ 1 นาทีอย่างเป็นทางการ',
      sub: 'เข้าใจ Circle Board ใน 60 วินาที: 3 กลุ่มไลฟ์สไตล์ + แบบทดสอบต้นแบบ',
      h1: '🍜 คู่มือตะลุยร้านในซอย | 5 ร้านลับที่นักกินตัวจริงเท่านั้นที่รู้',
      h2: '💻 แผนที่ชาร์จพลังหลังเลิกงานย่านวิทยาศาสตร์ | คาเฟ่ไม่จำกัดเวลา มีปลั๊ก',
      h3: '💪 โปรตีนหลังเวท | สเต๊กชิ้นเต็ม 35g แม่นยำถึงกรัม',
      h4: '💘 แบบทดสอบ 36 กลุ่มไลฟ์สไตล์ | 10 วินาทีเห็นต้นแบบรสชาติและการออกกำลัง',
      copy: '🔗 คัดลอกลิงก์วิดีโอไปแชร์', copied: '✅ คัดลอกลิงก์แล้ว!',
      note: 'ดูบนมือถือชัดกว่า | แนวตั้ง 9:16 HD' },
    'id': { head: '🎬 Video tur 1 menit resmi',
      sub: 'Pahami Circle Board dalam 60 detik: 3 lingkar gaya hidup + kuis arketipe.',
      h1: '🍜 Panduan Kuliner Gang | 5 tempat tersembunyi yang hanya diketahui pencinta kuliner',
      h2: '💻 Peta recharge sepulang kerja kawasan sains | Kafe tanpa batas waktu, ada colokan',
      h3: '💪 Protein pasca-latihan | Steak utuh 35g, makro presisi per gram',
      h4: '💘 Kuis 36 Lingkar | 10 detik lihat arketipe selera & latihanmu',
      copy: '🔗 Salin tautan video untuk dibagikan', copied: '✅ Tautan disalin!',
      note: 'Lebih jelas di ponsel | Vertikal 9:16 HD' },
    'fil': { head: '🎬 Opisyal na 1-Minutong Tour Video',
      sub: 'Alamin ang Circle Board sa 60 segundo: 3 circle field guide + soul-archetype quiz.',
      h1: '🍜 Gabay sa Alley Foodie | 5 tagong kainan na alam lang ng tunay na foodie',
      h2: '💻 Recharge map pagkatapos ng trabaho sa science park | Walang limitasyong kape, may saksakan',
      h3: '💪 Protein pagkatapos ng workout | Buong steak 35g, eksaktong macros',
      h4: '💘 36 Circle Soul Quiz | 10 segundo, makita ang archetype ng panlasa at training',
      copy: '🔗 Kopyahin ang link ng video para ibahagi', copied: '✅ Nakopya ang link!',
      note: 'Mas malinaw sa mobile | Vertical 9:16 HD' },
    'hi': { head: '🎬 आधिकारिक 1 मिनट का टूर वीडियो',
      sub: '60 सेकंड में Circle Board समझें: 3 लाइफ़स्टाइल सर्कल + 36 सोल-आर्किटाइप क्विज़।',
      h1: '🍜 गली फूडी गाइड | 5 छिपे ठिकाने जो सिर्फ असली फूडी जानते हैं',
      h2: '💻 साइंस पार्क के बाद रिचार्ज मैप | बिना समय-सीमा वाला कैफ़े, सॉकेट के साथ',
      h3: '💪 वर्कआउट के बाद प्रोटीन | पूरा स्टेक 35g, ग्राम तक सटीक मैक्रो',
      h4: '💘 36 सर्कल सोल क्विज़ | 10 सेकंड में अपना स्वाद व ट्रेनिंग आर्किटाइप देखें',
      copy: '🔗 शेयर करने के लिए वीडियो लिंक कॉपी करें', copied: '✅ लिंक कॉपी हो गया!',
      note: 'मोबाइल पर ज़्यादा साफ़ | वर्टिकल 9:16 HD' }
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  }
  function lang() {
    var ls = document.getElementById('langSelect');
    var v = ls && ls.value;
    return (v && DICT[v]) ? v : 'zh-TW';
  }

  /* ---- ① VideoObject 結構化資料（JSON-LD）---- */
  function injectLd() {
    if (document.getElementById('cbVideoLd')) { return; }
    var ld = {
      '@context': 'https://schema.org',
      '@type': 'VideoObject',
      'name': VIDEO_TITLE,
      'description': '60 秒看懂圈圈板 Circle Board：台中巷弄探店避坑表、中科下班充電地圖、練後高蛋白補給三大生活圈實測，以及 10 秒測出你的 36 生活圈層靈魂原型。',
      'thumbnailUrl': [
        'https://i.ytimg.com/vi/' + VID + '/maxresdefault.jpg',
        'https://i.ytimg.com/vi/' + VID + '/hqdefault.jpg'
      ],
      'uploadDate': '2026-12-07T07:52:17-08:00',
      'duration': 'PT1M11S',
      'contentUrl': SHARE_URL,
      'embedUrl': EMBED_URL,
      'url': SHARE_URL,
      'inLanguage': 'zh-TW',
      'isFamilyFriendly': true,
      'publisher': {
        '@type': 'Organization',
        'name': '圈圈板 Circle Board',
        'url': 'https://taichung-ai-dev.github.io/circle-board/'
      }
    };
    var s = document.createElement('script');
    s.id = 'cbVideoLd';
    s.type = 'application/ld+json';
    s.textContent = JSON.stringify(ld);
    document.head.appendChild(s);
  }

  /* ---- ② 樣式 ---- */
  function injectCss() {
    if (document.getElementById('cbPromoStyle')) { return; }
    var css = ''
      + '.cb-promo{margin:0 0 20px;padding:16px;border-radius:18px;text-align:left;'
      + 'background:linear-gradient(160deg,rgba(30,32,42,.94),rgba(18,19,26,.96));'
      + 'border:1px solid rgba(255,255,255,.10);box-shadow:0 12px 32px rgba(0,0,0,.45);'
      + '-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);}'
      + '.cb-promo-head{margin:0 0 4px;font-size:1.15rem;color:#f1f5f9;font-weight:800;}'
      + '.cb-promo-sub{margin:0 0 14px;font-size:.82rem;color:#9ca3af;line-height:1.6;}'
      + '.cb-promo-body{display:flex;gap:22px;align-items:stretch;}'
            + '.cb-promo-player{flex:0 0 auto;width:280px;max-width:280px;}'
            + '.cb-promo-frame{position:relative;width:100%;aspect-ratio:9 / 16;border-radius:14px;'
            + 'overflow:hidden;background:#0b0f19;border:1px solid rgba(255,255,255,.10);'
            + 'box-shadow:0 8px 24px rgba(0,0,0,.5);}'
            + '.cb-promo-frame iframe{position:absolute;top:0;left:0;width:100%;height:100%;border:0;display:block;}'
            + '@supports not (aspect-ratio: 9 / 16){.cb-promo-frame{height:0;padding-bottom:177.78%;}}'
            + '.cb-promo-side{flex:1 1 0%;width:100%;min-width:0;justify-content:space-between;display:flex;flex-direction:column;gap:12px;}'
            + '.cb-promo-guide-block{display:flex;flex-direction:column;gap:10px;}'
            + '.cb-promo-guide-head{font-size:.95rem;color:#f1f5f9;font-weight:900;letter-spacing:.2px;}'
            + '.cb-promo-guides{width:100%;display:flex;flex-direction:column;gap:14px;}'
            + '.cb-promo-guide-card{display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;padding:18px 20px;border:1px solid rgba(255,255,255,.10);border-radius:14px;background:linear-gradient(160deg,rgba(255,255,255,.075),rgba(255,255,255,.035));text-decoration:none;color:#e5e7eb;transition:.16s;min-width:0;}'
            + '.cb-promo-guide-card:hover{border-color:rgba(249,115,22,.65);background:linear-gradient(160deg,rgba(249,115,22,.14),rgba(255,255,255,.04));transform:translateY(-1px);}'
            + '.cb-promo-guide-emoji{flex:0 0 34px;width:34px;height:34px;display:grid;place-items:center;font-size:1.3rem;border-radius:11px;background:rgba(249,115,22,.14);border:1px solid rgba(249,115,22,.28);}'
            + '.cb-promo-guide-main{flex:1 1 auto;min-width:0;display:block;}'
                  + '.cb-promo-guide-title{display:block;font-size:.95rem;font-weight:900;color:#fff;line-height:1.4;}'
                  + '.cb-promo-guide-desc{font-size:.8rem;color:#9ca3af;line-height:1.55;margin-top:4px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;}'
            + '.cb-promo-guide-arrow{flex:0 0 auto;color:#fb923c;font-weight:900;font-size:1.1rem;}'
            + '.cb-promo-guide-empty{font-size:.8rem;color:#9ca3af;margin:0;}'
            + '.cb-promo-list{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:9px;}'
      + '.cb-promo-list li{font-size:.83rem;color:#cbd5e1;line-height:1.55;}'
      + '.cb-promo-actions{margin-top:auto;padding-top:8px;display:flex;flex-wrap:wrap;align-items:center;gap:10px;}'
      + '.cb-promo-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;border:0;'
      + 'padding:10px 16px;border-radius:999px;font-size:.82rem;font-weight:800;color:#fff;line-height:1.2;'
      + 'background:linear-gradient(135deg,#f97316,#ef4444);box-shadow:0 6px 18px rgba(249,115,22,.35);'
      + 'transition:transform .16s,filter .16s;}'
      + '.cb-promo-btn:hover{transform:translateY(-1px);filter:brightness(1.06);}'
      + '.cb-promo-note{font-size:.72rem;color:#6b7280;line-height:1.5;}'
      + '.cb-promo-thumb{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#0b0f19;}'
      + '.cb-promo-play{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:64px;height:64px;'
      + 'border-radius:50%;border:0;background:rgba(239,68,68,.92);color:#fff;font-size:26px;line-height:1;cursor:pointer;'
      + 'display:flex;align-items:center;justify-content:center;box-shadow:0 8px 24px rgba(239,68,68,.45);'
      + 'transition:transform .16s,filter .16s;}'
      + '.cb-promo-play:hover{transform:translate(-50%,-50%) scale(1.08);filter:brightness(1.08);}'
      + '@media (max-width:768px){'
      + '.cb-promo{padding:14px;}'
      + '.cb-promo-body{flex-direction:column;align-items:center;gap:16px;}'
      + '.cb-promo-player{width:min(100%,300px);max-width:300px;}'
      + '.cb-promo-side{width:100%;align-items:stretch;}'
      + '.cb-promo-actions{justify-content:center;text-align:center;}'
      + '.cb-promo-btn{width:100%;}'
      + '}';
    var st = document.createElement('style');
    st.id = 'cbPromoStyle';
    st.textContent = css;
    document.head.appendChild(st);
  }

  /* ---- ③ 區塊內容 ---- */
  function build(lg) {
    var d = DICT[lg] || DICT['zh-TW'];
    return ''
      + '<h3 class="cb-promo-head">' + esc(d.head) + '</h3>'
      + '<p class="cb-promo-sub">' + esc(d.sub) + '</p>'
      + '<div class="cb-promo-body">'
      +   '<div class="cb-promo-player">'
      +     '<div class="cb-promo-frame">'
      +       '<img id="cbPromoThumb" class="cb-promo-thumb" src="https://i.ytimg.com/vi/' + VID + '/hqdefault.jpg" alt="' + esc(VIDEO_TITLE) + '" />'
      +       '<button type="button" class="cb-promo-play" id="cbPromoPlay" aria-label="播放導覽短片">▶</button>'
      +     '</div>'
      +   '</div>'
      + '<div class="cb-promo-side">'
      +     '<div class="cb-promo-guide-block">'
      + '<div class="cb-promo-guide-head">' + esc(d.guideTitle || '📖 新手 3 分鐘圖文教學（點擊直接看圖解）') + '</div>'
      + '<div id="cbPromoGuideList" class="cb-promo-guides"></div>'
      +     '</div>'
      +     '<div class="cb-promo-actions">'
      +       '<button type="button" class="cb-promo-btn" id="cbPromoCopy"'
      +       ' data-copy="' + esc(d.copy) + '" data-copied="' + esc(d.copied) + '">' + esc(d.copy) + '</button>'
      +     '</div>'
      +   '</div>'
      + '</div>';
}

  var DEFAULT_GUIDES = [
    { href:'posts/indie-dev-tool-testing-guide.html', emoji:'🧰', title:'獨立開發者去哪找真實用戶互測？', subtitle:'Side Project 與 Vibe Coding 工具免費曝光與互測實測' },
    { href:'posts/ai-portfolio-showcase-guide.html', emoji:'🤖', title:'AI 創作提示詞與作品怎麼整理不亂？', subtitle:'AI 作品集名片與 Suno／Midjourney 展示實測' }
  ];

  function collectGuides() {
    var m = window.__cbCircleBoardManifest;
    if (!m || !m.cities) return [];
    var seen = {};
    var out = [];
    Object.keys(m.cities).forEach(function (c) {
      var arts = (m.cities[c] && m.cities[c].articles) || [];
      arts.forEach(function (a) {
        if (!a || !a.href || a.GCM_INTERACTIVE !== true) return;
        if (seen[a.href]) return;
        seen[a.href] = true;
        out.push({ href:a.href, emoji:a.emoji || '🧰', title:a.title || a.href, subtitle:a.subtitle || '' });
      });
    });
    return out;
  }
  function getGuides() {
    if (!window.__cbCircleBoardManifest) return DEFAULT_GUIDES;
    var guides = collectGuides();
    return guides.length ? guides : [];
  }
  function guideCard(g) {
    return '<a class="cb-promo-guide-card" href="' + esc(g.href) + '">' +
      '<span class="cb-promo-guide-emoji" aria-hidden="true">' + esc(g.emoji || '🧰') + '</span>' +
      '<span class="cb-promo-guide-main">' +
        '<span class="cb-promo-guide-title">' + esc(g.title || '') + '</span>' +
        '<span class="cb-promo-guide-desc">' + esc(g.subtitle || '') + '</span>' +
      '</span>' +
      '<span class="cb-promo-guide-arrow" aria-hidden="true">→</span>' +
    '</a>';
  }
  function syncGuides() {
    var list = document.getElementById('cbPromoGuideList');
    if (!list) return;
    var guides = getGuides();
    var sig = guides.map(function (g) { return g.href; }).join('|');
    if (list.getAttribute('data-sig') === sig) return;
    list.setAttribute('data-sig', sig);
    list.innerHTML = guides.length
      ? guides.map(guideCard).join('')
      : '<p class="cb-promo-guide-empty">目前站內工具手冊即將上線。</p>';
  }

  /* ---- 複製短片連結（clipboard API ＋ execCommand 後備）---- */
  function legacyCopy(t) {
    try {
      var ta = document.createElement('textarea');
      ta.value = t;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }
  function copyText(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(t).then(
        function () { return true; },
        function () { return legacyCopy(t); }
      );
    }
    return Promise.resolve(legacyCopy(t));
  }
  function bindCopy(root) {
    var btn = root && root.querySelector ? root.querySelector('#cbPromoCopy') : null;
    if (!btn || btn.__cbBound) { return; }
    btn.__cbBound = true;
    btn.addEventListener('click', function () {
      copyText(SHARE_URL).then(function (ok) {
        if (!ok) { return; }
        if (window.showToast) { try { window.showToast(btn.getAttribute('data-copied')); return; } catch (e) {} }
        btn.textContent = btn.getAttribute('data-copied') || '✅';
        clearTimeout(btn.__cbT);
        btn.__cbT = setTimeout(function () {
          btn.textContent = btn.getAttribute('data-copy') || '';
        }, 1800);
      });
    });
  }

  /* ---- ②-b Click-to-Play：未點擊前不建立 iframe（首屏速度）---- */
  function playPromo(root){
    var frame = root && root.querySelector ? root.querySelector('.cb-promo-frame') : null;
    if(!frame || frame.dataset.played === '1'){ return; }
    frame.dataset.played = '1';
    var iframe = document.createElement('iframe');
    iframe.src = 'https://www.youtube-nocookie.com/embed/' + VID + '?autoplay=1&rel=0';
    iframe.title = VIDEO_TITLE;
    iframe.loading = 'lazy';
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframe.allowFullscreen = true;
    iframe.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;border:0;display:block;';
    frame.innerHTML = '';
    frame.appendChild(iframe);
  }
  function bindPromoPlay(root){
    var btn = root && root.querySelector ? root.querySelector('#cbPromoPlay') : null;
    if(!btn || btn.__cbBound){ return; }
    btn.__cbBound = true;
    btn.addEventListener('click', function(){ playPromo(root); });
  }

  /* ---- ④ 位置維護 ---- */
  var PROMO = null;   /* 保留同一節點參照 → #cbColumns.innerHTML 被覆寫後插回時，iframe 不會重建 */

  function ensure() {
      var cols = document.getElementById('cbColumns');
      if (!cols) { return null; }
      if (!PROMO) {
        PROMO = document.createElement('div');
        PROMO.id = 'cbPromo';
        PROMO.className = 'cb-promo';
      }
      if (PROMO.parentNode !== cols || cols.firstChild !== PROMO) {
        cols.insertBefore(PROMO, cols.firstChild);
      }
      var lg = lang();
      if (PROMO.getAttribute('data-lang') !== lg) {
        PROMO.setAttribute('data-lang', lg);
        PROMO.innerHTML = build(lg);
        bindCopy(PROMO);
        bindPromoPlay(PROMO);
        syncGuides();
      }
      return PROMO;
    }

  function observe() {
    var cols = document.getElementById('cbColumns');
    if (!cols || cols.__cbPromoObs) { return; }
    try {
      cols.__cbPromoObs = new MutationObserver(function () {
        /* renderColumns() 覆寫 innerHTML 時，於 microtask（重繪前）把同一節點插回 */
        if (!PROMO || PROMO.parentNode !== cols || cols.firstChild !== PROMO) {
          try { ensure(); } catch (e) {}
        }
      });
      cols.__cbPromoObs.observe(cols, { childList: true });
    } catch (e) {}
  }

  function tick() {
      injectCss();
      observe();
      ensure();
      syncGuides();
    }

  function boot() {
    injectCss();
    injectLd();
    tick();
    setInterval(tick, 1200);
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', boot); } else { boot(); }
})();

/* ==========================================================================
   v20261208_1（2026-12-08，數發部長）
   圈圈板首頁「討論區容器」優化 ＋ 留言寫入源頭修復
   --------------------------------------------------------------------------
   ① 留言摺疊：單篇超過 3 則留言 → 只顯示前 3 則，其餘折疊為
      「展開全部 X 則留言 ▼」按鈕（可再收起）。採包裝 loadComments() 於
      渲染後就地摺疊，不動 index.html 主結構。
   ② 發文類型動態欄位提示：切換「🤝 同城純面交市集 / 🤖 AI 創作展示」時，
      在輸入欄下方動態顯示對應欄位提示，並以 class 標示「該填哪一格」。
      （包裝既有 updatePostGuide()，不覆寫其使用規則文案。）
   ③ ★ 留言寫入源頭修復：index.html 的 postComment() 送了 forum_comments
      「不存在」的 author_name 欄位 → 實測回 PGRST204
      （Could not find the 'author_name' column of 'forum_comments'），
      導致圈圈板留言功能「從來沒有一次寫入成功」。此處以正確欄位改寫，
      並沿用站內自己的 checkDanger() 防詐。
   ※ 鐵律：不觸及 OAuth；僅讀 currentUser 取得 author_id。
   ========================================================================== */
(function () {
  'use strict';

  function q(id) { return document.getElementById(id); }
  function getUser() {
    try { if (typeof currentUser !== 'undefined' && currentUser && currentUser.id) { return currentUser; } } catch (e) {}
    return window.currentUser || null;
  }
  function getSb() {
    try { if (window.sbClient) { return window.sbClient; } if (typeof sbClient !== 'undefined') { return sbClient; } } catch (e) {}
    return null;
  }
  function dangerCheck(t) {
    try { if (typeof checkDanger === 'function') { return checkDanger(t) || []; } } catch (e) {}
    var low = String(t || '').toLowerCase();
    return ['假賣貨便', '先匯款', '投資穩賺', '穩賺不賠', '高報酬', '保證獲利', '轉帳到',
      'bit.ly', 'tinyurl', 'goo.gl', 'reurl.cc', '短網址']
      .filter(function (w) { return low.indexOf(w.toLowerCase()) !== -1; });
  }

  /* ---------------- 樣式 ---------------- */
  function injectStyles() {
    if (document.getElementById('cbDiscStyle')) { return; }
    var css = ''
      + '.cb-type-hint{margin:2px 0 10px;padding:10px 13px;border-radius:10px;font-size:.83rem;line-height:1.65;'
      + 'color:#e5e7eb;background:rgba(249,115,22,.10);border-left:3px solid #f97316;}'
      + '.cb-type-hint b{color:#fb923c;}'
      + '.cb-need{border-color:#34d399 !important;box-shadow:0 0 0 2px rgba(52,211,153,.22) !important;}'
      + '.cb-dim{opacity:.45;}'
      + '.cb-more-cm{display:block;width:100%;margin:8px 0 10px;padding:9px 12px;cursor:pointer;'
      + 'border-radius:10px;border:1px dashed rgba(255,255,255,.25);background:rgba(255,255,255,.045);'
      + 'color:#fb923c;font-size:.84rem;font-weight:700;}'
      + '.cb-more-cm:hover{background:rgba(249,115,22,.12);}';
    var s = document.createElement('style');
    s.id = 'cbDiscStyle';
    s.textContent = css;
    document.head.appendChild(s);
  }

  /* ---------------- ① 留言摺疊 ---------------- */
  var FOLD_LIMIT = 3;
  var EXPANDED = {};

  function foldComments(postId, box) {
    try {
      if (!box) { return; }
      var all = box.querySelectorAll('.comment');
      var old = box.querySelector('.cb-more-cm');
      if (all.length <= FOLD_LIMIT) {
        if (old && old.parentNode) { old.parentNode.removeChild(old); }
        return;
      }
      var exp = !!EXPANDED[postId];
      for (var i = FOLD_LIMIT; i < all.length; i++) { all[i].style.display = exp ? '' : 'none'; }
      if (!old) {
        old = document.createElement('button');
        old.type = 'button';
        old.className = 'cb-more-cm';
        var anchor = box.querySelector('input[id^="ci-"]');
        var row = anchor ? anchor.parentNode : null;
        if (row && row.parentNode) { row.parentNode.insertBefore(old, row); }
        else { box.appendChild(old); }
        old.addEventListener('click', function () {
          EXPANDED[postId] = !EXPANDED[postId];
          foldComments(postId, box);
        });
      }
      old.textContent = exp
        ? '收起留言 ▲（共 ' + all.length + ' 則）'
        : '展開全部 ' + all.length + ' 則留言 ▼';
    } catch (e) { /* 保底：摺疊失敗不影響留言顯示 */ }
  }

  function wrapLoadComments() {
    if (typeof window.loadComments !== 'function' || window.loadComments.__cbFoldWrapped) { return false; }
    var _lc = window.loadComments;
    var w = function (postId, box) {
      var r = _lc.apply(this, arguments);
      var after = function () { try { foldComments(postId, box); } catch (e) {} };
      if (r && typeof r.then === 'function') { return r.then(function (v) { after(); return v; }); }
      after();
      return r;
    };
    w.__cbFoldWrapped = true;
    window.loadComments = w;
    return true;
  }

  /* ---------------- ③ 留言寫入源頭修復 ---------------- */
  function fixedPostComment(postId) {
    var u = getUser();
    if (!u) { alert('請先登入（Lv.1+）才能留言'); return; }
    var input = q('ci-' + postId);
    var text = input ? String(input.value || '').trim() : '';
    if (!text) { return; }
    var bad = dangerCheck(text);
    if (bad.length) { alert('⚠️ 留言含高風險關鍵字已攔截：' + bad.join('、') + '（第一階段純面交、零金流）'); return; }
    var sb = getSb();
    if (!sb) { alert('留言失敗：連線尚未就緒，請重新整理後再試。'); return; }
    if (!window.EdgeResilience || typeof window.EdgeResilience.withInFlight !== 'function') {
      alert('留言失敗：防抖外掛未就緒，請重新整理後再試。');
      return;
    }
    /* ★ 1.5s in-flight lock：固定安裝函式不會被 1.5s 重裝覆蓋；同一貼文/同人/同文字只送一次。 */
    return window.EdgeResilience.withInFlight(
      'cb:comment:' + postId + ':' + u.id + ':' + text,
      function () {
        return sb.from('forum_comments').insert({ post_id: postId, author_id: u.id, content: text })
          .then(function (r) {
            if (r && r.error) { alert('留言失敗：' + r.error.message); return; }
            if (window.EdgeResilience) window.EdgeResilience.invalidateRead('forum_comments');
            if (input) { input.value = ''; }
            window.loadComments(postId, document.getElementById('cm-' + postId));
          }, function (e) { alert('留言失敗：' + (e && e.message || e)); });
      },
      { cooldownMs: 1500 }
    );
  }

  function installPostComment() {
    if (window.postComment === fixedPostComment) { return false; }
    window.postComment = fixedPostComment;
    return true;
  }

  /* ---------------- ② 發文類型動態欄位提示 ---------------- */
  var TIPS = {
    MARKET: {
      title: '🤝 同城純面交市集',
      need: ['postPrice', 'postImage'],
      text: '請填「價格（市集專用）」為新台幣正整數（例：150），並在標題寫明面交地點與時段。'
        + '★ 第一階段政策：純面交、銀貨兩訖、零金流——嚴禁賣貨便／先匯款／外部導購連結。'
    },
    AI_SHOWCASE: {
      title: '🤖 AI 創作展示',
      need: ['postTool', 'postExternal'],
      text: '請填「工具名稱」與「Suno / GitHub 外部連結」；'
        + '封面圖選填：點擊「🖼️ + 自訂封面圖」展開，留空可從內文自動抓圖；'
        + '貼上 YouTube 且留空時不會自動帶入縮圖（播放器與封面會在卡片中處理）。'
    },
    TOOL_TEST: {
      title: '🛠️ 獨立開發與工具互測',
      need: ['postTool', 'postExternal'],
      text: '請填「工具/作品名稱」與「Suno / GitHub / 工具網址」（GitHub Pages／Vercel 等可直接互測）；'
        + '封面圖選填：點擊「🖼️ + 自訂封面圖」展開；留空可從內文自動抓圖。'
        + '貼上 YouTube 且留空時不會自動帶入縮圖（播放器與封面會在卡片中處理）。'
    },
    MEDIA_SHARE: {
      title: '🎬 音樂與影片分享',
      need: ['postExternal', 'postImage'],
      text: '貼上 YouTube 音樂／影片連結（youtube.com、youtu.be、shorts、live、music.youtube.com）'
        + '即可自動產生乾淨播放器；封面圖選填，且不會自動填入 YouTube 縮圖。'
        + '⚠ 禁止張貼先匯款/外部釣魚連結。'
    },
    MEETUP: {
      title: '⚡ 同城拼單揪團',
      need: [],
      text: '請在內容寫明活動時間、地點與費用分攤方式；在內文寫「目前 1/4 人」即可自動生成成團進度條；嚴禁提前匯款/匯訂金，禁止需先付報名費的未經審核活動。'
    },
    QA: {
      title: '❓ 同圈專業問答',
      need: [],
      text: '把問題寫清楚（場域、時間、預算、已試過什麼），同圈層的人更容易給出精準答案。'
    }
  };

  function switchType(t){
    var sel = q('typeSelect');
    if(!sel) return;
    sel.value = t || 'QA';
    applyTypeHint();
    var hint = q('aiHint');
    if(hint) hint.classList.remove('hidden');
  }

  function applyTypeHint() {
    try {
      var box = q('composeBox');
      if (!box) { return; }
      var tyEl = q('typeSelect');
      var ty = tyEl ? (tyEl.value || 'QA') : 'QA';
      var t = TIPS[ty] || TIPS.QA;
      var old = q('cbTypeHint');
      if (old && old.parentNode) { old.parentNode.removeChild(old); }
      var d = document.createElement('div');
      d.id = 'cbTypeHint';
      d.className = 'cb-type-hint';
      d.innerHTML = '<b>' + t.title + '</b>：' + t.text;
      var row = box.querySelector('.flex.flex-wrap.gap-2.mb-2');
      if (row && row.parentNode) { row.parentNode.insertBefore(d, row.nextSibling); }
      else { box.insertBefore(d, box.firstChild); }
      var need = t.need || [];
      ['postPrice', 'postImage', 'postExternal', 'postTool'].forEach(function (id) {
        var el = q(id);
        if (!el) { return; }
        var on = need.indexOf(id) !== -1;
        /* 非相關欄位用 hidden 收合（不整排變暗佔位） */
        el.classList.toggle('hidden', !on);
        el.classList.remove('cb-dim');
      });
      var isMedia = (ty === 'AI_SHOWCASE' || ty === 'TOOL_TEST' || ty === 'MEDIA_SHARE');
      var img = q('postImage');
      var toggle = q('cbImageToggle');
      if (!toggle && img) {
        toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.id = 'cbImageToggle';
        toggle.className = 'cb-image-toggle';
        toggle.textContent = '🖼️ + 自訂封面圖';
        toggle.setAttribute('aria-expanded', 'false');
        toggle.addEventListener('click', function () {
          var el = q('postImage');
          if (!el) return;
          var hidden = el.classList.toggle('hidden');
          toggle.textContent = hidden ? '🖼️ + 自訂封面圖' : '🖼️ 收合圖片';
          toggle.setAttribute('aria-expanded', hidden ? 'false' : 'true');
        });
        if (img.parentNode) img.parentNode.insertBefore(toggle, img.nextSibling);
      }
      if (toggle && img) {
        toggle.classList.toggle('hidden', !isMedia);
        if (isMedia) {
          var hiddenImg = img.classList.contains('hidden');
          toggle.textContent = hiddenImg ? '🖼️ + 自訂封面圖' : '🖼️ 收合圖片';
          toggle.setAttribute('aria-expanded', hiddenImg ? 'false' : 'true');
        }
      }
    } catch (e) { /* 保底 */ }
  }

  function ytId(u){
    try {
      if (!u) return '';
      if (typeof window.cbParseYouTubeId === 'function') return window.cbParseYouTubeId(u);
      var s = String(u);
      var m = s.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?v=|embed\/|shorts\/|live\/))([A-Za-z0-9_-]{11})/);
      if (m) return m[1];
      m = s.match(/^([A-Za-z0-9_-]{11})$/);
      return m ? m[1] : '';
    } catch (e) { return ''; }
  }

  /* 貼上 YouTube → 不自動帶縮圖（只產生播放器）；非 YouTube 圖片 URL 才可自動抓圖 */
  function bindExternalThumb(){
    var ext = q('postExternal');
    var img = q('postImage');
    if (!ext || !img || ext.__cbThumbBound) { return; }
    ext.__cbThumbBound = true;
    ext.addEventListener('input', function () {
      if (ytId(ext.value)) { return; }
      if (!img.value.trim() && typeof window.cbFirstImageUrl === 'function') {
        var auto = window.cbFirstImageUrl(ext.value);
        if (auto) img.value = auto;
      }
    });
  }

  function wrapUpdatePostGuide() {
    if (typeof window.updatePostGuide !== 'function' || window.updatePostGuide.__cbHintWrapped) { return false; }
    var _u = window.updatePostGuide;
    var w = function () {
      var r = _u.apply(this, arguments);
      try { applyTypeHint(); } catch (e) {}
      return r;
    };
    w.__cbHintWrapped = true;
    window.updatePostGuide = w;
    return true;
  }

  /* ---------------- ④ 專欄計分列「不得出現在討論區」的源頭防線 ----------------
     診斷（2026-12-08，以 Performance API 取得網路層鐵證）：
       首屏 loadPosts 的請求為 …&country_code=eq.TW，未帶 post_type=neq.GUIDE_FEEDBACK，
       而 addon.js 的請求則有被攔截器正確加上 → 原因是 sbClient（supabase-js）在
       createClient() 當下就捕獲了原生 fetch，早於本外掛的 patchFetch()，
       因此「走 sbClient 的查詢」一律繞過 URL 攔截器。
     對策（不依賴 fetch、不動 index.html 主結構）：
       a) 包裝 renderPost()：遇到 GUIDE_FEEDBACK 直接回空字串 → 任何使用它的渲染器
          都自然不會產生卡片（loadPosts 正是用 posts.map(renderPost).join('')）。
       b) 包裝 loadPosts()：完成後掃描 #postList，清掉任何漏網的計分列卡片。
       c) 啟動時與輪詢中再掃一次，確保「即使首屏在包裝安裝前已渲染」也會被修正。 */
  var FB_MARK_T = 'GUIDE_FEEDBACK::';
  var FB_MARK_C = '專欄文章真實民意回饋計分板';

  function isFbCard(card) {
    try {
      var t = card.textContent || '';
      return t.indexOf(FB_MARK_T) !== -1 || t.indexOf(FB_MARK_C) !== -1;
    } catch (e) { return false; }
  }
  function sweepPostList() {
    try {
      var n = 0;
      var cards = document.querySelectorAll('#postList .card[id^="post-"]');
      for (var i = 0; i < cards.length; i++) {
        if (isFbCard(cards[i])) {
          if (cards[i].parentNode) { cards[i].parentNode.removeChild(cards[i]); }
          n++;
        }
      }
      return n;
    } catch (e) { return 0; }
  }
  function wrapRenderPost() {
    if (typeof window.renderPost !== 'function' || window.renderPost.__cbFbFilter) { return false; }
    var _rp = window.renderPost;
    var w = function (p) {
      try {
        if (p && (p.post_type === 'GUIDE_FEEDBACK' || String(p.title || '').indexOf(FB_MARK_T) === 0)) { return ''; }
      } catch (e) {}
      return _rp.apply(this, arguments);
    };
    w.__cbFbFilter = true;
    /* 註：本函式（GUIDE_FEEDBACK 過濾）永遠先於 wrapRenderPost4 安裝，
       因此不需要、也「不可以」把下游的 __cb4 旗標複製過來 ——
       否則下一次 install() 會誤判 enhancer 已安裝而永久跳過它。 */
    window.renderPost = w;
    return true;
  }
  function wrapLoadPosts() {
    if (typeof window.loadPosts !== 'function' || window.loadPosts.__cbFbSweep) { return false; }
    var _lp = window.loadPosts;
    var w = function () {
      var r = _lp.apply(this, arguments);
      var after = function () { sweepPostList(); };
      if (r && typeof r.then === 'function') { return r.then(function (v) { after(); return v; }); }
      after();
      return r;
    };
    w.__cbFbSweep = true;
    window.loadPosts = w;
    return true;
  }

  /* ==========================================================================
     ⑤ URL 一鍵接力（?circle=<CODE>&cname=<圈層名>&compose=<類型>）
     --------------------------------------------------------------------------
     專欄文末「🧭 這個生活圈還能這樣玩」的 4 個按鈕會帶參數回首頁，這裡負責：
       1) 補上圈層選項 —— circleSelect 只有 36 個圈層，但專欄圈層
          （FOODIE_EXPLORE／PET_LOVER／PHOTO_ART／FREELANCE_STUDY／FITNESS_GYM）
          不在 DOMAINS 內 → 直接設 value 會「靜默失敗」。依 cname 動態補選項。
       2) 設定 circleSelect / typeSelect（問答／純面交／AI 創作／拼單揪團）。
       3) ★ 清空 domainSelect —— forum_posts.domain_id 在 DB 全為 null，
          若一併帶 domain_id 篩選會得到「尚無貼文」的假空集合。
       4) 觸發站方既有 onFilterChange() 與 updatePostGuide()（動態欄位提示）。
       5) 捲動到發文框並聚焦；訪客未登入時 composeBox 是 hidden → 改捲到討論區
          並顯示提示（不強行顯示發文框，維持第一階段「訪客唯讀」定位）。
     ※ 只在出現新版參數 circle= 或 compose= 時啟動，完全不干擾既有 ?c= 行為，
       也完全不觸碰 OAuth。
     ========================================================================== */
  var RELAY_TYPES = ['QA', 'MARKET', 'AI_SHOWCASE', 'TOOL_TEST', 'MEETUP', 'MEDIA_SHARE'];
  var RELAY_LABEL = {
    QA: '❓ 同圈專業問答', MARKET: '🤝 同城純面交市集',
    AI_SHOWCASE: '🎨 AI 創作展示', TOOL_TEST: '🛠️ 獨立開發與工具互測', MEETUP: '⚡ 同城拼單揪團',
    MEDIA_SHARE: '🎬 音樂與影片分享'
  };
  var RELAY_DONE = false;

  function relayStyle() {
    if (document.getElementById('cbRelayStyle')) { return; }
    var css = ''
      + '.cb-relay{margin:0 0 14px;padding:13px 15px;border-radius:13px;'
      + 'border:1px solid rgba(249,115,22,.42);background:linear-gradient(150deg,rgba(249,115,22,.14),rgba(236,72,153,.07));}'
      + '.cb-relay .t{font-size:.92rem;font-weight:800;color:#f8fafc;margin-bottom:4px;line-height:1.5;}'
      + '.cb-relay .t b{color:#fdba74;}'
      + '.cb-relay .d{font-size:.82rem;color:#c7cdd8;line-height:1.65;}'
      + '.cb-relay .d a{color:#fb923c;font-weight:800;text-decoration:underline;cursor:pointer;}'
      + '.cb-relay.cb-relay-flash{animation:cbRelayFlash 1.1s ease 2;}'
      + '@keyframes cbRelayFlash{0%,100%{box-shadow:none;}50%{box-shadow:0 0 0 3px rgba(249,115,22,.5);}}';
    var s = document.createElement('style');
    s.id = 'cbRelayStyle';
    s.textContent = css;
    document.head.appendChild(s);
  }

  function relayParams() {
    try {
      var sp = new URLSearchParams(location.search || '');
      return {
        circle: sp.get('circle') || sp.get('c'),
        cname: sp.get('cname'),
        compose: sp.get('compose') || sp.get('type')
      };
    } catch (e) { return { circle: null, cname: null, compose: null }; }
  }
  function ensureOption(sel, code, name) {
    if (!sel || !code) { return false; }
    for (var i = 0; i < sel.options.length; i++) { if (sel.options[i].value === code) { return true; } }
    var o = document.createElement('option');
    o.value = code;
    o.textContent = name || code;
    sel.appendChild(o);
    return true;
  }
  function relayBanner(html) {
    var old = q('cbRelayBanner');
    if (old && old.parentNode) { old.parentNode.removeChild(old); }
    var list = q('postList');
    if (!list || !list.parentNode) { return null; }
    var d = document.createElement('div');
    d.id = 'cbRelayBanner';
    d.className = 'cb-relay';
    d.innerHTML = html;
    list.parentNode.insertBefore(d, list);
    var a = d.querySelector ? d.querySelector('[data-cb-login]') : null;
    if (a) {
      a.addEventListener('click', function (ev) {
        ev.preventDefault();
        try { if (typeof window.onGoogleLogin === 'function') { window.onGoogleLogin(); } } catch (e) {}
      });
    }
    return d;
  }
  function runRelay() {
    if (RELAY_DONE) { return; }
    var p = relayParams();
    if (!p.circle && !p.compose) { return; }
    var cSel = q('circleSelect'), tSel = q('typeSelect'), dSel = q('domainSelect');
    if (!cSel || !tSel) { return; }               /* DOM 未就緒 → 交給下一次輪詢 */
    RELAY_DONE = true;
    relayStyle();

    var label = '';
    if (p.circle) {
      ensureOption(cSel, p.circle, p.cname || '');
      cSel.value = p.circle;
      try { label = (cSel.options[cSel.selectedIndex] || {}).textContent || p.circle; } catch (e) { label = p.circle; }
    }
    /* ★ 關鍵：清掉領域篩選，避免 domain_id（DB 全為 null）造成假空集合 */
    if (dSel) { dSel.value = ''; }
    if (p.compose && RELAY_TYPES.indexOf(p.compose) !== -1) { tSel.value = p.compose; }

    try { if (typeof window.onFilterChange === 'function') { window.onFilterChange(); } } catch (e) {}
    try { if (typeof window.updatePostGuide === 'function') { window.updatePostGuide(); } } catch (e) {}
    try { tSel.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) {}

    setTimeout(function () { relayLand(p, label); }, 650);
  }
  function relayLand(p, label) {
    try {
      var box = q('composeBox');
      var canCompose = !!(box && !box.classList.contains('hidden'));
      var typeLabel = RELAY_LABEL[p.compose] || '';
      var head = '🧭 已為你切換到 <b>' + (label || p.circle || '本圈層') + '</b>' +
        (typeLabel ? ' 的「<b>' + typeLabel + '</b>」' : '');
      var body = canCompose
        ? '往下填寫標題與內容即可發布。'
        : '往下可瀏覽本圈層的真實貼文；想發文請先 <a data-cb-login="1">Google 登入</a>（第一階段訪客可唯讀瀏覽）。';
      relayBanner('<div class="t">' + head + '</div><div class="d">' + body + '</div>');

      var banner = q('cbRelayBanner');
      var target = canCompose ? box : banner;
      if (target && target.scrollIntoView) {
        target.scrollIntoView({ behavior: 'smooth', block: canCompose ? 'center' : 'center' });
      }
      if (canCompose) {
        var ti = q('postTitle');
        if (ti) { try { ti.focus({ preventScroll: true }); } catch (e) { ti.focus(); } }
      }
      if (banner) {
        banner.classList.add('cb-relay-flash');
        setTimeout(function () { banner.classList.remove('cb-relay-flash'); }, 2400);
      }
    } catch (e) { /* 保底 */ }
  }

  /* ==========================================================================
     ⑥ 五大核心功能「專屬精裝卡片版型」升級（2026-12-10）
     --------------------------------------------------------------------------
     依創辦人指示，在 circleboard_v2.js 內強化 5 類貼文的差異化視覺結構：
       🎨 AI_SHOWCASE → 大圖展示區 ＋ 可一鍵複製的「✨ Prompt 咒語／拍攝參數膠囊」
       🤝 MARKET      → 醒目「💰 NT$ 價格」＋「📍 台中面交地標膠囊」
       ⚡ MEETUP      → 可視化「成團進度條（已湊 X / Y 人・還差 Z 人）」
       ❓ QA          → 突出求助問題標頭 ＋ 精選實測解答提示入口
     ★★ 誠實鐵律：進度條／解答數量「只在內文真的寫了」才呈現；
        查無可驗證數字時改顯示「揪團中」膠囊，絕不偽造 3/5 之類的假數據。
     ★ 保持與原 renderPost 完全相同的 DOM 契約（cb-t-* / chip / gal-scroll /
       votePost / reportPost / toggleComments / openDm / cm-<id>），確保既有
       回歸腳本與 GUIDE_FEEDBACK 過濾器（cbFbFilter）不受影響。
     ========================================================================== */
  var X4 = { QA: '#3b82f6', MARKET: '#10b981', AI_SHOWCASE: '#a855f7', TOOL_TEST: '#06b6d4', MEETUP: '#f59e0b' };

  function e4(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function price4(p) {
    if (typeof window.fmtPrice === 'function') { return window.fmtPrice(p.price, p.country_code); }
    var n = parseInt(String(p.price == null ? '' : p.price).replace(/[^\d]/g, ''), 10);
    return isFinite(n) ? 'NT$ ' + n.toLocaleString('en-US') : String(p.price);
  }
  /* 只從內文擷取「作者自己寫的」成團數字，找不到回 null（誠實鐵律）
     ★ 2026-12-11 依創辦人指示：主樣式改為寬鬆的「數字 斜線 數字」，確保內文任何
       「目前 2/5 人」「3 / 5」「已湊4/6」都能穩定亮出金色成團進度條。 */
  function quota4(txt) {
    var s = String(txt || '');
    var m = s.match(/(\d+)\s*\/\s*(\d+)/);
    if (m) {
      var a = parseInt(m[1], 10), b = parseInt(m[2], 10);
      if (isFinite(a) && isFinite(b) && a <= b && b > 1 && b <= 99) {
        return { joined: a, total: b, left: b - a };
      }
    }
    m = s.match(/(?:已湊|已報名|已收|已滿|目前)\s*(\d+)\s*(?:人)?\s*[／/]\s*(\d+)/);
    if (m) {
      var a2 = parseInt(m[1], 10), b2 = parseInt(m[2], 10);
      if (a2 <= b2 && b2 > 1) { return { joined: a2, total: b2, left: b2 - a2 }; }
    }
    m = s.match(/(?:還差|尚缺|缺)\s*(\d+)\s*人/);
    if (m) {
      var t = s.match(/(?:名額|上限|目標|凑|湊)\s*(\d+)\s*人?/);
      if (t) {
        var tot = parseInt(t[1], 10), lf = parseInt(m[1], 10);
        if (tot > lf) { return { joined: tot - lf, total: tot, left: lf }; }
      }
    }
    return null;
  }
  function prompt4(p) {
    var c = String(p.content || '');
    var m = c.match(/(?:提示詞|Prompt|咒語|prompt)\s*[:：]\s*([^\n]+)/);
    if (m && m[1].trim()) { return m[1].trim().slice(0, 260); }
    if (p.tool_name) { return c.split('\n')[0].slice(0, 180); }
    return c.split('\n')[0].slice(0, 180);
  }
  function kb4(s) { return e4(s).replace(/\n/g, ' ').replace(/'/g, '&#39;'); }

  function type4Body(p) {
    var ty = p.post_type;
    var color = X4[ty] || X4.QA;

    if (ty === 'AI_SHOWCASE') {
      var pr = prompt4(p);
      var pills = '';
      if (p.tool_name) {
        pills += '<button class="cb4-pill cb4-copy" data-cb4-copy="' + kb4(p.tool_name) + '" type="button">🧰 工具：' + e4(p.tool_name) + ' ⧉</button>';
      }
      if (pr) {
        pills += '<button class="cb4-pill cb4-copy" data-cb4-copy="' + kb4(pr) + '" type="button" title="點一下複製完整提示詞">📋 一鍵複製提示詞 ⧉</button>';
      }
      if (p.external_url) {
        pills += '<a class="cb4-pill" href="' + e4(p.external_url) + '" target="_blank" rel="noopener">🔗 作品連結</a>';
      }
      return '<div class="cb4-ai"><div class="cb4-ai-top"><span class="cb4-tag" style="--c:' + color + '">🎨 AI 創作展示</span>'
        + '<span class="cb4-hint">大圖展示區・點圖可放大</span></div>'
        + '<div class="cb4-pills">' + pills + '</div></div>';
    }

    if (ty === 'MARKET') {
      var loc = String(p.region || '').trim();
      var lm = String(p.content || '').match(/(?:面交|捷運|站|公園|商圈|夜市|百貨|路口|門市|店|館|園區)[^\n，。；]{0,14}/);
      var landmark = lm ? lm[0].trim() : '';
      var out = '<div class="cb4-market">';
      out += '<div class="cb4-price">💰 ' + e4(price4(p)) + '<span class="cb4-price-note">新台幣・純面交銀貨兩訖</span></div>';
      out += '<div class="cb4-pills">';
      if (loc) { out += '<span class="cb4-pill cb4-loc">📍 ' + e4(loc) + ' 面交</span>'; }
      if (landmark && landmark !== loc) { out += '<span class="cb4-pill cb4-loc">📍 ' + e4(landmark) + '</span>'; }
      out += '<span class="cb4-pill cb4-safe">🚫 嚴禁先匯款／賣貨便／外部導購</span>';
      out += '</div></div>';
      return out;
    }

    if (ty === 'MEETUP') {
      var q = quota4(p.title + ' ' + p.content);
      var bar = '';
      if (q) {
        var pct = Math.max(4, Math.round(q.joined / q.total * 100));
        bar = '<div class="cb4-quota"><div class="cb4-qh"><b>成團進度</b><span>已湊 '
          + q.joined + ' / ' + q.total + ' 人・' + (q.left > 0 ? '還差 ' + q.left + ' 人' : '<b style="color:#6ee7b7">已達標 🎉</b>') + '</span></div>'
          + '<div class="cb4-qbar"><span style="width:' + pct + '%;--c:' + color + '"></span></div></div>';
      } else {
        bar = '<div class="cb4-quota"><div class="cb4-pills"><span class="cb4-pill">⚡ 揪團中・人數進度詳見內文</span></div></div>';
      }
      var postUrl = location.origin + location.pathname + '?post=' + encodeURIComponent(p.id);
      bar += '<div class="cb4-meetup-actions">'
        + '<button type="button" class="cb4-pill" data-cb4-meetup-join="' + e4(p.id) + '">🙋 我要 +1 參與揪團</button>'
        + '<button type="button" class="cb4-pill" data-cb4-copy="' + kb4(postUrl) + '">🔗 複製揪團連結</button>'
        + '</div>';
      return '<div class="cb4-meetup"><span class="cb4-tag" style="--c:' + color + '">⚡ 同城拼單揪團</span>' + bar + '</div>';
    }

    if (ty === 'TOOL_TEST') {
      var toolName = p.tool_name ? e4(p.tool_name) : '';
      var toolLink = p.external_url
        ? '<a class="cb4-pill" href="' + e4(p.external_url) + '" target="_blank" rel="noopener">🚀 體驗連結 ↗</a>'
        : '';
      var toolFocus = p.content
        ? e4(String(p.content).slice(0, 260))
        : '請在內文填寫測試環境、版本、操作步驟與心得。';
      return '<div class="cb4-tool"><div class="cb4-tool-top">'
        + '<span class="cb4-tag" style="--c:' + color + '">🛠️ 工具互測</span>'
        + '<span class="cb4-hint">獨立開發／工具互測</span></div>'
        + '<div class="cb4-pills">'
        + (toolName ? '<span class="cb4-pill">🧰 ' + toolName + '</span>' : '')
        + toolLink
        + '</div>'
        + '<div class="cb4-tool-note">🧪 互測重點：' + toolFocus + '</div></div>';
    }

    /* QA */
    return '<div class="cb4-qa"><div class="cb4-qhead"><span class="cb4-qmark">❓ 求助問題</span>'
      + '<span class="cb4-qsub">同圈層專業問答・把場域／時間／預算／已試過什麼寫清楚</span></div>'
      + '<div class="cb4-answer"><span class="cb4-amark">💡 精選實測解答</span>'
      + '<span>同圈層圈友的實測經驗會顯示在下方留言 — 點「💬 留言」查看或補上你的解答。</span></div></div>';
  }

  function inject4CSS() {
    if (document.getElementById('cb4Style')) { return; }
    var css = ''
      + '.cb4-tag{display:inline-flex;align-items:center;gap:5px;border-radius:999px;padding:4px 11px;font-size:.74rem;font-weight:800;'
      + 'color:#0b0f19;background:var(--c,#3b82f6);box-shadow:0 6px 16px rgba(0,0,0,.35);}'
      + '.cb4-hint{font-size:.72rem;color:#8b95a5;margin-left:auto;}'
      /* AI */
      + '.cb4-ai{margin:10px 0 4px;padding:12px;border-radius:13px;border:1px solid rgba(168,85,247,.34);'
      + 'background:linear-gradient(150deg,rgba(168,85,247,.13),rgba(99,102,241,.06));}'
      + '.cb4-ai-top{display:flex;align-items:center;gap:8px;margin-bottom:9px;}'
      /* MARKET */
      + '.cb4-market{margin:10px 0 4px;padding:13px 14px;border-radius:13px;border:1px solid rgba(16,185,129,.36);'
      + 'background:linear-gradient(150deg,rgba(16,185,129,.13),rgba(5,150,105,.05));}'
      + '.cb4-price{font-size:1.32rem;font-weight:900;color:#6ee7b7;letter-spacing:.01em;display:flex;flex-wrap:wrap;align-items:baseline;gap:8px;}'
      + '.cb4-price-note{font-size:.7rem;font-weight:600;color:#9ca3af;}'
      /* MEETUP */
      + '.cb4-meetup{margin:10px 0 4px;padding:12px 13px;border-radius:13px;border:1px solid rgba(245,158,11,.36);'
      + 'background:linear-gradient(150deg,rgba(245,158,11,.13),rgba(217,119,6,.05));}'
      + '.cb4-quota{margin-top:10px;}'
      + '.cb4-meetup-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;}'
      + '.cb4-qh{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:.78rem;color:#cbd5e1;margin-bottom:6px;}'
      + '.cb4-qh b{color:#fcd34d;font-size:.82rem;}'
      + '.cb4-qbar{height:12px;border-radius:999px;background:rgba(255,255,255,.09);overflow:hidden;box-shadow:0 3px 10px rgba(0,0,0,.35) inset;}'
      + '.cb4-qbar span{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,var(--c,#f59e0b),#fde68a);'
      + 'box-shadow:0 0 14px rgba(245,158,11,.55);transition:width .5s ease;}'
      /* QA */
      + '.cb4-qa{margin:10px 0 4px;}'
      + '.cb4-qhead{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:11px 13px;border-radius:12px;'
      + 'border-left:4px solid #3b82f6;background:linear-gradient(100deg,rgba(59,130,246,.16),rgba(59,130,246,.04));}'
      + '.cb4-qmark{font-size:.82rem;font-weight:900;color:#93c5fd;white-space:nowrap;}'
      + '.cb4-qsub{font-size:.72rem;color:#9ca3af;}'
      + '.cb4-answer{margin-top:7px;padding:10px 13px;border-radius:12px;border:1px dashed rgba(16,185,129,.42);'
      + 'background:rgba(16,185,129,.07);font-size:.78rem;color:#c7cdd8;line-height:1.7;}'
      + '.cb4-amark{display:inline-block;font-weight:900;color:#6ee7b7;margin-right:6px;}'
      /* 膠囊 */
      + '.cb4-pills{display:flex;flex-wrap:wrap;gap:7px;}'
      + '.cb4-pill{display:inline-flex;align-items:center;gap:5px;cursor:pointer;text-decoration:none;font-family:inherit;'
      + 'border-radius:999px;padding:6px 12px;font-size:.76rem;font-weight:800;color:#e5e7eb;'
      + 'border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.07);}'
      + 'a.cb4-pill:hover,.cb4-pill:hover{background:rgba(255,255,255,.16);color:#fff;}'
      + '.cb4-pill.cb4-loc{border-color:rgba(56,189,248,.5);color:#bae6fd;background:rgba(56,189,248,.14);}'
      + '.cb4-pill.cb4-safe{border-color:rgba(239,68,68,.45);color:#fca5a5;background:rgba(239,68,68,.12);cursor:default;}'
      + '.cb4-pill.cb4-copy:active{transform:scale(.97);}'
      + '.cb4-tool{margin:10px 0 4px;padding:13px 14px;border-radius:13px;border:1px solid rgba(6,182,212,.36);'
      + 'background:linear-gradient(150deg,rgba(6,182,212,.14),rgba(8,14,20,.96));}'
      + '.cb4-tool-top{display:flex;align-items:center;gap:8px;margin-bottom:9px;}'
      + '.cb4-tool-note{margin-top:10px;padding:10px 12px;border-radius:10px;background:rgba(6,182,212,.10);'
      + 'border:1px dashed rgba(6,182,212,.45);font-size:.78rem;color:#cbd5e1;line-height:1.6;}'
      + '.cb-media-preview{margin:10px 0 4px;}'
      + '.cb-media{border-radius:13px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.05);overflow:hidden;}'
      + '.cb-media-suno{border-color:rgba(168,85,247,.42);background:linear-gradient(140deg,rgba(168,85,247,.14),rgba(15,23,42,.96));}'
      + '.cb-media-suno-dark{border-color:rgba(236,72,153,.45);background:linear-gradient(140deg,rgba(236,72,153,.16),rgba(9,9,18,.98));}'
      + '.cb-media-github{border-color:rgba(148,163,184,.38);background:linear-gradient(140deg,rgba(51,65,85,.22),rgba(15,23,42,.96));}'
      + '.cb-media-tool{border-color:rgba(6,182,212,.45);background:linear-gradient(140deg,rgba(6,182,212,.16),rgba(8,14,20,.97));}'
      + '.cb-media-row{display:flex;align-items:center;gap:10px;padding:10px 12px;}'
      + '.cb-media-ico{width:38px;height:38px;border-radius:10px;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.10);font-size:18px;flex:0 0 38px;}'
      + '.cb-media-body{flex:1;min-width:0;}'
      + '.cb-media-body b{display:block;font-size:.88rem;color:#e5e7eb;line-height:1.45;}'
      + '.cb-media-body small{display:block;font-size:.72rem;color:#94a3b8;margin:2px 0 6px;}'
      + '.cb-media-btn{display:inline-flex;align-items:center;gap:4px;border-radius:999px;padding:6px 11px;font-size:.74rem;font-weight:800;color:#e5e7eb;background:rgba(255,255,255,.11);border:1px solid rgba(255,255,255,.16);text-decoration:none;cursor:pointer;}'
      + '.cb-media-btn:hover{background:rgba(255,255,255,.18);color:#fff;}'
      + '.cb-media-img-wrap{width:72px;height:72px;border-radius:10px;overflow:hidden;flex:0 0 72px;background:linear-gradient(140deg,rgba(6,182,212,.28),rgba(15,23,42,.96));display:flex;align-items:center;justify-content:center;font-size:24px;}'
      + '.cb-media-img-wrap img{width:100%;height:100%;object-fit:cover;display:block;}'
      + '.cb-media-fallback{width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:#cbd5e1;font-size:22px;}';
    var s = document.createElement('style');
    s.id = 'cb4Style';
    s.textContent = css;
    document.head.appendChild(s);
  }

  /* 膠囊一鍵複製（事件委派，零 inline） */
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    var el = t && t.closest ? t.closest('[data-cb4-copy]') : null;
    if (!el) { return; }
    ev.preventDefault();
    var v = el.getAttribute('data-cb4-copy') || '';
    var flash = function () {
      var old = el.innerHTML;
      el.innerHTML = '✅ 已複製！';
      setTimeout(function () { el.innerHTML = old; }, 1400);
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(v).then(flash, function () { cb4Manual(v, flash); });
      } else { cb4Manual(v, flash); }
    } catch (e) { cb4Manual(v, flash); }
  }, true);

  function cb4Manual(v, done) {
    try {
      var ta = document.createElement('textarea');
      ta.value = v; ta.style.position = 'fixed'; ta.style.left = '-9999px';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy');
      document.body.removeChild(ta); done();
    } catch (e) {
      if (typeof window.alert === 'function') { window.alert('請手動複製：\n' + v); }
    }
  }

  /* MEETUP 卡片：+1 留言報名（展開留言並預填） */
  function cb4CurrentUser() {
    try { if (typeof currentUser !== 'undefined' && currentUser && currentUser.id) { return currentUser; } } catch (e) {}
    return window.currentUser || null;
  }
  function cb4MeetupJoin(postId) {
    if (!cb4CurrentUser()) {
      window.alert('請先 Google 登入後即可 +1 留言報名。');
      return;
    }
    var box = document.getElementById('cm-' + postId);
    if (!box) { return; }
    var prefill = '「+1 報名參與！請問集合細節怎麼確認？」';
    var tries = 0;
    var apply = function () {
      var input = document.getElementById('ci-' + postId);
      if (input) { input.value = prefill; return; }
      if (tries++ < 20) { setTimeout(apply, 100); }
    };
    if (box.classList.contains('hidden')) {
      if (typeof window.toggleComments === 'function') {
        var r = window.toggleComments(postId);
        if (r && typeof r.then === 'function') { r.then(apply, function () {}); }
        else { setTimeout(apply, 200); }
      } else {
        box.classList.remove('hidden');
        setTimeout(apply, 200);
      }
    } else {
      apply();
    }
  }
  document.addEventListener('click', function (ev) {
    var btn = ev.target && ev.target.closest ? ev.target.closest('[data-cb4-meetup-join]') : null;
    if (!btn) { return; }
    ev.preventDefault();
    cb4MeetupJoin(btn.getAttribute('data-cb4-meetup-join'));
  }, true);

  /* ★ 以「完整重寫」方式強化 renderPost（保留原 DOM 契約；空字串一律透傳，
     讓 GUIDE_FEEDBACK 過濾器（回空字串）依然生效） */
  function wrapRenderPost4() {
    if (typeof window.renderPost !== 'function' || window.renderPost.__cb4) { return false; }
    var _rp = window.renderPost;
    var w = function (p) {
      try {
        var raw = _rp.apply(this, arguments);
        if (!raw || typeof raw !== 'string') { return raw; }   /* 被 GUIDE_FEEDBACK 濾掉 → 透傳 */
        /* 冪等防重入：若已含精裝區塊，直接透傳，避免 install() 週期重複套疊 */
        if (raw.indexOf('cb4-box') !== -1 || raw.indexOf('cb4-qa') !== -1) { return raw; }
        var ty = p && p.post_type;
        if (!X4[ty]) { return raw; }                            /* 非五大類 → 原樣 */
        /* 於原卡片內插入本類型專屬精裝區塊（保留原卡片全部內容與事件契約） */
        var body = type4Body(p);
        if (!body) { return raw; }
        /* 首選：插在標題 <h3> 之前 */
        var anchor = '<h3 class="font-bold text-lg text-slate-800 mb-1">';
        var i = raw.indexOf(anchor);
        if (i >= 0) { return raw.slice(0, i) + body + raw.slice(i); }
        /* ★ 退化保底（2026-12-11）：若標題樣式被改動導致找不到 anchor，
           改插在「類型 chip 列」之後，確保精裝區塊「一定」會出現（不再靜默略過）。 */
        var chip = '<div class="flex flex-wrap items-center gap-2 mb-2">';
        var ci = raw.indexOf(chip);
        if (ci >= 0) {
          var close = raw.indexOf('</div>', ci);
          if (close >= 0) {
            var at = close + 6;
            return raw.slice(0, at) + body + raw.slice(at);
          }
        }
        /* 最後手段：插在卡片開頭標籤之後 */
        var open = raw.indexOf('>', raw.indexOf('<div class="card'));
        if (open >= 0) { var o = open + 1; return raw.slice(0, o) + body + raw.slice(o); }
        return raw;
      } catch (e) { return _rp.apply(this, arguments); }
    };
    w.__cb4 = true;
    /* ★★ 2026-12-11 依創辦人實測回報（已登入視角抓到）：
       index.html 的 init() 在「解析階段」就呼叫 loadPosts()，而本外掛是 defer（解析後才執行），
       因此**首屏那批卡片是用「未包裝」的原生 renderPost 畫的 → 完全沒有精裝區塊**。
       登入者因連線較快（帶 JWT、連線重用）幾乎必輸，訪客反而偶爾趕上 → 這就是
       「訪客測試過、創辦人卻看不到金黃進度條與提示詞膠囊」的真正原因。
       修法：包裝成功的第一次，立即重繪一次討論牆（loadPosts 會用已包裝的 renderPost）。 */
    if (!window.__cb4WallRerendered) {
      window.__cb4WallRerendered = true;
      setTimeout(function () {
        try { if (typeof window.loadPosts === 'function') { window.loadPosts(); } } catch (e) {}
      }, 80);
    }
    /* ★ 同上：保留上游（wrapRenderPost）的 GUIDE_FEEDBACK 過濾旗標，
       讓兩者的防重入判斷在後續 install() 週期中都保持穩定（杜絕無限套疊）。 */
    if (_rp.__cbFbFilter) { w.__cbFbFilter = true; }
    window.renderPost = w;
    return true;
  }

  /* ---- 發文區 5 類型膠囊引導 ---- */
  var COMPOSE_PILL_TYPES = [
    { code: 'QA', label: '❓ 同圈專業問答' },
    { code: 'MARKET', label: '🤝 同城純面交市集' },
    { code: 'AI_SHOWCASE', label: '🤖 AI 創作展示' },
    { code: 'TOOL_TEST', label: '🛠️ 獨立開發與工具互測' },
    { code: 'MEETUP', label: '⚡ 同城拼單揪團' },
    { code: 'MEDIA_SHARE', label: '🎬 音樂與影片分享' }
  ];

  function paintComposePills() {
    var wrap = document.getElementById('cbComposeTypePills');
    if (!wrap) return;
    var sel = document.getElementById('typeSelect');
    var cur = (sel && sel.value) || 'QA';
    var btns = wrap.querySelectorAll('.cb-compose-pill');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-type') === cur;
      btns[i].classList.toggle('cb-compose-pill-active', on);
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }

  function setComposeType(code) {
    var sel = document.getElementById('typeSelect');
    if (!sel) return;
    sel.value = code;
    if (typeof window.onFilterChange === 'function') { try { window.onFilterChange(); } catch (e) {} }
    if (typeof window.updatePostGuide === 'function') { try { window.updatePostGuide(); } catch (e) {} }
    if (typeof applyTypeHint === 'function') { try { applyTypeHint(); } catch (e) {} }
    paintComposePills();
  }

  function ensureComposeUi() {
    var box = document.getElementById('composeBox');
    if (!box) return;
    var h3 = box.querySelector('h3');
    if (!h3) return;

    var wrap = document.getElementById('cbComposeTypePills');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'cbComposeTypePills';
      wrap.className = 'cb-compose-pills';
      h3.parentNode.insertBefore(wrap, h3.nextSibling);

      if (!document.getElementById('cbComposeUiStyle')) {
        var st = document.createElement('style');
        st.id = 'cbComposeUiStyle';
        st.textContent = '.cb-compose-pills{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px;}'
          + '.cb-compose-pill{cursor:pointer;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:#e2e8f0;'
          + 'border-radius:999px;padding:8px 14px;font-size:.82rem;font-weight:800;transition:.16s;}'
          + '.cb-compose-pill:hover{background:rgba(255,255,255,.14);}'
          + '.cb-compose-pill-active{background:linear-gradient(135deg,#06b6d4,#0891b2);color:#fff;border-color:transparent;'
          + 'box-shadow:0 6px 18px rgba(6,182,212,.35);}';
        document.head.appendChild(st);
      }

      COMPOSE_PILL_TYPES.forEach(function (p) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'cb-compose-pill';
        b.setAttribute('data-type', p.code);
        b.textContent = p.label;
        b.addEventListener('click', function () { setComposeType(p.code); });
        wrap.appendChild(b);
      });
    }

    var sel = document.getElementById('typeSelect');
    if (sel && !sel.__cbComposeBound) {
      sel.__cbComposeBound = true;
      sel.addEventListener('change', paintComposePills);
    }

    var hero = document.querySelector('.ai-hero');
    if (hero && !document.getElementById('cbToolEntryBtn')) {
      var row = hero.querySelector(':scope > div') || hero.querySelector('div') || hero;
      var entry = document.createElement('button');
      entry.id = 'cbToolEntryBtn';
      entry.type = 'button';
      entry.textContent = '🛠️ 工具互測';
      entry.style.cssText = 'cursor:pointer;border:0;border-radius:999px;padding:10px 16px;font-weight:900;color:#0b0f19;background:#fff;box-shadow:0 6px 18px rgba(0,0,0,.25);white-space:nowrap;';
      entry.addEventListener('click', function () {
        setComposeType('TOOL_TEST');
        var c = document.getElementById('composeBox');
        if (c) c.scrollIntoView({ behavior: 'smooth', block: 'center' });
        var t = document.getElementById('postTitle');
        if (t) t.focus();
      });
      row.appendChild(entry);
    }

    paintComposePills();
  }

  function showPasteNotice() {
    var box = q('postPasteWarn');
    if (!box) return;
    box.classList.remove('hidden');
    clearTimeout(showPasteNotice._t);
    showPasteNotice._t = setTimeout(function () { box.classList.add('hidden'); }, 9000);
  }

  function bindContentPasteGuard() {
    var ta = q('postContent');
    if (!ta || ta.__cbPasteBound) return;
    ta.__cbPasteBound = true;
    ta.addEventListener('paste', function (ev) {
      var cb = ev.clipboardData;
      var files = cb && cb.files;
      if (!files || !files.length) return;
      for (var i = 0; i < files.length; i++) {
        if (files[i].type && files[i].type.indexOf('image/') === 0) {
          /* 已登入會員：交給 imgbb_uploader.js 做 canvas 壓縮＋ImgBB 上傳；
             未登入或模組未載入時，維持原本外部圖床提示。 */
          if (window.imgbbOnPaste && window.imgbbOnPaste(ev)) { return; }
          ev.preventDefault();
          showPasteNotice();
          break;
        }
      }
    });
  }

  /* ---- 富媒體預覽：Suno / GitHub / 線上工具 ---- */
  function cbExtractFirstUrl(text) {
    var s = String(text || '');
    var m = s.match(/https?:\/\/(?:[^\/\s"'<>()[\]]*\/)?(?:suno\.com|udio\.com|youtube\.com|youtu\.be|github\.com|vercel\.app|netlify\.app|pages\.dev)\/[^\s"'<>()[\]]+/i);
    return m ? m[0].replace(/[),.;:!?]+$/, '') : '';
  }

  window.cbImgFallback = function (img) {
    if (!img) return;
    var wrap = img.parentElement;
    if (!wrap) return;
    img.style.display = 'none';
    var f = document.createElement('div');
    f.className = 'cb-media-fallback';
    f.textContent = '🛠️';
    wrap.appendChild(f);
  };

  function cbMediaPreview(p, raw) {
    var url = (p && p.external_url) ? String(p.external_url) : cbExtractFirstUrl(p && p.content ? p.content : '');
    if (!url) return '';
    if (/youtube-nocookie\.com\/embed|youtube\.com\/embed/.test(raw || '')) return '';
    if (/youtube(?:-nocookie)?\.com|youtu\.be/i.test(url)) return '';
    var u;
    try { u = new URL(url, location.href); } catch (e) { return ''; }
    var host = u.hostname.toLowerCase().replace(/^www\./, '');
    var href = u.href;

    if (host === 'suno.com') {
      if (/^\/song\/[^/]+/.test(u.pathname)) {
        var song = u.pathname.split('/')[2] || '';
        return '<div class="cb-media cb-media-suno"><div class="cb-media-row"><div class="cb-media-ico">🎵</div>'
          + '<div class="cb-media-body"><b>Suno 原創音樂</b><small>song/' + e4(song) + '</small>'
          + '<a class="cb-media-btn" href="' + e4(href) + '" target="_blank" rel="noopener">▶ 點擊試聽</a></div></div></div>';
      }
      if (/^\/s\/[^/]+/.test(u.pathname)) {
        var short = u.pathname.split('/')[2] || '';
        return '<div class="cb-media cb-media-suno-dark"><div class="cb-media-row"><div class="cb-media-ico">🎵</div>'
          + '<div class="cb-media-body"><b>🎵 Suno 原創音樂試聽卡</b><small>s/' + e4(short) + '</small>'
          + '<a class="cb-media-btn" href="' + e4(href) + '" target="_blank" rel="noopener">🎵 點擊前往試聽 ↗</a></div></div></div>';
      }
    }

    var gm = url.match(/github\.com\/([^/]+)\/([^/?#]+)/i);
    if (gm) {
      var user = gm[1], repo = gm[2];
      var og = 'https://opengraph.githubassets.com/1/' + encodeURIComponent(user) + '/' + encodeURIComponent(repo);
      return '<div class="cb-media cb-media-github"><div class="cb-media-row">'
        + '<div class="cb-media-img-wrap"><img src="' + e4(og) + '" alt="' + e4(user + '/' + repo) + '" loading="lazy" onerror="window.cbImgFallback(this)"></div>'
        + '<div class="cb-media-body"><b>🛠️ ' + e4(user + '/' + repo) + '</b><small>GitHub 專案／互測</small>'
        + '<a class="cb-media-btn" href="' + e4(href) + '" target="_blank" rel="noopener">🛠️ 查看 GitHub 專案 / 互測 ↗</a></div></div></div>';
    }

    if (/(^|\.)(github\.io|vercel\.app|netlify\.app|pages\.dev)$/.test(host)) {
      return '<div class="cb-media cb-media-tool"><div class="cb-media-row"><div class="cb-media-ico">🚀</div>'
        + '<div class="cb-media-body"><b>獨立開發工具</b><small>' + e4(host) + '</small>'
        + '<a class="cb-media-btn" href="' + e4(href) + '" target="_blank" rel="noopener">🚀 獨立開發工具線上試用卡（點擊開啟實測 ↗）</a></div></div></div>';
    }
    return '';
  }

  function wrapRichPreview() {
    if (typeof window.renderPost !== 'function' || window.renderPost.__cbRich) return false;
    var _rp = window.renderPost;
    var w = function (p) {
      try {
        var raw = _rp.apply(this, arguments);
        if (!raw || typeof raw !== 'string') return raw;
        if (raw.indexOf('cb-media-preview') !== -1) return raw;
        var prev = cbMediaPreview(p, raw);
        if (!prev) return raw;
        var block = '<div class="cb-media-preview" data-cb-media-preview="1">' + prev + '</div>';
        var anchor = '<h3 class="font-bold text-lg text-slate-800 mb-1">';
        var i = raw.indexOf(anchor);
        if (i >= 0) return raw.slice(0, i) + block + raw.slice(i);
        var chip = '<div class="flex flex-wrap items-center gap-2 mb-2">';
        var ci = raw.indexOf(chip);
        if (ci >= 0) {
          var close = raw.indexOf('</div>', ci);
          if (close >= 0) {
            var at = close + 6;
            return raw.slice(0, at) + block + raw.slice(at);
          }
        }
        var open = raw.indexOf('>', raw.indexOf('<div class="card'));
        if (open >= 0) { var o = open + 1; return raw.slice(0, o) + block + raw.slice(o); }
        return raw;
      } catch (e) { return _rp.apply(this, arguments); }
    };
    w.__cbRich = true;
    if (_rp.__cb4) { w.__cb4 = true; }
    if (_rp.__cbFbFilter) { w.__cbFbFilter = true; }
    window.renderPost = w;
    return true;
  }

  /* ---------------- 啟動（持續維持，避免被 inline 版覆蓋） ---------------- */
  function ensurePermitHints() {
    var ext = q('postExternal');
    if (!ext) return;
    var hint = q('postExternalPermitHint');
    if (!hint) {
      hint = document.createElement('div');
      hint.id = 'postExternalPermitHint';
      hint.style.fontSize = '.7rem';
      hint.style.color = '#6b7280';
      hint.style.lineHeight = '1.5';
      hint.style.margin = '2px 0 8px';
      hint.textContent = '💡 僅支援設為「公開」的 IG / FB 貼文、YouTube / Suno 網址，或上方直接選圖／Ctrl+V 貼圖自動轉永久直連。';
      var row = ext.parentNode;
      if (row && row.parentNode) row.parentNode.insertBefore(hint, row.nextSibling);
      else return;
    }
    hint.style.display = ext.classList.contains('hidden') ? 'none' : '';
  }

  function install() {
    injectStyles();
    wrapLoadComments();
    wrapUpdatePostGuide();
    installPostComment();
    wrapRenderPost();
    inject4CSS();
    ensureComposeUi();
    ensurePermitHints();
    bindContentPasteGuard();
    wrapRenderPost4();
    wrapRichPreview();
    wrapLoadPosts();
  }

  function boot() {
    install();
    /* ★ P1：綁定外部連結貼上事件（YouTube 不自動填縮圖，非 YouTube 圖片 URL 才可） */
    try { bindExternalThumb(); } catch (e) {}
    /* ★ 2026-12-11：外掛一就緒就主動解除 <head> 的防閃爍守門（不必等 1200ms 保底） */
    try { if (typeof window.__cbBootOff === 'function') { window.__cbBootOff(); } } catch (e) {}
    try { runRelay(); } catch (e) {}
    try { applyTypeHint(); } catch (e) {}
    /* 首屏可能在包裝安裝前就已渲染過 → 立即補掃一次，之後併入低頻輪詢 */
    try { sweepPostList(); } catch (e) {}
    setTimeout(function () { try { sweepPostList(); } catch (e) {} }, 900);

    setInterval(function () {
        install();
        try { runRelay(); } catch (e) {}
        if (q('composeBox') && !q('cbTypeHint')) { applyTypeHint(); }
        try { sweepPostList(); } catch (e) {}
      }, 1500);
    }

  /* 🔗 解析 URL 參數，自動捲動並高亮指定貼文/留言 */
  function handleDeepLinkHighlight() {
    var params = new URLSearchParams(window.location.search);
    var postId = params.get('post');
    var commentId = params.get('comment');
    if (!postId) { return; }

    var targetEl = document.getElementById('post-' + postId);

    if (targetEl) {
      // 貼文已在頁面中 → 強制搬移到 #postList 最頂端
      var list = document.getElementById('postList');
      if (list && targetEl.parentNode === list) {
        list.prepend(targetEl);
      }
      processDeepLink(targetEl, commentId);
      return;
    }

    // 貼文不在頁面中 → 直接向 Supabase 精準查詢該筆貼文
    fetchAndInsertPost(postId, commentId);
  }

  function fetchAndInsertPost(postId, commentId) {
    if (!window.sbClient) {
      console.warn('[DeepLink] sbClient not ready');
      return;
    }
    window.sbClient.from('forum_posts')
      .select('*')
      .eq('id', postId)
      .single()
      .then(function(res) {
        if (res.error || !res.data) {
          console.warn('[DeepLink] Post not found:', postId, res.error);
          return;
        }
        var post = res.data;
        // 渲染貼文卡片並插到 #postList 最頂端
        var postHtml = window.renderPost ? window.renderPost(post) : '';
        if (!postHtml) { return; }
        var list = document.getElementById('postList');
        if (list) {
          list.insertAdjacentHTML('afterbegin', postHtml);
          // 重新取得剛插入的元素
          var targetEl = document.getElementById('post-' + postId);
          if (targetEl) {
            processDeepLink(targetEl, commentId);
          }
        }
      })
      .catch(function(err) {
        console.error('[DeepLink] Fetch failed:', err);
      });
  }

  function processDeepLink(targetEl, commentId) {
    if (!targetEl) { return; }

    // 顯示頂部提示膠囊
    showDeepLinkNotice(targetEl);

    if (commentId) {
      // 先展開留言區
      var postId = targetEl.id.replace('post-', '');
      var box = document.getElementById('cm-' + postId);
      if (box && box.classList.contains('hidden')) {
        window.loadComments && window.loadComments(postId, box);
        box.classList.remove('hidden');
      }
      // 稍微延遲確保留言已渲染
      setTimeout(function() {
        var commentEl = document.getElementById('comment-item-' + commentId);
        if (commentEl) {
          deepLinkScrollAndHighlight(commentEl, true);
        } else {
          // 留言尚未渲染，輪詢等待
          var attempts = 0;
          var timer = setInterval(function() {
            attempts++;
            var el = document.getElementById('comment-item-' + commentId);
            if (el || attempts > 20) {
              clearInterval(timer);
              if (el) { deepLinkScrollAndHighlight(el, true); }
            }
          }, 100);
        }
      }, 300);
    } else {
      // 僅定位到貼文
      deepLinkScrollAndHighlight(targetEl, false);
    }
  }

  // 精準像素捲動：300ms / 900ms 雙重補強，確保手機瀏覽器不忽略
  function scrollToTargetPrecise(targetEl) {
    if (!targetEl) { return; }
    var list = document.getElementById('postList');
    if (list && targetEl.parentNode === list && list.firstChild !== targetEl) {
      list.prepend(targetEl);
    }
    function doScroll() {
      var rect = targetEl.getBoundingClientRect();
      var top = rect.top + window.pageYOffset - 80; // 頂部預留 80px
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }
    // 第一次：300ms 等非同步卡片展開
    setTimeout(doScroll, 300);
    // 第二次：900ms 再次校正，防止瀏覽器阻擋或高度變化
    setTimeout(doScroll, 900);
  }

  // 4 秒紫金色高亮外框（不阻擋捲動）
  function highlightTarget(el) {
    if (!el) { return; }
    var originalBoxShadow = el.style.boxShadow;
    var originalBorder = el.style.border;
    var originalTransition = el.style.transition;
    el.style.transition = 'box-shadow 0.3s ease, border-color 0.3s ease';
    el.style.boxShadow = '0 0 24px rgba(168, 85, 247, 0.6), 0 0 48px rgba(249, 115, 22, 0.3)';
    el.style.borderColor = 'rgba(168, 85, 247, 0.8)';
    setTimeout(function() {
      el.style.boxShadow = originalBoxShadow || '';
      el.style.borderColor = originalBorder || '';
      el.style.transition = originalTransition || '';
    }, 4000);
  }

  // 顯示頂部可點擊提示膠囊：「📌 正在檢視分享的指定貼文（點此直達 ↓）」
  function showDeepLinkNotice(targetEl) {
    if (document.getElementById('cbDeepLinkNotice')) { return; }
    var notice = document.createElement('div');
    notice.id = 'cbDeepLinkNotice';
    notice.style.cssText = 'position:fixed;top:0;left:50%;transform:translateX(-50%);z-index:9999;padding:8px 16px;border-radius:0 0 10px 10px;background:linear-gradient(135deg,#a855f7,#ec4899);color:#fff;font-size:.8rem;font-weight:700;box-shadow:0 4px 16px rgba(168,85,247,.4);animation:slideDown .3s ease;cursor:pointer;';
    notice.innerHTML = '📌 正在檢視分享的指定貼文（點此直達 ↓）';
    notice.addEventListener('click', function() {
      scrollToTargetPrecise(targetEl);
    });
    var style = document.createElement('style');
    style.textContent = '@keyframes slideDown{from{opacity:0;transform:translateX(-50%) translateY(-100%);}to{opacity:1;transform:translateX(-50%) translateY(0);}}';
    document.head.appendChild(style);
    document.body.appendChild(notice);
    setTimeout(function() {
      notice.style.animation = 'slideDown .3s ease reverse';
      setTimeout(function() { notice.remove(); }, 300);
    }, 4000);
  }

  // 統一入口：精準捲動 + 高亮（取代 scrollIntoView）
  function deepLinkScrollAndHighlight(el, isComment) {
    if (!el) { return; }
    // 400ms 等上方卡片高度穩定
    setTimeout(function() {
      // 搬移到頂端（確保在第一格）
      var list = document.getElementById('postList');
      if (list && el.parentNode === list && list.firstChild !== el) {
        list.prepend(el);
      }
      // 精準像素捲動（雙重補強）
      scrollToTargetPrecise(el);
      // 4 秒紫金色高亮外框
      highlightTarget(el);
    }, 400);
  }

  // 🔗 將 Deep Link 核心函式掛載至 window 全域，供 index.html 呼叫
  window.handleDeepLinkHighlight = handleDeepLinkHighlight;
  window.scrollToTargetPrecise = scrollToTargetPrecise;
  window.deepLinkScrollAndHighlight = deepLinkScrollAndHighlight;
  window.showDeepLinkNotice = showDeepLinkNotice;

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', boot); } else { boot(); }
})();
