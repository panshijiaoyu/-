import re
from playwright.sync_api import sync_playwright
BASE="http://127.0.0.1:5173"
with sync_playwright() as p:
    b=p.chromium.launch(channel="chrome", headless=True)
    ctx=b.new_context(viewport={"width":1440,"height":900})
    page=ctx.new_page()
    page.goto(BASE+"/records", wait_until="domcontentloaded"); page.wait_for_timeout(800)
    def counts():
        t=page.locator("section").first.inner_text()
        l=re.search(r"操作流水（(\d+)）",t); r=re.search(r"回收站（(\d+)）",t)
        return (l.group(1) if l else None, r.group(1) if r else None)
    print("init", counts())
    # 模拟 flows：单删确认→恢复→批量删2
    page.locator('button[title="删除（移入回收站）"]').first.click(); page.wait_for_timeout(150)
    page.get_by_role("button", name="确认删除").click(); page.wait_for_timeout(200)
    print("after single del", counts())
    page.get_by_role("button", name=re.compile("回收站（")).click(); page.wait_for_timeout(200)
    page.locator("tbody tr").first.get_by_role("button", name="恢复").click(); page.wait_for_timeout(150)
    page.get_by_role("button", name="恢复", exact=True).last.click(); page.wait_for_timeout(200)
    print("after restore", counts())
    page.get_by_role("button", name=re.compile("操作流水（")).click(); page.wait_for_timeout(200)
    cbs=page.locator("tbody input[type=checkbox]"); cbs.nth(0).check(); cbs.nth(1).check()
    page.locator("button:has-text('批量删除所选')").click(); page.wait_for_timeout(150)
    page.locator('[role=dialog] button:has-text("删除 2 条")').click(); page.wait_for_timeout(200)
    print("after batch2", counts())
    page.get_by_role("button", name=re.compile("按条件清理")).click(); page.wait_for_timeout(120)
    page.get_by_role("button", name="清理 30 天前记录").click(); page.wait_for_timeout(200)
    dlg=page.locator("[role=dialog]")
    print("dialog count=", dlg.count())
    if dlg.count():
        print("DLG TEXT:/n", dlg.inner_text())
        print("BTNS:", dlg.locator("button").all_inner_texts())
    else:
        print("toast:", page.locator("[role=status]").first.inner_text())
    b.close()
