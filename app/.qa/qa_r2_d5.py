"""Round-2 单独重跑 D5：VIEWER 只读（页面用 domcontentloaded + 显式等待，避免 networkidle 抖动）"""
import re
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:5173"

with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True)
    ctx = b.new_context(viewport={"width": 1440, "height": 900})
    page = ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append("pageerror:" + str(e)))
    page.on("console", lambda m: errs.append("console:" + m.text) if m.type == "error" else None)
    page.set_default_timeout(15000)

    page.goto(BASE + "/settings", wait_until="domcontentloaded")
    page.wait_for_timeout(500)
    page.get_by_role("button", name=re.compile("查看者 VIEWER")).click()
    page.wait_for_timeout(400)
    top = page.locator("header").inner_text()

    page.goto(BASE + "/compose/ar_monthly_plan", wait_until="domcontentloaded")
    page.wait_for_timeout(600)
    r = {
        "header": "只读模式" in top,
        "title": page.locator('input[placeholder="输入文章标题"]').is_disabled(),
        "body": page.locator("section:has-text('结构化正文')").last.locator("textarea").first.is_disabled(),
        "style": page.locator("section:has-text('排版风格')").get_by_role("button").first.is_disabled(),
        "submit": page.get_by_role("button", name="提交人工复核").is_disabled(),
        "ready": page.get_by_role("button", name="设为可发布").is_disabled(),
        "factbtn": page.get_by_role("button", name="事实核查", exact=True).first.is_disabled(),
        "compbtn": page.get_by_role("button", name="合规预检", exact=True).first.is_disabled(),
    }
    page.get_by_role("button", name="事实 / 合规 / 发布设置").click()
    page.wait_for_timeout(250)
    ps = page.locator("aside.fade-in")
    ps.get_by_role("button", name="发布设置").click()
    page.wait_for_timeout(250)
    r["reject"] = ps.get_by_role("button", name="退回修改").is_disabled()
    r["revert"] = ps.get_by_role("button", name="转为草稿").is_disabled()
    r["schedule"] = ps.get_by_role("button", name="排期").is_disabled()
    r["share"] = ps.get_by_role("button", name=re.compile("生成只读分享链接|撤销")).first.is_disabled()
    r["ai"] = ps.locator("input[type=checkbox]").first.is_disabled()
    ps.get_by_role("button", name="关闭").click()
    page.wait_for_timeout(200)

    page.goto(BASE + "/", wait_until="domcontentloaded")
    page.wait_for_timeout(700)
    dash_adopt = page.get_by_role("button", name="采纳并创作").first.is_disabled()
    dash_ignore = page.get_by_role("button", name="忽略").first.is_disabled()

    page.goto(BASE + "/materials", wait_until="domcontentloaded")
    page.wait_for_timeout(900)
    mat_del = page.locator('button[title*="删除配图"]').first.is_disabled()

    page.goto(BASE + "/publish", wait_until="domcontentloaded")
    page.wait_for_timeout(700)
    pub_sched = page.locator("article:has-text('银行人的月度学习计划')").get_by_role("button", name="排期").is_disabled()

    ok = all(r.values()) and dash_adopt and dash_ignore and mat_del and pub_sched
    print("PASS" if ok else "FAIL", "| D5[P2-03] VIEWER 只读")
    print(f"  compose/面板={r}")
    print(f"  dashboard采纳disabled={dash_adopt} 忽略disabled={dash_ignore} 素材删除disabled={mat_del} publish排期disabled={pub_sched}")
    print("  errs=", errs[:3])
    b.close()
