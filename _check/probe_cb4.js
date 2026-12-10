#!/usr/bin/env node
/* 決定性探針：為何線上 cb4 精裝區塊未插入 */
'use strict';
const { spawn } = require('node:child_process');
const { setTimeout: sleep } = require('node:timers/promises');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
const PORT = 9396, BASE = process.env.SITE || 'https://taichung-ai-dev.github.io/circle-board';
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p));
let ws, seq = 0; const pend = new Map();
const send = (m, p = {}) => { const id = ++seq; return new Promise((r, j) => { pend.set(id, { r, j }); ws.send(JSON.stringify({ id, method: m, params: p })); }); };
const ev = async (e) => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) return 'EXC: ' + JSON.stringify(r.exceptionDetails).slice(0, 260); return r.result.value; };
const J = async (e) => { const v = await ev(e); return typeof v === 'string' && v.startsWith('EXC') ? v : JSON.parse(v); };

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cbprobe-'));
  const b = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-sandbox',
    '--disable-extensions', '--mute-audio', `--remote-debugging-port=${PORT}`, `--user-data-dir=${dir}`, 'about:blank'], { stdio: 'ignore' });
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
  await send('Page.addScriptToEvaluateOnNewDocument', { source:
    'window.__errs=[];window.addEventListener("error",function(e){try{window.__errs.push("ONERROR: "+(e.message||""));}catch(x){}});var oe=console.error.bind(console);console.error=function(){try{window.__errs.push([].slice.call(arguments).map(String).join(" "));}catch(e){}return oe.apply(console,arguments);};' });
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: BASE + '/?probe=' + Date.now() });
  await sleep(8000);
  await ev(`(function(){ try{ loadPosts(); }catch(e){} return 'ok'; })()`);
  await sleep(3000);

  const p = await J(`(function(){
    var rp = window.renderPost;
    var src = String(rp);
    var out = {
      errs: window.__errs,
      cb4Style: !!document.getElementById('cb4Style'),
      rp_cb4: !!rp.__cb4,
      rp_fb: !!rp.__cbFbFilter,
      rp_len: src.length,
      has_cb4_in_src: src.indexOf('cb4-') ,
      has_innerBody: src.indexOf('function innerBody') ,
      h3_anchor_found: src.indexOf('font-bold text-lg text-slate-800 mb-1'),
      innerH3_anchor: src.indexOf('<h3 class="font-bold text-lg text-slate-800 mb-1">')
    };
    /* 用真實資料直接呼叫一次 renderPost，看插了沒 */
    try {
      var posts = window.__probePosts || [];
    } catch(e){}
    return JSON.stringify(out);
  })()`);
  console.log('=== 探針 1：renderPost 狀態 ===');
  console.log(JSON.stringify(p, null, 1).slice(0, 1600));

  /* 直接抓一則示範帖，經過 renderPost 後檢查 */
  const q = await J(`(function(){
    var out={};
    try{
      /* 用頁面自己的 sbClient 抓一則 MEETUP 示範帖 */
      return sbClient.from('forum_posts').select('*').eq('post_type','MEETUP').limit(1).then(function(r){
        var post=(r.data||[])[0]; if(!post) return JSON.stringify({none:true, err:r.error});
        var html = renderPost(post);
        out.post_type = post.post_type;
        out.title = (post.title||'').slice(0,30);
        out.html_len = html.length;
        out.has_cb4_meetup = html.indexOf('cb4-meetup')>-1;
        out.has_cb4_qbar = html.indexOf('cb4-qbar')>-1;
        out.has_h3_anchor = html.indexOf('font-bold text-lg text-slate-800 mb-1')>-1;
        out.head = html.slice(0, 420);
        return JSON.stringify(out);
      });
    }catch(e){ return JSON.stringify({exc:String(e).slice(0,200)}); }
  })()`);
  console.log('\n=== 探針 2：手動 renderPost 一則 MEETUP ===');
  console.log(JSON.stringify(q, null, 1).slice(0, 2200));

  const q2 = await J(`(function(){
    try{
      return sbClient.from('forum_posts').select('*').eq('post_type','AI_SHOWCASE').limit(1).then(function(r){
        var post=(r.data||[])[0]; if(!post) return JSON.stringify({none:true});
        var html = renderPost(post);
        return JSON.stringify({ html_len:html.length, has_cb4_ai:html.indexOf('cb4-ai')>-1,
          has_cb4_copy:html.indexOf('data-cb4-copy')>-1, head: html.slice(0, 460) });
      });
    }catch(e){ return JSON.stringify({exc:String(e).slice(0,200)}); }
  })()`);
  console.log('\n=== 探針 3：手動 renderPost 一則 AI_SHOWCASE ===');
  console.log(JSON.stringify(q2, null, 1).slice(0, 2000));

  try { b.kill(); } catch (e) { }
  process.exit(0);
})().catch(e => { console.error('💥', e.message); process.exit(2); });
