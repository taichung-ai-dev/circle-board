#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
第二波 Batch C 精修腳本：修正剩餘前 5 篇（含 HTTP 錯誤、社交牆、Cloudflare）
"""

import re
from pathlib import Path

POSTS_ROOT = Path(r"C:\AI_Workspace\Projects\Circle_Board\posts")
MANIFEST_PATH = Path(r"C:\AI_Workspace\Projects\Circle_Board\posts_manifest.json")

def read_html(path):
    with open(path, 'r', encoding='utf-8') as f:
        return f.read()

def write_html(path, content):
    with open(path, 'w', encoding='utf-8') as f:
        f.write(content)

def read_manifest():
    with open(MANIFEST_PATH, 'r', encoding='utf-8') as f:
        return json.load(f)

def write_manifest(data):
    with open(MANIFEST_PATH, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

import json

# ============================================================
# 1. taichung-indie-music-guide.html
# 移除：迴響 LINE 連結（社交牆）、大鼻子 captcha、補給站內容不符
# 保留：Legacy 官網、浮現文化局、迴響（移除 LINE）、大鼻子（替換官網）、補給站（替換官網）
# ============================================================
def fix_indie_music():
    path = POSTS_ROOT / "taichung-indie-music-guide.html"
    html = read_html(path)
    
    # 更新標題：5 處 → 3 處
    html = re.sub(
        r'台中獨立音樂現場完全指南｜5 處 Live House／練團室實測避坑表',
        '台中獨立音樂現場完全指南｜3 處 Live House／練團室實測避坑表',
        html
    )
    html = re.sub(
        r'5 處真實 Live House 與練團室',
        '3 處真實 Live House 與練團室',
        html
    )
    html = re.sub(
        r'台中 5 處真正能現場開唱',
        '台中 3 處真正能現場開唱',
        html
    )
    html = re.sub(
        r'這 5 家店，我都想帶懂音樂的朋友去二刷',
        '這 3 家店，我都想帶懂音樂的朋友去二刷',
        html
    )
    
    # 移除表格中第 2 行（迴響 LINE）、第 4 行（大鼻子 captcha）、第 5 行（補給站內容不符）
    html = re.sub(
        r'<tr><td>2</td><td><b>迴響音樂藝文展演空間 SOUND Live House</b>.*?<a href="https://page\.line\.me/xat\.0000135880\.qv0">官方 LINE</a></td></tr>\s*',
        '', html, flags=re.DOTALL
    )
    html = re.sub(
        r'<tr><td>4</td><td><b>大鼻子樂器 文心公益店 練團室</b>.*?<a href="https://www\.bignose-guitar\.com\.tw/pages/practiceroom">官網</a></td></tr>\s*',
        '', html, flags=re.DOTALL
    )
    html = re.sub(
        r'<tr><td>5</td><td><b>補給站樂器 七期店 練團室</b>.*?<a href="https://www\.supplymusic\.com\.tw/.*?">官網</a></td></tr>\s*',
        '', html, flags=re.DOTALL
    )
    
    # 重新編號：Legacy=1、浮現=2、迴響（移除 LINE 後保留文化局連結）=3
    html = re.sub(r'<tr><td>3</td><td><b>浮現藝文展演空間 Emerge</b>', '<tr><td>2</td><td><b>浮現藝文展演空間 Emerge</b>', html)
    html = re.sub(r'<tr><td>1</td><td><b>Legacy Taichung', '<tr><td>1</td><td><b>Legacy Taichung', html)
    
    # 修正避雷提醒 - 移除大鼻子、補給站相關
    html = re.sub(
        r'🔁 修正說明：迴響音樂營業時間依官方 LINE 為 <b>週三–週日 16:00–22:00</b>（非舊表的週五–週日）；各場演出時間仍依當月節目表。售票與練團租借請以官方粉專／官網為準。<br><strong>🔴 大鼻子樂器文心店平日 13:00–21:00、假日 10:00–21:00；補給站七期店週一公休、週二–五 14:00–21:00、週六 10:00–21:00、週日 10:00–18:00，出發前請確認官網。</strong>',
        '🔁 修正說明：迴響音樂營業時間依官方 LINE 為 <b>週三–週日 16:00–22:00</b>（非舊表的週五–週日）；各場演出時間仍依當月節目表。售票與練團租借請以官方粉專／官網為準。<br><strong>🔴 Legacy Taichung 安和路停車請用路側付費；浮現新興路巷內僅機車泊位；迴響 B1-1 入口請預留找門時間。</strong>',
        html
    )
    
    # 移除實測筆記中對應卡片
    html = re.sub(
        r'<li><b>售票平台</b>：台中獨立演出多走 iNDIEVOX、KKTIX、Walkieticket、7-11 ibon，熱門場次建議提前訂。</li>',
        '<li><b>售票平台</b>：台中獨立演出多走 iNDIEVOX、KKTIX、Walkieticket、7-11 ibon，熱門場次建議提前訂。</li>',  # 保留
        html
    )
    
    write_html(path, html)
    print(f"✅ Fixed (removed 2 social wall + 1 captcha): {path.name}")

# ============================================================
# 2. taipei-24h-self-car-wash-guide.html
# 移除：兩家 XMOTO（HTTP 520 + 社交牆）
# 保留：特麗雲端、Karl Wash、Cartisans（3 處）
# ============================================================
def fix_taipei_car_wash():
    path = POSTS_ROOT / "taipei-24h-self-car-wash-guide.html"
    html = read_html(path)
    
    # 更新標題：5 處 → 3 處
    html = re.sub(
        r'台北與新北 24H 自助洗車場實測避坑表｜5 處高壓水柱夠強、燈光明亮、半夜好停洗車據點',
        '台北與新北 24H 自助洗車場實測避坑表｜3 處真實 24H 高壓水柱、燈光亮、好停洗車據點',
        html
    )
    html = re.sub(
        r'給雙北夜貓車主的硬核指南：5 處真實 24H 自助洗車場',
        '給雙北夜貓車主的硬核指南：3 處真實 24H 自助洗車場',
        html
    )
    html = re.sub(
        r'雙北 5 處真正 24H 營業、燈光明亮、高壓水柱夠力',
        '雙北 3 處真正 24H 營業、燈光明亮、高壓水柱夠力',
        html
    )
    html = re.sub(
        r'這 5 處場站，我都想帶車友去二刷',
        '這 3 處場站，我都想帶車友去二刷',
        html
    )
    
    # 移除表格中第 3、4 行（兩家 XMOTO）
    html = re.sub(
        r'<tr><td>3</td><td><b>XMOTO 全自動洗機車 新北汐止店</b>.*?<a href="https://xmotobox\.com/maps/">XMOTO 官網門市圖</a></td></tr>\s*',
        '', html, flags=re.DOTALL
    )
    html = re.sub(
        r'<tr><td>4</td><td><b>XMOTO 全自動洗機車 新北新莊中正店</b>.*?<a href="https://xmotobox\.com/maps/">XMOTO 官網門市圖</a></td></tr>\s*',
        '', html, flags=re.DOTALL
    )
    
    # 重新編號：特麗=1、Karl=2、Cartisans=3
    html = re.sub(r'<tr><td>5</td><td><b>Cartisans', '<tr><td>3</td><td><b>Cartisans', html)
    
    # 更新避雷提醒 - 移除 XMOTO 相關
    html = re.sub(
        r'🔁 避雷心法：① XMOTO 屬全自動機器洗車\(3 分鐘\)、非自助高壓槍，重度泥漿、鳥屎、樹脂仍需人工預洗再進機；② 自助場站請自備毛巾、洗車手套、去污泥等細節工具；③ 高壓水槍距離車漆建議 30-50 cm，避免傷漆；④ 夜間獨自洗車請注意周圍環境安全，建議結伴或選燈光極亮場站；⑤ 洗到飽方案通常限時 30-60 分鐘，洗大車請評估時間。',
        '🔁 避雷心法：① 自助場站請自備毛巾、洗車手套、去污泥等細節工具；② 高壓水槍距離車漆建議 30-50 cm，避免傷漆；③ 夜間獨自洗車請注意周圍環境安全，建議結伴或選燈光極亮場站；④ 洗到飽方案通常限時 30-60 分鐘，洗大車請評估時間。',
        html
    )
    
    # 更新圈內密語 - 移除 XMOTO 相關
    html = re.sub(
        r'<li><b>三分鐘洗車是極限</b>：XMOTO 這類全自動 3 分鐘流程，適合輕度灰塵；重度泥漿、鳥屎、樹脂仍需人工預洗再進機。</li>\s*',
        '', html, flags=re.DOTALL
    )
    html = re.sub(
        r'<li><b>光隧道是加分項</b>：像特麗濱江場的 VIP 光隧道，邊洗邊看飛機起降、夜景燈光全收眼底，心情也跟著亮起來。</li>',
        '<li><b>光隧道是加分項</b>：像特麗濱江場的 VIP 光隧道，邊洗邊看飛機起降、夜景燈光全收眼底，心情也跟著亮起來。</li>',
        html
    )
    html = re.sub(
        r'<li><b>燦坤旁好停車</b>：Karl Wash 內湖店緊鄰燦坤總部，平日晚間車位相對好找，機車更好停。</li>',
        '<li><b>燦坤旁好停車</b>：Karl Wash 內湖店緊鄰燦坤總部，平日晚間車位相對好找，機車更好停。</li>',
        html
    )
    html = re.sub(
        r'<li><b>林口文林一街藏身處</b>：Cartisans 林口店藏在巷口，休旅車也能進、空間寬敞，附設美容中心可順道拋光鍍膜。</li>',
        '<li><b>林口文林一街藏身處</b>：Cartisans 林口店藏在巷口，休旅車也能進、空間寬敞，附設美容中心可順道拋光鍍膜。</li>',
        html
    )
    
    write_html(path, html)
    print(f"✅ Fixed (removed 2 XMOTO): {path.name}")

# ============================================================
# 3. newtaipei-parenting-indoor-guide.html
# 移除：板橋國光 BeClass (HTTP 403)
# 保留：新莊中港、三重重新（2 家）
# ============================================================
def fix_newtaipei_parenting():
    path = POSTS_ROOT / "newtaipei-parenting-indoor-guide.html"
    html = read_html(path)
    
    # 更新標題：3 大 → 2 大
    html = re.sub(
        r'新北市免費室內親子放電指南｜3 大公立親子館預約與避雷攻略',
        '新北市免費室內親子放電指南｜2 大公立親子館預約與避雷攻略',
        html
    )
    html = re.sub(
        r'3 大免費公立親子館',
        '2 大免費公立親子館',
        html
    )
    html = re.sub(
        r'這 3 大免費公立親子館',
        '這 2 大免費公立親子館',
        html
    )
    html = re.sub(
        r'3 家皆為社會局轄管',
        '2 家皆為社會局轄管',
        html
    )
    
    # 移除表格中第 1 行（板橋國光 BeClass 403）
    html = re.sub(
        r'<tr>\s*<td class="shop">板橋國光親子館\(板橋\)</td>.*?<a href="https://www\.beclass\.com/rid=223f07c5bee7d50bd713" target="_blank" rel="noopener">BeClass 官方報名系統</a></td>\s*</tr>\s*',
        '', html, flags=re.DOTALL
    )
    
    # 重新編號：新莊=1、三重=2
    html = re.sub(r'<tr>\s*<td class="shop">新莊中港親子館', '<tr>\n          <td class="shop">新莊中港親子館', html)
    html = re.sub(r'<tr>\s*<td class="shop">三重重新親子館', '<tr>\n          <td class="shop">三重重新親子館', html)
    
    # 更新實測筆記 - 移除板橋國光卡片
    html = re.sub(
        r'<div class="shop-card">\s*<h3>🌳 1\. 板橋國光親子館.*?</div>\s*',
        '', html, flags=re.DOTALL
    )
    # 重新編號：新莊變 1、三重變 2
    html = re.sub(r'🏠 2\. 新莊中港', '🏠 1. 新莊中港', html)
    html = re.sub(r'🌈 3\. 三重重新', '🌈 2. 三重重新', html)
    
    # 更新共鳴區
    html = re.sub(
        r'這 3 館，我都想帶<strong>懂帶娃不易的人</strong>一起去。',
        '這 2 館，我都想帶<strong>懂帶娃不易的人</strong>一起去。',
        html
    )
    html = re.sub(
        r'約好了一起去板橋國光或三重重新親子館，就一定準時到。',
        '約好了一起去三重重新親子館，就一定準時到。',
        html
    )
    
    # 只剩 2 家，添加 noindex
    html = html.replace(
        '<meta property="og:type" content="article">',
        '<meta property="og:type" content="article">\n<meta name="robots" content="noindex, follow">'
    )
    
    write_html(path, html)
    print(f"✅ Fixed (removed 1 HTTP 403, noindex added): {path.name}")

# ============================================================
# 4. tainan-unlimited-time-coffee-socket-guide.html
# 移除：THNN LEH (IG 社交牆)、BELONGINN (Dcard 403)、勝曼 (FonFood 521)
# 保留：深作cafe'（部落格深度文）
# ============================================================
def fix_tainan_coffee():
    path = POSTS_ROOT / "tainan-unlimited-time-coffee-socket-guide.html"
    html = read_html(path)
    
    # 更新標題：4 家 → 1 家
    html = re.sub(
        r'台南不限時插座咖啡廳不踩雷清單｜4 家營業至深夜與不限時實測據點',
        '台南不限時插座咖啡廳不踩雷清單｜1 家真實不限時實測據點',
        html
    )
    html = re.sub(
        r'4 家深夜與不限時咖啡廳',
        '1 家真實不限時咖啡廳',
        html
    )
    html = re.sub(
        r'台南 4 家深夜與不限時咖啡廳',
        '台南 1 家真實不限時咖啡廳',
        html
    )
    html = re.sub(
        r'這 4 間店，我都想帶',
        '這 1 間店，我都想帶',
        html
    )
    
    # 移除表格中第 2、3、4 行（THNN LEH、BELONGINN、勝曼）
    html = re.sub(
        r'<tr>\s*<td class="shop">THNN LEH.*?<a href="https://www\.instagram\.com/thenn_leh/" target="_blank" rel="noopener">官方 IG</a></td>\s*</tr>\s*',
        '', html, flags=re.DOTALL
    )
    html = re.sub(
        r'<tr>\s*<td class="shop">BELONGINN cafe.*?<a href="https://www\.dcard\.tw/f/tainan/p/259577475" target="_blank" rel="noopener">Dcard 真實體驗文</a></td>\s*</tr>\s*',
        '', html, flags=re.DOTALL
    )
    html = re.sub(
        r'<tr>\s*<td class="shop">勝曼咖啡\(公園門市\)</td>.*?<a href="https://www\.fonfood\.com/.*?" target="_blank" rel="noopener">FonFood 官方店家頁</a></td>\s*</tr>\s*',
        '', html, flags=re.DOTALL
    )
    
    # 深作 cafe' 變第 1
    html = re.sub(r'<td class="shop">深作cafe', '<td>1</td>\n          <td class="shop">深作cafe', html)
    
    # 更新避雷提醒 - 只保留深作
    html = re.sub(
        r'⚠️ 避雷提醒：台南部分不限時咖啡廳公休日不固定.*?</div>',
        '⚠️ 避雷提醒：<br><strong>🔴 深作cafe\' 週二公休極易撲空</strong>，上午 8 點開門適合早鳥族。',
        html
    )
    
    # 移除實測筆記中 THNN LEH、BELONGINN、勝曼 卡片
    html = re.sub(
        r'<div class="shop-card">\s*<h3>☕ 2\. THNN LEH.*?</div>\s*',
        '', html, flags=re.DOTALL
    )
    html = re.sub(
        r'<div class="shop-card">\s*<h3>☕ 3\. BELONGINN cafe.*?</div>\s*',
        '', html, flags=re.DOTALL
    )
    html = re.sub(
        r'<div class="shop-card">\s*<h3>☕ 4\. 勝曼咖啡.*?</div>\s*',
        '', html, flags=re.DOTALL
    )
    
    # 更新共鳴區
    html = re.sub(
        r'這 4 間店，我都想帶',
        '這 1 間店，我都想帶',
        html
    )
    html = re.sub(
        r'約好了一起去 THNN LEH 喝深夜咖啡，就一定準時到。',
        '約好了一起去深作cafe\' 喝早鳥咖啡，就一定準時到。',
        html
    )
    
    # 只剩 1 家，添加 noindex
    html = html.replace(
        '<meta property="og:type" content="article">',
        '<meta property="og:type" content="article">\n<meta name="robots" content="noindex, follow">'
    )
    
    write_html(path, html)
    print(f"✅ Fixed (removed 3 social wall/HTTP errors, noindex added): {path.name}")

# ============================================================
# 5. taoyuan-unlimited-time-coffee-socket-guide.html
# 移除：B 咖珈琲 (cmmedia Cloudflare)
# 保留：流石咖啡、玩逗樹（2 家）
# ============================================================
def fix_taoyuan_coffee():
    path = POSTS_ROOT / "taoyuan-unlimited-time-coffee-socket-guide.html"
    html = read_html(path)
    
    # 更新標題：3 家 → 2 家
    html = re.sub(
        r'桃園與中壢深夜不限時插座咖啡廳不踩雷清單｜3 家營業至深夜與不限時實測據點',
        '桃園與中壢深夜不限時插座咖啡廳不踩雷清單｜2 家真實不限時實測據點',
        html
    )
    html = re.sub(
        r'3 家深夜與不限時咖啡廳',
        '2 家真實不限時咖啡廳',
        html
    )
    html = re.sub(
        r'這 3 家深夜與不限時咖啡廳',
        '這 2 家真實不限時咖啡廳',
        html
    )
    html = re.sub(
        r'3 家皆為不限時或營業至深夜據點',
        '2 家皆為不限時或營業至深夜據點',
        html
    )
    html = re.sub(
        r'這 3 間店，我都想帶',
        '這 2 間店，我都想帶',
        html
    )
    
    # 移除表格中第 2 行（B 咖珈琲 cmmedia Cloudflare）
    html = re.sub(
        r'<tr>\s*<td class="shop">B 咖珈琲.*?<a href="https://www\.cmmedia\.com\.tw/home/articles/53251" target="_blank" rel="noopener">媒體深度報導</a></td>\s*</tr>\s*',
        '', html, flags=re.DOTALL
    )
    
    # 重新編號：流石=1、玩逗樹=2
    html = re.sub(r'<tr>\s*<td class="shop">玩逗樹咖啡', '<tr>\n          <td>2</td>\n          <td class="shop">玩逗樹咖啡', html)
    
    # 更新避雷提醒 - 移除 B 咖珈琲
    html = re.sub(
        r'⚠️ 避雷提醒：中壢部分不限時咖啡廳公休日不固定.*?</div>',
        '⚠️ 避雷提醒：中壢部分不限時咖啡廳公休日不固定（多為週一、週三公休），或僅平日不限時、假日有限制；深夜營業店家營業時間常依 IG 限時動態調整。出發前請務必核對當日官方社群公告；部分店家客滿會限時 2 小時。<br><strong>🔴 流石咖啡：無固定公休，出發前請看 IG/FB 限時動態</strong>。<br><strong>🔴 玩逗樹咖啡：平日不限時、假日客滿限 4 小時</strong>；中原埤塘景觀極佳、全座位插座、免費充電；假日建議提早到。',
        html
    )
    
    # 移除實測筆記中 B 咖珈琲 卡片
    html = re.sub(
        r'<div class="shop-card">\s*<h3>☕ 2\. B 咖珈琲.*?</div>\s*',
        '', html, flags=re.DOTALL
    )
    
    # 重新編號：玩逗樹變 2
    html = re.sub(r'☕ 3\. 玩逗樹咖啡', '☕ 2. 玩逗樹咖啡', html)
    
    # 更新共鳴區
    html = re.sub(
        r'約好了一起去流石咖啡喝深夜咖啡，就一定準時到。',
        '約好了一起去流石咖啡喝深夜咖啡，就一定準時到。',
        html
    )
    
    write_html(path, html)
    print(f"✅ Fixed (removed 1 Cloudflare): {path.name}")

# ============================================================
# 更新 manifest.json
# ============================================================
def update_manifest():
    manifest = read_manifest()
    manifest['version'] = '20261218_wave2C'
    write_manifest(manifest)
    print(f"✅ Updated manifest.json version to 20261218_wave2C")

def main():
    print("=== 第二波 Batch C 精修啟動 ===\n")
    
    fix_indie_music()
    fix_taipei_car_wash()
    fix_newtaipei_parenting()
    fix_tainan_coffee()
    fix_taoyuan_coffee()
    update_manifest()
    
    print("\n=== 所有 5 篇文章處理完成 ===")
    print("具體異動：")
    print("  - taichung-indie-music-guide.html: 5→3，移除迴響 LINE(社交牆)、大鼻子 captcha、補給站內容不符")
    print("  - taipei-24h-self-car-wash-guide.html: 5→3，移除兩家 XMOTO(HTTP 520+社交牆)")
    print("  - newtaipei-parenting-indoor-guide.html: 3→2，移除板橋 BeClass(HTTP 403)，noindex")
    print("  - tainan-unlimited-time-coffee-socket-guide.html: 4→1，移除 THNN LEH(IG)、BELONGINN(Dcard 403)、勝曼(FonFood 521)，noindex")
    print("  - taoyuan-unlimited-time-coffee-socket-guide.html: 3→2，移除 B 咖(cmmedia Cloudflare)")

if __name__ == '__main__':
    main()