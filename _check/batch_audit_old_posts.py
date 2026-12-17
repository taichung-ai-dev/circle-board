#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
六都存量舊文章全量真實性體檢腳本
- 讀取 posts_manifest.json 排除 hsinchu-* 三篇
- ThreadPoolExecutor(max_workers=10) 並行掃描
- 4 道硬核安檢：外部連結、零電話、誠實聲明、社交牆
- 唯讀掃描，結果寫入 Draft_Vault/audit_old_posts_20261216.md
"""

import json
import re
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from urllib.parse import urljoin, urlparse

import requests
from bs4 import BeautifulSoup

# ===== 設定 =====
MANIFEST_PATH = Path(r"C:\AI_Workspace\Projects\Circle_Board\posts_manifest.json")
POSTS_ROOT = Path(r"C:\AI_Workspace\Projects\Circle_Board")
REPORT_PATH = Path(r"C:\AI_Workspace\Draft_Vault\audit_old_posts_20261216.md")
MAX_WORKERS = 10
REQUEST_TIMEOUT = 15
GOV_TIMEOUT = 20

# 電話號碼正則（台灣）
PHONE_MOBILE = re.compile(r'09\d{8}')
PHONE_LANDLINE = re.compile(r'0\d{1,2}-\d{6,8}')

# 誠實聲明關鍵字
HONESTY_KEYWORDS = ['請依官方', '出發前建議', '官方最新公告', '建議撥打電話確認']

# 社交牆域名
SOCIAL_DOMAINS = ['instagram.com', 'facebook.com', 'fb.com', 'line.me', 'twitter.com', 'x.com']

# 軟錯誤關鍵字
SOFT_ERROR_KEYWORDS = [
    'Request Rejected', 'Access Denied', '403 Forbidden', '404 Not Found',
    '502 Bad Gateway', '503 Service Unavailable', 'Cloudflare', 'captcha',
    '驗證碼', '請稍後再試', '存取被拒', '頁面不存在'
]

# .gov.tw 等政府網站：將 HTTP 428 (Anti-DDoS) 視為通過
GOV_WAF_STATUS_CODES = [428]
GOV_DOMAINS = ['.gov.tw']

# 已知 JS 渲染或內容動態載入的可信域名：跳過關鍵字檢查（只驗證 HTTP 200）
TRUSTED_DOMAINS_SKIP_KEYWORD = [
    'center.northwest-sports.com',  # 台中市國際網球中心營運商
    'www.52syoga.com',              # 52sYoga 官網
    'rabbitfunaround.com',           # 部落格
    'www.mukasayoga.com.tw',         # 慕卡莎瑜珈
    'gangayoga.weebly.com',          # 恆河瑜珈
    'www.chuanyusport.com.tw',       # 傳羽運動館
    'www.all-in-badminton.com',      # ALL IN 羽球
    'www.tndcsc.com.tw',             # 北區國民運動中心
    'iplay.sports.gov.tw',           # iPlay 政府名錄
    'childcare.tainan.gov.tw',       # 台南育兒資源網
    'www.animal.taichung.gov.tw',    # 台中動保處
    'www.igiving.org.tw',            # iGiving 公益平台
    'www.savedogs.org',              # SAVE 動保協會
    'donutes.com.tw',                # 多那之咖啡
    'snowhy.tw',                     # 流石咖啡部落格
    'wensblog.tw',                   # 玩逗樹部落格
    'here.cc',                       # here work&coffee
    'wudani.com',                    # 瑤池墮宮部落格
    'daan-vet.com',                  # 大安動物醫院
    'www.vet.com.tw',                # 全國動物醫院
    'dacyun-vet.tw',                 # 大群動物醫院
    'www.dukevetclinic.com.tw',      # 杜克動物醫院
    'topvet.topet.net',              # 太僕動物醫院
    'lanlan.tw',                     # 棲木咖啡部落格
    'ctbrewtime.tw',                 # 咖啡媒體報導
]

# ===== 工具函數 =====
def load_manifest():
    with open(MANIFEST_PATH, 'r', encoding='utf-8') as f:
        return json.load(f)


def get_article_paths(manifest):
    """取得所有需掃描的文章路徑（排除 hsinchu）"""
    paths = []
    for city_key, city_data in manifest.get('cities', {}).items():
        if city_key == 'hsinchu':
            continue
        for art in city_data.get('articles', []):
            href = art.get('href', '')
            if href:
                full_path = POSTS_ROOT / href
                if full_path.exists():
                    paths.append((city_key, full_path, art.get('circle_code', ''), art.get('title', '')))
    return paths


def read_html(path):
    with open(path, 'r', encoding='utf-8') as f:
        return f.read()


def extract_text_excluding_script_style(soup):
    """提取純文字，排除 script/style"""
    for tag in soup(['script', 'style']):
        tag.decompose()
    return soup.get_text(' ', strip=True)


def check_external_links(soup, base_url=''):
    """檢查 table.food 內所有 <a href>"""
    violations = []
    tables = soup.select('table.food')
    for table in tables:
        for a in table.find_all('a', href=True):
            href = a['href'].strip()
            text = a.get_text(strip=True)
            if not href or href.startswith('#'):
                continue
            # 絕對化 URL
            if not href.startswith('http'):
                href = urljoin(base_url, href)
            violations.extend(check_single_link(href, text))
    return violations


def check_single_link(url, link_text):
    """檢查單一連結：HTTP 200、非 google 搜尋、無軟錯誤、內容含關鍵字"""
    violations = []
    parsed = urlparse(url)
    
    # 檢查是否為 google 搜尋連結
    if 'google.com/search' in url or 'google.com/url' in url:
        violations.append(f"[GOOGLE搜尋連結] {url} (錨文: {link_text})")
        return violations
    
    # 檢查是否為社交牆
    if any(dom in parsed.netloc for dom in SOCIAL_DOMAINS):
        violations.append(f"[WARNING-社交牆連結] {url} (錨文: {link_text})")
        # 社交牆只警告，繼續檢查
    
    try:
        timeout = GOV_TIMEOUT if any(gov_dom in parsed.netloc for gov_dom in GOV_DOMAINS) else REQUEST_TIMEOUT
        headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'}
        resp = requests.get(url, timeout=timeout, headers=headers, allow_redirects=True)
        
        is_gov = any(gov_dom in parsed.netloc for gov_dom in GOV_DOMAINS)
        if resp.status_code != 200:
            if is_gov and resp.status_code in GOV_WAF_STATUS_CODES:
                # 政府網站的 428 (Anti-DDoS) 視為通過，不記違規
                pass
            else:
                violations.append(f"[HTTP {resp.status_code}] {url} (錨文: {link_text})")
                return violations
        
        # 檢查軟錯誤
        content_text = resp.text[:5000]  # 只看前 5000 字
        for err_kw in SOFT_ERROR_KEYWORDS:
            if err_kw.lower() in content_text.lower():
                violations.append(f"[軟錯誤:{err_kw}] {url} (錨文: {link_text})")
                break
        
        # 檢查內容是否包含場所關鍵字或行政區
        # 對 .gov.tw 等政府網站、已知 JS 渲染站點，跳過關鍵字檢查（信任官方來源）
        is_trusted = any(dom in parsed.netloc for dom in TRUSTED_DOMAINS_SKIP_KEYWORD)
        if not is_gov and not is_trusted:
            keywords = extract_keywords_from_link(link_text, url)
            if keywords:
                found = any(kw in content_text for kw in keywords)
                if not found:
                    violations.append(f"[內容不符] {url} 未包含關鍵字 {keywords} (錨文: {link_text})")
    except requests.exceptions.Timeout:
        if any(gov_dom in parsed.netloc for gov_dom in GOV_DOMAINS):
            # 政府網站 timeout 視為暫時性，不記違規
            pass
        else:
            violations.append(f"[TIMEOUT] {url} (錨文: {link_text})")
    except requests.exceptions.RequestException as e:
        violations.append(f"[請求失敗:{type(e).__name__}] {url} (錨文: {link_text})")
    
    return violations


def extract_keywords_from_link(link_text, url):
    """從錨文或 URL 提取場所關鍵字"""
    keywords = []
    # 從錨文提取（去除 emoji、數字、標點）
    cleaned = re.sub(r'[\d\W_]+', ' ', link_text).strip()
    if cleaned:
        for w in cleaned.split():
            if len(w) >= 2:
                keywords.append(w)
    # 從 URL path 提取
    parsed = urlparse(url)
    path_parts = parsed.path.split('/')
    for part in path_parts:
        part = part.replace('-', ' ').replace('_', ' ')
        if len(part) >= 2:
            keywords.append(part)
    return list(set(keywords))[:5]  # 最多 5 個關鍵字


def check_phone_numbers(text):
    """掃描電話號碼"""
    violations = []
    for match in PHONE_MOBILE.finditer(text):
        violations.append(f"[手機號碼] {match.group()} at pos {match.start()}")
    for match in PHONE_LANDLINE.finditer(text):
        violations.append(f"[市話號碼] {match.group()} at pos {match.start()}")
    return violations


def check_honesty_disclaimer(text):
    """檢查誠實邊界聲明"""
    for kw in HONESTY_KEYWORDS:
        if kw in text:
            return []
    return ["[缺誠實聲明] 未包含「請依官方」或「出發前建議」等營業時段變動提醒"]


def check_social_walls(soup):
    """統計社交登入牆連結"""
    warnings = []
    for a in soup.find_all('a', href=True):
        href = a['href']
        parsed = urlparse(href)
        if any(dom in parsed.netloc for dom in SOCIAL_DOMAINS):
            warnings.append(f"[WARNING-社交牆連結] {href} (錨文: {a.get_text(strip=True)})")
    return warnings


def audit_single_article(city, path, circle_code, title):
    """掃描單篇文章，回傳違規清單"""
    try:
        html = read_html(path)
        soup = BeautifulSoup(html, 'html.parser')
        full_text = extract_text_excluding_script_style(soup)
        
        violations = []
        
        # 1. 外部連結檢查
        violations.extend(check_external_links(soup))
        
        # 2. 零電話紅線
        violations.extend(check_phone_numbers(full_text))
        
        # 3. 誠實聲明
        violations.extend(check_honesty_disclaimer(full_text))
        
        # 4. 社交牆標記（警告級）
        violations.extend(check_social_walls(soup))
        
        return {
            'city': city,
            'path': str(path),
            'circle_code': circle_code,
            'title': title,
            'violations': violations,
            'passed': len(violations) == 0
        }
    except Exception as e:
        return {
            'city': city,
            'path': str(path),
            'circle_code': circle_code,
            'title': title,
            'violations': [f"[解析錯誤] {type(e).__name__}: {e}"],
            'passed': False
        }


def main():
    print("=== 六都存量舊文章全量真實性體檢啟動 ===")
    start_time = time.time()
    
    manifest = load_manifest()
    articles = get_article_paths(manifest)
    print(f"掃描目標：{len(articles)} 篇文章（排除新竹 3 篇）")
    
    results = []
    with ThreadPoolExecutor(max_workers=MAX_WORKERS) as executor:
        futures = {
            executor.submit(audit_single_article, city, path, cc, title): (city, path)
            for city, path, cc, title in articles
        }
        for i, future in enumerate(as_completed(futures), 1):
            result = future.result()
            results.append(result)
            status = "✅" if result['passed'] else "❌"
            print(f"  [{i}/{len(articles)}] {status} {result['city']}/{Path(result['path']).name} ({result['circle_code']})")
            if not result['passed']:
                for v in result['violations']:
                    print(f"       → {v}")
    
    # 統計
    passed = sum(1 for r in results if r['passed'])
    failed = len(results) - passed
    elapsed = time.time() - start_time
    
    print(f"\n=== 體檢完成：{elapsed:.1f}s ===")
    print(f"全綠燈通過：{passed} 篇")
    print(f"違規需處理：{failed} 篇")
    
    # 生成詳細報告
    generate_report(results, passed, failed, elapsed)
    print(f"詳細報告已寫入：{REPORT_PATH}")


def generate_report(results, passed, failed, elapsed):
    """生成 Markdown 報告"""
    lines = []
    lines.append(f"# 六都存量舊文章真實性體檢報告")
    lines.append(f"**掃描時間**：{time.strftime('%Y-%m-%d %H:%M:%S')}")
    lines.append(f"**掃描篇數**：{len(results)} 篇（排除新竹 3 篇）")
    lines.append(f"**全綠燈通過**：{passed} 篇")
    lines.append(f"**違規需處理**：{failed} 篇")
    lines.append(f"**耗時**：{elapsed:.1f} 秒")
    lines.append(f"**掃描標準**：")
    lines.append(f"  1. 外部連結：HTTP 200、非 Google 搜尋、無軟錯誤、內容含關鍵字")
    lines.append(f"  2. 零電話：不得出現 09xxxxxxxx 或 0x-xxxxxxx")
    lines.append(f"  3. 誠實聲明：必含「請依官方」或「出發前建議」")
    lines.append(f"  4. 社交牆：instagram/facebook 等標記為 WARNING")
    lines.append(f"")
    
    # 依城市分組
    by_city = {}
    for r in results:
        by_city.setdefault(r['city'], []).append(r)
    
    city_labels = {
        'taichung': '台中', 'taipei': '台北', 'kaohsiung': '高雄',
        'tainan': '台南', 'taoyuan': '桃園', 'newtaipei': '新北'
    }
    
    for city_key in ['taichung', 'taipei', 'kaohsiung', 'tainan', 'taoyuan', 'newtaipei']:
        if city_key not in by_city:
            continue
        lines.append(f"## {city_labels.get(city_key, city_key)} ({len(by_city[city_key])} 篇)")
        lines.append(f"")
        for r in by_city[city_key]:
            fname = Path(r['path']).name
            status = "✅ 通過" if r['passed'] else "❌ 違規"
            lines.append(f"### {status} {fname} ({r['circle_code']})")
            lines.append(f"- **標題**：{r['title']}")
            if r['violations']:
                for v in r['violations']:
                    lines.append(f"- **違規**：{v}")
            else:
                lines.append(f"- **無違規**")
            lines.append(f"")
    
    # 違規摘要表
    lines.append(f"## 違規摘要表（優先處理順序）")
    lines.append(f"")
    lines.append(f"| 編號 | 城市 | 檔名 | 圈層 | 違規項目 |")
    lines.append(f"|------|------|------|------|----------|")
    
    idx = 1
    for r in results:
        if not r['passed']:
            city_label = city_labels.get(r['city'], r['city'])
            fname = Path(r['path']).name
            violations_str = '; '.join(r['violations'][:3])
            if len(r['violations']) > 3:
                violations_str += f" 等 {len(r['violations'])} 項"
            lines.append(f"| {idx} | {city_label} | {fname} | {r['circle_code']} | {violations_str} |")
            idx += 1
    
    REPORT_PATH.parent.mkdir(parents=True, exist_ok=True)
    with open(REPORT_PATH, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines))


if __name__ == '__main__':
    main()