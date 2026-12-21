/* =========================================================================
   imgbb_uploader.js — <canvas> 壓縮 ＋ ImgBB 自動上傳（發文區專用）
   2026-12-21 【數發部】v20261221_1
   - 僅登入會員可顯示/使用「📷 選擇圖片自動上傳」
   - 每人每日 UTC 上限 10 張（localStorage）
   - 前端等比例縮至最大 1200px，WebP q0.82（不支援時 JPEG）
   - 上傳成功後回填 #postImage 並展開；失敗平滑降級提示
   ========================================================================= */
const IMGBB_API_KEY = '3af6a59ed137b382310f9cb6f11557c9';
const IMGBB_ENDPOINT = 'https://api.imgbb.com/1/upload?key=' + encodeURIComponent(IMGBB_API_KEY);
const MAX_WIDTH = 1200;
const WEBP_QUALITY = 0.82;
const DAILY_LIMIT = 10;

function cbImgQ(id) { return document.getElementById(id); }

function cbImgGetStoredUser() {
  try {
    if (window.currentUser && window.currentUser.id) return window.currentUser;
  } catch (e) {}
  try {
    if (window.currentSession && window.currentSession.user && window.currentSession.user.id) return window.currentSession.user;
  } catch (e) {}
  return null;
}

/* 登入檢查：優先讀取 currentUser/currentSession，再回退 Supabase getSession() */
function cbImgGetSessionUser(cb) {
  var u = cbImgGetStoredUser();
  if (u) { cb(u); return; }
  try {
    var sb = window.sbClient;
    if (sb && sb.auth && typeof sb.auth.getSession === 'function') {
      sb.auth.getSession().then(function (res) {
        var s = res && res.data && res.data.session;
        cb(s && s.user ? s.user : null);
      }).catch(function () { cb(null); });
      return;
    }
  } catch (e) {}
  cb(null);
}

function cbImgDateKey() {
  var d = new Date();
  return d.toISOString().slice(0, 10);
}

function cbImgQuotaKey(uid) {
  return 'cb_imgbb_' + uid + '_' + cbImgDateKey();
}

function cbImgReadQuota(uid) {
  try {
    var v = window.localStorage.getItem(cbImgQuotaKey(uid));
    var n = parseInt(v || '0', 10);
    return isNaN(n) ? 0 : n;
  } catch (e) {
    return -1;
  }
}

function cbImgWriteQuota(uid, n) {
  try {
    window.localStorage.setItem(cbImgQuotaKey(uid), String(n));
    return true;
  } catch (e) {
    return false;
  }
}

function cbImgFirstImageFile(cd) {
  if (!cd) return null;
  var files = cd.files;
  if (files && files.length) {
    for (var i = 0; i < files.length; i++) {
      if (files[i].type && files[i].type.indexOf('image/') === 0) return files[i];
    }
  }
  try {
    if (cd.items && cd.items.length) {
      for (var j = 0; j < cd.items.length; j++) {
        var it = cd.items[j];
        if (it && it.kind === 'file') {
          var f = it.getAsFile && it.getAsFile();
          if (f && f.type && f.type.indexOf('image/') === 0) return f;
        }
      }
    }
  } catch (e) {}
  return null;
}

function cbImgLoadImage(file) {
  return new Promise(function (resolve, reject) {
    if (!window.URL || !window.URL.createObjectURL) {
      reject(new Error('object-url-unsupported'));
      return;
    }
    var url = window.URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      window.URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = function () {
      window.URL.revokeObjectURL(url);
      reject(new Error('image-decode-failed'));
    };
    img.src = url;
  });
}

function cbImgSupportsWebP() {
  try {
    var c = document.createElement('canvas');
    c.width = 1;
    c.height = 1;
    return c.toDataURL('image/webp').indexOf('data:image/webp') === 0;
  } catch (e) {
    return false;
  }
}

/* <canvas> 等比例縮至最大寬 1200px，輸出 WebP q0.82（不支援則 JPEG） */
function cbImgCompressImage(file) {
  return cbImgLoadImage(file).then(function (img) {
    var w = img.naturalWidth || img.width;
    var h = img.naturalHeight || img.height;
    if (!w || !h) throw new Error('empty-image');

    var scale = Math.min(1, MAX_WIDTH / w);
    var cw = Math.max(1, Math.round(w * scale));
    var ch = Math.max(1, Math.round(h * scale));

    var canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    var ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas-unsupported');

    ctx.imageSmoothingEnabled = true;
    try { ctx.imageSmoothingQuality = 'high'; } catch (e) {}
    ctx.drawImage(img, 0, 0, cw, ch);

    var type = cbImgSupportsWebP() ? 'image/webp' : 'image/jpeg';
    var dataUrl = canvas.toDataURL(type, WEBP_QUALITY);
    var comma = dataUrl.indexOf(',');
    if (comma < 0) throw new Error('data-url-failed');

    var base64 = dataUrl.slice(comma + 1);
    var approxBytes = Math.round((dataUrl.length - comma - 1) * 0.75);
    return {
      base64: base64,
      dataUrl: dataUrl,
      type: type,
      width: cw,
      height: ch,
      size: approxBytes
    };
  });
}

function cbImgUploadToImgbb(base64) {
  var fd = new FormData();
  fd.append('image', base64);
  return fetch(IMGBB_ENDPOINT, {
    method: 'POST',
    body: fd,
    cache: 'no-store'
  }).then(function (res) {
    return res.text().then(function (text) {
      var data = null;
      try { data = JSON.parse(text); } catch (e) {}
      if (!res.ok || !data || data.success === false || !data.data || !data.data.url) {
        throw new Error('imgbb_' + (data && data.status ? data.status : res.status));
      }
      return data.data.url;
    });
  });
}

function cbImgFormatKB(n) {
  if (n < 1024) return n + ' B';
  return Math.round(n / 1024) + ' KB';
}

function cbImgShowPasteNotice(msg) {
  var box = cbImgQ('postPasteWarn');
  if (!box) return;
  box.textContent = msg;
  box.classList.remove('hidden');
  clearTimeout(cbImgShowPasteNotice._t);
  cbImgShowPasteNotice._t = setTimeout(function () { box.classList.add('hidden'); }, 12000);
}

function cbImgSetStatus(msg, kind) {
  var el = cbImgQ('cbImgUploadStatus');
  if (!el) { cbImgShowPasteNotice(msg); return; }
  el.textContent = msg;
  el.style.color = kind === 'error' ? '#b91c1c' : (kind === 'warn' ? '#b45309' : '#047857');
  el.style.display = '';
}

function cbImgClearStatus() {
  var el = cbImgQ('cbImgUploadStatus');
  if (el) el.style.display = 'none';
}

function cbImgSetImageUrl(url, compressed) {
  var img = cbImgQ('postImage');
  if (!img) return;
  img.value = url;
  img.classList.remove('hidden');
  var toggle = cbImgQ('cbImageToggle');
  if (toggle) {
    toggle.textContent = '🖼️ 收合圖片';
    toggle.setAttribute('aria-expanded', 'true');
  }
  try { img.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {}
}

var cbImgBusy = false;

function cbImgHandleFile(file, source) {
  if (!file) return Promise.resolve(false);
  if (cbImgBusy) {
    cbImgSetStatus('上傳中，請稍候...', 'info');
    return Promise.resolve(false);
  }
  cbImgBusy = true;
  cbImgSetStatus('⏳ 正在壓縮圖片...', 'info');

  return new Promise(function (resolve) {
    var finished = false;
    function finish(ok, msg, kind) {
      if (finished) return;
      finished = true;
      cbImgBusy = false;
      if (msg) cbImgSetStatus(msg, kind);
      resolve(ok);
    }

    cbImgGetSessionUser(function (user) {
      if (!user) {
        finish(false, '請先 Google 登入才能自動壓縮上傳圖片；您仍可貼上外部圖片網址。', 'warn');
        return;
      }
      var key = cbImgQuotaKey(user.id);
      var used = cbImgReadQuota(user.id);
      if (used < 0) {
        finish(false, '無法記錄上傳額度（localStorage 不可用），請改貼外部圖片網址。', 'error');
        return;
      }
      if (used >= DAILY_LIMIT) {
        finish(false, '今日自動圖床額度已達上限，請改貼外部圖片網址。', 'error');
        return;
      }
      /* 先保留配额，上傳失敗回退；避免失敗請求占用額度 */
      if (!cbImgWriteQuota(user.id, used + 1)) {
        finish(false, '無法記錄上傳額度（localStorage 寫入失敗），請改貼外部圖片網址。', 'error');
        return;
      }

      cbImgCompressImage(file).then(function (compressed) {
        return cbImgUploadToImgbb(compressed.base64).then(function (url) {
          cbImgSetImageUrl(url, compressed);
          finish(true, '✅ 圖片已壓縮（' + compressed.width + '×' + compressed.height +
            '，約 ' + cbImgFormatKB(compressed.size) + '）並自動產生公開網址：' + url, 'ok');
        }, function () {
          cbImgWriteQuota(user.id, used);
          finish(false, '圖片上傳失敗，請改貼外部圖片網址。', 'error');
        });
      }, function () {
        cbImgWriteQuota(user.id, used);
        finish(false, '圖片壓縮失敗，請改貼外部圖片網址。', 'error');
      });
    });
  });
}

/* 與 circleboard_v2.js 的 paste guard 串接：回 true 表示已攝取 */
window.imgbbOnPaste = function (ev) {
  var file = cbImgFirstImageFile(ev && ev.clipboardData);
  if (!file) return false;
  ev.preventDefault();
  cbImgHandleFile(file, 'paste');
  return true;
};

window.cbImgUploader = {
  compressImage: cbImgCompressImage,
  uploadToImgbb: cbImgUploadToImgbb,
  handleFile: cbImgHandleFile,
  isLoggedIn: function () { return !!cbImgGetStoredUser(); }
};

/* --- UI：按鈕、隱藏 file input、狀態列；僅登入且圖片欄位可見時顯示 --- */
var cbImgUI = null;

function cbImgEnsureUI() {
  if (cbImgUI) return cbImgUI;
  var img = cbImgQ('postImage');
  if (!img) return null;

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'cbImgUploadBtn';
  btn.className = 'btn btn-ghost cb-img-upload-btn';
  btn.textContent = '📷 選擇圖片自動上傳';
  btn.style.fontSize = '.75rem';
  btn.style.padding = '6px 10px';
  btn.addEventListener('click', function () {
    cbImgGetSessionUser(function (user) {
      if (!user) {
        cbImgShowPasteNotice('請先 Google 登入才能自動上傳圖片。');
        return;
      }
      var input = cbImgQ('cbImgFileInput');
      if (input) input.click();
    });
  });

  var input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.id = 'cbImgFileInput';
  input.style.display = 'none';
  input.addEventListener('change', function () {
    var f = input.files && input.files[0];
    if (f) cbImgHandleFile(f, 'button');
    input.value = '';
  });

  var status = document.createElement('div');
  status.id = 'cbImgUploadStatus';
  status.className = 'cb-img-upload-status';
  status.style.fontSize = '.75rem';
  status.style.lineHeight = '1.5';
  status.style.marginTop = '4px';
  status.style.display = 'none';

  var permit = document.createElement('div');
  permit.id = 'cbImgUploadPermitHint';
  permit.className = 'cb-img-upload-permit';
  permit.textContent = '💡 僅支援設為「公開」的 IG / FB 貼文、YouTube / Suno 網址，或上方直接選圖／Ctrl+V 貼圖自動轉永久直連。';
  permit.style.fontSize = '.7rem';
  permit.style.color = '#6b7280';
  permit.style.lineHeight = '1.5';
  permit.style.marginTop = '2px';

  var anchor = cbImgQ('cbImageToggle') || img;
  if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(btn, anchor.nextSibling);
  if (btn.parentNode) btn.parentNode.insertBefore(status, btn.nextSibling);
  if (status.parentNode) status.parentNode.insertBefore(permit, status.nextSibling);
  if (permit.parentNode) permit.parentNode.insertBefore(input, permit.nextSibling);

  cbImgUI = { btn: btn, input: input, status: status };
  cbImgSyncUI();
  return cbImgUI;
}

function cbImgSyncUI() {
  var ui = cbImgEnsureUI();
  if (!ui) return;
  cbImgGetSessionUser(function (user) {
    var img = cbImgQ('postImage');
    var compose = cbImgQ('composeBox');
    var imageHidden = !!(img && img.classList.contains('hidden'));
    var composeHidden = !!(compose && compose.classList.contains('hidden'));
    var show = !!(user && !imageHidden && !composeHidden);
    ui.btn.classList.toggle('hidden', !show);
  });
}

function cbImgBoot() {
  if (window.__cbImgBooted) return;
  window.__cbImgBooted = true;
  cbImgEnsureUI();

  var img = cbImgQ('postImage');
  var compose = cbImgQ('composeBox');
  if (img || compose) {
    try {
      new MutationObserver(function () { cbImgSyncUI(); }).observe(img || compose, {
        attributes: true,
        attributeFilter: ['class']
      });
    } catch (e) {}
  }

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) cbImgSyncUI();
  });
  window.addEventListener('focus', cbImgSyncUI);
  setInterval(cbImgSyncUI, 5000);

  if (window.sbClient && window.sbClient.auth && typeof window.sbClient.auth.onAuthStateChange === 'function') {
    try {
      window.sbClient.auth.onAuthStateChange(function () { cbImgSyncUI(); });
    } catch (e) {}
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', cbImgBoot);
} else {
  cbImgBoot();
}
