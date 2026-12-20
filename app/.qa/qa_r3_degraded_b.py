"""Round-3 Round2 复验：断网降级（空态不回退旧 3 条）+ 冷却期内不重复重试"""
import json
import re

from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:4173"
out = []


def say(ok, name, detail=""):
    out.append(f"{'PASS' if ok else 'FAIL'} | {name}" + (f" | {detail}" if detail else ""))


with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", headless=True)
    ctx = browser.new_context(viewport={"width": 1500, "height": 1000})
    page = ctx.new_page()
    hits = []

    def route_handler(route):
        hits.append(route.request.url)
        route.abort()

    # 全新会话：先正常生成 3 条（建立"旧 3 条"背景）
    page.goto(f"{BASE}/topics", wait_until="domcontentloaded")
    page.wait_for_timeout(7000)
    pool0 = page.evaluate("() => JSON.parse(localStorage.getItem('daily_topics_v1')).data")
    out.append(f"  正常生成：items={len(pool0['items'])} degraded={pool0['degraded']} focusCursor={pool0.get('focusCursor')}")

    # 断网后点「换一批」→ 真网络异常 → degraded 空池
    page.route("**/api/engine/topics", route_handler)
    page.get_by_role("button", name=re.compile("换一批")).first.click()
    page.wait_for_timeout(6000)
    pool1 = page.evaluate("() => JSON.parse(localStorage.getItem('daily_topics_v1')).data")
    say(pool1["degraded"] is True and len(pool1["items"]) == 0, "断网（真网络异常）→ degraded 空池", f"degraded={pool1['degraded']} items={len(pool1['items'])}")
    txt = page.inner_text("body")
    say("联网不可用" in txt, "UI 明示「联网不可用…已标记降级」横幅", "")
    say("今日暂无可用选题（联网降级）" in txt, "degraded + 空池时显示降级空态（不回退旧 3 条）", "")
    links = page.evaluate("() => Array.from(document.querySelectorAll('a[href^=\"http\"]')).length")
    out.append(f"  降级空态下页面 http 来源链接数：{links}（旧 3 条是否仍展示）")
    say(links == 0, "降级空态下不展示旧选题来源链接（不冒充当日新选题）", f"links={links}")
    page.screenshot(path=".qa/shot-r3b-degraded-empty.png")

    # 冷却期内：刷新页面不再打网络
    before = len(hits)
    page.reload(wait_until="domcontentloaded")
    page.wait_for_timeout(6000)
    say(len(hits) == before, "冷却期内刷新页面不重复请求 /api/engine/topics", f"请求数 {before} → {len(hits)}")
    pool2 = page.evaluate("() => JSON.parse(localStorage.getItem('daily_topics_v1')).data")
    say(pool2["degraded"] is True, "冷却期内保持降级态（不打无用请求）", f"degraded={pool2['degraded']} generatedAt={pool2['generatedAt']}")

    # 冷却到期（回拨 generatedAt 30 分钟）→ 恢复联网后重新生成并自愈
    page.unroute("**/api/engine/topics")
    page.evaluate(
        """() => {
        const raw = JSON.parse(localStorage.getItem('daily_topics_v1'));
        raw.data.generatedAt = new Date(Date.now() - 30 * 60 * 1000).toISOString();
        localStorage.setItem('daily_topics_v1', JSON.stringify(raw));
    }"""
    )
    page.reload(wait_until="domcontentloaded")
    page.wait_for_timeout(7500)
    pool3 = page.evaluate("() => JSON.parse(localStorage.getItem('daily_topics_v1')).data")
    say(pool3["degraded"] is False and len(pool3["items"]) > 0, "冷却到期 + 联网恢复 → 自动重新生成并自愈", f"degraded={pool3['degraded']} items={len(pool3['items'])}")

    browser.close()

print("\n".join(out))
