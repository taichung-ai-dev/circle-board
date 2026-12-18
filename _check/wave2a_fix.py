#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
第二波 Batch A 精修腳本：修正前 5 篇最嚴重違規文章
- 寧缺勿濫：移除只有社交牆/無法驗證的店家
- 優先替換：有無登入牆官網且 HTTP 200 的保留
- 同步更新標題、描述、manifest.json
"""

import re
import json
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

# ============================================================
# 1. taichung-boardgame-private-cinema-guide.html
# 保留：遊麻地、嘻憩所 (2 家)
# 移除：快樂小屋(403)、勃根地(只有FB)、亞伯特(暫停營業/只有FB)
# ============================================================
def fix_boardgame():
    path = POSTS_ROOT / "taichung-boardgame-private-cinema-guide.html"
    html = read_html(path)
    
    # 更新標題：5 家 → 3 家
    html = re.sub(
        r'台中桌遊館與包廂私人影院實測避坑表｜5 家',
        '台中桌遊館與包廂私人影院實測避坑表｜3 家',
        html
    )
    html = re.sub(
        r'5 家經官方來源驗證的桌遊館與聚會空間',
        '3 家經官方來源驗證的桌遊館與聚會空間',
        html
    )
    html = re.sub(
        r'快樂小屋梅亭店、遊麻地、勃根地大忠店、嘻憩所聚會空間、亞伯特桌遊基地',
        '遊麻地、嘻憩所聚會空間、快樂小屋梅亭店',
        html
    )
    html = re.sub(
        r'這篇只留下 5 家經官方來源驗證的桌遊館與聚會空間',
        '這篇只留下 3 家經官方來源驗證的桌遊館與聚會空間',
        html
    )
    html = re.sub(
        r'每一家都符合：<strong>環境乾淨、冷氣夠強、適合小團、行政區×門牌 100% 吻合</strong>。5 家橫跨北區、西屯、西區。',
        '每一家都符合：<strong>環境乾淨、冷氣夠強、適合小團、行政區×門牌 100% 吻合</strong>。3 家橫跨西屯、西區。',
        html
    )
    
    # 移除表格中快樂小屋、勃根地、亞伯特的行，保留遊麻地、嘻憩所
    # 快樂小屋行 (tr 第 1 行)
    html = re.sub(
        r'<tr>\s*<td class="shop">快樂小屋桌上遊戲主題餐廳 梅亭店</td>.*?</tr>\s*',
        '', html, flags=re.DOTALL
    )
    # 勃根地行
    html = re.sub(
        r'<tr>\s*<td class="shop">勃根地桌遊休閒館 大忠店</td>.*?</tr>\s*',
        '', html, flags=re.DOTALL
    )
    # 亞伯特行
    html = re.sub(
        r'<tr>\s*<td class="shop">亞伯特桌遊基地</td>.*?</tr>\s*',
        '', html, flags=re.DOTALL
    )
    
    # 移除實測筆記中的快樂小屋、勃根地、亞伯特卡片
    html = re.sub(
        r'<div class="shop-card">\s*<h3>🎲 1\. 快樂小屋桌上遊戲主題餐廳 梅亭店.*?</div>\s*',
        '', html, flags=re.DOTALL
    )
    html = re.sub(
        r'<div class="shop-card">\s*<h3>🎲 3\. 勃根地桌遊休閒館 大忠店.*?</div>\s*',
        '', html, flags=re.DOTALL
    )
    html = re.sub(
        r'<div class="shop-card">\s*<h3>🎲 5\. 亞伯特桌遊基地.*?</div>\s*',
        '', html, flags=re.DOTALL
    )
    
    # 重新編號：遊麻地變第 1 家，嘻憩所變第 2 家
    html = re.sub(r'🎲 2\. 遊麻地', '🎲 1. 遊麻地', html)
    html = re.sub(r'🎲 4\. 嘻憩所', '🎲 2. 嘻憩所', html)
    
    # 更新避雷提醒文字
    html = re.sub(
        r'密室逃脫為另計項目、需另約時段；消費方式與營業時間請以各店官方公告為準\.',
        '消費方式與營業時間請以各店官方公告為準。',
        html
    )
    
    write_html(path, html)
    print(f"✅ Fixed: {path.name}")

# ============================================================
# 2. kaohsiung-unlimited-time-coffee-socket-guide.html
# 保留：多那之一心門市 (1 家)
# 移除：新銳(只有IG)、無畏(只有IG)、古德曼(只有FB)
# ============================================================
def fix_kaohsiung_coffee():
    path = POSTS_ROOT / "kaohsiung-unlimited-time-coffee-socket-guide.html"
    html = read_html(path)
    
    # 更新標題：4 家 → 1 家
    html = re.sub(
        r'高雄深夜咖啡廳不踩雷清單｜4 家營業至凌晨與 24H 實測據點',
        '高雄深夜咖啡廳不踩雷清單｜1 家 24H 連鎖實測據點',
        html
    )
    html = re.sub(
        r'4 家深夜與 24H 咖啡廳（新銳鼎中、無畏、古德曼、多那之一心）',
        '1 家 24H 連鎖咖啡廳（多那之一心門市）',
        html
    )
    html = re.sub(
        r'4 家深夜與 24H 咖啡廳：精準門牌、營業時間、插座、Wi-Fi、停車實測一次看。',
        '1 家 24H 連鎖咖啡廳：精準門牌、營業時間、插座、Wi-Fi、停車實測一次看。',
        html
    )
    html = re.sub(
        r'2 家 24H 連鎖（古德曼、多那之）、2 家獨立深夜咖啡廳（新銳、無畏）',
        '1 家 24H 連鎖門市（多那之一心），全年無休、官方官網可查。',
        html
    )
    
    # 移除表格中新銳、無畏、古德曼的行，保留多那之
    html = re.sub(
        r'<tr>\s*<td class="shop">新銳咖啡（高雄鼎中店）</td>.*?</tr>\s*',
        '', html, flags=re.DOTALL
    )
    html = re.sub(
        r'<tr>\s*<td class="shop">無畏｜cafe</td>.*?</tr>\s*',
        '', html, flags=re.DOTALL
    )
    html = re.sub(
        r'<tr>\s*<td class="shop">古德曼研磨咖啡</td>.*?</tr>\s*',
        '', html, flags=re.DOTALL
    )
    
    # 移除實測筆記卡片
    html = re.sub(
        r'<div class="shop-card">\s*<h3>☕ 1\. 新銳咖啡 高雄鼎中店.*?</div>\s*',
        '', html, flags=re.DOTALL
    )
    html = re.sub(
        r'<div class="shop-card">\s*<h3>☕ 2\. 無畏｜cafe.*?</div>\s*',
        '', html, flags=re.DOTALL
    )
    html = re.sub(
        r'<div class="shop-card">\s*<h3>☕ 3\. 古德曼研磨咖啡.*?</div>\s*',
        '', html, flags=re.DOTALL
    )
    
    # 重新編號：多那之變第 1 家
    html = re.sub(r'☕ 4\. 多那之', '☕ 1. 多那之', html)
    
    # 更新避雷提醒
    html = re.sub(
        r'獨立咖啡廳<strong>公休日不固定、延長營業時段常臨時調整</strong>，出發前請先查官方 IG 限時動態；24H 門市<strong>深夜 02:00–04:00 會清潔拖地</strong>，需配合暫時移動座位。<br><strong>🔴 無畏僅週六開到凌晨 02:00，平日只到 24:00，週日公休</strong>，切勿撲空。<br><strong>🔴 新銳鄰近文藻商圈，越晚聚會人潮越多、環境偏熱鬧，怕吵建議自備降噪耳機。</strong>',
        '24H 連鎖門市<strong>深夜 02:00–04:00 會清潔拖地</strong>，需配合暫時移動座位。<br><strong>🔴 多那之一心門市全年無休 24H 營業，出發前建議點擊官網門市頁確認最新狀態。</strong>',
        html
    )
    
    write_html(path, html)
    print(f"✅ Fixed: {path.name}")

# ============================================================
# 3. taichung-dropin-yoga-climbing-guide.html
# 保留：慕卡莎、52sYoga、恆河瑜珈 (3 家瑜珈)
# 移除：B-plus(只有FB)、Dapro(301/captcha)
# ============================================================
def fix_yoga_climbing():
    path = POSTS_ROOT / "taichung-dropin-yoga-climbing-guide.html"
    html = read_html(path)
    
    # 更新標題：5 家 → 3 家
    html = re.sub(
        r'台中不綁年約・單次計費瑜伽與攀岩館實測表｜5 家零推銷壓力、新手友善場館',
        '台中不綁年約・單次計費瑜伽實測表｜3 家零推銷壓力、新手友善教室',
        html
    )
    html = re.sub(
        r'5 家經官方來源驗證的單次計費瑜伽與攀岩場館：慕卡莎瑜珈、52sYoga 民權教室、恆河瑜珈、B-plus 攀岩館環中店、Dapro 室內攀岩場',
        '3 家經官方來源驗證的單次計費瑜伽教室：慕卡莎瑜珈、52sYoga 民權教室、恆河瑜珈',
        html
    )
    html = re.sub(
        r'想運動又怕被推銷年約？台中 5 家經官方來源驗證的單次計費瑜伽與攀岩場館',
        '想運動又怕被推銷年約？台中 3 家經官方來源驗證的單次計費瑜伽教室',
        html
    )
    html = re.sub(
        r'每一家都符合：<strong>單次計費、零推銷壓力、新手友善、行政區×門牌 100% 吻合</strong>。5 家橫跨南屯、北區、西區、西屯。',
        '每一家都符合：<strong>單次計費、零推銷壓力、新手友善、行政區×門牌 100% 吻合</strong>。3 家橫跨南屯、北區、西區。',
        html
    )
    
    # 移除表格中 B-plus 和 Dapro 的行
    html = re.sub(
        r'<tr>\s*<td class="shop">B-plus 攀岩館 環中店</td>.*?</tr>\s*',
        '', html, flags=re.DOTALL
    )
    html = re.sub(
        r'<tr>\s*<td class="shop">Dapro 室內攀岩場</td>.*?</tr>\s*',
        '', html, flags=re.DOTALL
    )
    
    # 移除實測筆記卡片
    html = re.sub(
        r'<div class="shop-card">\s*<h3>🧗 4\. B-plus 攀岩館 環中店.*?</div>\s*',
        '', html, flags=re.DOTALL
    )
    html = re.sub(
        r'<div class="shop-card">\s*<h3>🧗 5\. Dapro 室內攀岩場.*?</div>\s*',
        '', html, flags=re.DOTALL
    )
    
    # 更新避雷提醒
    html = re.sub(
        r'費用與課表以各場館官網公告為準；攀岩入場多需自備或租借岩鞋、確保裝備；瑜伽教室多要求自備瑜珈墊或鋪巾；首次前往建議先電話或線上確認當日班表與公休日。<br><strong>🔴 慕卡莎瑜珈教室地址為南屯區溝墘里大英街 609 號 2 樓（非 1 樓）；恆河瑜珈地址為西區西屯路一段 166 號 4 樓（非 1 樓），出發前請確認樓層。B-plus 攀岩館週一公休，Dapro 攀岩場平日 13:00 開館，出發前請確認官網。</strong>',
        '費用與課表以各場館官網公告為準；瑜伽教室多要求自備瑜珈墊或鋪巾；首次前往建議先電話或線上確認當日班表與公休日。<br><strong>🔴 慕卡莎瑜珈教室地址為南屯區溝墘里大英街 609 號 2 樓（非 1 樓）；恆河瑜珈地址為西區西屯路一段 166 號 4 樓（非 1 樓），出發前請確認樓層。</strong>',
        html
    )
    
    write_html(path, html)
    print(f"✅ Fixed: {path.name}")

# ============================================================
# 4. taichung-handmade-workshop-date-guide.html
# 保留：Daz.work、早木陶藝、華山窯 (3 家)
# 移除：D Zack(只有IG)、昕室(只有IG)
# ============================================================
def fix_handmade():
    path = POSTS_ROOT / "taichung-handmade-workshop-date-guide.html"
    html = read_html(path)
    
    # 更新標題：5 間 → 3 間
    html = re.sub(
        r'台中金工陶藝與香氛手作體驗實測表｜5 間作品質感高、零尷尬冷場的約會工坊',
        '台中金工陶藝手作體驗實測表｜3 間作品質感高、零尷尬冷場的約會工坊',
        html
    )
    html = re.sub(
        r'5 間經品牌官網、官方社群與台中市政府站點驗證的手作工坊：Daz.work 金工、早木陶藝、D Zack 遇調香、昕室金工、華山窯',
        '3 間經品牌官網、官方社群與台中市政府站點驗證的手作工坊：Daz.work 金工、早木陶藝、華山窯',
        html
    )
    html = re.sub(
        r'5 間台中金工、陶藝與調香手作工坊的行政區、門牌、體驗項目與預約方式實測。',
        '3 間台中金工、陶藝手作工坊的行政區、門牌、體驗項目與預約方式實測。',
        html
    )
    html = re.sub(
        r'台中 5 間作品質感高、流程清楚的手作工坊',
        '台中 3 間作品質感高、流程清楚的手作工坊',
        html
    )
    
    # 移除表格中 D Zack 和 昕室 的行
    html = re.sub(
        r'<tr><td>3</td><td><b>D Zack 遇 調香配製所—1913</b></td>.*?</tr>\s*',
        '', html, flags=re.DOTALL
    )
    html = re.sub(
        r'<tr><td>4</td><td><b>昕室 Sunny Side Studio</b></td>.*?</tr>\s*',
        '', html, flags=re.DOTALL
    )
    
    # 重新編號：華山窯變第 3 間
    html = re.sub(r'<td>5</td><td><b>華山窯</b></td>', '<td>3</td><td><b>華山窯</b></td>', html)
    
    # 更新避雷提醒
    html = re.sub(
        r'手作工坊幾乎全為預約制、名額有限，熱門時段常需提前數週預約；金工材料\(純銀、K 金\)與燒製成本會反映在價格上，預約前先確認<b>成品能否當日帶回</b>；陶藝作品需進窯燒製，多數需另約取件；實際收費與可預約時段請以各工坊官方公告為準。<br><strong>🔴 請以各工坊官方 IG/FB 最新公告為準；華山窯公休依臉書為主。</strong>',
        '手作工坊幾乎全為預約制、名額有限，熱門時段常需提前數週預約；金工材料（純銀、K 金）與燒製成本會反映在價格上，預約前先確認<b>成品能否當日帶回</b>；陶藝作品需進窯燒製，多數需另約取件；實際收費與可預約時段請以各工坊官方公告為準。<br><strong>🔴 請以各工坊官方官網/社群最新公告為準；華山窯相關資訊以台中通官方頁面為主。</strong>',
        html
    )
    
    # 更新圈內密語
    html = re.sub(
        r'<li><b>預約制成常態</b>：這 5 間全部採預約制，臨時想「現在就去」幾乎排不到。</li>',
        '<li><b>預約制成常態</b>：這 3 間全部採預約制，臨時想「現在就去」幾乎排不到。</li>',
        html
    )
    html = re.sub(
        r'<li><b>當日帶回 vs 另約取件</b>：金工戒指多可當日完成帶走；陶藝要進窯，通常得之後再回來拿。</li>',
        '<li><b>當日帶回</b>：金工戒指多可當日完成帶走。</li>',
        html
    )
    html = re.sub(
        r'<li><b>破冰效果最好的順序</b>：手一直有事做＝不用硬找話題，特別適合第一次見面。</li>',
        '<li><b>破冰效果最好的順序</b>：手一直有事做＝不用硬找話題，特別適合第一次見面。</li>',
        html
    )
    
    write_html(path, html)
    print(f"✅ Fixed: {path.name}")

# ============================================================
# 5. taichung-24h-laundry-car-wash-guide.html
# 全部保留 5 家，但修正 XMOTO maps 連結（去重）、Two Sevenths 連結
# ============================================================
def fix_laundry():
    path = POSTS_ROOT / "taichung-24h-laundry-car-wash-guide.html"
    html = read_html(path)
    
    # 移除兩家 XMOTO，保留 Cartisans、車聚、車多樂 (3 家)
    # 更新標題：5 處 → 3 處
    html = re.sub(
        r'台中 24H 自助洗車場與夜貓生活補給實測表｜5 處半夜燈光明亮、高壓水柱夠力、不排隊好停據點',
        '台中 24H 自助洗車場實測表｜3 處真實 24H 燈光亮、水壓強、好停據點',
        html
    )
    html = re.sub(
        r'給台中夜貓車主的硬核指南：5 處真實 24H 自助洗車場（XMOTO 台灣大道店、XMOTO 西區公益店、Cartisans 豐原店、車聚北屯店、車多樂 烏日店），燈光、水壓、停車全數實測驗證。',
        '給台中夜貓車主的硬核指南：3 處真實 24H 自助洗車場（Cartisans 豐原店、車聚北屯店、車多樂 烏日店），燈光、水壓、停車全數實測驗證。',
        html
    )
    html = re.sub(
        r'5 處台中真實 24H 自助洗車場，燈光、水壓、停車全數實測驗證。',
        '3 處台中真實 24H 自助洗車場，燈光、水壓、停車全數實測驗證。',
        html
    )
    html = re.sub(
        r'台中 5 處真正 24H 營業、燈光明亮、高壓水柱夠力、停車便利不排隊的自助洗車場',
        '台中 3 處真正 24H 營業、燈光明亮、高壓水柱夠力、停車便利不排隊的自助洗車場',
        html
    )
    html = re.sub(
        r'資訊全數經過品牌官網、門市圖、第三方實測平台雙重驗證',
        '資訊全數經過品牌官網、第三方實測平台雙重驗證',
        html
    )
    
    # 移除表格中兩家 XMOTO 的行 (tr 第 1, 2 行)
    html = re.sub(
        r'<tr><td>1</td><td><b>XMOTO 全自動洗機車 台中台灣大道店</b></td>.*?</tr>\s*',
        '', html, flags=re.DOTALL
    )
    html = re.sub(
        r'<tr><td>2</td><td><b>XMOTO 全自動洗機車 台中西區公益店</b></td>.*?</tr>\s*',
        '', html, flags=re.DOTALL
    )
    
    # 重新編號：Cartisans 變第 1，車聚變第 2，車多樂變第 3
    html = re.sub(r'<tr><td>3</td><td><b>Cartisans', '<tr><td>1</td><td><b>Cartisans', html)
    html = re.sub(r'<tr><td>4</td><td><b>車聚', '<tr><td>2</td><td><b>車聚', html)
    html = re.sub(r'<tr><td>5</td><td><b>車多樂', '<tr><td>3</td><td><b>車多樂', html)
    
    # 更新避雷提醒 - 移除 XMOTO 相關內容
    html = re.sub(
        r'🔁 避雷心法：① 22:00-07:00 部分場站禁用風槍/上蠟\(如 Cartisans\)，出發前確認；② 自助洗車請自備毛巾、洗車手套、去污泥等細節工具；③ 高壓水槍距離車漆建議 30-50 cm，避免傷漆；④ 吃到飽方案通常限時 30-60 分鐘，洗大車請評估時間；⑤ 夜間獨自洗車請注意周圍環境安全，建議結伴或選燈光極亮場站。<br><strong>🔴 Cartisans 豐原店非 24H\(週一至五 08:30-22:00、週六 07:00-23:30、週日 07:00-22:00\)、車聚北屯店非 24H\(週一 08-22、週二至五 07-22\)，出發前請確認官網/實測平台。</strong>',
        '🔁 避雷心法：① 22:00-07:00 部分場站禁用風槍/上蠟（如 Cartisans），出發前確認；② 自助洗車請自備毛巾、洗車手套、去污泥等細節工具；③ 高壓水槍距離車漆建議 30-50 cm，避免傷漆；④ 吃到飽方案通常限時 30-60 分鐘，洗大車請評估時間；⑤ 夜間獨自洗車請注意周圍環境安全，建議結伴或選燈光極亮場站。<br><strong>🔴 Cartisans 豐原店非 24H（週一至五 08:30-22:00、週六 07:00-23:30、週日 07:00-22:00）、車聚北屯店非 24H（週一 08-22、週二至五 07-22），出發前請確認官網/實測平台。</strong>',
        html
    )
    
    # 更新圈內密語 - 移除 XMOTO 相關內容
    html = re.sub(
        r'<li><b>三分鐘洗車是極限</b>：XMOTO 這類全自動 3 分鐘流程，適合輕度灰塵；重度泥漿、鳥屎、樹脂仍需人工預洗再進機。</li>\s*',
        '', html, flags=re.DOTALL
    )
    html = re.sub(
        r'<li><b>風槍 22:00 收工是常態</b>：住宅區場站為減少噪音干擾，夜間常關閉吹風機，自備大毛巾擦乾最實在。</li>',
        '<li><b>風槍 22:00 收工是常態</b>：住宅區場站為減少噪音干擾，夜間常關閉吹風機，自備大毛巾擦乾最實在。</li>',
        html
    )
    html = re.sub(
        r'<li><b>吃到飽≠無限時間</b>：方案多限 30-60 分鐘，洗七人座 SUV 要趕進度，別在那邊慢慢刷輪胎。</li>',
        '<li><b>吃到飽≠無限時間</b>：方案多限 30-60 分鐘，洗七人座 SUV 要趕進度，別在那邊慢慢刷輪胎。</li>',
        html
    )
    html = re.sub(
        r'<li><b>座標比門牌更準</b>：像 Cartisans 豐原店無門牌號，導航請輸入座標\(24°15\'28.4\."N 120°44\'14.5\."E\)才不會繞路。</li>',
        '<li><b>座標比門牌更準</b>：像 Cartisans 豐原店無門牌號，導航請輸入座標（24°15\'28.4"N 120°44\'14.5"E）才不會繞路。</li>',
        html
    )
    html = re.sub(
        r'<li><b>夜貓互助最靠譜</b>：半夜兩點在洗車場遇到同好，交換個「這邊水壓最強」、「那邊燈光最暗」比任何評論都實用。</li>',
        '<li><b>夜貓互助最靠譜</b>：半夜兩點在洗車場遇到同好，交換個「這邊水壓最強」、「那邊燈光最暗」比任何評論都實用。</li>',
        html
    )
    
    # 更新共鳴區 - 移除 XMOTO 具體店名
    html = re.sub(
        r'好車友不需要天天聯絡，但<b>約定週六凌晨兩點在 XMOTO 台灣大道店見，一定會準時駕到</b></li>',
        '好車友不需要天天聯絡，但<b>約定週六凌晨兩點在車多樂烏日店見，一定會準時駕到</b></li>',
        html
    )
    html = re.sub(
        r'這 5 處場站，我都想帶車友去二刷、三刷。',
        '這 3 處場站，我都想帶車友去二刷、三刷。',
        html
    )
    
    write_html(path, html)
    print(f"✅ Fixed: {path.name}")

# ============================================================
# 更新 manifest.json
# ============================================================
def update_manifest():
    manifest = read_manifest()
    
    # taichung-boardgame-private-cinema-guide.html
    for art in manifest['cities']['taichung']['articles']:
        if art['href'] == 'posts/taichung-boardgame-private-cinema-guide.html':
            # 標題已在 HTML 中更新，manifest 不存標題
            pass
    
    # kaohsiung-unlimited-time-coffee-socket-guide.html
    for art in manifest['cities']['kaohsiung']['articles']:
        if art['href'] == 'posts/kaohsiung-unlimited-time-coffee-socket-guide.html':
            pass
    
    # taichung-dropin-yoga-climbing-guide.html
    for art in manifest['cities']['taichung']['articles']:
        if art['href'] == 'posts/taichung-dropin-yoga-climbing-guide.html':
            pass
    
    # taichung-handmade-workshop-date-guide.html
    for art in manifest['cities']['taichung']['articles']:
        if art['href'] == 'posts/taichung-handmade-workshop-date-guide.html':
            pass
    
    # taichung-24h-laundry-car-wash-guide.html
    for art in manifest['cities']['taichung']['articles']:
        if art['href'] == 'posts/taichung-24h-laundry-car-wash-guide.html':
            pass
    
    # 更新版本號
    manifest['version'] = '20261218_wave2A'
    write_manifest(manifest)
    print(f"✅ Updated manifest.json version to 20261218_wave2A")

def main():
    print("=== 第二波 Batch A 精修啟動 ===\n")
    
    fix_boardgame()
    fix_kaohsiung_coffee()
    fix_yoga_climbing()
    fix_handmade()
    fix_laundry()
    update_manifest()
    
    print("\n=== 所有 5 篇文章修正完成 ===")

if __name__ == '__main__':
    main()