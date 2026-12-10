
'use strict';
const { spawn } = require('node:child_process');
const { setTimeout: sleep } = require('node:timers/promises');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
const PORT = 9426, BASE = 'https://taichung-ai-dev.github.io/circle-board';
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
let ws, seq = 0; const pend = new Map();
const send = (m, p = {}) => { const id = ++seq; return new Promise((r, j) => { pend.set(id, { r, j }); ws.send(JSON.stringify({ id, method: m, params: p })); }); };
const ev = async (e) => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) return 'EXC:' + JSON.stringify(r.exceptionDetails).slice(0,200); return r.result.value; };
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cbnet-'));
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
  const ev2 = [];
  ws.onmessage = e => { const m = JSON.parse(e.data);
    if (m.method === 'Network.responseReceived' && /circleboard_v2|addon|soul_quiz|local_profile/.test(m.params.response.url))
      ev2.push(['RESP', m.params.response.url.split('/').pop(), m.params.response.status, m.params.response.mimeType,
                'len=' + (m.params.response.headers['content-length']||'?'), 'fromDisk=' + m.params.response.fromDiskCache]);
    if (m.method === 'Network.loadingFailed') ev2.push(['FAILED', (m.params.requestId||''), m.params.errorText, 'canceled=' + m.params.canceled, 'blockedReason=' + (m.params.blockedReason||'')]);
    if (m.method === 'Network.requestWillBeSent' && /circleboard_v2/.test(m.params.request.url))
      ev2.push(['REQ', m.params.request.url.split('/').pop(), 'priority=' + (m.params.initialPriority||'')]);
    if (m.id && pend.has(m.id)) { const { r, j } = pend.get(m.id); pend.delete(m.id);
      m.error ? j(new Error(JSON.stringify(m.error))) : r(m.result); } };
  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: BASE + '/?n=' + Date.now() });
  await sleep(12000);
  console.log('=== 相關網路事件 ===');
  ev2.forEach(x => console.log('  ' + JSON.stringify(x)));
  const t = await ev(`(function(){ var t0=performance.now();
    return fetch('circleboard_v2.js?v=20261210_2',{cache:'reload'}).then(function(r){
      return r.text().then(function(x){ return 'manual fetch: HTTP '+r.status+' bytes='+x.length+' ms='+Math.round(performance.now()-t0); });
    }).catch(function(e){ return 'manual fetch FAILED: '+e.message; }); })()`);
  console.log('\n' + t);
  const t2 = await ev(`(function(){ var t0=performance.now();
    return fetch('addon.js?v=20261210_1',{cache:'reload'}).then(function(r){
      return r.text().then(function(x){ return 'addon fetch: HTTP '+r.status+' bytes='+x.length+' ms='+Math.round(performance.now()-t0); });
    }).catch(function(e){ return 'addon FAILED: '+e.message; }); })()`);
  console.log(t2);
  try { b.kill(); } catch (e) { }
  process.exit(0);
})().catch(e => { console.error('BOOM', e.message); process.exit(2); });
