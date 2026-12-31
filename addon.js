// ===== addon.js v12 - Tactical HUD 統一百寶箱 / DM 收件匣 / 作品集 ----
(function(){
  'use strict';

    var cbHudLocks = { quick: false, dm: false, portfolio: false };

    /* Scroll-Lock Stack: addon/share 共用計數器，多彈窗疊開時只在最底層解除 */
  if (!window.__cbScrollLock || typeof window.__cbScrollLock.lock !== 'function'
      || typeof window.__cbScrollLock.unlock !== 'function'
      || typeof window.__cbScrollLock.count !== 'number') {
    window.__cbScrollLock = {
      count: 0,
      savedY: 0,
      _origScrollTo: null,
      _origScroll: null,
      lock: function () {
        if (this.count === 0) {
          this.savedY = window.scrollY || window.pageYOffset
            || document.documentElement.scrollTop || document.body.scrollTop || 0;
          this._origScrollTo = window.scrollTo;
          this._origScroll = window.scroll;
          var self = this;
          window.scrollTo = function (x, y) {
            if (self.count === 0) return self._origScrollTo.apply(window, arguments);
            if (arguments.length >= 2) return self._origScrollTo.call(window, 0, self.savedY);
            if (arguments.length === 1) return self._origScrollTo.call(window, self.savedY);
            return self._origScrollTo.call(window);
          };
          try { window.scroll = window.scrollTo; } catch (e) {}
        }
        try { document.documentElement.style.overflow = 'hidden'; } catch (e) {}
        try {
          document.body.style.overflow = 'hidden';
          document.body.style.overscrollBehavior = 'none';
        } catch (e) {}
        this.count++;
      },
      unlock: function () {
        this.count = Math.max(0, this.count - 1);
        if (this.count === 0) {
          try {
            if (this._origScrollTo) this._origScrollTo.call(window, 0, this.savedY);
          } catch (e) {}
          try {
            if (this._origScrollTo) window.scrollTo = this._origScrollTo;
            if (this._origScroll) window.scroll = this._origScroll;
          } catch (e) {}
          this._origScrollTo = null;
          this._origScroll = null;
          try { document.documentElement.style.overflow = ''; } catch (e) {}
          try {
            document.body.style.overflow = '';
            document.body.style.overscrollBehavior = '';
          } catch (e) {}
        }
      }
    };
  }

  const SUPABASE_URL = "https://kvicwvqjrfygnvqrzhah.supabase.co";
  const SUPABASE_KEY = "sb_publishable_f0zl8u-g5aUnvODo_UoQlg_Io7dRsA3";

  /* HTML 轉義：所有 innerHTML 渲染的 title/content/external_url/tool_name 必經此處 */
  function esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, function(m){
      return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[m];
    });
  }

  /* 每次操作即時讀取最新 session（登入後立即可用，不依賴載入時快取） */
  async function getSessionToken(){
    try {
      if (window.sbClient && window.sbClient.auth && typeof window.sbClient.auth.getSession === 'function') {
        var r = await window.sbClient.auth.getSession();
        if (r && r.data && r.data.session && r.data.session.access_token) return r.data.session.access_token;
      }
    } catch(e){}
    try {
      if (window.currentSession && window.currentSession.access_token) return window.currentSession.access_token;
      if (window.currentUser && window.currentUser.session && window.currentUser.session.access_token) return window.currentUser.session.access_token;
    } catch(e){}
    return null;
  }

  async function getHeaders(){
    var h = { 'apikey': SUPABASE_KEY, 'Content-Type': 'application/json' };
    var t = await getSessionToken();
    h['Authorization'] = 'Bearer ' + (t || SUPABASE_KEY);
    return h;
  }

  async function supabaseFetch(path, options = {}){
    var url = SUPABASE_URL + '/rest/v1/' + path;
    var headers = await getHeaders();
    var config = Object.assign({}, options, { headers: Object.assign(headers, options.headers || {}) });
    return fetch(url, config);
  }

  function showToast(msg){
    var t = document.createElement('div');
    t.className = 'fixed top-4 right-4 z-[999999] bg-green-600 text-white px-4 py-3 rounded-xl shadow-xl font-bold transition-all';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function(){ t.style.opacity='0'; t.style.transition='opacity 0.3s'; setTimeout(function(){ t.remove(); },300); }, 3000);
  }

  function currentUserId(){
    if (window.currentUser && window.currentUser.id) return window.currentUser.id;
    return null;
  }

  /* 圈層代碼 → 人看得懂的名 */
  function homeCircleLabel(code){
    if(!code) return '未設定圈層';
    try{
      /* 優先讀取 CIRCLES_CONFIG[code]（NIGHT_OWL → 🌙 夜貓生活） */
      var cfg = window.CIRCLES_CONFIG && window.CIRCLES_CONFIG[code];
      if(cfg && cfg.name) return (cfg.emoji ? cfg.emoji + ' ' : '') + cfg.name;
      var list = (window.ALL_CIRCLES || []);
      var hit = list.find(function(x){ return x && x.code === code; });
      if(hit) return (hit.icon ? hit.icon + ' ' : '') + (hit.name || code);
    }catch(e){}
    return String(code);
  }

  function renderAvatarHtml(name, boardAvatarUrl, sizeClass) {
    sizeClass = sizeClass || 'w-16 h-16';
    var displayName = (name || '創作者').trim();
    var firstChar = displayName.charAt(0).toUpperCase();
    if (boardAvatarUrl && boardAvatarUrl.indexOf('http') === 0) {
      return '<img src="' + esc(boardAvatarUrl) + '" class="' + sizeClass + ' rounded-full object-cover border-2 border-purple-500 shadow-md" />';
    }
    return '<div class="' + sizeClass + ' rounded-full bg-gradient-to-tr from-purple-600 to-indigo-600 text-white font-bold flex items-center justify-center shadow-md text-2xl border-2 border-purple-300">' + esc(firstChar) + '</div>';
  }

  /* ---------- 影片/圖片/工具解析 ---------- */
  function ytId(u){
      try{
        if(!u) return '';
        var s = String(u);
        var m = s.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?v=|embed\/|shorts\/|live\/))([A-Za-z0-9_-]{11})/);
        if(m) return m[1];
        m = s.match(/^([A-Za-z0-9_-]{11})$/);
        return m ? m[1] : '';
      }catch(e){ return ''; }
    }

    function sunoId(u){
      try{
        if(!u) return '';
        var s = String(u);
        var m = s.match(/suno\.com\/(?:song|s)\/([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})/);
        return m ? m[1] : '';
      }catch(e){ return ''; }
    }

    function domainIcon(url){
      try{
        var host = String(url || '').toLowerCase();
        if(host.indexOf('github') !== -1) return '🚀';
        if(host.indexOf('vercel') !== -1 || host.indexOf('netlify') !== -1 || host.indexOf('pages.dev') !== -1 || host.indexOf('replit') !== -1) return '🧩';
        if(host.indexOf('suno') !== -1 || host.indexOf('udio') !== -1) return '🎵';
        if(host.indexOf('youtube') !== -1 || host.indexOf('youtu.be') !== -1) return '▶';
        if(host.indexOf('instagram') !== -1) return '📸';
        if(host.indexOf('facebook') !== -1) return '👥';
        return '🌐';
      }catch(e){ return '🌐'; }
    }

    function sunoShortId(u){
      try{
        if(!u) return '';
        var s = String(u);
        var m = s.match(/(?:https?:\/\/)?(?:www\.)?suno\.com\/s\/([A-Za-z0-9]{10,32})(?:[?#].*)?$/i);
        return m ? m[1] : '';
      }catch(e){ return ''; }
    }

    function sunoShortCacheKey(shortId){ return 'suno_uuid_' + shortId; }

    function sunoReadShortCover(shortId){
      try{
        var uuid = localStorage.getItem(sunoShortCacheKey(shortId)) || '';
        var cover = localStorage.getItem('suno_cover_' + shortId) || '';
        return { uuid: uuid, cover: cover };
      }catch(e){ return { uuid: '', cover: '' }; }
    }

    function sunoWriteShortCover(shortId, parsed){
      try{
        if(parsed && parsed.uuid) localStorage.setItem(sunoShortCacheKey(shortId), parsed.uuid);
        if(parsed && parsed.cover) localStorage.setItem('suno_cover_' + shortId, parsed.cover);
      }catch(e){}
    }

      function isUuid(s){
        return /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(String(s || ''));
      }

      function sunoUuidFromAny(s){
        try{
          var m = String(s || '').match(/([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})/);
          return m ? m[1] : '';
        }catch(e){ return ''; }
      }

      function sunoCdnSteps(uuid){
        return [
          'https://cdn2.suno.ai/image_large_' + uuid + '.jpeg',
          'https://cdn1.suno.ai/image_large_' + uuid + '.jpeg',
          'https://cdn2.suno.ai/image_' + uuid + '.jpeg',
          'https://cdn1.suno.ai/image_' + uuid + '.jpeg'
        ];
      }

      function isHttpImageUrl(u){
        var s = String(u || '');
        if(!/^https?:\/\//i.test(s)) return false;
        return /\.(jpe?g|png|webp|gif)(\?.*)?$/i.test(s) || /cdn[12]\.suno\.ai\/image/i.test(s);
      }

      function extractOgImage(html){
        try{
          var s = String(html || '');
          return (s.match(/<meta[^>]+(?:property|name)=["']og:image["'][^>]+content=["']([^"']+)["'][^>]*>/i)
            || s.match(/<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']og:image["'][^>]*>/i)
            || s.match(/<meta[^>]+(?:property|name)=["']twitter:image["'][^>]+content=["']([^"']+)["'][^>]*>/i)
            || s.match(/<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']twitter:image["'][^>]*>/i) || [''])[1] || '';
        }catch(e){ return ''; }
      }

      function extractPreloadImage(html){
        try{
          var s = String(html || '');
          return (s.match(/<link[^>]+rel=["']preload["'][^>]+as=["']image["'][^>]+href=["']([^"']+)["'][^>]*>/i)
            || s.match(/<link[^>]+href=["']([^"']+)["'][^>]+rel=["']preload["'][^>]+as=["']image["'][^>]*>/i) || [''])[1] || '';
        }catch(e){ return ''; }
      }

      function extractSunoUrlFromText(s){
        try{
          var m = String(s || '').match(/https?:\/\/(?:www\.)?suno\.com\/(?:song|s)\/[^\s"'<>)]+/i);
          return m ? m[0].replace(/[),.;:!?]+$/, '') : '';
        }catch(e){ return ''; }
      }

      function parseSunoResolverPayload(text, externalUrl){
        var html = '';
        var thumbnail = '';
        if (text) {
          var t = String(text).trim();
          if (t.charAt(0) === '{') {
            try {
              var obj = JSON.parse(t);
              thumbnail = obj.thumbnail_url || obj.thumbnail || obj.image || obj.image_url || '';
              html = obj.html || obj.contents || '';
            } catch(e) { html = t; }
          } else {
            html = t;
          }
        }
        if (!thumbnail) thumbnail = extractOgImage(html) || extractPreloadImage(html);
        if (!thumbnail) {
          var m = html.match(/(https?:\/\/cdn[12]\.suno\.ai\/image(?:_large)?_[0-9a-fA-F-]{36}\.jpeg)/i);
          if (m) thumbnail = m[1];
        }
        var url = extractSunoUrlFromText(html || externalUrl);
        var uuid = sunoUuidFromAny(url) || sunoUuidFromAny(thumbnail);
        if (thumbnail && isHttpImageUrl(thumbnail)) {
          return { uuid: uuid, cover: thumbnail, steps: uuid ? sunoCdnSteps(uuid) : [thumbnail] };
        }
        if (uuid) return { uuid: uuid, cover: '', steps: sunoCdnSteps(uuid) };
        return { uuid: '', cover: '', steps: [] };
      }

      function fetchTextWithTimeout(url, timeoutMs, extraHeaders){
          return new Promise(function(resolve, reject){
            var timer = setTimeout(function(){ reject(new Error('timeout')); }, timeoutMs || 9000);
            fetch(url, { headers: Object.assign({ 'Accept': 'text/html,application/json;q=0.9,*/*;q=0.8' }, extraHeaders || {}) })
              .then(function(r){
                if(!r.ok) throw new Error('HTTP ' + r.status);
                return r.text();
              })
              .then(function(t){ clearTimeout(timer); resolve(t); },
                    function(e){ clearTimeout(timer); reject(e); });
          });
        }

        function resolveSunoShortCover(externalUrl, done){
          var endpoints = [
            { url: 'https://noembed.com/embed?url=' + encodeURIComponent(externalUrl), headers: {} },
            { url: 'https://api.allorigins.win/get?url=' + encodeURIComponent(externalUrl), headers: {} },
            { url: 'https://r.jina.ai/http://' + String(externalUrl).replace(/^https?:\/\//i, ''), headers: { 'X-Return-Format': 'html' } }
          ];
          var i = 0;
          function next(){
            if(i >= endpoints.length){ done(null); return; }
            var item = endpoints[i++];
            fetchTextWithTimeout(item.url, 9000, item.headers).then(function(text){
              var parsed = parseSunoResolverPayload(text, externalUrl);
              if(parsed.uuid || parsed.cover) done(parsed);
              else next();
            }).catch(next);
          }
          next();
        }

      function makeSunoFallback(p){
        var kind = /suno|udio/i.test(String(p.external_url || '')) ? '🎵' : (p.tool_name ? '🛠️' : '🎨');
        var box = document.createElement('div');
        box.className = 'addon-thumb-fallback w-14 h-14 rounded-lg bg-gradient-to-br from-purple-500/30 to-indigo-500/20 flex items-center justify-center text-2xl shrink-0';
        box.textContent = kind;
        return box;
      }

      function replaceWithFallback(img, p){
        if(!img || !img.parentNode) return;
        img.parentNode.replaceChild(makeSunoFallback(p), img);
      }

      function attachSunoCover(img, steps, p){
        img.dataset.step = '0';
        img.addEventListener('error', function(){
          var step = Number(this.dataset.step || 0);
          if(step < steps.length - 1){
            this.dataset.step = String(step + 1);
            this.src = steps[step + 1];
          } else {
            replaceWithFallback(this, p);
          }
        });
      }

      function replacePlaceholderWithCover(placeholder, parsed, p){
        if(!placeholder || !placeholder.parentNode) return;
        var steps = (parsed.steps && parsed.steps.length) ? parsed.steps : (parsed.cover ? [parsed.cover] : []);
        if(!steps.length) return;
        var img = document.createElement('img');
        img.className = 'addon-thumb-img w-14 h-14 rounded-lg object-cover bg-white/5 shrink-0';
        img.alt = '';
        img.loading = 'lazy';
        img.referrerPolicy = 'no-referrer';
        img.style.cssText = 'width:56px;height:56px;aspect-ratio:1/1;object-fit:cover;opacity:0;transition:opacity .25s ease;';
        img.dataset.step = '0';
        img.addEventListener('error', function(){
          var step = Number(this.dataset.step || 0);
          if(step < steps.length - 1){
            this.dataset.step = String(step + 1);
            this.src = steps[step + 1];
          } else {
            replaceWithFallback(this, p);
          }
        });
        img.src = steps[0];
        if(placeholder.parentNode) placeholder.parentNode.replaceChild(img, placeholder);
        requestAnimationFrame(function(){ if(img.isConnected) img.style.opacity = '1'; });
      }

      function thumbFor(p){
        if(p.image_url) return { src: p.image_url, kind: 'image' };
        var yid = ytId(p.external_url);
        if(yid) return { src: 'https://i.ytimg.com/vi/' + yid + '/hqdefault.jpg', kind: 'video' };
        var sid = sunoId(p.external_url);
        if (sid) {
          var steps = sunoCdnSteps(sid);
          return { src: steps[0], kind: 'audio', uuid: sid, steps: steps, isSuno: true };
        }
        var shortId = sunoShortId(p.external_url);
        if (shortId) {
          var cached = sunoReadShortCover(shortId);
          if (cached.uuid && isUuid(cached.uuid)) {
            var cachedSteps = sunoCdnSteps(cached.uuid);
            return { src: cachedSteps[0], kind: 'audio', uuid: cached.uuid, steps: cachedSteps, isSuno: true };
          }
          if (cached.cover) return { src: cached.cover, kind: 'audio', cover: cached.cover, steps: [cached.cover], isSuno: true };
          return { src: '', kind: 'audio', needsResolve: true, isSuno: true };
        }
        return { src: '', kind: 'link' };
      }

  function badgeFor(p){
    var t = String(p.type || p.post_type || '');
    var ext = String(p.external_url || '').toLowerCase();
    if(ext.indexOf('suno') !== -1 || ext.indexOf('udio') !== -1) return { label:'🎵 Suno', cls:'bg-indigo-500/20 text-indigo-300 border-indigo-400/30' };
    if(ext.indexOf('youtube') !== -1 || ext.indexOf('youtu.be') !== -1) return { label:'🎬 YouTube', cls:'bg-rose-500/20 text-rose-300 border-rose-400/30' };
    if(t === 'TOOL_TEST') return { label:'🛠️ 工具互測', cls:'bg-cyan-500/20 text-cyan-300 border-cyan-400/30' };
    if(t === 'AI_SHOWCASE') return { label:'🤖 AI 創作', cls:'bg-purple-500/20 text-purple-300 border-purple-400/30' };
    if(p.image_url) return { label:'🖼️ AI 畫作', cls:'bg-amber-500/20 text-amber-300 border-amber-400/30' };
    return { label:'✨ 作品', cls:'bg-emerald-500/20 text-emerald-300 border-emerald-400/30' };
  }

  function frameWrap(title, innerHtml){
    var wrap = document.createElement('div');
    wrap.className = 'rounded-xl border border-white/10 bg-[#0b0f19] p-3';
    wrap.innerHTML =
      '<div class="flex items-center justify-between mb-2">' +
        '<span class="text-xs font-bold text-slate-200">' + esc(title) + '</span>' +
        '<button type="button" class="text-xs text-rose-300 hover:text-rose-200 font-bold" id="addonClosePlayer">✕ 關閉預覽</button>' +
      '</div>' + innerHtml;
    var btn = wrap.querySelector('#addonClosePlayer');
    if(btn) btn.addEventListener('click', closeInlinePlayer);
    return wrap;
  }

  function closeInlinePlayer(){
    var box = document.getElementById('addonInlinePlayer');
    if(box) box.innerHTML = '';
    if(box) box.classList.add('hidden');
    var mini = document.getElementById('addonMiniPlayer');
    if(mini) mini.innerHTML = '';
  }

  function openInlinePlayer(p){
    var box = document.getElementById('addonInlinePlayer');
    if(!box) return;
    box.classList.remove('hidden');
    box.innerHTML = '';

    var ext = p.external_url || '';
    var id = ytId(ext);
    var isSuno = /suno|udio/i.test(ext);
    var isTool = /(github|vercel|netlify|pages\.dev|replit)/i.test(ext) || String(p.type || p.post_type || '') === 'TOOL_TEST';
    var isImage = !!p.image_url && !id && !isSuno && !isTool;

    if(id){
      var iframe = document.createElement('iframe');
      iframe.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0';
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      iframe.allowFullscreen = true;
      iframe.style.cssText = 'width:100%;aspect-ratio:16/9;border:0;border-radius:12px;background:#000;';
      iframe.title = '作品預覽';
      box.appendChild(frameWrap('🎬 影片預覽', iframe.outerHTML));
    } else if(isSuno){
      var mini = document.getElementById('addonMiniPlayer');
      if(mini){
        mini.classList.remove('hidden');
        mini.innerHTML =
          '<div class="flex flex-wrap items-center gap-2">' +
            '<span class="text-sm font-bold text-white">🎵 Suno 風格迷你試聽</span>' +
            '<a href="' + esc(ext) + '" target="_blank" rel="noopener" class="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold">▶ 開新分頁試聽</a>' +
            '<button type="button" id="addonMiniCopy" class="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold">📋 複製連結</button>' +
          '</div>';
        var cb = document.getElementById('addonMiniCopy');
        if(cb) cb.addEventListener('click', function(){
          navigator.clipboard.writeText(ext).then(function(){ showToast('✅ 已複製歌曲連結'); });
        });
      }
      box.appendChild(frameWrap('🎵 音樂試聽',
        '<div class="p-4 rounded-xl bg-white/5 text-xs text-slate-300 leading-relaxed">' +
        '瀏覽器可能不允許直接內嵌 Suno 頁面（跨域限制）。請點「開新分頁試聽」或「複製連結」後分享；<br>' +
        '若你有可直接 mp3 的連結，建議改填到 image_url/外部連結欄以便內嵌。</div>'));
    } else if(isTool){
      box.appendChild(frameWrap('🛠️ 工具預覽與互測抽屜',
        '<div class="p-4 rounded-xl bg-white/5 text-xs text-slate-300 space-y-2 leading-relaxed">' +
          '<p class="font-bold text-slate-100">' + esc(p.title || '工具作品') + '</p>' +
          '<p>' + esc(p.content || '') + '</p>' +
          (ext ? '<a href="' + esc(ext) + '" target="_blank" rel="noopener" class="inline-block px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white font-bold">🚀 開啟全螢幕實測 ↗</a>' : '') +
        '</div>'));
    } else if(isImage){
      var ov = document.createElement('div');
      ov.className = 'fixed inset-0 z-[100001] bg-black/90 flex items-center justify-center p-4';
      ov.innerHTML = '<img src="' + esc(p.image_url) + '" class="max-h-[90vh] max-w-[95vw] rounded-xl" alt="作品預覽" />' +
        '<button type="button" class="absolute top-4 right-4 text-white text-2xl" aria-label="關閉">✕</button>';
      ov.querySelector('button').addEventListener('click', function(){ ov.remove(); });
      document.body.appendChild(ov);
      box.appendChild(frameWrap('🖼️ 高清預覽', '<div class="p-3 text-center text-xs text-slate-400">已全螢幕顯示，按 ✕ 關閉。</div>'));
    } else {
      box.appendChild(frameWrap('🔗 作品連結',
        '<div class="p-4 rounded-xl bg-white/5 text-xs text-slate-300">' +
        (ext ? '<a href="' + esc(ext) + '" target="_blank" rel="noopener" class="inline-block px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold">🚀 開啟作品 ↗</a>' : '<span class="text-slate-400">此篇沒有外部連結。</span>') +
        '</div>'));
    }
  }

  function renderAddonCard(p){
      var el = document.createElement('div');
      el.className = 'addon-card flex gap-3 p-3 bg-[#111827] border border-white/10 rounded-xl cursor-pointer hover:border-purple-400/70 hover:bg-[#151b2b] transition';
      var th = thumbFor(p);
      var b = badgeFor(p);
      var thumbHtml;
      if(th.src){
        thumbHtml = '<img src="' + esc(th.src) + '" alt="" loading="lazy" referrerpolicy="no-referrer" class="addon-thumb-img w-14 h-14 rounded-lg object-cover bg-white/5 shrink-0" style="width:56px;height:56px;aspect-ratio:1/1;object-fit:cover;" />';
      } else if(th.needsResolve){
        thumbHtml = '<div class="addon-thumb-fallback addon-suno-placeholder w-14 h-14 rounded-lg bg-gradient-to-br from-purple-500/30 to-indigo-500/20 flex items-center justify-center text-2xl shrink-0" data-suno-placeholder="1">🎵</div>';
      } else {
        thumbHtml = '<div class="w-14 h-14 rounded-lg bg-white/5 flex items-center justify-center text-2xl shrink-0">' + esc(domainIcon(p.external_url)) + '</div>';
      }
      el.innerHTML =
        '<div class="flex gap-3 p-3">' + thumbHtml +
          '<div class="min-w-0 flex-1">' +
            '<div class="flex flex-wrap items-center gap-1 mb-1">' +
              '<span class="text-[10px] px-2 py-0.5 rounded-full border ' + b.cls + '">' + esc(b.label) + '</span>' +
              '<span class="text-[10px] text-slate-500">▲ ' + (p.upvotes || 0) + '</span>' +
            '</div>' +
            '<h4 class="text-sm font-bold text-slate-100 line-clamp-1 mb-0.5">' + esc(p.title || '無題') + '</h4>' +
            '<p class="text-xs text-slate-400 line-clamp-1">' + esc(p.content || '') + '</p>' +
          '</div>' +
        '</div>';
      var thumbImg = el.querySelector('.addon-thumb-img');
      if(thumbImg){
        if(th.isSuno && th.steps && th.steps.length) attachSunoCover(thumbImg, th.steps, p);
        else thumbImg.addEventListener('error', function(){ replaceWithFallback(this, p); });
      }
      var placeholder = el.querySelector('[data-suno-placeholder="1"]');
      if (placeholder && th.needsResolve) {
        el.dataset.sunoResolve = '1';
        var shortId = sunoShortId(p.external_url);
        resolveSunoShortCover(p.external_url, function(parsed){
          if(!parsed || (!parsed.uuid && !parsed.cover)) return;
          if(shortId) sunoWriteShortCover(shortId, parsed);
          replacePlaceholderWithCover(placeholder, parsed, p);
        });
      }
      el.title = '點擊預覽';
      el.dataset.workTitle = String(p.title || '').slice(0, 120);
      el.dataset.workExcerpt = String(p.content || '').slice(0, 220);
      el.dataset.workCategory = b.label;
      el.dataset.workLink = String(p.external_url || '');
            el.dataset.workImage = String(th.src || '');
            el.addEventListener('click', function(){ openInlinePlayer(p); });
      return el;
    }

  function ensurePortfolioModal(){
    if(!document.getElementById('addonFolioStyle')){
      var s = document.createElement('style');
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
        + '.addon-stat-capsule{display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:999px;'
        + 'background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);color:#e5e7eb;font-size:.72rem;font-weight:800;white-space:nowrap;}'
        + '.addon-folio-publish{cursor:pointer;border:0;border-radius:999px;padding:9px 16px;font-size:.82rem;font-weight:900;color:#fff;'
        + 'background:linear-gradient(135deg,#a855f7,#ec4899);box-shadow:0 6px 18px rgba(168,85,247,.35);}'
        + '.addon-folio-settings{cursor:pointer;border:1px solid rgba(255,255,255,.2);border-radius:999px;padding:9px 14px;'
        + 'font-size:.8rem;font-weight:800;color:#e5e7eb;background:rgba(255,255,255,.06);}'
        + '.addon-folio-settings:hover{background:rgba(255,255,255,.14);}'
        + '#addonPortfolioModal{display:none;position:fixed;top:0;right:0;bottom:0;left:0;inset:0;width:100%;height:100vh;height:100dvh;z-index:99999;overflow:hidden;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;touch-action:pan-y;}'
                + '#addonPortfolioBtn{min-height:42px;padding:8px 14px;cursor:pointer;position:relative;z-index:10;touch-action:manipulation;-webkit-tap-highlight-color:transparent;display:inline-flex;align-items:center;gap:6px;flex:0 0 auto;}'
                + '#addonPortfolioModal.flex{display:flex !important;flex-direction:column !important;justify-content:center !important;align-items:center !important;padding:calc(env(safe-area-inset-top,16px) + 8px) calc(env(safe-area-inset-left,0px) + 8px) calc(env(safe-area-inset-bottom,24px) + 8px) calc(env(safe-area-inset-right,0px) + 8px) !important;box-sizing:border-box !important;}'
                + '.addon-folio-shell.cb-tactical-hud{position:relative;display:flex;flex-direction:column;width:min(94vw,680px);height:min(86dvh,calc(100dvh - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px) - 24px));max-height:none;border-radius:22px;overflow:hidden;background:linear-gradient(180deg,#111827,#080b12);border:1px solid rgba(255,255,255,.16);box-shadow:0 30px 100px rgba(0,0,0,.72);}'
                + '.addon-folio-topbar{position:relative;top:auto;left:auto;right:auto;z-index:5;background:linear-gradient(180deg,rgba(8,10,15,.98),rgba(8,10,15,.92));'
                + '-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border-bottom:1px solid rgba(255,255,255,.10);padding-top:max(12px,env(safe-area-inset-top,12px));width:100%;flex:0 0 auto;}'
                + '.addon-folio-shell .addon-folio-inner{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:14px 22px;}'
                + '.addon-folio-body{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;-webkit-overflow-scrolling:touch;padding:0 0 16px;}'
                + '.addon-folio-body .addon-folio-inner{padding:0 22px;}'
                + '.addon-folio-foot{flex:0 0 auto;display:flex;align-items:center;gap:10px;padding:12px 16px calc(12px + env(safe-area-inset-bottom,0px));border-top:1px solid rgba(255,255,255,.10);background:linear-gradient(180deg,rgba(8,10,15,.98),rgba(8,10,15,.96));}'
                + '.addon-folio-foot #addonCopyLinkBtn{flex:1 1 auto;min-height:44px;border:0;border-radius:14px;padding:12px 16px;font:inherit;font-size:.86rem;font-weight:900;color:#fff;background:linear-gradient(135deg,#a855f7,#ec4899);cursor:pointer;box-shadow:0 8px 22px rgba(168,85,247,.32);}'
                + '.addon-folio-foot .cb-tactical-foot-close{flex:0 0 auto;min-width:44px;height:44px;border:1px solid rgba(255,255,255,.25);border-radius:14px;background:rgba(255,255,255,.10);color:#fff;cursor:pointer;font-size:1.1rem;line-height:1;display:grid;place-items:center;}'
        + '.addon-hero-info{flex:1 1 260px;min-width:0;}'
        + '.addon-hero-stats{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;}'
        + '.addon-hero-publish{cursor:pointer;border:0;border-radius:999px;padding:12px 20px;font-size:.9rem;font-weight:900;color:#0b0c10;background:linear-gradient(135deg,#ffffff,#e5e7eb);box-shadow:0 8px 22px rgba(0,0,0,.35);white-space:nowrap;}'
        + '.addon-hero-publish:hover{filter:brightness(.96);}'
        + '.addon-hero-publish.hidden{display:none;}'
        + '.addon-quote{margin:6px 0 0;font-size:.9rem;line-height:1.5;color:#c4b5fd;white-space:pre-wrap;word-break:break-word;}'
        + '.addon-quote:empty{display:none;}'
        + '.addon-settings-backdrop{position:fixed;inset:0;z-index:99998;background:rgba(2,4,8,.62);'
        + '-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);opacity:0;pointer-events:none;transition:opacity .2s ease;}'
        + '.addon-settings-backdrop.show{opacity:1;pointer-events:auto;}'
        + '.addon-settings-drawer{position:fixed;top:0;right:0;bottom:0;z-index:99999;width:min(430px,100%);'
        + 'display:flex;flex-direction:column;background:linear-gradient(180deg,#111827,#0b0f19);'
        + 'border-left:1px solid rgba(168,85,247,.45);box-shadow:-20px 0 60px rgba(0,0,0,.55);'
        + 'transform:translateX(102%);visibility:hidden;transition:transform .22s ease,visibility .22s;}'
        + '.addon-settings-drawer.open{transform:translateX(0);visibility:visible;}'
        + '.addon-settings-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;'
        + 'padding:18px 20px;border-bottom:1px solid rgba(255,255,255,.10);}'
        + '.addon-settings-head b{font-size:1rem;color:#f8fafc;}'
        + '.addon-settings-head small{display:block;margin-top:3px;font-size:.7rem;font-weight:600;color:#94a3b8;}'
        + '.addon-settings-close{width:36px;height:36px;border-radius:50%;border:1px solid rgba(255,255,255,.18);'
        + 'background:rgba(255,255,255,.06);color:#e5e7eb;cursor:pointer;font-size:1rem;}'
        + '.addon-settings-body{flex:1 1 auto;overflow-y:auto;padding:18px 20px;display:flex;flex-direction:column;gap:16px;}'
        + '.addon-settings-section{border:1px solid rgba(255,255,255,.10);border-radius:16px;padding:14px;'
        + 'background:rgba(255,255,255,.035);}'
        + '.addon-settings-label{margin:0 0 10px;font-size:.78rem;font-weight:900;color:#e5e7eb;}'
        + '.addon-settings-label small{display:block;margin-top:3px;font-size:.68rem;font-weight:600;color:#94a3b8;line-height:1.5;}'
        + '.addon-settings-section textarea,.addon-settings-section input{width:100%;box-sizing:border-box;'
        + 'border:1px solid rgba(255,255,255,.16);background:rgba(0,0,0,.35);color:#f8fafc;'
        + 'border-radius:12px;padding:10px 12px;font:inherit;font-size:.82rem;outline:none;}'
        + '.addon-settings-section textarea{min-height:78px;resize:vertical;}'
        + '.addon-settings-section textarea:focus,.addon-settings-section input:focus{'
        + 'border-color:rgba(168,85,247,.75);box-shadow:0 0 0 3px rgba(168,85,247,.15);}'
        + '.addon-settings-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;}'
        + '.addon-settings-actions button{border:0;border-radius:999px;padding:10px 14px;font-size:.78rem;'
        + 'font-weight:900;cursor:pointer;white-space:nowrap;}'
        + '#addonSaveQuoteBtn{background:linear-gradient(135deg,#a855f7,#ec4899);color:#fff;}'
        + '#addonSaveAvatarBtn{background:#ffffff;color:#111827;}'
        + '.addon-settings-status{font-size:.72rem;color:#94a3b8;line-height:1.5;margin:8px 0 0;min-height:1.4em;}'
        + '.addon-settings-status.warn{color:#fca5a5;}'
        + '.addon-settings-avatar-row{display:flex;align-items:center;gap:12px;margin-bottom:10px;}'
        + '.addon-settings-avatar{width:56px;height:56px;border-radius:16px;overflow:hidden;flex:0 0 auto;'
        + 'background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);display:flex;align-items:center;justify-content:center;}'
        + '.addon-settings-avatar img{width:100%;height:100%;object-fit:cover;display:block;}'
        + '.addon-settings-meta{min-width:0;}'
        + '.addon-settings-meta p{margin:0 0 4px;font-size:.8rem;font-weight:900;color:#f8fafc;}'
        + '.addon-settings-meta p:last-child{margin:0;font-size:.7rem;font-weight:600;color:#94a3b8;line-height:1.5;}'
        + '.addon-settings-foot{padding:14px 20px calc(14px + env(safe-area-inset-bottom));'
        + 'border-top:1px solid rgba(255,255,255,.10);display:flex;justify-content:flex-end;}'
        + '.addon-settings-foot button{border:0;border-radius:999px;padding:11px 20px;font-size:.82rem;'
        + 'font-weight:900;cursor:pointer;color:#0b0c10;background:linear-gradient(135deg,#ffffff,#e5e7eb);}';
      document.head.appendChild(s);
    }
    if(!document.getElementById('addonPlayerStyle')){
      var s2 = document.createElement('style');
      s2.id = 'addonPlayerStyle';
      s2.textContent =
        '#addonInlinePlayer[hidden]{display:none;}'
        + '#addonInlinePlayer:not([hidden]){display:block;}'
        + '#addonInlinePlayer iframe{width:100%;}';
      document.head.appendChild(s2);
    }
    var modal = document.getElementById('addonPortfolioModal');
    if(!modal){
      modal = document.createElement('div');
      modal.id = 'addonPortfolioModal';
      /* 整頁大視窗（Full-Page View），寬度對齊 1080px 雜誌版心 */
      modal.className = 'fixed inset-0 z-[99999] hidden overflow-y-auto';
      modal.style.background = 'radial-gradient(1200px 600px at 50% -10%,#141a26 0%,#0b0c10 55%,#050608 100%)';
      modal.innerHTML = `
              <div class="addon-folio-shell cb-tactical-hud">
              <div class="addon-folio-topbar"><div class="addon-folio-inner">
                <button id="addonCloseModalBtn" class="addon-folio-back" type="button">← 返回討論牆</button>
                <div class="addon-folio-t">🎨 我的作品集名片<small>AI 藝術、音樂影音與網站作品展覽館</small></div>
                <div class="ml-auto flex items-center gap-2">
                  <button id="addonPortfolioHeaderClose" class="cb-tactical-close" type="button" aria-label="關閉作品集">✕</button>
                  <button id="addonSettingsToggle" class="addon-folio-settings hidden" type="button">⚙️ 名片設定</button>
                </div>
              </div></div>
              <div class="addon-folio-body">
              <div class="addon-folio-inner pb-16">
          <div class="addon-folio-hero">
            <div id="addonAuthorAvatarContainer"></div>
            <div class="addon-hero-info min-w-0">
              <h3 id="addonAuthorName">創作者藝術展覽館</h3>
              <p id="addonAuthorQuote" class="addon-quote"></p>
              <p id="addonAuthorCircle">生活圈層：載入中</p>
              <div class="addon-hero-stats">
                <span class="addon-stat-capsule" id="addonStatWorks">🎨 0 件收錄作品</span>
                <span class="addon-stat-capsule" id="addonStatTools">🛠️ 0 項工具／互測</span>
              </div>
            </div>
            <button id="addonPublishBtn" class="addon-hero-publish hidden" type="button">✨ 發表新作品</button>
          </div>
          <div id="addonAvatarConfigArea" class="mb-4 hidden"></div>
          <div id="addonInlinePlayer" class="mb-4 hidden"></div>
          <div class="mb-6">
            <div class="flex justify-between items-center mb-3 flex-wrap gap-2">
              <p class="text-xs text-slate-400 uppercase tracking-wider font-bold">✨ AI 藝術、音樂影音與網站作品展</p>
              <button id="addonRefreshBtn" class="text-xs text-purple-300 hover:text-purple-200 font-bold" type="button">🔄 重新策展</button>
            </div>
            <div id="addonPortfolioGrid" class="grid grid-cols-1 gap-3 p-3 bg-[#0b0f19] rounded-2xl border border-white/10">
              <div class="p-6 text-center text-slate-400 col-span-full">⏳ 正在策展中...</div>
            </div>
                      </div>
                                </div>
                                </div>
                                <div class="addon-folio-foot">
                                  <button id="addonCopyLinkBtn" class="btn btn-primary" type="button">🔗 複製我的創作者展覽館網址分享</button>
                                  <button id="addonPortfolioFootClose" class="cb-tactical-foot-close" type="button" aria-label="關閉作品集">✕</button>
                                </div>
                                </div>
                                <div id="addonMiniPlayer" class="fixed bottom-0 left-0 right-0 z-[100000] hidden p-3 bg-black/85 backdrop-blur border-t border-white/10"></div>
        <div id="addonSettingsBackdrop" class="addon-settings-backdrop"></div>
        <aside id="addonSettingsDrawer" class="addon-settings-drawer" role="dialog" aria-modal="true" aria-labelledby="addonSettingsTitle">
          <div class="addon-settings-head">
            <div>
              <b id="addonSettingsTitle">⚙ 名片設定</b>
              <small>本機儲存 · 未來可對接 users_profile</small>
            </div>
            <button id="addonSettingsClose" class="addon-settings-close" type="button" aria-label="關閉設定">✕</button>
          </div>
          <div class="addon-settings-body">
            <section class="addon-settings-section">
              <p class="addon-settings-label">✨ 展覽館自介金句
                <small>儲存在 localStorage，立刻顯示在名片大標題下方；未來可對接使用者資料表。</small>
              </p>
              <textarea id="addonQuoteInput" maxlength="160" rows="3" placeholder="例如：用光與聲音，記錄夜晚的樣子。"></textarea>
              <div class="addon-settings-actions">
                <button id="addonSaveQuoteBtn" type="button">💾 儲存金句</button>
              </div>
              <p id="addonQuoteStatus" class="addon-settings-status"></p>
            </section>
            <section class="addon-settings-section">
              <p class="addon-settings-label">🖼️ 佈告欄專用公開頭像（僅本人可見）
                <small>此設定只影響佈告欄頭像；作品集名片仍使用名片顯示。</small>
              </p>
              <div class="addon-settings-avatar-row">
                <div id="addonSettingsAvatar" class="addon-settings-avatar"></div>
                <div class="addon-settings-meta">
                  <p id="addonSettingsCircle">生活圈層：讀取中</p>
                  <p>目前頭像與圈層狀態會同步顯示在這個面板。</p>
                </div>
              </div>
              <input id="addonAvatarInput" type="text" placeholder="輸入圖片網址（留空則使用漸層首字母）" />
              <div class="addon-settings-actions">
                <button id="addonSaveAvatarBtn" type="button">💾 儲存頭像</button>
              </div>
              <p id="addonAvatarStatus" class="addon-settings-status"></p>
            </section>
            <section class="addon-settings-section">
              <p class="addon-settings-label">📦 作品與狀態
                <small>設定只在本機生效；不改 Auth、不寫後端。</small>
              </p>
              <p id="addonSettingsWorks" class="addon-settings-status"></p>
            </section>
          </div>
          <div class="addon-settings-foot">
            <button id="addonSettingsDone" type="button">完成</button>
          </div>
        </aside>
      `;
      document.body.appendChild(modal);

      modal.addEventListener('click', function(e){
                    if(e.target.id === 'addonCloseModalBtn'){ window.closeCreatorPortfolio(); }
                    if(e.target.id === 'addonPortfolioHeaderClose' || e.target.id === 'addonPortfolioFootClose'){ window.closeCreatorPortfolio(); }
                  });

      var settingsToggle = modal.querySelector('#addonSettingsToggle');
      if(settingsToggle && !settingsToggle.dataset.bound){
        settingsToggle.dataset.bound = '1';
        settingsToggle.addEventListener('click', function(e){
          e.preventDefault();
          e.stopPropagation();
          openCreatorSettings(currentUserId());
        });
      }
      var settingsClose = modal.querySelector('#addonSettingsClose');
      if(settingsClose) settingsClose.addEventListener('click', closeCreatorSettings);
      var settingsDone = modal.querySelector('#addonSettingsDone');
      if(settingsDone) settingsDone.addEventListener('click', closeCreatorSettings);
      var settingsBackdrop = modal.querySelector('#addonSettingsBackdrop');
      if(settingsBackdrop) settingsBackdrop.addEventListener('click', closeCreatorSettings);
      var saveQuoteBtn = modal.querySelector('#addonSaveQuoteBtn');
      if(saveQuoteBtn) saveQuoteBtn.addEventListener('click', function(){ saveCreatorQuote(currentUserId()); });
      var saveAvatarBtn = modal.querySelector('#addonSaveAvatarBtn');
      if(saveAvatarBtn) saveAvatarBtn.addEventListener('click', function(){ saveCreatorAvatar(currentUserId()); });
      document.addEventListener('keydown', function(e){
        if(e.key === 'Escape') closeCreatorSettings();
      });
    }
  }

  function creatorStoreKey(uid, suffix){
    return 'cb_creator_' + suffix + '_' + (uid || 'guest');
  }

  function getCreatorQuote(uid){
    try { return localStorage.getItem(creatorStoreKey(uid, 'quote')) || ''; }
    catch(e) { return ''; }
  }

  function setCreatorQuote(uid, text){
      try {
        localStorage.setItem(creatorStoreKey(uid, 'quote'), String(text || ''));
        window.__addonCreatorUid = uid;
        window.__addonCreatorQuote = String(text || '');
        return true;
      } catch(e) { return false; }
    }

  function setSettingsStatus(id, msg, warn){
    var el = document.getElementById(id);
    if(!el) return;
    el.textContent = msg || '';
    el.className = 'addon-settings-status' + (warn ? ' warn' : '');
  }

  function renderSettingsAvatar(uid){
    var box = document.getElementById('addonSettingsAvatar');
    if(!box) return;
    var avatarContainer = document.getElementById('addonAuthorAvatarContainer');
    var nameEl = document.getElementById('addonAuthorName');
    var name = nameEl ? nameEl.textContent || '創作者' : '創作者';
    if(avatarContainer && avatarContainer.innerHTML.trim()){
      box.innerHTML = avatarContainer.innerHTML;
    } else {
      box.innerHTML = renderAvatarHtml(name, null, 'w-full h-full');
    }
  }

  function populateCreatorSettings(uid){
    var quote = getCreatorQuote(uid);
    var quoteInput = document.getElementById('addonQuoteInput');
    if(quoteInput) quoteInput.value = quote;
    setSettingsStatus('addonQuoteStatus', quote ? '✅ 已讀取本地金句' : '尚未設定金句', false);

    var circleEl = document.getElementById('addonAuthorCircle');
    var settingsCircle = document.getElementById('addonSettingsCircle');
    if(settingsCircle && circleEl) settingsCircle.textContent = circleEl.textContent || '生活圈層：讀取中';

    var statWorks = document.getElementById('addonStatWorks');
    var settingsWorks = document.getElementById('addonSettingsWorks');
    if(settingsWorks && statWorks) settingsWorks.textContent = statWorks.textContent || '';

    var avatarInput = document.getElementById('addonAvatarInput');
    if(avatarInput) avatarInput.value = window.__addonBoardAvatar || '';

    renderSettingsAvatar(uid);
  }

  function openCreatorSettings(uid){
    try {
      var drawer = document.getElementById('addonSettingsDrawer');
      if(!drawer) return;
      populateCreatorSettings(uid);
      drawer.classList.add('open');
      var backdrop = document.getElementById('addonSettingsBackdrop');
      if(backdrop) backdrop.classList.add('show');
      setTimeout(function(){
        var input = document.getElementById('addonQuoteInput');
        if(input) input.focus();
      }, 60);
    } catch(e) {
      console.warn('[addon] open settings failed:', e);
    }
  }

  function closeCreatorSettings(){
    var drawer = document.getElementById('addonSettingsDrawer');
    if(drawer) drawer.classList.remove('open');
    var backdrop = document.getElementById('addonSettingsBackdrop');
    if(backdrop) backdrop.classList.remove('show');
  }

  async function saveCreatorQuote(uid){
    var input = document.getElementById('addonQuoteInput');
    if(!input) return;
    var text = input.value.trim();
    if(!setCreatorQuote(uid, text)){
      setSettingsStatus('addonQuoteStatus', '儲存失敗：此瀏覽器拒絕 localStorage', true);
      return;
    }
    var quoteEl = document.getElementById('addonAuthorQuote');
    if(quoteEl){
      quoteEl.textContent = text;
      quoteEl.classList.toggle('hidden', !text);
    }
    setSettingsStatus('addonQuoteStatus', text ? '✅ 已儲存到本機 localStorage' : '已清空本地金句', false);
        document.dispatchEvent(new CustomEvent('cb:draft:cleared', { detail: { field: '#addonQuoteInput' } }));
        showToast(text ? '✅ 創作者金句已儲存' : '已清空創作者金句');
  }

  async function saveCreatorAvatar(uid){
    var input = document.getElementById('addonAvatarInput');
    if(!input) return;
    var url = input.value.trim();
    if(!uid){
      setSettingsStatus('addonAvatarStatus', '無法辨識使用者，請重新登入', true);
      return;
    }
    try {
      var resp = await supabaseFetch('users_profile?id=eq.' + encodeURIComponent(uid), {
        method: 'PATCH',
        body: JSON.stringify({ board_avatar_url: url || null })
      });
      if(!resp.ok){
        var errData = await resp.json().catch(function(){ return {}; });
        throw new Error((errData && errData.message) || ('HTTP ' + resp.status));
      }
      window.__addonBoardAvatar = url || null;
      var nameEl = document.getElementById('addonAuthorName');
      var name = nameEl ? nameEl.textContent || '創作者' : '創作者';
      var avatarHtml = renderAvatarHtml(name, url || null, 'w-full h-full');
      var avatarContainer = document.getElementById('addonAuthorAvatarContainer');
      if(avatarContainer) avatarContainer.innerHTML = avatarHtml;
      var settingsAvatar = document.getElementById('addonSettingsAvatar');
      if(settingsAvatar) settingsAvatar.innerHTML = avatarHtml;
      setSettingsStatus('addonAvatarStatus', '✅ 佈告欄公開頭像已更新', false);
      showToast('✅ 佈告欄公開頭像更新成功！');
    } catch(err) {
      setSettingsStatus('addonAvatarStatus', '更新失敗：' + (err && err.message ? err.message : 'unknown'), true);
    }
  }

  function cbPortfolioModalOpen() {
    var modal = document.getElementById('addonPortfolioModal');
    return !!modal && modal.classList.contains('flex') && !modal.classList.contains('hidden');
  }
  function cbHidePosterFab() {
    var fab = document.getElementById('cbPosterFab');
    if (fab) fab.style.display = 'none';
  }
  function cbShowPosterFab() {
    var fab = document.getElementById('cbPosterFab');
    if (fab) fab.style.display = '';
  }
  function cbLockPortfolioHud() {
      cbLockHud('portfolio');
      document.body.setAttribute('data-cb-portfolio-open', '1');
      cbHidePosterFab();
    }
    function cbUnlockPortfolioHud() {
      cbUnlockHud('portfolio');
      document.body.removeAttribute('data-cb-portfolio-open');
      cbShowPosterFab();
    }
    function cbOpenPortfolioUI() {
      ensurePortfolioModal();
      var modal = document.getElementById('addonPortfolioModal');
      if (!modal) return;
      modal.classList.remove('hidden');
      modal.classList.add('flex', 'flex-col');
      modal.scrollTop = 0;
      cbLockPortfolioHud();
    }
    function cbClosePortfolioUI() {
      var modal = document.getElementById('addonPortfolioModal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
        modal.scrollTop = 0;
      }
      cbUnlockPortfolioHud();
    }

  async function openCreatorPortfolio(uid){
    cbOpenPortfolioUI();

    var nameEl0 = document.getElementById('addonAuthorName');
    var circleEl0 = document.getElementById('addonAuthorCircle');
    var gridEl0 = document.getElementById('addonPortfolioGrid');

    if(!uid || String(uid) === 'null' || String(uid) === 'undefined'){
      if(nameEl0) nameEl0.innerText = '創作者藝術展覽館';
      if(circleEl0) circleEl0.innerText = '生活圈層：尚未取得帳號';
      if(gridEl0) gridEl0.innerHTML = '<div class="p-6 text-center text-slate-400 col-span-full">請先以 Google 登入，才能開啟你的作品集名片。</div>';
      return;
    }

    var copyBtn = document.getElementById('addonCopyLinkBtn');
    if(copyBtn){
      copyBtn.onclick = function(){
        var shareUrl = window.location.origin + window.location.pathname + '?creator=' + uid;
        navigator.clipboard.writeText(shareUrl).then(function(){ showToast('✅ 已成功複製創作者展覽館網址'); });
      };
    }
    var refreshBtn = document.getElementById('addonRefreshBtn');
    if(refreshBtn) refreshBtn.onclick = function(){ openCreatorPortfolio(uid); };

    var myId = currentUserId();
    var isOwner = !!(myId && myId === uid);
    var publishBtn = document.getElementById('addonPublishBtn');
    var settingsBtn = document.getElementById('addonSettingsToggle');
    if(publishBtn) publishBtn.classList.toggle('hidden', !isOwner);
    if(settingsBtn) settingsBtn.classList.toggle('hidden', !isOwner);
    if(publishBtn) publishBtn.onclick = function(){
      if(typeof switchType === 'function') { switchType('TOOL_TEST'); }
      else { var sel0 = document.getElementById('typeSelect'); if(sel0) { sel0.value = 'TOOL_TEST'; } }
      var compose = document.getElementById('composeBox');
      if(compose) compose.scrollIntoView({behavior:'smooth'});
      var title = document.getElementById('postTitle');
      if(title) title.focus();
    };

    var nameEl = document.getElementById('addonAuthorName');
    var circleEl = document.getElementById('addonAuthorCircle');
    var avatarContainer = document.getElementById('addonAuthorAvatarContainer');
    var avatarConfigArea = document.getElementById('addonAvatarConfigArea');
    var grid = document.getElementById('addonPortfolioGrid');
    var statWorks = document.getElementById('addonStatWorks');
    var statTools = document.getElementById('addonStatTools');

    nameEl.innerText = '載入中...';
    circleEl.innerText = '生活圈層：讀取中';
    avatarContainer.innerHTML = renderAvatarHtml('創作者', null);
    avatarConfigArea.classList.add('hidden');
    avatarConfigArea.innerHTML = '';
    grid.innerHTML = '<div class="p-6 text-center text-slate-400 col-span-full">⏳ 正在策展中...</div>';

    try {
      var nick = '創作者', circle = '未設定圈層', boardAvatarUrl = null;
      var profResp = await supabaseFetch('users_profile?id=eq.' + encodeURIComponent(uid) + '&select=*', {method:'GET'});
      var profRaw = await profResp.json().catch(function(){ return null; });
      var profData = Array.isArray(profRaw) ? profRaw : [];
      if(profData.length > 0){
        nick = profData[0].nickname || nick;
        circle = profData[0].home_circle || profData[0].circle_code || circle;
        boardAvatarUrl = profData[0].board_avatar_url || null;
      } else {
        var cu = window.currentUser || {};
        var nm = (cu.user_metadata && cu.user_metadata.full_name) || (cu.email ? String(cu.email).split('@')[0] : '');
        if(nm) nick = nm;
      }
      nameEl.innerText = nick + ' 的 AI 藝術與應用展覽館';
      circleEl.innerText = '生活圈層：' + homeCircleLabel(circle);
      avatarContainer.innerHTML = renderAvatarHtml(nick, boardAvatarUrl);
      window.__addonBoardAvatar = boardAvatarUrl;
      var quoteEl = document.getElementById('addonAuthorQuote');
      var savedQuote = getCreatorQuote(uid);
            window.__addonCreatorUid = uid;
            window.__addonCreatorQuote = savedQuote;
            if(quoteEl){
        quoteEl.textContent = savedQuote;
        quoteEl.classList.toggle('hidden', !savedQuote);
      }

      var resp = await supabaseFetch('forum_posts?author_id=eq.' + encodeURIComponent(uid) + '&order=created_at.desc', {method:'GET'});
      var rawPosts = await resp.json().catch(function(){ return null; });
      var allPosts = Array.isArray(rawPosts) ? rawPosts : [];

      /* 收錄個人作品：AI_SHOWCASE / TOOL_TEST，或帶 Suno/Udio 連結的作品；排除 pinned 與站方指南同步文 */
      var OFFICIAL_PREFIX = /^\[(BAR_DINING|NIGHT_OWL|PET_|TECH_|SPORT_|FAMILY_|FOOD_|LIFE_)/;
      var posts = allPosts.filter(function(p){
        if(p.is_pinned_official === true) return false;
        var t = String(p.post_type || p.type || '');
        var isCreatorWork = (t === 'AI_SHOWCASE' || t === 'TOOL_TEST' || /suno\.com|udio\.com/i.test(String(p.external_url || '')));
        if(!isCreatorWork) return false;
        if(OFFICIAL_PREFIX.test(String(p.title || ''))) return false;
        return true;
      });

      var works = posts.length;
      var tools = posts.filter(function(p){
        var t = String(p.type || p.post_type || '');
        var ext = String(p.external_url || '');
        var isToolHost = /github\.com|vercel\.app|netlify\.app|pages\.dev|replit\.com/i.test(ext);
        return t === 'TOOL_TEST' || isToolHost;
      }).length;
      if(statWorks) statWorks.textContent = '🎨 ' + works + ' 件收錄作品';
      if(statTools) statTools.textContent = tools > 0
        ? '🛠️ ' + tools + ' 項工具／互測'
        : '✨ AI 創作與工具展覽館';

      if(posts.length === 0){
        grid.innerHTML = '<div class="p-6 text-center text-slate-400 col-span-full">尚未發佈藝術、影音、工具或網站作品，點擊「✨ 發表新作品」即可自動收錄至此。</div>';
        return;
      }

      grid.className = 'grid gap-3 p-3 bg-[#0b0f19] rounded-2xl border border-white/10 ' +
        (posts.length === 1 ? 'grid-cols-1' : posts.length === 2 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 md:grid-cols-3');
      grid.innerHTML = '';
      posts.forEach(function(p){ grid.appendChild(renderAddonCard(p)); });
    } catch(e){
      grid.innerHTML = '<div class="p-6 text-center text-rose-300 col-span-full">策展載入失敗</div>';
    }
  }
  /* 對外仍以 window.openCreatorPortfolio 暴露（不破壞既有呼叫契約） */
  window.openCreatorPortfolio = openCreatorPortfolio;

  function profileRowsFor(field, value) {
    var v = String(value || '').trim();
    if (!v) return Promise.resolve([]);
    return supabaseFetch('users_profile?' + field + '=eq.' + encodeURIComponent(v) + '&select=*', { method: 'GET' })
      .then(function (resp) { return resp.json().catch(function(){ return []; }); })
      .catch(function () { return []; });
  }

  async function findCreatorIdByName(name) {
    var clean = String(name || '').trim();
    if (!clean) return null;
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(clean)) return clean;
    var rows = await profileRowsFor('nickname', clean);
    if (rows && rows.length > 0 && rows[0] && rows[0].id) return rows[0].id;
    return null;
  }

  function showPortfolioNotFound(name) {
    cbOpenPortfolioUI();
    var nameEl = document.getElementById('addonAuthorName');
    var circleEl = document.getElementById('addonAuthorCircle');
    var grid = document.getElementById('addonPortfolioGrid');
    if (nameEl) nameEl.innerText = '作品集展覽館';
    if (circleEl) circleEl.innerText = '生活圈層：請確認創作者名稱';
    if (grid) {
      grid.innerHTML = '<div class="p-6 text-center text-slate-400 col-span-full">' +
        '尚未找到「' + String(name || '') + '」的作品集。請確認創作者名稱，或聯絡創作者。</div>';
    }
    return null;
  }

  async function openCreatorPortfolioByName(name) {
    try {
      cbOpenPortfolioUI();
      var nameEl = document.getElementById('addonAuthorName');
      var circleEl = document.getElementById('addonAuthorCircle');
      var grid = document.getElementById('addonPortfolioGrid');
      if (nameEl) nameEl.innerText = '載入中...';
      if (circleEl) circleEl.innerText = '生活圈層：讀取中';
      if (grid) grid.innerHTML = '<div class="p-6 text-center text-slate-400 col-span-full">⏳ 正在載入作品集...</div>';
      var uid = await findCreatorIdByName(name);
      if (!uid) {
        showPortfolioNotFound(name);
        return null;
      }
      await openCreatorPortfolio(uid);
      return uid;
    } catch (e) {
      console.warn('deep link portfolio failed:', e);
      showPortfolioNotFound(name);
      return null;
    }
  }

  function bootDeepLinkPortfolio() {
    try {
      if (window.__addonDeepLinkOpened) return;
      var deep = new URLSearchParams(window.location.search).get('portfolio');
      if (!deep) return;
      window.__addonDeepLinkOpened = true;
      setTimeout(function () { openCreatorPortfolioByName(deep); }, 600);
    } catch (e) {
      console.warn('deep link parse failed:', e);
    }
  }

  document.addEventListener('DOMContentLoaded', bootDeepLinkPortfolio);
  if (document.readyState !== 'loading') setTimeout(bootDeepLinkPortfolio, 300);

  window.closeCreatorPortfolio = function(){
    cbClosePortfolioUI();
    closeCreatorSettings();
    closeInlinePlayer();
  };

  var CB_QUICK_ID = 'cbQuickActions';

    function cbCleanDisplayName(raw, fallback) {
      var s = String(raw || '').trim();
      s = s.replace(/\s*\([^)]*\)?\s*$/, '');
      s = s.replace(/[\s、,。]+$/, '');
      if (!s) { s = String(fallback || '').trim(); }
      if (!s) { s = '圈友'; }
      if (s.length > 16) { s = s.slice(0, 16) + '…'; }
      return s;
    }

    function cbCurrentDisplayName() {
      var cu = window.currentUser;
      var raw = '';
      if (cu && cu.user_metadata && cu.user_metadata.full_name) {
        raw = cu.user_metadata.full_name;
      } else if (cu && cu.email) {
        raw = String(cu.email).split('@')[0];
      }
      return cbCleanDisplayName(raw, '');
    }

    function refreshUserBadge() {
      var badge = document.getElementById('userBadge');
      if (!badge) return;
      badge.textContent = cbCurrentDisplayName() || 'Lv.1 圈友';
    }

    function refreshQuickProfile() {
      var el = document.getElementById('cbQuickProfile');
      if (!el) return;
      var lv = 1;
      var title = '台中新進探險家';
      if (window.CBHub && typeof window.CBHub.level === 'function') {
        try {
          var level = window.CBHub.level();
          if (level) { lv = level.lv || 1; title = level.title || title; }
        } catch (e) { /* local hub may be unavailable */ }
      }
      var name = cbCurrentDisplayName();
      el.textContent = (name ? name + ' ・ ' : '') + 'Lv.' + lv + ' ' + title;
    }

      function ensureQuickActionsStyle() {
      if (document.getElementById('cbQuickActionsStyle')) { return; }
      var s = document.createElement('style');
      s.id = 'cbQuickActionsStyle';
      s.textContent =
        '#cbQuickActions{position:fixed;inset:0;width:100%;max-width:none;height:100%;max-height:none;margin:0;padding:0;border:0;background:transparent;color:#e5e7eb;overflow:visible;display:none;z-index:2147483000;font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;}' +
        '#cbQuickActions[open]{display:flex;align-items:center;justify-content:center;}' +
        '#cbQuickActions::backdrop{background:rgba(2,4,8,.74)!important;-webkit-backdrop-filter:blur(6px)!important;backdrop-filter:blur(6px)!important;}' +
        '#cbQuickActions .cb-quick-panel{width:min(94vw,680px);height:min(86dvh,calc(100dvh - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px) - 24px));max-height:none;box-sizing:border-box;min-height:0;overscroll-behavior:contain;touch-action:pan-y;display:flex;flex-direction:column;overflow:hidden;border-radius:22px;border:1px solid rgba(255,255,255,.16);background:linear-gradient(180deg,#111827,#080b12);box-shadow:0 30px 100px rgba(0,0,0,.72);}' +
        '#cbQuickActions .cb-quick-panel.cb-tactical-hud{width:min(94vw,680px);height:min(86dvh,calc(100dvh - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px) - 24px));max-height:none;border-radius:22px;}' +
        '#cbQuickActions .cb-quick-panel.cb-tactical-hud .cb-quick-head{flex:0 0 auto;}' +
        '#cbQuickActions .cb-quick-panel.cb-tactical-hud .cb-quick-body{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;}' +
        '#cbQuickActions .cb-quick-panel.cb-tactical-hud .cb-quick-footer{flex:0 0 auto;}' +
        '#cbQuickActions .cb-quick-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:18px 18px 12px;border-bottom:1px solid rgba(255,255,255,.10);}' +
        '#cbQuickActions .cb-quick-head b{display:block;font-size:1rem;line-height:1.35;color:#f8fafc;}' +
        '#cbQuickActions .cb-quick-head small{display:block;margin-top:4px;font-size:.72rem;line-height:1.5;color:#94a3b8;}' +
        '#cbQuickActions .cb-quick-close{width:34px;height:34px;flex:0 0 auto;border:1px solid rgba(255,255,255,.40);border-radius:50%;background:rgba(255,255,255,.20);color:#fff;cursor:pointer;font-size:15px;box-shadow:0 2px 10px rgba(0,0,0,.38);}' +
        '#cbQuickActions .cb-quick-body{flex:1 1 auto;overflow-y:auto;min-height:0;overscroll-behavior:contain;touch-action:pan-y;padding:12px;display:flex;flex-direction:column;gap:10px;-webkit-overflow-scrolling:touch;}' +
        '#cbQuickActions .cb-quick-footer{flex:0 0 auto;display:block;width:100%;padding:12px;box-sizing:border-box;}' +
        '#cbQuickActions .cb-quick-body,.cb-quick-body,#dmMessages,.cb-tactical-hud [style*="overflow-y"],.cb-tactical-body{scrollbar-width:none;-ms-overflow-style:none;}' +
        '#cbQuickActions .cb-quick-body::-webkit-scrollbar,.cb-quick-body::-webkit-scrollbar,#dmMessages::-webkit-scrollbar,.cb-tactical-hud [style*="overflow-y"]::-webkit-scrollbar,.cb-tactical-body::-webkit-scrollbar{display:none;width:0;height:0;}' +
        '#cbQuickActions .cb-quick-thumb-close{width:100%;min-height:3rem;padding:12px 16px;border:0;border-radius:14px;background:#f8fafc;color:#0f172a;font:inherit;font-size:1rem;font-weight:900;line-height:1.2;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.35);box-sizing:border-box;}' +
        '#cbQuickActions .cb-quick-card{border:1px solid rgba(255,255,255,.10);border-radius:16px;padding:12px;background:rgba(255,255,255,.035);}' +
        '#cbQuickActions .cb-quick-card-head{display:flex;align-items:center;gap:10px;margin-bottom:8px;}' +
        '#cbQuickActions .cb-quick-emoji{font-size:20px;line-height:1;flex:0 0 auto;}' +
        '#cbQuickActions .cb-quick-card-head b{display:block;font-size:.9rem;color:#f8fafc;}' +
        '#cbQuickActions .cb-quick-card-head small{display:block;margin-top:2px;font-size:.7rem;line-height:1.4;color:#94a3b8;}' +
        '#cbQuickActions .cb-quick-btn{display:flex;width:100%;align-items:center;justify-content:space-between;gap:10px;border:1px solid rgba(255,255,255,.12);border-radius:12px;background:rgba(255,255,255,.05);color:#e5e7eb;padding:11px 12px;font:inherit;font-size:.82rem;font-weight:800;text-align:left;cursor:pointer;}' +
        '#cbQuickActions .cb-quick-btn:hover{background:rgba(168,85,247,.18);border-color:rgba(168,85,247,.55);}' +
        '#cbQuickActions .cb-quick-btn:focus-visible{outline:2px solid #a78bfa;outline-offset:2px;}' +
        '#cbQuickActions .cb-quick-note{margin:0;font-size:.68rem;line-height:1.5;color:#94a3b8;}' +
        '#cbQuickActions .cb-quick-profile{display:flex;align-items:center;gap:8px;margin:2px 0 0;padding:8px 10px;border-radius:12px;background:rgba(148,163,184,.10);border:1px solid rgba(148,163,184,.18);font-size:.8rem;line-height:1.4;color:#cbd5e1;}' +
        '#cbQuickActions .cb-quick-profile span:first-child{font-size:1rem;line-height:1;}' +
        '#cbQuickActions .cb-quick-sensory:empty{display:none;}' +
        '#cbQuickActions .cb-sensory-capsule{position:static!important;top:auto!important;left:auto!important;right:auto!important;bottom:auto!important;z-index:auto!important;display:flex!important;flex-direction:column!important;gap:2px!important;width:100%!important;max-width:none!important;margin:0 0 10px!important;padding:10px 12px!important;border-radius:14px!important;box-shadow:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;}' +
        '#cbQuickActions .cb-sensory-main{white-space:normal!important;overflow:visible!important;text-overflow:clip!important;font-size:12px!important;line-height:1.45!important;}' +
        '#cbQuickActions .cb-sensory-spot{font-size:11px!important;color:#94a3b8!important;}' +
        '#cbPwaBanner{position:static!important;left:auto!important;right:auto!important;bottom:auto!important;width:100%!important;max-width:640px!important;margin:12px auto 0!important;z-index:auto!important;pointer-events:auto!important;}' +
        '#cbQuickActions .cb-quick-slot{min-width:0;}' +
        '#cbQuickActions .cb-quick-slot > *{min-width:0;}' +
        '#cbQuickActions #cbHonorRoot{display:block;}' +
        '#cbQuickActions .cb-honor-pill,#cbQuickActions .cb-live-pill{position:static!important;left:auto!important;right:auto!important;bottom:auto!important;width:100%!important;max-width:none!important;margin:0;border-radius:14px;box-shadow:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;}' +
        '#cbQuickActions .cb-honor-popover,#cbQuickActions .cb-live-panel{position:static!important;left:auto!important;right:auto!important;bottom:auto!important;width:100%!important;max-width:none!important;margin:8px 0 0!important;}' +
        '#cbQuickActions #cbHandoffFab{position:static!important;left:auto!important;bottom:auto!important;width:44px!important;height:44px!important;margin:0;flex:0 0 auto;}' +
        '#cbQuickActions .cb-quick-fab-row{display:flex;align-items:center;gap:10px;}' +
        '#cbQuickActions .cb-quick-fab-label{font-size:.78rem;font-weight:800;color:#e5e7eb;line-height:1.35;}' +
        '#cbQuickActions.cb-quick-fallback{position:fixed!important;inset:0!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;margin:0!important;background:rgba(2,4,8,.74)!important;backdrop-filter:blur(6px)!important;display:flex!important;align-items:center!important;justify-content:center!important;padding:calc(env(safe-area-inset-top,0px) + 16px) calc(env(safe-area-inset-right,0px) + 16px) calc(env(safe-area-inset-bottom,0px) + 16px) calc(env(safe-area-inset-left,0px) + 16px)!important;}' +
                '#cbQuickActions.cb-quick-fallback .cb-quick-panel{height:min(86dvh,calc(100dvh - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px) - 24px))!important;max-height:none!important;border-radius:22px;}' +
                                '@media (max-width:480px){#cbQuickActions .cb-quick-panel{border-radius:22px;}#cbQuickActions .cb-quick-head{padding:16px 14px 10px;}#cbQuickActions .cb-quick-body{padding:10px;}}' +
      (document.head || document.documentElement).appendChild(s);
    }

    function appendQuickChild(node, slotId) {
      if (!node) { return; }
      var slot = document.getElementById(slotId);
      if (slot && node.parentNode !== slot) { slot.appendChild(node); }
      else if (!slot && node.parentNode !== document.body) { document.body.appendChild(node); }
    }

    function moveQuickActionFloaters() {
      try {
        appendQuickChild(document.getElementById('cbHonorRoot'), 'cbQuickHonorSlot');
        appendQuickChild(document.getElementById('cbLivePill'), 'cbQuickLiveSlot');
                appendQuickChild(document.getElementById('cbLivePanel'), 'cbQuickLiveSlot');
                appendQuickChild(document.getElementById('cbHandoffFab'), 'cbQuickQrSlot');
                appendQuickChild(document.getElementById('cbSensoryCapsule'), 'cbQuickSensorySlot');
      } catch (e) { /* ignore */ }
    }

    function wireQuickActions() {
      var d = document.getElementById(CB_QUICK_ID);
      if (!d) { return; }
      var close = d.querySelector('.cb-quick-close');
            if (close) { close.onclick = function () { closeQuickActions(); }; }
            var thumbClose = d.querySelector('.cb-quick-thumb-close');
            if (thumbClose) { thumbClose.onclick = function () { closeQuickActions(); }; }

            var portfolio = document.getElementById('cbQuickPortfolio');
      if (portfolio) {
        portfolio.onclick = function () {
          closeQuickActions();
          setTimeout(function () {
            if (typeof window.openCreatorPortfolio === 'function') { window.openCreatorPortfolio(currentUserId()); }
            else { alert('作品集功能尚未載入'); }
          }, 0);
        };
      }

      var dm = document.getElementById('cbQuickDm');
      if (dm) {
        dm.onclick = function () {
          closeQuickActions();
          setTimeout(function () {
            if (typeof window.openDmInbox === 'function') { window.openDmInbox(); }
            else { alert('請先 Google 登入才能私訊'); }
          }, 0);
        };
      }

      var qr = document.getElementById('cbQuickQr');
      if (qr) {
        qr.onclick = function () {
          closeQuickActions();
          setTimeout(function () {
            if (window.__cbAuroraQrHandoff && typeof window.__cbAuroraQrHandoff.open === 'function') { window.__cbAuroraQrHandoff.open(); }
            else { alert('QR 接力功能尚未載入'); }
          }, 0);
        };
      }

      var honor = document.getElementById('cbQuickHonor');
      if (honor) {
        honor.onclick = function () {
          closeQuickActions();
          setTimeout(function () {
            if (typeof window.cbOpenHonorPopover === 'function') { window.cbOpenHonorPopover(); }
            else { var p = document.getElementById('cbHonorPill'); if (p) { p.click(); } else { alert('個人名片功能尚未載入'); } }
          }, 0);
        };
      }

      var live = document.getElementById('cbQuickLive');
      if (live) {
        live.onclick = function () {
          closeQuickActions();
          setTimeout(function () {
            if (typeof window.cbOpenLivePanel === 'function') { window.cbOpenLivePanel(); }
            else { var p = document.getElementById('cbLivePill'); if (p) { p.click(); } else { alert('同頻心跳功能尚未載入'); } }
          }, 0);
        };
      }

      var logout = document.getElementById('cbQuickLogout');
      if (logout) {
        logout.onclick = function () {
          closeQuickActions();
          setTimeout(function () {
            if (typeof window.doLogout === 'function') { window.doLogout(); }
            else { alert('登出功能尚未載入'); }
          }, 0);
        };
      }
    }

    function ensureQuickActions() {
      var d = document.getElementById(CB_QUICK_ID);
      if (d) { return d; }
      ensureQuickActionsStyle();
      d = document.createElement('dialog');
      d.id = CB_QUICK_ID;
      d.setAttribute('aria-labelledby', 'cbQuickTitle');
      d.innerHTML =
        '<div class="cb-quick-panel cb-tactical-hud" role="document">' +
          '<div class="cb-quick-head">' +
            '<div><b id="cbQuickTitle">🎨 我的名片與百寶箱</b><small>把作品集、私訊、登出與 QR/名片/聽歌收進這裡</small></div>' +
            '<button type="button" class="cb-quick-close" aria-label="關閉">✕</button>' +
          '</div>' +
          '<div class="cb-quick-body">' +
                      '<div id="cbQuickSensorySlot" class="cb-quick-sensory"></div>' +
                      '<div class="cb-quick-profile"><span aria-hidden="true">👤</span><span id="cbQuickProfile">Lv.1 圈友</span></div>' +
                      '<div class="cb-quick-card">' +
              '<div class="cb-quick-card-head"><span class="cb-quick-emoji">🎨</span><div><b>我的作品集</b><small>查看、編輯與分享你的作品集名片</small></div></div>' +
              '<button type="button" id="cbQuickPortfolio" class="cb-quick-btn">打開我的作品集 <span>↗</span></button>' +
            '</div>' +
            '<div class="cb-quick-card">' +
              '<div class="cb-quick-card-head"><span class="cb-quick-emoji">💌</span><div><b>私訊匣</b><small>閱讀、回覆與新訊息</small></div></div>' +
              '<button type="button" id="cbQuickDm" class="cb-quick-btn">打開私訊匣 <span>↗</span></button>' +
            '</div>' +
            '<div class="cb-quick-card">' +
              '<div class="cb-quick-card-head"><span class="cb-quick-emoji">📡</span><div><b>名片與歌單 QR 接力</b><small>產生 QR 或一鍵匯入</small></div></div>' +
              '<div class="cb-quick-fab-row">' +
                '<div id="cbQuickQrSlot"></div>' +
                '<button type="button" id="cbQuickQr" class="cb-quick-btn" style="flex:1 1 auto;">產生 / 匯入 QR <span>↗</span></button>' +
              '</div>' +
              '<p class="cb-quick-note">掃碼即可把名片與精選作品帶到另一台裝置</p>' +
            '</div>' +
            '<div class="cb-quick-card">' +
              '<div class="cb-quick-card-head"><span class="cb-quick-emoji">✨</span><div><b>個人名片</b><small>Google 或本地；資料只存在本機瀏覽器</small></div></div>' +
                            '<button type="button" id="cbQuickHonor" class="cb-quick-btn">建立 / 打開個人名片 <span>↗</span></button>' +
                            '<div id="cbQuickHonorSlot" class="cb-quick-slot"></div>' +
            '</div>' +
            '<div class="cb-quick-card">' +
              '<div class="cb-quick-card-head"><span class="cb-quick-emoji">🎧</span><div><b>同頻聽歌氛圍</b><small>查看此刻線上同頻聽歌狀態</small></div></div>' +
                            '<button type="button" id="cbQuickLive" class="cb-quick-btn">查看同頻狀態 <span>↗</span></button>' +
                            '<div id="cbQuickLiveSlot" class="cb-quick-slot"></div>' +
            '</div>' +
            '<div class="cb-quick-card">' +
              '<div class="cb-quick-card-head"><span class="cb-quick-emoji">🚪</span><div><b>登出</b><small>登出本裝置</small></div></div>' +
              '<button type="button" id="cbQuickLogout" class="cb-quick-btn">登出 <span>↗</span></button>' +
            '</div>' +
            '<p class="cb-quick-note">全部功能 100% 可達；螢幕邊緣不再有固定浮動按鈕。</p>' +
                      '</div>' +
                      '<div class="cb-quick-footer">' +
                        '<button type="button" id="cbQuickThumbClose" class="cb-quick-thumb-close" aria-label="關閉百寶箱">✕ 關閉百寶箱</button>' +
                      '</div>' +
                    '</div>';
      document.body.appendChild(d);
      d.addEventListener('click', function (e) {
        var panel = d.querySelector('.cb-quick-panel');
        var rect = panel ? panel.getBoundingClientRect() : null;
        var outside = !rect || e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom;
        if (e.target === d || outside) { closeQuickActions(); }
      });
      wireQuickActions();
            refreshUserBadge();
            refreshQuickProfile();
            setTimeout(moveQuickActionFloaters, 0);
      window.addEventListener('load', moveQuickActionFloaters, { once: true });
      return d;
    }

    function cbLockHud(name) {
          if (!name || cbHudLocks[name]) { return; }
          cbHudLocks[name] = true;
          if (window.__cbScrollLock) { window.__cbScrollLock.lock(); }
          else {
            try { document.documentElement.style.overflow = 'hidden'; } catch (e) {}
            try { document.body.style.overflow = 'hidden'; } catch (e) {}
          }
        }
        function cbUnlockHud(name) {
          if (!name || !cbHudLocks[name]) { return; }
          cbHudLocks[name] = false;
          if (window.__cbScrollLock) { window.__cbScrollLock.unlock(); return; }
          if (!Object.keys(cbHudLocks).some(function (k) { return cbHudLocks[k]; })) {
            try { document.documentElement.style.overflow = ''; } catch (e) {}
            try { document.body.style.overflow = ''; } catch (e) {}
          }
        }

    function openQuickActions() {
          var d = document.getElementById(CB_QUICK_ID);
          if (!d) { d = ensureQuickActions(); }
          if (!d) { return; }
          refreshUserBadge();
          refreshQuickProfile();
          cbLockHud('quick');

          // 每次開啟前先清掉舊 inline display / fallback
          d.classList.remove('cb-quick-fallback');
          d.style.display = '';

          if (typeof d.showModal === 'function') {
            if (d.open) {
              // 若上次留下 open=true 但 display:none，這裡把它救回可視
              d.style.display = 'flex';
            } else {
              try { d.showModal(); }
              catch (e) { d.setAttribute('open', ''); d.style.display = 'flex'; }
            }
          } else {
            d.classList.add('cb-quick-fallback');
            d.setAttribute('open', '');
            d.style.display = 'flex';
          }
        }

        function closeQuickActions() {
          cbUnlockHud('quick');
          var d = document.getElementById(CB_QUICK_ID);
          if (!d) { return; }
          if (typeof d.close === 'function' && d.open) {
            try { d.close(); } catch (e) {}
          }
          d.removeAttribute('open');
          d.classList.remove('cb-quick-fallback');
          d.style.display = 'none';
        }

    window.cbLockHud = cbLockHud;
        window.cbUnlockHud = cbUnlockHud;
        window.openQuickActions = openQuickActions;
    window.closeQuickActions = closeQuickActions;

    function ensurePortfolioButton(){
      var port = document.getElementById('addonPortfolioBtn');
      if (!port) {
        port = document.createElement('button');
        port.id = 'addonPortfolioBtn';
        port.type = 'button';
        port.setAttribute('aria-label', '我的名片與百寶箱');
      }
      port.className = 'btn btn-ghost text-xs sm:text-sm ml-2 bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100 cb-portfolio-trigger';
      port.innerHTML = '🎨 我的名片與百寶箱';
      port.onclick = function () { openQuickActions(); };
      var actions = document.getElementById('cbTopbarActions');
      var userArea = document.getElementById('userArea');
      if (actions) {
        if (userArea && userArea.parentNode === actions) actions.insertBefore(port, userArea);
        else if (port.parentNode !== actions) actions.appendChild(port);
      } else {
        var nav = document.querySelector('nav');
        if (nav) {
          if (userArea && userArea.parentNode === nav) nav.insertBefore(port, userArea);
          else if (port.parentNode !== nav) nav.appendChild(port);
        } else if (port.parentNode !== document.body) {
          document.body.appendChild(port);
        }
      }
      port.style.minHeight = '36px';
      port.style.padding = '0 10px';
      port.style.fontSize = '12px';
      port.style.lineHeight = '1.2';
      port.style.cursor = 'pointer';
      port.style.position = 'relative';
      port.style.zIndex = '10';
      port.style.touchAction = 'manipulation';
      port.style.webkitTapHighlightColor = 'transparent';
      port.style.display = 'inline-flex';
      port.style.alignItems = 'center';
      port.style.gap = '6px';
      port.style.flex = '0 0 auto';
    }

  async function enhancePostsOnce(){
    try{
      var resp = await supabaseFetch('forum_posts?order=created_at.desc&limit=50', {method:'GET'});
      var posts = await resp.json();
      if(!posts) return;

      var myId = currentUserId();
      var authorIds = [...new Set(posts.map(function(p){ return p.author_id; }).filter(Boolean))];
      var profilesMap = {};
      if(authorIds.length > 0){
        var profResp = await supabaseFetch('users_profile?id=in.(' + authorIds.join(',') + ')&select=id,nickname,board_avatar_url', {method:'GET'});
        var profs = await profResp.json();
        if(profs && Array.isArray(profs)){
          profs.forEach(function(pr){ profilesMap[pr.id] = pr; });
        }
      }

      posts.forEach(function(p){
        var el = document.getElementById('post-' + p.id);
        if(!el) return;
        if(el.dataset.privacyAvatarDone === '1') return;
        el.dataset.privacyAvatarDone = '1';

        var prof = profilesMap[p.author_id] || {};
        var authorName = prof.nickname || p.author_name || '創作者';
        var boardAvatar = prof.board_avatar_url;

        var avatarEls = el.querySelectorAll('img[alt*="avatar"], .avatar img, img[src*="dicebear"], img[src*="avatar"]');
        avatarEls.forEach(function(img){
          var wrapper = document.createElement('div');
          wrapper.innerHTML = renderAvatarHtml(authorName, boardAvatar, 'w-10 h-10');
          img.parentNode.replaceChild(wrapper.firstChild, img);
        });

        if(p.tool_name && !el.querySelector('.addon-tool-badge')){
          var badge = document.createElement('span');
          badge.className = 'addon-tool-badge chip bg-purple-100 text-purple-700 text-xs px-2 py-0.5 rounded ml-2 inline-block';
          badge.textContent = '🛠️ ' + p.tool_name;
          var titleArea = el.querySelector('h3, .card-title, .font-bold');
          if(titleArea) titleArea.appendChild(badge);
        }

        if(p.external_url && !el.querySelector('.addon-suno-box')){
          var footer = document.createElement('div');
          footer.className = 'addon-suno-box mt-3 pt-2 border-t border-slate-100';
          var sku = /suno|udio/i.test(p.external_url);
          var txt = sku ? '🎵 點此開啟 Suno / Udio 聆聽 AI 原創音樂 ↗' : '🔗 開啟體驗 AI 作品 / 專案 ↗';
          var btnClass = sku ? 'bg-purple-600 hover:bg-purple-700 text-white' : 'bg-blue-600 hover:bg-blue-700 text-white';
          footer.innerHTML = '<a href="' + esc(p.external_url) + '" target="_blank" rel="noopener" class="inline-block px-4 py-2 rounded-xl text-xs font-bold shadow-md transition-all ' + btnClass + '">' + txt + '</a>';
          el.appendChild(footer);
        }

        if(myId && p.author_id === myId && !el.querySelector('.addon-del-btn')){
          var del = document.createElement('button');
          del.className = 'addon-del-btn absolute top-3 right-3 text-red-500 hover:text-red-700 text-xs font-bold bg-red-50 px-2 py-1 rounded border border-red-200';
          del.textContent = '🗑️ 刪除';
          del.addEventListener('click', async function(e){
            e.stopPropagation();
            if(!confirm('確定刪除此篇貼文嗎？')) return;
            try{
              await supabaseFetch('forum_posts?id=eq.' + p.id, {method:'DELETE'});
              el.remove();
              showToast('✅ 已成功刪除貼文');
            } catch(err){
              alert('刪除失敗：' + err.message);
            }
          });
          el.style.position = 'relative';
          el.appendChild(del);
        }
      });
    } catch(e){
      console.log('enhance avatar err:', e);
    }
  }

  document.addEventListener('DOMContentLoaded', function() {
      console.log('Circle Board Addon v10 (Suno-level exhibition + smart player) loaded.');
      ensureQuickActions();
      ensurePortfolioModal();
      ensurePortfolioButton();

    /* 只執行一次；後續由 #postList 變化觸發（300ms debounce），不啟動 4 秒 polling */
    setTimeout(enhancePostsOnce, 1000);
    var list = document.getElementById('postList');
    if(list){
      var t = null;
      new MutationObserver(function(){
        if(t) clearTimeout(t);
        t = setTimeout(function(){ t = null; enhancePostsOnce(); }, 300);
      }).observe(list, { childList: true, subtree: true });
    }

    var urlParams = new URLSearchParams(window.location.search);
    var creatorUid = urlParams.get('creator');
    if(creatorUid){
      setTimeout(function(){ openCreatorPortfolio(creatorUid); }, 800);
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
        let card = parent.closest('.card, [id^="post-"], article, div');
        if(card && card.dataset.mapsBtnDone === '1') return;
        if(card) card.dataset.mapsBtnDone = '1';

        let text = node.nodeValue;
        const urlRegex = /(https?:\/\/(?:www\.)?google\.com\/maps[^\s<"]+)/g;
        if(urlRegex.test(text)){
          const span = document.createElement('span');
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

  document.addEventListener('DOMContentLoaded', function(){
    setTimeout(enhanceGoogleMapsLinks, 800);
    setTimeout(enhanceGoogleMapsLinks, 2000);
    setTimeout(enhanceGoogleMapsLinks, 4500);
    setInterval(enhanceGoogleMapsLinks, 5000);
  });
})();
