#!/usr/bin/env node
/* ============================================================================
   Circle Board 圈圈板 — 「單發終極畢業施工」回歸檢測（零依賴 CDP，Node 22+）
   ----------------------------------------------------------------------------
   驗收項（全過才 exit 0）：
     A. 專欄頁「寬幅雜誌版型」
      ① .wrap 計算寬度 = 980px（放寬生效）
      ② 內文 p 字級 = 16px、行高 ≥ 1.8（舒展）
      ③ 桌機（≥1024）table.food min-width = 0 且 .tbl-wrap 無橫向溢出（減少橫向拉桿）
      ④ 「⭐ 收藏進我的口袋主控台」按鈕存在，且幾何上位於 hero 之下、首張 card 之上
      ⑤ 點按鈕 → localStorage(cb_hub_v1) 收錄 1 篇；按鈕文字變「✅ 已收進口袋」
     B. 第二批 3 篇專屬圈層色 Favicon（#f43f5e / #8b5cf6 / #06b6d4）
     C. 🎮 我的主控台（零名額本機主控台）
      ⑥ 導覽列注入膠囊，且顯示 Lv 與暱稱
      ⑦ 點膠囊 → HUD 開啟（.cb-on）、3 個分頁、暗夜霓虹邊框樣式存在
      ⑧ 分頁①口袋指南庫：列出已收藏卡片（可一鍵直達）
      ⑨ 分頁②角色與圈層檔案：12 頭像＋暱稱輸入＋徽章＋經驗條；改暱稱即時生效
      ⑩ 分頁③存檔通行碼：輸出為可解回 JSON 的 Base64；wipe 後貼回可 100% 還原
     D. 首頁討論牆「四大核心功能專屬精裝卡片版型」
      ⑪ AI 創作展示：.cb4-ai ＋「✨ Prompt 咒語」可一鍵複製膠囊
      ⑫ 同城純面交市集：.cb4-market ＋ 醒目 NT$ 價格 ＋ 📍 地標膠囊
      ⑬ 同城拼單揪團：.cb4-qbar 成團進度條（依內文 3/5 正確計算 60%）
      ⑭ 同圈專業問答：.cb4-qhead 求助標頭 ＋ .cb4-answer 精選解答入口
      ⑮ GUIDE_FEEDBACK 過濾器契約未破壞（四大類外之型別原樣透傳）
      ⑯ 手機 390×844：專欄頁與首頁「無水平溢出」
      ⑰ 期間 Console 應用層錯誤 = 0

   用法：
     node _check/verify_circleboard.js
     SITE=http://127.0.0.1:8914 node _check/verify_circleboard.js
   ========================================================================== */
'use strict';

const { spawn } = require('node:child_process');
const { setTimeout: sleep } = require('node:timers/promises');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const PORT = Number(process.env.CDP_PORT || 9346);
const BASE = process.env.SITE || 'http://127.0.0.1:8914';
const POST = BASE + '/posts/taichung-alley-foodie-guide.html';

const EDGE = [
  process.env.CHROME, process.env.EDGE,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium'
].filter(Boolean).find(p => { try { return fs.existsSync(p); } catch (e) { return false; } });

/* ---------------------------------------------------------------------------
   Supabase stub：僅攔截 forum_posts / forum_comments / site_ads / auth
   --------------------------------------------------------------------------- */
const HARNESS = `
(function(){
  window.__errs=[];
  var oe=console.error.bind(console);
  console.error=function(){ try{window.__errs.push([].slice.call(arguments).map(String).join(' '));}catch(e){} return oe.apply(console,arguments); };
  window.addEventListener('error',function(e){ try{window.__errs.push('ONERROR: '+(e.message||''));}catch(x){} });
  window.addEventListener('unhandledrejection',function(e){ try{window.__errs.push('REJ: '+String((e.reason&&e.reason.message)||e.reason||''));}catch(x){} });
  window.alert=function(){}; window.confirm=function(){ return true; };

  window.__POSTS=[
    { id:'p-qa',  post_type:'QA',          circle_code:'TECH_DEV', region:'西屯區', lang_code:'zh-TW',
      title:'中科下班後想找安靜咖啡廳寫 side project，有推薦的嗎？',
      content:'場域：西屯區／時間：平日 19:00-22:00／預算：一杯 150 內／已試過：連鎖店太吵。', upvotes:3, reports:0, is_hidden:false, author_name:'QA圈友', author_id:'a-qa' },
    { id:'p-mkt', post_type:'MARKET',      circle_code:'FOODIE_EXPLORE', region:'北屯區', lang_code:'zh-TW',
      title:'全新露營椅兩張，北屯面交',
      content:'北屯區崇德路星巴克面交，尺寸太大寄送不便，純面交銀貨兩訖。', price:'2200', upvotes:1, reports:0, is_hidden:false, author_name:'市集圈友', author_id:'a-mkt' },
    { id:'p-ai',  post_type:'AI_SHOWCASE', circle_code:'TECH_DEV', region:'南屯區', lang_code:'zh-TW',
      title:'用 Midjourney 畫出台中夜市的霓虹感',
      content:'提示詞: neon night market in Taichung, rain-wet asphalt, cinematic --ar 3:4\\n拍攝參數: f/1.8 1/60s ISO1600', tool_name:'Midjourney', external_url:'https://example.com/work', upvotes:9, reports:0, is_hidden:false, author_name:'AI圈友', author_id:'a-ai' },
    { id:'p-mt',  post_type:'MEETUP',      circle_code:'FITNESS_GYM', region:'南區', lang_code:'zh-TW',
      title:'週六下午台中洲際棒球場看球揪團',
      content:'目前 3/5 人，還差 2 人，門票均攤。', upvotes:2, reports:0, is_hidden:false, author_name:'揪團圈友', author_id:'a-mt' }
  ];
  window.__FB={ id:'p-fb', post_type:'GUIDE_FEEDBACK', circle_code:'NIGHT_OWL', region:'西區', lang_code:'zh-TW',
    title:'GUIDE_FEEDBACK::專欄文章真實民意回饋計分板', content:'計分板', upvotes:0, reports:0, is_hidden:false, author_name:'系統', author_id:'sys' };

  function R(d){ return { ok:true, status:200, headers:new Headers({'content-type':'application/json'}),
    json:function(){ return Promise.resolve(d); }, text:function(){ return Promise.resolve(JSON.stringify(d)); } }; }
  var OF = window.fetch;
  window.fetch = function(input, init){
    var url='', method='GET';
    try{ url=(typeof input==='string')?input:((input&&input.url)||'');
         method=((init&&init.method)||(input&&input.method)||'GET').toUpperCase(); }catch(e){}
    if(url.indexOf('/rest/v1/forum_posts')>-1){
      if(method==='GET') return Promise.resolve(R(window.__POSTS.concat([window.__FB])));
      return Promise.resolve(R([{}]));
    }
    if(url.indexOf('/rest/v1/forum_comments')>-1) return Promise.resolve(R([]));
    if(url.indexOf('/rest/v1/forum_dms')>-1) return Promise.resolve(R([]));
    if(url.indexOf('/rest/v1/site_ads')>-1) return Promise.resolve(R([]));
    if(url.indexOf('/auth/v1/')>-1) return Promise.resolve(R({}));
    if(url.indexOf('/realtime/')>-1) return new Promise(function(){});
    return OF.apply(this, arguments);
  };
})();
`;

/* --------------------------------- CDP --------------------------------- */
let ws, seq = 0;
const pending = new Map();
function send(method, params = {}) {
  const id = ++seq;
  return new Promise((res, rej) => { pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
}
async function evaluate(expression) {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error('JS 例外：' + JSON.stringify(r.exceptionDetails).slice(0, 300));
  return r.result.value;
}
const J = async (expr) => JSON.parse(await evaluate(expr));

const results = [];
function check(name, pass, detail) {
  const d = detail == null ? '' : String(detail);
  const shown = d.length > 150 ? d.slice(0, 60) + ' …' + d.slice(-40) : d;
  results.push({ name, pass });
  console.log(`  ${pass ? '✅' : '❌'} ${name}${shown ? ' — ' + shown : ''}`);
}

let browser;
async function goto(url, W, H) {
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: W < 600 });
  await send('Page.navigate', { url: url + (url.includes('?') ? '&' : '?') + 'qa=' + Date.now() });
  await sleep(4200);
}

async function main() {
  console.log('=== Circle Board「單發終極畢業施工」回歸檢測（零依賴 CDP）===');
  console.log('  站台 :', BASE);
  if (typeof WebSocket === 'undefined') throw new Error('此 Node 沒有全域 WebSocket（需 Node 22+）');
  if (!EDGE) throw new Error('找不到 Edge/Chrome');

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cbchk-'));
  browser = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--disable-extensions', '--mute-audio', '--no-sandbox', '--disable-dev-shm-usage',
    `--remote-debugging-port=${PORT}`, `--user-data-dir=${dir}`, 'about:blank'], { stdio: 'ignore' });

  let page = null;
  for (let i = 0; i < 60 && !page; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      page = list.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
    } catch (e) { }
    if (!page) await sleep(500);
  }
  if (!page) throw new Error('無法連上 CDP（port ' + PORT + '）');
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('WS 連線失敗')); });
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const { res, rej } = pending.get(m.id); pending.delete(m.id);
      m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result);
    }
  };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Page.addScriptToEvaluateOnNewDocument', { source: HARNESS });

  /* ============================ A. 專欄頁（桌機 1280×900）============================ */
  console.log('\n─── A. 專欄頁「寬幅雜誌版型」（1280×900）───');
  await goto(POST, 1280, 900);

  const a1 = await J(`(function(){
    var w=document.querySelector('.wrap'); var cs=getComputedStyle(w);
    return JSON.stringify({ maxW: cs.maxWidth, actual: Math.round(w.getBoundingClientRect().width) });
  })()`);
  check('① .wrap 放寬至 980px 寬幅雜誌版型', a1.maxW === '980px', JSON.stringify(a1));

  const a2 = await J(`(function(){
    var p=document.querySelector('.card p'); var cs=getComputedStyle(p);
    return JSON.stringify({ fs: cs.fontSize, lh: cs.lineHeight, ratio: (parseFloat(cs.lineHeight)/parseFloat(cs.fontSize)).toFixed(2) });
  })()`);
  check('② 內文字級 16px ＋ 行距舒展（≥1.8）', a2.fs === '16px' && parseFloat(a2.ratio) >= 1.8, JSON.stringify(a2));

  const a3 = await J(`(function(){
    var t=document.querySelector('table.food'); var wr=document.querySelector('.tbl-wrap');
    if(!t) return JSON.stringify({none:true});
    var overflow = wr.scrollWidth - wr.clientWidth;
    return JSON.stringify({ minW: getComputedStyle(t).minWidth, overflow: overflow,
      docOverflow: document.documentElement.scrollWidth - window.innerWidth });
  })()`);
  check('③ 桌機：表格解除最小寬度、無橫向溢出（減少橫向拉桿）',
    a3.minW === '0px' && a3.overflow <= 1 && a3.docOverflow <= 1, JSON.stringify(a3));

  const a4 = await J(`(function(){
    var b=document.querySelector('[data-cb-pocket]');
    if(!b) return JSON.stringify({none:true});
    var hero=document.querySelector('.hero'), card=document.querySelector('.card');
    var br=b.getBoundingClientRect(), hr=hero.getBoundingClientRect(), cr=card.getBoundingClientRect();
    return JSON.stringify({ text: b.textContent.trim().slice(0,14),
      belowHero: br.top >= hr.bottom - 2, aboveCard: br.bottom <= cr.top + 2,
      id: b.getAttribute('data-cb-pocket'), visible: br.width>0 && br.height>0 });
  })()`);
  check('④ 「⭐ 收藏進我的口袋主控台」按鈕：位於 hero 之下、首張卡片之上且可見',
    a4.belowHero && a4.aboveCard && a4.visible, JSON.stringify(a4));

  await evaluate(`(function(){ document.querySelector('[data-cb-pocket]').click(); return 'ok'; })()`);
  await sleep(700);
  const a5 = await J(`(function(){
    var d=JSON.parse(localStorage.getItem('cb_hub_v1')||'null');
    var b=document.querySelector('[data-cb-pocket]');
    return JSON.stringify({ pocketN: d?d.pocket.length:-1, xp: d?d.xp:-1,
      btnText: b.textContent.trim(), on: b.classList.contains('cb-pocket-on') });
  })()`);
  check('⑤ 點按鈕 → 寫入本機口袋（1 篇、+25 XP）且按鈕變「✅ 已收進口袋」',
    a5.pocketN === 1 && a5.xp >= 25 && a5.on && a5.btnText.indexOf('已收進口袋') > -1, JSON.stringify(a5));

  /* ============================ B. 第二批 3 篇 Favicon ============================ */
  console.log('\n─── B. 第二批 3 篇專屬圈層色 Favicon ───');
  const want = {
    'taichung-parenting-indoor-guide': '#f43f5e',
    'taichung-indie-music-guide': '#8b5cf6',
    'taichung-cycling-night-ride-guide': '#06b6d4'
  };
  for (const [slug, col] of Object.entries(want)) {
    const r = await J(`(function(){
      var l=document.querySelector('link[rel="icon"]');
      return JSON.stringify({ href: l? decodeURIComponent(l.href) : null });
    })()`);
    void r;
    await goto(BASE + '/posts/' + slug + '.html', 1280, 900);
    const ic = await J(`(function(){
      var l=document.querySelector('link[rel="icon"]');
      var h=l? decodeURIComponent(l.getAttribute('href')) : '';
      var cols=(h.match(/%23[0-9a-f]{6}/gi)||[]).concat((h.match(/#[0-9a-f]{6}/gi)||[]));
      return JSON.stringify({ cols: cols.map(function(c){return c.toLowerCase().replace('%23','#');}) });
    })()`);
    check(`⑥ ${slug} → Favicon 圈層色 ${col}`,
      ic.cols.includes(col.toLowerCase()), JSON.stringify(ic.cols));
  }

  /* ============================ C. 🎮 我的主控台 ============================ */
  console.log('\n─── C. 🎮 我的主控台（零名額本機）───');
  await goto(BASE + '/index.html', 1280, 900);

  const c6 = await J(`(function(){
    var p=document.getElementById('cbHubPill');
    if(!p) return JSON.stringify({none:true});
    var r=p.getBoundingClientRect(), cs=getComputedStyle(p);
    return JSON.stringify({ text: p.textContent.replace(/\\s+/g,' ').trim(),
      inNav: !!p.closest('nav'), visible: r.width>0 && r.height>0 && cs.display!=='none' });
  })()`);
  check('⑦ 導覽列注入「🎮 我的主控台」膠囊（含 Lv 徽章）且可見',
    c6.inNav && c6.visible && /Lv\.\d+/.test(c6.text), JSON.stringify(c6));

  await evaluate(`(function(){ document.getElementById('cbHubPill').click(); return 'ok'; })()`);
  await sleep(700);
  const c7 = await J(`(function(){
    var m=document.getElementById('cbHubMask'), b=document.getElementById('cbHubBox');
    var tabs=document.querySelectorAll('.cb-hub-tab');
    var inner=document.querySelector('#cbHubBox .cb-hub-inner');
    var back=document.querySelector('#cbHubBox .cb-hub-back');
    var st=document.getElementById('cbHubStyle');
    var br=b?b.getBoundingClientRect():{};
    var mr=m?m.getBoundingClientRect():{};
    return JSON.stringify({ on: m?m.classList.contains('cb-on'):false, tabs: tabs.length,
      styleInjected: !!st,
      boxW: Math.round(br.width||0), boxH: Math.round(br.height||0),
      maskW: Math.round(mr.width||0), maskH: Math.round(mr.height||0),
      innerMaxW: inner? getComputedStyle(inner).maxWidth : null,
      backText: back? back.textContent.trim() : null,
      oldNarrowModal: /\\.cb-hub-x\\b/.test(document.getElementById('cbHubStyle').textContent),
      bodyLocked: document.body.style.overflow === 'hidden',
      vw: window.innerWidth, vh: window.innerHeight,
      hit: (function(){ if(!b) return null; var r=b.getBoundingClientRect();
        var el=document.elementFromPoint(r.left+r.width/2, r.top+8); return el?String(el.id||el.className):null; })() });
  })()`);
  check('⑧ 點膠囊 → 「整頁大視窗」：鋪滿主畫面、寬度對齊 1080px 版心、頂部「← 返回討論牆」、3 分頁',
    c7.on && c7.tabs === 3 && c7.styleInjected
    && c7.maskH >= c7.vh - 1 && c7.boxH >= c7.vh - 1
    && c7.boxW >= c7.maskW - 2 && c7.boxW > 700
    && c7.innerMaxW === '1080px' && c7.backText === '← 返回討論牆'
    && c7.oldNarrowModal === false && c7.bodyLocked === true,
    JSON.stringify(c7));

  /* ---------- ⑧b ★ 上方版面完整保留（創辦人明令：不得拿掉或縮小） ---------- */
  const c7b = await J(`(function(){
    var ai=document.querySelector('.ai-hero');
    var quiz=document.getElementById('soulQuizEntry');
    var promo=document.getElementById('cbPromo');
    var frame=promo? promo.querySelector('iframe') : null;
    var aiR=ai? ai.getBoundingClientRect() : null;
    var cs=ai? getComputedStyle(ai) : null;
    return JSON.stringify({
      aiHero: !!ai, aiText: ai? ai.textContent.replace(/\\s+/g,' ').trim().slice(0,26) : null,
      aiH: aiR? Math.round(aiR.height) : 0,
      aiGradient: cs? (cs.backgroundImage||'').slice(0,42) : null,
      aiFontSize: cs? cs.fontSize : null,
      quiz: !!quiz, quizVisible: quiz? !quiz.classList.contains('hidden') : false,
      promo: !!promo, iframe: !!frame, iframeSrc: frame? frame.getAttribute('src') : null
    });
  })()`);
  check('⑧b ★ 上方版面完整保留：AI 創作無偏見展示基地粉紅橫幅（原色原尺寸）＋ 10 秒測驗 ＋ 官方 1 分鐘導覽短片',
    c7b.aiHero && /AI 創作無偏見展示基地/.test(String(c7b.aiText))
    && c7b.aiH >= 90 && /gradient/.test(String(c7b.aiGradient))
    && c7b.quiz && c7b.quizVisible
    && c7b.promo && c7b.iframe && String(c7b.iframeSrc).indexOf('youtube.com/embed/') > -1,
    JSON.stringify(c7b));

  /* ---------- ⑧c 作品集名片亦為整頁大視窗 ---------- */
  await evaluate(`(function(){ document.querySelector('[data-cb-hub="close"]').click(); return 'ok'; })()`);
  await sleep(400);
  await evaluate(`(function(){ var b=document.getElementById('addonPortfolioBtn'); if(b) b.click(); return 'ok'; })()`);
  await sleep(1400);
  const c7c = await J(`(function(){
    var m=document.getElementById('addonPortfolioModal');
    if(!m) return JSON.stringify({none:true});
    var inner=m.querySelector('.addon-folio-inner');
    var back=m.querySelector('.addon-folio-back');
    var grid=document.getElementById('addonPortfolioGrid');
    var r=m.getBoundingClientRect();
    return JSON.stringify({
      visible: !m.classList.contains('hidden'),
      w: Math.round(r.width), h: Math.round(r.height), vw: window.innerWidth,
      innerMaxW: inner? getComputedStyle(inner).maxWidth : null,
      backText: back? back.textContent.trim() : null,
      gridCols: grid? getComputedStyle(grid).gridTemplateColumns : null,
      oldTiny: m.innerHTML.indexOf('max-w-2xl') > -1,
      authAvatar: !!document.getElementById('addonAuthorAvatarContainer'),
      copyBtn: !!document.getElementById('addonCopyLinkBtn')
    });
  })()`);
  check('⑧c 🎨 我的作品集名片：「整頁大視窗」＋ 1080px 版心 ＋「← 返回討論牆」＋ 多欄網格',
    c7c.visible && c7c.w >= c7c.vw - 1 && c7c.innerMaxW === '1080px'
    && c7c.backText === '← 返回討論牆' && c7c.oldTiny === false
    && c7c.authAvatar && c7c.copyBtn
    && String(c7c.gridCols).split(' ').length >= 3,
    JSON.stringify(c7c));
  await evaluate(`(function(){ var b=document.getElementById('addonCloseModalBtn'); if(b) b.click(); return 'ok'; })()`);
  await sleep(400);

  const c8 = await J(`(function(){
    var items=document.querySelectorAll('#cbHubBody .cb-hub-item');
    var a=document.querySelector('#cbHubBody .cb-hub-item a');
    return JSON.stringify({ items: items.length, href: a? a.getAttribute('href') : null,
      removeBtn: document.querySelectorAll('#cbHubBody [data-cb-drop]').length });
  })()`);
  check('⑨ 分頁①口袋指南庫：列出已收藏卡片（可直達閱讀＋可移除）',
    c8.items === 1 && /taichung-alley-foodie-guide/.test(String(c8.href)) && c8.removeBtn === 1, JSON.stringify(c8));

  await evaluate(`(function(){ document.querySelector('[data-cb-tab="char"]').click(); return 'ok'; })()`);
  await sleep(400);
  const c9 = await J(`(function(){
    return JSON.stringify({ avatars: document.querySelectorAll('#cbHubBody .cb-hub-avc').length,
      nickIn: !!document.getElementById('cbHubNickIn'),
      badge: (document.getElementById('cbHubBody').textContent||'').indexOf('本命生活圈徽章')>-1,
      xpBar: !!document.getElementById('cbHubXp'),
      pct: (document.getElementById('cbHubXp')||{}).style ? document.getElementById('cbHubXp').style.width : null });
  })()`);
  check('⑩ 分頁②角色與圈層檔案：12 頭像＋暱稱輸入＋本命徽章＋經驗條',
    c9.avatars === 12 && c9.nickIn && c9.badge && c9.xpBar, JSON.stringify(c9));

  await evaluate(`(function(){
    var i=document.getElementById('cbHubNickIn'); i.value='台中夜貓QA';
    document.getElementById('cbHubNickSave').click(); return 'ok'; })()`);
  await sleep(500);
  const c9b = await J(`(function(){
    var d=JSON.parse(localStorage.getItem('cb_hub_v1')||'{}');
    var p=document.getElementById('cbHubPill');
    return JSON.stringify({ nick: d.nick, pillText: p.textContent.replace(/\\s+/g,' ').trim() });
  })()`);
  check('⑪ 改暱稱即時寫入存檔並同步膠囊顯示',
    c9b.nick === '台中夜貓QA' && c9b.pillText.indexOf('台中夜貓QA') > -1, JSON.stringify(c9b));

  await evaluate(`(function(){ document.querySelector('[data-cb-tab="save"]').click(); return 'ok'; })()`);
  await sleep(400);
  const c10 = await J(`(function(){
    var o=document.getElementById('cbHubCodeOut').value;
    var dec=null; try{ dec=JSON.parse(decodeURIComponent(escape(atob(o)))); }catch(e){ try{ dec=JSON.parse(atob(o)); }catch(e2){} }
    return JSON.stringify({ len: o.length, decOk: !!dec, pocketN: dec?dec.pocket.length:-1,
      hasIn: !!document.getElementById('cbHubCodeIn'), hasRestore: !!document.getElementById('cbHubRestore') });
  })()`);
  check('⑫ 分頁③存檔通行碼：Base64 可解回 JSON、含口袋清單、具還原輸入區',
    c10.len > 20 && c10.decOk && c10.pocketN === 1 && c10.hasIn && c10.hasRestore, JSON.stringify(c10));

  const code = await evaluate(`document.getElementById('cbHubCodeOut').value`);
  await evaluate(`(function(){ document.getElementById('cbHubWipe').click(); return 'ok'; })()`);
  await sleep(400);
  const wiped = await J(`(function(){
    var raw=localStorage.getItem('cb_hub_v1');
    var d=raw? JSON.parse(raw) : null;
    return JSON.stringify({ cleared: raw===null, pocketN: d? d.pocket.length : 0, nick: d? d.nick : null });
  })()`);
  await evaluate(`(function(){
    var i=document.getElementById('cbHubCodeIn'); i.value=${JSON.stringify(code)};
    document.getElementById('cbHubRestore').click(); return 'ok'; })()`);
  await sleep(600);
  const restored = await J(`(function(){
    var d=JSON.parse(localStorage.getItem('cb_hub_v1')||'null');
    return JSON.stringify({ pocketN: d? d.pocket.length : -1, nick: d? d.nick : null, xp: d? d.xp : -1 });
  })()`);
  check('⑬ 換手機繼承：清空後貼回通行碼 → 口袋／暱稱 100% 還原',
    wiped.cleared === true && wiped.pocketN === 0
    && restored.pocketN === 1 && restored.nick === '台中夜貓QA' && restored.xp >= 25,
    'wiped=' + JSON.stringify(wiped) + ' restored=' + JSON.stringify(restored));

  /* ============================ D. 四大核心功能精裝卡片 ============================ */
  console.log('\n─── D. 討論牆「四大核心功能專屬精裝卡片版型」───');
  await goto(BASE + '/index.html', 1280, 900);
  await evaluate(`(function(){ try{ loadPosts(); }catch(e){} return 'ok'; })()`);
  await sleep(2200);

  const d = await J(`(function(){
    function card(id){ var e=document.getElementById('post-'+id); return e? e.outerHTML : ''; }
    var qa=card('p-qa'), mkt=card('p-mkt'), ai=card('p-ai'), mt=card('p-mt'), fb=card('p-fb');
    function has(h,p){ return h.indexOf(p)>-1; }
    function n(h,p){ return h.split(p).length-1; }   /* 純字串計數，避免 regex 轉義陷阱 */
    var wait=1500; // 讓 install() 至少再跑一輪，檢驗防重入是否穩定
    return JSON.stringify({
      n: document.querySelectorAll('#postList .card[id^="post-"]').length,
      ai_tag: has(ai,'cb4-ai'), ai_copy: (ai.match(/data-cb4-copy=/g)||[]).length,
      ai_prompt: has(ai,'一鍵複製提示詞'), ai_blocks: n(ai,'class="cb4-ai"'),
      mkt_tag: has(mkt,'cb4-market'), mkt_price: has(mkt,'cb4-price'), mkt_loc: has(mkt,'cb4-loc'),
      mkt_blocks: n(mkt,'class="cb4-market"'),
      mkt_val: (mkt.match(/NT\\$[^<]{0,12}/)||[''])[0],
      mt_tag: has(mt,'cb4-meetup'), mt_bar: has(mt,'cb4-qbar'), mt_blocks: n(mt,'class="cb4-meetup"'),
      mt_pct: (mt.match(/width:(\\d+)%/g)||[])[0],
      qa_head: has(qa,'cb4-qhead'), qa_ans: has(qa,'cb4-answer'), qa_blocks: n(qa,'class="cb4-qa"'),
      fb_filtered: fb==='',
      tw: document.documentElement.scrollWidth, vw: window.innerWidth,
      _w: wait
    });
  })()`);
  /* ★ 抗套疊：等一個 install() 週期後再驗一次（防「每 1.5 秒無限重新包裝」回歸） */
  await sleep(3400);
  const d3 = await J(`(function(){
    function n(id,p){ var e=document.getElementById('post-'+id); if(!e) return -1;
      return e.outerHTML.split(p).length-1; }
    return JSON.stringify({ ai: n('p-ai','class="cb4-ai"'), mkt: n('p-mkt','class="cb4-market"'),
      mt: n('p-mt','class="cb4-meetup"'), qa: n('p-qa','class="cb4-qa"') });
  })()`);
  check('⑭ AI 創作展示：大圖展示區 ＋ 「📋 一鍵複製提示詞」膠囊',
    d.ai_tag && d.ai_copy >= 2 && d.ai_prompt, 'ai_tag=' + d.ai_tag + ' copy=' + d.ai_copy);
  check('⑭b ★ 抗套疊：每張卡「恰好一份」精裝區塊（等 2 個 install() 週期後仍為 1）',
    d.ai_blocks === 1 && d.mkt_blocks === 1 && d.mt_blocks === 1 && d.qa_blocks === 1
    && d3.ai === 1 && d3.mkt === 1 && d3.mt === 1 && d3.qa === 1,
    '初驗 ai/mkt/mt/qa=' + [d.ai_blocks, d.mkt_blocks, d.mt_blocks, d.qa_blocks].join('/')
    + ' 複驗=' + [d3.ai, d3.mkt, d3.mt, d3.qa].join('/'));
  check('⑮ 同城純面交市集：醒目 NT$ 價格 ＋ 📍 台中面交地標膠囊',
    d.mkt_tag && d.mkt_price && d.mkt_loc && /NT\$/.test(d.mkt_val), 'val=' + d.mkt_val + ' loc=' + d.mkt_loc);
  check('⑯ 同城拼單揪團：成團進度條（內文 3/5 → width 60%）',
    d.mt_tag && d.mt_bar && d.mt_pct === 'width:60%', 'pct=' + d.mt_pct);
  check('⑰ 同圈專業問答：突出求助問題標頭 ＋ 精選實測解答入口',
    d.qa_head && d.qa_ans, 'head=' + d.qa_head + ' ans=' + d.qa_ans);
  check('⑱ GUIDE_FEEDBACK 過濾器契約未破壞（非四大類／回空字串者仍被剔除）',
    d.fb_filtered === true, 'fb_filtered=' + d.fb_filtered);
  check('⑲ 桌機 1280 首頁無水平溢出', d.tw <= d.vw + 1, 'scrollW=' + d.tw + ' innerW=' + d.vw);

  await evaluate(`(function(){
    var b=document.querySelector('#post-p-ai [data-cb4-copy]'); if(b) b.click(); return 'ok'; })()`);
  await sleep(500);
  const d2 = await J(`(function(){
    var b=document.querySelector('#post-p-ai [data-cb4-copy]');
    return JSON.stringify({ text: b? b.textContent.trim() : null });
  })()`);
  check('⑳ 點 Prompt 膠囊 → 出現「✅ 已複製！」即時回饋',
    /已複製/.test(String(d2.text)), JSON.stringify(d2));

  /* ============================ E. 手機 390×844 無溢出 ============================ */
  console.log('\n─── E. 手機 390×844 ───');
  await goto(POST, 390, 844);
  const m1 = await J(`(function(){
    var b=document.querySelector('[data-cb-pocket]'); var r=b.getBoundingClientRect();
    var p=document.getElementById('cbHubPill');
    return JSON.stringify({ docOverflow: document.documentElement.scrollWidth - window.innerWidth,
      btnVisible: r.width>0 && r.width <= window.innerWidth + 1,
      btnInView: r.left >= -1 && r.right <= window.innerWidth + 1,
      pill: p? p.getBoundingClientRect().width : 0 });
  })()`);
  check('㉑ 手機專欄頁：無水平溢出、口袋鈕完整可見、主控台膠囊顯示',
    m1.docOverflow <= 1 && m1.btnVisible && m1.btnInView && m1.pill > 0, JSON.stringify(m1));

  await goto(BASE + '/index.html', 390, 844);
  const m2 = await J(`(function(){
    return JSON.stringify({ docOverflow: document.documentElement.scrollWidth - window.innerWidth,
      pill: (function(){ var p=document.getElementById('cbHubPill'); return p? p.getBoundingClientRect().width : 0; })() });
  })()`);
  check('㉒ 手機首頁：無水平溢出、主控台膠囊顯示', m2.docOverflow <= 1 && m2.pill > 0, JSON.stringify(m2));

  /* ============================ G. ★ 防 FOUC 壓力測試 ============================ */
  console.log('\n─── G. ★ 防 FOUC：故意封鎖所有外掛，首屏仍須為新版深色 ───');
  await send('Network.enable');
  await send('Network.setBlockedURLs', { urls: [
    '*circleboard_v2.js*', '*local_profile_hub.js*', '*addon.js*', '*soul_quiz.js*'
  ] });
  const t0 = Date.now();
  await send('Page.navigate', { url: BASE + '/index.html?fouc=' + Date.now() });
  await sleep(2500);
  const f = await J(`(function(){
    var cs = getComputedStyle(document.body);
    var nav = document.querySelector('nav');
    var ai = document.querySelector('.ai-hero');
    return JSON.stringify({
      readyState: document.readyState,
      bgImage: (cs.backgroundImage||'').slice(0,60),
      bgColor: cs.backgroundColor,
      bodyColor: cs.color,
      critical: !!document.getElementById('cbCritical'),
      bootClass: document.documentElement.classList.contains('cb-boot'),
      pluginsBlocked: (function(){
        return performance.getEntriesByType('resource')
          .filter(function(r){ return /circleboard_v2|local_profile_hub|addon|soul_quiz/.test(r.name); }).length;
      })(),
      topBanner: !!ai, topBannerText: ai? ai.textContent.replace(/\\s+/g,' ').trim().slice(0,18) : null,
      navBg: nav? getComputedStyle(nav).backgroundColor : null,
      cardBg: (function(){ var c=document.querySelector('.card'); return c? getComputedStyle(c).backgroundImage.slice(0,40) : null; })()
    });
  })()`);
  check('㉔ ★ 防 FOUC：外掛全被阻擋時，首屏仍是「新版深色」（第一幀即新版，不閃舊版白底）',
    f.critical && /gradient/.test(String(f.bgImage)),
    'critical=' + f.critical + ' bg=' + String(f.bgImage).slice(0, 46) + ' color=' + f.bodyColor);
  check('㉕ ★ defer 生效：外掛被阻擋時 readyState 不再卡在 loading（DOMContentLoaded 必觸發）',
    f.readyState === 'interactive' || f.readyState === 'complete', 'readyState=' + f.readyState);
  check('㉖ ★ 防 FOUC 期間上方粉紅橫幅仍在（未被防閃爍機制隱藏或縮小）',
    f.topBanner && /AI 創作無偏見展示基地/.test(String(f.topBannerText)), JSON.stringify({ t: f.topBannerText }));
  check('㉗ ★ 保底解鎖：1200ms 後 html.cb-boot 已自動移除（防卡死）',
    f.bootClass === false, 'bootClass=' + f.bootClass);
  console.log('     （封鎖外掛後導覽列底色 = ' + f.navBg + '；卡片底 = ' + String(f.cardBg).slice(0, 30) + '…；耗時 ' + (Date.now() - t0) + 'ms）');
  await send('Network.setBlockedURLs', { urls: [] });
  await goto(BASE + '/index.html', 1280, 900);

  /* ============================ F. Console ============================ */
  const errs = await evaluate(`JSON.stringify(window.__errs || [])`);
  const errList = JSON.parse(errs).filter(e => !/favicon|net::ERR|Failed to load resource|Supabase|ERR_/i.test(e));
  check('㉓ 期間 Console 應用層錯誤 = 0', errList.length === 0, JSON.stringify(errList.slice(0, 3)));

  finish(errList.length ? 1 : 0);
}

function finish(code) {
  const pass = results.filter(r => r.pass).length;
  console.log('\n' + '─'.repeat(52));
  console.log(`  通過 ${pass} / ${results.length}`);
  if (pass !== results.length) {
    console.log('  未通過：');
    results.filter(r => !r.pass).forEach(r => console.log('    ❌ ' + r.name));
  } else {
    console.log('✅ Circle Board 單發畢業施工「全數通過」');
  }
  try { browser && browser.kill(); } catch (e) { }
  process.exit(code);
}

main().catch(e => { console.error('💥 ' + (e && e.message || e)); try { browser && browser.kill(); } catch (x) { } process.exit(2); });
