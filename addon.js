// ===== addon.js v8 - Suno級3欄展覽館 + 四合一智慧播放器 + 零背景空轉 ----
(function(){
  'use strict';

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
        if(sid) {
          var steps = sunoCdnSteps(sid);
          return { src: steps[0], kind: 'audio', uuid: sid, steps: steps, isSuno: true };
        }
        if(sunoShortId(p.external_url)) return { src: '', kind: 'audio', needsResolve: true, isSuno: true };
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
      if(placeholder && th.needsResolve){
        el.dataset.sunoResolve = '1';
        resolveSunoShortCover(p.external_url, function(parsed){
          if(!parsed || (!parsed.uuid && !parsed.cover)) return;
          replacePlaceholderWithCover(placeholder, parsed, p);
        });
      }
      el.title = '點擊預覽';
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
        + '#addonPortfolioModal{display:none;}'
        + '#addonPortfolioModal.flex{display:flex;flex-direction:column;}'
        + '.addon-folio-topbar{width:100%;flex:0 0 auto;}'
        + '.addon-hero-info{flex:1 1 260px;min-width:0;}'
        + '.addon-hero-stats{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;}'
        + '.addon-hero-publish{cursor:pointer;border:0;border-radius:999px;padding:12px 20px;font-size:.9rem;font-weight:900;color:#0b0c10;background:linear-gradient(135deg,#ffffff,#e5e7eb);box-shadow:0 8px 22px rgba(0,0,0,.35);white-space:nowrap;}'
        + '.addon-hero-publish:hover{filter:brightness(.96);}'
        + '.addon-hero-publish.hidden{display:none;}';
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
        <div class="addon-folio-topbar"><div class="addon-folio-inner">
          <button id="addonCloseModalBtn" class="addon-folio-back" type="button">← 返回討論牆</button>
          <div class="addon-folio-t">🎨 我的作品集名片<small>AI 藝術、音樂影音與網站作品展覽館</small></div>
          <div class="ml-auto flex items-center gap-2">
            <button id="addonSettingsToggle" class="addon-folio-settings hidden" type="button">⚙️ 名片設定</button>
          </div>
        </div></div>
        <div class="addon-folio-inner pb-16">
          <div class="addon-folio-hero">
            <div id="addonAuthorAvatarContainer"></div>
            <div class="addon-hero-info min-w-0">
              <h3 id="addonAuthorName">創作者藝術展覽館</h3>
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
          <button id="addonCopyLinkBtn" class="btn btn-primary w-full py-3 font-medium shadow-lg">🔗 複製我的創作者展覽館網址分享</button>
        </div>
        <div id="addonMiniPlayer" class="fixed bottom-0 left-0 right-0 z-[100000] hidden p-3 bg-black/85 backdrop-blur border-t border-white/10"></div>
      `;
      document.body.appendChild(modal);

      modal.addEventListener('click', function(e){
        if(e.target.id === 'addonCloseModalBtn'){ window.closeCreatorPortfolio(); }
      });
    }
  }

  async function openCreatorPortfolio(uid){
    ensurePortfolioModal();
    var modal = document.getElementById('addonPortfolioModal');
    modal.classList.remove('hidden');
    modal.classList.add('flex', 'flex-col');
    modal.scrollTop = 0;
    try { document.body.style.overflow = 'hidden'; } catch(e){}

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

      if(isOwner){
        avatarConfigArea.classList.remove('hidden');
        avatarConfigArea.innerHTML =
          '<div class="p-3 rounded-xl border border-purple-400/30 bg-purple-500/10 backdrop-blur">' +
            '<p class="text-xs font-bold text-purple-200 mb-2">🖼️ 佈告欄專用公開頭像隱私設定（僅本人可見）</p>' +
            '<div class="flex gap-2">' +
              '<input type="text" id="addonAvatarInput" placeholder="輸入圖片網址 (留空則使用漸層首字母)" value="' + esc(boardAvatarUrl || '') + '" class="input input-bordered input-sm flex-1 text-xs bg-black/40 text-white border-white/15" />' +
              '<button id="addonSaveAvatarBtn" class="btn btn-sm btn-primary text-xs">儲存頭像</button>' +
            '</div>' +
          '</div>';
        document.getElementById('addonSaveAvatarBtn').addEventListener('click', async function(){
          var newUrl = document.getElementById('addonAvatarInput').value.trim();
          try {
            await supabaseFetch('users_profile?id=eq.' + uid, {
              method: 'PATCH',
              body: JSON.stringify({ board_avatar_url: newUrl || null })
            });
            showToast('✅ 佈告欄公開頭像更新成功！');
            openCreatorPortfolio(uid);
          } catch(err){
            alert('更新失敗：' + err.message);
          }
        });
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

  window.closeCreatorPortfolio = function(){
    var modal = document.getElementById('addonPortfolioModal');
    if(modal){ modal.classList.add('hidden'); modal.classList.remove('flex'); modal.scrollTop = 0; }
    closeInlinePlayer();
    try { document.body.style.overflow = ''; } catch(e){}
  };

  function ensurePortfolioButton(){
    if(document.getElementById('addonPortfolioBtn')) return;
    var logoutBtn = Array.from(document.querySelectorAll('button')).find(function(b){ return b.textContent.indexOf('登出') !== -1 || b.textContent.indexOf('Logout') !== -1; });
    var port = document.createElement('button');
    port.id = 'addonPortfolioBtn';
    port.className = 'btn btn-ghost text-xs sm:text-sm ml-2 bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100';
    port.innerHTML = '🎨 我的作品集名片';
    port.onclick = function(){ openCreatorPortfolio(currentUserId()); };
    if(logoutBtn && logoutBtn.parentNode){
      logoutBtn.parentNode.insertBefore(port, logoutBtn);
    } else {
      var nav = document.querySelector('nav') || document.body;
      nav.appendChild(port);
    }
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

  document.addEventListener('DOMContentLoaded', function(){
    console.log('Circle Board Addon v8 (Suno-level exhibition + smart player) loaded.');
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
