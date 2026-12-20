"""Round-3 Round2 收尾：13 路由冒烟 + console/pageerror 监听"""
from playwright.sync_api import sync_playwright
BASE = "http://127.0.0.1:4173"
ROUTES = ["/", "/topics", "/compose", "/compose/ar_fund_vs_sec", "/materials", "/xhs", "/reference",
          "/publish", "/data", "/records", "/settings", "/share/s2026banker", "/share/invalid-token-xyz"]
rows = []
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True)
    ctx = b.new_context(viewport={"width": 1440, "height": 900})
    page = ctx.new_page()
    errs = []
    page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errs.append(str(e)))
    for r in ROUTES:
        errs.clear()
        page.goto(f"{BASE}{r}", wait_until="domcontentloaded")
        page.wait_for_timeout(2200)
        txt = page.inner_text("body")
        rows.append(f"{'PASS' if len(txt) > 150 and not errs else 'FAIL'} | {r} | text={len(txt)} errs={errs[:2]}")
    b.close()
print("\n".join(rows))
