#!/usr/bin/env node
/* 線上：整頁大視窗（主控台 / 作品集名片）截圖 */
'use strict';
const { spawn } = require('node:child_process');
const { setTimeout: sleep } = require('node:timers/promises');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
const PORT = 9376, BASE = 'https://taichung-ai-dev.github.io/circle-board';
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p));
const OUT = path.join(__dirname, '..', 'qa_shots'); fs.mkdirSync(OUT, { recursive: true });
let ws, seq = 0; const pend = new Map();
const send = (m, p = {}) => { const id = ++seq; return new Promise((r, j) => { pend.set(id, { r, j }); ws.send(JSON.stringify({ id, method: m, params: p })); }); };
const ev = async (e) => (await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result.value;
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cbshot2-'));
  const b = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-sandbox',
    '--disable-extensions', '--mute-audio', '--hide-scrollbars', '--window-size=1440,1080',
    `--remote-debugging-port=${PORT}`, `--user-data-dir=${dir}`, 'about:blank'], { stdio: 'ignore' });
  let page = null;
  for (let i = 0; i < 60 && !page; i++) {
    try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      page = l.find(t => t.type === 'page' && t.webSocketDebuggerUrl); } catch (e) { }
    if (!page) await sleep(500);
  }
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = () => j(new Error('WS')); });
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { const { r, j } = pend.get(m.id); pend.delete(m.id); m.error ? j(new Error(JSON.stringify(m.error))) : r(m.result); } };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1040, deviceScaleFactor: 1.5, mobile: false });
  await send('Page.navigate', { url: BASE + '/?shot=' + Date.now() });
  await sleep(9000);
  const shot = async (n) => { const r = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT, n), Buffer.from(r.data, 'base64')); console.log('  📸', n); };

  await ev(`document.getElementById('cbHubPill').click()`); await sleep(1000);
  await shot('cbHUB_page_pocket.png');
  await ev(`document.querySelector('[data-cb-tab="char"]').click()`); await sleep(600);
  await shot('cbHUB_page_char.png');
  await ev(`document.querySelector('[data-cb-tab="save"]').click()`); await sleep(600);
  await shot('cbHUB_page_save.png');
  await ev(`document.querySelector('[data-cb-hub="close"]').click()`); await sleep(500);
  await ev(`var b=document.getElementById('addonPortfolioBtn'); if(b) b.click();`); await sleep(2600);
  await shot('cbFOLIO_page_portfolio.png');
  try { b.kill(); } catch (e) { }
  console.log('✅ 完成');
  process.exit(0);
})().catch(e => { console.error('💥', e.message); process.exit(2); });
