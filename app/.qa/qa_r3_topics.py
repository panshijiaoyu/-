"""Round-3 浏览器验证 1：FR-71 每日选题（联网生成 / 同日不重复 / 换一批）"""
import json
import re
import sys
import time

from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:4173"
out = []


def say(ok, name, detail=""):
    out.append(f"{'PASS' if ok else 'FAIL'} | {name}" + (f" | {detail}" if detail else ""))


with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", headless=True)
    ctx = browser.new_context(viewport={"width": 1440, "height": 950})
    page = ctx.new_page()
    errs = []
    page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errs.append(str(e)))

    page.goto(f"{BASE}/topics", wait_until="domcontentloaded")
    page.wait_for_timeout(6000)
    body = page.inner_text("body")

    # 1. 自动生成 3 条
    links = page.eval_on_selector_all(
        "a[href^='http']", "els => els.map(e => ({href: e.getAttribute('href'), txt: e.innerText.trim().slice(0,40)}))"
    )
    say(len(links) >= 3, "进入 /topics 自动联网生成并展示可点击来源链接（≥3）", f"{len(links)} 链接; 例: {links[0] if links else None}")
    say(any("来源" in (l['txt'] or '') for l in links), "来源展示含站点/标题文案", " / ".join((l['txt'] or '')[:26] for l in links[:3]))
    say("联网" in body or "规则" in body, "选题展示生成引擎口径（联网 / 规则，H-19 降级不静默）", "")
    store = page.evaluate("() => localStorage.getItem('daily_topics_v1')")
    pool = json.loads(store)["data"] if store else {}
    say(bool(pool.get("items")) and len(pool["items"]) == 3, "daily_topics_v1 落盘 3 条索引", f"{json.dumps(pool, ensure_ascii=False)[:160]}")
    say(all(i.get("sourceUrl", "").startswith("http") for i in pool.get("items", [])), "3 条索引 100% 带 http 来源（H-15）", "")
    wx = page.evaluate("() => localStorage.getItem('wxops:v1')")
    say(wx is not None and "daily_topics_v1" not in (wx or ""), "wxops:v1 未被污染（独立命名空间）", f"len={len(wx or '')}")

    # 2. 同日再次进入不重复生成
    topics_before = page.evaluate("() => JSON.parse(localStorage.getItem('wxops:v1')).state.topics.length")
    page.reload(wait_until="domcontentloaded")
    page.wait_for_timeout(4500)
    topics_after = page.evaluate("() => JSON.parse(localStorage.getItem('wxops:v1')).state.topics.length")
    say(topics_before == topics_after, "同日刷新页面不重复生成选题（XF-12 ①）", f"topics {topics_before} → {topics_after}")

    # 3. 换一批（预期暴露缺陷：7 天去重 + 引擎 exclude → 0 新选题）
    before_titles = page.evaluate(
        "() => JSON.parse(localStorage.getItem('wxops:v1')).state.topics.slice(0,3).map(t=>t.title)"
    )
    btn = page.get_by_role("button", name=re.compile("换一批"))
    exists = btn.count() > 0
    say(exists, "存在「换一批」入口", f"count={btn.count()}")
    if exists:
        btn.first.click()
        page.wait_for_timeout(7000)
        toast = page.evaluate("() => document.body.innerText")
        toast_txt = [l for l in toast.split("\n") if ("选题" in l and ("未生成" in l or "降级" in l or "换一批" in l or "新选题" in l or "失败" in l))]
        after_titles = page.evaluate(
            "() => JSON.parse(localStorage.getItem('wxops:v1')).state.topics.slice(0,3).map(t=>t.title)"
        )
        pool_after = json.loads(page.evaluate("() => localStorage.getItem('daily_topics_v1')") or "{}").get("data", {})
        changed = before_titles != after_titles
        say(changed, "「换一批」产生新的 3 条选题（FR-71 辅助档 / XF-12）", f"新增={len(after_titles)-len(before_titles)} 池={json.dumps(pool_after, ensure_ascii=False)[:180]}")
        say(not pool_after.get("degraded", False), "换一批后当日池未被置为 degraded", f"degraded={pool_after.get('degraded')} items={len(pool_after.get('items', []))}")
        out.append(f"  UI 文案：{' / '.join(toast_txt[:3])[:200]}")

    say(not errs, "控制台无 console error / pageerror", "; ".join(errs[:2]))

    # 4. 其它路由冒烟
    for route in ["/", "/compose", "/materials", "/xhs", "/publish", "/data", "/records", "/settings", "/share/s2026banker"]:
        e2 = []
        page.on("pageerror", lambda e: e2.append(str(e)))
        page.goto(f"{BASE}{route}", wait_until="domcontentloaded")
        page.wait_for_timeout(2200)
        txt = page.inner_text("body")
        ok = len(txt) > 200
        say(ok, f"路由 {route} 正常渲染", f"text={len(txt)} errs={len(e2)}")

    browser.close()

print("\n".join(out))
