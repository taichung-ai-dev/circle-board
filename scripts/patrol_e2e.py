#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Circle_Board YouTube 去重 / MEDIA_SHARE 6-check patrol。

本腳本用本機 HTTP server + Playwright 載入 index.html，以 stub Supabase
（fixture posts / session）驗證：
1. node --check（circleboard_v2.js + index 內嵌 script）
2. 靜態契約（parser / MEDIA_SHARE / P1 / X4 不含）
3. 390×844：YouTube 縮圖去重 + 獨立配圖保留
4. 430×932：MEDIA_SHARE shorts/live/embed 乾淨
5. 360×800：MEDIA_SHARE 乾淨 + 揪團獨立圖 + P1 發文 payload
6. 1440×900：桌面全類別/去重/無 AI 誤觸

執行：python3 scripts/patrol_e2e.py
"""
import http.server, json, os, pathlib, re, socketserver, subprocess, sys, tempfile, threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[1]  # scripts/patrol_e2e.py -> Circle_Board/
RESULTS = []

def check(name, ok, detail=""):
    RESULTS.append((name, bool(ok), detail))
    print(("  ✅ " if ok else "  ❌ ") + name + ((" — " + detail) if detail else ""))

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)
    def log_message(self, *args):
        pass

def start_server():
    srv = socketserver.TCPServer(("127.0.0.1", 0), Handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, srv.server_address[1]

VID = "abcdefghijk"
FIXTURE = [
    {
        "id": "p_yt_dupe", "author_id": "u1", "author_name": "測試",
        "country_code": "TW", "region_city": "台中市", "circle_code": "TECH_AI",
        "post_type": "AI_SHOWCASE", "title": "YouTube 縮圖重複測試",
        "content": "看這支 https://www.youtube.com/watch?v=" + VID,
        "image_url": "https://i.ytimg.com/vi/" + VID + "/hqdefault.jpg",
        "image_urls": ["https://i.ytimg.com/vi/" + VID + "/hqdefault.jpg"],
        "external_url": "https://www.youtube.com/watch?v=" + VID,
        "tool_name": "Test", "price": None, "upvotes": 1, "downvote_flags": 0,
        "is_hidden": False, "is_pinned_official": False, "is_pinned_paid": False,
        "pin_expires_at": None, "created_at": "2026-12-31T10:00:00Z",
        "domain_id": None, "tool_name": "Test", "lang_code": "zh-TW",
        "prompt_text": "", "region": "台中", "reports": 0, "is_folded": False,
        "city_code": "taichung",
    },
    {
        "id": "p_independent", "author_id": "u2", "author_name": "測試2",
        "country_code": "TW", "region_city": "台中市", "circle_code": "TECH_AI",
        "post_type": "AI_SHOWCASE", "title": "獨立配圖 + YouTube 外部",
        "content": "獨立配圖；外部影片 https://youtu.be/" + VID + "?si=x",
        "image_url": "https://example.com/independent.jpg",
        "image_urls": ["https://example.com/independent.jpg", "https://i.ytimg.com/vi/" + VID + "/hqdefault.jpg"],
        "external_url": "https://youtu.be/" + VID + "?si=x",
        "tool_name": "Test", "price": None, "upvotes": 2, "downvote_flags": 0,
        "is_hidden": False, "is_pinned_official": False, "is_pinned_paid": False,
        "pin_expires_at": None, "created_at": "2026-12-31T09:00:00Z",
        "domain_id": None, "tool_name": "Test", "lang_code": "zh-TW",
        "prompt_text": "", "region": "台中", "reports": 0, "is_folded": False,
        "city_code": "taichung",
    },
    {
        "id": "p_media_short", "author_id": "u3", "author_name": "測試3",
        "country_code": "TW", "region_city": "台中市", "circle_code": "TECH_AI",
        "post_type": "MEDIA_SHARE", "title": "MEDIA_SHARE Shorts",
        "content": "聽這首 https://music.youtube.com/shorts/" + VID,
        "image_url": "https://i.ytimg.com/vi/" + VID + "/hqdefault.jpg",
        "image_urls": ["https://i.ytimg.com/vi/" + VID + "/hqdefault.jpg"],
        "external_url": "https://music.youtube.com/shorts/" + VID,
        "tool_name": None, "price": None, "upvotes": 3, "downvote_flags": 0,
        "is_hidden": False, "is_pinned_official": False, "is_pinned_paid": False,
        "pin_expires_at": None, "created_at": "2026-12-31T08:00:00Z",
        "domain_id": None, "tool_name": None, "lang_code": "zh-TW",
        "prompt_text": "", "region": "台中", "reports": 0, "is_folded": False,
        "city_code": "taichung",
    },
    {
        "id": "p_media_live", "author_id": "u4", "author_name": "測試4",
        "country_code": "TW", "region_city": "台中市", "circle_code": "TECH_AI",
        "post_type": "MEDIA_SHARE", "title": "MEDIA_SHARE Live",
        "content": "直播 https://www.youtube.com/live/" + VID,
        "image_url": None, "image_urls": [], "external_url": "https://www.youtube.com/live/" + VID,
        "tool_name": None, "price": None, "upvotes": 4, "downvote_flags": 0,
        "is_hidden": False, "is_pinned_official": False, "is_pinned_paid": False,
        "pin_expires_at": None, "created_at": "2026-12-31T07:00:00Z",
        "domain_id": None, "tool_name": None, "lang_code": "zh-TW",
        "prompt_text": "", "region": "台中", "reports": 0, "is_folded": False,
        "city_code": "taichung",
    },
    {
        "id": "p_media_embed", "author_id": "u5", "author_name": "測試5",
        "country_code": "TW", "region_city": "台中市", "circle_code": "TECH_AI",
        "post_type": "MEDIA_SHARE", "title": "MEDIA_SHARE embed",
        "content": "嵌入 https://www.youtube-nocookie.com/embed/" + VID,
        "image_url": "https://i.ytimg.com/vi/" + VID + "/hqdefault.jpg",
        "image_urls": ["https://i.ytimg.com/vi/" + VID + "/hqdefault.jpg"],
        "external_url": "https://www.youtube-nocookie.com/embed/" + VID,
        "tool_name": None, "price": None, "upvotes": 5, "downvote_flags": 0,
        "is_hidden": False, "is_pinned_official": False, "is_pinned_paid": False,
        "pin_expires_at": None, "created_at": "2026-12-31T06:00:00Z",
        "domain_id": None, "tool_name": None, "lang_code": "zh-TW",
        "prompt_text": "", "region": "台中", "reports": 0, "is_folded": False,
        "city_code": "taichung",
    },
    {
        "id": "p_meetup", "author_id": "u6", "author_name": "測試6",
        "country_code": "TW", "region_city": "台中市", "circle_code": "TECH_AI",
        "post_type": "MEETUP", "title": "揪團無影片",
        "content": "今天 14:00 台中中港公園，目前 1/4 人",
        "image_url": "https://example.com/meetup.jpg",
        "image_urls": ["https://example.com/meetup.jpg"], "external_url": None,
        "tool_name": None, "price": None, "upvotes": 6, "downvote_flags": 0,
        "is_hidden": False, "is_pinned_official": False, "is_pinned_paid": False,
        "pin_expires_at": None, "created_at": "2026-12-31T05:00:00Z",
        "domain_id": None, "tool_name": None, "lang_code": "zh-TW",
        "prompt_text": "", "region": "台中", "reports": 0, "is_folded": False,
        "city_code": "taichung",
    },
]

POSTED = []

def route_supabase(route):
    def handler(route_, request):
        url = request.url
        if request.method == "POST" and "/rest/v1/forum_posts" in url:
            raw = request.post_data
            payload = json.loads(raw) if isinstance(raw, str) else (raw or {})
            POSTED.append(payload)
            route_.fulfill(status=201, content_type="application/json", body=json.dumps([payload]))
            return
        if "/auth/v1/" in url:
            session = {"access_token": "test-token", "token_type": "bearer", "expires_in": 3600,
                       "user": {"id": "u-test", "email": "test@example.com", "user_metadata": {}}}
            route_.fulfill(status=200, content_type="application/json",
                           body=json.dumps({"data": {"session": session}, "error": None, "status": 200, "statusText": "OK"}))
        elif "/rest/v1/forum_posts" in url:
            route_.fulfill(status=200, content_type="application/json", body=json.dumps(FIXTURE))
        elif "/rest/v1/site_ads" in url:
            route_.fulfill(status=200, content_type="application/json", body=json.dumps([]))
        elif "/rest/v1/users_profile" in url:
            route_.fulfill(status=200, content_type="application/json", body=json.dumps([]))
        else:
            route_.fulfill(status=200, content_type="application/json", body=json.dumps([]))
    route.route("**/rest/v1/**", handler)
    route.route("**/auth/v1/**", handler)

def collect(page):
    return page.evaluate("""() => {
      const cards = Array.from(document.querySelectorAll('#postList .card'));
      const byId = {};
      for (const c of cards) {
        const id = (c.id || '').replace(/^post-/, '');
        const ytImgs = Array.from(c.querySelectorAll('.gal-slide img'))
          .filter(i => /i\\.ytimg\\.com\\/vi\\/[A-Za-z0-9_-]{11}\\//.test(i.src))
          .map(i => i.src);
        byId[id] = {
          title: (c.querySelector('h3') || {}).textContent || '',
          yt: !!c.querySelector('.yt-preview'),
          ytVids: Array.from(c.querySelectorAll('.yt-preview')).map(e => e.getAttribute('data-yt-vid')),
          ytImgs,
          galNums: Array.from(c.querySelectorAll('.gal-num')).map(e => e.textContent),
          galImgs: Array.from(c.querySelectorAll('.gal-slide img')).map(i => i.src),
          aiBlock: !!c.querySelector('.cb4-ai'),
          promptText: (c.textContent || '').includes('一鍵複製提示詞'),
          mediaChip: (c.textContent || '').includes('🎬 音樂與影片'),
          mediaClass: c.className.includes('cb-t-media'),
        };
      }
      return {cards, byId, errors: window.__errors || []};
    }""")

def main():
    srv, port = start_server()
    base = f"http://127.0.0.1:{port}"
    try:
        # 1) 語法：circleboard_v2.js + index.html 內嵌 script
        syntax_ok = subprocess.run(["node", "--check", str(ROOT / "circleboard_v2.js")], capture_output=True, text=True).returncode == 0
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        inline_scripts = re.findall(r"<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>", html, flags=re.S | re.I)
        tmp = pathlib.Path(tempfile.mkdtemp(prefix="cb_inline_"))
        bad = []
        for i, s in enumerate(inline_scripts):
            if "application/ld+json" in s[:200] or s.strip().startswith("{@") or s.strip().startswith('{"@context"'): continue
            f = tmp / f"inline_{i}.js"
            f.write_text(s, encoding="utf-8")
            r = subprocess.run(["node", "--check", str(f)], capture_output=True, text=True)
            if r.returncode != 0: bad.append((i, r.stderr[:300]))
        check("1 node --check：circleboard_v2.js + index 內嵌 script", syntax_ok and not bad, f"inline={len(inline_scripts)} bad={len(bad)}")

        # 2) 靜態契約
        idx = (ROOT / "index.html").read_text(encoding="utf-8")
        v2 = (ROOT / "circleboard_v2.js").read_text(encoding="utf-8")
        x4 = re.search(r"var X4 = \{[^}]*\}", v2, re.S)
        x4s = x4.group(0) if x4 else ""
        static_ok = all(s in idx for s in ["function isYouTubeThumb", "MEDIA_SHARE", "cbParseYouTubeId", "music.youtube.com", "youtube-nocookie.com", "embed|shorts|live"])
        static_ok = static_ok and all(s in v2 for s in [
            "function parseYouTubeId", "MEDIA_SHARE", "COMPOSE_PILL_TYPES",
            "RELAY_TYPES", "var isMedia = (ty === 'AI_SHOWCASE' || ty === 'TOOL_TEST' || ty === 'MEDIA_SHARE')",
            ".card.cb-t-media", ".chip-media", "MEDIA_SHARE: {"
        ])
        static_ok = static_ok and ("MEDIA_SHARE" not in x4s)
        static_ok = static_ok and ("if (ytId) imageUrl = 'https://i.ytimg.com/vi/'" not in idx)
        static_ok = static_ok and ("if(id && !img.value.trim())" not in v2)
        check("2 靜態契約：parser / MEDIA_SHARE / P1 / X4 不含", static_ok, f"x4={x4s[:120]}")

        # 3-6) 四視口
        viewports = [(390, 844), (430, 932), (360, 800), (1440, 900)]
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            for idxv, (w, h) in enumerate(viewports, start=3):
                ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=1)
                page = ctx.new_page()
                errors = []
                page.on("pageerror", lambda e, errors=errors: errors.append(str(e)))
                route_supabase(page.context)
                page.goto(base + "/", wait_until="load", timeout=60000)
                page.wait_for_selector("#postList .card", timeout=30000)
                page.wait_for_timeout(800)
                # 注入 Supabase session（localStorage）並重載，讓 initAuth 建立 logged-in view
                page.evaluate("""() => {
                  const session = {access_token: 'test-token', refresh_token: 'test-refresh',
                    expires_at: Math.floor(Date.now()/1000) + 3600,
                    user: {id: 'u-test', email: 'test@example.com', user_metadata: {}, aud: 'authenticated', role: 'authenticated'}};
                  const raw = JSON.stringify(session);
                  localStorage.setItem('sb-kvicwvqjrfygnvqrzhah-auth-token', raw);
                  localStorage.setItem('sb-kvicwvqjrfygnvqrzhah-auth-token-code-verifier', raw);
                }""")
                page.reload(wait_until="load", timeout=60000)
                page.wait_for_selector("#postList .card", timeout=30000)
                page.wait_for_timeout(1200)
                data = collect(page)
                by = data["byId"]
                if idxv == 3:
                    ok = (by.get("p_yt_dupe", {}).get("yt") is True
                          and len(by.get("p_yt_dupe", {}).get("ytImgs", [])) == 0
                          and by.get("p_independent", {}).get("yt") is True
                          and len(by.get("p_independent", {}).get("ytImgs", [])) == 0
                          and any("independent.jpg" in u for u in by.get("p_independent", {}).get("galImgs", []))
                          and not errors)
                    check(f"3 {w}×{h}：YouTube 縮圖去重 + 獨立配圖保留", ok, json.dumps({k: by.get(k, {}).get("ytImgs") for k in ["p_yt_dupe", "p_independent"]}, ensure_ascii=False)[:400] + f" errors={errors[:1]}")
                elif idxv == 4:
                    # parser URL matrix：watch / youtu.be / shorts / live / embed / m. / music. / nocookie
                    matrix = [
                        "https://www.youtube.com/watch?v=" + VID,
                        "https://youtu.be/" + VID + "?si=x",
                        "https://www.youtube.com/shorts/" + VID,
                        "https://www.youtube.com/live/" + VID,
                        "https://www.youtube.com/embed/" + VID,
                        "https://m.youtube.com/watch?v=" + VID,
                        "https://music.youtube.com/watch?v=" + VID,
                        "https://music.youtube.com/shorts/" + VID,
                        "https://www.youtube-nocookie.com/embed/" + VID,
                    ]
                    ids = page.evaluate("urls => urls.map(u => window.cbParseYouTubeId(u))", matrix)
                    parser_ok = len(ids) == 9 and all(x == VID for x in ids)
                    ok = (parser_ok
                          and by.get("p_media_short", {}).get("yt") is True
                          and by.get("p_media_live", {}).get("yt") is True
                          and by.get("p_media_embed", {}).get("yt") is True
                          and len(by.get("p_media_short", {}).get("ytImgs", [])) == 0
                          and not by.get("p_media_short", {}).get("aiBlock")
                          and not by.get("p_media_short", {}).get("promptText")
                          and not errors)
                    check(f"4 {w}×{h}：parser 9 型 / MEDIA_SHARE 無 AI 提示詞", ok, f"ids_ok={parser_ok} ids={ids} media_yt={[by.get(k, {}).get('yt') for k in ['p_media_short','p_media_live','p_media_embed']]} errors={errors[:1]}")
                elif idxv == 5:
                    # P1 發文端：YouTube 不自動填縮圖；非 YouTube 圖片 URL 才可自動抓圖
                    POSTED.clear()
                    page.evaluate("""() => {
                      const set = (id, v) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event('input', {bubbles: true})); };
                      set('postTitle', 'P1 去重測試');
                      set('postContent', '內文文字');
                      set('postImage', '');
                      set('postExternal', 'https://www.youtube.com/watch?v=abcdefghijk');
                      document.getElementById('typeSelect').value = 'MEDIA_SHARE';
                    }""")
                    page.wait_for_timeout(300)
                    yt_img = page.evaluate("document.getElementById('postImage').value")
                    page.evaluate("""() => {
                      const el = document.getElementById('postExternal');
                      el.value = 'https://example.com/foo.png';
                      el.dispatchEvent(new Event('input', {bubbles: true}));
                    }""")
                    page.wait_for_timeout(200)
                    ext_img = page.evaluate("document.getElementById('postImage').value")
                    page.evaluate("""() => {
                      const el = document.getElementById('postExternal');
                      el.value = 'https://www.youtube.com/watch?v=abcdefghijk';
                      el.dispatchEvent(new Event('input', {bubbles: true}));
                      document.getElementById('postImage').value = '';
                    }""")
                    page.wait_for_timeout(200)
                    yt_blank = page.evaluate("document.getElementById('postImage').value")
                    page.evaluate("async () => { await submitPost(); }")
                    page.wait_for_timeout(1200)
                    last = POSTED[-1] if POSTED else {}
                    ok = (len(POSTED) == 1
                          and yt_img == "" and ext_img == "https://example.com/foo.png" and yt_blank == ""
                          and last.get("image_url") in (None, "")
                          and "youtube.com" in (last.get("external_url") or ""))
                    check(f"5 {w}×{h}：MEDIA_SHARE 乾淨 + 揪團獨立圖 + P1 發文", ok,
                          f"posted={len(POSTED)} yt_img={yt_img!r} ext_img={ext_img!r} yt_blank={yt_blank!r} payload_image={last.get('image_url')!r} payload_ext={last.get('external_url')!r} errors={errors[:1]}")
                else:
                    ok = (all(by.get(k, {}).get("yt") for k in ["p_yt_dupe", "p_independent", "p_media_short", "p_media_live", "p_media_embed"])
                          and all(len(by.get(k, {}).get("ytImgs", [])) == 0 for k in ["p_yt_dupe", "p_independent", "p_media_short", "p_media_embed"])
                          and not by.get("p_meetup", {}).get("aiBlock")
                          and not errors)
                    check(f"6 {w}×{h}：桌面全類別/去重/無 AI 誤觸", ok, json.dumps({k: by.get(k, {}).get("yt") for k in ["p_yt_dupe", "p_independent", "p_media_short", "p_media_live", "p_media_embed", "p_meetup"]}, ensure_ascii=False) + f" errors={errors[:1]}")
                ctx.close()
            browser.close()
    finally:
        srv.shutdown()
    passed = sum(1 for _, ok, _ in RESULTS if ok)
    print(f"\n{passed}/{len(RESULTS)} GREEN")
    return 0 if passed == len(RESULTS) else 1

if __name__ == "__main__":
    raise SystemExit(main())
