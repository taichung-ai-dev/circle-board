
document.addEventListener('DOMContentLoaded', () => {
  console.log('Circle Board Addon loaded successfully.');

  // 1. Find and enhance "發表我的 AI 作品" button
  const buttons = document.querySelectorAll('button');
  buttons.forEach(btn => {
    if (btn.textContent.includes('發表我的 AI 作品')) {
      btn.onclick = (e) => {
        e.preventDefault();
        const typeSelect = document.getElementById('typeSelect');
        if (typeSelect) {
          typeSelect.value = 'AI_SHOWCASE';
          // trigger change event if listener exists
          typeSelect.dispatchEvent(new Event('change'));
        }
        showPostHint('AI_SHOWCASE');
        const compose = document.getElementById('composeBox');
        if (compose) {
          compose.scrollIntoView({ behavior: 'smooth' });
        }
        const title = document.getElementById('postTitle');
        if (title) title.focus();
      };
    }
  });

  // 2. Insert 3 helper capsules under the AI hero banner (if hero exists)
  const heroBanners = document.querySelectorAll('.ai-hero, div[style*="gradient"]');
  if (heroBanners.length > 0 && !document.getElementById('addonCapsules')) {
    const capsulesDiv = document.createElement('div');
    capsulesDiv.id = 'addonCapsules';
    capsulesDiv.className = 'flex gap-2 mb-4 mt-3 flex-wrap';
    capsulesDiv.innerHTML = `
      <button class="btn btn-ghost flex-1 py-2 text-xs sm:text-sm" onclick="window.activateMode('QA')">❓ 同圈專業問答</button>
      <button class="btn btn-ghost flex-1 py-2 text-xs sm:text-sm" onclick="window.activateMode('MARKET')">🤝 同城純面交市集</button>
      <button class="btn btn-ghost flex-1 py-2 text-xs sm:text-sm" onclick="window.activateMode('MEETUP')">🎉 同城拼單揪團</button>
    `;
    heroBanners[0].parentNode.insertBefore(capsulesDiv, heroBanners[0].nextSibling);
  }

  // Global helper for capsules
  window.activateMode = function(mode) {
    const typeSelect = document.getElementById('typeSelect');
    if (typeSelect) {
      typeSelect.value = mode;
      typeSelect.dispatchEvent(new Event('change'));
    }
    showPostHint(mode);
    const compose = document.getElementById('composeBox');
    if (compose) compose.scrollIntoView({ behavior: 'smooth' });
  };

  // 3. Post hint box dynamic creation if missing
  let hintBox = document.getElementById('addonPostHint');
  const composeBox = document.getElementById('composeBox');
  if (composeBox && !hintBox) {
    hintBox = document.createElement('div');
    hintBox.id = 'addonPostHint';
    hintBox.className = 'card bg-slate-100 border border-purple-400 rounded-lg p-3 mb-3 hidden';
    composeBox.parentNode.insertBefore(hintBox, composeBox);
  }

  window.showPostHint = function(mode) {
    if (!hintBox) return;
    hintBox.classList.remove('hidden');
    if (mode === 'AI_SHOWCASE') {
      hintBox.innerHTML = '<p class="font-medium text-purple-700">🎨 AI 創作展示模式</p><p class="text-purple-600 text-sm">歡迎填寫使用的 AI 工具（如 Midjourney / Suno / Claude）、作品網址與提示詞（Prompt）！</p>';
    } else if (mode === 'MARKET') {
      hintBox.innerHTML = '<p class="font-medium text-green-700">🤝 同城純面交市集模式</p><p class="text-green-600 text-sm">請填寫正確價格，嚴禁外部釣魚連結與「先匯款/賣貨便」詐騙關鍵字。</p>';
    } else if (mode === 'QA') {
      hintBox.innerHTML = '<p class="font-medium text-blue-700">❓ 同圈專業問答模式</p><p class="text-blue-600 text-sm">請發布內行經驗請教或真實專業指南。</p>';
    } else if (mode === 'MEETUP') {
      hintBox.innerHTML = '<p class="font-medium text-orange-700">🎉 同城拼單揪團模式</p><p class="text-orange-600 text-sm">請註明活動時間、地點與費用分攤方式。</p>';
    } else {
      hintBox.classList.add('hidden');
    }
  };

  // 4. Add "🎨 我的作品集名片" button next to logout or header
  const navContainer = document.querySelector('nav .flex, nav') || document.body;
  if (!document.getElementById('addonPortfolioBtn')) {
    const portBtn = document.createElement('button');
    portBtn.id = 'addonPortfolioBtn';
    portBtn.className = 'btn btn-ghost text-sm ml-2';
    portBtn.innerHTML = '🎨 我的作品集名片';
    portBtn.onclick = () => {
      // open with current user id or default placeholder
      const uid = window.currentUser?.id || 'my_portfolio';
      window.openCreatorPortfolio(uid);
    };
    navContainer.appendChild(portBtn);
  }

  // 5. Creator Portfolio Modal & Logic
  if (!document.getElementById('addonPortfolioModal')) {
    const modal = document.createElement('div');
    modal.id = 'addonPortfolioModal';
    modal.className = 'fixed inset-0 z-50 hidden items-center justify-center bg-black/50 backdrop-blur-sm p-4';
    modal.innerHTML = `
      <div class="bg-white rounded-2xl p-6 max-w-lg w-full shadow-2xl relative">
        <button class="absolute top-4 right-4 text-gray-400 hover:text-gray-700 text-xl font-bold" onclick="window.closeCreatorPortfolio()">✕</button>
        <div class="flex items-center gap-4 mb-4">
          <img id="addonAuthorAvatar" src="https://api.dicebear.com/7.x/avataaars/svg?seed=creator" class="w-16 h-16 rounded-full object-cover border-2 border-purple-500" />
          <div>
            <h3 id="addonAuthorName" class="text-xl font-bold text-slate-800">創作者個人展示廳</h3>
            <p id="addonAuthorCircle" class="text-sm text-slate-500">生活圈層：載入中...</p>
          </div>
        </div>
        <div class="mb-4">
          <p class="text-xs text-slate-400 uppercase tracking-wider mb-2">作品與推文網格</p>
          <div id="addonPortfolioGrid" class="grid grid-cols-2 gap-2 max-h-60 overflow-y-auto p-1 bg-slate-50 rounded-xl">
            <div class="p-4 text-center text-slate-400 col-span-2">尚無作品縮圖，顯示精美音樂與代碼專案預覽卡</div>
          </div>
        </div>
        <button id="addonCopyLinkBtn" class="btn btn-primary w-full py-3 font-medium">🔗 複製我的作品集網址分享</button>
      </div>
    `;
    document.body.appendChild(modal);
  }

  window.openCreatorPortfolio = function(uid) {
    const modal = document.getElementById('addonPortfolioModal');
    if (modal) {
      modal.classList.remove('hidden');
      modal.classList.add('flex');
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

  // Check URL parameter ?creator=UID on load
  const urlParams = new URLSearchParams(window.location.search);
  const creatorUid = urlParams.get('creator');
  if (creatorUid) {
    setTimeout(() => {
      window.openCreatorPortfolio(creatorUid);
    }, 500);
  }
});
