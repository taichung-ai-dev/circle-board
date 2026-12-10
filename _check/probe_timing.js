
'use strict';
const { spawn } = require('node:child_process');
const { setTimeout: sleep } = require('node:timers/promises');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
const PORT = 9456;
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
let ws, seq = 0; const pend = new Map();
const send = (m, p = {}) => { const id = ++seq; return new Promise((r, j) => { pend.set(id, { r, j }); ws.send(JSON.stringify({ id, method: m, params: p })); }); };
const ev = async (e) => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) return 'EXC:' + JSON.stringify(r.exceptionDetails).slice(0,300); return r.result.value; };
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cbt2-'));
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
  await send('Page.navigate', { url: 'https://taichung-ai-dev.github.io/circle-board/' }); await sleep(9000);
  const EXPR = "(async function(){ var A=['index.html','circleboard_v2.js?v=20261211_1','addon.js?v=20261211_1','soul_quiz.js?v=20261211_1','local_profile_hub.js?v=20261211_1']; var out=[]; for (var i=0;i<A.length;i++){ var u=A[i]; var t0=performance.now(); try { var r=await fetch(u,{cache:'reload'}); var x=await r.text(); out.push(u+' >> HTTP '+r.status+' bytes='+x.length+' ms='+Math.round(performance.now()-t0)); } catch(e){ out.push(u+' >> FAIL '+e.message+' ms='+Math.round(performance.now()-t0)); } } return out.join(' ;; '); })()";
  console.log('=== 資源交付量測 ===');
  console.log((await ev(EXPR)).split(' ;; ').join('\n'));
  try { b.kill(); } catch (e) { }
  process.exit(0);
})().catch(e => { console.error('BOOM', e.message); process.exit(2); });
