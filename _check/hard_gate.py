#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Circle Board 硬驗收腳本 (hard_gate.py)
零 LLM 依賴，只用標準庫 + playwright + requests
四道死鎖檢查，任一失敗即退出碼 1 並寫入 error.log
"""

import sys
import re
import asyncio
import logging
from pathlib import Path
from urllib.parse import urljoin, urlparse

try:
    import requests
    from playwright.async_api import async_playwright
except ImportError as e:
    print(f"[FATAL] 缺少依賴: {e}，請先安裝 playwright 與 requests", file=sys.stderr)
    sys.exit(1)

# 設定日誌
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s %(levelname)s %(message)s',
    handlers=[
        logging.FileHandler('error.log', encoding='utf-8'),
        logging.StreamHandler(sys.stdout)
    ]
)
log = logging.getLogger('hard_gate')

# 正則表達式
PHONE_MOBILE_RE = re.compile(r'09\d{8}')
PHONE_LANDLINE_RE = re.compile(r'0\d{1,2}-\d{6,8}')
HONEST_BOUNDARY_KEYWORDS = ['請依官方', '出發前建議', '營業時段', '最新公告', '官方最新']
GOOGLE_SEARCH_RE = re.compile(r'https?://(?:www\.)?google\.com/(?:search|maps/search)', re.I)

class HardGateError(Exception):
    """驗收失敗例外"""
    pass

def strip_scripts_styles(html: str) -> str:
    """移除 <script> 和 <style> 標籤內容，避免誤判"""
    html = re.sub(r'<script[^>]*>.*?</script>', '', html, flags=re.DOTALL | re.IGNORECASE)
    html = re.sub(r'<style[^>]*>.*?</style>', '', html, flags=re.DOTALL | re.IGNORECASE)
    return html

def check_zero_phone(html: str) -> list:
    """檢查零電話號碼紅線（排除 script/style）"""
    clean_html = strip_scripts_styles(html)
    violations = []
    for m in PHONE_MOBILE_RE.finditer(clean_html):
        violations.append(f"手機號碼: {m.group()} at pos {m.start()}")
    for m in PHONE_LANDLINE_RE.finditer(clean_html):
        violations.append(f"市話號碼: {m.group()} at pos {m.start()}")
    return violations

def check_honest_boundary(html: str) -> bool:
    """檢查誠實邊界聲明"""
    clean_html = strip_scripts_styles(html)
    for kw in HONEST_BOUNDARY_KEYWORDS:
        if kw in clean_html:
            return True
    return False

async def check_external_links(html: str, base_url: str = '') -> list:
    """解析 table.food 中的所有 <a href>，發送真實 HTTP GET 驗證"""
    from bs4 import BeautifulSoup
    
    soup = BeautifulSoup(html, 'html.parser')
    table = soup.find('table', class_='food')
    if not table:
        return ["找不到 table.food，無法驗證外部連結"]
    
    links = table.find_all('a', href=True)
    if not links:
        return ["table.food 內無 <a href> 連結"]
    
    violations = []
    for a in links:
        href = a['href'].strip()
        if not href or href.startswith('#') or href.startswith('javascript:'):
            continue
        
        # 絕對網址處理
        if base_url and not href.startswith(('http://', 'https://')):
            href = urljoin(base_url, href)
        
        # 禁止 google.com/search 或 maps/search
        if GOOGLE_SEARCH_RE.search(href):
            violations.append(f"禁止的 Google 搜尋結果頁: {href}")
            continue
        
        # 決定 timeout：.gov.tw 放寬至 25 秒，其他 10 秒
        is_gov_tw = 'gov.tw' in urlparse(href).netloc
        timeout_sec = 25 if is_gov_tw else 10
        
        # 真實 HTTP GET 請求
        try:
            resp = requests.get(href, timeout=timeout_sec, allow_redirects=True, headers={
                'User-Agent': 'Mozilla/5.0 (compatible; CircleBoardHardGate/1.0)'
            }, verify=False)
            # 軟錯誤關鍵字檢查
            soft_error_keywords = ['Request Rejected', 'Access Denied', '404 Not Found', '403 Forbidden', '500 Internal Server Error', 'The requested URL was not found']
            content_text = resp.text[:5000]  # 只檢查前 5000 字
            soft_errors = [kw for kw in soft_error_keywords if kw.lower() in content_text.lower()]
            
            if resp.status_code == 403:
                violations.append(f"HTTP 403 (防爬蟲需人工複檢): {href}")
            elif resp.status_code != 200:
                violations.append(f"HTTP {resp.status_code} 非 200: {href}")
            elif soft_errors:
                violations.append(f"HTTP 200 但含軟錯誤關鍵字 {soft_errors}: {href}")
            else:
                # 驗證內容包含關鍵字（行政區名稱或場所核心關鍵字）
                link_text = a.get_text(strip=True)
                if link_text and link_text not in content_text:
                    log.warning(f"連結文字 '{link_text}' 未在目標頁面發現: {href}")
                log.info(f"OK HTTP 200: {href}")
        except requests.RequestException as e:
            violations.append(f"連線失敗: {href} ({e})")
    
    return violations

async def check_mobile_ui_no_overflow(html_path: str) -> list:
    """Playwright 390x844 手機版零破版檢測"""
    violations = []
    
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(
            viewport={'width': 390, 'height': 844},
            device_scale_factor=2,
            is_mobile=True,
            has_touch=True
        )
        page = await context.new_page()
        
        # 載入本地檔案
        file_url = Path(html_path).resolve().as_uri()
        await page.goto(file_url, wait_until='networkidle', timeout=30000)
        
        # 1. 檢查水平溢出
        overflow = await page.evaluate("""() => {
            const doc = document.documentElement;
            return doc.scrollWidth > window.innerWidth + 1;
        }""")
        if overflow:
            violations.append("水平溢出: document.scrollWidth > window.innerWidth + 1")
        
        # 2. 檢查圖片破圖
        broken_imgs = await page.evaluate("""() => {
            const imgs = Array.from(document.images);
            return imgs.filter(img => img.naturalWidth === 0 || img.naturalHeight === 0).map(img => img.src);
        }""")
        for src in broken_imgs:
            violations.append(f"破圖 (naturalWidth=0): {src}")
        
        # 3. 檢查 SVG 尺寸為零
        zero_svgs = await page.evaluate("""() => {
            const svgs = Array.from(document.querySelectorAll('svg'));
            return svgs.filter(svg => {
                const rect = svg.getBoundingClientRect();
                return rect.width === 0 || rect.height === 0;
            }).map(svg => svg.outerHTML.substring(0, 120));
        }""")
        for svg_html in zero_svgs:
            violations.append(f"SVG 尺寸為零: {svg_html}...")
        
        await browser.close()
    
    return violations

async def run_hard_gate(html_path: str):
    """執行四道死鎖檢查"""
    log.info(f"=== 開始硬驗收: {html_path} ===")
    
    # 讀取 HTML
    try:
        html = Path(html_path).read_text(encoding='utf-8')
    except Exception as e:
        log.error(f"讀取檔案失敗: {e}")
        return False
    
    all_violations = []
    
    # 1. 外部官方連結真實連網驗證
    log.info("[1/4] 驗證外部官方連結...")
    link_violations = await check_external_links(html)
    if link_violations:
        all_violations.extend([f"外部連結: {v}" for v in link_violations])
    
    # 2. 零電話號碼紅線
    log.info("[2/4] 掃描電話號碼紅線...")
    phone_violations = check_zero_phone(html)
    if phone_violations:
        all_violations.extend([f"電話紅線: {v}" for v in phone_violations])
    
    # 3. 誠實邊界聲明
    log.info("[3/4] 檢查誠實邊界聲明...")
    if not check_honest_boundary(html):
        all_violations.append("誠實邊界聲明缺失: 未發現「請依官方」或「出發前建議」等關鍵字")
    
    # 4. 手機版 UI 像素級零破版
    log.info("[4/4] Playwright 手機版零破版檢測...")
    ui_violations = await check_mobile_ui_no_overflow(html_path)
    if ui_violations:
        all_violations.extend([f"UI破版: {v}" for v in ui_violations])
    
    # 結果輸出
    if all_violations:
        log.error(f"=== 硬驗收失敗，共 {len(all_violations)} 項違規 ===")
        for v in all_violations:
            log.error(f"  - {v}")
        return False
    else:
        log.info("=== 硬驗收全部通過 ✅ ===")
        return True

def main():
    if len(sys.argv) < 2:
        print("用法: python hard_gate.py <article_html_path>", file=sys.stderr)
        sys.exit(1)
    
    html_path = sys.argv[1]
    if not Path(html_path).exists():
        print(f"檔案不存在: {html_path}", file=sys.stderr)
        sys.exit(1)
    
    success = asyncio.run(run_hard_gate(html_path))
    sys.exit(0 if success else 1)

if __name__ == '__main__':
    main()