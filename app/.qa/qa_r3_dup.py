"""Round-3 Round2：换一批后今日选题是否出现重复标题（FR-71 ③ 7 天去重）"""
import json, re
from playwright.sync_api import sync_playwright
BASE = "http://127.0.0.1:4173"
out = []
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True)
    ctx = b.new_context(viewport={"width": 1500, "height": 1000})
    page = ctx.new_page()
    page.goto(f"{BASE}/topics", wait_until="domcontentloaded"); page.wait_for_timeout(7000)
    def snap():
        return page.evaluate("""() => {
          const st = JSON.parse(localStorage.getItem('wxops:v1')).state;
          const pool = JSON.parse(localStorage.getItem('daily_topics_v1')).data;
          const todays = st.topics.filter(t => t.date === new Date().toLocaleDateString('sv')).map(t => t.title);
          const pending = st.topics.filter(t => t.status === 'pending' && t.date === new Date().toLocaleDateString('sv')).map(t => t.title);
          return {poolTitles: pool.items.map(i => i.title), focusCursor: pool.focusCursor, poolCount: pool.items.length,
                  pendingTitles: pending, pendingDup: pending.length - new Set(pending).size, total: st.topics.length};
        }""")
    a0 = snap(); out.append("初始：" + json.dumps(a0, ensure_ascii=False))
    page.get_by_role("button", name=re.compile("换一批")).first.click(); page.wait_for_timeout(8000)
    a1 = snap(); out.append("换一批#1：" + json.dumps(a1, ensure_ascii=False))
    page.get_by_role("button", name=re.compile("换一批")).first.click(); page.wait_for_timeout(8000)
    a2 = snap(); out.append("换一批#2：" + json.dumps(a2, ensure_ascii=False))
    txt = page.inner_text("body")
    out.append("今日区出现重复标题：" + str(any(a2["poolTitles"].count(t) > 1 for t in set(a2["poolTitles"]))))
    out.append("选题池重复标题数（今日 pending）：" + str(a2["pendingDup"]))
    page.screenshot(path=".qa/shot-r3b-topics-after-refresh.png")
    b.close()
print("\n".join(out))
