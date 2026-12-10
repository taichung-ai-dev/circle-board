
'use strict';
const { spawn } = require('node:child_process');
const { setTimeout: sleep } = require('node:timers/promises');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
const PORT = 9466, BASE = 'https://taichung-ai-dev.github.io/circle-board';
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const OUT = path.join(__dirname, '..', 'qa_shots', '_f5frames');
fs.mkdirSync(OUT, { recursive: true });
let ws, seq = 0; const pend = new Map();
const send = (m, p = {}) => { const id = ++seq; return new Promise((r, j) => { pend.set(id, { r, j }); ws.send(JSON.stringify({ id, method: m, params: p })); }); };
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cbf5f-'));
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
  const frames = [];
  ws.onmessage = e => { const m = JSON.parse(e.data);
    if (m.method === 'Page.screencastFrame') { frames.push({ t: Date.now(), d: m.params.data });
      send('Page.screencastFrameAck', { sessionId: m.params.sessionId }).catch(() => { }); return; }
    if (m.id && pend.has(m.id)) { const { r, j } = pend.get(m.id); pend.delete(m.id);
      m.error ? j(new Error(JSON.stringify(m.error))) : r(m.result); } };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'about:blank' }); await sleep(500);
  await send('Page.startScreencast', { format: 'png', everyNthFrame: 1 });
  const T0 = Date.now();
  await send('Page.navigate', { url: BASE + '/?ff=' + Date.now() });
  await sleep(3500);
  await send('Page.stopScreencast');
  const uniq = []; let last = null;
  for (const f of frames) {
    const ms = f.t - T0;
    if (ms < 0 || ms > 3400) continue;
    if (last !== null && ms - last < 120) continue;
    last = ms; uniq.push({ ms, d: f.d });
  }
  uniq.forEach((f, i) => fs.writeFileSync(path.join(OUT, 'f' + String(i).padStart(2,'0') + '_' + String(Math.round(f.ms)).padStart(4,'0') + 'ms.png'), Buffer.from(f.d, 'base64')));
  console.log('frames=' + frames.length + ' saved=' + uniq.length + ' t=' + uniq.map(f=>Math.round(f.ms)).join(','));
  try { b.kill(); } catch (e) { }
  process.exit(0);
})().catch(e => { console.error('BOOM', e.message); process.exit(2); });
