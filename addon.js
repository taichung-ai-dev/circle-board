// ===== addon.js v4 - pure REST API ----
(function(){
  'use strict';

  // Real Supabase config (extracted from index.html)
  const SUPABASE_URL = "https://kvicwvqjrfygnvqrzhah.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_f0zl8u-g5aUnvODo_UoQlg_Io7dRsA3";

  // --- helpers ---
  function getAuthFromLocalStorage(){
    try {
      const entries = localStorage.getItem('__auth_tokens__');
      // Actually we need to find keys containing auth-token
      const keys = Object.keys(localStorage);
      for (let k of keys){
        if(k.toLowerCase().includes('auth-token')){
          const val = JSON.parse(localStorage.getItem(k));
          if(val && val.user && val.user.id) return { userId: val.user.id, token: val.access_token || val.access_token };
        }
      }
      // Fallback: parse every auth-token* key
      for (let k of keys){
        if(k.toLowerCase().includes('auth-token')){
          try {
            const val = JSON.parse(localStorage.getItem(k));
            if(val && val.user && val.user.id) return { userId: val.user.id, token: val.access_token || val.access_token };
          } catch(e){}
        }
      }
    } catch(e){}
    return null;
  }

  const auth = getAuthFromLocalStorage();

  function getHeaders(){
    const h = {
      'apikey': SUPABASE_ANON_KEY,
      'Content-Type': 'application/json'
    };
    if(auth && auth.token){
      h['Authorization'] = 'Bearer ' + auth.token;
    } else {
      // If no token, just use anon key (may be limited)
      h['Authorization'] = 'Bearer ' + SUPABASE_ANON_KEY;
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
    t.className = 'fixed top-4 right-4 z-50 bg-green-600 text-white px-4 py-3 rounded-xl shadow-xl font-bold transition-all';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(()=>{ t.style.opacity='0'; t.style.transition='opacity 0.3s'; setTimeout(()=>t.remove(),300); }, 3000);
  }

  // 1. Helper: activate a post mode
  function activatePostMode(mode){
    const typeSelect = document.getElementById('typeSelect');
    if(typeSelect){
      for(let opt of typeSelect.options){
        if(opt.value === mode || (opt.text && opt.text.includes(mode))){
          typeSelect.value = opt.value;
          break;
        }
      }
      typeSelect.dispatchEvent(new Event('change'));
    }
    showPostHint(mode);
    const compose = document.getElementById('composeBox');
    if(compose){ compose.scrollIntoView({behavior:'smooth'}); }
    const title = document.getElementById('postTitle');
    if(title){ title.focus(); }
  }

  // 2. Post hint box
  let hintBox = document.getElementById('addonPostHint');
  if(!hintBox){
    hintBox = document.createElement('div');
    hintBox.id = 'addonPostHint';
    hintBox.className = 'card bg-purple-50 border border-purple-300 rounded-xl p-4 mb-4 hidden';
    const composeBox = document.getElementById('composeBox');
    if(composeBox){ composeBox.parentNode.insertBefore(hintBox, composeBox); }
  }
  function showPostHint(mode){
    if(!hintBox) return;
    hintBox.classList.remove('hidden');
    if(mode === 'AI_SHOWCASE'){
      hintBox.innerHTML = '<div class="flex items-start gap-2"><span class="text-xl">🎨</span><div><p class="font-bold text-purple-800">AI 創作展示模式</p><p class="text-purple-700 text-sm mt-1">歡迎發表 AI 畫作、Suno 歌曲與網站作品。發布成功後將自動顯示綠色提示並更新！</p></div></div>';
    } else if(mode === 'MARKET'){
      hintBox.innerHTML = '<div class="flex items-start gap-2"><span class="text-xl">🤝</span><div><p class="font-bold text-green-800">同城純面交市集模式</p><p class="text-green-700 text-sm mt-1">請填寫價格（新台幣）。嚴禁外部釣魚連結與詐騙關鍵字。</p></div></div>';
    } else if(mode === 'QA'){
      hintBox.innerHTML = '<div class="flex items-start gap-2"><span class="text-xl">❓</span><div><p class="font-bold text-blue-800">同圈專業問答模式</p><p class="text-blue-700 text-sm mt-1">請提出內行專業疑問或分享實務經驗。</p></div></div>';
    } else if(mode === 'MEETUP'){
      hintBox.innerHTML = '<div class="flex items-start gap-2"><span class="text-xl">🎉</span><div><p class="font-bold text-orange-800">同城拼單揪團模式</p><p class="text-orange-700 text-sm mt-1">請清楚說明活動時間、地點與費用分攤方式。</p></div></div>';
    } else {
      hintBox.classList.add('hidden');
    }
  }

  // 3. Add helper capsules under hero banner
  function insertCapsules(){
    const heroBanners = document.querySelectorAll('.ai-hero, div[style*="gradient"]');
    if(heroBanners.length > 0 && !document.getElementById('addonCapsules')){
      const div = document.createElement('div');
      div.id = 'addonCapsules';
      div.className = 'flex gap-2 mb-4 mt-3 flex-wrap';
      div.innerHTML = `
        <button class="btn btn-ghost flex-1 py-2 text-xs sm:text-sm font-medium" onclick="activatePostMode('QA')">❓ 同圈專業問答</button>
        <button class="btn btn-ghost flex-1 py-2 text-xs sm:text-sm font-medium" onclick="activatePostMode('MARKET')">🤝 同城純面交市集</button>
        <button class="btn btn-ghost flex-1 py-2 text-xs sm:text-sm font-medium" onclick="activatePostMode('MEETUP')">🎉 同城拼單揪團</button>
      `;
      heroBanners[0].parentNode.insertBefore(div, heroBanners[0].nextSibling);
    }
  }
  insertCapsules();

  // 4. Add portfolio button next to logout
  function ensurePortfolioButton(){
    if(document.getElementById('addonPortfolioBtn')) return;
    const logoutBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('登出') || b.textContent.includes('Logout'));
    const port = document.createElement('button');
    port.id = 'addonPortfolioBtn';
    port.className = 'btn btn-ghost text-xs sm:text-sm ml-2 bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100';
    port.innerHTML = '🎨 我的作品集名片';
    port.onclick = () => { const uid = currentUserId(); openCreatorPortfolio(uid); };
    if(logoutBtn && logoutBtn.parentNode){ logoutBtn.parentNode.insertBefore(port, logoutBtn); }
    else { const nav = document.querySelector('nav') || document.body; nav.appendChild(port); }
  }

  // 5. Current user id
  function currentUserId(){
    if(window.currentUser && window.currentUser.id) return window.currentUser.id;
    return auth ? auth.userId : null;
  }

  // 6. Creator portfolio (direct REST)
  function openCreatorPortfolio(uid){
    const modal = document.getElementById('addonPortfolioModal');
    if(!modal){
      // create if needed
      const m = document.createElement('div');
      m.id = 'addonPortfolioModal';
      m.className = 'fixed inset-0 z-50 hidden items-center justify-center bg-black/60 backdrop-blur-sm p-4';
      m.innerHTML = `
        <div class="bg-white rounded-2xl p-6 max-w-xl w-full shadow-2xl relative max-h-[90vh] overflow-y-auto">
          <button class="absolute top-4 right-4 text-gray-400 hover:text-gray-700 text-xl font-bold" onclick="closeCreatorPortfolio()">✕</button>
          <div class="flex items-center gap-4 mb-4">
            <img id="addonAuthorAvatar" class="w-16 h-16 rounded-full object-cover border-2 border-purple-500 shadow-md" />
            <div>
              <h3 id="addonAuthorName" class="text-xl font-bold text-slate-800">創作者名片</h3>
              <p id="addonAuthorCircle" class="text-sm text-slate-500">生活圈層：載入中</p>
            </div>
          </div>
          <div class="mb-5">
            <p class="text-xs text-slate-400 uppercase tracking-wider mb-2">作品與推文精選</p>
            <div id="addonPortfolioGrid" class="grid grid-cols-1 sm:grid-cols-2 gap-3 p-2 bg-slate-50 rounded-xl border border-slate-100 min-h-[150px]"><div class="p-6 text-center text-slate-400 col-span-full">⏳ 載入中...</div></div>
          </div>
          <button id="addonCopyLinkBtn" class="btn btn-primary w-full py-3 font-medium shadow-lg">🔗 複製我的作品集網址分享</button>
        </div>
      `;
      document.body.appendChild(m);
      modal = m;
    }
    modal.classList.remove('hidden');
    modal.classList.add('flex');

    const copyBtn = document.getElementById('addonCopyLinkBtn');
    if(copyBtn){
      copyBtn.onclick = () => {
        const shareUrl = window.location.href.split('?')[0] + '?creator=' + uid;
        navigator.clipboard.writeText(shareUrl).then(()=>{
          showToast('✅ 已成功複製作品集網址');
        });
      };
    }

    // Fetch author profile
    const nameEl = document.getElementById('addonAuthorName');
    const circleEl = document.getElementById('addonAuthorCircle');
    const avatarEl = document.getElementById('addonAuthorAvatar');

    (async function(){ 
      try{
        let nick='', circle='未設定圈層', avatar='https://api.dicebear.com/7.x/avataaars/svg?seed=' + uid;
        if(auth && auth.userId){
          try{
            const prof = await supabaseFetch(`users_profile?id=eq.${auth.userId}&select=*`, {method:'GET'});
            const data = await prof.json();
            if(data && data.length){
              nick = data[0].nickname || nick;
              circle = data[0].circle_code || circle;
              if(data[0].avatar_url) avatar = data[0].avatar_url;
            }
          }catch(e){ console.log('profile fetch err', e); }
        }
        nameEl.innerText = nick;
        circleEl.innerText = '生活圈層代碼：' + circle;
        avatarEl.src = avatar;
      }catch(e){ nameEl.innerText='載入失敗'; }

      // Fetch posts
      const grid = document.getElementById('addonPortfolioGrid');
      grid.innerHTML = '<div class="p-6 text-center text-slate-400 col-span-full">⏳ 載入中...</div>';
      try{
        const resp = await supabaseFetch(`forum_posts?author_id=eq.${uid}&order=created_at.desc`, {method:'GET'});
        const posts = await resp.json();
        if(!posts || posts.length===0){
          grid.innerHTML = '<div class="p-6 text-center text-slate-400 col-span-full">目前尚無發表作品，快來發布您的第一個 AI 創作吧！</div>';
          return;
        }
        grid.innerHTML = '';
        for(let p of posts){
          const card = document.createElement('div');
          card.className = 'bg-white rounded-xl p-3 border border-slate-200 shadow-sm flex flex-col justify-between';
          let badge = '';
          if(p.type === 'AI_SHOWCASE') badge = '<span class="chip bg-purple-100 text-purple-700 text-xs px-2 py-0.5 rounded">🎨 AI 創作</span>';
          else if(p.type === 'MARKET') badge = '<span class="chip bg-green-100 text-green-700 text-xs px-2 py-0.5 rounded">🤝 市集</span>';
          else badge = `<span class="chip bg-slate-100 text-slate-700 text-xs px-2 py-0.5 rounded">${p.type}</span>`;

          let media = '';
          if(p.image_url){
            media = `<img src="${p.image_url}" class="w-full h-32 object-cover rounded-lg mb-2" />`;
          } else if(p.external_url && p.external_url.toLowerCase().includes('suno')){
            media = `<div class="bg-gradient-to-r from-purple-600 to-indigo-600 text-white p-3 rounded-lg mb-2 text-center text-xs font-bold shadow-inner">🎵 AI 原創音樂黑膠預覽卡</div>`;
          }

          let link = '';
          if(p.external_url){
            const sku = p.external_url.toLowerCase().includes('suno');
            const txt = sku ? '🎵 點此開啟 Suno 聆聽 AI 歌曲 ↗' : '🔗 開啟外部作品 / 專案 ↗';
            link = `<a href="${p.external_url}" target="_blank" class="text-xs text-purple-600 font-bold hover:underline mt-2 inline-block">${txt}</a>`;
          }
          card.innerHTML = `
            <div>
              <div class="flex justify-between items-center mb-1">${badge}<span class="text-xs text-slate-400">▲ ${p.upvotes || 0}</span></div>
              <h4 class="font-bold text-sm text-slate-800 line-clamp-1 mb-1">${p.title}</h4>
              <p class="text-xs text-slate-600 line-clamp-2 mb-2">${p.content || ''}</p>
              ${media}
            </div>
            <div>${link}</div>
          `;
          grid.appendChild(card);
        }
      }catch(e){ grid.innerHTML = '<div class="p-6 text-center text-red-400 col-span-full">載入作品失敗，請稍後再試。</div>'; }
    })();
  }

  function closeCreatorPortfolio(){
    const modal = document.getElementById('addonPortfolioModal');
    if(modal){ modal.classList.add('hidden'); modal.classList.remove('flex'); }
  }

  // 7. Initial post list enhancement: fetch all recent posts, attach Suno button & delete button
  function loadAndEnhancePosts(limit = 30){
    (async function(){
      try{
        const resp = await supabaseFetch(`forum_posts?order=created_at.desc&limit=${limit}`, {method:'GET'});
        const posts = await resp.json();
        if(!posts || posts.length === 0) return;
        for(let p of posts){
          const el = document.getElementById('post-' + p.id);
          if(!el) continue;
          // Tool name badge
          if(p.tool_name){
            const badge = document.createElement('span');
            badge.className = 'chip bg-purple-100 text-purple-700 text-xs px-2 py-0.5 rounded float-right mr-1 mt-1';
            badge.textContent = `🛠️ ${p.tool_name}`;
            const titleArea = el.querySelector('.card-title, h3, .card-title') || el.querySelector('.font-bold');
            if(titleArea) titleArea.appendChild(badge);
          }
          // External url footer
          if(p.external_url){
            const footer = document.createElement('div');
            footer.className = 'mt-2 text-xs font-bold';
            const sku = p.external_url.toLowerCase().includes('suno');
            const txt = sku ? '🎵 點此開啟 Suno 聆聽 AI 原創歌曲 ↗' : '🔗 開啟體驗 AI 作品 / 專案 ↗';
            const a = document.createElement('a');
            a.href = p.external_url;
            a.target = '_blank';
            a.className = sku ? 'text-purple-600 hover:underline' : 'text-blue-600 hover:underline';
            a.textContent = txt;
            footer.appendChild(a);
            // find the inner content div (exclude the title area)
            const content = el.querySelector('.card-body, .card-content, .post-content');
            const titleArea = el.querySelector('.card-title, h3, .card-title');
            // Insert footer after the content area that is after title
            const insertAfter = titleArea ? titleArea.nextSibling : el.firstChild;
            el.insertBefore(footer, insertAfter);
          }
          // Delete button for author
          const authorId = el.getAttribute('data-author-id');
          if(authorId && authorId === currentUserId()){
            const del = document.createElement('button');
            del.className = 'absolute top-2 right-2 text-red-500 hover:text-red-700 text-sm font-bold';
            del.textContent = '🗑️ 刪除';
            del.onclick = async (e) => {
              e.stopPropagation();
              if(!confirm('確定刪除此篇貼文嗎？')) return;
              try{
                await supabaseFetch(`forum_posts?id=eq.${p.id}`, {method:'DELETE'});
                // remove element
                el.remove();
                // also maybe refresh portfolio if open
                const portfolio = document.getElementById('addonPortfolioModal');
                if(portfolio && !portfolio.classList.contains('hidden')){
                  const uid = portfolio.querySelector('#addonAuthorId')?.dataset.id || (currentUserId());
                  if(uid) openCreatorPortfolio(uid);
                }
              }catch(err){
                alert('刪除失敗：' + err.message);
              }
            };
            el.style.position = 'relative';
            el.style.paddingRight = '30px';
            el.appendChild(del);
          }
        }
      }catch(e){
        console.log('post enhance err', e);
      }
    })();
  }

  // 8. Post submission success toast (listen for global custom event if present)
  window.addEventListener('postSubmitted', (e)=>{
    showToast('✅ 作品已成功發佈！');
  });

  // 9. Init on DOMContentLoaded
  document.addEventListener('DOMContentLoaded', () => {
    console.log('Circle Board Addon v4 (pure REST) loaded.');
    ensurePortfolioButton();
    loadAndEnhancePosts(50);
    // Check URL creator param
    const urlParams = new URLSearchParams(window.location.search);
    const creatorUid = urlParams.get('creator');
    if(creatorUid){
      setTimeout(()=> openCreatorPortfolio(creatorUid), 600);
    }
    // Also re-run if posts added later (mutation observer)
    const observer = new MutationObserver((mutations) => {
      mutations.forEach(m => {
        if(m.addedNodes.length){
          loadAndEnhancePosts(20);
        }
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });
  });
})();
