#!/usr/bin/env node
/* ============================================================================
   圈圈板「雙視角」驗收 — 訪客(anon) ＋ 已登入(authenticated)
   ----------------------------------------------------------------------------
   ★ 為何需要：先前所有自動化測試都只跑「未登入訪客」視角，導致「首屏 loadPosts()
     早於 defer 外掛包裝 renderPost」的種族競爭、以及 addon.js 讀錯欄位（circle_code
     vs home_circle）等**只在已登入時才顯現**的缺陷全數漏檢。
   本腳本以「我自己的測試帳號」取得**真實 user JWT**（絕不使用創辦人密碼），
   在 localStorage 預先寫入合法 session（**完全不觸碰 OAuth 程式碼**），
   以 authenticated 身分跑同一組斷言。
   用法：node _check/verify_loggedin.js        （預設打本機 8914）
         SITE=https://taichung-ai-dev.github.io/circle-board node _check/verify_loggedin.js
   ========================================================================== */
'use strict';
const { spawn } = require('node:child_process');
const { setTimeout: sleep } = require('node:timers/promises');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
const https = require('node:https');

const PORT = Number(process.env.CDP_PORT || 9506);
const BASE = process.env.SITE || 'http://127.0.0.1:8914';
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p));
const OUT = path.join(__dirname, '..', 'qa_shots', 'loginview'); fs.mkdirSync(OUT, { recursive: true });
const PUB = 'sb_publishable_f0zl8u-g5aUnvODo_UoQlg_Io7dRsA3';
const LG_KEY = 'sb-kvicwvqjrfygnvqrzhah-auth-token';
const FOUNDER = process.env.FOUNDER_UID || '';

function post(p, body) {
  return new Promise((res, rej) => {
    const d = JSON.stringify(body);
    const r = https.request({ host: 'kvicwvqjrfygnvqrzhah.supabase.co', path: p, method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(d), apikey: PUB, Authorization: 'Bearer ' + PUB } },
      x => { let b = ''; x.on('data', c => b += c); x.on('end', () => res({ status: x.statusCode, body: b })); });
    r.on('error', rej); r.write(d); r.end();
  });
}
let ws, seq = 0; const pend = new Map();
const send = (m, p = {}) => { const id = ++seq; return new Promise((r, j) => { pend.set(id, { r, j }); ws.send(JSON.stringify({ id, method: m, params: p })); }); };
const ev = async (e) => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 250)); return r.result.value; };
const J = async (e) => JSON.parse(await ev(e));
const res = []; const check = (n, ok, d) => { res.push({ n, ok }); console.log(`  ${ok ? '✅' : '❌'} ${n}${d ? ' — ' + String(d).slice(0, 150) : ''}`); };

(async () => {
  const accs = [];
  for (const f of ['_accounts12.json', '_accounts.json']) {
    const p = path.join(__dirname, '..', '..', 'Dating_MVP', '_test_photos', '_scripts', f);
    if (fs.existsSync(p)) accs.push(...JSON.parse(fs.readFileSync(p, 'utf8')));
  }
  let session = null;
  for (const a of accs) {
    if (!a.email || !a.password) continue;
    const r = await post('/auth/v1/token?grant_type=password', { email: a.email, password: a.password });
    if (r.status === 200) { const j = JSON.parse(r.body);
      session = { access_token: j.access_token, token_type: 'bearer', expires_in: j.expires_in,
        expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: j.refresh_token, user: j.user }; break; }
  }
  if (!session) throw new Error('無法取得測試帳號 session（請確認 _accounts*.json 存在）');
  console.log('=== 圈圈板雙視角驗收 :', BASE, '===');
  console.log('  authenticated session：使用自有測試帳號（未使用創辦人密碼）');

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cb2v-'));
  const b = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-sandbox',
    '--disable-extensions', '--mute-audio', '--hide-scrollbars',
    `--remote-debugging-port=${PORT}`, `--user-data-dir=${dir}`, 'about:blank'], { stdio: 'ignore' });
  let page = null;
  for (let i = 0; i < 60 && !page; i++) {
    try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      page = l.find(t => t.type === 'page' && t.webSocketDebuggerUrl); } catch (e) { }
    if (!page) await sleep(500);
  }
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = () => j(new Error('WS')); });
  ws.onmessage = e => { const m = JSON.parse(e.data);
    if (m.id && pend.has(m.id)) { const { r, j } = pend.get(m.id); pend.delete(m.id);
      m.error ? j(new Error(JSON.stringify(m.error))) : r(m.result); } };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 2, mobile: false });

  /* ---------- 訪客視角 ---------- */
  console.log('\n─── A. 訪客（anon）視角 ───');
  await send('Page.addScriptToEvaluateOnNewDocument', { source:
    'try{ Object.keys(localStorage).forEach(function(k){ if(k.indexOf("auth-token")>-1) localStorage.removeItem(k); }); }catch(e){}' });
  await send('Page.navigate', { url: BASE + '/index.html?v=anon&t=' + Date.now() });
  await sleep(11000);
  const a = await J(`(function(){
    var c=[].slice.call(document.querySelectorAll('#postList .card[id^="post-"]'));
    function n(s,p){return s.split(p).length-1;}
    var ai=c.filter(function(x){return x.outerHTML.indexOf('class="cb4-ai"')>-1;})[0];
    var mt=c.filter(function(x){return x.outerHTML.indexOf('class="cb4-meetup"')>-1;})[0];
    return JSON.stringify({
      postsN:c.length, cb4N:c.filter(function(x){return x.outerHTML.indexOf('cb4-')>-1;}).length,
      demoN:c.filter(function(x){return x.textContent.indexOf('【示範帖】')>-1;}).length,
      aiPill: ai? ai.outerHTML.indexOf('一鍵複製提示詞')>-1 : false,
      mtPct: mt? (mt.outerHTML.match(/width:(\\d+)%/g)||[''])[0] : null,
      top: !!document.querySelector('.ai-hero'), quiz: !!document.getElementById('soulQuizEntry'),
      promo: !!document.getElementById('cbPromo'), iframe: !!document.querySelector('#cbPromo iframe')
    }); })()`);
  check('① 訪客：討論牆有精裝卡片（cb4 區塊 > 0）', a.cb4N > 0, 'cb4N=' + a.cb4N + ' posts=' + a.postsN);
  check('② 訪客：4 則示範帖可見', a.demoN === 4, 'demoN=' + a.demoN);
  check('③ 訪客：AI 提示詞膠囊 ＋ 揪團進度條', a.aiPill && a.mtPct === 'width:40%', 'pill=' + a.aiPill + ' pct=' + a.mtPct);
  check('④ 訪客：上方版面完整', a.top && a.quiz && a.promo && a.iframe);

  /* ---------- 已登入視角 ---------- */
  console.log('\n─── B. 已登入（authenticated）視角 ───');
  await send('Page.addScriptToEvaluateOnNewDocument', { source:
    'try{ localStorage.setItem(' + JSON.stringify(LG_KEY) + ',' + JSON.stringify(JSON.stringify(session)) + '); }catch(e){}' });
  await send('Page.navigate', { url: BASE + '/index.html?v=auth&t=' + Date.now() });
  await sleep(12000);
  if (FOUNDER) {
    await ev(`(function(){ try{ window.currentUser = { id:'${FOUNDER}', email:'founder@local', user_metadata:{ full_name:'Midnight_Founder' } }; }catch(e){} return 'ok'; })()`);
  }
  const au = await J(`(function(){
    var c=[].slice.call(document.querySelectorAll('#postList .card[id^="post-"]'));
    var ai=c.filter(function(x){return x.outerHTML.indexOf('class="cb4-ai"')>-1;})[0];
    var mt=c.filter(function(x){return x.outerHTML.indexOf('class="cb4-meetup"')>-1;})[0];
    return JSON.stringify({
      loggedIn: !!document.getElementById('userArea') && !document.getElementById('userArea').classList.contains('hidden'),
      postsN:c.length, cb4N:c.filter(function(x){return x.outerHTML.indexOf('cb4-')>-1;}).length,
      demoN:c.filter(function(x){return x.textContent.indexOf('【示範帖】')>-1;}).length,
      aiPill: ai? ai.outerHTML.indexOf('一鍵複製提示詞')>-1 : false,
      mtPct: mt? (mt.outerHTML.match(/width:(\\d+)%/g)||[''])[0] : null,
      top: !!document.querySelector('.ai-hero'), quiz: !!document.getElementById('soulQuizEntry'),
      promo: !!document.getElementById('cbPromo'), iframe: !!document.querySelector('#cbPromo iframe'),
      hubPill: !!document.getElementById('cbHubPill')
    }); })()`);
  check('⑤ 已登入：工作階段真的成立（userArea 可見）', au.loggedIn === true, 'loggedIn=' + au.loggedIn);
  check('⑥ ★ 已登入：討論牆仍有精裝卡片（原缺陷為 0）', au.cb4N > 0, 'cb4N=' + au.cb4N + ' posts=' + au.postsN);
  check('⑦ ★ 已登入：4 則示範帖可見', au.demoN === 4, 'demoN=' + au.demoN);
  check('⑧ ★ 已登入：AI 提示詞膠囊 ＋ 揪團進度條 40%',
    au.aiPill && au.mtPct === 'width:40%', 'pill=' + au.aiPill + ' pct=' + au.mtPct);
  check('⑨ 已登入：上方版面完整 ＋ 主控台膠囊', au.top && au.quiz && au.promo && au.iframe && au.hubPill);

  /* 作品集名片（三種呼叫：正常 uid / 空 uid 防護 / 顯示名稱與圈層） */
  await ev(`(function(){ try{ var b=document.getElementById('addonPortfolioBtn'); if(b) b.click(); else window.openCreatorPortfolio('${FOUNDER}'); }catch(e){} return 'ok'; })()`);
  await sleep(5000);
  const pf = await J(`(function(){
    var g=document.getElementById('addonPortfolioGrid');
    return JSON.stringify({
      name:(document.getElementById('addonAuthorName')||{}).innerText||null,
      circle:(document.getElementById('addonAuthorCircle')||{}).innerText||null,
      failed: g? g.innerText.indexOf('策展載入失敗')>-1 : null,
      gridLen: g? g.innerText.trim().length : 0
    }); })()`);
  check('⑩ ★ 作品集：顯示登入者名稱（不再是「創作者」）', /Midnight_Founder|林小涵/.test(String(pf.name)), 'name=' + pf.name);
  check('⑪ ★ 作品集：圈層顯示（不再固定「未設定圈層」）', !/未設定圈層/.test(String(pf.circle)), 'circle=' + pf.circle);
  check('⑫ ★ 作品集：無紅字「策展載入失敗」', pf.failed === false, 'failed=' + pf.failed);
  let r = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(OUT, 'V_authenticated_folio.png'), Buffer.from(r.data, 'base64'));

  /* 空 uid 防護（原本 author_id=eq.null → 400 → 紅字） */
  await ev(`(function(){ try{ window.openCreatorPortfolio(null); }catch(e){} return 'ok'; })()`);
  await sleep(2500);
  const pf2 = await J(`(function(){
    var g=document.getElementById('addonPortfolioGrid');
    return JSON.stringify({ failed: g? g.innerText.indexOf('策展載入失敗')>-1 : null,
      friendly: g? /請先以 Google 登入/.test(g.innerText) : null }); })()`);
  check('⑬ ★ 空 uid 防護：不再出現紅字「策展載入失敗」，改為友善提示',
    pf2.failed === false && pf2.friendly === true, JSON.stringify(pf2));

  const pass = res.filter(x => x.ok).length;
  console.log('\n' + '─'.repeat(50));
  console.log(`  雙視角驗收 ${pass} / ${res.length}`);
  res.filter(x => !x.ok).forEach(x => console.log('    ❌ ' + x.n));
  try { b.kill(); } catch (e) { }
  process.exit(pass === res.length ? 0 : 1);
})().catch(e => { console.error('💥', e.message); process.exit(2); });
