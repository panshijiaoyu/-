"""Round-3 浏览器验证 3：小红书工作台装载后的卡片数 / 导出按钮阻断原因 / 改文案不改图（UI 层）"""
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
    errs = []
    page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errs.append(str(e)))

    # 先探测：全新会话直接进 /xhs，下拉是否可直接选
    page.goto(f"{BASE}/xhs", wait_until="domcontentloaded")
    page.wait_for_timeout(4000)
    opts = page.evaluate("() => Array.from(document.querySelectorAll('select')[0].options).map(o => ({t: o.textContent.trim().slice(0,26), d: o.disabled}))")
    out.append(f"  全新会话 /xhs 下拉：{json.dumps(opts, ensure_ascii=False)}")
    say(any(not o["d"] and o["t"] for o in opts), "全新会话直接进 /xhs 即可选题（无需先经 /topics）", f"可选 {sum(1 for o in opts if not o['d'])} 项")
    # 先去 /topics 触发当日池
    page.goto(f"{BASE}/topics", wait_until="domcontentloaded")
    page.wait_for_timeout(6500)
    page.goto(f"{BASE}/xhs", wait_until="domcontentloaded")
    page.wait_for_timeout(3500)
    sel = page.locator("select").first
    opts2 = page.evaluate("() => Array.from(document.querySelectorAll('select')[0].options).map(o => ({t: o.textContent.trim().slice(0,26), d: o.disabled}))")
    out.append(f"  经 /topics 后 /xhs 下拉：{json.dumps(opts2, ensure_ascii=False)}")
    sel.select_option(index=1)
    page.wait_for_timeout(3000)
    raw = page.evaluate("() => localStorage.getItem('xhs_workbench_v1')")
    wbs = json.loads(raw)["data"] if raw else {}
    key = list(wbs.keys())[0] if wbs else None
    wb = wbs[key] if key else None
    say(bool(wb), "选择选题后自动装载工作台并落盘 xhs_workbench_v1", f"topic={key} cards={len(wb['cards']) if wb else 0}")
    if wb:
        say(len(wb["cards"]) >= 5, "装载后卡片数 ≥5（FR-75 ②：5~6 张）", f"cards={len(wb['cards'])} kinds={[c['kind'] for c in wb['cards']]}")
        say(all(bool(c.get("renderText", {}).get("title")) for c in wb["cards"]), "每张卡片都有 renderText 文字层（文字与画面分离）", "")
        say(len(wb["tags"]) <= 10, "话题 ≤10", f"tags={len(wb['tags'])}")
        say(wb["title"] and len(wb["title"]) <= 20, "标题 ≤20 字", f"title={wb['title']} ({len(wb['title'])})")

    # 导出按钮状态与原因
    exp = page.get_by_role("button", name=re.compile("导出包"))
    say(exp.count() == 1, "存在「导出包（导出≠发布）」按钮", f"count={exp.count()}")
    if exp.count() == 1:
        title = exp.first.get_attribute("title") or ""
        out.append(f"  导出按钮 disabled={exp.first.is_disabled()} title={title[:120]}")

    # 卡片级编辑：改标题后图片字段不变（UI 层）
    cb = page.locator('button[title^="01 "]')
    if cb.count() > 0:
        cb.first.click()
        page.wait_for_timeout(1200)
        before = page.evaluate("() => JSON.parse(localStorage.getItem('xhs_workbench_v1')).data")
        k0 = list(before.keys())[0]
        c0 = before[k0]["cards"][0]
        inp = page.locator("input").first
        title_before = page.evaluate("() => document.body.innerText.match(/卡片 1 \\/ \\d+/)?.[0]")
        out.append(f"  编辑器标题：{title_before}")
        # 修改卡片标题输入框（CardEditor title input）
        tinput = page.locator("label", has_text="卡片标题").locator("input")
        say(tinput.count() >= 1, "卡片编辑区有「卡片标题（≤20 字）」输入框", f"count={tinput.count()}")
        tinput.fill("QA 浏览器改标题")
        page.wait_for_timeout(1200)
        after = page.evaluate("() => JSON.parse(localStorage.getItem('xhs_workbench_v1')).data")
        c1 = after[k0]["cards"][0]
        say(c1["title"] == "QA 浏览器改标题" and c1["renderText"]["title"] == "QA 浏览器改标题", "UI 改标题即时写回工作台与 renderText", f"{c1['title']}")
        say(c1.get("imageUrl") == c0.get("imageUrl") and c1.get("assetId") == c0.get("assetId") and c1.get("assetSource") == c0.get("assetSource"), "改文案不重置图片（assetId/imageUrl/assetSource 未变）", f"{c0.get('assetSource')} → {c1.get('assetSource')}")
    else:
        say(False, "右栏卡片缩略图可点击进入卡片编辑", "未找到 01 编号按钮")

    # 左栏文案：实时字数
    body = page.inner_text("body")
    say(bool(re.search(r"\d+\s*/\s*20", body)), "左栏显示实时字数计数（如 x/20）", "")
    say("个人号" in body or "纯知识科普" in body, "标注个人号定位「纯知识科普 · 不营销 / 不导流 / 不卖课」（FR-74 ③）", "")
    say(not errs, "控制台无 error", "; ".join(errs[:2]))
    browser.close()

print("\n".join(out))
