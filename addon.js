// ===== addon.js v5 - Stable Clean & Safe ----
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

  // 1. Portfolio Modal setup
  function ensurePortfolioModal(){
    let modal = document.getElementById('addonPortfolioModal');
    if(!modal){
      modal = document.createElement('div');
      modal.id = 'addonPortfolioModal';
      modal.className = 'fixed inset-0 z-[99999] hidden items-center justify-center bg-black/60 backdrop-blur-sm p-4';
      modal.innerHTML = `
        <div class="bg-white rounded-2xl p-6 max-w-xl w-full shadow-2xl relative max-h-[90vh] overflow-y-auto">
          <button id="addonCloseModalBtn" class="absolute top-4 right-4 text-gray-400 hover:text-gray-700 text-2xl font-bold p-2" aria-label="關閉">✕</button>
          <div class="flex items-center gap-4 mb-4">
            <img id="addonAuthorAvatar" class="w-16 h-16 rounded-full object-cover border-2 border-purple-500 shadow-md" />
            <div>
              <h3 id="addonAuthorName" class="text-xl font-bold text-slate-800">創作者名片</h3>
              <p id="addonAuthorCircle" class="text-sm text-slate-500">生活圈層：載入中</p>
            </div>
          </div>
          <div class="mb-5">
            <p class="text-xs text-slate-400 uppercase tracking-wider mb-2">作品與推文精選</p>
            <div id="addonPortfolioGrid" class="grid grid-cols-1 sm:grid-cols-2 gap-3 p-2 bg-slate-50 rounded-xl border border-slate-100 min-h-[150px]">
              <div class="p-6 text-center text-slate-400 col-span-full">⏳ 載入中...</div>
            </div>
          </div>
          <button id="addonCopyLinkBtn" class="btn btn-primary w-full py-3 font-medium shadow-lg">🔗 複製我的作品集網址分享</button>
        </div>
      `;
      document.body.appendChild(modal);

      modal.addEventListener('click', (e) => {
        if(e.target === modal || e.target.id === 'addonCloseModalBtn'){
          window.closeCreatorPortfolio();
        }
      });
    }
  }

  window.openCreatorPortfolio = async function(uid){
    ensurePortfolioModal();
    const modal = document.getElementById('addonPortfolioModal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');

    const copyBtn = document.getElementById('addonCopyLinkBtn');
    if(copyBtn){
      copyBtn.onclick = () => {
        const shareUrl = window.location.origin + window.location.pathname + '?creator=' + uid;
        navigator.clipboard.writeText(shareUrl).then(() => {
          showToast('✅ 已成功複製作品集網址');
        });
      };
    }

    const nameEl = document.getElementById('addonAuthorName');
    const circleEl = document.getElementById('addonAuthorCircle');
    const avatarEl = document.getElementById('addonAuthorAvatar');
    const grid = document.getElementById('addonPortfolioGrid');

    nameEl.innerText = '載入中...';
    circleEl.innerText = '生活圈層：讀取中';
    grid.innerHTML = '<div class="p-6 text-center text-slate-400 col-span-full">⏳ 正在載入作品列表...</div>';

    try {
      let nick = '創作者', circle = '未設定圈層', avatar = 'https://api.dicebear.com/7.x/avataaars/svg?seed=' + uid;
      const profResp = await supabaseFetch(`users_profile?id=eq.${uid}&select=*`, {method:'GET'});
      const profData = await profResp.json();
      if(profData && profData.length > 0){
        nick = profData[0].nickname || nick;
        circle = profData[0].circle_code || circle;
        if(profData[0].avatar_url) avatar = profData[0].avatar_url;
      }
      nameEl.innerText = nick;
      circleEl.innerText = '生活圈層代碼：' + circle;
      avatarEl.src = avatar;

      const resp = await supabaseFetch(`forum_posts?author_id=eq.${uid}&order=created_at.desc`, {method:'GET'});
      const posts = await resp.json();
      if(!posts || posts.length === 0){
        grid.innerHTML = '<div class="p-6 text-center text-slate-400 col-span-full">目前尚無發表作品</div>';
        return;
      }

      grid.innerHTML = '';
      for(let p of posts){
        const card = document.createElement('div');
        card.className = 'bg-white rounded-xl p-3 border border-slate-200 shadow-sm flex flex-col justify-between';
        
        const typeLabel = p.type || p.post_type || p.circle_code || 'AI 創作';
        let badge = `<span class="chip bg-purple-100 text-purple-700 text-xs px-2 py-0.5 rounded">${typeLabel}</span>`;

        let media = '';
        if(p.image_url){
          media = `<img src="${p.image_url}" class="w-full h-32 object-cover rounded-lg mb-2" />`;
        } else if(p.external_url && p.external_url.toLowerCase().includes('suno')){
          media = `<div class="bg-gradient-to-r from-purple-600 to-indigo-600 text-white p-3 rounded-lg mb-2 text-center text-xs font-bold shadow-inner">🎵 AI 原創音樂黑膠預覽卡</div>`;
        }

        let link = '';
        if(p.external_url){
          const sku = p.external_url.toLowerCase().includes('suno');
          const txt = sku ? '🎵 點此開啟 Suno 聆聽 AI 歌曲 ↗' : '🔗 開啟體驗 AI 作品 / 專案 ↗';
          link = `<a href="${p.external_url}" target="_blank" class="text-xs text-purple-600 font-bold hover:underline mt-2 inline-block">${txt}</a>`;
        }

        card.innerHTML = `
          <div>
            <div class="flex justify-between items-center mb-1">${badge}<span class="text-xs text-slate-400">▲ ${p.upvotes || 0}</span></div>
            <h4 class="font-bold text-sm text-slate-800 line-clamp-1 mb-1">${p.title || '無題'}</h4>
            <p class="text-xs text-slate-600 line-clamp-2 mb-2">${p.content || ''}</p>
            ${media}
          </div>
          <div>${link}</div>
        `;
        grid.appendChild(card);
      }
    } catch(e){
      grid.innerHTML = '<div class="p-6 text-center text-red-400 col-span-full">載入失敗</div>';
    }
  };

  window.closeCreatorPortfolio = function(){
    const modal = document.getElementById('addonPortfolioModal');
    if(modal){ modal.classList.add('hidden'); modal.classList.remove('flex'); }
  };

  // 2. Portfolio button in header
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

  // 3. Enhance existing posts on page WITHOUT infinite loop
  async function enhancePostsOnce(){
    try{
      const resp = await supabaseFetch(`forum_posts?order=created_at.desc&limit=50`, {method:'GET'});
      const posts = await resp.json();
      if(!posts) return;

      const myId = currentUserId();

      posts.forEach(p => {
        const el = document.getElementById('post-' + p.id);
        if(!el) return;
        if(el.dataset.addonDone === '1') return;
        el.dataset.addonDone = '1';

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
          const sku = p.external_url.toLowerCase().includes('suno');
          const txt = sku ? '🎵 點此開啟 Suno 聆聽 AI 原創歌曲 ↗' : '🔗 開啟體驗 AI 作品 / 專案 ↗';
          const btnClass = sku ? 'bg-purple-600 hover:bg-purple-700 text-white' : 'bg-blue-600 hover:bg-blue-700 text-white';
          footer.innerHTML = `<a href="${p.external_url}" target="_blank" class="inline-block px-4 py-2 rounded-xl text-xs font-bold shadow-md transition-all ${btnClass}">${txt}</a>`;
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
      console.log('enhance err:', e);
    }
  }


  // 4. Render Google Maps links as stylish buttons
  window.renderMapsButtons = function(text) {
    if (!text) return '';
    const urlRegex = /(https:\/\/www\.google\.com\/maps\/search\/\?[^\s\<\>]+)/g;
    return text.replace(urlRegex, (match) => {
      const isEn = /[a-zA-Z]/.test(match) && !match.includes('台中市') && !match.includes('台中');
      const label = isEn ? '📍 Open Google Maps for Real Photos ↗' : '📍 開啟 Google 地圖看更多真實照片 ↗';
      return `<br><a href="${match}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:6px;background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe;padding:6px 14px;border-radius:999px;font-size:12px;font-weight:600;text-decoration:none;margin:6px 0;box-shadow:0 1px 2px rgba(0,0,0,0.05);">${label}</a><br>`;
    });
  };

  // 自動增強內文中的 Google Maps 連結
  function enhanceMapsInPosts() {
    document.querySelectorAll('.card p, .card .whitespace-pre-line').forEach(el => {
      if(el.dataset.mapsDone === '1') return;
      if(el.innerHTML.includes('google.com/maps') && !el.innerHTML.includes('style=')) {
        el.innerHTML = window.renderMapsButtons(el.innerHTML);
        el.dataset.mapsDone = '1';
      }
    });
  }

  
  // 6. 防重入掃描：自動將內文純文字 Google Maps 網址轉為高質感圓角按鈕，並清理重複引導句
  function enhancePlainMapsLinks() {
    document.querySelectorAll('.card p, .card .whitespace-pre-line, .card div').forEach(el => {
      if (el.dataset.mapsBtnDone === '1') return;
      let html = el.innerHTML;
      if (html.includes('google.com/maps')) {
        // 清理重複的純文字提示句
        html = html.replace(/📍 (Google 地圖查看最新營業與更多真實照片|View real photos & live hours on Google Maps)：?/g, '');
        
        // 將純文字或帶有網址的文字轉為圓角按鈕
        const urlRegex = /(https:\/\/www\.google\.com\/maps\/search\/\?[^\s\<\>"]+)/g;
        html = html.replace(urlRegex, (match) => {
          const isEn = /[a-zA-Z]/.test(match) && !match.includes('台中市') && !match.includes('台中');
          const label = isEn ? '📍 Open Google Maps for Real Photos ↗' : '📍 開啟 Google 地圖看更多真實照片 ↗';
          return `<br><a href="${match}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:6px;background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe;padding:6px 14px;border-radius:999px;font-size:12px;font-weight:600;text-decoration:none;margin:6px 0;box-shadow:0 1px 2px rgba(0,0,0,0.05);">${label}</a><br>`;
        });
        
        el.innerHTML = html;
        el.dataset.mapsBtnDone = '1';
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    console.log('Circle Board Addon v5 loaded safely.');
    ensurePortfolioModal();
    ensurePortfolioButton();

    setTimeout(() => { enhancePostsOnce(); enhancePlainMapsLinks(); }, 1000);
    setTimeout(enhancePlainMapsLinks, 2500);
    setTimeout(enhancePlainMapsLinks, 5000);
    setInterval(enhancePlainMapsLinks, 4000);
    setInterval(enhancePostsOnce, 4000);

    const urlParams = new URLSearchParams(window.location.search);
    const creatorUid = urlParams.get('creator');
    if(creatorUid){
      setTimeout(()=> openCreatorPortfolio(creatorUid), 800);
    }
  });
})();