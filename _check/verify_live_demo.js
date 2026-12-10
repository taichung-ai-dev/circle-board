#!/usr/bin/env node
/* 線上實體驗收：實際載入 GitHub Pages 首頁，確認創辦人 4 則示範帖渲染為四大精裝卡片 */
'use strict';
const { spawn } = require('node:child_process');
const { setTimeout: sleep } = require('node:timers/promises');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');

const PORT = 9366;
const BASE = process.env.SITE || 'https://taichung-ai-dev.github.io/circle-board';
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p));
const OUT = path.join(__dirname, '..', 'qa_shots'); fs.mkdirSync(OUT, { recursive: true });

let ws, seq = 0; const pending = new Map();
const send = (m, p = {}) => { const id = ++seq;
  return new Promise((r, j) => { pending.set(id, { r, j }); ws.send(JSON.stringify({ id, method: m, params: p })); }); };
const ev = async (e) => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 240)); return r.result.value; };
const J = async (e) => JSON.parse(await ev(e));
const res = []; const check = (n, ok, d) => { res.push({ n, ok });
  console.log(`  ${ok ? '✅' : '❌'} ${n}${d ? ' — ' + String(d).slice(0, 150) : ''}`); };

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cblive-'));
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
  ws.onmessage = e => { const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { const { r, j } = pending.get(m.id); pending.delete(m.id);
      m.error ? j(new Error(JSON.stringify(m.error))) : r(m.result); } };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Page.addScriptToEvaluateOnNewDocument', { source:
    'window.__errs=[];var oe=console.error.bind(console);console.error=function(){try{window.__errs.push([].slice.call(arguments).map(String).join(" "));}catch(e){}return oe.apply(console,arguments);};window.addEventListener("error",function(e){try{window.__errs.push("ONERROR: "+(e.message||""));}catch(x){}});' });
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 2, mobile: false });
  console.log('=== 線上實帖驗收 :', BASE, '===');
  await send('Page.navigate', { url: BASE + '/?live=' + Date.now() });
  await sleep(9000);

  await ev(`(function(){ try{ loadPosts(); }catch(e){} return 'ok'; })()`);
  await sleep(3500);

  const d = await J(`(function(){
    var cards=[].slice.call(document.querySelectorAll('#postList .card[id^="post-"]'));
    function find(t){ return cards.filter(function(c){ return (c.textContent||'').indexOf('【示範帖】')>-1 && (c.textContent||'').indexOf(t)>-1; })[0] || null; }
    function h(c){ return c? c.outerHTML : ''; }
    function n(s,p){ return s.split(p).length-1; }
    var ai=h(find('Midjourney')), mk=h(find('露營椅')), mt=h(find('洲際')), qa=h(find('咖啡廳'));
    return JSON.stringify({
      total: cards.length, demo: cards.filter(function(c){return (c.textContent||'').indexOf('【示範帖】')>-1;}).length,
      ai: !!ai, ai_tag: ai.indexOf('class="cb4-ai"')>-1, ai_copy: n(ai,'data-cb4-copy='),
      ai_label: ai.indexOf('一鍵複製提示詞')>-1,
      mk: !!mk, mk_price: mk.indexOf('class="cb4-price"')>-1, mk_loc: mk.indexOf('cb4-loc')>-1,
      mk_val: (mk.match(/NT\\$[^<]{0,12}/)||[''])[0],
      mt: !!mt, mt_bar: mt.indexOf('class="cb4-qbar"')>-1, mt_pct: (mt.match(/width:(\\d+)%/g)||[])[0],
      mt_txt: (mt.match(/已湊[^<]{0,20}/)||[''])[0],
      qa: !!qa, qa_head: qa.indexOf('class="cb4-qhead"')>-1, qa_ans: qa.indexOf('class="cb4-answer"')>-1,
      aiH: ai? n(ai,'class="cb4-ai"') : 0, mkH: mk? n(mk,'class="cb4-market"') : 0,
      mtH: mt? n(mt,'class="cb4-meetup"') : 0, qaH: qa? n(qa,'class="cb4-qa"') : 0,
      topBanner: !!document.querySelector('.ai-hero'),
      topBannerText: (document.querySelector('.ai-hero')||{}).textContent ? document.querySelector('.ai-hero').textContent.replace(/\\s+/g,' ').trim().slice(0,22) : null,
      quiz: !!document.getElementById('soulQuizEntry'),
      promo: !!document.getElementById('cbPromo'),
      iframe: !!document.querySelector('#cbPromo iframe'),
      hubPill: !!document.getElementById('cbHubPill'),
      authors: [].slice.call(document.querySelectorAll('#postList .card[id^="post-"]'))
        .filter(function(c){ return (c.textContent||'').indexOf('【示範帖】')>-1; })
        .map(function(c){ var a=c.querySelector('.text-xs.text-slate-400.ml-auto'); return a? a.textContent.trim():'?'; }),
      tw: document.documentElement.scrollWidth, vw: window.innerWidth
    });
  })()`);

  check('① 線上首頁載入 4 則創辦人示範帖', d.demo === 4, 'demo=' + d.demo + ' total=' + d.total);
  check('② QA 精裝卡：求助問題標頭 ＋ 精選解答入口', d.qa && d.qa_head && d.qa_ans && d.qaH === 1, 'H=' + d.qaH);
  check('③ MARKET 精裝卡：醒目 NT$ 價格 ＋ 📍 地標膠囊', d.mk && d.mk_price && d.mk_loc && /NT\$/.test(d.mk_val), 'price=' + d.mk_val);
  check('④ AI_SHOWCASE 精裝卡：「📋 一鍵複製提示詞」膠囊', d.ai && d.ai_tag && d.ai_copy >= 2 && d.ai_label && d.aiH === 1, 'copy=' + d.ai_copy + ' label=' + d.ai_label);
  check('⑤ MEETUP 精裝卡：成團進度條 2/5 → 40%', d.mt && d.mt_bar && d.mt_pct === 'width:40%', 'pct=' + d.mt_pct + ' txt=' + d.mt_txt);
  check('⑥ ★ 每卡恰好一份（抗套疊）', d.aiH === 1 && d.mkH === 1 && d.mtH === 1 && d.qaH === 1,
    [d.aiH, d.mkH, d.mtH, d.qaH].join('/'));
  check('⑥b ★ 4 則示範帖作者署名 = Midnight_Founder',
    Array.isArray(d.authors) && d.authors.length === 4 && d.authors.every(function(a){ return a === 'Midnight_Founder'; }),
    JSON.stringify(d.authors));
  check('⑦ ★ 上方版面完整保留（粉紅 AI 橫幅／測驗／導覽短片／主控台膠囊）',
    d.topBanner && /AI 創作無偏見展示基地/.test(String(d.topBannerText)) && d.quiz && d.promo && d.iframe && d.hubPill,
    'banner=' + d.topBannerText);
  check('⑧ 桌機 1280 無水平溢出', d.tw <= d.vw + 1, d.tw + '/' + d.vw);

  const errs = JSON.parse(await ev(`JSON.stringify(window.__errs||[])`))
    .filter(e => !/favicon|net::ERR|Failed to load resource|ERR_/i.test(e));
  check('⑨ Console 應用層錯誤 = 0', errs.length === 0, JSON.stringify(errs.slice(0, 2)));

  await ev(`window.scrollTo(0, (document.querySelector('#postList .card[id^="post-"]')||{getBoundingClientRect:function(){return{top:0};}}).getBoundingClientRect().top + window.scrollY - 90)`);
  await sleep(800);
  let r = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(OUT, 'cbLIVE_1280_four_demo_cards.png'), Buffer.from(r.data, 'base64'));
  console.log('  📸 cbLIVE_1280_four_demo_cards.png');
  await ev(`window.scrollTo(0,0)`); await sleep(700);
  r = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(OUT, 'cbLIVE_1280_top_area_intact.png'), Buffer.from(r.data, 'base64'));
  console.log('  📸 cbLIVE_1280_top_area_intact.png');

  const pass = res.filter(x => x.ok).length;
  console.log('\n' + '─'.repeat(50));
  console.log(`  線上實帖驗收 ${pass} / ${res.length}`);
  res.filter(x => !x.ok).forEach(x => console.log('    ❌ ' + x.n));
  try { b.kill(); } catch (e) { }
  process.exit(pass === res.length ? 0 : 1);
})().catch(e => { console.error('💥', e.message); process.exit(2); });
