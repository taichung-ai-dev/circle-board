#!/usr/bin/env node
/* 已登入視角診斷：注入「真實 authenticated session」+ 創辦人 uid，重現創辦人畫面
   ★ 使用我自己的測試帳號取得真實 user JWT（絕不使用、也不輸入創辦人密碼）
   ★ 完全不觸碰 OAuth 程式碼，只在 localStorage 預先放入合法 session */
'use strict';
const { spawn } = require('node:child_process');
const { setTimeout: sleep } = require('node:timers/promises');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
const https = require('node:https');

const PORT = 9486;
const BASE = process.env.SITE || 'https://taichung-ai-dev.github.io/circle-board';
const OUT = path.join(__dirname, '..', 'qa_shots', 'loginview'); fs.mkdirSync(OUT, { recursive: true });
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p));

const SUPA = 'https://kvicwvqjrfygnvqrzhah.supabase.co';
const PUB = 'sb_publishable_f0zl8u-g5aUnvODo_UoQlg_Io7dRsA3';
const REF = 'kvicwvqjrfygnvqrzhah';
const LG_KEY = 'sb-' + REF + '-auth-token';
const FOUNDER = process.env.FOUNDER_UID;

function post(host, p, body, headers) {
  return new Promise((res, rej) => {
    const data = JSON.stringify(body);
    const r = https.request({ host, path: p, method: 'POST',
      headers: Object.assign({ 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) }, headers) },
      x => { let b = ''; x.on('data', c => b += c); x.on('end', () => res({ status: x.statusCode, body: b })); });
    r.on('error', rej); r.write(data); r.end();
  });
}

let ws, seq = 0; const pend = new Map();
const send = (m, p = {}) => { const id = ++seq; return new Promise((r, j) => { pend.set(id, { r, j }); ws.send(JSON.stringify({ id, method: m, params: p })); }); };
const ev = async (e) => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) return 'EXC:' + JSON.stringify(r.exceptionDetails).slice(0, 220); return r.result.value; };
const J = async (e) => JSON.parse(await ev(e));

(async () => {
  /* 1) 用我自己的測試帳號換真實 session（不列印任何密碼） */
  const accs = [];
  for (const f of ['_accounts12.json', '_accounts.json']) {
    const p = path.join(__dirname, '..', '..', 'Dating_MVP', '_test_photos', '_scripts', f);
    if (fs.existsSync(p)) accs.push(...JSON.parse(fs.readFileSync(p, 'utf8')));
  }
  let session = null;
  for (const a of accs) {
    if (!a.email || !a.password) continue;
    const r = await post('kvicwvqjrfygnvqrzhah.supabase.co', '/auth/v1/token?grant_type=password',
      { email: a.email, password: a.password }, { apikey: PUB, Authorization: 'Bearer ' + PUB });
    if (r.status === 200) {
      const j = JSON.parse(r.body);
      session = { access_token: j.access_token, token_type: 'bearer', expires_in: j.expires_in,
        expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: j.refresh_token, user: j.user };
      console.log('✅ 取得真實 authenticated session（測試帳號 ' + a.name + '）');
      break;
    }
  }
  if (!session) throw new Error('無法取得測試帳號 session');

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cblogin-'));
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

  /* 2) 導航前把「合法 session」寫入 localStorage（等同使用者已登入；不改任何 OAuth 程式碼） */
  await send('Page.addScriptToEvaluateOnNewDocument', { source:
    'try{ localStorage.setItem(' + JSON.stringify(LG_KEY) + ',' + JSON.stringify(JSON.stringify(session)) + '); }catch(e){}' });

  await send('Page.navigate', { url: BASE + '/?loginview=' + Date.now() });
  await sleep(14000);

  /* 3) 把 currentUser 換成創辦人 uid（addon.js 於呼叫時讀 window.currentUser） */
  if (FOUNDER) {
    await ev(`(function(){ try{ window.currentUser = { id:'${FOUNDER}', email:'founder@local', user_metadata:{ full_name:'Midnight_Founder' } }; }catch(e){} return 'ok'; })()`);
  }
  const st = await J(`(function(){
    return JSON.stringify({
      sessionOk: !!document.getElementById('userArea') && !document.getElementById('userArea').classList.contains('hidden'),
      guestHidden: document.getElementById('guestArea') ? document.getElementById('guestArea').classList.contains('hidden') : null,
      badge: (document.getElementById('userBadge')||{}).textContent || null,
      composeVisible: document.getElementById('composeBox') ? !document.getElementById('composeBox').classList.contains('hidden') : null,
      circleVal: (document.getElementById('circleSelect')||{}).value || null,
      regionVal: (document.getElementById('regionSelect')||{}).value || null,
      typeVal: (document.getElementById('typeSelect')||{}).value || null,
      postsN: document.querySelectorAll('#postList .card[id^="post-"]').length,
      demoN: [].slice.call(document.querySelectorAll('#postList .card[id^="post-"]')).filter(function(c){return c.textContent.indexOf('【示範帖】')>-1;}).length,
      cb4N: [].slice.call(document.querySelectorAll('#postList .card[id^="post-"]')).filter(function(c){return c.outerHTML.indexOf('cb4-')>-1;}).length,
      portfolioBtn: !!document.getElementById('addonPortfolioBtn'),
      lgKeys: Object.keys(localStorage).filter(function(k){return k.indexOf('auth-token')>-1;})
    });
  })()`);
  console.log('\n=== 已登入狀態指紋 ===');
  console.log(JSON.stringify(st, null, 1));

  const shot = async (n) => { const r = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT, n), Buffer.from(r.data, 'base64')); console.log('  📸 ' + n); };

  await shot('L1_wall_loggedin.png');

  /* 4) 開作品集名片 */
  await ev(`(function(){ var b=document.getElementById('addonPortfolioBtn'); if(b) b.click(); return 'ok'; })()`);
  await sleep(4500);
  const folio = await J(`(function(){
    var g=document.getElementById('addonPortfolioGrid');
    var m=document.getElementById('addonPortfolioModal');
    return JSON.stringify({
      open: m? !m.classList.contains('hidden') : false,
      name: (document.getElementById('addonAuthorName')||{}).innerText || null,
      circle: (document.getElementById('addonAuthorCircle')||{}).innerText || null,
      grid: g? g.innerText.replace(/\\s+/g,' ').trim().slice(0,90) : null,
      failed: g? g.innerText.indexOf('策展載入失敗')>-1 : null
    });
  })()`);
  console.log('\n=== 作品集名片狀態 ===');
  console.log(JSON.stringify(folio, null, 1));
  await shot('L2_portfolio_loggedin.png');

  try { b.kill(); } catch (e) { }
  process.exit(0);
})().catch(e => { console.error('💥', e.message); process.exit(2); });
