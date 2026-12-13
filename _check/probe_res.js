
'use strict';
const { spawn } = require('node:child_process');
const { setTimeout: sleep } = require('node:timers/promises');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
const PORT = 9416, BASE = 'https://taichung-ai-dev.github.io/circle-board';
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
let ws, seq = 0; const pend = new Map();
const send = (m, p = {}) => { const id = ++seq; return new Promise((r, j) => { pend.set(id, { r, j }); ws.send(JSON.stringify({ id, method: m, params: p })); }); };
const ev = async (e) => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) return 'EXC: ' + JSON.stringify(r.exceptionDetails).slice(0, 300); return r.result.value; };
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cbp3-'));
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
  ws.onmessage = e => { const m = JSON.parse(e.data);
    if (m.id && pend.has(m.id)) { const { r, j } = pend.get(m.id); pend.delete(m.id);
      m.error ? j(new Error(JSON.stringify(m.error))) : r(m.result); } };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: BASE + '/?p=' + Date.now() });
  for (const t of [1500, 4000, 9000, 16000]) {
    await sleep(t === 1500 ? 1500 : 2500);
    const s = await ev(`JSON.stringify({
      rs: document.readyState,
      scripts: [].slice.call(document.querySelectorAll('script[src]')).map(function(s){return s.getAttribute('src');}),
      loaded: performance.getEntriesByType('resource').map(function(r){return r.name.split('/').pop().slice(0,42)+':'+r.responseEnd.toFixed(0);}),
      cb4: !!document.getElementById('cb4Style'), cbV2: !!document.getElementById('cbV2Style'),
      posts: document.querySelectorAll('#postList .card[id^="post-"]').length,
      promo: !!document.getElementById('cbPromo'), quiz: !!document.getElementById('soulQuizEntry')
    })`);
    console.log(`--- @${t}ms ---`); console.log(s);
  }
  try { b.kill(); } catch (e) { }
  process.exit(0);
})().catch(e => { console.error('BOOM', e.message); process.exit(2); });
