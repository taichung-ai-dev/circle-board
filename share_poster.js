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

  var VERSION = '20261223_1';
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
  var guideScanTimer = null;
  var quizScanTimer = null;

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
      for (var i = 0; i < cards.length && out.length < 3; i++) {
        var card = cards[i];
        var title = card.getAttribute('data-work-title') || '';
        var category = card.getAttribute('data-work-category') || '';
        var excerpt = card.getAttribute('data-work-excerpt') || '';
        if (!title) {
          var titleEl = card.querySelector('h4');
          title = titleEl ? titleEl.textContent.trim() : '';
        }
        if (!category) {
          var badgeEl = card.querySelector('.addon-card span');
          category = badgeEl ? badgeEl.textContent.trim() : '✨ 作品';
        }
        if (title) out.push({ title: title, category: category, excerpt: excerpt });
      }
      return out;
    } catch (e) {
      console.warn('[share_poster] portfolio works read failed:', e);
      return [];
    }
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
      subtitle: '自動帶入你的創作者名稱與精選作品，一鍵存圖發 IG 限動／LINE 吸引同頻夥伴'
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
      return u.toString();
    } catch (e) {
      return SITE_URL + '?circle=' + encodeURIComponent(code) + '&src=poster';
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
      var subtitle = String(options.subtitle || '用一張海報，分享你的生活圈與創作').trim();
      var siteUrl = String(options.siteUrl || SITE_URL);
      var works = Array.isArray(options.works) ? options.works.slice(0, 3) : [];
      var creatorName = String(options.creatorName || '').trim();
      var isPortfolio = options.mode === 'portfolio' && works.length > 0;

      /* 暗黑曜石漸層底色 */
      var bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#0b0f19');
      bg.addColorStop(0.52, '#101728');
      bg.addColorStop(1, '#161e31');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      /* 右上紫光 */
      var glow = ctx.createRadialGradient(860, 280, 40, 860, 280, 760);
      glow.addColorStop(0, 'rgba(168,85,247,.30)');
      glow.addColorStop(0.45, 'rgba(168,85,247,.10)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      /* 同心圓發光幾何裝飾 */
      ctx.save();
      ctx.translate(820, 510);
      var colors = ['rgba(168,85,247,.20)', 'rgba(56,189,248,.14)', 'rgba(244,114,182,.13)'];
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
      ctx.fillText('Circle Board', 110, 150);
      ctx.fillStyle = '#a78bfa';
      ctx.font = '800 22px "PingFang TC","Microsoft JhengHei",system-ui,sans-serif';
      ctx.fillText('圈圈板 · 生活圈與創作', 114, 186);

      /* 右上縮寫徽章 */
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,.06)';
      roundRect(ctx, 900, 112, 140, 54, 27);
      ctx.fill();
      ctx.strokeStyle = 'rgba(168,85,247,.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#d8b4fe';
      ctx.font = '900 24px system-ui,sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('1080 × 1920', 970, 147);
      ctx.restore();

      /* 內容卡 */
      var panelH = isPortfolio ? 940 : 690;
      ctx.fillStyle = 'rgba(7,11,18,.62)';
      roundRect(ctx, 100, 320, 880, panelH, 30);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.13)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      /* 圈層 chip */
      var chipText = circle.emoji + ' ' + circle.name;
      ctx.font = '800 30px "PingFang TC","Microsoft JhengHei",system-ui,sans-serif';
      var chipW = Math.min(800, 150 + ctx.measureText(chipText).width);
      ctx.fillStyle = 'rgba(168,85,247,.20)';
      roundRect(ctx, 145, 386, chipW, 66, 33);
      ctx.fill();
      ctx.strokeStyle = 'rgba(168,85,247,.55)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#e9d5ff';
      ctx.textAlign = 'left';
      ctx.fillText(chipText, 175, 431);

      /* 主標題 / 副標（作品集版會把作品卡放到中央） */
      if (isPortfolio) {
        var displayTitle = creatorName ? (creatorName + ' 的作品集') : title;
        ctx.font = '900 60px "PingFang TC","Microsoft JhengHei","Noto Sans TC",system-ui,sans-serif';
        ctx.fillStyle = '#f8fafc';
        var pTitleLines = wrapLines(ctx, displayTitle, 800);
        if (pTitleLines.length > 2) {
          pTitleLines = pTitleLines.slice(0, 2);
          pTitleLines[1] = trimToWidth(ctx, pTitleLines[1], 800);
        }
        var ty = 540;
        pTitleLines.forEach(function (line, idx) {
          ctx.fillText(line, 145, ty + idx * 74);
        });

        var subText = subtitle || '自動帶入你的創作者名稱與精選作品，一鍵存圖發 IG 限動／LINE 吸引同頻夥伴';
        ctx.font = '400 27px "PingFang TC","Microsoft JhengHei",system-ui,sans-serif';
        ctx.fillStyle = '#cbd5e1';
        var pSubLines = wrapLines(ctx, subText, 800);
        if (pSubLines.length > 2) pSubLines = pSubLines.slice(0, 2);
        var sy = ty + pTitleLines.length * 74 + 22;
        pSubLines.forEach(function (line, idx) {
          ctx.fillText(line, 145, sy + idx * 38);
        });

        /* 精選作品展示卡 */
        var wx = 140;
        var wy = 860;
        var ww = 760;
        var wh = 360;
        ctx.fillStyle = 'rgba(255,255,255,.045)';
        roundRect(ctx, wx, wy, ww, wh, 22);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.12)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.font = '900 24px "PingFang TC","Microsoft JhengHei",system-ui,sans-serif';
        ctx.fillText('✨ 精選作品', wx + 30, wy + 50);
        if (creatorName) {
          ctx.fillStyle = '#a78bfa';
          ctx.font = '800 18px system-ui,sans-serif';
          ctx.fillText('創作者：' + trimToWidth(ctx, creatorName, 620), wx + 30, wy + 82);
        }

        var rowY = wy + 112;
        works.forEach(function (work, idx) {
          var y = rowY + idx * 82;
          ctx.fillStyle = 'rgba(255,255,255,.045)';
          roundRect(ctx, wx + 24, y, ww - 48, 72, 16);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,.10)';
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.fillStyle = '#c4b5fd';
          ctx.font = '800 18px system-ui,sans-serif';
          ctx.fillText(trimToWidth(ctx, work.category || '✨ 作品', 690), wx + 52, y + 25);
          ctx.fillStyle = '#f8fafc';
          ctx.font = '800 23px "PingFang TC","Microsoft JhengHei",system-ui,sans-serif';
          ctx.fillText(trimToWidth(ctx, work.title || '無題', 690), wx + 52, y + 56);
        });
      } else {
        /* 主標題 */
        ctx.font = '900 72px "PingFang TC","Microsoft JhengHei","Noto Sans TC",system-ui,sans-serif';
        ctx.fillStyle = '#f8fafc';
        var titleLines = wrapLines(ctx, title, 800);
        if (titleLines.length > 3) {
          titleLines = titleLines.slice(0, 3);
          titleLines[2] = trimToWidth(ctx, titleLines[2], 800);
        }
        var ty = 540;
        titleLines.forEach(function (line, idx) {
          ctx.fillText(line, 145, ty + idx * 88);
        });

        /* 副標 */
        ctx.font = '400 33px "PingFang TC","Microsoft JhengHei",system-ui,sans-serif';
        ctx.fillStyle = '#cbd5e1';
        var subLines = wrapLines(ctx, subtitle, 800);
        if (subLines.length > 4) subLines = subLines.slice(0, 4);
        var sy = ty + titleLines.length * 88 + 34;
        subLines.forEach(function (line, idx) {
          ctx.fillText(line, 145, sy + idx * 48);
        });
      }

      /* 底部引導框 */
      var cta = ctx.createLinearGradient(100, 1430, 980, 1700);
      cta.addColorStop(0, 'rgba(168,85,247,.28)');
      cta.addColorStop(1, 'rgba(236,72,153,.16)');
      ctx.fillStyle = cta;
      roundRect(ctx, 100, 1420, 880, 310, 30);
      ctx.fill();
      ctx.strokeStyle = 'rgba(216,180,254,.45)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 43px "PingFang TC","Microsoft JhengHei",system-ui,sans-serif';
      ctx.fillText('搜尋 Circle Board', 145, 1502);
      ctx.fillStyle = '#f0abfc';
      ctx.font = '900 39px "PingFang TC","Microsoft JhengHei",system-ui,sans-serif';
      ctx.fillText('測你的同頻生活圈', 145, 1552);
      ctx.fillStyle = '#c4b5fd';
      ctx.font = '700 24px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';
      ctx.fillText(siteUrl, 145, 1602);

      /* 頁脚 */
      ctx.fillStyle = '#64748b';
      ctx.font = '700 22px system-ui,sans-serif';
      ctx.fillText('Circle Board 圈圈板 · ' + circle.code, 112, 1842);
      ctx.textAlign = 'right';
      ctx.fillText('本機生成 · 0.1 秒', 968, 1842);

      return canvas;
    } catch (e) {
      console.warn('[share_poster] poster render failed:', e);
      return null;
    }
  }

  /* ---------- 分享／下載 ---------- */
  function downloadCanvas(canvas, filename) {
    try {
      var data = canvas.toDataURL('image/png');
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
      '#cbPosterFab{position:fixed;right:22px;bottom:22px;z-index:150000;width:60px;height:60px;'
      + 'border-radius:50%;border:1px solid rgba(168,85,247,.55);background:linear-gradient(145deg,rgba(168,85,247,.96),rgba(236,72,153,.92));'
      + 'color:#fff;font-size:26px;cursor:pointer;box-shadow:0 12px 34px rgba(0,0,0,.45);transition:transform .15s,box-shadow .15s;}'
      + '#cbPosterFab:hover{transform:translateY(-2px) scale(1.03);box-shadow:0 16px 40px rgba(168,85,247,.38);}'
      + '#cbPosterFab:active{transform:scale(.96);}'
      + '#cbPosterModal{position:fixed;inset:0;z-index:200000;display:none;align-items:center;justify-content:center;padding:18px;'
      + 'background:rgba(3,5,9,.86);backdrop-filter:blur(10px);}'
      + '#cbPosterModal.show{display:flex;}'
      + '.cb-poster-card{width:min(1080px,100%);max-height:calc(100vh - 36px);overflow:auto;background:linear-gradient(160deg,#111827,#0b0f19);'
      + 'border:1px solid rgba(168,85,247,.38);border-radius:24px;box-shadow:0 30px 90px rgba(0,0,0,.65);color:#e5e7eb;}'
      + '.cb-poster-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 20px;border-bottom:1px solid rgba(255,255,255,.10);}'
      + '.cb-poster-head b{font-size:1rem;color:#f8fafc;}'
      + '.cb-poster-head small{display:block;font-size:.72rem;color:#94a3b8;font-weight:600;margin-top:2px;}'
      + '.cb-poster-close{width:38px;height:38px;border-radius:50%;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:#e5e7eb;cursor:pointer;font-size:1rem;}'
      + '.cb-poster-body{display:grid;grid-template-columns:minmax(240px,420px) 1fr;gap:20px;padding:20px;}'
      + '@media (max-width:760px){.cb-poster-body{grid-template-columns:1fr;}}'
      + '.cb-poster-preview{background:#05070c;border:1px solid rgba(255,255,255,.10);border-radius:18px;overflow:hidden;display:flex;align-items:center;justify-content:center;padding:10px;}'
      + '.cb-poster-preview img{width:100%;height:auto;max-height:72vh;object-fit:contain;border-radius:12px;box-shadow:0 18px 40px rgba(0,0,0,.55);}'
      + '.cb-poster-controls{display:flex;flex-direction:column;gap:12px;}'
      + '.cb-poster-field{display:flex;flex-direction:column;gap:6px;font-size:.78rem;font-weight:800;color:#cbd5e1;}'
      + '.cb-poster-field select,.cb-poster-field input,.cb-poster-field textarea{width:100%;box-sizing:border-box;border:1px solid rgba(255,255,255,.16);'
      + 'background:rgba(255,255,255,.05);color:#f8fafc;border-radius:12px;padding:10px 12px;font:inherit;font-size:.85rem;outline:none;}'
      + '.cb-poster-field select:focus,.cb-poster-field input:focus,.cb-poster-field textarea:focus{border-color:rgba(168,85,247,.75);'
      + 'box-shadow:0 0 0 3px rgba(168,85,247,.15);}'
      + '.cb-poster-field textarea{min-height:72px;resize:vertical;}'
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
      + '.cb-poster-inline{flex:0 0 auto;width:34px;height:34px;border-radius:12px;display:inline-flex;align-items:center;justify-content:center;'
      + 'background:rgba(168,85,247,.18);border:1px solid rgba(168,85,247,.45);font-size:.9rem;cursor:pointer;transition:.15s;}'
      + '.cb-poster-inline:hover{background:rgba(168,85,247,.34);}'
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
            '<label class="cb-poster-field">主標題<input id="cbPosterTitle" type="text" maxlength="120" /></label>' +
            '<label class="cb-poster-field">副標金句<textarea id="cbPosterSubtitle" maxlength="240"></textarea></label>' +
            '<div class="cb-poster-actions">' +
              '<button id="cbPosterDownload" type="button">⬇️ 下載 PNG</button>' +
              '<button id="cbPosterShare" type="button">📤 分享</button>' +
              '<button id="cbPosterCopy" type="button">🔗 複製連結</button>' +
            '</div>' +
            '<p id="cbPosterStatus" class="cb-poster-status">準備生成...</p>' +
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

    document.getElementById('cbPosterDownload').addEventListener('click', downloadCurrent);
    document.getElementById('cbPosterShare').addEventListener('click', shareCurrent);
    document.getElementById('cbPosterCopy').addEventListener('click', copyCurrent);
    ['cbPosterCircle', 'cbPosterTitle', 'cbPosterSubtitle'].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', function () {
        if (!currentOptions) return;
        currentOptions.circle = circleInfo(sel ? sel.value : currentOptions.circle.code);
        currentOptions.title = document.getElementById('cbPosterTitle').value || '我的 Circle Board 作品集';
        currentOptions.subtitle = document.getElementById('cbPosterSubtitle').value || '用一張海報，分享你的生活圈與創作';
        currentShareUrl = buildShareUrl(currentOptions.circle.code);
        if (regenTimer) clearTimeout(regenTimer);
        regenTimer = setTimeout(regenPoster, 180);
      });
    });
    return modal;
  }

  function regenPoster() {
    if (!currentOptions) return;
    try {
      currentCanvas = renderCirclePoster(currentOptions);
      if (!currentCanvas) {
        setPosterStatus('此瀏覽器不支持 Canvas，無法生成海報。', true);
        return;
      }
      var img = document.getElementById('cbPosterImg');
      if (img) img.src = currentCanvas.toDataURL('image/png');
      currentShareUrl = buildShareUrl(currentOptions.circle.code);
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

  function openPosterModal(options) {
    try {
      ensurePosterModal();
      var opts = options || {};
      var ctx = opts.circle ? circleInfo(opts.circle) : defaultCircle();
      currentOptions = {
        circle: ctx,
        title: String(opts.title || ctx.name || '我的 Circle Board 作品集').slice(0, 120),
        subtitle: String(opts.subtitle || '用一張海報，分享你的生活圈與創作').slice(0, 240),
        siteUrl: SITE_URL,
        mode: opts.mode || '',
        creatorName: opts.creatorName || '',
        works: (Array.isArray(opts.works) ? opts.works : []).slice(0, 3).map(function (w) {
          return typeof w === 'string' ? { title: w, category: '', excerpt: '' } : (w || {});
        })
      };
      window.__lastPosterOptions = currentOptions;
      currentShareUrl = buildShareUrl(currentOptions.circle.code);

      var sel = document.getElementById('cbPosterCircle');
      if (sel) sel.value = currentOptions.circle.code;
      var titleEl = document.getElementById('cbPosterTitle');
      var subEl = document.getElementById('cbPosterSubtitle');
      if (titleEl) titleEl.value = currentOptions.title;
      if (subEl) subEl.value = currentOptions.subtitle;

      currentCanvas = renderCirclePoster(currentOptions);
      if (currentCanvas) {
        var img = document.getElementById('cbPosterImg');
        if (img) img.src = currentCanvas.toDataURL('image/png');
        setPosterStatus('已生成 1080×1920 PNG · ' + currentOptions.circle.emoji + ' ' + currentOptions.circle.name);
      } else {
        setPosterStatus('此瀏覽器不支持 Canvas，無法生成海報。', true);
      }
      modal.classList.add('show');
      modal.scrollTop = 0;
    } catch (e) {
      console.warn('[share_poster] open modal failed:', e);
      setPosterStatus('開啟海報失敗：' + (e && e.message ? e.message : 'unknown'), true);
    }
  }

  function closePosterModal() {
    if (modal) modal.classList.remove('show');
  }

  function downloadCurrent() {
    try {
      if (!currentCanvas) { setPosterStatus('尚未生成海報，請稍候。', true); return; }
      if (downloadCanvas(currentCanvas, 'circle-board-poster-' + currentOptions.circle.code + '.png')) {
        setPosterStatus('✅ 已下載 1080×1920 PNG');
      }
    } catch (e) {
      setPosterStatus('下載失敗：' + (e && e.message ? e.message : 'unknown'), true);
    }
  }

  function copyCurrent() {
    try {
      if (!currentShareUrl) currentShareUrl = buildShareUrl(currentOptions ? currentOptions.circle.code : DEFAULT_CIRCLE);
      copyText(currentShareUrl).then(function (ok) {
        setPosterStatus(ok ? '✅ 已複製分享連結（?circle=&src=poster）' : '複製失敗，請手動複製', !ok);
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
  function ensureFab() {
    if (document.getElementById('cbPosterFab')) return;
    try {
      var b = document.createElement('button');
      b.id = 'cbPosterFab';
      b.type = 'button';
      b.title = '📸 生成限動海報';
      b.setAttribute('aria-label', '生成限動海報');
      b.textContent = '📸';
      b.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        openPosterModal(pageContext());
      });
      document.body.appendChild(b);
    } catch (e) {
      console.warn('[share_poster] fab failed:', e);
    }
  }

  function addInlineToCard(card) {
    if (!card || card.getAttribute('data-poster-inline') === '1') return;
    var span = document.createElement('span');
    span.className = 'cb-poster-inline';
    span.setAttribute('role', 'button');
    span.tabIndex = 0;
    span.setAttribute('data-poster-inline', '1');
    span.title = '📸 生成限動海報';
    span.textContent = '📸';
    card.appendChild(span);
    card.setAttribute('data-poster-inline', '1');
  }

  function scanGuideCards() {
    try {
      var root = document.getElementById('cbColumns') || document.body;
      var cards = root.querySelectorAll('.cb-col-card');
      for (var i = 0; i < cards.length; i++) addInlineToCard(cards[i]);
    } catch (e) {}
  }

  function scheduleGuideScan() {
    if (guideScanTimer) return;
    guideScanTimer = setTimeout(function () {
      guideScanTimer = null;
      scanGuideCards();
    }, 120);
  }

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

  function onGlobalClick(e) {
    try {
      var el = e.target && e.target.closest ? e.target.closest('[data-poster-inline]') : null;
      if (!el) return;
      e.preventDefault();
      e.stopPropagation();
      var card = el.closest ? el.closest('.cb-col-card') : null;
      if (!card) return;
      var titleEl = card.querySelector('b');
      var descEl = card.querySelector('.cb-col-desc');
      openPosterModal({
        circle: defaultCircle(),
        title: titleEl ? titleEl.textContent.trim() : 'Circle Board 指南',
        subtitle: descEl ? descEl.textContent.trim().slice(0, 240) : '用 Circle Board 探索你的同頻生活圈'
      });
    } catch (err) {}
  }

  function onGlobalKeydown(e) {
    try {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var el = e.target && e.target.closest ? e.target.closest('[data-poster-inline]') : null;
      if (!el) return;
      e.preventDefault();
      el.click();
    } catch (err) {}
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

  /* ---------- 啟動 ---------- */
  function boot() {
    try {
      ensureFab();
      scanGuideCards();
      ensurePortfolioButton();
      ensureQuizButton();
      showWelcomeCapsule();

      if (window.MutationObserver) {
        var mo = new MutationObserver(function (mutations) {
          for (var i = 0; i < mutations.length; i++) {
            var m = mutations[i];
            if (m.type === 'childList') {
              if (m.addedNodes && m.addedNodes.length) {
                scheduleGuideScan();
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

      document.addEventListener('click', onGlobalClick);
      document.addEventListener('keydown', onGlobalKeydown);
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
