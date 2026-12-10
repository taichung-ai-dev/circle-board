#!/usr/bin/env node
/* 線上 F5 實測：首幀亮暗逐幀 ＋ readyState 到達時間 ＋ 四則示範帖渲染 */
'use strict';
const { spawn } = require('node:child_process');
const { setTimeout: sleep } = require('node:timers/promises');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
const PORT = 9436, BASE = 'https://taichung-ai-dev.github.io/circle-board';
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p));
const OUT = path.join(__dirname, '..', 'qa_shots', '_diag'); fs.mkdirSync(OUT, { recursive: true });
const { PNG } = (() => { try { return require('pngjs'); } catch (e) { return {}; } })();

let ws, seq = 0; const pend = new Map();
const send = (m, p = {}) => { const id = ++seq; return new Promise((r, j) => { pend.set(id, { r, j }); ws.send(JSON.stringify({ id, method: m, params: p })); }); };
const ev = async (e) => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 250)); return r.result.value; };
const J = async (e) => JSON.parse(await ev(e));
const res = []; const check = (n, ok, d) => { res.push({ n, ok }); console.log(`  ${ok ? '✅' : '❌'} ${n}${d ? ' — ' + String(d).slice(0, 150) : ''}`); };

/* 解 PNG 取平均亮度（不需額外套件：用 CDP 的 JPEG？改用 page 內 canvas 取樣更簡單） */
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cbf5-'));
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
  const frames = [];
  ws.onmessage = e => { const m = JSON.parse(e.data);
    if (m.method === 'Page.screencastFrame') { frames.push({ t: Date.now(), data: m.params.data });
      send('Page.screencastFrameAck', { sessionId: m.params.sessionId }).catch(() => { }); return; }
    if (m.id && pend.has(m.id)) { const { r, j } = pend.get(m.id); pend.delete(m.id);
      m.error ? j(new Error(JSON.stringify(m.error))) : r(m.result); } };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'about:blank' }); await sleep(400);
  await send('Page.startScreencast', { format: 'jpeg', quality: 70, maxWidth: 320, maxHeight: 225, everyNthFrame: 1 });
  const T0 = Date.now();
  await send('Page.navigate', { url: BASE + '/?f5=' + Date.now() });
  await sleep(20000);
  await send('Page.stopScreencast');

  /* 用縮圖的平均亮度粗判（JPEG 檔越大通常越亮/越複雜；改用 page 內量測更準） */
  console.log(`=== F5 逐幀：${frames.length} 幀 ===`);
  const marks = [60, 150, 300, 500, 800, 1200, 2000];
  for (const ms of marks) {
    const f = frames.find(x => x.t - T0 >= ms);
    if (f) {
      const fn = `f5_${String(ms).padStart(4, '0')}ms.jpg`;
      const buf = Buffer.from(f.data, 'base64');
      fs.writeFileSync(path.join(OUT, fn), buf);
      console.log(`  📸 ${fn} (實得 ${f.t - T0}ms, ${(buf.length / 1024).toFixed(1)}KB)`);
    }
  }
  /* readyState 到達時間 */
  const rs = await ev(`JSON.stringify({ rs: document.readyState, cbCritical: !!document.getElementById('cbCritical'),
     cb4: !!document.getElementById('cb4Style'), cbV2: !!document.getElementById('cbV2Style'),
     boot: document.documentElement.classList.contains('cb-boot'), bg: getComputedStyle(document.body).backgroundImage.slice(0,44) })`);
  console.log('  readyState 等狀態:', rs);

  await ev(`(function(){ try{ loadPosts(); }catch(e){} return 'ok'; })()`);
  await sleep(6000);
  const d = await J(`(function(){
    var cards=[].slice.call(document.querySelectorAll('#postList .card[id^="post-"]'));
    function find(t){ return cards.filter(function(c){ return (c.textContent||'').indexOf(t)>-1; })[0]||null; }
    function h(c){ return c? c.outerHTML : ''; }
    function n(s,p){ return s.split(p).length-1; }
    var ai=h(find('Midjourney')), mk=h(find('露營椅')), mt=h(find('洲際')), qa=h(find('咖啡廳'));
    return JSON.stringify({
      demo: cards.filter(function(c){return (c.textContent||'').indexOf('【示範帖】')>-1;}).length,
      ai: ai.indexOf('class="cb4-ai"')>-1, ai_copy: n(ai,'data-cb4-copy='), ai_label: ai.indexOf('一鍵複製提示詞')>-1,
      mk: mk.indexOf('class="cb4-price"')>-1, mk_val: (mk.match(/NT\\$[^<]{0,12}/)||[''])[0],
      mt: mt.indexOf('class="cb4-qbar"')>-1, mt_pct: (mt.match(/width:(\\d+)%/g)||[])[0],
      qa: qa.indexOf('class="cb4-qhead"')>-1,
      blocks: [n(ai,'class="cb4-ai"'), n(mk,'class="cb4-market"'), n(mt,'class="cb4-meetup"'), n(qa,'class="cb4-qa"')],
      authors: cards.filter(function(c){return (c.textContent||'').indexOf('【示範帖】')>-1;})
        .map(function(c){ var a=c.querySelector('.text-xs.text-slate-400.ml-auto'); return a? a.textContent.trim():'?'; }),
      top: !!document.querySelector('.ai-hero'), quiz: !!document.getElementById('soulQuizEntry'),
      promo: !!document.getElementById('cbPromo'), iframe: !!document.querySelector('#cbPromo iframe'),
      hubPill: !!document.getElementById('cbHubPill')
    });
  })()`);
  console.log('\n=== 線上示範帖 ===');
  console.log('  ' + JSON.stringify(d));
  check('① 四顆精裝區塊全數渲染且各恰好一份',
    d.ai && d.mk && d.mt && d.qa && d.blocks.join('/') === '1/1/1/1', d.blocks.join('/'));
  check('② ⚡ 揪團金色成團進度條 2/5 → 40%', d.mt && d.mt_pct === 'width:40%', 'pct=' + d.mt_pct);
  check('③ 🎨 「📋 一鍵複製提示詞」膠囊', d.ai && d.ai_copy >= 2 && d.ai_label, 'copy=' + d.ai_copy);
  check('④ 署名 4/4 = Midnight_Founder',
    d.authors.length === 4 && d.authors.every(function(a) { return a === 'Midnight_Founder'; }), JSON.stringify(d.authors));
  check('⑤ 上方版面完整（粉紅橫幅／測驗／導覽短片／主控台）', d.top && d.quiz && d.promo && d.iframe && d.hubPill);

  const r = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(OUT, '..', 'cbF5_final_1280.png'), Buffer.from(r.data, 'base64'));
  console.log('\n  📸 cbF5_final_1280.png');

  const pass = res.filter(x => x.ok).length;
  console.log(`\n  線上 F5 實測 ${pass} / ${res.length}`);
  try { b.kill(); } catch (e) { }
  process.exit(pass === res.length ? 0 : 1);
})().catch(e => { console.error('💥', e.message); process.exit(2); });
