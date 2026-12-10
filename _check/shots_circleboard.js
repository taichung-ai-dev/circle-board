#!/usr/bin/env node
/* 圈圈板畢業施工 — 桌機 1280×900 ＋ 手機 390×844 驗證截圖（CDP，零依賴） */
'use strict';
const { spawn } = require('node:child_process');
const { setTimeout: sleep } = require('node:timers/promises');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');

const PORT = 9356, BASE = process.env.SITE || 'http://127.0.0.1:8914';
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p));
const OUT = path.join(__dirname, '..', 'qa_shots');
fs.mkdirSync(OUT, { recursive: true });

const HARNESS = fs.readFileSync(path.join(__dirname, 'verify_circleboard.js'), 'utf8')
  .match(/const HARNESS = `([\s\S]*?)`;\n/)[1];

let ws, seq = 0; const pending = new Map();
const send = (method, params = {}) => { const id = ++seq;
  return new Promise((res, rej) => { pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); }); };
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 200));
  return r.result.value; };

async function shot(name) {
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  const f = path.join(OUT, name);
  fs.writeFileSync(f, Buffer.from(r.data, 'base64'));
  console.log('  📸', name, (fs.statSync(f).size / 1024).toFixed(0) + ' KB');
}
async function view(W, H, url) {
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: W < 600 });
  await send('Page.navigate', { url: url + '?qa=' + Date.now() });
  await sleep(4200);
}

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cbshot-'));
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
  ws.onmessage = ev => { const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id);
      m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); } };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Page.addScriptToEvaluateOnNewDocument', { source: HARNESS });

  const POST = BASE + '/posts/taichung-alley-foodie-guide.html';

  console.log('── 桌機 1280×900 ──');
  await view(1280, 900, POST);
  await shot('cb1_1280_post_hero_pocket.png');
  await evaluate(`window.scrollTo(0, document.querySelector('table.food') ? document.querySelector('table.food').getBoundingClientRect().top + window.scrollY - 80 : 600)`);
  await sleep(500); await shot('cb2_1280_post_table_fitted.png');
  await evaluate(`document.querySelector('[data-cb-pocket]').click()`);
  await sleep(600);
  await evaluate(`document.getElementById('cbHubPill').click()`);
  await sleep(800); await shot('cb3_1280_hub_pocket.png');
  await evaluate(`document.querySelector('[data-cb-tab="char"]').click()`);
  await sleep(500); await shot('cb4_1280_hub_char.png');
  await evaluate(`document.querySelector('[data-cb-tab="save"]').click()`);
  await sleep(500); await shot('cb5_1280_hub_save.png');
  await evaluate(`document.getElementById('cbHubMask').click()`);
  await sleep(400);

  await view(1280, 900, BASE + '/index.html');
  await evaluate(`try{ loadPosts(); }catch(e){}`);
  await sleep(2400);
  await evaluate(`window.scrollTo(0, document.getElementById('post-p-ai') ? document.getElementById('post-p-ai').getBoundingClientRect().top + window.scrollY - 110 : 700)`);
  await sleep(600); await shot('cb6_1280_index_four_types.png');

  console.log('── 手機 390×844 ──');
  await view(390, 844, POST);
  await shot('cb7_390_post_hero.png');
  await evaluate(`window.scrollTo(0, 640)`); await sleep(500);
  await shot('cb8_390_post_table.png');
  await evaluate(`document.getElementById('cbHubPill').click()`);
  await sleep(900); await shot('cb9_390_hub_pocket.png');
  await evaluate(`document.querySelector('[data-cb-tab="char"]').click()`);
  await sleep(500); await shot('cb10_390_hub_char.png');
  await evaluate(`document.querySelector('[data-cb-tab="save"]').click()`);
  await sleep(500); await shot('cb11_390_hub_save.png');
  await evaluate(`document.getElementById('cbHubMask').click()`);
  await sleep(300);

  await view(390, 844, BASE + '/index.html');
  await evaluate(`try{ loadPosts(); }catch(e){}`); await sleep(2400);
  await evaluate(`window.scrollTo(0, document.getElementById('post-p-mkt') ? document.getElementById('post-p-mkt').getBoundingClientRect().top + window.scrollY - 70 : 600)`);
  await sleep(600); await shot('cb12_390_index_cards.png');

  try { b.kill(); } catch (e) { }
  console.log('\n✅ 截圖完成 →', OUT);
  process.exit(0);
})().catch(e => { console.error('💥', e.message); process.exit(2); });
