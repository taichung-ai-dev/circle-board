/* ============================================================================
   circleboard_interactions.js  v20261224_3
   Circle Board 貼文互動列：一人一票互斥切換（▲ 推文 / ▼ 倒讚）＋ 右上角 ⋯ 選單
   ----------------------------------------------------------------------------
   • 投票狀態以 localStorage 記錄（key: cb_vote_v1），以登入 user.id 或
     訪客 cb_voter_id 作為 voter key；同一個 voter 對同一個 post 只能一票。
   • ▼ 倒讚公開顯示真實計數（▼ 倒讚 N），與 ▲ 推文 N 對稱；支援
     downvotes（優先）與 downvote_flags（向下相容）。
   • 遠端沒有 downvotes 欄位時：嘗試寫入 downvotes → 若 42703/PGRST204 改寫
     downvote_flags → 仍不存在則維持本地樂觀值（localOnly），不報錯、重整後保留。
   • 500ms 防連點鎖（localStorage），樂觀更新，寫入失敗回滾。
   • 檢舉移到右上角 ⋯：作者可刪除，非作者可檢舉；理由選擇＋確認；
     同一 person 對同一篇最多 1 次（localStorage 守門）。
   • 完全不觸碰 OAuth / Auth 驗證程式；只包裝 renderPost 與互動函式。
   ========================================================================== */
(function () {
  'use strict';

  var VERSION = '20261224_3';
  var VOTE_KEY = 'cb_vote_v1';
  var COUNTS_KEY = 'cb_vote_counts_v1';
  var REPORT_KEY = '***';
  var LOCK_PREFIX = 'cb_vote_lock_';

  function q(id) { return document.getElementById(id); }

  function readJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var v = JSON.parse(raw);
      return v && typeof v === 'object' ? v : fallback;
    } catch (e) { return fallback; }
  }

  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }

  function currentVoterKey() {
    try {
      if (window.currentUser && window.currentUser.id) return 'u:' + window.currentUser.id;
      var gid = localStorage.getItem('cb_voter_id');
      if (!gid) {
        gid = 'guest-' + (
          (window.crypto && window.crypto.randomUUID)
            ? window.crypto.randomUUID()
            : Date.now().toString(36) + Math.random().toString(36).slice(2)
        );
        localStorage.setItem('cb_voter_id', gid);
      }
      return 'g:' + gid;
    } catch (e) { return 'guest'; }
  }

  function voteStore() {
    return readJSON(VOTE_KEY, {});
  }

  function setMyVote(postId, vote) {
    var store = voteStore();
    var k = currentVoterKey() + ':' + postId;
    if (vote) store[k] = vote;
    else delete store[k];
    writeJSON(VOTE_KEY, store);
  }

  function myVote(postId) {
    return voteStore()[currentVoterKey() + ':' + postId] || null;
  }

  function voteMetaStore() {
    return readJSON(COUNTS_KEY, {});
  }

  function voteMetaKey(postId) {
    return currentVoterKey() + ':' + postId;
  }

  function getVoteMeta(postId) {
    return voteMetaStore()[voteMetaKey(postId)] || null;
  }

  function setVoteMeta(postId, vote, up, down, localOnly) {
    var store = voteMetaStore();
    store[voteMetaKey(postId)] = {
      vote: vote || null,
      up: Math.max(0, Number(up) || 0),
      down: Math.max(0, Number(down) || 0),
      localOnly: !!localOnly,
      at: Date.now()
    };
    writeJSON(COUNTS_KEY, store);
  }

  function hasVoteMeta(postId) {
    return Object.prototype.hasOwnProperty.call(voteMetaStore(), voteMetaKey(postId));
  }

  function reportStore() {
    return readJSON(REPORT_KEY, {});
  }

  function setReport(postId, reason) {
    var store = reportStore();
    store[currentVoterKey() + ':' + postId] = { reason: reason, at: Date.now() };
    writeJSON(REPORT_KEY, store);
  }

  function hasReported(postId) {
    return Object.prototype.hasOwnProperty.call(reportStore(), currentVoterKey() + ':' + postId);
  }

  /* --------------------------------------------------------------------------
     純函數：互斥切換的狀態機
     current: 'up' | 'down' | null
     回傳: { vote, up, down }；up/down 為本機/伺服器顯示或內部權重計數
     -------------------------------------------------------------------------- */
  function computeVote(current, dir, currentUp, currentDown) {
    currentUp = Math.max(0, Number(currentUp) || 0);
    currentDown = Math.max(0, Number(currentDown) || 0);
    if (dir === 'up') {
      if (current === 'up') return { vote: null, up: Math.max(0, currentUp - 1), down: currentDown };
      if (current === 'down') return { vote: 'up', up: currentUp + 1, down: Math.max(0, currentDown - 1) };
      return { vote: 'up', up: currentUp + 1, down: currentDown };
    }
    if (dir === 'down') {
      if (current === 'down') return { vote: null, up: currentUp, down: Math.max(0, currentDown - 1) };
      if (current === 'up') return { vote: 'down', up: Math.max(0, currentUp - 1), down: currentDown + 1 };
      return { vote: 'down', up: currentUp, down: currentDown + 1 };
    }
    return { vote: current, up: currentUp, down: currentDown };
  }

  function paintVote(postId, vote, up, down) {
    up = Math.max(0, Number(up) || 0);
    down = Math.max(0, Number(down) || 0);
    var upEl = q('up-' + postId);
    var upBtn = q('upbtn-' + postId);
    var downBtn = q('dnbtn-' + postId);
    var downEl = q('dn-' + postId);
    if (upEl) upEl.textContent = String(up);
    if (upBtn) {
      upBtn.dataset.up = String(up);
      upBtn.dataset.down = String(down);
      upBtn.dataset.myVote = vote || '';
      upBtn.classList.toggle('cb-vote-on', vote === 'up');
      upBtn.setAttribute('aria-pressed', vote === 'up' ? 'true' : 'false');
      if (!upEl) upBtn.textContent = '▲ 推文 ' + up;
    }
    if (downEl) downEl.textContent = String(down);
    if (downBtn) {
      downBtn.dataset.up = String(up);
      downBtn.dataset.down = String(down);
      downBtn.dataset.myVote = vote || '';
      downBtn.classList.toggle('cb-vote-on', vote === 'down');
      downBtn.setAttribute('aria-pressed', vote === 'down' ? 'true' : 'false');
      if (!downEl) downBtn.textContent = '▼ 倒讚 ' + down;
    }
  }

  function toast(msg) {
    if (typeof window.toast === 'function') { window.toast(msg); return; }
    // 極簡 fallback：避免沒有 toast 時靜默失敗
    window.alert(msg);
  }

  function readUp(postId) {
    var b = q('upbtn-' + postId);
    if (b && b.dataset && b.dataset.up != null) return Math.max(0, Number(b.dataset.up) || 0);
    var el = q('up-' + postId);
    return el ? Math.max(0, parseInt(el.textContent, 10) || 0) : 0;
  }

  function readDown(postId) {
    var b = q('dnbtn-' + postId);
    if (b && b.dataset && b.dataset.down != null) return Math.max(0, Number(b.dataset.down) || 0);
    var el = q('dn-' + postId);
    return el ? Math.max(0, parseInt(el.textContent, 10) || 0) : 0;
  }

  function isMissingColumn(err, field) {
    if (!err) return false;
    var code = String(err.code || err.status || '');
    var msg = String(err.message || err.details || err.hint || err.error_description || '');
    if (code === '42703' || code === 'PGRST204') {
      return msg.toLowerCase().indexOf(field.toLowerCase()) !== -1;
    }
    if (new RegExp('column[^;]{0,120}' + field, 'i').test(msg)) return true;
    return false;
  }

  function isMissingVoteColumn(err) {
    return isMissingColumn(err, 'downvotes') || isMissingColumn(err, 'downvote_flags');
  }

  function attemptVoteWrite(postId, patch, fallbackPatch) {
    var sb = window.sbClient;
    if (!sb) return Promise.resolve({ localOnly: true, row: null });
    function req(p, select) {
      return sb.from('forum_posts').update(p).eq('id', postId).select(select).maybeSingle();
    }
    function hasDown(p) {
      return Object.prototype.hasOwnProperty.call(p, 'downvotes') || Object.prototype.hasOwnProperty.call(p, 'downvote_flags');
    }
    var firstSelect = hasDown(patch) ? 'upvotes,downvotes' : 'upvotes';
    return req(patch, firstSelect).then(function (r) {
      if (r && r.error) {
        if (isMissingColumn(r.error, 'downvotes') && fallbackPatch) {
          var fbSelect = hasDown(fallbackPatch) ? 'upvotes,downvote_flags' : 'upvotes';
          return req(fallbackPatch, fbSelect).then(function (r2) {
            if (r2 && r2.error) {
              if (isMissingColumn(r2.error, 'downvote_flags')) return { localOnly: true, row: null, error: r2.error };
              throw r2.error;
            }
            return { localOnly: false, row: r2.data };
          });
        }
        if (isMissingColumn(r.error, 'downvote_flags')) return { localOnly: true, row: null, error: r.error };
        throw r.error;
      }
      return { localOnly: false, row: r && r.data };
    });
  }

  function serverCounts(row, fallbackUp, fallbackDown) {
    var up = row && row.upvotes != null
      ? Math.max(0, Number(row.upvotes) || 0)
      : Math.max(0, Number(fallbackUp) || 0);
    var down;
    if (row && row.downvotes != null) down = Math.max(0, Number(row.downvotes) || 0);
    else if (row && row.downvote_flags != null) down = Math.max(0, Number(row.downvote_flags) || 0);
    else down = Math.max(0, Number(fallbackDown) || 0);
    return { up: up, down: down };
  }

  function cbVotePost(postId, dir, ev) {
    if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
    if (dir !== 'up' && dir !== 'down') return Promise.resolve();

    var key = currentVoterKey() + ':' + postId;
    var lockKey = LOCK_PREFIX + key;
    var now = Date.now();
    var until = 0;
    try { until = Number(localStorage.getItem(lockKey) || 0); } catch (e) {}
    if (until > now) return Promise.resolve(); // 500ms 防連點鎖
    try { localStorage.setItem(lockKey, String(now + 500)); } catch (e) {}

    var prevMeta = getVoteMeta(postId);
    var prevVote = prevMeta ? prevMeta.vote : myVote(postId);
    var prevUp = prevMeta ? prevMeta.up : readUp(postId);
    var prevDown = prevMeta ? prevMeta.down : readDown(postId);
    var localOnly = !!(prevMeta && prevMeta.localOnly) || !window.currentUser;
    var next = computeVote(prevVote, dir, prevUp, prevDown);

    setMyVote(postId, next.vote);
    setVoteMeta(postId, next.vote, next.up, next.down, localOnly);
    paintVote(postId, next.vote, next.up, next.down);

    if (!window.currentUser) {
      toast('訪客本機投票（僅此裝置）；登入後可跨裝置同步');
      return Promise.resolve();
    }
    if (localOnly) {
      toast('本機投票已記錄（伺服器 downvotes 欄位尚未就緒）');
      return Promise.resolve();
    }

    var sb = window.sbClient;
    if (!sb) {
      setVoteMeta(postId, next.vote, next.up, next.down, true);
      toast('資料連線尚未就緒，已記錄本機投票');
      return Promise.resolve();
    }
    if (next.up === prevUp && next.down === prevDown) return Promise.resolve();

    var patch = { upvotes: next.up };
    var fallbackPatch = { upvotes: next.up };
    if (next.down !== prevDown) {
      patch.downvotes = next.down;
      fallbackPatch.downvote_flags = next.down;
    }
    if (next.up !== prevUp) {
      patch.upvotes = next.up;
      fallbackPatch.upvotes = next.up;
    }

    return attemptVoteWrite(postId, patch, fallbackPatch).then(function (res) {
      if (res.localOnly) {
        setVoteMeta(postId, next.vote, next.up, next.down, true);
        paintVote(postId, next.vote, next.up, next.down);
        toast('本機投票已記錄（伺服器 downvotes 欄位尚未就緒）');
        return;
      }
      var counts = serverCounts(res.row, next.up, next.down);
      setVoteMeta(postId, next.vote, counts.up, counts.down, false);
      paintVote(postId, next.vote, counts.up, counts.down);
    }).catch(function (err) {
      if (isMissingVoteColumn(err)) {
        setVoteMeta(postId, next.vote, next.up, next.down, true);
        paintVote(postId, next.vote, next.up, next.down);
        toast('本機投票已記錄（伺服器欄位未就緒）');
        return;
      }
      // 樂觀更新回滾
      setMyVote(postId, prevVote);
      setVoteMeta(postId, prevVote, prevUp, prevDown, false);
      paintVote(postId, prevVote, prevUp, prevDown);
      window.alert('投票寫入失敗：' + (err && err.message ? err.message : 'unknown'));
    });
  }

  /* --------------------------------------------------------------------------
     ⋯ 選單
     -------------------------------------------------------------------------- */
  function cbTogglePostMenu(ev, postId, authorId) {
    if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
    var menu = q('cb-menu-' + postId);
    if (!menu) return;
    var isAuthor = !!(window.currentUser && authorId && window.currentUser.id === authorId);
    var authorBtns = menu.querySelectorAll('[data-cb-author-only]');
    var reportBtns = menu.querySelectorAll('[data-cb-non-author]');
    for (var i = 0; i < authorBtns.length; i++) authorBtns[i].classList.toggle('hidden', !isAuthor);
    for (var j = 0; j < reportBtns.length; j++) reportBtns[j].classList.toggle('hidden', isAuthor);
    var all = document.querySelectorAll('.cb-post-menu');
    for (var k = 0; k < all.length; k++) {
      if (all[k] !== menu) all[k].classList.add('hidden');
    }
    menu.classList.toggle('hidden');
  }

  function cbCloseMenu(postId) {
    var menu = q('cb-menu-' + postId);
    if (menu) menu.classList.add('hidden');
  }

  function cbDocumentClick(ev) {
    if (!ev.target || typeof ev.target.closest !== 'function') return;
    if (ev.target.closest('.cb-post-menu-wrap')) return;
    var menus = document.querySelectorAll('.cb-post-menu');
    for (var i = 0; i < menus.length; i++) {
      if (!menus[i].classList.contains('hidden')) menus[i].classList.add('hidden');
    }
  }

  /* --------------------------------------------------------------------------
     檢舉：理由選擇 + 確認；同一 voter 每篇 1 次
     -------------------------------------------------------------------------- */
  function cbOpenReport(postId, authorId, authorName) {
    if (hasReported(postId)) {
      toast('你已檢舉過此篇文章');
      cbCloseMenu(postId);
      return;
    }
    if (!window.currentUser) {
      window.alert('請先登入才能檢舉');
      cbCloseMenu(postId);
      return;
    }
    var old = q('cbReportModal');
    if (old && old.parentNode) old.parentNode.removeChild(old);

    var modal = document.createElement('div');
    modal.id = 'cbReportModal';
    modal.className = 'cb-modal-backdrop';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.dataset.postId = postId;
    modal.dataset.authorId = authorId || '';
    modal.dataset.authorName = authorName || '';
    modal.dataset.reason = '';
    modal.innerHTML =
      '<div class="cb-modal">' +
        '<h3>🚩 檢舉違規內容</h3>' +
        '<p>請選擇主要理由再送出。檢舉不會公開你的身分。</p>' +
        '<div class="cb-report-reasons">' +
          '<button type="button" data-cb-report-reason="詐騙廣告" onclick="cbPickReportReason(this,\'詐騙廣告\')">詐騙廣告</button>' +
          '<button type="button" data-cb-report-reason="色情暴力" onclick="cbPickReportReason(this,\'色情暴力\')">色情暴力</button>' +
          '<button type="button" data-cb-report-reason="惡意洗版" onclick="cbPickReportReason(this,\'惡意洗版\')">惡意洗版</button>' +
          '<button type="button" data-cb-report-reason="不實資訊" onclick="cbPickReportReason(this,\'不實資訊\')">不實資訊</button>' +
        '</div>' +
        '<div id="cbReportMsg" class="cb-modal-msg"></div>' +
        '<div class="cb-modal-actions">' +
          '<button type="button" onclick="cbCloseReport()">取消</button>' +
          '<button type="button" id="cbReportSend" class="cb-modal-primary" disabled>送出檢舉</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(modal);

    modal.addEventListener('click', function (ev) {
      if (ev.target === modal) cbCloseReport();
    });

    var send = q('cbReportSend');
    if (send) send.disabled = true;
    var msg = q('cbReportMsg');
    if (msg) msg.textContent = '';
  }

  function cbPickReportReason(btn, reason) {
    var modal = btn && btn.closest ? btn.closest('#cbReportModal') : q('cbReportModal');
    if (!modal) return;
    var btns = modal.querySelectorAll('[data-cb-report-reason]');
    for (var i = 0; i < btns.length; i++) btns[i].classList.remove('cb-report-reason-on');
    btn.classList.add('cb-report-reason-on');
    modal.dataset.reason = reason;
    var send = q('cbReportSend');
    if (send) send.disabled = false;
    var msg = q('cbReportMsg');
    if (msg) msg.textContent = '';
  }

  function cbCloseReport() {
    var modal = q('cbReportModal');
    if (modal && modal.parentNode) modal.parentNode.removeChild(modal);
  }

  function cbSubmitReport(postId, reason) {
    if (!reason) {
      window.alert('請先選擇檢舉理由');
      return;
    }
    if (!window.currentUser) {
      window.alert('請先登入才能檢舉');
      cbCloseReport();
      return;
    }
    if (hasReported(postId)) {
      toast('你已檢舉過此篇文章');
      cbCloseReport();
      return;
    }
    var sb = window.sbClient;
    if (!sb) {
      window.alert('資料連線尚未就緒');
      return;
    }

    var card = q('post-' + postId);
    var currentReports = card ? Number(card.dataset.cbPostReports || 0) : 0;
    var next = currentReports + 1;
    var patch = next >= 3 ? { reports: next, is_hidden: true } : { reports: next };

    sb.from('forum_posts')
      .update(patch)
      .eq('id', postId)
      .select('reports,is_hidden')
      .maybeSingle()
      .then(function (r) {
        if (r && r.error) throw r.error;
        var row = r && r.data;
        if (row) currentReports = Number(row.reports || next);
        setReport(postId, reason);
        if (card) card.dataset.cbPostReports = String(currentReports);
        if (next >= 3 && card) card.classList.add('hidden');
        toast(next >= 3 ? '檢舉已送出，累積 3 次自動隱藏' : '檢舉已送出，感謝協助');
        cbCloseReport();
      })
      .catch(function (err) {
        window.alert('檢舉失敗：' + (err && err.message ? err.message : 'unknown'));
      });
  }

  function cbDeletePost(postId, authorId) {
    if (!window.currentUser || !authorId || window.currentUser.id !== authorId) {
      toast('只有作者可以刪除貼文');
      cbCloseMenu(postId);
      return;
    }
    if (!window.confirm('確定刪除此貼文？此動作無法復原。')) return;
    var sb = window.sbClient;
    if (!sb) {
      window.alert('資料連線尚未就緒');
      return;
    }
    sb.from('forum_posts')
      .delete()
      .eq('id', postId)
      .eq('author_id', window.currentUser.id)
      .select('id')
      .maybeSingle()
      .then(function (r) {
        if (r && r.error) throw r.error;
        var card = q('post-' + postId);
        if (card && card.parentNode) card.parentNode.removeChild(card);
        toast('已刪除貼文');
      })
      .catch(function (err) {
        window.alert('刪除失敗：' + (err && err.message ? err.message : 'unknown'));
      });
  }

  /* --------------------------------------------------------------------------
     HTML 轉換：把舊 footer 換成互斥投票 + ⋯ 選單；保留類型精裝區塊
     -------------------------------------------------------------------------- */
  function cbRegExpEscape(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function cbJsString(v) {
    return String(v == null ? '' : v)
      .replace(/\\/g, '\\\\')
      .replace(/'/g, "\\'")
      .replace(/\n/g, '\\n')
      .replace(/\r/g, '\\r');
  }

  function cbAttr(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function cbInteractCard(raw, p) {
    if (typeof raw !== 'string') return raw;
    if (raw.indexOf('data-cb-post-reports') !== -1) return raw; // 已轉換，防重入
    p = p || {};
    var id = p.id ? String(p.id) : '';
    if (!id) return raw;

    var up = Math.max(0, Number(p.upvotes) || 0);
    var downRaw = p.downvotes != null ? p.downvotes : p.downvote_flags;
    var down = Math.max(0, Number(downRaw) || 0);
    var reports = Math.max(0, Number(p.reports) || 0);
    var authorId = p.author_id ? String(p.author_id) : '';
    var authorName = p.author_name ? String(p.author_name) : '匿名圈友';

    var meta = getVoteMeta(id);
    var localOnly = !!(meta && meta.localOnly);
    if (localOnly) {
      up = meta.up;
      down = meta.down;
    }
    var voteAttr = meta ? (meta.vote === 'up' ? 'up' : (meta.vote === 'down' ? 'down' : '')) : '';

    // 卡片標頭加上資料供檢舉計數/作者判斷
    raw = raw.replace(
      /(<div class="card[^"]*" id="post-[^"]+")/,
      '$1 data-cb-post-reports="' + reports + '" data-cb-author-id="' + cbAttr(authorId) + '" data-cb-author-name="' + cbAttr(authorName) + '" data-cb-local="' + (localOnly ? 'true' : 'false') + '"'
    );

    var oldUp = `<button class="vote-btn" onclick="votePost('${id}',1)">▲ 推文 <span id="up-${id}">${up}</span></button>`;
    var newUp = `<button id="upbtn-${id}" class="vote-btn cb-vote-btn cb-up-btn" data-vote="up" data-post="${cbAttr(id)}" data-up="${up}" data-down="${down}" data-my-vote="${voteAttr}" onclick="cbVotePost('${cbJsString(id)}','up',event)">▲ 推文 <span id="up-${id}">${up}</span></button>`;
    var oldReport = `<button class="vote-btn" onclick="reportPost('${id}')">▼ 檢舉 <span id="rp-${id}">${reports}</span>/3</button>`;

    var hadOldFooter = raw.indexOf('onclick="votePost(') !== -1 && raw.indexOf('id="upbtn-') === -1;
    raw = raw.replace(oldUp, function () { return newUp; });
    raw = raw.replace(oldReport, '');
    if (hadOldFooter && raw.indexOf('id="dnbtn-' + id + '"') === -1) {
      var downBtn = `<button id="dnbtn-${id}" class="vote-btn cb-vote-btn cb-down-btn" data-vote="down" data-post="${cbAttr(id)}" data-up="${up}" data-down="${down}" data-my-vote="${voteAttr}" onclick="cbVotePost('${cbJsString(id)}','down',event)">▼ 倒讚 <span id="dn-${id}" class="cb-down-count">${down}</span></button>`;
      raw = raw.replace(newUp, function () { return newUp + '\n' + downBtn; });
    }

    // 標頭包裝：chips 左、⋯ 選單右；作者名移到標頭（footer 保留純操作列）
    var menu =
      `<button type="button" class="cb-post-menu-trigger" onclick="cbTogglePostMenu(event,'${cbJsString(id)}','${cbJsString(authorId)}')" aria-label="更多操作" aria-haspopup="true">⋯</button>` +
      `<div id="cb-menu-${id}" class="cb-post-menu hidden" role="menu">` +
        `<button type="button" role="menuitem" data-cb-author-only onclick="cbDeletePost('${cbJsString(id)}','${cbJsString(authorId)}')">🗑 刪除貼文</button>` +
        `<button type="button" role="menuitem" data-cb-non-author onclick="cbOpenReport('${cbJsString(id)}','${cbJsString(authorId)}','${cbJsString(authorName)}')">🚩 檢舉違規內容</button>` +
      `</div>`;

    var h3Marker = '<h3 class="font-bold text-lg text-slate-800 mb-1">';
    var h3Index = raw.indexOf(h3Marker);
    var headerOpen = '<div class="flex flex-wrap items-center gap-2 mb-2">';
    var openIndex = raw.indexOf(headerOpen);
    if (h3Index >= 0 && openIndex >= 0 && openIndex < h3Index) {
      var closeIndex = raw.indexOf('</div>', openIndex + headerOpen.length);
      if (closeIndex > h3Index) closeIndex = -1;
      if (closeIndex >= 0) {
        var inner = raw.slice(openIndex + headerOpen.length, closeIndex);
        var head =
          '<div class="cb-post-head"><div class="cb-post-chips">' +
          inner +
          '<span class="text-xs text-slate-400">👤 ' + cbAttr(authorName) + '</span>' +
          '</div><div class="cb-post-menu-wrap">' + menu + '</div></div>';
        raw = raw.slice(0, openIndex) + head + raw.slice(closeIndex + 6);
      }
    }

    // 退化保底：若標頭樣式改動，至少把 ⋯ 插在標題前（不會靜默略過）
    if (raw.indexOf('cb-post-menu-wrap') === -1) {
      var menu2 =
        '<div class="cb-post-menu-wrap">' + menu + '</div>';
      raw = raw.replace(
        '(<h3 class="font-bold text-lg text-slate-800 mb-1">)',
        menu2 + '$1'
      );
    }

    // 新 footer（index.html）：同步計數 span / data-up / data-down（含本地降級覆蓋）
    raw = raw.replace(
      new RegExp('(id="upbtn-' + cbRegExpEscape(id) + '"[^>]*data-up=")[^"]*'),
      '$1' + up
    );
    raw = raw.replace(
      new RegExp('(id="upbtn-' + cbRegExpEscape(id) + '"[^>]*data-down=")[^"]*'),
      '$1' + down
    );
    raw = raw.replace(
      new RegExp('(id="dnbtn-' + cbRegExpEscape(id) + '"[^>]*data-up=")[^"]*'),
      '$1' + up
    );
    raw = raw.replace(
      new RegExp('(id="dnbtn-' + cbRegExpEscape(id) + '"[^>]*data-down=")[^"]*'),
      '$1' + down
    );
    raw = raw.replace(
      new RegExp('(id="up-' + cbRegExpEscape(id) + '">)[^<]*(</span)'),
      '$1' + up + '$2'
    );
    raw = raw.replace(
      new RegExp('(id="dn-' + cbRegExpEscape(id) + '"[^>]*>)[^<]*(</span)'),
      '$1' + down + '$2'
    );

    // 新 footer（index.html）本身已有 data-my-vote=""，這裡依本機/伺服器狀態補亮
    if (meta) {
      var upRe = new RegExp('(id="upbtn-' + cbRegExpEscape(id) + '"[^>]*data-my-vote=")[^"]*(")');
      var downRe = new RegExp('(id="dnbtn-' + cbRegExpEscape(id) + '"[^>]*data-my-vote=")[^"]*(")');
      raw = raw.replace(upRe, function (m, p1, p2) { return p1 + voteAttr + p2; });
      raw = raw.replace(downRe, function (m, p1, p2) { return p1 + voteAttr + p2; });
    }

    return raw;
  }

  function wrapRenderPost() {
    if (typeof window.renderPost !== 'function') return false;
    if (window.renderPost.__cbInteractions) return false;
    var _rp = window.renderPost;
    var w = function (p) {
      try {
        var raw = _rp.apply(this, arguments);
        if (!raw || typeof raw !== 'string') return raw;
        return cbInteractCard(raw, p);
      } catch (e) {
        return _rp.apply(this, arguments);
      }
    };
    w.__cbInteractions = true;
    /* 保留上游 GUIDE_FEEDBACK 過濾旗標，避免 install() 週期重包 */
    if (_rp.__cbFbFilter) w.__cbFbFilter = true;
    window.renderPost = w;
    return true;
  }

  function boot() {
    wrapRenderPost();
    document.addEventListener('click', cbDocumentClick, false);
    // 首屏可能在外掛包裝前已 render → 補繪一次
    setTimeout(function () {
      try { if (typeof window.loadPosts === 'function') window.loadPosts(); } catch (e) {}
    }, 120);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, false);
  } else {
    boot();
  }

  // 供本地 verifier /未來 CDP 測試使用
  window.__cbInteractionsTest = {
    version: VERSION,
    computeVote: computeVote,
    cbInteractCard: cbInteractCard,
    cbVotePost: cbVotePost,
    cbTogglePostMenu: cbTogglePostMenu,
    cbOpenReport: cbOpenReport,
    cbSubmitReport: cbSubmitReport,
    cbDeletePost: cbDeletePost,
    myVote: myVote,
    setMyVote: setMyVote,
    getVoteMeta: getVoteMeta,
    setVoteMeta: setVoteMeta,
    hasVoteMeta: hasVoteMeta,
    paintVote: paintVote,
    hasReported: hasReported
  };
})();