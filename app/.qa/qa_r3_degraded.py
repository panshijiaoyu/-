"""Round-3 浏览器验证 5：换一批失败后的页面状态（降级横幅 vs 仍展示旧 3 条）"""
import re

from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:4173"
out = []

with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", headless=True)
    ctx = browser.new_context(viewport={"width": 1500, "height": 1000})
    page = ctx.new_page()
    page.goto(f"{BASE}/topics", wait_until="domcontentloaded")
    page.wait_for_timeout(7000)
    page.get_by_role("button", name=re.compile("换一批")).first.click()
    page.wait_for_timeout(8000)
    txt = page.inner_text("body")
    out.append("---- 换一批后的页面关键文案 ----")
    for line in txt.split("\n"):
        if any(k in line for k in ["降级", "未生成", "来源待补", "今日 3 条", "今日推荐", "未返回", "已标记"]):
            out.append("  " + line.strip()[:150])
    cards = page.evaluate("() => Array.from(document.querySelectorAll('a[href^=\"http\"]')).length")
    out.append(f"  页面可点击来源链接数：{cards}")
    page.screenshot(path=".qa/shot-r3-topics-after-refresh.png", full_page=False)
    # 再刷新一次页面，观察是否每次进入都重试生成（degraded 状态未恢复）
    page.reload(wait_until="domcontentloaded")
    page.wait_for_timeout(7000)
    pool = page.evaluate("() => JSON.parse(localStorage.getItem('daily_topics_v1')).data")
    out.append(f"  刷新后当日池：degraded={pool['degraded']} items={len(pool['items'])} generatedAt={pool['generatedAt']}")
    out.append(f"  刷新后 toast/横幅：{'；'.join([l.strip() for l in page.inner_text('body').split(chr(10)) if ('降级' in l or '未生成' in l)][:2])[:200]}")
    browser.close()

print("\n".join(out))
