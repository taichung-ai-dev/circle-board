#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
第一波清洗腳本：
1. 移除 taichung-parenting-indoor-guide.html 中的市話號碼 04-23803141
2. 為 33 篇缺誠實聲明的文章補上標準紅框聲明（頂端 + 文末各一處，比照新竹示範）
3. 全站檢查電話號碼紅線，確保 phone_hits === 0
"""

import re
from pathlib import Path

POSTS_ROOT = Path(r"C:\AI_Workspace\Projects\Circle_Board\posts")
REPORT_PATH = Path(r"C:\AI_Workspace\Draft_Vault\audit_old_posts_20261216.md")

# 標準誠實聲明 HTML（比照新竹示範）
STANDARD_DISCLAIMER_TOP = '''  <div class="tip"><strong>⚠️ 請依官方最新公告為準</strong>：營業時間、收費與公休可能隨店家公告調整，<strong>出發前建議點擊表格內官方來源連結確認最新狀態</strong>，避免跑空。</div>'''

STANDARD_DISCLAIMER_BOTTOM = '''  <div class="tip"><strong>⚠️ 請依官方最新公告為準</strong>：營業時間、收費與公休可能隨店家公告調整，<strong>出發前建議點擊表格內官方來源連結確認最新狀態</strong>，避免跑空。</div>'''

# 電話號碼正則
PHONE_MOBILE = re.compile(r'09\d{8}')
PHONE_LANDLINE = re.compile(r'0\d{1,2}-\d{6,8}')

# 33 篇需補聲明的文章（使用 manifest 中的確切 href 檔名，全在 posts/ 根目錄）
ARTICLES_TO_FIX = [
    "taichung-ctsp-tech-guide.html",
    "taichung-fitness-protein-guide.html",
    "taichung-night-owl-guide.html",
    "taichung-pet-emergency-park-guide.html",
    "taichung-photo-spots-guide.html",
    "taichung-study-space-guide.html",
    "taichung-late-night-bookstore-quiet-guide.html",
    "taichung-cycling-night-ride-guide.html",
    "taichung-free-parking-scenic-guide.html",
    "taichung-indie-music-guide.html",
    "taichung-badminton-tennis-court-guide.html",
    "taichung-parenting-indoor-guide.html",
    "taichung-pet-friendly-cafe-guide.html",
    "taichung-boardgame-private-cinema-guide.html",
    "taichung-handmade-workshop-date-guide.html",
    "taichung-volunteer-charity-public-welfare-guide.html",
    "taichung-dropin-yoga-climbing-guide.html",
    "taichung-24h-laundry-car-wash-guide.html",
    "taipei-emergency-vet-24h-guide.html",
    "taipei-24h-self-car-wash-guide.html",
    "taipei-unlimited-time-coffee-socket-guide.html",
    "kaohsiung-emergency-vet-24h-guide.html",
    "kaohsiung-unlimited-time-coffee-socket-guide.html",
    "kaohsiung-parenting-indoor-guide.html",
    "tainan-emergency-vet-24h-guide.html",
    "tainan-parenting-indoor-guide.html",
    "tainan-unlimited-time-coffee-socket-guide.html",
    "taoyuan-emergency-vet-24h-guide.html",
    "taoyuan-parenting-indoor-guide.html",
    "taoyuan-unlimited-time-coffee-socket-guide.html",
    "newtaipei-emergency-vet-24h-guide.html",
    "newtaipei-parenting-indoor-guide.html",
    "newtaipei-unlimited-time-coffee-socket-guide.html",
]

def read_html(path):
    with open(path, 'r', encoding='utf-8') as f:
        return f.read()

def write_html(path, content):
    with open(path, 'w', encoding='utf-8') as f:
        f.write(content)

def remove_phone_numbers(text):
    """移除所有電話號碼"""
    # 移除手機
    text = PHONE_MOBILE.sub('', text)
    # 移除市話
    text = PHONE_LANDLINE.sub('', text)
    # 清理可能留下的「電話」字樣
    text = re.sub(r'電話\s*[,，]\s*', '', text)
    text = re.sub(r'[，,]\s*電話\s*', '', text)
    text = re.sub(r'、\s*電話\s*', '、', text)
    return text

def check_phone_numbers(text):
    """檢查是否還有電話號碼"""
    hits = []
    for match in PHONE_MOBILE.finditer(text):
        hits.append(('mobile', match.group(), match.start()))
    for match in PHONE_LANDLINE.finditer(text):
        hits.append(('landline', match.group(), match.start()))
    return hits

def add_disclaimers(html):
    """在適當位置插入頂端與文末聲明"""
    soup_lines = html.split('\n')
    
    # 找到 hero 區塊結束位置（插入頂端聲明的位置）
    top_insert_idx = -1
    for i, line in enumerate(soup_lines):
        if '</div>' in line and 'hero' in line and i > 0:
            # 找到 hero 結束的 </div>
            # 實際上要找包含 hero 的完整 div 結束
            pass
    
    # 更簡單的策略：找到第一個 <div class="card"> 前插入頂端聲明
    # 以及在最後一個 </div> 前（wrap 結束前）插入文末聲明
    
    result = html
    
    # 1. 頂端聲明：在 hero 之後、第一個 card 之前
    # 找到 hero 結束標記
    hero_end_pattern = r'(<div class="hero"[^>]*>.*?</div>\s*)'
    match = re.search(hero_end_pattern, result, re.DOTALL)
    if match:
        insert_pos = match.end()
        result = result[:insert_pos] + '\n' + STANDARD_DISCLAIMER_TOP + '\n' + result[insert_pos:]
    
    # 2. 文末聲明：在最後一個 </div>（wrap 結束）之前
    # 找到 <div class="foot"> 之前
    foot_pattern = r'(<div class="foot">)'
    match = re.search(foot_pattern, result)
    if match:
        insert_pos = match.start()
        result = result[:insert_pos] + '\n' + STANDARD_DISCLAIMER_BOTTOM + '\n' + result[insert_pos:]
    
    return result

def fix_single_article(rel_path):
    """修正單篇文章"""
    full_path = POSTS_ROOT / rel_path
    if not full_path.exists():
        print(f"  [SKIP] 不存在: {rel_path}")
        return False
    
    html = read_html(full_path)
    original = html
    
    # 1. 移除電話號碼
    html = remove_phone_numbers(html)
    
    # 2. 檢查是否已有誠實聲明
    has_disclaimer = '請依官方最新公告為準' in html
    
    if not has_disclaimer:
        html = add_disclaimers(html)
    
    # 3. 再次檢查電話號碼
    phone_hits = check_phone_numbers(html)
    if phone_hits:
        print(f"  [WARN] {rel_path} 仍有電話: {phone_hits}")
        # 強制清理
        for ptype, pnum, pos in phone_hits:
            html = html.replace(pnum, '')
    
    if html != original:
        write_html(full_path, html)
        return True
    return False

def scan_all_posts():
    """掃描全站文章檢查電話號碼"""
    all_hits = []
    for html_file in POSTS_ROOT.rglob('*.html'):
        html = read_html(html_file)
        hits = check_phone_numbers(html)
        if hits:
            all_hits.append((str(html_file.relative_to(POSTS_ROOT)), hits))
    return all_hits

def main():
    print("=== 第一波清洗啟動 ===")
    print(f"目標文章：{len(ARTICLES_TO_FIX)} 篇")
    print()
    
    fixed_count = 0
    for rel_path in ARTICLES_TO_FIX:
        if fix_single_article(rel_path):
            fixed_count += 1
            print(f"  ✅ 已修正: {rel_path}")
        else:
            print(f"  ⏭️  無變更: {rel_path}")
    
    print(f"\n共修正 {fixed_count} 篇文章")
    
    # 全站電話號碼掃描
    print("\n=== 全站電話號碼掃描 ===")
    all_hits = scan_all_posts()
    if all_hits:
        print(f"❌ 發現 {len(all_hits)} 篇仍有電話號碼：")
        for fpath, hits in all_hits:
            for ptype, pnum, pos in hits:
                print(f"  - {fpath}: {ptype}={pnum} at {pos}")
    else:
        print("✅ 全站 phone_hits === 0")
    
    print("\n=== 第一波清洗完成 ===")

if __name__ == '__main__':
    main()