"""Round-3 浏览器验证 4：一键出笔记后工作台是否同步生成稿的图集卡片"""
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

    page.goto(f"{BASE}/topics", wait_until="domcontentloaded")
    page.wait_for_timeout(7000)
    page.goto(f"{BASE}/xhs", wait_until="domcontentloaded")
    page.wait_for_timeout(4000)

    def snapshot():
        return page.evaluate(
            """() => {
            const wbRaw = localStorage.getItem('xhs_workbench_v1');
            const wbs = wbRaw ? JSON.parse(wbRaw).data : {};
            const wx = JSON.parse(localStorage.getItem('wxops:v1')).state;
            const wbList = Object.entries(wbs).map(([k, v]) => ({topicId: k, cards: v.cards.length, title: v.title}));
            const arts = wx.articles.filter(a => a.platform === 'xhs').map(a => ({id: a.id, topicId: a.topicId, cards: a.xhs && a.xhs.cards ? a.xhs.cards.length : 0, title: a.title}));
            return {wbList, arts};
        }"""
        )

    before = snapshot()
    out.append(f"  点击前：工作台 {json.dumps(before['wbList'], ensure_ascii=False)}；小红书文章 {json.dumps(before['arts'], ensure_ascii=False)}")

    # 下拉里可选选题存在？
    opts = page.evaluate("() => Array.from(document.querySelectorAll('select')[0].options).map(o => ({t: o.textContent.trim().slice(0,20), d: o.disabled}))")
    say(sum(1 for o in opts if not o["d"] and o["t"]) >= 1, "经 /topics 后 /xhs 下拉可选当日选题（来源可点）", json.dumps(opts[:3], ensure_ascii=False))

    btn = page.get_by_role("button", name=re.compile("一键出笔记"))
    say(btn.count() >= 1, "存在「一键出笔记」入口", f"count={btn.count()}")
    if btn.count() >= 1:
        btn.first.click()
        page.wait_for_timeout(12000)
        after = snapshot()
        out.append(f"  点击后：工作台 {json.dumps(after['wbList'], ensure_ascii=False)}；小红书文章 {json.dumps(after['arts'], ensure_ascii=False)}")
        new_art = [a for a in after["arts"] if a["id"] not in [b["id"] for b in before["arts"]]]
        say(len(new_art) >= 1 and new_art[0]["cards"] >= 5, "一键出笔记生成小红书笔记，图集卡片 5~6 张", json.dumps(new_art, ensure_ascii=False))
        wb_same_topic = [w for w in after["wbList"] if new_art and w["topicId"] == new_art[0]["topicId"]]
        synced = bool(wb_same_topic) and wb_same_topic[0]["cards"] == new_art[0]["cards"]
        say(synced, "工作台卡片数与生成的笔记图集一致（工作台已同步生成稿）", f"工作台={wb_same_topic[0]['cards'] if wb_same_topic else '无'} 生成稿={new_art[0]['cards'] if new_art else '无'}")
        body = page.inner_text("body")
        out.append(f"  UI 是否出现 6 张卡片缩略图：{page.locator('button[title^=\"0\"]').count()} 个卡片按钮")
        exp = page.get_by_role("button", name=re.compile("导出包"))
        if exp.count() >= 1:
            out.append(f"  导出按钮 disabled={exp.first.is_disabled()} title={(exp.first.get_attribute('title') or '')[:150]}")

    say(not errs, "控制台无 error", "; ".join(errs[:2]))
    browser.close()

print("\n".join(out))
