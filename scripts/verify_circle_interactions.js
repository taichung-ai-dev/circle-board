#!/usr/bin/env node
'use strict';

/**
 * Circle Board 貼文互動列驗證（零依賴）
 * 覆蓋：
 *   ① index.html / CSS / JS 版本號與互動列結構
 *   ② computeVote 狀態機：推/倒讚互斥、收回、互斥切換、不會出現負數
 *   ③ cbVotePost 5 次點擊（600ms 間隔）→ 1 → 0 → 1 → 0 → 1
 *   ④ 500ms 防連點：100ms 內第二次點擊被忽略
 *   ⑤ 右上角 ⋯ 選單：作者顯示刪除、非作者顯示檢舉
 *   ⑥ 舊 footer 轉換：移除 ▼ 檢舉，插入 ▼ 倒讚（公開計數）與 ⋯ 選單
 *   ⑦ ▼ 倒讚 公開計數 0→1→0、推→倒/倒→推 互斥切換、downvote_flags 寫入/缺失 localOnly
 *   ⑧ window.cbVotePost 全域暴露 + 模擬真實 DOM onclick
 *
 * 不需要 Supabase / 瀏覽器；window.sbClient 以 mock 提供。
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
let pass = 0;
let fail = 0;

function ok(cond, msg) {
  if (cond) {
    pass++;
    console.log('  ✅ ' + msg);
  } else {
    fail++;
    console.error('  ❌ ' + msg);
  }
}

function eq(actual, expected, msg) {
  ok(
    JSON.stringify(actual) === JSON.stringify(expected),
    msg + '（實得 ' + JSON.stringify(actual) + '／期待 ' + JSON.stringify(expected) + '）'
  );
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function sampleNew(p) {
  return `<div class="card cb-t-qa" id="post-${p.id}">
  <div class="flex flex-wrap items-center gap-2 mb-2">
    <span class="chip">❓ 問答</span>
    <span class="chip">🏙 台中</span>
  </div>
  <h3 class="font-bold text-lg text-slate-800 mb-1">${p.title}</h3>
  <p class="text-slate-600">${p.content}</p>
  <div class="flex flex-wrap items-center gap-2 mt-3 border-t pt-3">
    <div class="cb-vote-group" style="display:flex;gap:6px;flex-wrap:wrap;">
      <button id="upbtn-${p.id}" class="vote-btn cb-vote-btn cb-up-btn" data-vote="up" data-post="${p.id}" data-up="${p.upvotes}" data-down="${p.downvote_flags}" data-my-vote="" onclick="cbVotePost('${p.id}','up',event)">▲ 推文 <span id="up-${p.id}">${p.upvotes}</span></button>
      <button id="dnbtn-${p.id}" class="vote-btn cb-vote-btn cb-down-btn" data-vote="down" data-post="${p.id}" data-up="${p.upvotes}" data-down="${p.downvote_flags}" data-my-vote="" onclick="cbVotePost('${p.id}','down',event)">▼ 倒讚 <span id="dn-${p.id}" class="cb-down-count">${p.downvote_flags}</span></button>
    </div>
    <button class="vote-btn" onclick="toggleComments('${p.id}')">💬 留言</button>
    <button class="vote-btn" onclick="openDm('${p.author_id}','${p.author_name}')">💌 私訊洽談</button>
    <button class="vote-btn cb-resonance-btn" onclick="toggleResonance('${p.id}','${p.author_id}','${p.author_name}','${p.circle_code}','${p.city_code}')">✨ 同頻收藏</button>
    <button class="vote-btn" onclick="shareBoardDeepLink('${p.id}')">🔗 分享</button>
  </div>
  <div id="cm-${p.id}" class="hidden mt-3"></div>
</div>`;
}

function sampleOld(p) {
  return `<div class="card cb-t-qa" id="post-${p.id}">
  <div class="flex flex-wrap items-center gap-2 mb-2">
    <span class="chip">❓ 問答</span>
  </div>
  <h3 class="font-bold text-lg text-slate-800 mb-1">${p.title}</h3>
  <div class="flex flex-wrap items-center gap-2 mt-3 border-t pt-3">
    <button class="vote-btn" onclick="votePost('${p.id}',1)">▲ 推文 <span id="up-${p.id}">${p.upvotes}</span></button>
    <button class="vote-btn" onclick="reportPost('${p.id}')">▼ 檢舉 <span id="rp-${p.id}">${p.reports}</span>/3</button>
    <button class="vote-btn" onclick="toggleComments('${p.id}')">💬 留言</button>
  </div>
</div>`;
}

const post = {
  id: 'p1',
  author_id: 'u-author',
  author_name: '作者',
  upvotes: 0,
  downvote_flags: 0,
  reports: 0,
  circle_code: 'FOOD_COFFEE',
  city_code: 'taichung',
  title: '測試貼文',
  content: '內容'
};

function makeBtn(up, down) {
  const classes = new Set();
  const attrs = {};
  return {
    dataset: { up: String(up), down: String(down) },
    attrs,
    classList: {
      toggle: (name, force) => {
        const on = force === undefined ? !classes.has(name) : !!force;
        if (on) classes.add(name); else classes.delete(name);
        return on;
      },
      add: (name) => classes.add(name),
      remove: (name) => classes.delete(name),
      contains: (name) => classes.has(name)
    },
    setAttribute(k, v) { attrs[k] = String(v); },
    getAttribute(k) { return attrs[k]; }
  };
}

function textOf(html) {
  return String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

function makeEl(tag) {
  return {
    tagName: tag,
    dataset: {},
    children: [],
    classList: {
      _s: new Set(),
      toggle(n, f) { const on = f === undefined ? !this._s.has(n) : !!f; if (on) this._s.add(n); else this._s.delete(n); return on; },
      add(n) { this._s.add(n); },
      remove(n) { this._s.delete(n); },
      contains(n) { return this._s.has(n); }
    },
    style: {},
    setAttribute(k, v) { this['data-' + k] = v; },
    getAttribute(k) { return this['data-' + k]; },
    appendChild(c) { this.children.push(c); return c; },
    removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); }
  };
}

async function main() {
  console.log('\n[A] 靜態結構與版本號');
  const js = fs.readFileSync(path.join(ROOT, 'circleboard_interactions.js'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'circleboard_interactions.css'), 'utf8');
  const index = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

  ok(js.includes('var VERSION = \'20261224_4\';'), 'JS 版號 20261224_4');
  ok(index.includes('circleboard_interactions.js?v=20261224_4'), 'index 載入 JS 版號 20261224_4');
  ok(index.includes('circleboard_interactions.css?v=20261224_3'), 'index 載入 CSS 版號 20261224_3（CSS 未改）');
  ok(js.includes('window.cbVotePost = cbVotePost'), 'JS 暴露全域 cbVotePost');
  ok(!/downvotes/.test(js), 'JS 完全不再參考 downvotes 欄位');
  ok(js.includes("select('upvotes,downvote_flags')"), 'JS 只讀/寫 upvotes,downvote_flags');
  ok(!js.includes('fallbackPatch'), 'JS 已移除 downvotes  fallback 路徑');
  ok(index.includes('p.downvote_flags') && !index.includes('p.downvotes'), 'index 只讀 downvote_flags');
  ok(index.includes('cbVotePost'), 'index 互動列使用 cbVotePost');
  ok(index.includes('▼ 倒讚'), 'index 底部有 ▼ 倒讚');
  ok(index.includes('▼ 倒讚 <span'), 'index 倒讚公開顯示計數');
  ok(!index.includes('▼ 倒讚</button>'), 'index 已移除舊無計數倒讚按鈕');
  ok(index.includes('data-my-vote='), 'index 含 data-my-vote 狀態屬性');
  ok(js.includes('data-my-vote='), 'JS 含 data-my-vote 狀態屬性');
  ok(js.includes('function getVoteMeta'), 'JS 含票數/狀態 meta');
  ok(js.includes('localOnly'), 'JS 含欄位缺失本地降級');
  ok(js.includes('▼ 倒讚 <span'), 'JS 倒讚公開計數渲染');
  ok(js.includes('Math.max(0, currentUp - 1)'), 'JS 推→倒讚會減 up');
  ok(index.includes('💬 留言') && index.includes('💌 私訊洽談') && index.includes('✨ 同頻收藏') && index.includes('🔗 分享'), '底部保留留言/私訊/收藏/分享');
  const footerStart = index.indexOf('cb-vote-group');
  const footerEnd = index.indexOf('id="cm-', footerStart);
  const footer = footerStart >= 0 && footerEnd > footerStart ? index.slice(footerStart, footerEnd) : '';
  ok(footer.includes('▼ 倒讚') && footer.includes('💬 留言'), 'footer 含倒讚與留言');
  ok(footer.indexOf('▼ 倒讚') < footer.indexOf('💬 留言'), '倒讚在留言之前');
  ok(footer.indexOf('💬 留言') < footer.indexOf('💌 私訊洽談'), '留言在私訊之前');
  ok(footer.indexOf('💌 私訊洽談') < footer.indexOf('✨ 同頻收藏'), '私訊在收藏之前');
  ok(footer.indexOf('✨ 同頻收藏') < footer.indexOf('🔗 分享'), '收藏在分享之前');
  ok(!index.includes('onclick="reportPost('), 'index 已移除 reportPost 按鈕');
  ok(!index.includes('▼ 檢舉'), 'index 底部無檢舉按鈕');
  ok(css.includes('.cb-post-menu'), 'CSS 含 ⋯ 選單樣式');
  ok(css.includes('.cb-vote-on'), 'CSS 含投票 active 樣式');
  ok(js.includes('function computeVote'), 'JS 含 computeVote 狀態機');
  ok(js.includes('function cbVotePost'), 'JS 含 cbVotePost');
  ok(js.includes('function cbOpenReport'), 'JS 含檢舉流程');
  ok(js.includes('function cbDeletePost'), 'JS 含刪除流程');
  ok(js.includes('function cbTogglePostMenu'), 'JS 含 ⋯ 選單');
  ok(js.includes('function cbSubmitReport'), 'JS 含檢舉送出');
  ok(js.includes('詐騙廣告') && js.includes('色情暴力') && js.includes('惡意洗版') && js.includes('不實資訊'), 'JS 含 4 種檢舉理由');
  ok(!fs.existsSync(path.join(ROOT, '20261224_chat_opt_ins.sql')), '未混入私密 SQL');
  ok(!/Founder_Memoir/i.test(fs.readFileSync(path.join(ROOT, 'circleboard_interactions.js'), 'utf8')), 'JS 未含 Founder_Memoir 私密路徑');

  console.log('\n[B] vm 沙箱：載入外掛並取得測試 hook');
  const els = {};
  const store = new Map();
  const sandbox = {
    console,
    setTimeout,
    clearTimeout,
    document: {
      readyState: 'complete',
      body: makeEl('body'),
      addEventListener() {},
      removeEventListener() {},
      getElementById: (id) => els[id] || null,
      querySelectorAll: () => [],
      createElement: () => makeEl('div')
    },
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
      clear: () => store.clear()
    },
    alert: (m) => { sandbox.__lastAlert = m; }
  };
  sandbox.window = sandbox;
  sandbox.window.document = sandbox.document;
  sandbox.window.localStorage = sandbox.localStorage;
  sandbox.window.currentUser = { id: 'u1', name: 'U1' };
  sandbox.window.toast = () => {};
  sandbox.window.alert = (m) => { sandbox.__lastAlert = m; };
  sandbox.window.renderPost = () => sampleNew(post);
  sandbox.window.loadPosts = () => {};

  vm.createContext(sandbox);
  vm.runInContext(js, sandbox, { filename: 'circleboard_interactions.js' });
  const T = sandbox.window.__cbInteractionsTest;
  ok(T && T.version === '20261224_4', '外掛啟動並暴露測試 hook');
  ok(typeof sandbox.window.cbVotePost === 'function' && sandbox.window.cbVotePost === T.cbVotePost, 'window.cbVotePost 已暴露且與測試 hook 一致');

  console.log('\n[C] computeVote 狀態機');
  eq(T.computeVote(null, 'up', 0, 0), { vote: 'up', up: 1, down: 0 }, '未投票 → 推 +1');
  eq(T.computeVote('up', 'up', 1, 0), { vote: null, up: 0, down: 0 }, '已推 → 收回 -1');
  eq(T.computeVote(null, 'up', 1, 0), { vote: 'up', up: 2, down: 0 }, '未投票再推 +1');
  eq(T.computeVote('up', 'down', 2, 0), { vote: 'down', up: 1, down: 1 }, '推 → 倒讚互斥切換（up 2→1、down 0→1）');
  eq(T.computeVote('down', 'up', 2, 1), { vote: 'up', up: 3, down: 0 }, '倒讚 → 推自動退倒讚');
  eq(T.computeVote('down', 'down', 2, 1), { vote: null, up: 2, down: 0 }, '已倒讚 → 收回 -1');
  eq(T.computeVote(null, 'down', 2, 0), { vote: 'down', up: 2, down: 1 }, '未投票 → 倒讚 +1');
  eq(T.computeVote('up', 'down', 0, 0), { vote: 'down', up: 0, down: 1 }, '不會出現負數');
  eq(T.computeVote('up', 'up', 0, 0), { vote: null, up: 0, down: 0 }, '0 收回不出現負數');

  console.log('\n[D] cbInteractCard：新舊 footer 轉換');
  const newOut = T.cbInteractCard(sampleNew(post), post);
  ok(newOut.includes('cb-post-menu-wrap'), '新 footer 注入 ⋯ 選單');
  ok(!newOut.includes('onclick="reportPost('), '新 footer 無檢舉按鈕');
  ok(newOut.includes('data-cb-post-reports'), '卡片帶檢舉計數 data');
  ok(newOut.includes('cb-post-menu-trigger'), '新 footer 含 ⋯ 觸發鈕');
  ok(newOut.includes('cbDeletePost') && newOut.includes('cbOpenReport'), '新 footer 含刪除/檢舉選單項目');
  ok(newOut.includes('👤 作者'), '作者名移到標頭');
  ok(newOut.indexOf('cbVotePost') < newOut.indexOf('💬 留言'), '投票在留言之前');

  const oldOut = T.cbInteractCard(sampleOld(post), post);
  ok(oldOut.includes('cbVotePost'), '舊 footer 轉換為 cbVotePost');
  ok(!oldOut.includes('onclick="reportPost('), '舊 footer 移除 reportPost');
  ok(oldOut.includes('▼ 倒讚'), '舊 footer 加入 ▼ 倒讚');
  ok(oldOut.includes('cb-post-menu-wrap'), '舊 footer 加入 ⋯ 選單');
  ok(oldOut.indexOf('▼ 倒讚') < oldOut.indexOf('💬 留言'), '舊 footer 順序正確');
  ok(textOf(newOut).includes('▼ 倒讚 0'), '新 footer 倒讚公開 0');
  ok(textOf(oldOut).includes('▼ 倒讚 0'), '舊 footer 轉換後倒讚公開 0');
  ok(newOut.includes('data-my-vote'), '新 footer 含 data-my-vote');
  const modDown = Object.assign({}, post, { downvote_flags: 1 });
  const downOne = T.cbInteractCard(sampleNew(modDown), modDown);
  ok(textOf(downOne).includes('▼ 倒讚 1'), '新 footer 倒讚公開 1');
  const modOldDown = Object.assign({}, post, { downvote_flags: 1 });
  const oldDownOne = T.cbInteractCard(sampleOld(modOldDown), modOldDown);
  ok(textOf(oldDownOne).includes('▼ 倒讚 1'), '舊 footer 轉換後倒讚公開 1');

  console.log('\n[E] cbVotePost：5 次點擊（600ms 間隔）');
  let server = { upvotes: 0, downvote_flags: 0 };
  let serverMode = 'ok';
  let lastPatch = null;

  function resetVote(up, down, mode) {
    serverMode = mode || 'ok';
    store.clear();
    try { localStorage.removeItem('cb_vote_counts_v1'); } catch (e) {}
    sandbox.window.currentUser = { id: 'u1', name: 'U1' };
    sandbox.__lastAlert = undefined;
    sandbox.window.sbClient = {
      from: () => ({
        update: (patch) => {
          lastPatch = patch;
          if (serverMode === 'local_only') {
            return { eq: () => ({ select: () => ({ maybeSingle: () => Promise.resolve({ data: null, error: { code: '42703', message: 'column downvote_flags does not exist' } }) }) }) };
          }
          Object.assign(server, patch);
          const row = { upvotes: server.upvotes, downvote_flags: server.downvote_flags };
          return { eq: () => ({ select: () => ({ maybeSingle: () => Promise.resolve({ data: row, error: null }) }) }) };
        }
      })
    };
    const upBtn = makeBtn(up, down);
    const downBtn = makeBtn(up, down);
    upBtn.dataset.up = String(up);
    upBtn.dataset.down = String(down);
    downBtn.dataset.up = String(up);
    downBtn.dataset.down = String(down);
    els['upbtn-p1'] = upBtn;
    els['dnbtn-p1'] = downBtn;
    els['up-p1'] = { textContent: String(up) };
    els['dn-p1'] = { textContent: String(down) };
    server = { upvotes: up, downvote_flags: down };
  }

  async function click(dir) {
    await T.cbVotePost('p1', dir, { stopPropagation() {} });
    await sleep(550);
  }

  resetVote(0, 0);
  const seq = [];
  for (let i = 0; i < 5; i++) {
    await click('up');
    seq.push(Number(els['up-p1'].textContent));
  }
  eq(seq, [1, 0, 1, 0, 1], '5 次推文 1 → 0 → 1 → 0 → 1（無灌水）');

  console.log('\n[F] 500ms 防連點');
  resetVote(0, 0);
  await T.cbVotePost('p1', 'up', { stopPropagation() {} });
  eq(Number(els['up-p1'].textContent), 1, '首次點擊 +1');
  await sleep(100);
  await T.cbVotePost('p1', 'up', { stopPropagation() {} });
  eq(Number(els['up-p1'].textContent), 1, '100ms 內第二次點擊被忽略');
  await sleep(600);
  await T.cbVotePost('p1', 'up', { stopPropagation() {} });
  eq(Number(els['up-p1'].textContent), 0, '鎖到期後可正常收回');

  console.log('\n[G] 倒讚互斥切換與公開計數');
  resetVote(2, 0, 'ok');
  T.setMyVote('p1', 'up');
  await T.cbVotePost('p1', 'down', { stopPropagation() {} });
  await sleep(600);
  eq({ up: Number(els['up-p1'].textContent), down: Number(els['dn-p1'].textContent) }, { up: 1, down: 1 }, '推 → 倒：up 2→1、down 0→1');
  eq(els['dnbtn-p1'].dataset.down, '1', '倒讚 data-down 同步');
  await T.cbVotePost('p1', 'up', { stopPropagation() {} });
  await sleep(600);
  eq({ up: Number(els['up-p1'].textContent), down: Number(els['dn-p1'].textContent) }, { up: 2, down: 0 }, '倒 → 推：down 1→0、up 1→2');
  await T.cbVotePost('p1', 'down', { stopPropagation() {} });
  await sleep(600);
  eq({ up: Number(els['up-p1'].textContent), down: Number(els['dn-p1'].textContent) }, { up: 1, down: 1 }, '再推 → 倒：up 2→1、down 0→1');
  await T.cbVotePost('p1', 'down', { stopPropagation() {} });
  await sleep(600);
  eq({ up: Number(els['up-p1'].textContent), down: Number(els['dn-p1'].textContent) }, { up: 1, down: 0 }, '已倒再點倒：down 1→0、up 維持 1');

  console.log('\n[K] 倒讚 0→1→0、互斥切換、fallback/localOnly');
  resetVote(0, 0, 'ok');
  await T.cbVotePost('p1', 'down', { stopPropagation() {} });
  await sleep(600);
  eq(els['dn-p1'].textContent, '1', '未投票 → 倒讚：▼ 倒讚 0→1');
  await T.cbVotePost('p1', 'down', { stopPropagation() {} });
  await sleep(600);
  eq(els['dn-p1'].textContent, '0', '已倒再點倒：▼ 倒讚 1→0（收回）');
  eq(Number(els['up-p1'].textContent), 0, '收回後 up 維持 0');

  resetVote(0, 0, 'ok');
  await T.cbVotePost('p1', 'up', { stopPropagation() {} });
  await sleep(600);
  eq({ up: Number(els['up-p1'].textContent), down: Number(els['dn-p1'].textContent) }, { up: 1, down: 0 }, '未投票 → 推：▲1/▼0');
  await T.cbVotePost('p1', 'down', { stopPropagation() {} });
  await sleep(600);
  eq({ up: Number(els['up-p1'].textContent), down: Number(els['dn-p1'].textContent) }, { up: 0, down: 1 }, '推 → 倒：▲0/▼1');
  await T.cbVotePost('p1', 'up', { stopPropagation() {} });
  await sleep(600);
  eq({ up: Number(els['up-p1'].textContent), down: Number(els['dn-p1'].textContent) }, { up: 1, down: 0 }, '倒 → 推：▲1/▼0');
  const modRerender = Object.assign({}, post, { upvotes: 1, downvote_flags: 0 });
  const rerender = T.cbInteractCard(sampleNew(modRerender), modRerender);
  ok(rerender.includes('data-my-vote="up"'), '重整後保留推文亮燈');
  ok(textOf(rerender).includes('▲ 推文 1'), '重整後顯示 ▲ 推文 1');
  ok(textOf(rerender).includes('▼ 倒讚 0'), '重整後顯示 ▼ 倒讚 0');

  resetVote(0, 0, 'local_only');
  await T.cbVotePost('p1', 'down', { stopPropagation() {} });
  await sleep(600);
  eq({ up: Number(els['up-p1'].textContent), down: Number(els['dn-p1'].textContent) }, { up: 0, down: 1 }, 'downvote_flags 缺失時本地維持 0/1');
  eq(T.getVoteMeta('p1').localOnly, true, 'localOnly 標記');
  ok(!Object.prototype.hasOwnProperty.call(lastPatch, 'downvotes'), 'localOnly 試探不寫 downvotes');
  eq(sandbox.__lastAlert, undefined, '欄位缺失不報錯');
  const modLocal = Object.assign({}, post, { upvotes: 0, downvote_flags: 0 });
  const rerenderLocal = T.cbInteractCard(sampleNew(modLocal), modLocal);
  ok(textOf(rerenderLocal).includes('▼ 倒讚 1'), '重整後保留本地倒讚 1');
  ok(rerenderLocal.includes('data-my-vote="down"'), '重整後保留倒讚亮燈');
  ok(rerenderLocal.includes('data-cb-local="true"'), '卡片標記本地降級');

  console.log('\n[L] 全域暴露 + 真實 onclick 模擬');
  ok(typeof sandbox.window.cbVotePost === 'function' && sandbox.window.cbVotePost === T.cbVotePost, 'window.cbVotePost 已暴露且與測試 hook 一致');
  const upOnclick = /onclick="(cbVotePost\('p1','up',event\))"/.exec(newOut)[1];
  const downOnclick = /onclick="(cbVotePost\('p1','down',event\))"/.exec(newOut)[1];
  ok(!!upOnclick && !!downOnclick, '新 footer 含真實 up/down onclick 屬性');
  const runOnclick = (src) => vm.runInContext('(function(event){ ' + src + ' })', sandbox)({ stopPropagation() {} });
  resetVote(0, 0, 'ok');
  runOnclick(upOnclick);
  await sleep(650);
  eq(Number(els['up-p1'].textContent), 1, '真實 onclick：未投票 → 推文 1');
  ok(!Object.prototype.hasOwnProperty.call(lastPatch, 'downvotes'), 'onclick 寫入不含 downvotes');
  runOnclick(downOnclick);
  await sleep(650);
  eq({ up: Number(els['up-p1'].textContent), down: Number(els['dn-p1'].textContent) }, { up: 0, down: 1 }, '真實 onclick：推 → 倒互斥切換');
  runOnclick(downOnclick);
  await sleep(650);
  eq({ up: Number(els['up-p1'].textContent), down: Number(els['dn-p1'].textContent) }, { up: 0, down: 0 }, '真實 onclick：已倒收回');

  console.log('\n[H] ⋯ 選單作者/非作者');
  function setupMenu(isAuthor) {
    store.clear();
    const deleteBtn = makeEl('button');
    const reportBtn = makeEl('button');
    deleteBtn.dataset.role = 'author';
    reportBtn.dataset.role = 'report';
    const menu = makeEl('div');
    menu.id = 'cb-menu-p1';
    menu.classList.add('hidden');
    menu.querySelectorAll = (sel) => {
      if (sel === '[data-cb-author-only]') return [deleteBtn];
      if (sel === '[data-cb-non-author]') return [reportBtn];
      return [];
    };
    els['cb-menu-p1'] = menu;
    sandbox.window.currentUser = isAuthor ? { id: 'u-author', name: '作者' } : { id: 'u-other', name: '其他' };
    T.cbTogglePostMenu({ stopPropagation() {} }, 'p1', 'u-author');
    return { deleteBtn, reportBtn, menu };
  }

  let m = setupMenu(true);
  eq(m.deleteBtn.classList.contains('hidden'), false, '作者選單顯示刪除');
  eq(m.reportBtn.classList.contains('hidden'), true, '作者選單隱藏檢舉');
  m = setupMenu(false);
  eq(m.deleteBtn.classList.contains('hidden'), true, '非作者選單隱藏刪除');
  eq(m.reportBtn.classList.contains('hidden'), false, '非作者選單顯示檢舉');

  console.log('\n[I] 檢舉防重（localStorage）');
  store.clear();
  sandbox.window.currentUser = { id: 'u1', name: 'U1' };
  const key = 'u:u1:p1';
  store.set('***', JSON.stringify({ [key]: { reason: '詐騙廣告', at: Date.now() } }));
  eq(T.hasReported('p1'), true, '同一人同一篇已檢舉時擋下');

  console.log('\n[J] 檢舉送出 mock（1 次、防重）');
  store.clear();
  sandbox.window.currentUser = { id: 'u1', name: 'U1' };
  const reportCard = makeEl('div');
  reportCard.id = 'post-p1';
  reportCard.dataset.cbPostReports = '0';
  els['post-p1'] = reportCard;
  sandbox.window.sbClient = {
    from: () => ({
      update: (patch) => ({
        eq: () => ({
          select: () => ({
            maybeSingle: () => Promise.resolve({
              data: { reports: patch.reports, is_hidden: patch.is_hidden },
              error: null
            })
          })
        })
      })
    })
  };
  T.cbSubmitReport('p1', '詐騙廣告');
  await sleep(80);
  eq(T.hasReported('p1'), true, '檢舉成功後本地防重紀錄存在');
  eq(reportCard.dataset.cbPostReports, '1', '檢舉計數 +1');
  T.cbSubmitReport('p1', '不實資訊');
  await sleep(80);
  const reportsAfter = JSON.parse(store.get('***') || '{}');
  eq(reportsAfter['u:u1:p1'] && reportsAfter['u:u1:p1'].reason, '詐騙廣告', '同一人同一篇不能二次檢舉');

  console.log('\n=== summary ===');
  console.log(`PASS ${pass} / FAIL ${fail}`);
  if (fail > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});