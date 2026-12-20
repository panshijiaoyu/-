"""Round-3 Round2：『重新装载』按钮 & VIEWER 只读 & 不一致提示"""
import json, re
from playwright.sync_api import sync_playwright
BASE = "http://127.0.0.1:4173"
out = []
def say(ok, n, d=""):
    out.append(f"{'PASS' if ok else 'FAIL'} | {n}" + (f" | {d}" if d else ""))
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True)
    ctx = b.new_context(viewport={"width": 1500, "height": 1000})
    page = ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.goto(f"{BASE}/topics", wait_until="domcontentloaded"); page.wait_for_timeout(7000)
    page.goto(f"{BASE}/xhs", wait_until="domcontentloaded"); page.wait_for_timeout(4000)
    reload_btn = page.get_by_role("button", name=re.compile("重新装载"))
    say(reload_btn.count() == 1, "存在「重新装载」按钮", f"count={reload_btn.count()}")
    page.get_by_role("button", name=re.compile("一键出笔记")).first.click()
    page.wait_for_timeout(11000)
    wb = page.evaluate("() => Object.values(JSON.parse(localStorage.getItem('xhs_workbench_v1')).data).map(w => w.cards.length)")
    say(6 in wb, "一键出笔记后工作台卡数为 6", f"workbenches={wb}")
    # 手工改标题 → 点重新装载 → 卡数仍 6 且保留文案
    page.locator('button[title^="01 "]').first.click(); page.wait_for_timeout(1000)
    page.locator('label', has_text="卡片标题").locator("input").fill("QA 重载不改文案")
    page.get_by_role("button", name=re.compile("重新装载")).first.click()
    page.wait_for_timeout(2500)
    kept = page.evaluate("() => { const w=Object.values(JSON.parse(localStorage.getItem('xhs_workbench_v1')).data); const hit=w.find(x=>x.cards.length===6); return hit ? {cards:hit.cards.length, first:hit.cards[0].title, title:hit.title} : null }")
    say(bool(kept) and kept["cards"] == 6, "点击重新装载后卡数仍 6（按最新笔记重建）", json.dumps(kept, ensure_ascii=False))
    # VIEWER 只读
    page.evaluate("""() => { const r=JSON.parse(localStorage.getItem('wxops:v1')); r.state.role='VIEWER'; localStorage.setItem('wxops:v1', JSON.stringify(r)); }""")
    page.reload(wait_until="domcontentloaded"); page.wait_for_timeout(4000)
    say(page.get_by_role("button", name=re.compile("重新装载")).first.is_disabled(), "VIEWER 下『重新装载』禁用", "")
    say(not errs, "无 pageerror", "; ".join(errs[:2]))
    b.close()
print("\n".join(out))
