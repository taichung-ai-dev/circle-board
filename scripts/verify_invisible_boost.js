#!/usr/bin/env node
/* Static guard for invisible_boost.js (Circle Board, v20261230_1).
   Run: node scripts/verify_invisible_boost.js --static */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const VERSION = '20261230_1';
const SCRIPT = 'invisible_boost.js?v=' + VERSION;
const failures = [];
const ok = (name) => console.log('  ✅ ' + name);
const bad = (name, detail) => {
  failures.push(name + (detail ? ' — ' + detail : ''));
  console.log('::error::' + name + (detail ? ' — ' + detail : ''));
};

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

function must(rel, needle, label) {
  if (!read(rel).includes(needle)) bad(label + ' (' + rel + ')', 'missing ' + JSON.stringify(needle));
  else ok(label);
}

function mustNot(rel, needle, label) {
  if (read(rel).includes(needle)) bad(label + ' (' + rel + ')', 'still contains ' + JSON.stringify(needle));
  else ok(label);
}

function main() {
  const plugin = read('invisible_boost.js');
  const index = read('index.html');

  if (!fs.existsSync(path.join(ROOT, 'invisible_boost.js'))) {
    bad('invisible_boost.js exists');
    process.exit(1);
  }
  ok('invisible_boost.js exists');

  // Page wiring: exact version, unique, before </body>.
  const count = index.split(SCRIPT).length - 1;
  if (count !== 1) bad('index.html loads plugin exactly once', 'found ' + count);
  else ok('index.html loads plugin exactly once with v' + VERSION);
  if (index.indexOf(SCRIPT) > index.indexOf('</body>')) bad('plugin loads before </body>', '');
  else ok('plugin is before </body>');

  // Preconnect / DNS prefetch contract.
  const supabase = 'https://kvicwvqjrfygnvqrzhah.supabase.co';
  const links = [
    ['preconnect', supabase, 'crossorigin'],
    ['preconnect', 'https://cdn.tailwindcss.com', 'crossorigin'],
    ['preconnect', 'https://cdn.jsdelivr.net', 'crossorigin'],
    ['dns-prefetch', 'https://accounts.google.com', ''],
    ['dns-prefetch', 'https://i.ytimg.com', '']
  ];
  for (const [rel, href, extra] of links) {
    const needle = '<link rel="' + rel + '" href="' + href + '"' + (extra ? ' ' + extra : '') + '>';
    if (!index.includes(needle)) bad('head ' + rel + ' ' + href, 'missing exact tag');
    else ok('head ' + rel + ' ' + href);
  }
  if (index.includes('<link rel="preconnect" href="https://accounts.google.com"')) bad('no preconnect for accounts.google.com', 'dns-prefetch only');
  else ok('accounts.google.com uses dns-prefetch only');
  if (index.includes('<link rel="preconnect" href="https://i.ytimg.com"')) bad('no preconnect for i.ytimg.com', 'dns-prefetch only');
  else ok('i.ytimg.com uses dns-prefetch only');

  // Plugin contract.
  must('invisible_boost.js', 'cb_draft_v1', 'namespaced storage key prefix');
  must('invisible_boost.js', 'persisted()', 'storage.persisted() probe');
  must('invisible_boost.js', 'storage.persist()', 'storage.persist() request');
  must('invisible_boost.js', 'pointerdown', 'pointerdown gesture');
  must('invisible_boost.js', 'keydown', 'keydown gesture');
  must('invisible_boost.js', 'touchstart', 'touchstart gesture');
  must('invisible_boost.js', 'visibilitychange', 'visibilitychange save/restore');
  must('invisible_boost.js', 'pagehide', 'pagehide flush');
  must('invisible_boost.js', 'pageshow', 'pageshow restore');
  must('invisible_boost.js', '12288', '12KB field cap');
  must('invisible_boost.js', '350', '350ms debounce');
  must('invisible_boost.js', '#postContent', 'Circle #postContent whitelist');
  must('invisible_boost.js', '#gfbCmInput', 'Circle #gfbCmInput whitelist');
  must('invisible_boost.js', '#addonQuoteInput', 'Circle #addonQuoteInput whitelist');
  must('invisible_boost.js', '#cbAiDesc', 'Circle #cbAiDesc whitelist');
  must('invisible_boost.js', '#cbPosterSubtitle', 'Circle #cbPosterSubtitle whitelist');
  must('invisible_boost.js', '#dmInput', 'Circle #dmInput whitelist');
  must('invisible_boost.js', 'try', 'try/catch guard');
  must('invisible_boost.js', 'catch', 'try/catch guard');

  // Zero DOM/CSS mutation and zero database/auth surface.
  for (const needle of [
    'createElement', 'appendChild', 'insertBefore', 'removeChild', 'replaceChild',
    'innerHTML', 'outerHTML', 'document.write', 'textContent =', '.style',
    'setAttribute(\'style', 'setAttribute("style"', 'supabase', '.insert(', '.update(',
    '.upsert(', '.delete(', '.from(', 'alert(', 'prompt(', 'confirm(', 'fetch(',
    'XMLHttpRequest', 'navigator.share', 'signInWithOAuth', 'signInWithPassword'
  ]) {
    mustNot('invisible_boost.js', needle, 'no forbidden API: ' + needle);
  }

  // Every post that loads guide_feedback.js must load the plugin (posts are ../).
  const postsDir = path.join(ROOT, 'posts');
  const posts = fs.readdirSync(postsDir).filter((f) => f.endsWith('.html'));
  let checked = 0;
  for (const f of posts) {
    const html = fs.readFileSync(path.join(postsDir, f), 'utf8');
    if (!html.includes('guide_feedback.js')) continue;
    checked++;
    if (!html.includes('../invisible_boost.js?v=' + VERSION)) {
      bad('post loads plugin: ' + f, 'missing ../invisible_boost.js?v=' + VERSION);
    }
  }
  if (checked < 10) bad('post coverage', 'only ' + checked + ' posts with guide_feedback.js');
  else ok('all ' + checked + ' guide_feedback posts load the plugin');

  // Host success-dispatch contracts.
  must('guide_feedback.js', "cb:draft:cleared", 'comment submit dispatches success-clear event');
  must('circleboard_v2.js', "cb:draft:cleared", 'AI publish dispatches success-clear event');
  must('addon.js', "cb:draft:cleared", 'creator quote save dispatches success-clear event');
  must('share_poster.js', "cb:draft:cleared", 'poster download dispatches success-clear event');
  must('index.html', "cb:draft:cleared", 'post submit dispatches success-clear event');
  must('index.html', "cb:draft:cleared", 'DM send dispatches success-clear event');
  mustNot('index.html', 'input.value = \'\';\n    await sbClient', 'old clear-before-insert pattern removed');

  // No old version / duplicate script tags.
  mustNot('index.html', 'invisible_boost.js?v=20261229_1', 'old plugin version absent');
  mustNot('index.html', 'invisible_boost.js?v=20261228_1', 'old plugin version absent');

  // CI must know the new plugin and version.
  for (const wf of ['.github/workflows/ci_guard.yml', '.github/workflows/ci_and_seo_patrol.yml']) {
    if (!fs.existsSync(path.join(ROOT, wf))) {
      bad('workflow exists: ' + wf, '');
      continue;
    }
    const y = read(wf);
    if (!y.includes('invisible_boost.js')) bad('workflow allowlists plugin: ' + wf, '');
    else ok('workflow allowlists plugin: ' + wf);
    if (!y.includes('invisible_boost.js?v=' + VERSION)) bad('workflow pins plugin version: ' + wf, '');
    else ok('workflow pins plugin version: ' + wf);
  }

  if (failures.length) {
    console.error('\n❌ ' + failures.length + ' invisible_boost static check(s) failed');
    process.exit(1);
  }
  console.log('\n✅ invisible_boost static guard passed (Circle Board, v' + VERSION + ')');
}

main();