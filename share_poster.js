/* ==========================================================================
   share_poster.js — Circle Board 限動海報／同頻分享（獨立外掛、水密隔艙）
   --------------------------------------------------------------------------
   • 純前端 Canvas 1080×1920，0.1 秒級本機生成
   • 支持「我的作品集名片」「指南／靈魂測驗」等情境
   • URLSearchParams: ?circle=CODE&src=poster，零後端、零 DB 寫入
   • 任何失敗只影響海報外掛，不影響全站核心
   ========================================================================== */
(function () {
  'use strict';

  var VERSION = '20270102_1';
      var W = 1080;
      var H = 1920;
      var DEFAULT_CIRCLE = 'NIGHT_OWL';
      var SITE_URL = 'https://taichung-ai-dev.github.io/circle-board/';
      var STYLE_ID = 'cbPosterStyle';
      var modal = null;
      var currentCanvas = null;
      var currentOptions = null;
      var currentShareUrl = '';
      var regenTimer = null;
      var quizScanTimer = null;
    var posterRafId = null;
        var IMAGE_LOAD_TIMEOUT = 4500;
    var QR_FRAME_SIZE = 156;

    // 轉換後封面網址 -> 已載入完成的 HTMLImageElement；拖動色相時直接重用，避免閃回預設音符。
    window.__cbPosterImgCache = window.__cbPosterImgCache || {};
    var posterImageLoading = window.__cbPosterImgLoading = window.__cbPosterImgLoading || {};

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

    /* ---------- 小工具 ---------- */
  function qs(name) {
    try {
      if (window.URLSearchParams) return new URLSearchParams(location.search).get(name);
    } catch (e) {}
    var m = location.search.match(new RegExp('[?&]' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '=([^&#]*)'));
    return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : '';
  }

  function isHomePage() {
    var p = location.pathname || '/';
    if (p === '/' || /\/index\.html?$/i.test(p)) return true;
    if (p.length > 1 && p.endsWith('/')) {
      return !/\/(posts|pages|guide|guides)\//i.test(p);
    }
    return false;
  }

  function ci() {
    return window.CIRCLES_CONFIG || {};
  }

  function circleInfo(code) {
    if (code && typeof code === 'object' && code.code) return code;
    code = String(code || '').trim().toUpperCase();
    var cfg = ci();
    if (cfg[code] && cfg[code].code) return cfg[code];
    if (code === DEFAULT_CIRCLE) {
      return { code: DEFAULT_CIRCLE, name: '夜貓生活', emoji: '🌙', category: 'LIFE', color: '#a855f7' };
    }
    return { code: code || DEFAULT_CIRCLE, name: '生活圈', emoji: '✨', category: 'LIFE', color: '#a855f7' };
  }

  function codeFromLabel(text) {
    var t = String(text || '');
    var cfg = ci();
    for (var k in cfg) {
      if (!Object.prototype.hasOwnProperty.call(cfg, k)) continue;
      var c = cfg[k];
      if (c && c.name && t.indexOf(c.name) !== -1) return c.code;
    }
    if (t.indexOf('夜貓') !== -1) return 'NIGHT_OWL';
    if (t.indexOf('街拍') !== -1 || t.indexOf('攝影') !== -1) return 'LIFE_PHOTO';
    return '';
  }

  function urlCircle() {
    return qs('circle') || qs('c') || '';
  }

  function defaultCircle() {
    var q = urlCircle() || (window.__sqResult && window.__sqResult.code) || '';
    return circleInfo(q || DEFAULT_CIRCLE);
  }

  /* ---------- 36 圈層專屬調色盤（黃金角 137.508°） ---------- */
  var ACTIVE_CIRCLE_CODES = null;

  function getActiveCircleCodes() {
    if (ACTIVE_CIRCLE_CODES) return ACTIVE_CIRCLE_CODES;
    try {
      var cfg = ci();
      var codes = [];
      // 9 組 × 4 顆 = 36 個主顯示圈層；與 getActiveCodes 可能多出的保留/補充圈層分離。
      if (cfg && typeof cfg.getDisplayGroups === 'function') {
        cfg.getDisplayGroups().forEach(function (group) {
          (group.circles || []).forEach(function (code) {
            if (codes.indexOf(code) === -1) codes.push(String(code));
          });
        });
      }
      if (codes.length !== 36) {
        codes = [];
        if (cfg && typeof cfg.getActiveCodes === 'function') {
          codes = cfg.getActiveCodes().map(String);
        }
        if (codes.length > 36) codes = codes.slice(0, 36);
      }
      ACTIVE_CIRCLE_CODES = codes;
      return ACTIVE_CIRCLE_CODES;
    } catch (e) {
      ACTIVE_CIRCLE_CODES = [];
      return ACTIVE_CIRCLE_CODES;
    }
  }

  function hslToRgb(h, s, l) {
    h = ((Number(h) % 360) + 360) % 360;
    s = Math.max(0, Math.min(100, Number(s) || 0)) / 100;
    l = Math.max(0, Math.min(100, Number(l) || 0)) / 100;
    var c = (1 - Math.abs(2 * l - 1)) * s;
    var x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    var m = l - c / 2;
    var r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    return [
      Math.round((r + m) * 255),
      Math.round((g + m) * 255),
      Math.round((b + m) * 255)
    ];
  }

  function hslToHex(h, s, l) {
    var rgb = hslToRgb(h, s, l);
    return '#' + rgb.map(function (v) {
      return v.toString(16).padStart(2, '0');
    }).join('');
  }

  function hsla(h, s, l, a) {
    var rgb = hslToRgb(h, s, l);
    return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + a + ')';
  }

  function getCirclePalette(circleCode, index, hueOffset) {
    var code = String(circleCode || DEFAULT_CIRCLE).toUpperCase();
    var codes = getActiveCircleCodes();
    var codeIndex = codes.indexOf(code);
    var idx = codeIndex >= 0 ? codeIndex : (typeof index === 'number' && index >= 0 ? index : 0);
    var base = (idx * 137.508) % 360;
    var hue = (base + (Number(hueOffset) || 0)) % 360;
    if (hue < 0) hue += 360;
    var warm = hue < 55 || hue >= 320;
    var cool = hue > 160 && hue < 260;
    var sat = warm ? 76 : (cool ? 66 : 70);
    var light = warm ? 13 : (cool ? 11 : 12);
    var bgHue = (hue + ((idx % 7) - 3) * 0.8) % 360;
    if (bgHue < 0) bgHue += 360;
    var bgSat = 44 + (idx % 3) * 3;
    var bgLight = 5 + (idx % 3) * 1.1;
    return {
      code: code,
      index: idx,
      hue: hue,
      bgTop: hslToHex(bgHue, bgSat, bgLight),
      bgBottom: hslToHex((bgHue + 18) % 360, 58 + (idx % 2) * 4, 15 + (idx % 2) * 1.5),
      accent: hslToHex(hue, 88, 64),
      accentSecondary: hslToHex((hue + 38) % 360, 84, 62),
      glowPrimary: hsla(hue, 92, 62, 0.38),
      glowSecondary: hsla((hue + 42) % 360, 88, 64, 0.24),
      border: hsla(hue, 80, 72, 0.38),
      chipBg: hsla(hue, 80, 60, 0.16),
      chipBorder: hsla(hue, 85, 72, 0.55),
      text: '#f8fafc',
      muted: '#cbd5e1'
    };
  }

  function pageContext() {
    var h1 = document.querySelector('h1');
    var title = h1 ? h1.textContent.trim() : (document.title || 'Circle Board 指南');
    title = String(title).replace(/\s*[-|·].*$/, '').trim().slice(0, 120) || 'Circle Board 指南';
    var meta = document.querySelector('meta[name="description"]') ||
              document.querySelector('meta[property="og:description"]');
    var subtitle = meta ? meta.content.trim() : '用 Circle Board 探索你的同頻生活圈';
    subtitle = String(subtitle).slice(0, 240);
    return { circle: defaultCircle(), title: title, subtitle: subtitle };
  }

  function getPortfolioWorks() {
    try {
      var grid = document.getElementById('addonPortfolioGrid');
      if(!grid) return [];
      var cards = grid.querySelectorAll('.addon-card');
      var out = [];
      for (var i = 0; i < cards.length && out.length < 100; i++) {
        var card = cards[i];
        var title = card.getAttribute('data-work-title') || '';
        var category = card.getAttribute('data-work-category') || '';
        var excerpt = card.getAttribute('data-work-excerpt') || '';
        var link = String(card.getAttribute('data-work-link') || '');
        var dataSunoUuid = String(card.getAttribute('data-suno-uuid') || '');
        var sunoUuid = dataSunoUuid;
        if (!sunoUuid) {
          var sunoMatch = link.match(/\/song\/([A-Za-z0-9]+)/);
          if (sunoMatch) sunoUuid = sunoMatch[1];
        }
        if (!title) {
          var titleEl = card.querySelector('h4');
          title = titleEl ? titleEl.textContent.trim() : '';
        }
        if (!category) {
          var badgeEl = card.querySelector('.addon-card span');
          category = badgeEl ? badgeEl.textContent.trim() : '✨ 作品';
        }
        var domImg = card.querySelector('img.addon-thumb-img') || card.querySelector('img');
        var domSrc = '';
        if (domImg && domImg.complete && domImg.naturalWidth > 0) {
          domSrc = domImg.currentSrc || domImg.getAttribute('src') || domImg.src || '';
        }
        var dataSrc = String(card.getAttribute('data-work-image') || '').slice(0, 2048);
        var sunoFallback = sunoUuid ? 'https://cdn2.suno.ai/image_large_' + sunoUuid + '.jpeg' : '';
        if (title) out.push({
          title: title,
          category: category,
          excerpt: excerpt,
          image: String(domSrc || dataSrc || sunoFallback).slice(0, 2048),
          sunoUuid: sunoUuid || '',
          isSuno: !!sunoUuid
        });
      }
      return out;
    } catch (e) {
      console.warn('[share_poster] portfolio works read failed:', e);
      return [];
    }
  }

  function creatorQuote() {
    var uid = String(window.__addonCreatorUid || '');
    var quote = '';
    if (uid) {
      try { quote = localStorage.getItem('cb_creator_quote_' + uid) || ''; } catch (e) {}
    }
    if (!quote && window.__addonCreatorQuote) quote = String(window.__addonCreatorQuote);
    return String(quote || '').trim();
  }

  function portfolioContext() {
    var circleEl = document.getElementById('addonAuthorCircle');
    var nameEl = document.getElementById('addonAuthorName');
    var label = circleEl ? circleEl.textContent || '' : '';
    var code = codeFromLabel(label) || urlCircle() || (window.__sqResult && window.__sqResult.code) || DEFAULT_CIRCLE;
    var name = nameEl ? nameEl.textContent || '' : '';
    var works = getPortfolioWorks();
    var creatorName = String(name).replace(/\s*的 AI 藝術與應用展覽館\s*$/i, '').trim() || '創作者';
    return {
      circle: circleInfo(code),
      mode: 'portfolio',
      creatorName: creatorName,
      works: works,
      title: creatorName + ' 的作品集',
      subtitle: creatorQuote() || '在同頻的生活圈裡，遇見懂你作品的人'
    };
  }

  function toast(msg) {
    try {
      var old = document.getElementById('cbPosterToast');
      if (old) old.remove();
      var t = document.createElement('div');
      t.id = 'cbPosterToast';
      t.textContent = msg;
      t.setAttribute('role', 'status');
      t.style.cssText = 'position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:300000;'
        + 'max-width:min(92vw,560px);padding:12px 18px;border-radius:999px;background:#111827;'
        + 'border:1px solid rgba(168,85,247,.55);color:#f5f3ff;font:800 14px/1.4 system-ui,sans-serif;'
        + 'box-shadow:0 12px 34px rgba(0,0,0,.5);text-align:center;';
      document.body.appendChild(t);
      setTimeout(function () { if (t.parentNode) t.remove(); }, 3200);
    } catch (e) {}
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () {
        return legacyCopy(text);
      });
    }
    return Promise.resolve(legacyCopy(text));
  }

  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }

  function buildShareUrl(code) {
    try {
      var u = new URL(location.href);
      u.search = '';
      u.hash = '';
      u.searchParams.set('circle', code);
      u.searchParams.set('src', 'poster');
      if (currentOptions && currentOptions.creatorName) {
        u.searchParams.set('portfolio', currentOptions.creatorName);
      }
      return u.toString();
    } catch (e) {
      var fallback = SITE_URL + '?circle=' + encodeURIComponent(code) + '&src=poster';
      if (currentOptions && currentOptions.creatorName) {
        fallback += '&portfolio=' + encodeURIComponent(currentOptions.creatorName);
      }
      return fallback;
    }
  }

  /* ---------- Canvas 1080×1920 ---------- */
  function roundRect(ctx, x, y, w, h, r) {
    var radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    if (ctx.roundRect) { ctx.roundRect(x, y, w, h, radius); return; }
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function wrapLines(ctx, text, maxWidth) {
    var paragraphs = String(text || '').split('\n');
    var lines = [];
    paragraphs.forEach(function (para) {
      var words = para.split(' ');
      var line = '';
      words.forEach(function (word) {
        var test = line ? line + ' ' + word : word;
        if (ctx.measureText(test).width <= maxWidth) { line = test; return; }
        if (line) { lines.push(line); line = ''; }
        if (ctx.measureText(word).width > maxWidth) {
          var chars = word.split('');
          var chunk = '';
          chars.forEach(function (ch) {
            var t = chunk + ch;
            if (chunk && ctx.measureText(t).width > maxWidth) { lines.push(chunk); chunk = ch; }
            else chunk = t;
          });
          line = chunk;
        } else {
          line = word;
        }
      });
      if (line) lines.push(line);
    });
    return lines.length ? lines : [''];
  }

  function trimToWidth(ctx, text, maxWidth) {
      var t = String(text || '');
      if (ctx.measureText(t).width <= maxWidth) return t;
      while (t.length > 1 && ctx.measureText(t + '…').width > maxWidth) t = t.slice(0, -1);
      return t + '…';
    }

    function fitTitleLines(ctx, text) {
      var sizes = [72, 64, 56, 48, 44, 40, 36, 32];
      for (var i = 0; i < sizes.length; i++) {
        ctx.font = '900 ' + sizes[i] + 'px "PingFang TC","Microsoft JhengHei","Noto Sans TC",system-ui,sans-serif';
        var lines = wrapLines(ctx, text, 800);
        if (lines.length <= 4) return { lines: lines, size: sizes[i] };
      }
      ctx.font = '900 32px "PingFang TC","Microsoft JhengHei","Noto Sans TC",system-ui,sans-serif';
      return { lines: wrapLines(ctx, text, 800), size: 32 };
    }

    function fitUrlLines(ctx, text, maxWidth, maxLines) {
      var parts = String(text || '').split(/(?=[/?])/);
      var lines = [], line = '';
      parts.forEach(function (part) {
        var test = line ? line + part : part;
        if (ctx.measureText(test).width <= maxWidth) { line = test; return; }
        if (line) { lines.push(line); line = ''; }
        if (ctx.measureText(part).width <= maxWidth) { line = part; return; }
        var chars = part.split('');
        var chunk = '';
        chars.forEach(function (ch) {
          var t = chunk + ch;
          if (chunk && ctx.measureText(t).width > maxWidth) { lines.push(chunk); chunk = ch; }
          else chunk = t;
        });
        line = chunk;
      });
      if (line) lines.push(line);
      if (lines.length > maxLines) {
        var first = lines[0] || '';
        var rest = lines.slice(1).join('');
        lines = [first, trimToWidth(ctx, rest, maxWidth) + '…'];
      }
      return lines.length ? lines : [''];
    }

  function workIcon(category) {
    var c = String(category || '').toLowerCase();
    if (c.indexOf('suno') !== -1 || c.indexOf('音樂') !== -1 || c.indexOf('🎵') !== -1) return '🎵';
    if (c.indexOf('ai') !== -1 || c.indexOf('創作') !== -1 || c.indexOf('🎨') !== -1) return '🎨';
    if (c.indexOf('video') !== -1 || c.indexOf('youtube') !== -1 || c.indexOf('🎬') !== -1) return '🎬';
    if (c.indexOf('tool') !== -1 || c.indexOf('工具') !== -1 || c.indexOf('🛠️') !== -1) return '🛠️';
    if (c.indexOf('image') !== -1 || c.indexOf('畫') !== -1 || c.indexOf('🖼️') !== -1) return '🖼️';
    if (c.indexOf('app') !== -1 || c.indexOf('網站') !== -1 || c.indexOf('📱') !== -1) return '📱';
    return '✨';
  }

  function posterCoverProxyUrl(src) {
      if (!src) return '';
      var s = String(src);
      if (s.indexOf('data:') === 0) return s;
      if (s.indexOf('http') !== 0) {
        try { s = new URL(s, location.href).toString(); } catch (e) { return ''; }
      }
      if (s.indexOf('http') !== 0) return '';
      return 'https://wsrv.nl/?url=' + encodeURIComponent(s) + '&w=240&h=240&fit=cover&output=png';
    }

    function isUsableImage(img) {
      return !!(img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0);
    }

    function drawCoverImage(ctx, img, x, y, size) {
        if (!isUsableImage(img)) return;
        try {
          ctx.save();
                    ctx.globalAlpha = 1;
                    roundRect(ctx, x, y, size, size, 30);
          ctx.clip();
        var scale = Math.max(size / img.width, size / img.height);
        var dw = img.width * scale;
        var dh = img.height * scale;
        ctx.drawImage(img, x + (size - dw) / 2, y + (size - dh) / 2, dw, dh);
        ctx.restore();
        ctx.save();
        roundRect(ctx, x, y, size, size, 30);
        ctx.strokeStyle = 'rgba(255,255,255,.42)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      } catch (e) {}
    }

    function getCachedCoverImage(work) {
      if (!work || !work.image) return null;
      var proxy = posterCoverProxyUrl(work.image);
      if (!proxy) return null;
      var img = window.__cbPosterImgCache[proxy];
      return isUsableImage(img) ? img : null;
    }

    function qrProxyUrl(shareUrl) {
      if (!shareUrl) return '';
      var qr = 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=4&data=' + encodeURIComponent(shareUrl);
      return 'https://wsrv.nl/?url=' + encodeURIComponent(qr) + '&output=png';
    }

    function loadQrImage(shareUrl, cb) {
      if (!shareUrl) { if (cb) cb(null); return; }
      var key = qrProxyUrl(shareUrl);
      if (!key) { if (cb) cb(null); return; }
      var cached = window.__cbPosterImgCache[key];
      if (isUsableImage(cached)) { if (cb) cb(cached); return; }
      if (posterImageLoading[key]) return;
      posterImageLoading[key] = true;
      var img = new Image();
      img.crossOrigin = 'anonymous';
      var settled = false;
      var timer = setTimeout(function () {
        if (settled) return;
        settled = true;
        delete posterImageLoading[key];
        if (cb) cb(null);
      }, IMAGE_LOAD_TIMEOUT);
      img.onload = function () {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        delete posterImageLoading[key];
        window.__cbPosterImgCache[key] = img;
        if (cb) cb(img);
        posterRequestRedraw();
      };
      img.onerror = function () {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        delete posterImageLoading[key];
        if (cb) cb(null);
      };
      img.src = key;
    }

    function drawQrBlock(ctx, shareUrl, x, y, size) {
      try {
        roundRect(ctx, x, y, size, size, 24);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = 'rgba(15,23,42,.22)';
        ctx.lineWidth = 2;
        ctx.stroke();

        var key = qrProxyUrl(shareUrl);
        var img = key ? window.__cbPosterImgCache[key] : null;
        if (isUsableImage(img)) {
          ctx.drawImage(img, x + 10, y + 10, size - 20, size - 20);
          return;
        }

        ctx.fillStyle = '#0f172a';
        ctx.font = '900 28px system-ui,sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('QR', x + size / 2, y + size / 2 + 8);
        if (shareUrl) loadQrImage(shareUrl, function (loaded) {
          if (loaded) posterRequestRedraw();
        });
      } catch (e) {}
    }

    function posterRequestRedraw() {
          if (!currentOptions) return;
          if (posterRafId !== null) return;
          if (typeof requestAnimationFrame === 'function') {
            posterRafId = requestAnimationFrame(function () {
              posterRafId = null;
              regenPoster();
            });
          } else {
            posterRafId = setTimeout(function () {
              posterRafId = null;
              regenPoster();
            }, 60);
          }
        }

  function canvasDataURL(canvas) {
    try {
      return canvas.toDataURL('image/png');
    } catch (e) {
      console.warn('[share_poster] canvas export blocked (tainted?):', e);
      return '';
    }
  }

  function renderPoster() {
      posterRequestRedraw();
    }

    function loadWorkImage(ctx, work, x, y, size, palette) {
      if (!work || !work.image) return;
      var proxy = posterCoverProxyUrl(work.image);
      if (!proxy) return;

      var cached = window.__cbPosterImgCache[proxy];
      if (isUsableImage(cached)) {
        drawCoverImage(ctx, cached, x, y, size);
        return;
      }
      if (posterImageLoading[proxy]) return;

      posterImageLoading[proxy] = true;
      var img = new Image();
      img.crossOrigin = 'anonymous';
      var settled = false;
      var timer = setTimeout(function () {
        if (settled) return;
        settled = true;
        delete posterImageLoading[proxy];
      }, IMAGE_LOAD_TIMEOUT);

      img.onload = function () {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        delete posterImageLoading[proxy];
        window.__cbPosterImgCache[proxy] = img;
        try { drawCoverImage(ctx, img, x, y, size); } catch (e) {}
        posterRequestRedraw();
      };
      img.onerror = function () {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        delete posterImageLoading[proxy];
      };
      img.src = proxy;
    }

    function drawWorkCover(ctx, work, x, y, size, palette, index) {
      var grad = ctx.createLinearGradient(x, y, x + size, y + size);
      grad.addColorStop(0, palette.accent);
      grad.addColorStop(0.55, palette.accentSecondary);
      grad.addColorStop(1, palette.bgBottom);
      ctx.save();
      roundRect(ctx, x, y, size, size, 30);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.globalAlpha = 0.24;
      ctx.fillStyle = palette.accent;
      ctx.beginPath();
      ctx.arc(x + size * 0.74, y + size * 0.26, size * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.22;
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 3;
      roundRect(ctx, x, y, size, size, 30);
      ctx.stroke();
      ctx.globalAlpha = 1;

      var cachedCover = getCachedCoverImage(work);
            if (cachedCover) {
              drawCoverImage(ctx, cachedCover, x, y, size);
              ctx.restore();
              return;
            }

            if (work.image) {
              /* 有圖但尚未進快取時，用穩定 COVER 占位，避免拖動色相時閃回 🎵。 */
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillStyle = 'rgba(255,255,255,.78)';
              ctx.font = '900 34px system-ui,sans-serif';
              ctx.fillText('COVER', x + size / 2, y + size / 2 + 6);
            } else {
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.font = '900 88px system-ui,sans-serif';
              ctx.fillText(workIcon(work.category), x + size / 2, y + size / 2 + 6);
            }
            ctx.restore();

            loadWorkImage(ctx, work, x, y, size, palette);
          }

  function drawWorkCard(ctx, work, x, y, w, h, palette, index) {
    ctx.save();
    roundRect(ctx, x, y, w, h, 24);
    ctx.fillStyle = 'rgba(255,255,255,.055)';
    ctx.fill();
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    var coverSize = 168;
    var coverX = x + 24;
    var coverY = y + (h - coverSize) / 2;
    drawWorkCover(ctx, work, coverX, coverY, coverSize, palette, index);

    var textX = coverX + coverSize + 24;
    var textW = w - (textX - x) - 24;
    var category = String(work.category || '✨ 作品');
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = '900 30px system-ui,sans-serif';
    var catW = Math.min(textW, 132 + ctx.measureText(category).width);
    roundRect(ctx, textX, y + 24, catW, 42, 21);
    ctx.fillStyle = palette.chipBg;
    ctx.fill();
    ctx.strokeStyle = palette.chipBorder;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = palette.accent;
    ctx.fillText(category, textX + 16, y + 55);

    var titleSize = h >= 320 ? 52 : 48;
    ctx.font = '900 ' + titleSize + 'px "PingFang TC","Microsoft JhengHei","Noto Sans TC",system-ui,sans-serif';
    var lines = wrapLines(ctx, work.title || '無題', textW);
    if (lines.length > 2) {
      lines = lines.slice(0, 2);
      lines[1] = trimToWidth(ctx, lines[1], textW);
    }
    var ty = y + (h >= 320 ? 122 : 104);
    ctx.fillStyle = '#f8fafc';
    lines.forEach(function (line, idx) {
      ctx.fillText(line, textX, ty + idx * (titleSize + 12));
    });
    ctx.restore();
  }

  function renderCirclePoster(options) {
    try {
      options = options || {};
      var probe = document.createElement('canvas');
      if (!probe.getContext) throw new Error('canvas unsupported');
      var canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      var ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('2d context unsupported');

      var circle = circleInfo(options.circle || options.circleCode);
      var title = String(options.title || '我的 Circle Board 作品集').trim() || '我的 Circle Board 作品集';
      var subtitleRaw = String(options.subtitle || '').trim();
      var subtitleTouched = !!options.subtitleTouched;
      var siteUrl = String(options.siteUrl || SITE_URL);
      var allWorks = Array.isArray(options.works) ? options.works : [];
      var selectedIndexes = Array.isArray(options.selectedWorkIndexes) ? options.selectedWorkIndexes.slice(0, 3) : [0, 1, 2];
      var works = selectedIndexes.map(function (i) { return allWorks[i]; }).filter(Boolean).slice(0, 3);
      var totalWorks = allWorks.length;
      var creatorName = String(options.creatorName || '').trim();
      var isPortfolio = options.mode === 'portfolio' && allWorks.length > 0;
      var subtitle = subtitleRaw || (isPortfolio ? '在同頻的生活圈裡，遇見懂你作品的人' : '用一張海報，分享你的生活圈與創作');
      var subText = subtitleTouched ? subtitleRaw : subtitle;
      var palette = getCirclePalette(circle.code, getActiveCircleCodes().indexOf(circle.code), options.hueOffset);

      /* 該圈層專屬暗夜漸層 */
      var bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, palette.bgTop);
      bg.addColorStop(0.52, palette.bgBottom);
      bg.addColorStop(1, palette.bgTop);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      /* 左上主光暈 */
      var glowPrimary = ctx.createRadialGradient(180, 220, 20, 180, 220, 920);
      glowPrimary.addColorStop(0, palette.glowPrimary);
      glowPrimary.addColorStop(0.45, 'rgba(0,0,0,0)');
      ctx.fillStyle = glowPrimary;
      ctx.fillRect(0, 0, W, H);

      /* 右下第二光暈 */
      var glowSecondary = ctx.createRadialGradient(920, 1500, 40, 920, 1500, 860);
      glowSecondary.addColorStop(0, palette.glowSecondary);
      glowSecondary.addColorStop(0.5, 'rgba(0,0,0,0)');
      ctx.fillStyle = glowSecondary;
      ctx.fillRect(0, 0, W, H);

      /* 同心圓發光幾何裝飾 */
      ctx.save();
      ctx.translate(820, 510);
      var colors = [palette.glowPrimary, palette.glowSecondary, palette.accentSecondary];
      for (var i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.arc(0, 0, 120 + i * 78, 0, Math.PI * 2);
        ctx.strokeStyle = colors[i % colors.length];
        ctx.lineWidth = i % 3 === 0 ? 3 : 1.5;
        ctx.stroke();
      }
      for (var a = 0; a < 12; a++) {
        var ang = a * Math.PI / 6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * 170, Math.sin(ang) * 170);
        ctx.lineTo(Math.cos(ang) * 760, Math.sin(ang) * 760);
        ctx.strokeStyle = 'rgba(148,163,184,.06)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.restore();

      /* 品牌標誌 */
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#f8fafc';
      ctx.font = '900 44px "PingFang TC","Microsoft JhengHei","Noto Sans TC",system-ui,sans-serif';
      ctx.fillText('Circle Board', 110, 240);
            ctx.fillStyle = palette.accentSecondary;
            ctx.font = '800 22px "PingFang TC","Microsoft JhengHei",system-ui,sans-serif';
            ctx.fillText('圈圈板 · 生活圈與創作', 114, 275);

            /* 右上縮寫徽章（topSafeY >= 190） */
            ctx.save();
            ctx.fillStyle = palette.chipBg;
            roundRect(ctx, 900, 200, 140, 54, 27);
            ctx.fill();
            ctx.strokeStyle = palette.chipBorder;
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.fillStyle = palette.accent;
            ctx.font = '900 24px system-ui,sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('1080 × 1920', 970, 236);
      ctx.restore();

      /* 內容卡：topSafeY >= 190，bottomSafeY <= 1700 */
            var panelH = isPortfolio ? 1180 : 690;
            ctx.fillStyle = 'rgba(7,11,18,.62)';
            roundRect(ctx, 100, 300, 880, panelH, 30);
            ctx.fill();
            ctx.strokeStyle = palette.border;
            ctx.lineWidth = 1.5;
            ctx.stroke();

            /* 圈層 chip */
            var chipText = circle.emoji + ' ' + circle.name;
            ctx.font = '800 28px "PingFang TC","Microsoft JhengHei",system-ui,sans-serif';
            var chipW = Math.min(800, 150 + ctx.measureText(chipText).width);
            ctx.fillStyle = palette.chipBg;
            roundRect(ctx, 145, 390, chipW, 66, 33);
            ctx.fill();
            ctx.strokeStyle = palette.chipBorder;
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.textAlign = 'left';
            ctx.fillText(chipText, 175, 431);

            /* 強調線：即時跟隨圈層 */
            ctx.fillStyle = palette.accent;
            roundRect(ctx, 145, 366, 96, 6, 3);
            ctx.fill();

      /* 主標題 / 副標（作品集版會把作品卡放到中央） */
      if (isPortfolio) {
        var displayTitle = String(options.title || '').trim() || (creatorName ? creatorName + ' 的作品集' : '我的 Circle Board 作品集');
                var titleSize = 60;
                var pTitleLines = [];
                for (var fs = 60; fs >= 48; fs -= 2) {
                  ctx.font = '900 ' + fs + 'px "PingFang TC","Microsoft JhengHei","Noto Sans TC",system-ui,sans-serif';
                  var candidate = wrapLines(ctx, displayTitle, 800);
                  var lineLimit = fs <= 54 ? 3 : 2;
                  if (candidate.length <= lineLimit) { titleSize = fs; pTitleLines = candidate; break; }
                  pTitleLines = candidate;
                }
                if (pTitleLines.length > 3) {
                  pTitleLines = pTitleLines.slice(0, 3);
                  pTitleLines[2] = trimToWidth(ctx, pTitleLines[2], 800);
                }
                ctx.font = '900 ' + titleSize + 'px "PingFang TC","Microsoft JhengHei","Noto Sans TC",system-ui,sans-serif';
                ctx.fillStyle = '#f8fafc';
                var titleLineHeight = Math.round(titleSize * 1.18);
                var badgeBottom = 390 + 66;
                var cursorY = badgeBottom + 24 + Math.round(titleSize * 0.72);
                pTitleLines.forEach(function (line, idx) {
                  ctx.fillText(line, 145, cursorY + idx * titleLineHeight);
                });
                var titleBottom = cursorY + (pTitleLines.length - 1) * titleLineHeight;
                var separatorY = titleBottom + 28;
                ctx.fillStyle = palette.accent;
                roundRect(ctx, 145, separatorY, 96, 6, 3);
                ctx.fill();

                ctx.font = '400 32px "PingFang TC","Microsoft JhengHei",system-ui,sans-serif';
                ctx.fillStyle = '#cbd5e1';
                var pSubLines = subText ? wrapLines(ctx, subText, 800) : [];
                var maxSubLines = pTitleLines.length >= 3 ? 1 : 2;
                if (pSubLines.length > maxSubLines) {
                  pSubLines = pSubLines.slice(0, maxSubLines);
                  if (maxSubLines > 0) pSubLines[maxSubLines - 1] = trimToWidth(ctx, pSubLines[maxSubLines - 1], 800);
                }
                var subtitleY = separatorY + 52;
                pSubLines.forEach(function (line, idx) {
                  ctx.fillText(line, 145, subtitleY + idx * 44);
                });

                /* 精選作品展示區：置於 topSafeY/bottomSafeY 之內 */
                var wx = 120;
                var wy = pTitleLines.length >= 3 ? 780 : 750;
                var ww = 840;
                var wh = pTitleLines.length >= 3 ? 680 : 710;
                ctx.fillStyle = 'rgba(255,255,255,.045)';
                roundRect(ctx, wx, wy, ww, wh, 26);
                ctx.fill();
                ctx.strokeStyle = palette.border;
                ctx.lineWidth = 1.5;
                ctx.stroke();

                var worksLabel = isPortfolio && totalWorks > 3
                  ? '✨ 精選代表作（全館共 ' + totalWorks + ' 件）'
                  : '✨ 精選作品';
                ctx.fillStyle = '#f8fafc';
                ctx.font = '900 30px "PingFang TC","Microsoft JhengHei",system-ui,sans-serif';
                ctx.fillText(worksLabel, wx + 30, wy + 52);
                if (creatorName) {
                  ctx.fillStyle = palette.muted;
                  ctx.font = '800 18px system-ui,sans-serif';
                  ctx.fillText('創作者：' + trimToWidth(ctx, creatorName, 700), wx + 30, wy + 90);
                }

                if (!works.length) {
                  ctx.fillStyle = palette.muted;
                  ctx.font = '800 24px system-ui,sans-serif';
                  ctx.fillText('尚未收錄作品', wx + 30, wy + 160);
                } else {
                  var cardW = 820;
                  var cardH = (works.length === 1 || works.length === 2)
                    ? 240
                    : (pTitleLines.length >= 3 ? 180 : 190);
                  var gap = 12;
                  var startY = wy + 112;
                  works.forEach(function (work, idx) {
                    drawWorkCard(ctx, work, wx + 20, startY + idx * (cardH + gap), cardW, cardH, palette, idx);
                  });
                }
              } else {
        /* 主標題 */
                var titleFit = fitTitleLines(ctx, title);
                ctx.font = '900 ' + titleFit.size + 'px "PingFang TC","Microsoft JhengHei","Noto Sans TC",system-ui,sans-serif';
                ctx.fillStyle = '#f8fafc';
                var titleLines = titleFit.lines;
                var ty = 540;
                titleLines.forEach(function (line, idx) {
                  ctx.fillText(line, 145, ty + idx * 88);
                });

        /* 副標 */
        ctx.font = '400 33px "PingFang TC","Microsoft JhengHei",system-ui,sans-serif';
        ctx.fillStyle = '#cbd5e1';
        var subLines = subText ? wrapLines(ctx, subText, 800) : [];
        if (subLines.length > 4) subLines = subLines.slice(0, 4);
        var sy = ty + titleLines.length * 88 + 34;
        subLines.forEach(function (line, idx) {
          ctx.fillText(line, 145, sy + idx * 48);
        });
      }

      /* 底部引導區塊：bottomSafeY <= 1700，右下角 156×156 QR 任意門 */
            var ctaY = isPortfolio ? 1480 : 1350;
            var ctaH = isPortfolio ? 180 : 310;
            var cta = ctx.createLinearGradient(100, ctaY, 980, ctaY + ctaH);
            cta.addColorStop(0, palette.glowPrimary);
            cta.addColorStop(1, palette.glowSecondary);
            ctx.fillStyle = cta;
            roundRect(ctx, 100, ctaY, 880, ctaH, 30);
            ctx.fill();
            ctx.strokeStyle = palette.chipBorder;
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.textAlign = 'left';
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 43px "PingFang TC","Microsoft JhengHei",system-ui,sans-serif';
            var ctaTitleY = ctaY + (isPortfolio ? 60 : 82);
            ctx.fillText('搜尋 Circle Board', 145, ctaTitleY);
            ctx.fillStyle = palette.accent;
            ctx.font = '900 39px "PingFang TC","Microsoft JhengHei",system-ui,sans-serif';
            var ctaSubY = ctaTitleY + (isPortfolio ? 44 : 50);
            ctx.fillText('測你的同頻生活圈', 145, ctaSubY);
            ctx.fillStyle = palette.muted;
            ctx.font = '700 24px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';
            var urlMaxWidth = 800 - 145 - 24;
            var urlLines = fitUrlLines(ctx, siteUrl, urlMaxWidth, 2);
            if (urlLines.length > 2) {
            ctx.font = '700 20px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';
            urlLines = fitUrlLines(ctx, siteUrl, urlMaxWidth, 2);
          }
          var urlY = ctaSubY + (isPortfolio ? 38 : 50);
          urlLines.forEach(function (line, idx) {
            ctx.fillText(line, 145, urlY + idx * 30);
          });
          var ctaSepY = urlY + urlLines.length * 30 + 10;
          ctx.fillStyle = 'rgba(255,255,255,.28)';
          roundRect(ctx, 145, ctaSepY, 620, 2, 1);
          ctx.fill();

          var shareUrl = (currentOptions && currentOptions.shareUrl) || currentShareUrl || buildShareUrl(circle.code);
          var qrX = 800;
            var qrY = ctaY + (isPortfolio ? 12 : Math.round((ctaH - QR_FRAME_SIZE) / 2));
            drawQrBlock(ctx, shareUrl, qrX, qrY, QR_FRAME_SIZE);

            /* 頁脚：保留在 bottomSafeY 內 */
            ctx.fillStyle = '#64748b';
            ctx.font = '700 22px system-ui,sans-serif';
            ctx.fillText('Circle Board 圈圈板 · ' + circle.code, 112, 1690);
            ctx.textAlign = 'right';
            ctx.fillText('本機生成 · 0.1 秒', 968, 1690);

      return canvas;
    } catch (e) {
      console.warn('[share_poster] poster render failed:', e);
      return null;
    }
  }

  /* ---------- 分享／下載 ---------- */
  function downloadCanvas(canvas, filename) {
    try {
      var data = canvasDataURL(canvas);
      if (!data) return false;
      var a = document.createElement('a');
      a.href = data;
      a.download = filename || ('circle-board-poster-' + Date.now() + '.png');
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { if (a.parentNode) a.remove(); }, 0);
      return true;
    } catch (e) {
      console.warn('[share_poster] download failed:', e);
      return false;
    }
  }

  function shareCanvas(canvas, options) {
    try {
      if (!canvas) return false;
      try {
        canvas.toBlob(function (blob) {
          if (!blob) { downloadCanvas(canvas); return; }
          var file = null;
          try { file = new File([blob], 'circle-board-poster.png', { type: 'image/png' }); }
          catch (e) { file = null; }

          var data = {
            title: 'Circle Board 限動海報',
            text: '來自【' + (options && options.circle ? options.circle.name : 'Circle Board') + '】的同頻邀請',
            url: currentShareUrl || SITE_URL
          };
          if (file) data.files = [file];

          if (navigator.share && navigator.canShare && navigator.canShare(data)) {
            navigator.share(data).catch(function (err) {
              if (err && err.name !== 'AbortError') downloadCanvas(canvas);
            });
          } else if (navigator.share) {
            navigator.share({ title: data.title, text: data.text, url: data.url })
              .catch(function (err) { if (err && err.name !== 'AbortError') downloadCanvas(canvas); });
          } else {
            downloadCanvas(canvas);
          }
        }, 'image/png');
      } catch (e) {
        console.warn('[share_poster] toBlob failed:', e);
        downloadCanvas(canvas);
      }
      return true;
    } catch (e) {
      console.warn('[share_poster] share failed:', e);
      downloadCanvas(canvas);
      return false;
    }
  }

  /* ---------- 海報彈窗 ---------- */
  function ensurePosterModal() {
    if (modal && document.body.contains(modal)) return modal;
    if (document.getElementById('cbPosterModal')) {
      modal = document.getElementById('cbPosterModal');
      return modal;
    }

    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent =
      '#cbPosterModal{position:fixed;inset:0;z-index:200000;display:none;align-items:center;justify-content:center;padding:18px;height:100dvh;box-sizing:border-box;overscroll-behavior:contain;touch-action:none;'
            + 'background:rgba(3,5,9,.86);backdrop-filter:blur(10px);}'
            + '#cbPosterModal.show{display:flex;}'
            + '.cb-poster-card{width:min(1080px,100%);max-width:calc(100vw - 24px);max-height:calc(100dvh - 24px);overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;box-sizing:border-box;background:linear-gradient(160deg,#111827,#0b0f19);'
      + 'border:1px solid rgba(168,85,247,.38);border-radius:24px;box-shadow:0 30px 90px rgba(0,0,0,.65);color:#e5e7eb;}'
      + '.cb-poster-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 20px;border-bottom:1px solid rgba(255,255,255,.10);}'
      + '.cb-poster-head b{font-size:1rem;color:#f8fafc;}'
      + '.cb-poster-head small{display:block;font-size:.72rem;color:#94a3b8;font-weight:600;margin-top:2px;}'
      + '.cb-poster-close{width:38px;height:38px;border-radius:50%;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:#e5e7eb;cursor:pointer;font-size:1rem;}'
      + '.cb-poster-body{display:grid;grid-template-columns:minmax(0,420px) minmax(0,1fr);gap:20px;min-width:0;}'
            + '@media (max-width:760px){.cb-poster-body{grid-template-columns:minmax(0,1fr);}}'
            + '@media (max-width:760px){#cbPosterModal{align-items:flex-start !important;padding:calc(12px + env(safe-area-inset-top, 12px)) 12px calc(16px + env(safe-area-inset-bottom, 16px)) 12px !important;overflow:hidden !important;touch-action:none;}.cb-poster-card{max-height:90dvh !important;margin:0 auto !important;overflow-y:auto !important;overscroll-behavior:contain !important;touch-action:pan-y !important;-webkit-overflow-scrolling:touch !important;}}'
            + '.cb-poster-body > *{min-width:0;max-width:100%;box-sizing:border-box;}'
            + '.cb-poster-preview,.cb-poster-controls,.cb-poster-field,.cb-poster-works{min-width:0;max-width:100%;box-sizing:border-box;}'
            + '.cb-poster-field select{max-width:100%;min-width:0;}'
            + '.cb-poster-works label{min-width:0;max-width:100%;}'
            + '.cb-poster-actions{position:sticky;bottom:0;z-index:2;display:flex;flex-wrap:wrap;gap:8px;margin:4px -4px -4px;padding:10px 4px 2px;background:#0b0f19;box-shadow:0 -8px 20px rgba(0,0,0,.45);min-width:0;}'
      + '.cb-poster-preview{background:#05070c;border:1px solid rgba(255,255,255,.10);border-radius:18px;overflow:hidden;display:flex;align-items:center;justify-content:center;padding:10px;}'
      + '.cb-poster-preview img{width:100%;height:auto;max-height:min(52vh, 520px);object-fit:contain;border-radius:12px;box-shadow:0 18px 40px rgba(0,0,0,.55);}'
            + '.cb-article-poster-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;margin:14px 0 0;padding:11px 16px;border:0;border-radius:999px;'
            + 'background:linear-gradient(135deg,#a855f7,#ec4899);color:#fff;font:900 .86rem/1 system-ui,sans-serif;cursor:pointer;box-shadow:0 10px 24px rgba(168,85,247,.28);}'
            + '.cb-article-poster-btn:hover{filter:brightness(1.06);}'
            + '@media (max-width:480px){.cb-article-poster-btn{width:100%;}}'
            + '.cb-poster-controls{display:flex;flex-direction:column;gap:12px;}'
      + '.cb-poster-field{display:flex;flex-direction:column;gap:6px;font-size:.78rem;font-weight:800;color:#cbd5e1;}'
      + '.cb-poster-field select,.cb-poster-field input,.cb-poster-field textarea{width:100%;box-sizing:border-box;border:1px solid rgba(255,255,255,.16);'
      + 'background:rgba(255,255,255,.05);color:#f8fafc;border-radius:12px;padding:10px 12px;font:inherit;font-size:.85rem;outline:none;}'
      + '.cb-poster-field select:focus,.cb-poster-field input:focus,.cb-poster-field textarea:focus{border-color:rgba(168,85,247,.75);'
      + 'box-shadow:0 0 0 3px rgba(168,85,247,.15);}'
      + '.cb-poster-field textarea{min-height:72px;resize:vertical;}'
      + '.cb-poster-field input[type="range"]{padding:0 !important;border:none !important;background:transparent !important;box-shadow:none !important;cursor:pointer;}'
      + '.cb-poster-works{display:flex;flex-direction:column;gap:6px;max-height:180px;overflow:auto;border:1px solid rgba(255,255,255,.14);border-radius:12px;background:rgba(0,0,0,.28);padding:8px;}'
      + '.cb-poster-works label{display:flex;gap:10px;align-items:center;font-size:.82rem;font-weight:600;color:#cbd5e1;line-height:1.4;cursor:pointer;padding:6px 8px;border-radius:8px;}'
      + '.cb-poster-works input{width:18px !important;height:18px !important;min-width:18px;padding:0 !important;margin:0;flex:0 0 18px;accent-color:#a855f7;cursor:pointer;}'
      + '.cb-poster-works label span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:left;}'
      + '.cb-poster-work-empty{font-size:.78rem;color:#94a3b8;padding:8px;}'
      + '.cb-poster-work-status{font-size:.72rem;color:#94a3b8;}'
      + '.cb-poster-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:4px;}'
      + '.cb-poster-actions button{border:0;border-radius:999px;padding:11px 14px;font-size:.82rem;font-weight:900;cursor:pointer;white-space:nowrap;}'
      + '#cbPosterDownload{background:linear-gradient(135deg,#a855f7,#ec4899);color:#fff;}'
      + '#cbPosterShare{background:#ffffff;color:#111827;}'
      + '#cbPosterCopy{background:rgba(255,255,255,.10);color:#e5e7eb;border:1px solid rgba(255,255,255,.16);}'
      + '.cb-poster-status{font-size:.74rem;color:#94a3b8;line-height:1.5;margin:0;min-height:1.5em;}'
      + '.cb-poster-status.warn{color:#fca5a5;}'
      + '.cb-welcome-capsule{position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:200000;'
      + 'display:flex;align-items:center;gap:12px;flex-wrap:wrap;width:min(920px,calc(100vw - 24px));'
      + 'padding:12px 14px;border-radius:18px;background:linear-gradient(135deg,rgba(168,85,247,.98),rgba(236,72,153,.94));'
      + 'color:#fff;box-shadow:0 18px 50px rgba(0,0,0,.55);font:700 14px/1.45 system-ui,sans-serif;}'
      + '.cb-welcome-capsule>div:nth-child(2){flex:1 1 220px;min-width:0;}'
      + '.cb-welcome-capsule b{font-size:1rem;}'
      + '.cb-welcome-capsule p{margin:2px 0 0;font-size:.78rem;opacity:.94;}'
      + '.cb-welcome-capsule button{border:0;border-radius:999px;padding:9px 12px;font-size:.78rem;font-weight:900;cursor:pointer;white-space:nowrap;}'
      + '#cbWelcomeFilter{background:#fff;color:#7e22ce;}'
      + '#cbWelcomeClose{background:rgba(255,255,255,.18);color:#fff;}'
      + '.cb-poster-portfolio-btn{border:1px solid rgba(168,85,247,.55);background:rgba(168,85,247,.18);color:#f3e8ff;'
      + 'border-radius:999px;padding:9px 14px;font-size:.8rem;font-weight:900;cursor:pointer;white-space:nowrap;}'
      + '.cb-poster-portfolio-btn:hover{background:rgba(168,85,247,.32);}'
      + '.sq-poster{margin:0!important;}';
    document.head.appendChild(style);

    modal = document.createElement('div');
    modal.id = 'cbPosterModal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.innerHTML =
      '<div class="cb-poster-card" role="document">' +
        '<div class="cb-poster-head">' +
          '<div><b>生成專屬作品集 IG 限動海報</b><small>自動帶入你的創作者名稱與精選作品，一鍵存圖發 IG 限動／LINE 吸引同頻夥伴</small></div>' +
          '<button id="cbPosterClose" class="cb-poster-close" type="button" aria-label="關閉">✕</button>' +
        '</div>' +
        '<div class="cb-poster-body">' +
          '<div class="cb-poster-preview"><img id="cbPosterImg" alt="Circle Board 限動海報預覽" /></div>' +
          '<div class="cb-poster-controls">' +
            '<label class="cb-poster-field">生活圈層<select id="cbPosterCircle"></select></label>' +
            '<label class="cb-poster-field">色相微調<input id="cbPosterHue" type="range" min="-60" max="60" step="1" value="0" aria-label="色相微調" /></label>' +
            '<label class="cb-poster-field">主標題<input id="cbPosterTitle" type="text" maxlength="120" /></label>' + '<label class="cb-poster-field">副標金句<textarea id="cbPosterSubtitle" maxlength="240"></textarea></label>'
            + '<div class="cb-poster-field">✨ 挑選海報展示作品（最多勾選 3 件）<div id="cbPosterWorks" class="cb-poster-works"></div><span id="cbPosterWorkStatus" class="cb-poster-work-status"></span></div>'
            + '<p id="cbPosterStatus" class="cb-poster-status">準備生成...</p>' +
                        '<p id="cbPosterShareHint" style="margin:6px 0 0;font-size:.76rem;line-height:1.5;color:#94a3b8">發圖片請按【存圖發限動】；傳網址給朋友請按【複製邀請網址】，對方點開將直達你的作品集</p>' +
                        '<div class="cb-poster-actions">' +
                          '<button id="cbPosterDownload" type="button">⬇ 存圖發限動 / LINE</button>' +
                          '<button id="cbPosterShare" type="button">📤 分享</button>' +
                          '<button id="cbPosterCopy" type="button">🔗 複製展覽館邀請網址</button>' +
                        '</div>' +
                        '</div>' +
                      '</div>';
    document.body.appendChild(modal);

    modal.addEventListener('click', function (e) {
      if (e.target === modal) closePosterModal();
    });
    document.getElementById('cbPosterClose').addEventListener('click', closePosterModal);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modal && modal.classList.contains('show')) closePosterModal();
    });

    var sel = document.getElementById('cbPosterCircle');
    if (sel) {
      var codes = getActiveCircleCodes();
      if (codes.length) {
        codes.forEach(function (code) {
          var c = ci()[code];
          if (!c) return;
          var opt = document.createElement('option');
          opt.value = c.code;
          opt.textContent = c.emoji + ' ' + c.name + ' · ' + c.code;
          sel.appendChild(opt);
        });
      } else {
        var cfg = ci();
        Object.keys(cfg).forEach(function (k) {
          var c = cfg[k];
          if (!c || !c.code) return;
          var opt = document.createElement('option');
          opt.value = c.code;
          opt.textContent = c.emoji + ' ' + c.name + ' · ' + c.code;
          sel.appendChild(opt);
        });
      }
    }

    document.getElementById('cbPosterDownload').addEventListener('click', downloadCurrent);
    document.getElementById('cbPosterShare').addEventListener('click', shareCurrent);
    document.getElementById('cbPosterCopy').addEventListener('click', copyCurrent);
    ['cbPosterCircle', 'cbPosterTitle', 'cbPosterSubtitle'].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', function () {
        if (!currentOptions) return;
        currentOptions.circle = circleInfo(sel ? sel.value : currentOptions.circle.code);
        currentOptions.title = document.getElementById('cbPosterTitle').value;
        currentOptions.subtitle = document.getElementById('cbPosterSubtitle').value;
        if (id === 'cbPosterSubtitle') currentOptions.subtitleTouched = true;
        currentShareUrl = buildShareUrl(currentOptions.circle.code);
        if (regenTimer) clearTimeout(regenTimer);
        regenTimer = setTimeout(regenPoster, 180);
      });
    });

    var hueEl = document.getElementById('cbPosterHue');
    if (hueEl) {
      hueEl.addEventListener('input', function () {
        if (!currentOptions) return;
        currentOptions.hueOffset = Number(hueEl.value || 0);
        currentShareUrl = buildShareUrl(currentOptions.circle.code);
        if (regenTimer) clearTimeout(regenTimer);
        regenTimer = setTimeout(regenPoster, 180);
      });
    }
    return modal;
  }

  function syncPosterPreview(canvas) {
    var data = canvasDataURL(canvas);
    var img = document.getElementById('cbPosterImg');
    if (data && img) img.src = data;
    return !!data;
  }

  function regenPoster() {
    if (!currentOptions) return;
    try {
      currentCanvas = renderCirclePoster(currentOptions);
      if (!currentCanvas) {
        setPosterStatus('此瀏覽器不支持 Canvas，無法生成海報。', true);
        return;
      }
      if (!syncPosterPreview(currentCanvas)) {
        setPosterStatus('此瀏覽器拒絕匯出 PNG（可能繪圖被污染），請改用其他瀏覽器。', true);
        return;
      }
      currentShareUrl = (currentOptions && currentOptions.shareUrl) || buildShareUrl(currentOptions.circle.code);
            setPosterStatus('已生成 1080×1920 PNG · ' + currentOptions.circle.emoji + ' ' + currentOptions.circle.name);
    } catch (e) {
      console.warn('[share_poster] regenerate failed:', e);
      setPosterStatus('生成失敗：' + (e && e.message ? e.message : 'unknown'), true);
    }
  }

  function setPosterStatus(text, warn) {
    var el = document.getElementById('cbPosterStatus');
    if (!el) return;
    el.textContent = text;
    el.className = 'cb-poster-status' + (warn ? ' warn' : '');
  }

  function workPickerIndexes() {
    var box = document.getElementById('cbPosterWorks');
    if (!box) return [];
    return Array.prototype.slice.call(box.querySelectorAll('input[type="checkbox"]:checked'))
      .map(function (cb) { return Number(cb.dataset.index); });
  }

  function updateWorkPickerStatus() {
    var el = document.getElementById('cbPosterWorkStatus');
    if (!el) return;
    var n = workPickerIndexes().length;
    var total = currentOptions && currentOptions.mode === 'portfolio' && Array.isArray(currentOptions.works)
      ? currentOptions.works.length : 0;
    el.textContent = '已選 ' + n + ' / 3' + (total > 3 ? '（全館 ' + total + ' 件）' : '');
  }

  function populateWorkPicker() {
    var box = document.getElementById('cbPosterWorks');
    if (!box) return;
    box.innerHTML = '';
    var works = currentOptions && currentOptions.mode === 'portfolio' && Array.isArray(currentOptions.works)
      ? currentOptions.works : [];
    if (!works.length) {
      var empty = document.createElement('div');
      empty.className = 'cb-poster-work-empty';
      empty.textContent = currentOptions && currentOptions.mode === 'portfolio' ? '此作品集還沒有可選作品' : '此模式不展示作品選取';
      box.appendChild(empty);
      updateWorkPickerStatus();
      return;
    }
    var selected = {};
    (currentOptions.selectedWorkIndexes || []).forEach(function (i) { selected[Number(i)] = true; });
    works.forEach(function (work, i) {
      var label = document.createElement('label');
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.dataset.index = String(i);
      cb.checked = !!selected[i];
      cb.addEventListener('change', function () {
        var checked = workPickerIndexes();
        if (checked.length > 3) {
          cb.checked = false;
          setPosterStatus('最多勾選 3 件作品。', true);
        }
        currentOptions.selectedWorkIndexes = workPickerIndexes();
        updateWorkPickerStatus();
        regenPoster();
      });
      var span = document.createElement('span');
      span.textContent = (i + 1) + '. ' + (work.title || '無題') + (work.category ? ' · ' + work.category : '');
      label.appendChild(cb);
      label.appendChild(span);
      box.appendChild(label);
    });
    updateWorkPickerStatus();
  }

  function openPosterModal(options) {
      try {
        ensurePosterModal();
        var wasOpen = modal.classList.contains('show');
        var opts = options || {};
        var ctx = opts.circle ? circleInfo(opts.circle) : defaultCircle();
      var sourceWorks = Array.isArray(opts.works) ? opts.works : [];
      var mappedWorks = sourceWorks.slice(0, opts.mode === 'portfolio' ? 100 : 3).map(function (w) {
        return typeof w === 'string' ? { title: w, category: '', excerpt: '' } : (w || {});
      });
      var selectedIndexes = Array.isArray(opts.selectedWorkIndexes)
        ? opts.selectedWorkIndexes.slice(0, 3)
        : [0, 1, 2].filter(function (i) { return !!mappedWorks[i]; });
      currentOptions = {
        circle: ctx,
        title: String(opts.title || ctx.name || '我的 Circle Board 作品集').slice(0, 120),
        subtitle: String(opts.subtitle || '用一張海報，分享你的生活圈與創作').slice(0, 240),
        subtitleTouched: false,
        siteUrl: SITE_URL,
        mode: opts.mode || '',        creatorName: opts.creatorName || '',        hueOffset: Number(opts.hueOffset || 0),        shareUrl: opts.shareUrl || '',        works: mappedWorks,        selectedWorkIndexes: selectedIndexes        };        window.__lastPosterOptions = currentOptions;        currentShareUrl = opts.shareUrl || buildShareUrl(currentOptions.circle.code);
      var sel = document.getElementById('cbPosterCircle');
      if (sel) sel.value = currentOptions.circle.code;
      var titleEl = document.getElementById('cbPosterTitle');
      var subEl = document.getElementById('cbPosterSubtitle');
      var hueEl = document.getElementById('cbPosterHue');
      if (titleEl) titleEl.value = currentOptions.title;
      if (subEl) subEl.value = currentOptions.subtitle;
      if (hueEl) hueEl.value = String(currentOptions.hueOffset);
      populateWorkPicker();

      currentCanvas = renderCirclePoster(currentOptions);
      if (currentCanvas) {
        if (!syncPosterPreview(currentCanvas)) {
          setPosterStatus('此瀏覽器拒絕匯出 PNG（可能繪圖被污染），請改用其他瀏覽器。', true);
        } else {
          setPosterStatus('已生成 1080×1920 PNG · ' + currentOptions.circle.emoji + ' ' + currentOptions.circle.name);
        }
      } else {
        setPosterStatus('此瀏覽器不支持 Canvas，無法生成海報。', true);
      }
      modal.classList.add('show');
            modal.scrollTop = 0;
            if (!wasOpen && window.__cbScrollLock) window.__cbScrollLock.lock();
          } catch (e) {
      console.warn('[share_poster] open modal failed:', e);
      setPosterStatus('開啟海報失敗：' + (e && e.message ? e.message : 'unknown'), true);
    }
  }

  function closePosterModal() {
      if (modal) modal.classList.remove('show');
      if (window.__cbScrollLock) window.__cbScrollLock.unlock();
    }

  function downloadCurrent() {
    try {
      if (!currentCanvas) { setPosterStatus('尚未生成海報，請稍候。', true); return; }
      if (downloadCanvas(currentCanvas, 'circle-board-poster-' + currentOptions.circle.code + '.png')) {
              setPosterStatus('✅ 已下載 1080×1920 PNG');
              document.dispatchEvent(new CustomEvent('cb:draft:cleared', { detail: { field: '#cbPosterSubtitle' } }));
            }
    } catch (e) {
      setPosterStatus('下載失敗：' + (e && e.message ? e.message : 'unknown'), true);
    }
  }

  function selectedCircleCode() {
    try {
      var sel = document.getElementById('cbPosterCircle');
      if (sel) {
        if (sel.selectedIndex >= 0 && sel.options && sel.options[sel.selectedIndex]) {
          var v = sel.options[sel.selectedIndex].value;
          if (v) return v;
        }
        if (sel.value) return sel.value;
      }
    } catch (e) {}
    return (currentOptions && currentOptions.circle && currentOptions.circle.code) || DEFAULT_CIRCLE;
  }

  function copyCurrent() {
    try {
      var code = selectedCircleCode();
      if (currentOptions) currentOptions.circle = circleInfo(code);
      currentShareUrl = buildShareUrl(code);
      copyText(currentShareUrl).then(function (ok) {
        setPosterStatus(ok ? '✅ 已複製分享連結（?circle=' + encodeURIComponent(code) + '&src=poster）' : '複製失敗，請手動複製', !ok);
      }, function () {
        setPosterStatus('複製失敗，請手動複製', true);
      });
    } catch (e) {
      setPosterStatus('複製失敗：' + (e && e.message ? e.message : 'unknown'), true);
    }
  }

  function shareCurrent() {
    try {
      if (!currentCanvas) { setPosterStatus('尚未生成海報，請稍候。', true); return; }
      shareCanvas(currentCanvas, { circle: currentOptions.circle });
      setPosterStatus('正在呼叫系統分享...');
    } catch (e) {
      setPosterStatus('分享失敗：' + (e && e.message ? e.message : 'unknown'), true);
    }
  }

  /* ---------- UI 注入 ---------- */
  function ensurePortfolioButton() {
    try {
      var modalEl = document.getElementById('addonPortfolioModal');
      if (!modalEl) return;
      var topbar = modalEl.querySelector('.addon-folio-topbar .addon-folio-inner');
      if (!topbar) return;
      if (modalEl.querySelector('#addonPosterBtn')) return;
      var b = document.createElement('button');
      b.id = 'addonPosterBtn';
      b.type = 'button';
      b.className = 'cb-poster-portfolio-btn';
      b.textContent = '📸 限動海報';
      b.addEventListener('click', function () {
        openPosterModal(portfolioContext());
      });
      var settings = modalEl.querySelector('#addonSettingsToggle');
      if (settings && settings.parentNode) settings.parentNode.insertBefore(b, settings);
      else topbar.appendChild(b);
    } catch (e) {
      console.warn('[share_poster] portfolio button failed:', e);
    }
  }

  function ensureQuizButton() {
    try {
      var card = document.getElementById('sqCard');
      if (!card) return;
      if (!card.querySelector('.sq-result') && !(window.__sqResult && window.__sqResult.code)) return;
      var act = card.querySelector('.sq-act');
      if (!act) return;
      if (card.querySelector('#sqPosterBtn')) return;
      var b = document.createElement('button');
      b.id = 'sqPosterBtn';
      b.type = 'button';
      b.className = 'sq-share sq-poster';
      b.textContent = '📸 限動海報';
      b.addEventListener('click', function () {
        var r = window.__sqResult || {};
        openPosterModal({
          circle: r.code || defaultCircle(),
          title: r.title || '靈魂測驗結果',
          subtitle: '10 秒靈魂測驗：你的同頻生活圈'
        });
      });
      act.insertBefore(b, act.firstChild);
    } catch (e) {
      console.warn('[share_poster] quiz button failed:', e);
    }
  }

  function scheduleQuizScan() {
    if (quizScanTimer) return;
    quizScanTimer = setTimeout(function () {
      quizScanTimer = null;
      ensureQuizButton();
    }, 160);
  }

  /* ---------- 歡迎膠囊 ---------- */
  function showWelcomeCapsule() {
    try {
      if (qs('src') !== 'poster') return;
      if (!isHomePage()) return;
      var code = qs('circle');
      if (!code) return;
      var cfg = ci();
      if (cfg && !cfg[code] && code !== DEFAULT_CIRCLE) return;
      var info = circleInfo(code);
      if (!info || !info.code) return;
      try {
        if (sessionStorage.getItem('cb_poster_welcome_' + info.code) === '1') return;
      } catch (e) {}

      var box = document.createElement('div');
      box.id = 'cbWelcomeCapsule';
      box.setAttribute('role', 'status');
      box.innerHTML =
        '<div aria-hidden="true">💫</div>' +
        '<div><b>來自【' + info.name + '】的同頻邀請</b>' +
        '<p>一鍵篩選同圈內容，找到像你的人。</p></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button id="cbWelcomeFilter" type="button">一鍵篩選同圈</button>' +
          '<button id="cbWelcomeClose" type="button" aria-label="關閉">✕</button>' +
        '</div>';
      document.body.appendChild(box);

      document.getElementById('cbWelcomeClose').addEventListener('click', function () {
        try { sessionStorage.setItem('cb_poster_welcome_' + info.code, '1'); } catch (e) {}
        if (box.parentNode) box.remove();
      });

      document.getElementById('cbWelcomeFilter').addEventListener('click', function () {
        var sel = document.getElementById('circleSelect');
        if (sel) {
          sel.value = info.code;
          if (typeof onFilterChange === 'function') onFilterChange();
          else sel.dispatchEvent(new Event('change', { bubbles: true }));
        }
        try { sessionStorage.setItem('cb_poster_welcome_' + info.code, '1'); } catch (e) {}
        toast('✅ 已篩選【' + info.name + '】');
        if (box.parentNode) box.remove();
      });
    } catch (e) {
      console.warn('[share_poster] welcome capsule failed:', e);
    }
  }

  /* ---------- 文章內頁海報按鈕 ---------- */
  function bindArticlePosterButton() {
    try {
      var btn = document.getElementById('cbPosterArticleBtn');
      if (!btn || btn.getAttribute('data-poster-article-bound') === '1') return;
      btn.setAttribute('data-poster-article-bound', '1');
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        var params = new URLSearchParams(location.search);
        var code = params.get('circle') || params.get('c') || DEFAULT_CIRCLE;
        var info = circleInfo(code) || defaultCircle();
        var h1 = document.querySelector('h1');
        var meta = document.querySelector('meta[name="description"]') ||
                  document.querySelector('meta[property="og:description"]');
        openPosterModal({
          circle: info.code,
          title: h1 ? h1.textContent.trim() : (document.title || 'Circle Board 指南'),
          subtitle: meta ? meta.content.trim() : '用一張海報，分享這篇在地好文',
          shareUrl: location.href,
          mode: ''
        });
      });
    } catch (e) {
      console.warn('[share_poster] article poster button failed:', e);
    }
  }

  /* ---------- 啟動 ---------- */
  function boot() {
      try {
        ensurePortfolioButton();
        ensureQuizButton();
        bindArticlePosterButton();
        showWelcomeCapsule();

        if (window.MutationObserver) {
          var mo = new MutationObserver(function (mutations) {
            for (var i = 0; i < mutations.length; i++) {
              var m = mutations[i];
              if (m.type === 'childList') {
                if (m.addedNodes && m.addedNodes.length) {
                  if (document.getElementById('sqCard')) scheduleQuizScan();
                  if (document.getElementById('addonPortfolioModal')) ensurePortfolioButton();
                }
              }
              if (m.type === 'attributes' && m.attributeName === 'class') {
                if (m.target && m.target.id === 'addonPortfolioModal') ensurePortfolioButton();
                if (m.target && m.target.id === 'sqCard') scheduleQuizScan();
              }
            }
          });
          mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
        }

        window.addEventListener('load', showWelcomeCapsule);
      } catch (e) {
        console.warn('[share_poster] disabled:', e);
      }
    }

  /* ---------- 公開 API ---------- */
  window.generateCirclePoster = function (options) {
    try {
      var canvas = renderCirclePoster(options || {});
      return canvas;
    } catch (e) {
      console.warn('[share_poster] generateCirclePoster failed:', e);
      return null;
    }
  };
  window.getCirclePalette = getCirclePalette;
  window.getActiveCircleCodes = getActiveCircleCodes;
  window.getPortfolioContext = portfolioContext;
  window.getPortfolioWorks = getPortfolioWorks;
  window.openCirclePoster = openPosterModal;
  window.shareCirclePoster = function (canvas, options) {
    try {
      if (!canvas) return false;
      currentCanvas = canvas;
      currentOptions = options || {};
      currentShareUrl = buildShareUrl((currentOptions.circle && currentOptions.circle.code) || DEFAULT_CIRCLE);
      return shareCanvas(canvas, { circle: currentOptions.circle });
    } catch (e) {
      console.warn('[share_poster] shareCirclePoster failed:', e);
      return false;
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
