#!/usr/bin/env node
/* 唯讀診斷：F5 早期逐幀（screencast）＋ 線上示範帖實際渲染內容 */
'use strict';
const { spawn } = require('node:child_process');
const { setTimeout: sleep } = require('node:timers/promises');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
const PORT = 9386, BASE = process.env.SITE || 'https://taichung-ai-dev.github.io/circle-board';
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p));
const OUT = path.join(__dirname, '..', 'qa_shots', '_diag'); fs.mkdirSync(OUT, { recursive: true });

let ws, seq = 0; const pend = new Map();
const send = (m, p = {}) => { const id = ++seq; return new Promise((r, j) => { pend.set(id, { r, j }); ws.send(JSON.stringify({ id, method: m, params: p })); }); };
const ev = async (e) => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 300)); return r.result.value; };
const J = async (e) => JSON.parse(await ev(e));

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cbdiag-'));
  const b = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-sandbox',
    '--disable-extensions', '--mute-audio',
    `--remote-debugging-port=${PORT}`, `--user-data-dir=${dir}`, 'about:blank'], { stdio: 'ignore' });
  let page = null;
  for (let i = 0; i < 60 && !page; i++) {
    try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      page = l.find(t => t.type === 'page' && t.webSocketDebuggerUrl); } catch (e) { }
    if (!page) await sleep(500);
  }
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = () => j(new Error('WS')); });
  const frames = [];
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.method === 'Page.screencastFrame') {
      frames.push({ t: Date.now(), data: m.params.data });
      send('Page.screencastFrameAck', { sessionId: m.params.sessionId }).catch(() => { });
      return;
    }
    if (m.id && pend.has(m.id)) { const { r, j } = pend.get(m.id); pend.delete(m.id);
      m.error ? j(new Error(JSON.stringify(m.error))) : r(m.result); }
  };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });

  /* ── 診斷 A：冷載入逐幀 ── */
  await send('Page.navigate', { url: 'about:blank' }); await sleep(400);
  await send('Page.startScreencast', { format: 'jpeg', quality: 72, maxWidth: 640, maxHeight: 450, everyNthFrame: 1 });
  const T0 = Date.now();
  await send('Page.navigate', { url: BASE + '/?diag=' + Date.now() });
  await sleep(6000);
  await send('Page.stopScreencast');
  console.log(`=== A. F5 逐幀診斷：共 ${frames.length} 幀（6 秒）===`);
  const marks = [80, 200, 400, 700, 1100, 1800, 3000];
  for (const ms of marks) {
    const f = frames.find(x => x.t - T0 >= ms);
    if (f) {
      const fn = `frame_${String(ms).padStart(4, '0')}ms.jpg`;
      fs.writeFileSync(path.join(OUT, fn), Buffer.from(f.data, 'base64'));
      const near = Math.round(f.t - T0);
      console.log(`  📸 ${fn}  (實得 ${near}ms)`);
    }
  }
  /* 逐幀平均色：判斷是否為「白底舊版」 */
  const { execSync } = require('node:child_process');
  console.log('\n  各幀平均亮度（>140 偏白＝舊版殘影；<60 偏暗＝新版）：');
  frames.filter((x, i) => i % Math.max(1, Math.floor(frames.length / 14)) === 0).slice(0, 14).forEach((f, i) => {
    try {
      const tmp = path.join(OUT, '_t.jpg');
      fs.writeFileSync(tmp, Buffer.from(f.data, 'base64'));
      const out = execSync(`ffprobe -v error -f lavfi -i "movie=${tmp.replace(/\\/g, '/')},signalstats" -show_entries frame_tags=lavfi.signalstats.YAVG -of csv=p=0 2>/dev/null || echo ""`).toString().trim();
      console.log(`    #${i} ${String(Math.round(f.t - T0)).padStart(5)}ms  YAVG=${out || 'n/a'}`);
    } catch (e) { }
  });

  /* ── 診斷 B：線上示範帖渲染 ── */
  await ev(`(function(){ try{ loadPosts(); }catch(e){} return 'ok'; })()`);
  await sleep(3000);
  const d = await J(`(function(){
    var cards=[].slice.call(document.querySelectorAll('#postList .card[id^="post-"]'));
    function find(t){ return cards.filter(function(c){ return (c.textContent||'').indexOf(t)>-1; })[0]||null; }
    var mt=find('洲際'), ai=find('Midjourney');
    function info(c){ if(!c) return null; var h=c.outerHTML;
      var bar=c.querySelector('.cb4-qbar span');
      return { html_len:h.length, meetup:h.indexOf('cb4-meetup')>-1, qbar:h.indexOf('cb4-qbar')>-1,
        barW: bar? bar.style.width : null, barPct: bar? Math.round(bar.getBoundingClientRect().width)+'px' : null,
        qi: (h.match(/已湊[^<]{0,18}/)||[''])[0], content:(c.textContent||'').replace(/\\s+/g,' ').slice(0,150) }; }
    var aiH=ai? ai.outerHTML:'';
    return JSON.stringify({
      mtRaw: info(mt), aiRaw: info(ai),
      ai_pills: (aiH.match(/cb4-pill[^"]*/g)||[]).slice(0,6),
      ai_copyBtns: (aiH.match(/data-cb4-copy="[^"]{0,30}/g)||[]),
      aiHasPrompt: aiH.indexOf('Prompt')>-1,
      authorNames: cards.filter(function(c){return (c.textContent||'').indexOf('【示範帖】')>-1;})
        .map(function(c){ var m=(c.textContent||'').match(/【示範帖】[\\s\\S]{0,0}/);
          var a=c.querySelector('.text-xs.text-slate-400.ml-auto'); return a? a.textContent.trim():'?'; })
    });
  })()`);
  console.log('\n=== B. 線上示範帖渲染實況 ===');
  console.log(JSON.stringify(d, null, 1).slice(0, 2400));

  try { b.kill(); } catch (e) { }
  process.exit(0);
})().catch(e => { console.error('💥', e.message); process.exit(2); });
