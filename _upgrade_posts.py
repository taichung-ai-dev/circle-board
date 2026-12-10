# -*- coding: utf-8 -*-
"""
_upgrade_posts.py — 圈圈板 10 篇專欄「寬幅雜誌版型」升級（一次性、可重複執行）

1) .wrap 760px → 980px（桌面欄位完整展開）
2) p,li → 16px / line-height 1.9（內文舒展）
3) 桌面（>=1024px）解除 table.food 的 min-width，減少橫向拉桿；窄螢幕維持可橫向捲動
4) hero 下方插入「⭐ 收藏進我的口袋主控台」（data-cb-pocket，由 local_profile_hub.js 接管）
5) 引入 local_profile_hub.js（相對路徑，專欄頁在 posts/ 子目錄）
6) 第二批 3 篇補上專屬圈層色 Favicon
"""
import re, os, glob

D = r"C:\AI_Workspace\Projects\Circle_Board\posts"

# 專屬圈層色（第二批 3 篇；其餘沿用既有）
ICON_COLOR = {
    "taichung-parenting-indoor-guide": "#f43f5e",   # 珊瑚紅
    "taichung-indie-music-guide":      "#8b5cf6",   # 霓虹紫
    "taichung-cycling-night-ride-guide": "#06b6d4", # 疾風青藍
}
# 口袋按鈕主題色
POCKET_COLOR = {
    "taichung-alley-foodie-guide": "#f97316",
    "taichung-ctsp-tech-guide": "#3b82f6",
    "taichung-cycling-night-ride-guide": "#06b6d4",
    "taichung-fitness-protein-guide": "#22c55e",
    "taichung-indie-music-guide": "#8b5cf6",
    "taichung-night-owl-guide": "#6366f1",
    "taichung-parenting-indoor-guide": "#f43f5e",
    "taichung-pet-emergency-park-guide": "#f59e0b",
    "taichung-photo-spots-guide": "#a855f7",
    "taichung-study-space-guide": "#3b82f6",
}

HUB_TAG = '<script src="../local_profile_hub.js?v=20261210_1"></script>'

DESKTOP_CSS = (
    '/* ★ 2026-12-10 寬幅雜誌版型：桌面解除表格最小寬度，消除橫向拉桿；'
    '窄螢幕仍保留 min-width 以維持可橫向捲動的完整欄位。 */\n'
    '@media (min-width:1024px){table.food{min-width:0 !important;font-size:.88rem;}'
    '.tbl-wrap{overflow-x:visible;}}\n'
)

report = []
for f in sorted(glob.glob(D + r"\*.html")):
    slug = os.path.basename(f)[:-5]
    s = open(f, encoding="utf-8").read()
    orig = s
    notes = []

    # ---- 圈層名（取自 ld+json articleSection）----
    m = re.search(r'"articleSection"\s*:\s*"([^"]+)"', s)
    cname = m.group(1) if m else "台中實測指南"

    # 1) wrap 放寬
    s2 = re.sub(r"\.wrap\{max-width:\s*760px;margin:0 auto;padding:28px 18px 80px;\}",
                ".wrap{max-width:980px;margin:0 auto;padding:32px 22px 90px;}", s)
    if s2 != s:
        notes.append("wrap 760→980")
    s = s2

    # 2) 內文字級
    s2 = s.replace("p,li{font-size:.94rem;color:#d1d5db;}",
                   "p,li{font-size:16px;line-height:1.9;color:#d1d5db;}")
    if s2 != s:
        notes.append("內文 16px/1.9")
    s = s2

    # 3) 桌面解表格 min-width
    if "@media (min-width:1024px){table.food" not in s:
        s = s.replace("</style>", DESKTOP_CSS + "</style>", 1)
        notes.append("桌面表格展開")

    # 4) 口袋按鈕（插在 hero 之後、第一個 card 之前）
    if "data-cb-pocket=" not in s:
        color = POCKET_COLOR.get(slug, "#f97316")
        btn = (
            '\n  <!-- ⭐ 本機口袋收藏（local_profile_hub.js 接管，零登入、零 Supabase 名額） -->\n'
            '  <button class="cb-pocket-btn" type="button" data-cb-pocket="' + slug + '"'
            ' data-cb-cname="' + cname + '" data-cb-color="' + color + '"'
            ' data-cb-title="' + re.search(r"<title>([^<]*)</title>", s).group(1).replace('"', '&quot;') + '">'
            '⭐ 收藏進我的口袋主控台</button>\n'
        )
        s2 = re.sub(r'(<div class="hero">.*?</div>\s*</div>)(\s*)(<div class="card">)',
                    lambda mm: mm.group(1) + btn + mm.group(3), s, count=1, flags=re.S)
        if s2 != s:
            notes.append("口袋按鈕")
        s = s2
    else:
        notes.append("口袋按鈕(已存在)")

    # 5) 引入 hub 外掛
    if "local_profile_hub.js" not in s:
        s = s.replace("</body>", HUB_TAG + "\n</body>", 1)
        notes.append("引入 hub")

    # 6) 第二批 3 篇專屬 Favicon
    if slug in ICON_COLOR:
        col = ICON_COLOR[slug].lstrip("#")
        new_icon = ("<link rel=\"icon\" type=\"image/svg+xml\" href=\"data:image/svg+xml,"
                    "%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E"
                    "%3Crect width='64' height='64' rx='16' fill='%230f172a'/%3E"
                    "%3Ccircle cx='32' cy='32' r='18' fill='none' stroke='%23" + col + "' stroke-width='5'/%3E"
                    "%3Ccircle cx='32' cy='32' r='8' fill='%23" + col + "'/%3E%3C/svg%3E\">")
        s2 = re.sub(r'<link rel="icon"[^>]*>', new_icon, s, count=1)
        if s2 != s:
            notes.append("favicon #" + col)
        s = s2

    if s != orig:
        open(f, "w", encoding="utf-8", newline="").write(s)
    report.append((slug, notes, len(orig), len(s)))

print(f"{'檔名':42s} {'變化':52s} {'大小'}")
for slug, notes, a, b in report:
    print(f"{slug:42s} {'、'.join(notes):52s} {a}→{b}")
print(f"\n共 {len(report)} 篇")
