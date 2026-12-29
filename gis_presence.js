/* gis_presence.js — v20261229_1
 * 獨立水密隔艙：Google GIS 個人名片 + 零 DB 寫入的同頻共聽呼吸燈。
 * 鐵律：
 *   - 不呼叫 Supabase OAuth 登入 / signOut；不修改 Auth 流程。
 *   - 不做 Supabase 資料庫寫入（不使用 Supabase from/insert/update/upsert/delete）。
 *   - 只在用戶瀏覽器本地運行；Google 憑證僅解碼 name/picture/email_verified。
 *   - 若未配置 Google Client ID，自動以本地個人名片降級，零報錯。
 *   - Google Client ID 可由 window.CB_GOOGLE_CLIENT_ID、data-google-client-id 或 meta[name="cb-google-client-id"] 提供。
 *   - 廣播/presence 只用 memory channel；無連線時本機心跳保底。
 *   - 新功能獨立 IIFE + try/catch；失敗不影響核心討論牆。
 */
(function () {
  'use strict';
  if (window.__cbGisPresence) { return; }
  window.__cbGisPresence = true;

  var KEY = 'cb_honor_curator';
  var FOLIO_SYNC_KEY = 'cb_honor_folio_sync';
  var CHANNEL = 'cb:live_listening';
  var SELF_PEER = 'cb-local';
  var HEARTBEAT_MS = 8000;

  var ui = null;
  var localCurator = null;
  var gisPromise = null;
  var gisInitialized = false;
  var gisRendered = false;
  var realtime = false;
  var localTimer = null;
  var realtimeTimer = null;
  var peers = Object.create(null);
  var lastPeerAt = 0;
  var mediaObserver = null;
  var mediaResizeObserver = null;
  var mediaRaf = null;
  var folioSyncTimer = null;
  var folioTimeoutTimer = null;
  var folioObserver = null;

  /* ---------------- SafeStorage（localStorage + memory fallback） ---------------- */
  var memoryStore = Object.create(null);

  function storeGet(key) {
    try {
      var v = window.localStorage.getItem(key);
      return v === null ? (memoryStore[key] || null) : v;
    } catch (e) {
      return memoryStore[key] || null;
    }
  }

  function storeSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
      memoryStore[key] = value;
      return true;
    } catch (e) {
      memoryStore[key] = value;
      return false;
    }
  }

  function storeRemove(key) {
    try {
      window.localStorage.removeItem(key);
    } catch (e) { /* ignore */ }
    delete memoryStore[key];
  }

  /* ---------------- 本機名片資料 ---------------- */
  function readCurator() {
    try {
      var raw = storeGet(KEY);
      if (!raw) { return null; }
      var d = JSON.parse(raw);
      if (!d || typeof d !== 'object') { return null; }
      var name = String(d.name || '').trim().slice(0, 60);
      if (!name) { return null; }
      return {
        name: name,
        picture: String(d.picture || ''),
        email_verified: d.email_verified === true,
        at: Number(d.at) || 0,
        provider: d.provider === 'google' ? 'google' : 'local',
        avatar: String(d.avatar || '')
      };
    } catch (e) {
      return null;
    }
  }

  function writeCurator(d) {
    var payload = {
      name: String(d.name || '').trim().slice(0, 60),
      picture: String(d.picture || ''),
      email_verified: d.email_verified === true,
      at: Number(d.at) || Date.now(),
      provider: d.provider === 'google' ? 'google' : 'local',
      avatar: String(d.avatar || '')
    };
    return storeSet(KEY, JSON.stringify(payload));
  }

  function clearCurator() {
    storeRemove(KEY);
    localCurator = null;
    renderHonor();
    updateFolio();
  }

  function makeLocalCurator() {
    var names = ['🌙 深夜音樂人', '✨ 夜光分享者', '🪐 星際分享者', '🎧 深夜同頻分享者', '🌌 微光分享者'];
    var avatars = ['🌙', '✨', '🪐', '🎧', '🌌', '💡', '🕯️', '🌠'];
    return {
      name: names[Math.floor(Math.random() * names.length)],
      picture: '',
      email_verified: false,
      at: Date.now(),
      provider: 'local',
      avatar: avatars[Math.floor(Math.random() * avatars.length)]
    };
  }

  function safeAvatarUrl(value) {
    try {
      var s = String(value || '');
      if (!s) { return ''; }
      if (s.indexOf('data:image/') === 0) { return s; }
      var u = new URL(s, window.location.href);
      return (u.protocol === 'https:' || u.protocol === 'http:') ? u.href : '';
    } catch (e) {
      return '';
    }
  }

  function makeAvatar(c, sizeClass) {
    sizeClass = sizeClass || 'w-8 h-8 text-sm';
    var wrap = document.createElement('span');
    wrap.className = 'cb-honor-avatar ' + sizeClass + (sizeClass.indexOf('w-16') !== -1 ? ' is-lg' : '');
    var url = safeAvatarUrl(c.picture);
    if (url) {
      var img = document.createElement('img');
      img.src = url;
      img.alt = '';
      img.loading = 'lazy';
      img.referrerPolicy = 'no-referrer';
      img.addEventListener('error', function () {
        wrap.innerHTML = '';
        wrap.textContent = c.avatar || initials(c.name);
        wrap.className = 'cb-honor-avatar cb-honor-avatar-fallback ' + sizeClass;
      });
      wrap.appendChild(img);
      return wrap;
    }
    wrap.textContent = c.avatar || initials(c.name);
    wrap.className = 'cb-honor-avatar cb-honor-avatar-fallback ' + sizeClass;
    return wrap;
  }

  function initials(name) {
    var s = String(name || '').trim();
    if (!s) { return '✨'; }
    if (/^[\uD800-\uDBFF][\uDC00-\uDFFF]$/.test(s)) { return s; }
    return Array.from(s).slice(0, 1).join('').toUpperCase();
  }

  /* ---------------- Google GIS / JWT ---------------- */
  function getClientId() {
    try {
      return window.CB_GOOGLE_CLIENT_ID ||
        (document.currentScript && document.currentScript.getAttribute('data-google-client-id')) ||
        (document.querySelector('meta[name="cb-google-client-id"]') || {}).content ||
        '';
    } catch (e) {
      return '';
    }
  }

  function hasClientId() {
    return String(getClientId() || '').trim().length > 0;
  }

  function decodeJwt(token) {
    if (typeof token !== 'string' || token.split('.').length < 2) { throw new Error('invalid credential'); }
    var base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4) { base64 += '='; }
    var binary = atob(base64);
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i++) { bytes[i] = binary.charCodeAt(i); }
    var text = (typeof TextDecoder !== 'undefined')
      ? new TextDecoder().decode(bytes)
      : decodeURIComponent(escape(binary));
    return JSON.parse(text);
  }

  function loadGis() {
    if (hasClientId() === false) { return Promise.reject(new Error('no google client id')); }
    if (window.google && window.google.accounts && window.google.accounts.id) { return Promise.resolve(); }
    if (gisPromise) { return gisPromise; }
    gisPromise = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      s.onload = function () {
        if (window.google && window.google.accounts && window.google.accounts.id) { resolve(); }
        else { reject(new Error('gis api unavailable')); }
      };
      s.onerror = function () { reject(new Error('gis load failed')); };
      document.head.appendChild(s);
      setTimeout(function () { reject(new Error('gis timeout')); }, 10000);
    });
    return gisPromise;
  }

  function handleCredential(response) {
    try {
      var payload = decodeJWT(response && response.credential);
      if (!payload) {
        setNotice('Google 憑證解析失敗，已改用本地名片。');
        refreshLocal();
        return;
      }
      if (getClientId() && payload.aud !== getClientId()) {
        setNotice('Google 登入來源驗證失敗，已改用本地名片。');
        refreshLocal();
        return;
      }
      if (payload.email_verified !== true) {
        setNotice('Google 帳號尚未驗證，已改用本地名片。');
        refreshLocal();
        return;
      }
      var curator = {
        name: String(payload.name || '').trim().slice(0, 60) || '✨ 深夜音樂人',
        picture: safeAvatarUrl(payload.picture),
        email_verified: true,
        at: Date.now(),
        provider: 'google',
        avatar: ''
      };
      writeCurator(curator);
      localCurator = readCurator();
      renderHonor();
      updateFolio();
      setNotice('已帶入本地個人名片，未寫入 Supabase DB。');
    } catch (e) {
      setNotice('Google 憑證解析失敗，已改用本地名片。');
      refreshLocal();
    }
  }

  function ensureGisInitialized() {
    if (gisInitialized) { return Promise.resolve(); }
    if (!window.google || !window.google.accounts || !window.google.accounts.id) {
      return Promise.reject(new Error('gis not ready'));
    }
    gisInitialized = true;
    try {
      window.google.accounts.id.initialize({
        client_id: getClientId(),
        callback: handleCredential,
        ux_mode: 'popup',
        auto_select: false,
        cancel_on_tap_outside: false,
        context: 'signin'
      });
      return Promise.resolve();
    } catch (e) {
      gisInitialized = false;
      return Promise.reject(e);
    }
  }

  function renderGisButton() {
    if (!hasClientId()) { return false; }
    var host = document.getElementById('cbHonorGisHost');
    if (!host) { return false; }
    if (gisRendered) { return true; }
    try {
      if (!window.google || !window.google.accounts || !window.google.accounts.id) {
        loadGis().then(function () {
          try {
            window.google.accounts.id.initialize({
              client_id: getClientId(),
              callback: handleCredential,
              ux_mode: 'popup',
              auto_select: false,
              cancel_on_tap_outside: false,
              context: 'signin'
            });
            gisInitialized = true;
            window.google.accounts.id.renderButton(host, {
              theme: 'outline', size: 'large', text: 'signin_with', shape: 'pill', locale: 'zh-TW', width: 280
            });
            gisRendered = true;
          } catch (e) {
            setNotice('Google 登入元件載入失敗，已改用本地名片。');
          }
        }).catch(function () {
          setNotice('Google 登入元件載入失敗，已改用本地名片。');
        });
        return true;
      }
      if (!gisInitialized) {
        ensureGisInitialized().then(function () {
          try {
            window.google.accounts.id.renderButton(host, {
              theme: 'outline',
              size: 'large',
              text: 'signin_with',
              shape: 'pill',
              locale: 'zh-TW',
              width: 280
            });
            gisRendered = true;
          } catch (e) {
            setNotice('Google 登入元件載入失敗，已改用本地名片。');
          }
        }).catch(function () {
          setNotice('Google 登入元件載入失敗，已改用本地名片。');
        });
      } else {
        window.google.accounts.id.renderButton(host, {
          theme: 'outline', size: 'large', text: 'signin_with', shape: 'pill', locale: 'zh-TW', width: 280
        });
        gisRendered = true;
      }
      return true;
    } catch (e) {
      setNotice('Google 登入元件載入失敗，已改用本地名片。');
      return false;
    }
  }

  /* ---------------- UI ---------------- */
  function css() {
    return `
      #cbHonorRoot{all:initial; display:block;}
      #cbHonorRoot *{box-sizing:border-box;}
      #cbHonorRoot [hidden]{display:none !important;}
      #cbHonorRoot button{font:inherit;}
      #cbQuickActions .cb-honor-pill,#cbQuickActions .cb-live-pill{position:static!important;left:auto!important;right:auto!important;bottom:auto!important;width:100%!important;max-width:none!important;margin:0;border-radius:14px;box-shadow:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;}
      #cbQuickActions .cb-honor-popover,#cbQuickActions .cb-live-panel{position:static!important;left:auto!important;right:auto!important;bottom:auto!important;width:100%!important;max-width:none!important;margin:8px 0 0!important;}
      .cb-honor-pill{
        position:fixed; left:16px; bottom:16px; z-index:99997;
        display:flex; align-items:center; gap:8px;
        max-width:min(240px, calc(100vw - 32px));
        padding:7px 9px 7px 7px;
        border-radius:999px;
        color:#e2e8f0;
        background:rgba(10,12,20,.88);
        border:1px solid rgba(167,139,250,.38);
        box-shadow:0 12px 40px rgba(0,0,0,.55), 0 0 24px rgba(167,139,250,.16);
        backdrop-filter:blur(14px); -webkit-backdrop-filter:blur(14px);
        font-size:12px; line-height:1.25;
      }
      .cb-honor-pill.is-local{border-color:rgba(52,211,153,.42); box-shadow:0 12px 40px rgba(0,0,0,.55), 0 0 24px rgba(52,211,153,.16);}
      .cb-honor-avatar{flex:0 0 auto; width:30px; height:30px; border-radius:999px; overflow:hidden; display:inline-flex; align-items:center; justify-content:center; background:linear-gradient(135deg,#7c3aed,#0ea5e9); color:#fff; font-weight:900; font-size:14px; border:1px solid rgba(255,255,255,.22);}
      .cb-honor-avatar.is-lg{width:64px; height:64px; font-size:24px;}
      .cb-honor-avatar img{width:100%; height:100%; object-fit:cover; display:block;}
      .cb-honor-copy{min-width:0; flex:1 1 auto;}
      .cb-honor-kicker{display:block; font-size:9px; letter-spacing:.08em; color:#a78bfa; text-transform:uppercase;}
      .cb-honor-name{display:block; font-weight:900; color:#f8fafc; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:170px;}
      .cb-honor-btn{flex:0 0 auto; border:1px solid rgba(148,163,184,.28); background:rgba(15,23,42,.72); color:#cbd5e1; border-radius:999px; padding:5px 8px; font-size:11px; font-weight:700; cursor:pointer;}
      .cb-honor-btn:hover{background:rgba(124,58,237,.24); border-color:rgba(167,139,250,.55); color:#fff;}
      .cb-honor-btn.primary{background:linear-gradient(135deg,#7c3aed,#0ea5e9); border-color:transparent; color:#fff;}
      .cb-honor-popover{
        position:fixed; left:16px; bottom:84px; z-index:99998;
        width:min(340px, calc(100vw - 32px));
        padding:12px; border-radius:18px;
        background:rgba(9,12,20,.96);
        border:1px solid rgba(167,139,250,.35);
        box-shadow:0 24px 80px rgba(0,0,0,.7), 0 0 40px rgba(167,139,250,.14);
        color:#e2e8f0; font-size:12px; line-height:1.5;
      }
      .cb-honor-popover-title{font-weight:900; color:#f8fafc; margin-bottom:6px;}
      .cb-honor-gis-host{width:100%; min-height:44px; display:flex; align-items:center; justify-content:center;}
      .cb-honor-note{margin:8px 0 0; color:#94a3b8; font-size:11px;}
      #cbHonorRoot.has-dock .cb-honor-pill,
      #cbHonorRoot.has-dock .cb-live-pill{bottom:var(--cb-bottom-offset,84px);}
      #cbHonorRoot.has-dock .cb-honor-popover,
      #cbHonorRoot.has-dock .cb-live-panel{bottom:calc(var(--cb-bottom-offset,84px) + 68px);}
      .cb-honor-folio-badge{
        display:inline-flex; align-items:center; gap:6px;
        margin:0 0 8px; padding:5px 9px; border-radius:999px;
        background:rgba(52,211,153,.14); border:1px solid rgba(52,211,153,.38);
        color:#a7f3d0; font-size:11px; font-weight:800;
      }
      .cb-honor-folio-sync{
        display:flex; align-items:center; gap:8px;
        margin:10px 0 0; padding:10px; border-radius:12px;
        background:rgba(52,211,153,.08); border:1px solid rgba(52,211,153,.30);
        color:#a7f3d0; font-size:12px; line-height:1.4;
      }
      .cb-honor-folio-sync input{flex:0 0 auto;width:16px;height:16px;accent-color:#34d399;cursor:pointer;}
      .cb-honor-folio-sync-status{margin:6px 0 0;color:#94a3b8;font-size:11px;line-height:1.4;}
      .cb-live-pill{
        position:fixed; right:16px; bottom:16px; z-index:99997;
        display:flex; align-items:center; gap:7px;
        max-width:min(210px, calc(100vw - 32px));
        padding:8px 11px; border-radius:999px;
        color:#e2e8f0; font-size:11px; font-weight:800;
        background:rgba(8,11,18,.9);
        border:1px solid rgba(56,189,248,.35);
        box-shadow:0 12px 40px rgba(0,0,0,.6), 0 0 22px rgba(56,189,248,.16);
        backdrop-filter:blur(14px); -webkit-backdrop-filter:blur(14px);
        cursor:pointer; text-align:left;
      }
      .cb-live-dot{width:8px; height:8px; flex:0 0 auto; border-radius:999px; background:#34d399; box-shadow:0 0 12px #34d399;}
      .cb-live-text{white-space:nowrap; overflow:hidden; text-overflow:ellipsis;}
      .cb-live-panel{
        position:fixed; right:16px; bottom:84px; z-index:99998;
        width:min(360px, calc(100vw - 32px));
        padding:12px; border-radius:18px;
        background:rgba(8,11,18,.97);
        border:1px solid rgba(56,189,248,.35);
        box-shadow:0 24px 80px rgba(0,0,0,.72), 0 0 40px rgba(56,189,248,.14);
        color:#e2e8f0; font-size:12px; line-height:1.5;
      }
      .cb-live-head{font-weight:900; color:#f8fafc; margin-bottom:4px;}
      .cb-live-status{color:#bae6fd; margin-bottom:6px;}
      .cb-live-list{display:flex; flex-direction:column; gap:4px; margin:6px 0 8px;}
      .cb-live-item{padding:5px 8px; border-radius:10px; background:rgba(15,23,42,.72); border:1px solid rgba(148,163,184,.16); color:#cbd5e1;}
      .cb-live-note{margin:0; color:#94a3b8; font-size:11px;}
      @media (max-width:480px){
        .cb-honor-pill{left:10px; bottom:10px; max-width:calc(50vw - 34px); padding:6px 7px 6px 6px;}
        .cb-live-pill{right:10px; bottom:10px; max-width:calc(50vw - 34px); padding:7px 9px;}
        .cb-honor-popover,.cb-live-panel{left:10px; right:10px; bottom:76px; width:auto;}
        #cbHonorRoot.has-dock .cb-honor-pill,
        #cbHonorRoot.has-dock .cb-live-pill{bottom:var(--cb-bottom-offset,76px);}
        #cbHonorRoot.has-dock .cb-honor-popover,
        #cbHonorRoot.has-dock .cb-live-panel{bottom:calc(var(--cb-bottom-offset,76px) + 66px);}
      }
      #cbHonorRoot.has-mini .cb-honor-pill{bottom:104px;}
      #cbHonorRoot.has-mini .cb-live-pill{bottom:104px;}
      #cbHonorRoot.has-mini .cb-honor-popover{bottom:172px;}
      #cbHonorRoot.has-mini .cb-live-panel{bottom:172px;}
    `;
  }

  function buildUI() {
    if (ui) { return; }
    ui = {};
    var root = document.createElement('div');
    root.id = 'cbHonorRoot';
    root.setAttribute('data-cb-honor', 'root');
    root.innerHTML = '<style>' + css() + '</style>' +
      '<div id="cbHonorPill" class="cb-honor-pill" hidden></div>' +
      '<div id="cbHonorPopover" class="cb-honor-popover" hidden>' +
        '<div class="cb-honor-popover-title">✨ 建立個人名片</div>' +
        '<div id="cbHonorGisHost" class="cb-honor-gis-host"></div>' +
        '<button type="button" class="cb-honor-btn" data-cb-honor-action="local">✨ 快速建立本地個人名片（免登入）</button>' +
        '<button type="button" class="cb-honor-btn" data-cb-honor-action="logout">清除本機個人名片</button>' +
        '<p class="cb-honor-note">免註冊、僅存於本機瀏覽器，完全不佔用雲端空間</p>' +
      '</div>' +
      '<div id="cbLivePill" class="cb-live-pill" role="button" tabindex="0" aria-label="查看同頻共聽狀態">' +
        '<span class="cb-live-dot"></span><span id="cbLiveText" class="cb-live-text">🎧 同頻聽歌氛圍 · 深夜聽歌中</span>' +
      '</div>' +
      '<div id="cbLivePanel" class="cb-live-panel" hidden>' +
        '<div class="cb-live-head">🎧 同頻共聽呼吸燈</div>' +
        '<div id="cbLiveStatus" class="cb-live-status">🎧 同頻聽歌氛圍 · 深夜聽歌中</div>' +
        '<div id="cbLiveList" class="cb-live-list"></div>' +
        '<p id="cbLiveNote" class="cb-live-note">記憶體廣播 · 零 Supabase DB 寫入</p>' +
      '</div>';
    document.body.appendChild(root);
    ui.root = root;
    ui.pill = document.getElementById('cbHonorPill');
    ui.popover = document.getElementById('cbHonorPopover');
    ui.livePill = document.getElementById('cbLivePill');
    ui.liveText = document.getElementById('cbLiveText');
    ui.livePanel = document.getElementById('cbLivePanel');
    ui.liveStatus = document.getElementById('cbLiveStatus');
    ui.liveList = document.getElementById('cbLiveList');
    ui.liveNote = document.getElementById('cbLiveNote');

    /* 邊緣浮動元件全部收進 #cbQuickActions 百寶箱；舊瀏覽器/尚未建立時退回 body。 */
    var liveSlot = document.getElementById('cbQuickLiveSlot');
    if (liveSlot) {
      liveSlot.appendChild(ui.livePill);
      liveSlot.appendChild(ui.livePanel);
    }
    var honorSlot = document.getElementById('cbQuickHonorSlot');
    if (honorSlot) honorSlot.appendChild(root);
    else if (root.parentNode !== document.body) document.body.appendChild(root);

    ui.pill.addEventListener('click', function (e) {
      var action = e.target && e.target.closest ? e.target.closest('[data-cb-honor-action]') : null;
      if (!action) {
        if (!ui.pill.classList.contains('is-local')) { openHonorPopover(); }
        return;
      }
      handleHonorAction(action.getAttribute('data-cb-honor-action'));
    });
    ui.popover.addEventListener('click', function (e) {
      var action = e.target && e.target.closest ? e.target.closest('[data-cb-honor-action]') : null;
      if (action) { handleHonorAction(action.getAttribute('data-cb-honor-action')); }
    });
    ui.livePill.addEventListener('click', function () { ui.livePanel.hidden = !ui.livePanel.hidden; });
    ui.livePill.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ui.livePanel.hidden = !ui.livePanel.hidden; }
    });
    document.addEventListener('click', function (e) {
      if (!ui.popover.hidden && !ui.popover.contains(e.target) && !ui.pill.contains(e.target)) { ui.popover.hidden = true; }
      if (!ui.livePanel.hidden && !ui.livePanel.contains(e.target) && !ui.livePill.contains(e.target)) { ui.livePanel.hidden = true; }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { ui.popover.hidden = true; ui.livePanel.hidden = true; }
    });
    window.addEventListener('beforeunload', function () {
      if (localTimer) { clearInterval(localTimer); localTimer = null; }
      if (realtimeTimer) { clearInterval(realtimeTimer); realtimeTimer = null; }
      cleanupRealtime();
    });
    window.addEventListener('pagehide', cleanupRealtime);
    updateLive();
    renderHonor();
  }

  function openHonorPopover() {
    if (!ui) { buildUI(); }
    if (ui.pill.classList.contains('is-local')) { return; }
    ui.popover.hidden = false;
    if (hasClientId()) { renderGisButton(); }
  }

  function handleHonorAction(action) {
    if (action === 'start') {
      if (hasClientId()) { openHonorPopover(); }
      else { refreshLocal(); }
    } else if (action === 'google') {
      openHonorPopover();
    } else if (action === 'local' || action === 'refresh') {
      refreshLocal();
    } else if (action === 'logout') {
      clearCurator();
    }
  }

  function renderHonor() {
    if (!ui) { buildUI(); }
    localCurator = readCurator();
    ui.pill.innerHTML = '';
    ui.pill.classList.toggle('is-local', !!localCurator);
    if (localCurator) {
      ui.pill.classList.add('is-local');
      ui.pill.appendChild(makeAvatar(localCurator, 'cb-honor-avatar'));
      var copy = document.createElement('span');
      copy.className = 'cb-honor-copy';
      var kicker = document.createElement('span');
      kicker.className = 'cb-honor-kicker';
      kicker.textContent = '✨ 個人名片：';
      var name = document.createElement('span');
      name.className = 'cb-honor-name';
      name.textContent = localCurator.name;
      copy.appendChild(kicker);
      copy.appendChild(name);
      ui.pill.appendChild(copy);
      var refresh = document.createElement('button');
      refresh.type = 'button';
      refresh.className = 'cb-honor-btn';
      refresh.setAttribute('data-cb-honor-action', 'refresh');
      refresh.title = '更新名片';
      refresh.textContent = '✨';
      ui.pill.appendChild(refresh);
      var logout = document.createElement('button');
      logout.type = 'button';
      logout.className = 'cb-honor-btn';
      logout.setAttribute('data-cb-honor-action', 'logout');
      logout.title = '清除本機個人名片';
      logout.textContent = '清除';
      ui.pill.appendChild(logout);
    } else {
      var start = document.createElement('button');
      start.type = 'button';
      start.className = 'cb-honor-btn primary';
      start.setAttribute('data-cb-honor-action', 'start');
      start.textContent = hasClientId() ? '✨ Google 快速建立個人名片' : '✨ 快速建立本地個人名片（免登入）';
      ui.pill.appendChild(start);
    }
    ui.pill.hidden = false;
    ui.popover.hidden = true;
  }

  function refreshLocal() {
    var c = makeLocalCurator();
    writeCurator(c);
    localCurator = readCurator();
    renderHonor();
    updateFolio();
  }

  function logoutCurator() {
    clearCurator();
    try {
      if (window.google && window.google.accounts && window.google.accounts.id && window.google.accounts.id.disableAutoSelect) {
        window.google.accounts.id.disableAutoSelect();
      }
    } catch (e) { /* ignore */ }
  }

  function setNotice(message) {
    try {
      var el = document.getElementById('cbHonorNotice');
      if (!el) {
        el = document.createElement('div');
        el.id = 'cbHonorNotice';
        el.className = 'cb-honor-note';
        el.style.position = 'fixed';
        el.style.left = '16px';
        el.style.bottom = '150px';
        el.style.zIndex = '99999';
        el.style.maxWidth = 'min(340px, calc(100vw - 32px))';
        el.style.padding = '8px 11px';
        el.style.borderRadius = '12px';
        el.style.background = 'rgba(9,12,20,.96)';
        el.style.border = '1px solid rgba(167,139,250,.35)';
        el.style.color = '#e2e8f0';
        el.style.boxShadow = '0 12px 40px rgba(0,0,0,.55)';
        document.body.appendChild(el);
      }
      el.textContent = message;
      setTimeout(function () { if (el && el.parentNode) { el.remove(); } }, 5000);
    } catch (e) { /* ignore */ }
  }

  /* ---------------- 作品集名片同步 ---------------- */
  function scheduleMediaOffsets() {
    if (mediaRaf) { return; }
    var raf = window.requestAnimationFrame || function (cb) { return setTimeout(cb, 16); };
    mediaRaf = raf(function () { mediaRaf = null; syncMediaOffsets(); });
  }

  function observeMediaNode(el) {
    if (!el || !mediaResizeObserver) { return; }
    if (el.getAttribute('data-cb-media-observed') === '1') { return; }
    el.setAttribute('data-cb-media-observed', '1');
    try { mediaResizeObserver.observe(el); } catch (e) { /* ignore */ }
  }

  function syncMediaOffsets() {
    try {
      var dock = document.querySelector('#cbMediaSearchDock');
      var mini = document.getElementById('addonMiniPlayer');
      var dockOpen = !!(dock && dock.classList.contains('is-open') && getComputedStyle(dock).display !== 'none');
      var miniVisible = !!(mini && !mini.hidden && getComputedStyle(mini).display !== 'none');
      var dockOffset = dockOpen ? Math.max(0, window.innerHeight - dock.getBoundingClientRect().top + 10) : 0;
      var miniOffset = miniVisible ? Math.max(0, window.innerHeight - mini.getBoundingClientRect().top + 10) : 0;
      var h = Math.max(dockOffset, miniOffset);
      if (ui.root) {
        if (h > 0) {
          ui.root.style.setProperty('--cb-bottom-offset', h + 'px');
          ui.root.classList.add('has-dock');
        } else {
          ui.root.style.removeProperty('--cb-bottom-offset');
          ui.root.classList.remove('has-dock');
        }
      }
      observeMediaNode(dock);
      observeMediaNode(mini);
    } catch (e) { /* ignore */ }
  }

  function startMediaObservers() {
    try {
      if (mediaObserver) { return; }
      mediaObserver = new MutationObserver(scheduleMediaOffsets);
      mediaObserver.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'id', 'style', 'hidden'] });
      if ('ResizeObserver' in window) { mediaResizeObserver = new ResizeObserver(scheduleMediaOffsets); }
      syncMediaOffsets();
    } catch (e) { /* ignore */ }
  }

  function currentUserId() {
    try {
      var cu = window.currentUser;
      return cu && cu.id ? cu.id : null;
    } catch (e) {
      return null;
    }
  }

  function isOwnerPortfolio() {
    try {
      var uid = window.__addonCreatorUid;
      var me = currentUserId();
      return !!(uid && me && uid === me);
    } catch (e) {
      return false;
    }
  }

  function folioSyncEnabled() {
    try { return storeGet(FOLIO_SYNC_KEY) === '1'; } catch (e) { return false; }
  }

  function setFolioSyncEnabled(on) {
    try { storeSet(FOLIO_SYNC_KEY, on ? '1' : '0'); } catch (e) { /* ignore */ }
  }

  function ensureFolioSyncToggle() {
    try {
      var drawer = document.getElementById('addonSettingsDrawer');
      if (!drawer) { return; }
      if (document.getElementById('cbHonorFolioSyncSection')) { return; }
      var section = document.createElement('section');
      section.className = 'addon-settings-section';
      section.id = 'cbHonorFolioSyncSection';
      section.innerHTML = '<p class="addon-settings-label">🌙 作品集名片同步<small>預設只顯示榮譽徽章；開啟後才覆寫作品集名稱/頭像。</small></p>' +
        '<label class="cb-honor-folio-sync"><input type="checkbox" id="cbHonorFolioSyncToggle"><span>同步套用為作品集頭像/暱稱</span></label>' +
        '<p id="cbHonorFolioSyncStatus" class="cb-honor-folio-sync-status"></p>';
      var body = drawer.querySelector('.addon-settings-body');
      if (body) { body.appendChild(section); } else { drawer.appendChild(section); }
      var tb = document.getElementById('cbHonorFolioSyncToggle');
      if (tb) {
        tb.checked = folioSyncEnabled();
        tb.addEventListener('change', function () {
          setFolioSyncEnabled(tb.checked === true);
          updateFolio();
        });
      }
      updateFolio();
    } catch (e) { /* ignore */ }
  }

  function ensureFolioBadge() {
    try {
      var modal = document.getElementById('addonPortfolioModal');
      if (!modal) { return; }
      var badge = document.getElementById('cbHonorFolioBadge');
      if (!badge) {
        badge = document.createElement('div');
        badge.id = 'cbHonorFolioBadge';
        badge.className = 'cb-honor-folio-badge';
        badge.textContent = '🌙 本地個人名片';
        var topbar = modal.querySelector('.addon-folio-topbar');
        if (topbar) { topbar.appendChild(badge); }
        else { modal.insertBefore(badge, modal.firstChild); }
      }
      updateFolio();
    } catch (e) { /* ignore */ }
  }

  function updateFolio() {
    try {
      var modal = document.getElementById('addonPortfolioModal');
      if (!modal || modal.classList.contains('hidden')) { return; }
      ensureFolioSyncToggle();
      var badge = document.getElementById('cbHonorFolioBadge');
      var owner = isOwnerPortfolio();
      if (badge) { badge.hidden = !localCurator || !owner; }
      if (!owner) {
        window.__cbHonorFolioApplied = false;
        window.__cbHonorFolioOriginals = null;
        return;
      }
      var syncStatus = document.getElementById('cbHonorFolioSyncStatus');
      if (syncStatus) {
        syncStatus.textContent = !localCurator || !owner
          ? '需為作品集擁有者才可套用。'
          : (folioSyncEnabled() ? '已開啟：目前將套用本地個人名片。' : '預設僅顯示徽章；未覆蓋原名稱/頭像。');
      }
      if (!localCurator || !owner) { return; }
      var nameEl = document.getElementById('addonAuthorName');
      var avatarContainer = document.getElementById('addonAuthorAvatarContainer');
      if (!nameEl || !avatarContainer) { return; }
      if (folioSyncEnabled()) {
        if (!window.__cbHonorFolioOriginals) {
          window.__cbHonorFolioOriginals = { name: nameEl.textContent, avatar: avatarContainer.innerHTML };
        }
        window.__cbHonorFolioApplied = true;
        var expected = localCurator.name + ' 的 AI 藝術與應用展覽館';
        if (nameEl.textContent !== expected) { nameEl.textContent = expected; }
        var first = avatarContainer.firstChild;
        if (!first || first.getAttribute('data-cb-honor-avatar') !== '1') {
          avatarContainer.innerHTML = '';
          var av = makeAvatar(localCurator, 'w-16 h-16 text-2xl');
          av.setAttribute('data-cb-honor-avatar', '1');
          avatarContainer.appendChild(av);
        }
      } else if (window.__cbHonorFolioApplied && window.__cbHonorFolioOriginals) {
        nameEl.textContent = window.__cbHonorFolioOriginals.name || nameEl.textContent;
        avatarContainer.innerHTML = window.__cbHonorFolioOriginals.avatar || '';
        window.__cbHonorFolioApplied = false;
      }
    } catch (e) { /* ignore */ }
  }

  function startFolioSync() {
    if (folioSyncTimer) { clearInterval(folioSyncTimer); folioSyncTimer = null; }
    if (folioTimeoutTimer) { clearTimeout(folioTimeoutTimer); folioTimeoutTimer = null; }
    if (folioObserver) { folioObserver.disconnect(); folioObserver = null; }
    try {
      folioObserver = new MutationObserver(function () {
        if (folioTimeoutTimer) { clearTimeout(folioTimeoutTimer); }
        folioTimeoutTimer = setTimeout(function () { folioTimeoutTimer = null; ensureFolioBadge(); updateFolio(); syncMediaOffsets(); }, 250);
      });
      folioObserver.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'id'] });
      folioSyncTimer = setInterval(function () { ensureFolioBadge(); updateFolio(); syncMediaOffsets(); }, 1500);
    } catch (e) { /* ignore */ }
  }

  /* ---------------- Presence ---------------- */
  function getSbClient() {
    try { return window.sbClient || null; } catch (e) { return null; }
  }

  function cleanupRealtime() {
    try {
      var sb = getSbClient();
      if (ui && ui.channel && sb && typeof sb.removeChannel === 'function') {
        sb.removeChannel(ui.channel);
      }
    } catch (e) { /* ignore */ }
    if (ui) { ui.channel = null; }
  }

  function peerFromPayload(data) {
    var p = data && data.payload ? data.payload : data;
    if (!p || typeof p !== 'object') { return null; }
    var peer = String(p.peer || p.id || '').trim();
    if (!peer || peer === SELF_PEER) { return null; }
    return { peer: peer, vibe: String(p.vibe || '深夜聽歌中').slice(0, 80), at: Number(p.at) || Date.now() };
  }

  function handlePresence(data) {
    var p = peerFromPayload(data);
    if (!p) { return; }
    peers[p.peer] = p;
    lastPeerAt = p.at;
    updateLive();
  }

  function updateLive() {
    if (!ui) { return; }
    var count = Object.keys(peers).length;
    var status;
    if (realtime) {
      status = count > 0
        ? '🎧 同頻聽歌氛圍 · ' + count + ' 位夥伴'
        : '🎧 同頻聽歌氛圍 · 你已在線上';
    } else {
      status = '🎧 同頻聽歌氛圍 · 本機心跳保底';
    }
    if (ui.liveText) { ui.liveText.textContent = status; }
    if (ui.liveStatus) { ui.liveStatus.textContent = status; }
    ui.livePill.setAttribute('data-cb-presence', realtime ? 'realtime' : 'local');
    if (ui.liveList) {
      ui.liveList.innerHTML = '';
      if (realtime && count > 0) {
        Object.keys(peers).slice(0, 12).forEach(function (key) {
          var li = document.createElement('div');
          li.className = 'cb-live-item';
          li.textContent = '🎧 同頻夥伴 · ' + (peers[key].vibe || '深夜聽歌中');
          ui.liveList.appendChild(li);
        });
      } else {
        var empty = document.createElement('div');
        empty.className = 'cb-live-item';
        empty.textContent = realtime
          ? '🟢 目前尚無同頻夥伴 · 你已在線上'
          : '🟢 本機心跳保底 · 未連線（不寫入 DB）';
        ui.liveList.appendChild(empty);
      }
    }
    if (ui.liveNote) {
      ui.liveNote.textContent = realtime
        ? '記憶體廣播 · 零 Supabase DB 寫入'
        : '未連線 · 本機心跳保底（不寫入 DB）';
    }
  }

  function startLocalHeartbeat() {
    if (localTimer) { return; }
    updateLive();
    localTimer = setInterval(function () {
      // 確定性本地保底：不製造虛假人數，只把本機心跳更新到 UI。
      updateLive();
    }, HEARTBEAT_MS);
  }

  function stopLocalHeartbeat() {
    if (localTimer) { clearInterval(localTimer); localTimer = null; }
  }

  function startRealtimeHeartbeat(channel) {
    if (realtimeTimer) { clearInterval(realtimeTimer); realtimeTimer = null; }
    realtimeTimer = setInterval(function () {
      if (!realtime) { return; }
      try {
        channel.send({
          type: 'broadcast',
          event: 'presence',
          payload: { peer: SELF_PEER, vibe: '深夜聽歌中', at: Date.now() }
        });
      } catch (e) { /* ignore */ }
    }, HEARTBEAT_MS);
  }

  function initPresence() {
    if (!ui) { buildUI(); }
    if (ui.liveInit) { return; }
    ui.liveInit = true;
    startLocalHeartbeat();

    var sb = getSbClient();
    if (!sb || typeof sb.channel !== 'function') { return; }

    var channel = null;
    try {
      channel = sb.channel(CHANNEL);
      if (channel && typeof channel.on === 'function') {
        channel.on('broadcast', { event: 'presence' }, function (data) { handlePresence(data); });
        channel.on('presence', { event: 'sync' }, function () {
          try {
            var state = typeof channel.presenceState === 'function' ? channel.presenceState() : {};
            var ids = state && typeof state === 'object' ? Object.keys(state) : [];
            var count = Math.max(0, ids.length - 1);
            if (count > Object.keys(peers).length) {
              // Presence sync 只提供人數，不暴露任何名片/ID。
              peers['__presence__'] = { peer: '__presence__', vibe: '深夜聽歌中', at: Date.now() };
              while (Object.keys(peers).length > 12) { delete peers[Object.keys(peers)[0]]; }
            }
          } catch (e) { /* ignore */ }
          updateLive();
        });
      }
      if (channel && typeof channel.subscribe === 'function') {
        channel.subscribe(function (status) {
          if (status === 'OPEN') {
            realtime = true;
            stopLocalHeartbeat();
            try { if (typeof channel.track === 'function') channel.track({ peer: SELF_PEER, vibe: '深夜聽歌中', at: Date.now() }); } catch (e) { /* ignore */ }
            startRealtimeHeartbeat(channel);
            updateLive();
          } else if (status === 'CLOSED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
            realtime = false;
            startLocalHeartbeat();
            updateLive();
          }
        });
      }
      if (channel && typeof channel.track === 'function') {
        try { channel.track({ peer: SELF_PEER, vibe: '深夜聽歌中', at: Date.now() }); } catch (e) { /* ignore */ }
      }
      ui.channel = channel;
    } catch (e) {
      realtime = false;
      startLocalHeartbeat();
    }
  }

  /* ---------------- Boot ---------------- */
  function boot() {
    try {
      buildUI();
      startMediaObservers();
      startFolioSync();
      initPresence();
      // Google Client ID 尚未配置時，保險起見不載入 GIS；UI 已呈現本地降級。
      if (hasClientId()) {
        // 不預先載入：等使用者按下「建立個人名片」再按需載入，避免無必要的第三方請求。
      }
    } catch (e) {
      // 水密隔艙：任何失敗都不得影響核心畫面。
      try { console.warn('[gis_presence] fallback:', e && e.message); } catch (x) { /* ignore */ }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }

  window.cbOpenHonorPopover = function () {
    try { if (!ui) { buildUI(); } openHonorPopover(); } catch (e) { /* ignore */ }
  };
  window.cbOpenLivePanel = function () {
    try {
      if (!ui) { buildUI(); }
      if (ui.livePanel) { ui.livePanel.hidden = !ui.livePanel.hidden; }
    } catch (e) { /* ignore */ }
  };
  // 僅暴露本地/觀察用 API；不提供任何 DB write 入口。
  window.cbGISPresence = {
    getCurator: function () { return readCurator(); },
    refreshLocal: refreshLocal,
    logout: logoutCurator,
    getPresence: function () {
      return {
        realtime: realtime,
        peers: Object.keys(peers).length,
        channel: CHANNEL
      };
    }
  };
})();