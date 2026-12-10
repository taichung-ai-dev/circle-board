
'use strict';
const { spawn } = require('node:child_process');
const { setTimeout: sleep } = require('node:timers/promises');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
const PORT = 9406, BASE = 'https://taichung-ai-dev.github.io/circle-board';
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p));
let ws, seq = 0; const pend = new Map();
const send = (m, p = {}) => { const id = ++seq; return new Promise((r, j) => { pend.set(id, { r, j }); ws.send(JSON.stringify({ id, method: m, params: p })); }); };
const ev = async (e) => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) return 'EXC: ' + JSON.stringify(r.exceptionDetails).slice(0, 300); return r.result.value; };
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cbp2-'));
  const b = spawn(EDGE, ['--headless=new','--disable-gpu','--no-first-run','--no-sandbox','--disable-extensions','--mute-audio',
    `--remote-debugging-port=${PORT}`,`--user-data-dir=${dir}`,'about:blank'], { stdio: 'ignore' });
  let page = null;
  for (let i = 0; i < 60 && !page; i++) {
    try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      page = l.find(t => t.type === 'page' && t.webSocketDebuggerUrl); } catch (e) { }
    if (!page) await sleep(500);
  }
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = () => j(new Error('WS')); });
  const logs = [];
  ws.onmessage = e => { const m = JSON.parse(e.data);
    if (m.method === 'Log.entryAdded') logs.push(m.params.entry.text + ' @ ' + (m.params.entry.url||''));
    if (m.method === 'Runtime.exceptionThrown') logs.push('EXCEPTION: ' + JSON.stringify(m.params.exceptionDetails).slice(0,300));
    if (m.id && pend.has(m.id)) { const { r, j } = pend.get(m.id); pend.delete(m.id);
      m.error ? j(new Error(JSON.stringify(m.error))) : r(m.result); } };
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: BASE + '/?p=' + Date.now() });
  await sleep(9000);
  const st = await ev(`JSON.stringify({
    readyState: document.readyState,
    styles: ['cbV2Style','cbColStyle','cbDiscStyle','cbRelayStyle','cb4Style','addonFolioStyle','cbHubStyle']
      .reduce(function(o,id){ o[id]=!!document.getElementById(id); return o; },{}),
    globals: ['CBHub','openCreatorPortfolio','switchType','renderPost','loadPosts']
      .reduce(function(o,k){ o[k]=typeof window[k]; return o; },{}),
    rp_cb4: !!window.renderPost.__cb4, rp_fb: !!window.renderPost.__cbFbFilter,
    scripts: performance.getEntriesByType('resource').filter(function(r){return /(circleboard_v2|addon|local_profile_hub|soul_quiz)\.js/.test(r.name);})
      .map(function(r){ return r.name.split('/').pop() + ' size=' + r.transferSize + ' dur=' + Math.round(r.duration); }),
    postsN: document.querySelectorAll('#postList .card[id^="post-"]').length
  })`);
  console.log('=== 狀態 ==='); console.log(st);
  console.log('\n=== Console / 例外 ===');
  logs.slice(0, 25).forEach(l => console.log('  ' + l));
  try { b.kill(); } catch (e) { }
  process.exit(0);
})().catch(e => { console.error('BOOM', e.message); process.exit(2); });
