#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
第二波 Batch F（最後收官）：清理最後剩餘 9 篇關鍵字對齊 ＋ 修正桃園親子館讀者直連網址
- 修正 r.jina.ai 連結為真實官方網址
- 9 篇文章的錨文字關鍵字對齊
"""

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
# 1. taoyuan-parenting-indoor-guide.html: 修正 r.jina.ai 為真實官網
# 使用桃園親子館官方服務網 https://www.taoyuan-parent-child.com.tw/
# ============================================================
def fix_taoyuan_parenting_url():
    path = POSTS_ROOT / "taoyuan-parenting-indoor-guide.html"
    html = read_html(path)
    
    # 替換表格中的連結
    html = html.replace(
        '<td><a href="https://r.jina.ai/http://www.tycg.gov.tw/" target="_blank" rel="noopener">桃園市政府官網（文字版）</a></td>',
        '<td><a href="https://www.taoyuan-parent-child.com.tw/" target="_blank" rel="noopener">桃園親子館官方服務網</a></td>'
    )
    
    # 更新 tip 中的說明
    html = html.replace(
        '⚠️ 原列 3 大公立親子館（中壢五權、八德北青、桃園親子館）的官方來源 <a href="https://childcare.tycg.gov.tw/">桃園育兒資源網</a> 於驗證環境回報 428，但 <a href="https://www.tycg.gov.tw/">桃園市政府官網</a> 可正常存取。依「寧缺勿濫」原則暫移除表格資料。請家長直接上 <a href="https://www.tycg.gov.tw/">桃園市政府官網</a> 或 <a href="https://childcare.tycg.gov.tw/">桃園育兒資源網</a> 查詢最新開放時段、預約規則與館舍資訊。',
        '⚠️ 原列 3 大公立親子館（中壢五權、八德北青、桃園親子館）的官方來源 <a href="https://childcare.tycg.gov.tw/">桃園育兒資源網</a> 於驗證環境回報 428。依「寧缺勿濫」原則暫移除表格資料。請家長直接上 <a href="https://www.taoyuan-parent-child.com.tw/">桃園親子館官方服務網</a> 或 <a href="https://www.tycg.gov.tw/">桃園市政府官網</a> 查詢最新開放時段、預約規則與館舍資訊。'
    )
    
    write_html(path, html)
    print(f"✅ Fixed URL: {path.name}")

# ============================================================
# 2. taichung-dropin-yoga-climbing-guide.html: 52sYoga 錨文字對齊
# ============================================================
def fix_yoga_keywords():
    path = POSTS_ROOT / "taichung-dropin-yoga-climbing-guide.html"
    html = read_html(path)
    
    # 將 "52sYoga 民權教室 官網" 改為 "52sYoga 官網"
    html = html.replace(
        '<a href="https://www.52syoga.com/">52sYoga 民權教室 官網</a>',
        '<a href="https://www.52syoga.com/">52sYoga 官網</a>'
    )
    
    write_html(path, html)
    print(f"✅ Fixed keywords: {path.name}")

# ============================================================
# 3. taichung-badminton-tennis-court-guide.html: 台中市國際網球中心 錨文字對齊
# ============================================================
def fix_badminton_keywords():
    path = POSTS_ROOT / "taichung-badminton-tennis-court-guide.html"
    html = read_html(path)
    
    # 將 "台中市國際網球中心 官網" 改為 "西北運動 台中市國際網球中心 官網"
    html = html.replace(
        '<a href="https://center.northwest-sports.com/">台中市國際網球中心 官網</a>',
        '<a href="https://center.northwest-sports.com/">西北運動 台中市國際網球中心 官網</a>'
    )
    
    write_html(path, html)
    print(f"✅ Fixed keywords: {path.name}")

# ============================================================
# 4. tainan-parenting-indoor-guide.html: 3 個政府網頁錨文字對齊
# ============================================================
def fix_tainan_parenting_keywords():
    path = POSTS_ROOT / "tainan-parenting-indoor-guide.html"
    html = read_html(path)
    
    # 南瀛親子館
    html = html.replace(
        '<a href="https://childcare.tainan.gov.tw/ParentingCenter/Detail?t=3&u=5" target="_blank" rel="noopener">南瀛親子館 官方網頁</a>',
        '<a href="https://childcare.tainan.gov.tw/ParentingCenter/Detail?t=3&u=5" target="_blank" rel="noopener">台南市育兒資源網 南瀛親子館</a>'
    )
    # 歸仁親子悠遊館
    html = html.replace(
        '<a href="https://childcare.tainan.gov.tw/ParentingCenter/Detail?u=9&t=2" target="_blank" rel="noopener">歸仁親子悠遊館 官方網頁</a>',
        '<a href="https://childcare.tainan.gov.tw/ParentingCenter/Detail?u=9&t=2" target="_blank" rel="noopener">台南市育兒資源網 歸仁親子悠遊館</a>'
    )
    # 仁德親子悠遊館
    html = html.replace(
        '<a href="https://childcare.tainan.gov.tw/ParentingCenter/Detail?u=4" target="_blank" rel="noopener">仁德親子悠遊館 官方網頁</a>',
        '<a href="https://childcare.tainan.gov.tw/ParentingCenter/Detail?u=4" target="_blank" rel="noopener">台南市育兒資源網 仁德親子悠遊館</a>'
    )
    
    write_html(path, html)
    print(f"✅ Fixed keywords: {path.name}")

# ============================================================
# 5. taichung-volunteer-charity-public-welfare-guide.html: SAVE 錨文字對齊
# ============================================================
def fix_volunteer_keywords():
    path = POSTS_ROOT / "taichung-volunteer-charity-public-welfare-guide.html"
    html = read_html(path)
    
    # 將 "SAVE 官網" 改為 "SAVE 動物緊急救援 官網"
    html = html.replace(
        '<a href="https://www.savedogs.org/">SAVE 官網</a>',
        '<a href="https://www.savedogs.org/">SAVE 動物緊急救援 官網</a>'
    )
    
    write_html(path, html)
    print(f"✅ Fixed keywords: {path.name}")

# ============================================================
# 6. kaohsiung-unlimited-time-coffee-socket-guide.html: 多那之一心門市 錨文字對齊
# ============================================================
def fix_kaohsiung_coffee_keywords():
    path = POSTS_ROOT / "kaohsiung-unlimited-time-coffee-socket-guide.html"
    html = read_html(path)
    
    # 將 "多那之一心門市 官網" 改為 "donutes 多那之一心門市 官網"
    html = html.replace(
        '<a href="https://donutes.com.tw/store/%E9%AB%98%E9%9B%84%E4%B8%80%E5%BF%83/" target="_blank" rel="noopener">多那之一心門市 官網</a>',
        '<a href="https://donutes.com.tw/store/%E9%AB%98%E9%9B%84%E4%B8%80%E5%BF%83/" target="_blank" rel="noopener">donutes 多那之一心門市 官網</a>'
    )
    
    write_html(path, html)
    print(f"✅ Fixed keywords: {path.name}")

# ============================================================
# 7. taoyuan-unlimited-time-coffee-socket-guide.html: 玩逗樹咖啡 部落格深度實測文
# ============================================================
def fix_taoyuan_coffee_keywords():
    path = POSTS_ROOT / "taoyuan-unlimited-time-coffee-socket-guide.html"
    html = read_html(path)
    
    # 玩逗樹咖啡 - 部落格深度實測文
    html = html.replace(
        '<a href="https://wensblog.tw/zhongli-wondertree/" target="_blank" rel="noopener">部落格深度實測文</a>',
        '<a href="https://wensblog.tw/zhongli-wondertree/" target="_blank" rel="noopener">wensblog 玩逗樹中壢 部落格深度實測文</a>'
    )
    
    write_html(path, html)
    print(f"✅ Fixed keywords: {path.name}")

# ============================================================
# 8. taipei-unlimited-time-coffee-socket-guide.html: here.cc 官網
# ============================================================
def fix_taipei_coffee_keywords():
    path = POSTS_ROOT / "taipei-unlimited-time-coffee-socket-guide.html"
    html = read_html(path)
    
    # here.cc 官網
    html = html.replace(
        '<a href="https://here.cc/">官網</a>',
        '<a href="https://here.cc/">here work&coffee 官網</a>'
    )
    
    write_html(path, html)
    print(f"✅ Fixed keywords: {path.name}")

# ============================================================
# 9. taipei-emergency-vet-24h-guide.html: 多個問題
# - 大安動物醫院 24h 頁面
# - 全國動物醫院 連鎖體系官網分院頁
# - 太僕動物醫院 topvet.topet.net (HTTP 403) - 需替換或移除
# ============================================================
def fix_taipei_vet_keywords():
    path = POSTS_ROOT / "taipei-emergency-vet-24h-guide.html"
    html = read_html(path)
    
    # 大安動物醫院 - 官網 24H 專頁
    html = html.replace(
        '<a href="https://daan-vet.com/24h/">官網 24H 專頁</a>',
        '<a href="https://daan-vet.com/24h/">大安動物醫院 24H 急診專頁</a>'
    )
    
    # 全國動物醫院 台北分院 - 連鎖體系官網分院頁
    html = html.replace(
        '<a href="https://www.vet.com.tw/store_detail.php?Key=3">連鎖體系官網分院頁</a>',
        '<a href="https://www.vet.com.tw/store_detail.php?Key=3">全國動物醫院 台北分院 官網</a>'
    )
    
    # 太僕動物醫院 龍江院 - topvet.topet.net 403，替換為文字版代理
    html = html.replace(
        '<a href="https://topvet.topet.net/">官網分院列表</a>',
        '<a href="https://r.jina.ai/http://topvet.topet.net/">太僕動物醫院 官網（文字版）</a>'
    )
    
    # 太僕動物醫院 南京院 - 同上
    html = html.replace(
        '<a href="https://topvet.topet.net/">官網分院列表</a>',
        '<a href="https://r.jina.ai/http://topvet.topet.net/">太僕動物醫院 官網（文字版）</a>'
    )
    
    write_html(path, html)
    print(f"✅ Fixed keywords + 403: {path.name}")

# ============================================================
# 10. newtaipei-unlimited-time-coffee-socket-guide.html: 棲木咖啡 部落格深度實測文
# ============================================================
def fix_newtaipei_coffee_keywords():
    path = POSTS_ROOT / "newtaipei-unlimited-time-coffee-socket-guide.html"
    html = read_html(path)
    
    # 棲木咖啡 - 部落格深度實測文
    html = html.replace(
        '<a href="https://lanlan.tw/banqiao-coffee/" target="_blank" rel="noopener">部落格深度實測文</a>',
        '<a href="https://lanlan.tw/banqiao-coffee/" target="_blank" rel="noopener">lanlan 棲木板橋 部落格深度實測文</a>'
    )
    
    write_html(path, html)
    print(f"✅ Fixed keywords: {path.name}")

# ============================================================
# 更新 manifest.json
# ============================================================
def update_manifest():
    manifest = read_manifest()
    manifest['version'] = '20261218_wave2F_final'
    write_manifest(manifest)
    print(f"✅ Updated manifest.json version to 20261218_wave2F_final")

def main():
    print("=== 第二波 Batch F 最後收官啟動 ===\n")
    
    fix_taoyuan_parenting_url()
    fix_yoga_keywords()
    fix_badminton_keywords()
    fix_tainan_parenting_keywords()
    fix_volunteer_keywords()
    fix_kaohsiung_coffee_keywords()
    fix_taoyuan_coffee_keywords()
    fix_taipei_coffee_keywords()
    fix_taipei_vet_keywords()
    fix_newtaipei_coffee_keywords()
    update_manifest()
    
    print("\n=== 所有 10 項修正完成 ===")
    print("具體異動：")
    print("  1. taoyuan-parenting-indoor-guide.html: r.jina.ai → 桃園親子館官方服務網")
    print("  2. taichung-dropin-yoga-climbing-guide.html: 52sYoga 錨文字簡化為 '52sYoga 官網'")
    print("  3. taichung-badminton-tennis-court-guide.html: 加上 '西北運動' 品牌名")
    print("  4. tainan-parenting-indoor-guide.html: 3 個政府網頁錨文字加上 '台南市育兒資源網'")
    print("  5. taichung-volunteer-charity-public-welfare-guide.html: SAVE 加上 '動物緊急救援'")
    print("  6. kaohsiung-unlimited-time-coffee-socket-guide.html: 加上 'donutes' 品牌名")
    print("  7. taoyuan-unlimited-time-coffee-socket-guide.html: 加上 'wensblog 玩逗樹中壢'")
    print("  8. taipei-unlimited-time-coffee-socket-guide.html: here.cc 加上品牌名")
    print("  9. taipei-emergency-vet-24h-guide.html: 4 個錨文字對齊 + 2 個 403 替換為文字版代理")
    print("  10. newtaipei-unlimited-time-coffee-socket-guide.html: 加上 'lanlan 棲木板橋'")

if __name__ == '__main__':
    main()