// ===== addon.js v7 - Pure Creative Portfolio & Exhibition ----
(function(){
  'use strict';

  const SUPABASE_URL = "https://kvicwvqjrfygnvqrzhah.supabase.co";
  const SUPABASE_KEY = "sb_publishable_f0zl8u-g5aUnvODo_UoQlg_Io7dRsA3";

  function getAuthFromLocalStorage(){
    try {
      const keys = Object.keys(localStorage);
      for (let k of keys){
        if(k.toLowerCase().includes('auth-token')){
          try {
            const val = JSON.parse(localStorage.getItem(k));
            if(val && val.user && val.user.id) return { userId: val.user.id, token: val.access_token };
          } catch(e){}
        }
      }
    } catch(e){}
    return null;
  }

  const auth = getAuthFromLocalStorage();

  function getHeaders(){
    const h = {
      'apikey': SUPABASE_KEY,
      'Content-Type': 'application/json'
    };
    if(auth && auth.token){
      h['Authorization'] = 'Bearer ' + auth.token;
    } else {
      h['Authorization'] = 'Bearer ' + SUPABASE_KEY;
    }
    return h;
  }

  async function supabaseFetch(path, options = {}){
    const url = SUPABASE_URL + '/rest/v1/' + path;
    const headers = getHeaders();
    const config = { ...options, headers: { ...headers, ...options.headers } };
    return fetch(url, config);
  }

  function showToast(msg){
    const t = document.createElement('div');
    t.className = 'fixed top-4 right-4 z-[999999] bg-green-600 text-white px-4 py-3 rounded-xl shadow-xl font-bold transition-all';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(()=>{ t.style.opacity='0'; t.style.transition='opacity 0.3s'; setTimeout(()=>t.remove(),300); }, 3000);
  }

  function currentUserId(){
    if(window.currentUser && window.currentUser.id) return window.currentUser.id;
    return auth ? auth.userId : null;
  }

  /* ★ 2026-12-11：把 home_circle 代碼轉成人看得懂的圈層名（找不到就原樣顯示） */
  function homeCircleLabel(code){
    if(!code) return '未設定圈層';
    try{
      const list = (window.ALL_CIRCLES || []);
      const hit = list.find(x => x && x.code === code);
      if(hit) return (hit.icon ? hit.icon + ' ' : '') + (hit.name || code);
    }catch(e){}
    return String(code);
  }

  function renderAvatarHtml(name, boardAvatarUrl, sizeClass = 'w-16 h-16') {
    const displayName = (name || '創作者').trim();
    const firstChar = displayName.charAt(0).toUpperCase();
    if (boardAvatarUrl && boardAvatarUrl.startsWith('http')) {
      return '<img src="' + boardAvatarUrl + '" class="' + sizeClass + ' rounded-full object-cover border-2 border-purple-500 shadow-md" />';
    }
    return '<div class="' + sizeClass + ' rounded-full bg-gradient-to-tr from-purple-600 to-indigo-600 text-white font-bold flex items-center justify-center shadow-md text-2xl border-2 border-purple-300">' + firstChar + '</div>';
  }

  function ensurePortfolioModal(){
    if(!document.getElementById('addonFolioStyle')){
      const s = document.createElement('style');
      s.id = 'addonFolioStyle';
      s.textContent =
        '.addon-folio-inner{width:100%;max-width:1080px;margin:0 auto;padding:0 22px;}'
        + '.addon-folio-topbar{position:sticky;top:0;z-index:5;background:rgba(8,10,15,.86);'
        + '-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border-bottom:1px solid rgba(255,255,255,.10);}'
        + '.addon-folio-topbar .addon-folio-inner{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:14px 22px;}'
        + '.addon-folio-back{display:inline-flex;align-items:center;gap:7px;cursor:pointer;border:1px solid rgba(168,85,247,.6);'
        + 'border-radius:999px;padding:9px 16px;font-size:.86rem;font-weight:800;color:#f3e8ff;font-family:inherit;'
        + 'background:linear-gradient(140deg,rgba(168,85,247,.32),rgba(244,114,182,.24));white-space:nowrap;}'
        + '.addon-folio-back:hover{background:linear-gradient(140deg,rgba(168,85,247,.5),rgba(244,114,182,.4));}'
        + '.addon-folio-t{font-size:1.02rem;font-weight:900;color:#f8fafc;}'
        + '.addon-folio-t small{display:block;font-size:.7rem;font-weight:600;color:#8b95a5;}'
        + '.addon-folio-hero{display:flex;flex-wrap:wrap;align-items:center;gap:18px;margin:22px 0 18px;padding:20px 22px;border-radius:18px;'
        + 'background:linear-gradient(150deg,rgba(168,85,247,.18),rgba(244,114,182,.12));border:1px solid rgba(168,85,247,.38);}'
        + '.addon-folio-hero h3{font-size:1.4rem;font-weight:900;color:#f8fafc;margin:0;}'
        + '.addon-folio-hero p{margin:4px 0 0;font-size:.82rem;color:#c4b5fd;}'
        + '@media (min-width:900px){#addonPortfolioGrid{grid-template-columns:repeat(3,minmax(0,1fr)) !important;}}';
      document.head.appendChild(s);
    }
    let modal = document.getElementById('addonPortfolioModal');
    if(!modal){
      modal = document.createElement('div');
      modal.id = 'addonPortfolioModal';
      /* ★ 2026-12-10 依創辦人指示：整頁大視窗（Full-Page View），寬度對齊 1080px 雜誌版心。
         取消原本「置中小彈窗」寫法；改為鋪滿主畫面、頂部附「← 返回討論牆」。 */
      modal.className = 'fixed inset-0 z-[99999] hidden overflow-y-auto';
      modal.style.background = 'radial-gradient(1200px 600px at 50% -10%,#141a26 0%,#0b0c10 55%,#050608 100%)';
      modal.innerHTML = `
        <div class="addon-folio-topbar"><div class="addon-folio-inner">
          <button id="addonCloseModalBtn" class="addon-folio-back" type="button">← 返回討論牆</button>
          <div class="addon-folio-t">🎨 我的作品集名片<small>AI 藝術、音樂影音與網站作品展覽館</small></div>
        </div></div>
        <div class="addon-folio-inner pb-16">
          <div class="addon-folio-hero">
            <div id="addonAuthorAvatarContainer"></div>
            <div>
              <h3 id="addonAuthorName">創作者藝術展覽館</h3>
              <p id="addonAuthorCircle">生活圈層：載入中</p>
            </div>
            <span class="text-xs bg-purple-100 text-purple-700 px-3 py-1 rounded-full font-bold ml-auto">嚴選創作展覽館</span>
          </div>
          <div id="addonAvatarConfigArea" class="mb-4 hidden"></div>
          <div class="mb-6">
            <div class="flex justify-between items-center mb-3 flex-wrap gap-2">
              <p class="text-xs text-slate-400 uppercase tracking-wider font-bold">✨ AI 藝術、音樂影音與網站作品展</p>
            </div>
            <div id="addonPortfolioGrid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-3 bg-slate-50 rounded-2xl border border-slate-100 min-h-[220px]">
              <div class="p-6 text-center text-slate-400 col-span-full">⏳ 正在策展中...</div>
            </div>
          </div>
          <button id="addonCopyLinkBtn" class="btn btn-primary w-full py-3 font-medium shadow-lg">🔗 複製我的創作者展覽館網址分享</button>
        </div>
      `;
      document.body.appendChild(modal);

      modal.addEventListener('click', (e) => {
        /* 整頁版：僅按「← 返回討論牆」才關閉 —— 點空白背景不再關閉（整頁背景即空白） */
        if(e.target.id === 'addonCloseModalBtn'){
          window.closeCreatorPortfolio();
        }
      });
    }
  }

  async function openCreatorPortfolio(uid){
    ensurePortfolioModal();
    const modal = document.getElementById('addonPortfolioModal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    modal.scrollTop = 0;
    try { document.body.style.overflow = 'hidden'; } catch(e){}   /* 整頁視窗自行捲動，鎖住底層頁面 */

    const nameEl0 = document.getElementById('addonAuthorName');
    const circleEl0 = document.getElementById('addonAuthorCircle');
    const gridEl0 = document.getElementById('addonPortfolioGrid');

    /* ★ 2026-12-11 修正：uid 為空時原本會打 author_id=eq.null → PostgREST 400
       （22P02 invalid input syntax for type uuid）→ 回應是錯誤物件不是陣列 →
       .filter() TypeError → 被 catch 成紅字「策展載入失敗」。這裡先擋掉。 */
    if(!uid || String(uid) === 'null' || String(uid) === 'undefined'){
      if(nameEl0) nameEl0.innerText = '創作者藝術展覽館';
      if(circleEl0) circleEl0.innerText = '生活圈層：尚未取得帳號';
      if(gridEl0) gridEl0.innerHTML = '<div class="p-6 text-center text-slate-400 col-span-full">請先以 Google 登入，才能開啟你的作品集名片。</div>';
      return;
    }

    const copyBtn = document.getElementById('addonCopyLinkBtn');
    if(copyBtn){
      copyBtn.onclick = () => {
        const shareUrl = window.location.origin + window.location.pathname + '?creator=' + uid;
        navigator.clipboard.writeText(shareUrl).then(() => {
          showToast('✅ 已成功複製創作者展覽館網址');
        });
      };
    }

    const nameEl = document.getElementById('addonAuthorName');
    const circleEl = document.getElementById('addonAuthorCircle');
    const avatarContainer = document.getElementById('addonAuthorAvatarContainer');
    const avatarConfigArea = document.getElementById('addonAvatarConfigArea');
    const grid = document.getElementById('addonPortfolioGrid');

    nameEl.innerText = '載入中...';
    circleEl.innerText = '生活圈層：讀取中';
    avatarContainer.innerHTML = renderAvatarHtml('創作者', null);
    avatarConfigArea.classList.add('hidden');
    grid.innerHTML = '<div class="p-6 text-center text-slate-400 col-span-full">⏳ 正在策展中...</div>';

    try {
      let nick = '創作者', circle = '未設定圈層', boardAvatarUrl = null;
      const profResp = await supabaseFetch(`users_profile?id=eq.${encodeURIComponent(uid)}&select=*`, {method:'GET'});
      const profRaw = await profResp.json().catch(()=>null);
      /* ★ 2026-12-11：anon 讀 users_profile 會被 RLS 擋成 401 錯誤物件（不是陣列）。
         一律先確認是陣列，避免把錯誤物件當資料用。 */
      const profData = Array.isArray(profRaw) ? profRaw : [];
      if(profData.length > 0){
        nick = profData[0].nickname || nick;
        /* ★ 修正：真實欄名是 home_circle；circle_code 不存在（PostgREST 42703） */
        circle = profData[0].home_circle || profData[0].circle_code || circle;
        boardAvatarUrl = profData[0].board_avatar_url || null;
      } else {
        /* 沒有 profile 時，退回登入者的顯示名稱，避免顯示「創作者」 */
        const cu = window.currentUser || {};
        const nm = (cu.user_metadata && cu.user_metadata.full_name) || (cu.email ? String(cu.email).split('@')[0] : '');
        if(nm) nick = nm;
      }
      nameEl.innerText = nick + ' 的 AI 藝術與應用展覽館';
      circleEl.innerText = '生活圈層：' + homeCircleLabel(circle);
      avatarContainer.innerHTML = renderAvatarHtml(nick, boardAvatarUrl);

      const myId = currentUserId();
      if(myId && myId === uid){
        avatarConfigArea.classList.remove('hidden');
        avatarConfigArea.innerHTML = `
          <div class="p-3 bg-purple-50 rounded-xl border border-purple-200">
            <p class="text-xs font-bold text-purple-800 mb-1">🖼️ 佈告欄專用公開頭像隱私設定</p>
            <div class="flex gap-2">
              <input type="text" id="addonAvatarInput" placeholder="輸入圖片網址 (留空則使用漸層首字母)" value="${boardAvatarUrl || ''}" class="input input-bordered input-sm flex-1 text-xs" />
              <button id="addonSaveAvatarBtn" class="btn btn-sm btn-primary text-xs">儲存頭像</button>
            </div>
          </div>
        `;
        document.getElementById('addonSaveAvatarBtn').onclick = async () => {
          const newUrl = document.getElementById('addonAvatarInput').value.trim();
          try {
            await supabaseFetch(`users_profile?id=eq.${uid}`, {
              method: 'PATCH',
              body: JSON.stringify({ board_avatar_url: newUrl || null })
            });
            showToast('✅ 佈告欄公開頭像更新成功！');
            openCreatorPortfolio(uid);
          } catch(err){
            alert('更新失敗：' + err.message);
          }
        };
      }

      const resp = await supabaseFetch(`forum_posts?author_id=eq.${encodeURIComponent(uid)}&order=created_at.desc`, {method:'GET'});
      const rawPosts = await resp.json().catch(()=>null);
      /* ★ 2026-12-11：錯誤時 PostgREST 回傳的是錯誤物件（非陣列）；若直接 .filter 會 TypeError
         並被外層 catch 成紅字「策展載入失敗」。這裡一律先正規化為陣列。 */
      const allPosts = Array.isArray(rawPosts) ? rawPosts : [];

      const posts = allPosts.filter(p => {
        const title = (p.title || '').toLowerCase();
        const content = (p.content || '').toLowerCase();
        if(title.includes('taichung') || title.includes('台中') || content.includes('taichung') || content.includes('台中')) {
          return false;
        }
        const isShowcase = (p.type === 'AI_SHOWCASE' || p.post_type === 'AI_SHOWCASE');
        const hasMedia = !!p.image_url || !!p.external_url;
        return isShowcase || hasMedia;
      });

      if(posts.length === 0){
        grid.innerHTML = '<div class="p-6 text-center text-slate-400 col-span-full">尚未發佈藝術、影音或 AI 網站作品，點擊「✨ 發表我的 AI 作品」即可自動收錄至此。</div>';
        return;
      }

      grid.innerHTML = '';
      for(let p of posts){
        const card = document.createElement('div');
        card.className = 'bg-white rounded-xl p-3 border border-slate-200 shadow-sm flex flex-col justify-between';
        
        const extUrl = (p.external_url || '').toLowerCase();
        let badge = '<span class="chip bg-purple-100 text-purple-700 text-xs px-2 py-0.5 rounded">🎨 AI 創作展品</span>';
        let mediaHtml = '';
        let actionBtn = '';

        if(extUrl.includes('suno') || extUrl.includes('udio')){
          badge = '<span class="chip bg-indigo-100 text-indigo-700 text-xs px-2 py-0.5 rounded">🎵 AI 音樂黑膠</span>';
          mediaHtml = '<div class="bg-gradient-to-r from-purple-600 to-indigo-600 text-white p-4 rounded-xl mb-2 text-center text-xs font-bold shadow-inner">🎵 AI 原創音樂黑膠展品</div>';
          actionBtn = '<a href="' + p.external_url + '" target="_blank" class="btn btn-sm bg-purple-600 hover:bg-purple-700 text-white w-full text-xs font-bold mt-2 shadow">🎵 聆聽 AI 原創歌曲 ↗</a>';
        } else if(extUrl.includes('youtube') || extUrl.includes('youtu.be') || extUrl.includes('tiktok') || extUrl.includes('runway') || extUrl.includes('kling') || extUrl.includes('sora')){
          badge = '<span class="chip bg-red-100 text-red-700 text-xs px-2 py-0.5 rounded">🎬 AI 影音短片</span>';
          mediaHtml = '<div class="bg-gradient-to-r from-slate-800 to-zinc-900 text-white p-4 rounded-xl mb-2 text-center text-xs font-bold shadow-inner">🎬 電影級 AI 影音展品</div>';
          actionBtn = '<a href="' + p.external_url + '" target="_blank" class="btn btn-sm bg-slate-800 hover:bg-slate-900 text-white w-full text-xs font-bold mt-2 shadow">🎬 觀看 AI 短影音作品 ↗</a>';
        } else if(extUrl.includes('github') || extUrl.includes('vercel') || extUrl.includes('netlify') || extUrl.includes('pages.dev') || extUrl.includes('replit') || p.type === 'AI_SHOWCASE'){
          badge = '<span class="chip bg-blue-100 text-blue-700 text-xs px-2 py-0.5 rounded">🚀 AI 網站與程式</span>';
          mediaHtml = '<div class="bg-gradient-to-r from-blue-600 to-cyan-600 text-white p-4 rounded-xl mb-2 text-center text-xs font-bold shadow-inner">🚀 互動式 AI 網站與程式</div>';
          const linkUrl = p.external_url || '#';
          actionBtn = '<a href="' + linkUrl + '" target="_blank" class="btn btn-sm bg-blue-600 hover:bg-blue-700 text-white w-full text-xs font-bold mt-2 shadow">🚀 線上體驗 AI 網站 / 程式 ↗</a>';
        } else if(p.image_url){
          badge = '<span class="chip bg-amber-100 text-amber-700 text-xs px-2 py-0.5 rounded">🖼️ 高清 AI 畫作</span>';
          mediaHtml = '<img src="' + p.image_url + '" class="w-full h-36 object-cover rounded-xl mb-2 shadow-sm" />';
          if(p.external_url){
            actionBtn = '<a href="' + p.external_url + '" target="_blank" class="btn btn-sm bg-amber-600 hover:bg-amber-700 text-white w-full text-xs font-bold mt-2 shadow">🔗 開啟作品連結 ↗</a>';
          }
        }

        card.innerHTML = `
          <div>
            <div class="flex justify-between items-center mb-1">${badge}<span class="text-xs text-slate-400">▲ ${p.upvotes || 0}</span></div>
            <h4 class="font-bold text-sm text-slate-800 line-clamp-1 mb-1">${p.title || '無題'}</h4>
            <p class="text-xs text-slate-600 line-clamp-2 mb-2">${p.content || ''}</p>
            ${mediaHtml}
          </div>
          <div>${actionBtn}</div>
        `;
        grid.appendChild(card);
      }
    } catch(e){
      grid.innerHTML = '<div class="p-6 text-center text-red-400 col-span-full">策展載入失敗</div>';
    }
  }
  /* ★ 2026-12-11：對外仍以 window.openCreatorPortfolio 暴露（不破壞既有呼叫契約） */
  window.openCreatorPortfolio = openCreatorPortfolio;

  window.closeCreatorPortfolio = function(){
    const modal = document.getElementById('addonPortfolioModal');
    if(modal){ modal.classList.add('hidden'); modal.classList.remove('flex'); modal.scrollTop = 0; }
    try { document.body.style.overflow = ''; } catch(e){}
  };

  function ensurePortfolioButton(){
    if(document.getElementById('addonPortfolioBtn')) return;
    const logoutBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('登出') || b.textContent.includes('Logout'));
    const port = document.createElement('button');
    port.id = 'addonPortfolioBtn';
    port.className = 'btn btn-ghost text-xs sm:text-sm ml-2 bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100';
    port.innerHTML = '🎨 我的作品集名片';
    port.onclick = () => { openCreatorPortfolio(currentUserId()); };
    if(logoutBtn && logoutBtn.parentNode){
      logoutBtn.parentNode.insertBefore(port, logoutBtn);
    } else {
      const nav = document.querySelector('nav') || document.body;
      nav.appendChild(port);
    }
  }

  async function enhancePostsOnce(){
    try{
      const resp = await supabaseFetch(`forum_posts?order=created_at.desc&limit=50`, {method:'GET'});
      const posts = await resp.json();
      if(!posts) return;

      const myId = currentUserId();
      const authorIds = [...new Set(posts.map(p => p.author_id).filter(Boolean))];
      let profilesMap = {};
      if(authorIds.length > 0){
        const profResp = await supabaseFetch(`users_profile?id=in.(${authorIds.join(',')})&select=id,nickname,board_avatar_url`, {method:'GET'});
        const profs = await profResp.json();
        if(profs && Array.isArray(profs)){
          profs.forEach(pr => { profilesMap[pr.id] = pr; });
        }
      }

      posts.forEach(p => {
        const el = document.getElementById('post-' + p.id);
        if(!el) return;
        if(el.dataset.privacyAvatarDone === '1') return;
        el.dataset.privacyAvatarDone = '1';

        const prof = profilesMap[p.author_id] || {};
        const authorName = prof.nickname || p.author_name || '創作者';
        const boardAvatar = prof.board_avatar_url;

        const avatarEls = el.querySelectorAll('img[alt*="avatar"], .avatar img, img[src*="dicebear"], img[src*="avatar"]');
        avatarEls.forEach(img => {
          const wrapper = document.createElement('div');
          wrapper.innerHTML = renderAvatarHtml(authorName, boardAvatar, 'w-10 h-10');
          img.parentNode.replaceChild(wrapper.firstChild, img);
        });

        if(p.tool_name && !el.querySelector('.addon-tool-badge')){
          const badge = document.createElement('span');
          badge.className = 'addon-tool-badge chip bg-purple-100 text-purple-700 text-xs px-2 py-0.5 rounded ml-2 inline-block';
          badge.textContent = `🛠️ ${p.tool_name}`;
          const titleArea = el.querySelector('h3, .card-title, .font-bold');
          if(titleArea) titleArea.appendChild(badge);
        }

        if(p.external_url && !el.querySelector('.addon-suno-box')){
          const footer = document.createElement('div');
          footer.className = 'addon-suno-box mt-3 pt-2 border-t border-slate-100';
          const sku = p.external_url.toLowerCase().includes('suno') || p.external_url.toLowerCase().includes('udio');
          const txt = sku ? '🎵 點此開啟 Suno / Udio 聆聽 AI 原創音樂 ↗' : '🔗 開啟體驗 AI 作品 / 專案 ↗';
          const btnClass = sku ? 'bg-purple-600 hover:bg-purple-700 text-white' : 'bg-blue-600 hover:bg-blue-700 text-white';
          footer.innerHTML = '<a href="' + p.external_url + '" target="_blank" class="inline-block px-4 py-2 rounded-xl text-xs font-bold shadow-md transition-all ' + btnClass + '">' + txt + '</a>';
          el.appendChild(footer);
        }

        if(myId && p.author_id === myId && !el.querySelector('.addon-del-btn')){
          const del = document.createElement('button');
          del.className = 'addon-del-btn absolute top-3 right-3 text-red-500 hover:text-red-700 text-xs font-bold bg-red-50 px-2 py-1 rounded border border-red-200';
          del.textContent = '🗑️ 刪除';
          del.onclick = async (e) => {
            e.stopPropagation();
            if(!confirm('確定刪除此篇貼文嗎？')) return;
            try{
              await supabaseFetch(`forum_posts?id=eq.${p.id}`, {method:'DELETE'});
              el.remove();
              showToast('✅ 已成功刪除貼文');
            } catch(err){
              alert('刪除失敗：' + err.message);
            }
          };
          el.style.position = 'relative';
          el.appendChild(del);
        }
      });
    } catch(e){
      console.log('enhance avatar err:', e);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    console.log('Circle Board Addon v7 (Art Exhibition Gallery) loaded.');
    ensurePortfolioModal();
    ensurePortfolioButton();

    setTimeout(enhancePostsOnce, 1000);
    setInterval(enhancePostsOnce, 4000);

    const urlParams = new URLSearchParams(window.location.search);
    const creatorUid = urlParams.get('creator');
    if(creatorUid){
      setTimeout(()=> openCreatorPortfolio(creatorUid), 800);
    }
  });
})();

// ===== Google Maps Button Enhancer Module =====
(function(){
  'use strict';
  function enhanceGoogleMapsLinks(){
    try {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
      let node;
      const textNodes = [];
      while(node = walker.nextNode()){
        if(node.nodeValue && node.nodeValue.includes('google.com/maps')){
          textNodes.push(node);
        }
      }

      textNodes.forEach(node => {
        const parent = node.parentNode;
        if(!parent) return;
        // Check ancestor for dataset flag
        let card = parent.closest('.card, [id^="post-"], article, div');
        if(card && card.dataset.mapsBtnDone === '1') return;
        if(card) card.dataset.mapsBtnDone = '1';

        let text = node.nodeValue;
        // Regex for google maps url
        const urlRegex = /(https?:\/\/(?:www\.)?google\.com\/maps[^\s<"]+)/g;
        if(urlRegex.test(text)){
          const span = document.createElement('span');
          // Replace URL with button HTML
          const replacedHtml = text.replace(urlRegex, (match) => {
            return '<a href="' + match + '" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:6px;margin:6px 0;padding:7px 14px;background:linear-gradient(135deg,#2563eb,#3b82f6);color:#fff;border-radius:999px;font-size:13px;font-weight:600;text-decoration:none;box-shadow:0 2px 6px rgba(37,99,235,0.25);">📍 開啟 Google 地圖看更多真實照片 ↗</a>';
          });
          span.innerHTML = replacedHtml;
          parent.replaceChild(span, node);
        }
      });
    } catch(e){
      console.log('maps enhancer err:', e);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(enhanceGoogleMapsLinks, 800);
    setTimeout(enhanceGoogleMapsLinks, 2000);
    setTimeout(enhanceGoogleMapsLinks, 4500);
    setInterval(enhanceGoogleMapsLinks, 5000);
  });
})();
