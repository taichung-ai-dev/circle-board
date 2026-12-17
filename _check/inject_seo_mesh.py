#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Circle Board 全站 37 篇指南注入 Schema.org JSON-LD 結構化微格式 ＋ 同城語義網狀內鏈
- 遍歷 posts_manifest.json 全部文章
- 解析 table.food 店家資訊生成 BreadcrumbList + ItemList JSON-LD
- 插入同城語義網狀內鏈區塊
- 冪等執行（已存在則替換）
"""

import json
import re
from pathlib import Path
from bs4 import BeautifulSoup

POSTS_ROOT = Path(r"C:\AI_Workspace\Projects\Circle_Board\posts")
MANIFEST_PATH = Path(r"C:\AI_Workspace\Projects\Circle_Board\posts_manifest.json")
BASE_URL = "https://taichung-ai-dev.github.io/circle-board"

def load_manifest():
    with open(MANIFEST_PATH, 'r', encoding='utf-8') as f:
        return json.load(f)

def read_html(path):
    with open(path, 'r', encoding='utf-8') as f:
        return f.read()

def write_html(path, content):
    with open(path, 'w', encoding='utf-8') as f:
        f.write(content)

def extract_table_data(html):
    """從 HTML 解析 table.food 的店家資料"""
    soup = BeautifulSoup(html, 'html.parser')
    table = soup.find('table', class_='food')
    if not table:
        return []
    
    venues = []
    tbody = table.find('tbody')
    if not tbody:
        return []
    
    for row in tbody.find_all('tr'):
        cells = row.find_all('td')
        if len(cells) < 6:
            continue
        
        # 店名 (第 1 欄)
        name_cell = cells[0]
        name = name_cell.get_text(strip=True)
        
        # 地址 (第 2 欄)
        address = cells[1].get_text(strip=True)
        
        # 營業時間 (第 3 欄) - 可能包含公休資訊
        hours = cells[2].get_text(strip=True)
        
        # 官方網址 (第 6 欄的連結)
        official_url = None
        link_cell = cells[5]
        link = link_cell.find('a', href=True)
        if link:
            official_url = link['href']
        
        if name:
            venues.append({
                'name': name,
                'address': address,
                'hours': hours,
                'official_url': official_url
            })
    
    return venues

def extract_article_meta(html):
    """提取文章標題、描述、城市、圈層代碼"""
    soup = BeautifulSoup(html, 'html.parser')
    
    title_tag = soup.find('title')
    title = title_tag.get_text(strip=True) if title_tag else ''
    
    desc_tag = soup.find('meta', attrs={'name': 'description'})
    description = desc_tag.get('content', '') if desc_tag else ''
    
    # 從 canonical URL 推測城市
    canonical = soup.find('link', rel='canonical')
    city = 'taichung'  # 預設
    if canonical:
        href = canonical.get('href', '')
        for c in ['taipei', 'kaohsiung', 'tainan', 'taoyuan', 'newtaipei', 'hsinchu']:
            if f'/{c}-' in href:
                city = c
                break
    
    return {
        'title': title,
        'description': description,
        'city': city
    }

def generate_json_ld(article_meta, venues, article_url):
    """生成 Schema.org JSON-LD"""
    city_labels = {
        'taichung': '台中',
        'taipei': '台北',
        'kaohsiung': '高雄',
        'tainan': '台南',
        'taoyuan': '桃園',
        'newtaipei': '新北',
        'hsinchu': '新竹'
    }
    
    city_name = city_labels.get(article_meta['city'], '台中')
    
    # BreadcrumbList
    breadcrumb = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            {
                "@type": "ListItem",
                "position": 1,
                "name": "Circle Board 圈圈板",
                "item": f"{BASE_URL}/"
            },
            {
                "@type": "ListItem",
                "position": 2,
                "name": f"{city_name} 實測指南",
                "item": f"{BASE_URL}/{article_meta['city']}/" if article_meta['city'] != 'taichung' else f"{BASE_URL}/"
            },
            {
                "@type": "ListItem",
                "position": 3,
                "name": article_meta['title'],
                "item": article_url
            }
        ]
    }
    
    # ItemList (精選場所清單)
    item_list_elements = []
    for i, venue in enumerate(venues, 1):
        item = {
            "@type": "ListItem",
            "position": i,
            "item": {
                "@type": "LocalBusiness",
                "name": venue['name'],
                "address": {
                    "@type": "PostalAddress",
                    "streetAddress": venue['address'],
                    "addressLocality": city_name
                }
            }
        }
        if venue['official_url']:
            item['item']['url'] = venue['official_url']
        if venue['hours']:
            item['item']['openingHoursSpecification'] = {
                "@type": "OpeningHoursSpecification",
                "description": venue['hours']
            }
        item_list_elements.append(item)
    
    item_list = {
        "@context": "https://schema.org",
        "@type": "ItemList",
        "name": f"{city_name} 精選場所清單",
        "description": f"{article_meta['title']} - 包含 {len(venues)} 間實測驗證場所",
        "numberOfItems": len(venues),
        "itemListElement": item_list_elements
    }
    
    # 合併為圖陣列
    return [breadcrumb, item_list]

def inject_json_ld(html, json_ld_array):
    """將 JSON-LD 注入 <head>，冪等替換"""
    soup = BeautifulSoup(html, 'html.parser')
    
    # 移除舊的 cb-structured-data
    old_script = soup.find('script', id='cb-structured-data')
    if old_script:
        old_script.decompose()
    
    # 建立新 script
    new_script = soup.new_tag('script', type='application/ld+json', id='cb-structured-data')
    new_script.string = json.dumps(json_ld_array, ensure_ascii=False, separators=(',', ':'))
    
    # 插入到 </head> 之前
    head = soup.find('head')
    if head:
        head.append(new_script)
    
    return str(soup)

def inject_city_mesh(html, article_meta, all_articles_by_city):
    """注入同城語義網狀內鏈區塊"""
    soup = BeautifulSoup(html, 'html.parser')
    
    # 移除舊的 cb-city-mesh
    old_section = soup.find('section', id='cb-city-mesh')
    if old_section:
        old_section.decompose()
    
    city_articles = all_articles_by_city.get(article_meta['city'], [])
    # 過濾掉自己和 noindex 頁面
    other_articles = [
        a for a in city_articles 
        if a['href'] != f"posts/{Path(html).name}" and not a.get('noindex', False)
    ][:3]  # 最多 3 篇
    
    if not other_articles:
        return str(soup)
    
    city_labels = {
        'taichung': '台中',
        'taipei': '台北',
        'kaohsiung': '高雄',
        'tainan': '台南',
        'taoyuan': '桃園',
        'newtaipei': '新北',
        'hsinchu': '新竹'
    }
    city_name = city_labels.get(article_meta['city'], '同城')
    
    # 建立 section HTML
    cards_html = ''
    for art in other_articles:
        title = art.get('title', art.get('emoji', '') + ' ' + art['href'].replace('posts/', '').replace('.html', ''))
        if 'emoji' in art:
            title = art['emoji'] + ' ' + title
        cards_html += f'''
        <a class="cb-mesh-card" href="{art['href']}">
            <span class="cb-mesh-title">{title}</span>
            <span class="cb-mesh-arrow">→</span>
        </a>'''
    
    city_index_url = f"{BASE_URL}/{article_meta['city']}/" if article_meta['city'] != 'taichung' else f"{BASE_URL}/"
    
    section_html = f'''
    <section id="cb-city-mesh" class="cb-mesh-section">
        <h2 class="cb-mesh-heading">📍 同城延伸閱讀（{city_name} 其他實測避雷指南）</h2>
        <div class="cb-mesh-grid">
            {cards_html}
        </div>
        <a class="cb-mesh-index-btn" href="{city_index_url}">查看 {city_name} 所有指南 →</a>
    </section>'''
    
    # 找到插入位置：在 "跳轉 CircleMatch" 或 "前往交友主站" 連結之前
    # 尋找包含 "CircleMatch" 或 "circle-match" 或 "交友主站" 的連結
    insert_before = None
    for link in soup.find_all('a'):
        href = link.get('href', '')
        text = link.get_text()
        if any(kw in href.lower() for kw in ['circle-match', 'taichung-dating-mvp', 'circle_board', 'circle-board']) or \
           any(kw in text for kw in ['CircleMatch', '交友主站', '圈圈板', '回到圈圈板']):
            insert_before = link
            break
    
    if insert_before:
        # 在該連結的父元素之前插入 section
        parent = insert_before.parent
        if parent:
            new_section = BeautifulSoup(section_html, 'html.parser')
            parent.insert_before(new_section)
    else:
        # 兜底：在 body 結尾前插入
        body = soup.find('body')
        if body:
            new_section = BeautifulSoup(section_html, 'html.parser')
            body.append(new_section)
    
    return str(soup)

def add_mesh_styles(html):
    """注入網狀內鏈樣式"""
    soup = BeautifulSoup(html, 'html.parser')
    
    # 檢查是否已有樣式
    if soup.find('style', id='cb-mesh-styles'):
        return str(soup)
    
    style_content = '''
    /* 同城語義網狀內鏈樣式 */
    .cb-mesh-section {
        margin: 32px 0 24px;
        padding: 20px;
        background: linear-gradient(135deg, rgba(249,115,22,0.08), rgba(236,72,153,0.06));
        border: 1px solid rgba(249,115,22,0.2);
        border-radius: 16px;
    }
    .cb-mesh-heading {
        margin: 0 0 16px;
        font-size: 1.05rem;
        font-weight: 800;
        color: #fde7d7;
        display: flex;
        align-items: center;
        gap: 8px;
    }
    .cb-mesh-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
        gap: 10px;
        margin-bottom: 16px;
    }
    .cb-mesh-card {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 12px 14px;
        background: rgba(30,32,42,0.9);
        border: 1px solid rgba(255,255,255,0.08);
        border-radius: 12px;
        text-decoration: none;
        color: #e5e7eb;
        transition: transform 0.15s, border-color 0.15s, box-shadow 0.15s;
    }
    .cb-mesh-card:hover {
        transform: translateY(-2px);
        border-color: rgba(249,115,22,0.5);
        box-shadow: 0 8px 24px rgba(249,115,22,0.15);
    }
    .cb-mesh-title {
        font-size: 0.88rem;
        font-weight: 600;
        line-height: 1.5;
    }
    .cb-mesh-arrow {
        color: #f97316;
        font-weight: 800;
        flex-shrink: 0;
    }
    .cb-mesh-index-btn {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 10px 18px;
        background: linear-gradient(135deg, #f97316, #ec4899);
        color: #fff;
        font-weight: 800;
        border-radius: 999px;
        text-decoration: none;
        font-size: 0.88rem;
        box-shadow: 0 6px 20px rgba(236,72,153,0.3);
        transition: transform 0.12s;
    }
    .cb-mesh-index-btn:active { transform: scale(0.96); }
    '''
    
    new_style = soup.new_tag('style', id='cb-mesh-styles')
    new_style.string = style_content
    
    head = soup.find('head')
    if head:
        head.append(new_style)
    
    return str(soup)

def process_article(article_info, all_articles_by_city):
    """處理單篇文章"""
    href = article_info['href']
    # href 已經包含 posts/ 前綴，直接用專案根目錄
    filepath = Path(r"C:\AI_Workspace\Projects\Circle_Board") / href
    
    if not filepath.exists():
        print(f"  ⚠️ 檔案不存在: {filepath}")
        return False
    
    html = read_html(filepath)
    
    # 檢查 noindex
    if 'noindex' in html.lower():
        print(f"  ⏭️ 跳過 noindex: {href}")
        return False
    
    # 提取資料
    article_meta = extract_article_meta(html)
    article_meta['href'] = href
    venues = extract_table_data(html)
    
    if not venues:
        print(f"  ⚠️ 無 table.food 資料: {href}")
        # 仍然注入 mesh
    else:
        # 生成並注入 JSON-LD
        article_url = f"{BASE_URL}/{href}"
        json_ld = generate_json_ld(article_meta, venues, article_url)
        html = inject_json_ld(html, json_ld)
        print(f"  ✅ JSON-LD: {len(venues)} 間場所")
    
    # 注入同城網狀內鏈
    html = inject_city_mesh(html, article_meta, all_articles_by_city)
    
    # 注入樣式
    html = add_mesh_styles(html)
    
    # 寫回
    write_html(filepath, html)
    return True

def main():
    print("=== Circle Board SEO Mesh 注入啟動 ===\n")
    
    manifest = load_manifest()
    
    # 建立城市 -> 文章列表映射
    all_articles_by_city = {}
    for city_key, city_data in manifest.get('cities', {}).items():
        articles = city_data.get('articles', [])
        for art in articles:
            art['city'] = city_key
        all_articles_by_city[city_key] = articles
    
    total = 0
    success = 0
    
    for city_key, city_data in manifest.get('cities', {}).items():
        print(f"\n📍 {city_data.get('label', city_key)} ({city_key}):")
        for article in city_data.get('articles', []):
            total += 1
            if process_article(article, all_articles_by_city):
                success += 1
    
    print(f"\n=== 完成：{success}/{total} 篇成功注入 ===")
    
    # 更新 manifest 版本
    manifest['version'] = '20261218_seo_mesh_v1'
    with open(MANIFEST_PATH, 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
    print("✅ manifest.json 版本已更新")

if __name__ == '__main__':
    main()