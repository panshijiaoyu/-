from playwright.sync_api import sync_playwright
BASE="http://127.0.0.1:5173"
with sync_playwright() as p:
    b=p.chromium.launch(channel="chrome", headless=True)
    ctx=b.new_context(viewport={"width":1440,"height":900})
    page=ctx.new_page()
    page.goto(BASE+"/records", wait_until="domcontentloaded"); page.wait_for_timeout(800)
    rows=page.locator("tbody tr")
    n=rows.count()
    print("rows:",n)
    for i in list(range(min(4,n)))+list(range(max(0,n-3),n)):
        txt=rows.nth(i).inner_text().replace("\n"," | ")[:110]
        print(i, txt)
    # 触发一次新流水（添加忽略选题? 简化：切角色不产生流水；改用 addLog via 清空? 跳过）
    b.close()
