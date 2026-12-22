# -*- coding: utf-8 -*-
"""
_publish_demo_posts.py — 以創辦人本人帳號，於線上 forum_posts 發布 4 則台中在地示範帖

用途：讓創辦人打開線上首頁，就能親眼驗收「五大核心功能專屬精裝卡片」：
  QA（求助問題標頭＋精選解答入口）／MARKET（醒目價格＋面交地標）／
  AI_SHOWCASE（可複製 Prompt 咒語）／MEETUP（成團進度條 2/5＋4 步教學）

★ 不造假帳號：author_id = 創辦人本人 uid（admin_user_id），author_name 沿用其板上顯示名。
★ 內容為台中真實地標，不含不實店家資訊或價格宣稱。
用法：python _publish_demo_posts.py            （發布）
      python _publish_demo_posts.py --dry      （只列印，不寫入）
      python _publish_demo_posts.py --delete   （刪除本腳本建立的 4 則，便於重跑）
"""
import json, ssl, sys, urllib.request, urllib.error, urllib.parse

S = json.load(open(r"C:\AI_Workspace\Memory\.secrets.json", encoding="utf-8"))
URL = S["supabase_url"].strip().rstrip("/")
SRV = S["service_role_key"].strip()
FOUNDER = S["admin_user_id"].strip()
CTX = ssl.create_default_context()
DRY = "--dry" in sys.argv
DELETE = "--delete" in sys.argv

MARK = "【示範帖】"          # 便於日後辨識與清理，不影響卡片渲染


def call(method, path, body=None, extra=None):
    req = urllib.request.Request(URL + path, method=method)
    req.add_header("apikey", SRV)
    req.add_header("Authorization", "Bearer " + SRV)
    req.add_header("Content-Type", "application/json")
    for k, v in (extra or {}).items():
        req.add_header(k, v)
    data = json.dumps(body).encode() if body is not None else None
    try:
        with urllib.request.urlopen(req, data=data, timeout=45, context=CTX) as r:
            return r.status, r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8", "replace")


# ── 0) 取得創辦人在板上的顯示名（沿用，不自創） ─────────────────────────
author_name = "Midnight_Founder"   # ★ 創辦人真實帳號暱稱（2026-12-11 依指示）
st, txt = call("GET", f"/rest/v1/forum_posts?author_id=eq.{FOUNDER}&select=author_name&limit=20")
if st == 200:
    names = [r["author_name"] for r in json.loads(txt) if r.get("author_name")]
    if names:
        author_name = max(set(names), key=names.count)
print(f"創辦人 uid : {FOUNDER[:8]}…")
print(f"沿用顯示名 : {author_name!r}")

# ── 1) 四則台中在地示範帖 ───────────────────────────────────────────────
POSTS = [
    {
        "key": "QA",
        "post_type": "QA", "country_code": "TW", "lang_code": "zh-TW",
        "region": "西屯區", "circle_code": "TECH_DEV",
        "title": MARK + "中科下班後想找能安靜寫程式的咖啡廳，有推薦的嗎？",
        "content": ("場域：西屯區（中科／逢甲一帶）\n"
                    "時間：平日 19:00–22:00\n"
                    "預算：一杯 150 元以內\n"
                    "已試過：連鎖店太吵、逢甲夜市旁幾乎沒座位。\n"
                    "需求：有插座、願意讓人待到 22:00、講電話不用壓低音量。\n"
                    "有人有實際坐過的口袋名單嗎？"),
        "price": None, "tool_name": None, "external_url": None,
    },
    {
        "key": "MARKET",
        "post_type": "MARKET", "country_code": "TW", "lang_code": "zh-TW",
        "region": "北屯區", "circle_code": "FOODIE_EXPLORE",
        "title": MARK + "全新露營椅兩張，北屯崇德路面交",
        "content": ("北屯區崇德路上的星巴克門口面交（近文心崇德捷運站）。\n"
                    "兩張一起帶走優先，尺寸比較大、不方便寄送。\n"
                    "純面交、現場驗貨、銀貨兩訖。"),
        "price": "2200", "tool_name": None, "external_url": None,
    },
    {
        "key": "AI_SHOWCASE",
        "post_type": "AI_SHOWCASE", "country_code": "TW", "lang_code": "zh-TW",
        "region": "南屯區", "circle_code": "TECH_DEV",
        "title": MARK + "用 Midjourney 畫出台中夜市的雨後霓虹感",
        "content": ("提示詞: neon night market in Taichung, rain-wet asphalt reflections, "
                    "cinematic lighting, 35mm, shallow depth of field --ar 3:4\n"
                    "參數筆記: 長曝光感靠 rain-wet 與 reflections 兩個詞；加 35mm 才不會太廣角。\n"
                    "試到第三次才調出想要的雨後霓虹味，前兩版對比都拉太高。"),
        "price": None, "tool_name": "Midjourney", "external_url": None,
    },
    {
        "key": "MEETUP",
        "post_type": "MEETUP", "country_code": "TW", "lang_code": "zh-TW",
        "region": "台中市", "circle_code": "FITNESS_GYM",
        "title": MARK + "週六下午台中洲際棒球場看球，一起進場（目前 2/5 人，還差 3 人）",
        "content": ("時間：本週六 16:30 集合、17:05 開打\n"
                    "地點：台中洲際棒球場（北屯區崇德路三段 835 號）\n"
                    "目前 2/5 人，還差 3 人；門票均攤，現場再算。\n"
                    "純現場集合購票，不需先匯款。\n\n"
                    "【📖 同城拼單揪團 4 步實戰教學】\n"
                    "① 怎麼發起：點首頁上方「⚡ 同城拼單揪團」膠囊 → 寫明時間、公開集合點與目標人數（只要寫出「目前 2/5 人」系統就會自動長出進度條）→ 預設用「🎭 網站代號」保護個資。\n"
                    "② 怎麼參與：直接點下方「🙋 我要 +1 參與揪團」或在留言區喊 +1 報名，也可按「💌 私訊洽談」確認細節（嚴禁提前匯訂金）。\n"
                    "③ 怎麼更新進度：發起人隨時編輯內文更新人數（如 2/5 人 → 5/5 人），上方橙色進度條就會自動同步跳動。\n"
                    "④ 怎麼安全結案：滿團後僅限白天或人多的公開地點（捷運站、超商、球場門口）現場集合、一手交錢一手交貨；結束後發起人點貼文右上角「🗑️ 刪除」或編輯標題加上「【已成團結案】」即可收尾。"),
        "price": None, "tool_name": None, "external_url": None,
    },
]

if DELETE:
    st, txt = call("DELETE", f"/rest/v1/forum_posts?author_id=eq.{FOUNDER}&title=like.*{urllib.parse.quote(MARK)}*")
    print(f"刪除示範帖 → HTTP {st} {'' if st in (200, 204) else txt[:200]}")
    sys.exit(0)

if DRY:
    for p in POSTS:
        print(f"\n[{p['post_type']}] {p['title']}")
        print("  region:", p["region"], "| circle:", p["circle_code"],
              "| price:", p["price"], "| tool:", p["tool_name"])
    sys.exit(0)

print("\n=== 寫入 forum_posts ===")
ok = 0
for p in POSTS:
    payload = {
        "author_id": FOUNDER, "author_name": author_name,
        "country_code": p["country_code"], "lang_code": p["lang_code"],
        "region": p["region"], "domain_id": None, "circle_code": p["circle_code"],
        "post_type": p["post_type"], "title": p["title"], "content": p["content"],
        "price": p["price"], "tool_name": p["tool_name"], "external_url": p["external_url"],
        "image_url": None, "upvotes": 0, "reports": 0, "is_hidden": False,
        "is_pinned_official": False,
    }
    st, txt = call("POST", "/rest/v1/forum_posts", payload, extra={"Prefer": "return=representation"})
    okk = st in (200, 201)
    ok += okk
    pid = ""
    if okk:
        try:
            pid = (json.loads(txt) or [{}])[0].get("id", "")[:8]
        except Exception:
            pass
    print(f"  [{p['post_type']:12s}] HTTP {st} {'✅' if okk else '✗ ' + txt[:160]}  id={pid}")

print(f"\n完成：{ok}/{len(POSTS)} 則寫入成功（作者＝創辦人本人 {FOUNDER[:8]}…）")
