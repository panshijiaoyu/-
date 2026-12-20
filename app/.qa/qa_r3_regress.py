"""Round-3 浏览器验证 6：既有基线回归（分享只读 / VIEWER 只读 / 新增按钮禁写）"""
import re

from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:4173"
out = []


def say(ok, name, detail=""):
    out.append(f"{'PASS' if ok else 'FAIL'} | {name}" + (f" | {detail}" if detail else ""))


with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", headless=True)
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    page = ctx.new_page()
    errs = []
    page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errs.append(str(e)))

    # 分享页只读
    page.goto(f"{BASE}/share/s2026banker", wait_until="domcontentloaded")
    page.wait_for_timeout(2500)
    stats = page.evaluate(
        "() => ({btn: document.querySelectorAll('button').length, inp: document.querySelectorAll('input,textarea,select').length, editable: document.querySelectorAll('[contenteditable=true]').length})"
    )
    say(stats["btn"] == 0 and stats["inp"] == 0 and stats["editable"] == 0, "分享页只读（0 button / 0 input / 0 editable）", str(stats))
    page.goto(f"{BASE}/share/invalid-token-xyz", wait_until="domcontentloaded")
    page.wait_for_timeout(1500)
    say("失效" in page.inner_text("body"), "无效分享 token 显示失效页", "")

    # VIEWER 只读
    page.goto(f"{BASE}/topics", wait_until="domcontentloaded")
    page.wait_for_timeout(7000)
    page.evaluate(
        """() => { const raw = JSON.parse(localStorage.getItem('wxops:v1')); raw.state.role = 'VIEWER'; localStorage.setItem('wxops:v1', JSON.stringify(raw)); }"""
    )
    page.goto(f"{BASE}/topics", wait_until="domcontentloaded")
    page.wait_for_timeout(4000)
    b1 = page.get_by_role("button", name=re.compile("换一批"))
    a1 = page.get_by_role("button", name=re.compile("采纳并创作"))
    say(b1.count() >= 1 and b1.first.is_disabled(), "VIEWER 下「换一批」禁用", f"count={b1.count()}")
    say(a1.count() >= 1 and a1.first.is_disabled(), "VIEWER 下「采纳并创作」禁用", f"count={a1.count()}")
    page.goto(f"{BASE}/materials", wait_until="domcontentloaded")
    page.wait_for_timeout(3500)
    dis = page.get_by_role("button", name=re.compile("禁用|启用"))
    say(dis.count() >= 1 and dis.first.is_disabled(), "VIEWER 下素材「禁用/启用」禁用", f"count={dis.count()}")
    page.goto(f"{BASE}/xhs", wait_until="domcontentloaded")
    page.wait_for_timeout(3500)
    one = page.get_by_role("button", name=re.compile("一键出笔记"))
    say(one.count() >= 1 and one.first.is_disabled(), "VIEWER 下「一键出笔记」禁用", f"count={one.count()}")
    say(not errs, "控制台无 error", "; ".join(errs[:2]))
    browser.close()

print("\n".join(out))
