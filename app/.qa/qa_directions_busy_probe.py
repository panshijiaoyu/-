"""QA 复验（第二轮）：QA-DIR-01 修复 —— 生成进行中切方向 tab 的「排队 + 自动续跑」。

真实 dev server（5174，不拦截任何接口，真实联网）；全新 context（空 localStorage）。
场景 1（single）：news 生成中切到「银行考证」→ 文案应为「已排队…」→ news 完成后自动生成 cert（总请求 2 次）。
场景 2（rapid） ：news 生成中连切 cert → growth（后切覆盖先切）→ 只自动补 growth，cert 保持待生成（总请求 2 次）。

用法：python .qa/qa_directions_busy_probe.py
"""
import json
import time

from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:5174"
R = []


def rec(name, ok, detail=""):
    R.append({"name": name, "ok": bool(ok), "detail": str(detail)})
    print(("PASS | " if ok else "FAIL | ") + name + " | " + str(detail))


TABS_JS = """
() => Array.from(document.querySelectorAll('[role="tablist"] [role="tab"]')).map((t) => ({
  dir: t.getAttribute('data-direction'),
  selected: t.getAttribute('aria-selected'),
  text: (t.textContent || '').trim(),
}))
"""

POOL_JS = """
() => {
  const raw = localStorage.getItem('daily_directions_v1');
  if (!raw) return {};
  let env = null;
  try { env = JSON.parse(raw); } catch (e) { return {}; }
  const data = (env && env.data) || {};
  const out = {};
  Object.keys(data).forEach((k) => {
    const p = data[k] || {};
    out[k] = { date: p.date || '', degraded: !!p.degraded, items: (p.items || []).length };
  });
  return out;
}
"""


def chip(tabs, key):
    for t in tabs:
        if t["dir"] == key:
            return t["text"]
    return ""


def run_scenario(browser, kind):
    """kind = 'single'（切 1 次）| 'rapid'（连切 2 次）"""
    ctx = browser.new_context(viewport={"width": 1440, "height": 1000})
    page = ctx.new_page()
    errs = []
    reqs = []
    t0 = time.time()
    page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
    page.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" else None)

    def on_request(r):
        if "/api/engine/topics" in r.url and r.method == "POST":
            body = {}
            try:
                body = json.loads(r.post_data or "{}")
            except Exception:
                body = {}
            reqs.append({"t": round(time.time() - t0, 2), "direction": body.get("direction"), "count": body.get("count")})

    page.on("request", on_request)
    page.goto(f"{BASE}/topics", wait_until="domcontentloaded")
    page.wait_for_timeout(700)
    first_reqs = [r["direction"] for r in reqs]
    tabs0 = page.evaluate(TABS_JS)
    rec(
        f"[{kind}] 进入页面即发起 1 次 news 生成（真实联网在飞中），aria-selected=news",
        first_reqs == ["news"] and [t["dir"] for t in tabs0 if t["selected"] == "true"] == ["news"],
        f"reqs={first_reqs} sel={[t['dir'] for t in tabs0 if t['selected'] == 'true']}",
    )

    # ---- 生成中切 tab ----
    page.locator('[role="tab"][data-direction="cert"]').click()
    page.wait_for_timeout(500)
    top = page.locator('section:has([role="tablist"])').first
    mid_text = top.inner_text()
    tabs_mid = page.evaluate(TABS_JS)
    if kind == "single":
        rec(
            "[single] 生成中切「银行考证」：加载文案为「已排队：…」，不再谎称正在检索该方向",
            "已排队：「银行考证」将在当前「银行资讯」生成完成后自动生成" in mid_text and "正在联网检索「银行考证」" not in mid_text,
            [l for l in mid_text.split("\n") if "已排队" in l or "正在联网检索" in l][:2],
        )
        rec(
            "[single] 入队期间不额外发请求（仍只有 1 次 news），busy 期间不误触发生成",
            [r["direction"] for r in reqs] == ["news"],
            f"reqs={[r['direction'] for r in reqs]}",
        )
    else:
        page.locator('[role="tab"][data-direction="growth"]').click()
        page.wait_for_timeout(450)
        top = page.locator('section:has([role="tablist"])').first
        mid_text = top.inner_text()
        tabs_mid = page.evaluate(TABS_JS)
        rec(
            "[rapid] 生成中连切 cert → growth：active=growth，文案为「已排队：「银行职场提升」将在当前「银行资讯」生成完成后自动生成…」（后切覆盖先切）",
            [t["dir"] for t in tabs_mid if t["selected"] == "true"] == ["growth"]
            and "已排队：「银行职场提升」将在当前「银行资讯」生成完成后自动生成" in mid_text,
            [l for l in mid_text.split("\n") if "已排队" in l][:1],
        )
        rec("[rapid] 连切期间仍只有 1 次 news 请求（无请求风暴）", [r["direction"] for r in reqs] == ["news"], f"reqs={[r['direction'] for r in reqs]}")

    # ---- 等第一个方向完成 ----
    waited = 0.0
    while waited < 90:
        page.wait_for_timeout(1500)
        waited += 1.5
        tabs = page.evaluate(TABS_JS)
        if "待生成" not in chip(tabs, "news"):
            break
    t_news_done = round(time.time() - t0, 1)
    tabs_after_news = page.evaluate(TABS_JS)
    pool_after_news = page.evaluate(POOL_JS)
    n_news = pool_after_news.get("news", {}).get("items", 0)
    rec(
        "[%s] news 真实联网完成（%.1fs）：news chip=%s、news 池 %d 条、degraded=%s"
        % (kind, t_news_done, chip(tabs_after_news, "news"), n_news, pool_after_news.get("news", {}).get("degraded")),
        "待生成" not in chip(tabs_after_news, "news") and n_news >= 1,
        f"newsPool={n_news} degraded={pool_after_news.get('news', {}).get('degraded')} reqs={[r['direction'] for r in reqs]}",
    )

    target = "cert" if kind == "single" else "growth"
    # 队列方向应自动开始（此时 busyDirection === activeDir → 文案回到「正在联网检索…」）
    auto_started_text = ""
    waited2 = 0.0
    while waited2 < 90:
        page.wait_for_timeout(1200)
        waited2 += 1.2
        tabs = page.evaluate(TABS_JS)
        top = page.locator('section:has([role="tablist"])').first
        txt = top.inner_text()
        if "正在联网检索" in txt and not auto_started_text:
            auto_started_text = [l for l in txt.split("\n") if "正在联网检索" in l][0]
        if "待生成" not in chip(tabs, target):
            break
    t_target_done = round(time.time() - t0, 1)
    tabs_end = page.evaluate(TABS_JS)
    pool_end = page.evaluate(POOL_JS)
    top_end = page.locator('section:has([role="tablist"])').first
    cards_end = top_end.locator("article").count()

    rec(
        "[%s] 队列方向「%s」在 news 完成后自动开始并完成（无需手动点击）：AutoText=%r、最终 chip=%s、卡片 %d 张"
        % (kind, target, auto_started_text[:30], chip(tabs_end, target), cards_end),
        "待生成" not in chip(tabs_end, target) and cards_end >= 1 and pool_end.get(target, {}).get("items", 0) == cards_end,
        f"cards={cards_end} pool={pool_end.get(target, {}).get('items', 0)} degraded={pool_end.get(target, {}).get('degraded')} t={t_target_done}s",
    )
    expect_dirs = ["news", "cert"] if kind == "single" else ["news", "growth"]
    rec(
        "[%s] 请求序列恰为 %s（总 2 次，无重复请求风暴）" % (kind, ",".join(expect_dirs)),
        [r["direction"] for r in reqs] == expect_dirs,
        json.dumps(reqs, ensure_ascii=False),
    )
    if kind == "single":
        rec(
            "[single] 最终 news 与 cert 两池各 3 条、均非降级，当前（cert）页渲染 3 张卡片",
            pool_end.get("news", {}).get("items") == 3
            and pool_end.get("cert", {}).get("items") == 3
            and pool_end.get("cert", {}).get("degraded") is False
            and pool_end.get("news", {}).get("degraded") is False
            and cards_end == 3,
            f"news={pool_end.get('news', {}).get('items')} cert={pool_end.get('cert', {}).get('items')} cards={cards_end}",
        )
    else:
        rec(
            "[rapid] cert 未被误触发生成：cert 仍「待生成」、localStorage 无 cert 池、请求里没有 cert；growth 池 3 条、3 张卡片",
            "待生成" in chip(tabs_end, "cert")
            and "cert" not in pool_end
            and "cert" not in [r["direction"] for r in reqs]
            and pool_end.get("growth", {}).get("items") == 3
            and cards_end == 3,
            f"certChip={chip(tabs_end, 'cert')} pools={list(pool_end.keys())} growth={pool_end.get('growth', {}).get('items')} cards={cards_end}",
        )
    # 收尾：等 busy 归零（按钮复原）后再查一轮，确认无残留请求/队列
    page.wait_for_timeout(2500)
    reqs_end = len(reqs)
    tabs_final = page.evaluate(TABS_JS)
    btn_state = page.evaluate(
        """() => {
      const sec = document.querySelector('section:has([role="tablist"])') || document.querySelector('section');
      const b = Array.from(sec.querySelectorAll('button')).find((x) => (x.textContent || '').includes('生成全部方向'));
      return b ? { disabled: b.disabled, text: (b.textContent || '').trim() } : null;
    }"""
    )
    rec(
        "[%s] 全部结束后：请求数稳定（%d 次，无队列重复触发）、「生成全部方向」按钮恢复可点（busy 已归零）" % (kind, reqs_end),
        reqs_end == 2 and bool(btn_state) and btn_state["disabled"] is False,
        f"reqs={[r['direction'] for r in reqs]} btn={json.dumps(btn_state, ensure_ascii=False)} news={chip(tabs_final, 'news')} target={chip(tabs_final, target)}",
    )
    if kind == "rapid":
        page.wait_for_timeout(3000)
        rec(
            "[rapid] 额外等待 3s 后 cert 仍未被动生成（无后台补跑）",
            len(reqs) == 2 and "待生成" in chip(page.evaluate(TABS_JS), "cert"),
            f"reqs={[r['direction'] for r in reqs]}",
        )
    rec("[%s] 全程 0 条 pageerror / console.error" % kind, len(errs) == 0, " | ".join(errs[:2]) or "errors=0")
    ctx.close()


with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", headless=True)
    run_scenario(browser, "single")
    run_scenario(browser, "rapid")
    browser.close()

passed = sum(1 for r in R if r["ok"])
print(f"\n==== QA-DIR-01 浏览器复验（排队自愈）：合计 {len(R)} 项，通过 {passed} 项，失败 {len(R) - passed} 项 ====")
for r in R:
    if not r["ok"]:
        print("FAILED: " + r["name"] + " | " + r["detail"])
if passed != len(R):
    raise SystemExit(1)
