
document.addEventListener('DOMContentLoaded', () => {
  console.log('Circle Board Addon v3 loaded.');

  // 1. Clean up old redundant rule boxes
  const allCards = document.querySelectorAll('.card');
  allCards.forEach(card => {
    if (card.textContent.includes('工具名稱：') && card.textContent.includes('提示詞') && card.querySelector('textarea') && !card.id.includes('composeBox')) {
      card.style.display = 'none';
    }
  });
  const oldGuideBox = document.getElementById('postGuideBox');
  if (oldGuideBox) oldGuideBox.style.display = 'none';

  // 2. Enhance "發表我的 AI 作品" button
  const buttons = document.querySelectorAll('button');
  buttons.forEach(btn => {
    if (btn.textContent.includes('發表我的 AI 作品') && !btn.dataset.enhanced) {
      btn.dataset.enhanced = 'true';
      btn.onclick = (e) => {
        e.preventDefault();
        const typeSelect = document.getElementById('typeSelect');
        if (typeSelect) {
          for (let opt of typeSelect.options) {
            if (opt.value === 'AI_SHOWCASE' || opt.text.includes('AI') || opt.text.includes('創作')) {
              typeSelect.value = opt.value;
              break;
            }
          }
          typeSelect.dispatchEvent(new Event('change'));
        }
        showPostHint('AI_SHOWCASE');
        const compose = document.getElementById('composeBox');
        if (compose) compose.scrollIntoView({ behavior: 'smooth' });
        const title = document.getElementById('postTitle');
        if (title) title.focus();
      };
    }
  });

  // 3. Insert 3 helper capsules
  const heroBanners = document.querySelectorAll('.ai-hero, div[style*="gradient"]');
  if (heroBanners.length > 0 && !document.getElementById('addonCapsules')) {
    const capsulesDiv = document.createElement('div');
    capsulesDiv.id = 'addonCapsules';
    capsulesDiv.className = 'flex gap-2 mb-4 mt-3 flex-wrap';
    capsulesDiv.innerHTML = `
      <button class="btn btn-ghost flex-1 py-2 text-xs sm:text-sm font-medium" onclick="window.activateMode('QA')">❓ 同圈專業問答</button>
      <button class="btn btn-ghost flex-1 py-2 text-xs sm:text-sm font-medium" onclick="window.activateMode('MARKET')">🤝 同城純面交市集</button>
      <button class="btn btn-ghost flex-1 py-2 text-xs sm:text-sm font-medium" onclick="window.activateMode('MEETUP')">🎉 同城拼單揪團</button>
    `;
    heroBanners[0].parentNode.insertBefore(capsulesDiv, heroBanners[0].nextSibling);
  }

  window.activateMode = function(mode) {
    const typeSelect = document.getElementById('typeSelect');
    if (typeSelect) {
      for (let opt of typeSelect.options) {
        if (opt.value === mode) {
          typeSelect.value = opt.value;
          break;
        }
      }
      typeSelect.dispatchEvent(new Event('change'));
    }
    showPostHint(mode);
    const compose = document.getElementById('composeBox');
    if (compose) compose.scrollIntoView({ behavior: 'smooth' });
  };

  // 4. Post hint box
  let hintBox = document.getElementById('addonPostHint');
  const composeBox = document.getElementById('composeBox');
  if (composeBox && !hintBox) {
    hintBox = document.createElement('div');
    hintBox.id = 'addonPostHint';
    hintBox.className = 'card bg-purple-50 border border-purple-300 rounded-xl p-4 mb-4 hidden';
    composeBox.parentNode.insertBefore(hintBox, composeBox);
  }

  window.showPostHint = function(mode) {
    if (!hintBox) return;
    hintBox.classList.remove('hidden');
    if (mode === 'AI_SHOWCASE') {
      hintBox.innerHTML = '<div class="flex items-start gap-2"><span class="text-xl">🎨</span><div><p class="font-bold text-purple-800">AI 創作展示模式</p><p class="text-purple-700 text-sm mt-1">歡迎發表 AI 畫作、Suno 歌曲與網站作品。發布成功後將自動顯示綠色提示並更新！</p></div></div>';
    } else if (mode === 'MARKET') {
      hintBox.innerHTML = '<div class="flex items-start gap-2"><span class="text-xl">🤝</span><div><p class="font-bold text-green-800">同城純面交市集模式</p><p class="text-green-700 text-sm mt-1">請填寫價格（新台幣）。嚴禁外部釣魚連結與詐騙關鍵字。</p></div></div>';
    } else if (mode === 'QA') {
      hintBox.innerHTML = '<div class="flex items-start gap-2"><span class="text-xl">❓</span><div><p class="font-bold text-blue-800">同圈專業問答模式</p><p class="text-blue-700 text-sm mt-1">請提出內行專業疑問或分享實務經驗。</p></div></div>';
    } else if (mode === 'MEETUP') {
      hintBox.innerHTML = '<div class="flex items-start gap-2"><span class="text-xl">🎉</span><div><p class="font-bold text-orange-800">同城拼單揪團模式</p><p class="text-orange-700 text-sm mt-1">請清楚說明活動時間、地點與費用分攤方式。</p></div></div>';
    } else {
      hintBox.classList.add('hidden');
    }
  };

  // 5. Add "🎨 我的作品集名片" button next to logout
  if (!document.getElementById('addonPortfolioBtn')) {
    const logoutBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('登出') || b.textContent.includes('Logout'));
    const portBtn = document.createElement('button');
    portBtn.id = 'addonPortfolioBtn';
    portBtn.className = 'btn btn-ghost text-xs sm:text-sm ml-2 bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100';
    portBtn.innerHTML = '🎨 我的作品集名片';
    portBtn.onclick = () => {
      const uid = window.currentUser?.id || (window.sbClient?.auth?.user?.()?.id) || 'anonymous';
      window.openCreatorPortfolio(uid);
    };

    if (logoutBtn && logoutBtn.parentNode) {
      logoutBtn.parentNode.insertBefore(portBtn, logoutBtn);
    } else {
      const nav = document.querySelector('nav') || document.body;
      nav.appendChild(portBtn);
    }
  }

  // 6. Creator Portfolio Modal with direct Supabase query
  if (!document.getElementById('addonPortfolioModal')) {
    const modal = document.createElement('div');
    modal.id = 'addonPortfolioModal';
    modal.className = 'fixed inset-0 z-50 hidden items-center justify-center bg-black/60 backdrop-blur-sm p-4';
    modal.innerHTML = `
      <div class="bg-white rounded-2xl p-6 max-w-xl w-full shadow-2xl relative max-h-[90vh] overflow-y-auto">
        <button class="absolute top-4 right-4 text-gray-400 hover:text-gray-700 text-xl font-bold" onclick="window.closeCreatorPortfolio()">✕</button>
        <div class="flex items-center gap-4 mb-4">
          <img id="addonAuthorAvatar" src="https://api.dicebear.com/7.x/avataaars/svg?seed=creator" class="w-16 h-16 rounded-full object-cover border-2 border-purple-500 shadow-md" />
          <div>
            <h3 id="addonAuthorName" class="text-xl font-bold text-slate-800">載入中...</h3>
            <p id="addonAuthorCircle" class="text-sm text-slate-500">生活圈層：讀取中</p>
          </div>
        </div>
        <div class="mb-5">
          <p class="text-xs text-slate-400 uppercase tracking-wider mb-2">作品與推文精選網格</p>
          <div id="addonPortfolioGrid" class="grid grid-cols-1 sm:grid-cols-2 gap-3 p-2 bg-slate-50 rounded-xl border border-slate-100 min-h-[150px]">
            <div class="p-6 text-center text-slate-400 col-span-full">⏳ 正在從資料庫撈取創作者作品...</div>
          </div>
        </div>
        <button id="addonCopyLinkBtn" class="btn btn-primary w-full py-3 font-medium shadow-lg">🔗 複製我的作品集網址分享</button>
      </div>
    `;
    document.body.appendChild(modal);
  }

  window.openCreatorPortfolio = async function(uid) {
    const modal = document.getElementById('addonPortfolioModal');
    if (modal) {
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }

    // 1. Fetch profile
    let nickname = '創作者';
    let circleCode = '未設定圈層';
    let avatarUrl = 'https://api.dicebear.com/7.x/avataaars/svg?seed=' + uid;

    try {
      if (window.sbClient) {
        const profRes = await window.sbClient.from('users_profile').select('*').eq('id', uid).single();
        if (profRes && profRes.data) {
          nickname = profRes.data.nickname || nickname;
          circleCode = profRes.data.circle_code || circleCode;
          if (profRes.data.avatar_url) avatarUrl = profRes.data.avatar_url;
        }
      }
    } catch (e) {
      console.log('Profile fetch err:', e);
    }

    document.getElementById('addonAuthorName').innerText = nickname;
    document.getElementById('addonAuthorCircle').innerText = '生活圈層代碼：' + circleCode;
    document.getElementById('addonAuthorAvatar').src = avatarUrl;

    // 2. Fetch posts for this author
    const grid = document.getElementById('addonPortfolioGrid');
    grid.innerHTML = '<div class="p-6 text-center text-slate-400 col-span-full">⏳ 正在載入作品列表...</div>';

    try {
      if (window.sbClient) {
        const postsRes = await window.sbClient.from('forum_posts').select('*').eq('author_id', uid).order('created_at', { ascending: false });
        const posts = postsRes.data || [];

        if (posts.length === 0) {
          grid.innerHTML = '<div class="p-6 text-center text-slate-400 col-span-full">目前尚無發表作品，快來發布您的第一個 AI 創作吧！</div>';
        } else {
          grid.innerHTML = '';
          posts.forEach(post => {
            const card = document.createElement('div');
            card.className = 'bg-white rounded-xl p-3 border border-slate-200 shadow-sm flex flex-col justify-between';
            
            let badge = '';
            if (post.type === 'AI_SHOWCASE') badge = '<span class="chip bg-purple-100 text-purple-700 text-xs px-2 py-0.5 rounded">🎨 AI 創作</span>';
            else if (post.type === 'MARKET') badge = '<span class="chip bg-green-100 text-green-700 text-xs px-2 py-0.5 rounded">🤝 市集</span>';
            else badge = `<span class="chip bg-slate-100 text-slate-700 text-xs px-2 py-0.5 rounded">${post.type}</span>`;

            let mediaHtml = '';
            if (post.image_url) {
              mediaHtml = `<img src="${post.image_url}" class="w-full h-32 object-cover rounded-lg mb-2" />`;
            } else if (post.external_url && post.external_url.toLowerCase().includes('suno')) {
              mediaHtml = `<div class="bg-gradient-to-r from-purple-600 to-indigo-600 text-white p-3 rounded-lg mb-2 text-center text-xs font-bold shadow-inner">🎵 AI 原創音樂黑膠預覽卡</div>`;
            }

            let linkHtml = '';
            if (post.external_url) {
              const isSuno = post.external_url.toLowerCase().includes('suno');
              const btnText = isSuno ? '🎵 點此開啟 Suno 聆聽 AI 歌曲 ↗' : '🔗 開啟外部作品 / 專案 ↗';
              linkHtml = `<a href="${post.external_url}" target="_blank" class="text-xs text-purple-600 font-bold hover:underline mt-2 inline-block">${btnText}</a>`;
            }

            card.innerHTML = `
              <div>
                <div class="flex justify-between items-center mb-1">${badge}<span class="text-xs text-slate-400">▲ ${post.upvotes || 0}</span></div>
                <h4 class="font-bold text-sm text-slate-800 line-clamp-1 mb-1">${post.title}</h4>
                <p class="text-xs text-slate-600 line-clamp-2 mb-2">${post.content || ''}</p>
                ${mediaHtml}
              </div>
              <div>${linkHtml}</div>
            `;
            grid.appendChild(card);
          });
        }
      }
    } catch (e) {
      console.log('Posts fetch err:', e);
      grid.innerHTML = '<div class="p-6 text-center text-red-400 col-span-full">載入作品失敗，請稍後再試。</div>';
    }

    const copyBtn = document.getElementById('addonCopyLinkBtn');
    if (copyBtn) {
      copyBtn.onclick = () => {
        const shareUrl = window.location.href.split('?')[0] + '?creator=' + uid;
        navigator.clipboard.writeText(shareUrl).then(() => {
          alert('✅ 已成功複製作品集網址：\n' + shareUrl);
        });
      };
    }
  };

  window.closeCreatorPortfolio = function() {
    const modal = document.getElementById('addonPortfolioModal');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
  };

  // 7. Enhance post rendering & post submission success notification
  setTimeout(() => {
    // Intercept insert for author_name
    if (window.sbClient && window.sbClient.from) {
      const originalFrom = window.sbClient.from.bind(window.sbClient);
      window.sbClient.from = function(table) {
        const query = originalFrom(table);
        if (table === 'forum_posts' && query.insert) {
          const originalInsert = query.insert.bind(query);
          query.insert = function(data) {
            if (Array.isArray(data)) {
              data.forEach(item => delete item.author_name);
            } else if (data && typeof data === 'object') {
              delete data.author_name;
            }
            // Show success toast
            const toast = document.createElement('div');
            toast.className = 'fixed top-4 right-4 z-50 bg-green-600 text-white px-4 py-3 rounded-xl shadow-xl font-bold transition-all';
            toast.innerHTML = '✅ 作品已成功發佈！';
            document.body.appendChild(toast);
            setTimeout(() => toast.remove(), 3500);

            return originalInsert(data);
          };
        }
        return query;
      };
    }
  }, 1000);

  // Check URL parameter ?creator=UID on load
  const urlParams = new URLSearchParams(window.location.search);
  const creatorUid = urlParams.get('creator');
  if (creatorUid) {
    setTimeout(() => {
      window.openCreatorPortfolio(creatorUid);
    }, 800);
  }
});
