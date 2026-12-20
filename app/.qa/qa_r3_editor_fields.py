import json, re
from playwright.sync_api import sync_playwright
BASE = "http://127.0.0.1:4173"
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True)
    ctx = b.new_context(viewport={"width": 1500, "height": 1000})
    page = ctx.new_page()
    page.goto(f"{BASE}/topics", wait_until="domcontentloaded"); page.wait_for_timeout(6500)
    page.goto(f"{BASE}/xhs", wait_until="domcontentloaded"); page.wait_for_timeout(4000)
    page.locator('button[title^="01 "]').first.click(); page.wait_for_timeout(1200)
    labels = page.evaluate("""() => Array.from(document.querySelectorAll('label')).map(l => l.innerText.trim().split('\\n')[0].slice(0,26))""")
    seen = []
    for l in labels:
        if l and l not in seen: seen.append(l)
    print("CardEditor 字段标签：", json.dumps(seen, ensure_ascii=False))
    buttons = page.evaluate("""() => Array.from(document.querySelectorAll('button')).map(b => (b.innerText||b.title||'').trim().slice(0,18)).filter(Boolean)""")
    print("按钮：", json.dumps([x for x in buttons if any(k in x for k in ['素材库','SVG','上传','回退','替换','复制','删除','上移','下移'])], ensure_ascii=False))
    b.close()
