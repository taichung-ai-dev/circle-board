
'use strict';
const { spawn } = require('node:child_process');
const { setTimeout: sleep } = require('node:timers/promises');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
const PORT = 9476, BASE = 'https://taichung-ai-dev.github.io/circle-board';
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const OUT = path.join(__dirname, '..', 'qa_shots', '_fouc');
fs.mkdirSync(OUT, { recursive: true });
let ws, seq = 0; const pend = new Map();
const send = (m, p = {}) => { const id = ++seq; return new Promise((r, j) => { pend.set(id, { r, j }); ws.send(JSON.stringify({ id, method: m, params: p })); }); };
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cbfouc-'));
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
  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: BASE + '/?warm=' + Date.now() }); await sleep(6000);
  await send('Network.setBlockedURLs', { urls: ['*circleboard_v2.js*','*local_profile_hub.js*','*addon.js*','*soul_quiz.js*'] });
  const T0 = Date.now();
  await send('Page.reload', { ignoreCache: true });
  const marks = [300, 800, 1500, 3000];
  for (const ms of marks) {
    const wait = ms - (Date.now() - T0);
    if (wait > 0) await sleep(wait);
    const r = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT, 'fouc_' + String(ms).padStart(4,'0') + 'ms.png'), Buffer.from(r.data, 'base64'));
    console.log('captured ' + ms + 'ms (real ' + (Date.now() - T0) + 'ms)');
  }
  try { b.kill(); } catch (e) { }
  process.exit(0);
})().catch(e => { console.error('BOOM', e.message); process.exit(2); });
