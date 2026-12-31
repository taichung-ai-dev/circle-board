#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Tactical HUD 4-size E2E（Circle_Board）

驗收範圍：
  - 390×844 / 430×932 / 360×800 / 1440×900
  - 模擬安全區 top: 59px / bottom: 34px、呼吸餘白 24px
  - 百寶箱（#cbQuickActions .cb-quick-panel）、私訊收件匣（#dmPanel）、
    作品集（.addon-folio-shell.cb-tactical-hud）三大面板
  - width = min(94vw, 680px)；height <= min(86dvh, 100dvh - safe - 24px)
  - 零水平溢出、零按鈕被遮擋、點背景遮罩秒關、__cbScrollLock 鎖定後方頁

用法：
  python3 scripts/verify_tactical_hud.py
"""

from __future__ import annotations

import http.server
import json
import pathlib
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[1]
SAFE_TOP = 59
SAFE_BOTTOM = 34
BREATH = 24
VIEWPORTS = [(390, 844), (430, 932), (360, 800), (1440, 900)]
EVIDENCE = ROOT / "tactical_hud_evidence.json"

# 只覆寫高度；寬度與結束邊界仍由 index.html / addon.js 的共用規則決定。
HEIGHT_OVERRIDE = f"""
.cb-tactical-hud, .dm-panel.cb-tactical-hud,
#cbQuickActions .cb-quick-panel.cb-tactical-hud,
.addon-folio-shell.cb-tactical-hud {{
  height: min(86dvh, calc(100dvh - {SAFE_TOP}px - {SAFE_BOTTOM}px - {BREATH}px));
}}
"""


def start_server():
    class QuietHandler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(ROOT), **kwargs)

        def log_message(self, fmt, *args):  # noqa: D401
            return

    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), QuietHandler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, srv.server_address[1]


def rect(page, selector: str):
    return page.evaluate(
        """(sel) => {
          const e = document.querySelector(sel);
          if (!e) return null;
          const r = e.getBoundingClientRect();
          const cs = getComputedStyle(e);
          return {
            x: r.x, y: r.y, w: r.width, h: r.height,
            right: r.right, bottom: r.bottom,
            sw: e.scrollWidth, cw: e.clientWidth,
            sh: e.scrollHeight, ch: e.clientHeight,
            display: cs.display, flex: cs.flex, overflowY: cs.overflowY,
          };
        }""",
        selector,
    )


def scrollbar_state(page, selectors: list[str]):
    return page.evaluate(
        """(sels) => {
          const out = {};
          for (const sel of sels) {
            const el = document.querySelector(sel);
            if (!el) { out[sel] = null; continue; }
            const cs = getComputedStyle(el);
            out[sel] = {
              scrollbarWidth: cs.scrollbarWidth,
              msOverflowStyle: cs.msOverflowStyle,
              overflowY: cs.overflowY,
              touchAction: cs.touchAction,
              overscrollBehavior: cs.overscrollBehavior,
            };
          }
          out.__webkit = [];
          for (const sheet of document.styleSheets) {
            try {
              for (const rule of sheet.cssRules) {
                if (rule.selectorText && rule.selectorText.includes('::-webkit-scrollbar')
                    && rule.style.display === 'none' && rule.style.width === '0px'
                    && rule.style.height === '0px') {
                  out.__webkit.push({selectorText: rule.selectorText, cssText: rule.style.cssText});
                }
              }
            } catch (e) { /* cross-origin sheet */ }
          }
          return out;
        }""",
        selectors,
    )


def fully_visible_buttons(page, root_selector: str, area_selector: str,
                         only_fixed: bool = False, scroll: bool = False):
    """回傳在捲動區 / 固定列內完整可見且未被遮擋的 button。"""
    return page.evaluate(
        """([rootSel, areaSel, onlyFixed, scroll]) => {
          const root = document.querySelector(rootSel);
          if (!root) return [];
          if (scroll) {
            const scroller = root.closest('.cb-quick-body, .addon-folio-body');
            if (scroller) scroller.scrollTop = scroller.scrollHeight;
          }
          const area = document.querySelector(areaSel);
          if (!area) return [];
          const pr = area.getBoundingClientRect();
          const out = [];
          root.querySelectorAll('button').forEach((b) => {
            const r = b.getBoundingClientRect();
            const cs = getComputedStyle(b);
            if (cs.display === 'none' || cs.visibility === 'hidden' || r.width <= 0 || r.height <= 0) return;
            if (onlyFixed) {
              const fixedAncestor = !!(b.closest('.cb-quick-head, .cb-quick-footer, .addon-folio-topbar, .addon-folio-foot'));
              if (!fixedAncestor) return;
            }
            // 只檢查完整落在捲動區內的按鈕；部分被裁切的不是「遮擋」問題。
            if (r.top < pr.top - 0.5 || r.bottom > pr.bottom + 0.5) return;
            if (r.left < pr.left - 0.5 || r.right > pr.right + 0.5) return;
            const el = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
            const top = el ? (el === b || b.contains(el) || el.contains(b)) : false;
            out.push({id: b.id, text: b.textContent.trim().slice(0, 24), top, hit: el ? (el.id || el.tagName) : null});
          });
          return out;
        }""",
        [root_selector, area_selector, only_fixed, scroll],
    )


def assert_size(page, w: int, h: int, failures: list[str]) -> dict:
    expected_w = min(0.94 * w, 680)
    expected_h = min(0.86 * h, h - SAFE_TOP - SAFE_BOTTOM - BREATH)

    def check(name: str, cond: bool, detail=None):
        if not cond:
            failures.append(f"{w}x{h}: {name} :: {detail}")

    # ---------- 百寶箱 ----------
    page.evaluate("window.openQuickActions()")
    page.wait_for_function("document.querySelector('#cbQuickActions[open]') !== null", timeout=5000)
    page.wait_for_timeout(250)

    q = rect(page, "#cbQuickActions .cb-quick-panel")
    qh = rect(page, "#cbQuickActions .cb-quick-head")
    qb = rect(page, "#cbQuickActions .cb-quick-body")
    qf = rect(page, "#cbQuickActions .cb-quick-footer")
    check("quick panel exists", q is not None, q)
    check("quick width min(94vw,680)", q and abs(q["w"] - expected_w) <= 1.5, q and q["w"])
    check("quick height <= 86dvh safe", q and abs(q["h"] - expected_h) <= 1.5, q and q["h"])
    check("quick inside safe area",
          q and q["x"] >= -0.5 and q["y"] >= SAFE_TOP - 1.5 and q["right"] <= w + 0.5 and q["bottom"] <= h - SAFE_BOTTOM + 1.5,
          q and (q["x"], q["y"], q["right"], q["bottom"]))
    check("quick no h overflow",
          q and q["sw"] <= q["cw"] + 0.5 and qb and qb["sw"] <= qb["cw"] + 0.5 and qf and qf["sw"] <= qf["cw"] + 0.5,
          q and (q["sw"], q["cw"]) + (qb and (qb["sw"], qb["cw"])) + (qf and (qf["sw"], qf["cw"])))
    check("quick body scrollable", qb and qb["sh"] > qb["ch"] + 1, qb and (qb["sh"], qb["ch"]))
    check("quick header/body/footer order",
          qh and qb and qf and qh["bottom"] <= qb["y"] + 0.5 and qb["bottom"] <= qf["y"] + 0.5 and qf["bottom"] <= q["bottom"] + 1,
          qh and qb and qf and (qh["bottom"], qb["y"], qb["bottom"], qf["y"], qf["bottom"], q["bottom"]))
    fixed_q = fully_visible_buttons(page, "#cbQuickActions .cb-quick-panel", "#cbQuickActions .cb-quick-panel", only_fixed=True)
    check("quick fixed buttons unobstructed", bool(fixed_q) and all(x["top"] for x in fixed_q), fixed_q)
    body_q = fully_visible_buttons(page, "#cbQuickActions .cb-quick-panel", "#cbQuickActions .cb-quick-body", only_fixed=False, scroll=True)
    check("quick content buttons unobstructed", bool(body_q) and all(x["top"] for x in body_q), body_q[-5:])
    qsb = scrollbar_state(page, ["#cbQuickActions .cb-quick-body"])["#cbQuickActions .cb-quick-body"]
    check("quick scrollbar hidden",
          qsb is not None and qsb["scrollbarWidth"] == "none" and qsb["overflowY"] == "auto"
          and qsb["touchAction"].find("pan-y") >= 0,
          qsb)
    check("quick scroll keeps wheel/touch", qsb is not None and qsb["overflowY"] == "auto" and qsb["touchAction"].find("pan-y") >= 0, qsb)

    lock_on = page.evaluate("window.__cbScrollLock.count") == 1
    check("quick scroll lock on", lock_on, page.evaluate("window.__cbScrollLock.count"))

    page.mouse.click(3, 3)
    page.wait_for_timeout(250)
    check("quick backdrop close", page.evaluate("!document.querySelector('#cbQuickActions[open]')"))
    check("quick lock released", page.evaluate("window.__cbScrollLock.count") == 0)
    check("quick body overflow restored", page.evaluate("getComputedStyle(document.body).overflow") in ("", "visible"),
          page.evaluate("getComputedStyle(document.body).overflow"))

    # ---------- 作品集 ----------
    page.evaluate("window.openCreatorPortfolio('00000000-0000-0000-0000-000000000000')")
    page.wait_for_function("document.querySelector('#addonPortfolioModal.flex') !== null", timeout=5000)
    page.wait_for_timeout(600)

    s = rect(page, ".addon-folio-shell.cb-tactical-hud")
    sb = rect(page, ".addon-folio-body")
    sf = rect(page, ".addon-folio-foot")
    sh = rect(page, ".addon-folio-topbar")
    check("portfolio shell exists", s is not None, s)
    check("portfolio width min(94vw,680)", s and abs(s["w"] - expected_w) <= 1.5, s and s["w"])
    check("portfolio height <= 86dvh safe", s and abs(s["h"] - expected_h) <= 1.5, s and s["h"])
    check("portfolio inside safe area",
          s and s["x"] >= -0.5 and s["y"] >= SAFE_TOP - 1.5 and s["right"] <= w + 0.5 and s["bottom"] <= h - SAFE_BOTTOM + 1.5,
          s and (s["x"], s["y"], s["right"], s["bottom"]))
    check("portfolio no h overflow",
          s and s["sw"] <= s["cw"] + 0.5 and sb and sb["sw"] <= sb["cw"] + 0.5 and sf and sf["sw"] <= sf["cw"] + 0.5,
          s and (s["sw"], s["cw"]) + (sb and (sb["sw"], sb["cw"])) + (sf and (sf["sw"], sf["cw"])))
    check("portfolio topbar/body/foot order",
          sh and sb and sf and sh["bottom"] <= sb["y"] + 0.5 and sb["bottom"] <= sf["y"] + 0.5 and sf["bottom"] <= s["bottom"] + 1,
          sh and sb and sf and (sh["bottom"], sb["y"], sb["bottom"], sf["y"], sf["bottom"], s["bottom"]))
    check("portfolio footer fixed", s and sf and abs(sf["bottom"] - s["bottom"]) < 2,
          s and sf and (sf["bottom"], s["bottom"]))
    check("portfolio body scrollable or fits", sb and sb["sh"] >= sb["ch"] - 1, sb and (sb["sh"], sb["ch"]))
    fixed_p = fully_visible_buttons(page, ".addon-folio-shell.cb-tactical-hud", ".addon-folio-shell.cb-tactical-hud", only_fixed=True)
    check("portfolio fixed buttons unobstructed", bool(fixed_p) and all(x["top"] for x in fixed_p), fixed_p)
    body_p = fully_visible_buttons(page, ".addon-folio-shell.cb-tactical-hud", ".addon-folio-body", only_fixed=False, scroll=True)
    check("portfolio content buttons unobstructed", bool(body_p) and all(x["top"] for x in body_p), body_p[-5:])

    lock_on = page.evaluate("window.__cbScrollLock.count") == 1
    check("portfolio scroll lock on", lock_on, page.evaluate("window.__cbScrollLock.count"))

    # 整頁作品集禁止「點背景即關閉」：先驗證背景點不關，再用 ✕ 收合
    page.mouse.click(3, 3)
    page.wait_for_timeout(250)
    check("portfolio does NOT close on backdrop click",
          page.evaluate("!document.querySelector('#addonPortfolioModal').classList.contains('hidden')"))
    page.locator("#addonPortfolioHeaderClose").click(timeout=5000)
    page.wait_for_timeout(250)
    check("portfolio closes via ✕", page.evaluate("document.querySelector('#addonPortfolioModal').classList.contains('hidden')"))
    check("portfolio lock released", page.evaluate("window.__cbScrollLock.count") == 0)

    # ---------- DM 收件匣 ----------
    page.evaluate("document.getElementById('dmPanel').classList.remove('hidden'); window.cbOpenDmHud();")
    page.wait_for_timeout(250)

    d = rect(page, "#dmPanel")
    dh = rect(page, "#dmPanel > .bg-sky-600")
    dm = rect(page, "#dmMessages")
    dc = rect(page, "#dmComposer")
    check("DM panel exists", d is not None, d)
    check("DM width min(94vw,680)", d and abs(d["w"] - expected_w) <= 1.5, d and d["w"])
    check("DM height <= 86dvh safe", d and abs(d["h"] - expected_h) <= 1.5, d and d["h"])
    check("DM inside safe area",
          d and d["x"] >= -0.5 and d["y"] >= SAFE_TOP - 1.5 and d["right"] <= w + 0.5 and d["bottom"] <= h - SAFE_BOTTOM + 1.5,
          d and (d["x"], d["y"], d["right"], d["bottom"]))
    check("DM messages flex 1", dm and dm["flex"].startswith("1 1"), dm and dm["flex"])
    check("DM messages height", dm and dm["h"] > 100, dm and dm["h"])
    check("DM header/messages/composer order",
          dh and dm and dc and dh["bottom"] <= dm["y"] + 0.5 and dm["bottom"] <= dc["y"] + 0.5 and dc["bottom"] <= d["bottom"] + 1,
          dh and dm and dc and (dh["bottom"], dm["y"], dm["bottom"], dc["y"], dc["bottom"], d["bottom"]))
    check("DM backdrop visible",
          page.evaluate("getComputedStyle(document.getElementById('dmBackdrop')).display === 'block'"))
    check("DM backdrop under panel",
          page.evaluate("Number(getComputedStyle(document.getElementById('dmBackdrop')).zIndex) < Number(getComputedStyle(document.querySelector('#dmPanel')).zIndex)"))
    check("DM scroll lock on", page.evaluate("window.__cbScrollLock.count") == 1, page.evaluate("window.__cbScrollLock.count"))
    check("DM body overflow hidden", page.evaluate("getComputedStyle(document.body).overflow") == "hidden")
    dsb = scrollbar_state(page, ["#dmMessages", ".cb-tactical-body"])["#dmMessages"]
    check("DM scrollbar hidden",
          dsb is not None and dsb["scrollbarWidth"] == "none" and dsb["overflowY"] == "auto"
          and dsb["touchAction"].find("pan-y") >= 0,
          dsb)
    check("DM scroll keeps wheel/touch", dsb is not None and dsb["overflowY"] == "auto" and dsb["touchAction"].find("pan-y") >= 0, dsb)
    wb = scrollbar_state(page, [])["__webkit"]
    check("webkit scrollbar hidden",
          bool(wb) and any('.cb-tactical-body::-webkit-scrollbar' in r["selectorText"]
                          for r in wb),
          wb[-3:])

    page.mouse.click(3, 3)
    page.wait_for_timeout(250)
    check("DM backdrop close",
          page.evaluate("document.getElementById('dmPanel').classList.contains('hidden') && document.getElementById('dmBackdrop').classList.contains('hidden')"))
    check("DM lock released", page.evaluate("window.__cbScrollLock.count") == 0)
    check("DM body overflow restored", page.evaluate("getComputedStyle(document.body).overflow") in ("", "visible"),
          page.evaluate("getComputedStyle(document.body).overflow"))

    # ---------- 全域水平溢出 ----------
    check("no page horizontal overflow",
          page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 0.5"),
          page.evaluate("[document.documentElement.scrollWidth, window.innerWidth]"))

    return {
        "viewport": f"{w}x{h}",
        "quick": {"w": q["w"] if q else None, "h": q["h"] if q else None,
                  "body_scrollable": bool(qb and qb["sh"] > qb["ch"] + 1)},
        "portfolio": {"w": s["w"] if s else None, "h": s["h"] if s else None,
                      "footer_fixed": bool(s and sf and abs(sf["bottom"] - s["bottom"]) < 2)},
        "dm": {"w": d["w"] if d else None, "h": d["h"] if d else None,
               "messages_h": dm["h"] if dm else None,
               "flex": dm["flex"] if dm else None},
        "expected": {"w": expected_w, "h": expected_h},
    }


def main() -> int:
    failures: list[str] = []
    rows: list[dict] = []

    # 靜態契約：共用公式、DM 遮罩、鎖/解鎖、四面板結構；不得留下舊 380px 迷你視窗。
    idx = (ROOT / "index.html").read_text(encoding="utf-8")
    addon = (ROOT / "addon.js").read_text(encoding="utf-8")
    formula = "calc(100dvh - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px) - 24px)"
    static_checks = {
        "shared HUD formula in index.html": formula in idx,
        "shared HUD formula in addon.js": formula in addon,
        "DM backdrop id in index.html": 'id="dmBackdrop"' in idx,
        "DM panel uses tactical HUD in index.html": 'class="dm-panel cb-tactical-hud hidden"' in idx,
        "DM open/close hooks in index.html": "cbOpenDmHud" in idx and "cbCloseDmHud" in idx,
        "addon HUD lock/unlock hooks": all(x in addon for x in ["cbLockHud", "cbUnlockHud", "cbLockPortfolioHud", "cbUnlockPortfolioHud"]),
        "portfolio shell/body/foot structure": all(x in addon for x in [".addon-folio-shell", ".addon-folio-body", ".addon-folio-foot"]),
        "portfolio close buttons wired": "addonPortfolioHeaderClose" in addon and "addonPortfolioFootClose" in addon,
        "no old 380px mini DM": "max-height:380px" not in idx and "max-height:380px" not in addon,
        "no DM mobile 12px patch": ".dm-panel.cb-tactical-hud{left:12px" not in idx,
    }
    for name, ok in static_checks.items():
        if not ok:
            failures.append("static: " + name)
    print("🔎 靜態契約:", "✅ PASS" if not failures else "❌ FAIL")
    if failures:
        for f in failures:
            print("   -", f)
        # 仍寫證據，便於追蹤
        EVIDENCE.write_text(json.dumps({"static_checks": static_checks, "failures": failures}, ensure_ascii=False, indent=2), encoding="utf-8")
        return 1

    srv, port = start_server()
    base = f"http://127.0.0.1:{port}"
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            for w, h in VIEWPORTS:
                ctx = browser.new_context(viewport={"width": w, "height": h},
                                         is_mobile=(w < 500), has_touch=(w < 500))
                page = ctx.new_page()
                page.goto(base + "/", wait_until="domcontentloaded", timeout=60000)
                page.wait_for_function(
                    "typeof window.openQuickActions === 'function' && "
                    "typeof window.openCreatorPortfolio === 'function' && "
                    "typeof window.cbOpenDmHud === 'function'",
                    timeout=30000,
                )
                page.add_style_tag(content=HEIGHT_OVERRIDE)
                rows.append(assert_size(page, w, h, failures))
                ctx.close()
            browser.close()
    finally:
        srv.shutdown()

    # ---------- 輸出 ----------
    print("\n=== Tactical HUD 4-size evidence ===")
    print(f"{'viewport':<12} {'quick':>16} {'portfolio':>18} {'DM':>16} {'result':<8}")
    for r in rows:
        q = r["quick"]
        p = r["portfolio"]
        d = r["dm"]
        print(f"{r['viewport']:<12} "
              f"{q['w']:>7.1f}x{q['h']:<7.1f} "
              f"{p['w']:>9.1f}x{p['h']:<7.1f} "
              f"{d['w']:>8.1f}x{d['h']:<7.1f} "
              f"{'PASS' if not failures else 'CHECK'}")
    print(f"\nExpected: w=min(94vw,680), h=min(86dvh, 100dvh - 59 - 34 - 24)")
    if failures:
        print("\n❌ FAILURES:")
        for f in failures:
            print("  -", f)
        EVIDENCE.write_text(json.dumps({"rows": rows, "failures": failures}, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"\nEvidence: {EVIDENCE}")
        return 1

    EVIDENCE.write_text(json.dumps({"rows": rows, "failures": []}, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\n✅ HUD 4/4 GREEN — zero horizontal overflow, zero obscured buttons, backdrop close, scroll lock paired.")
    print(f"Evidence: {EVIDENCE}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())