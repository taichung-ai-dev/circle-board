#!/usr/bin/env node
/* 作品集名片：anon vs authenticated 兩條路徑對照 + addon 初始化指紋 */
'use strict';
const { spawn } = require('node:child_process');
const { setTimeout: sleep } = require('node:timers/promises');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
const https = require('node:https');
const PORT = 9496;
const BASE = process.env.SITE || 'https://taichung-ai-dev.github.io/circle-board';
const OUT = path.join(__dirname, '..', 'qa_shots', 'loginview'); fs.mkdirSync(OUT, { recursive: true });
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p));
const PUB = 'sb_publishable_f0zl8u-g5aUnvODo_UoQlg_Io7dRsA3';
const LG_KEY = 'sb-kvicwvqjrfygnvqrzhah-auth-token';
const FOUNDER = process.env.FOUNDER_UID;

function post(p, body) {
  return new Promise((res, rej) => {
    const data = JSON.stringify(body);
    const r = https.request({ host: 'kvicwvqjrfygnvqrzhah.supabase.co', path: p, method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data), apikey: PUB, Authorization: 'Bearer ' + PUB } },
      x => { let b = ''; x.on('data', c => b += c); x.on('end', () => res({ status: x.statusCode, body: b })); });
    r.on('error', rej); r.write(data); r.end();
  });
}
let ws, seq = 0; const pend = new Map();
const send = (m, p = {}) => { const id = ++seq; return new Promise((r, j) => { pend.set(id, { r, j }); ws.send(JSON.stringify({ id, method: m, params: p })); }); };
const ev = async (e) => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) return 'EXC:' + JSON.stringify(r.exceptionDetails).slice(0, 240); return r.result.value; };
const J = async (e) => JSON.parse(await ev(e));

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

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cbp-'));
  const b = spawn(EDGE, ['--headless=new','--disable-gpu','--no-first-run','--no-sandbox','--disable-extensions','--mute-audio','--hide-scrollbars',
    `--remote-debugging-port=${PORT}`,`--user-data-dir=${dir}`,'about:blank'], { stdio: 'ignore' });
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

  const run = async (label, injectSession) => {
    await send('Page.addScriptToEvaluateOnNewDocument', { source:
      injectSession
        ? 'try{ localStorage.setItem(' + JSON.stringify(LG_KEY) + ',' + JSON.stringify(JSON.stringify(session)) + '); }catch(e){}'
        : 'try{ Object.keys(localStorage).forEach(function(k){ if(k.indexOf("auth-token")>-1) localStorage.removeItem(k); }); }catch(e){}' });
    await send('Page.navigate', { url: BASE + '/?p=' + label + '&t=' + Date.now() });
    await sleep(13000);
    await ev(`(function(){ try{ window.currentUser = { id:'${FOUNDER}', email:'f@local', user_metadata:{ full_name:'Midnight_Founder' } }; }catch(e){} return 'ok'; })()`);
    const finger = await J(`(function(){
      return JSON.stringify({
        addonBtn: !!document.getElementById('addonPortfolioBtn'),
        logoutFound: [].slice.call(document.querySelectorAll('button')).filter(function(b){return b.textContent.indexOf('登出')>-1;}).length,
        modalEl: !!document.getElementById('addonPortfolioModal'),
        cb4: !!document.getElementById('cb4Style'),
        cb4Cards: [].slice.call(document.querySelectorAll('#postList .card[id^="post-"]')).filter(function(c){return c.outerHTML.indexOf('cb4-')>-1;}).length,
        postsN: document.querySelectorAll('#postList .card[id^="post-"]').length
      }); })()`);
    await ev(`(function(){ try{ window.openCreatorPortfolio('${FOUNDER}'); }catch(e){} return 'ok'; })()`);
    await sleep(5000);
    const f = await J(`(function(){
      var g=document.getElementById('addonPortfolioGrid');
      return JSON.stringify({
        name: (document.getElementById('addonAuthorName')||{}).innerText||null,
        circle: (document.getElementById('addonAuthorCircle')||{}).innerText||null,
        grid: g? g.innerText.replace(/\\s+/g,' ').trim().slice(0,70):null,
        failed: g? g.innerText.indexOf('策展載入失敗')>-1:null,
        errs: (window.__errs||[]).slice(0,3)
      }); })()`);
    console.log('\n===== ' + label + ' =====');
    console.log(' 指紋:', finger);
    console.log(' 名片:', f);
    const r = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT, 'P_' + label + '.png'), Buffer.from(r.data, 'base64'));
  };

  await run('authenticated', true);
  await run('anon', false);
  try { b.kill(); } catch (e) { }
  process.exit(0);
})().catch(e => { console.error('💥', e.message); process.exit(2); });
