"""QA 独立复验（浏览器真实点击）：智能选题「按方向分组（5 方向 × 3 条 + 菜单切换）」。

只读探测：不修改产品源码；用 page.route 拦截 /api/engine/topics 返回按 direction 区分的桩响应，
在真实 dev server（5174）上用全新 context（空 localStorage）验证菜单切换 / 请求体 / 落盘 / 换一批 / 生成全部方向 / 忽略。

用法：python .qa/qa_directions_browser_probe.py
"""
import json

from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:5174"

DIRS = [
    ("news", "银行资讯"),
    ("daily", "银行人职场日常"),
    ("cert", "银行考证"),
    ("growth", "银行职场提升"),
    ("campus", "银行校招求职"),
]
LABELS = dict(DIRS)

# 两批互不相似的中文标题（第 1 次请求 / 换一批 各一批），避免触发 7 天去重
TITLES = {
    "news": [
        [
            "监管新规落地：银行代销保险费率上限调整",
            "国有大行下调存款挂牌利率公告速览",
            "理财公司净值化整改新规逐条拆解",
        ],
        [
            "支付机构备付金存管办法修订要点",
            "跨境理财通额度上调对湾区客户影响",
            "商业银行资本新规过渡期安排解读",
        ],
    ],
    "daily": [
        [
            "早晨七点半的网点晨会：柜员的一天从这里开始",
            "客户经理跑商圈：从陌生拜访到签约的完整记录",
            "大堂经理处理排队投诉的四步沟通复盘",
        ],
        [
            "柜面交接班半小时里最容易被忽略的三件事",
            "网点夕会复盘：当天差错是怎么被发现的",
            "对公客户上门尽调：客户经理的真实工作流",
        ],
    ],
    "cert": [
        [
            "银行从业资格考试上半年报名时间与入口",
            "基金从业预约式考试科目如何搭配更省力",
            "AFP认证培训费用与持证周期全表",
        ],
        [
            "证券从业专场考试报名与缴费注意事项",
            "中级经济师金融专业备考节奏怎么排",
            "银行业专业人员职业资格机考操作须知",
        ],
    ],
    "growth": [
        [
            "支行主管竞聘述职：材料与答辩准备清单",
            "柜员转岗客户经理需要补哪四项能力",
            "网点副职晋升路径上的三个关键节点",
        ],
        [
            "银行人年度述职怎么写才不空话",
            "一线员工竞聘支行长的真实准备周期",
            "跨条线转岗：从运营到对公的过渡方案",
        ],
    ],
    "campus": [
        [
            "国有大行秋季校园招聘公告与报名截止日",
            "银行校招网申简历关键词该怎么填",
            "校招笔试行测题型分布与时间分配建议",
        ],
        [
            "银行秋招面试无领导小组讨论常见题型",
            "应届生签三方前必须确认的五项条款",
            "银行暑期实习到秋招留用的路径说明",
        ],
    ],
}

R = []


def rec(name, ok, detail=""):
    R.append({"name": name, "ok": bool(ok), "detail": str(detail)})
    print(("PASS | " if ok else "FAIL | ") + name + " | " + str(detail))


def make_handler(state, fail_dirs=()):
    """返回 page.route 用的 handler：按 body.direction 返回方向化桩响应，并记录每次请求体。"""

    def handler(route):
        req = route.request
        if not req.url.endswith("/api/engine/topics"):
            return route.fulfill(
                status=200,
                content_type="application/json",
                body=json.dumps({"ok": True, "available": False, "engine": "rule", "provider": "stub"}),
            )
        body = {}
        try:
            body = json.loads(req.post_data or "{}")
        except Exception:
            body = {}
        d = body.get("direction", "")
        state["calls"].append({"direction": d, "count": body.get("count"), "platform": body.get("platform"), "focus": body.get("focus")})
        n = state["per_dir"].get(d, 0)
        state["per_dir"][d] = n + 1
        if d in fail_dirs:
            return route.fulfill(
                status=502,
                content_type="application/json",
                body=json.dumps({"ok": False, "error": "QA 桩：模拟检索源不可用"}, ensure_ascii=False).encode("utf-8"),
            )
        label = LABELS.get(d, d or "未知方向")
        batches = TITLES.get(d, [["桩标题一", "桩标题二", "桩标题三"]])
        titles = batches[min(n, len(batches) - 1)]
        payload = {
            "ok": True,
            "engine": "rule",
            "provider": "bing",
            "queries": [f"{label} 检索式"],
            "failures": [],
            "tookMs": 10,
            "direction": d,
            "topics": [
                {
                    "title": t,
                    "angle": f"切入角度：{label}-{i + 1}",
                    "category": label,
                    "direction": d,
                    "platformFit": ["wechat", "xhs"],
                    "score": 92 - i,
                    "reasons": ["来源与时效：公开信息", "适配读者：银行人", "平台适配：双端"],
                    "sourceLabel": "联网检索 · QA 浏览器桩",
                    "sourceUrl": f"https://qa-e2e.example/{d}/{n + 1}/{i + 1}",
                    "basisTitle": f"依据：{label}-{n + 1}-{i + 1}",
                    "snippet": f"摘要：{label}-{n + 1}-{i + 1}",
                    "engine": "rule",
                }
                for i, t in enumerate(titles)
            ],
        }
        route.fulfill(status=200, content_type="application/json", body=json.dumps(payload, ensure_ascii=False).encode("utf-8"))

    return handler


TODAY_JS = """
() => { const d = new Date(); const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; }
"""

POOL_JS = """
() => {
  const raw = localStorage.getItem('daily_directions_v1');
  if (!raw) return { present: false };
  let env = null;
  try { env = JSON.parse(raw); } catch (e) { return { present: true, badJson: true, raw: raw.slice(0, 80) }; }
  const data = (env && env.data) || {};
  const out = { present: true, schemaVersion: env && env.schemaVersion, dirs: {} };
  Object.keys(data).forEach((k) => {
    const p = data[k] || {};
    out.dirs[k] = {
      date: p.date || '',
      degraded: !!p.degraded,
      engine: p.engine || '',
      provider: p.provider || '',
      items: (p.items || []).map((i) => ({ id: i.topicId, title: i.title, url: i.sourceUrl || '' })),
    };
  });
  return out;
}
"""

TABS_JS = """
() => Array.from(document.querySelectorAll('[role="tablist"] [role="tab"]')).map((t) => ({
  dir: t.getAttribute('data-direction'),
  selected: t.getAttribute('aria-selected'),
  text: (t.textContent || '').trim(),
}))
"""

TABLE_JS = """
() => {
  const rows = Array.from(document.querySelectorAll('tbody tr'));
  const ignored = rows.filter((r) => (r.innerText || '').includes('已忽略')).length;
  const adopted = rows.filter((r) => (r.innerText || '').includes('已采纳')).length;
  const pending = rows.filter((r) => (r.innerText || '').includes('待采纳')).length;
  return { rows: rows.length, ignored, adopted, pending };
}
"""

with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", headless=True)

    # ================= 场景 A：主路径 =================
    state = {"calls": [], "per_dir": {}}
    ctx = browser.new_context(viewport={"width": 1440, "height": 1100})
    page = ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
    page.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" else None)
    page.route("**/api/engine/**", make_handler(state))

    page.goto(f"{BASE}/topics", wait_until="networkidle")
    page.wait_for_timeout(1500)

    today = page.evaluate(TODAY_JS)
    top = page.locator('section:has([role="tablist"])').first

    # A1 标题
    head_text = page.evaluate("() => (document.querySelector('h2') || {}).textContent || ''")
    rec(
        "A1 页面出现「今日爆款主题推荐 · 分方向」标题（h2）",
        "今日爆款主题推荐" in head_text and "分方向" in head_text,
        f"h2={head_text.strip()[:40]}",
    )

    # A2 菜单 5 个 tab，文本与顺序
    tabs = page.evaluate(TABS_JS)
    rec(
        "A2 菜单 [role=tablist] 内 5 个 [role=tab]，data-direction 与 label 依次为 5 个方向",
        len(tabs) == 5
        and [t["dir"] for t in tabs] == [d for d, _ in DIRS]
        and all(LABELS[t["dir"]] in t["text"] for t in tabs),
        " / ".join(f"{t['dir']}:{t['text']}" for t in tabs),
    )

    # A3 初始 active = news
    rec(
        "A3 初始 active tab 为「银行资讯」（仅它 aria-selected=true）",
        tabs[0]["dir"] == "news" and tabs[0]["selected"] == "true" and all(t["selected"] == "false" for t in tabs[1:]),
        " / ".join(f"{t['dir']}={t['selected']}" for t in tabs),
    )

    # A4 首次请求
    news_calls = [c for c in state["calls"] if c["direction"] == "news"]
    rec(
        "A4 进入页面只发 1 次 /api/engine/topics，body.direction=news、count=3、platform=all（StrictMode 双跑 effect 被 busy 守卫拦住）",
        len(news_calls) == 1 and news_calls[0]["count"] == 3 and news_calls[0]["platform"] == "all" and len(state["calls"]) == 1,
        f"calls={json.dumps(state['calls'], ensure_ascii=False)}",
    )

    # A5 3 张卡片
    cards = top.locator("article")
    card_text = top.inner_text()
    page.screenshot(path=".qa/shot_directions_news.png", full_page=False)
    rec(
        "A5 顶部大卡渲染 3 张卡片，卡片标题为 news 桩的第 1 批标题",
        cards.count() == 3 and all(t in card_text for t in TITLES["news"][0]),
        f"cards={cards.count()} text_has={[t in card_text for t in TITLES['news'][0]]}",
    )

    # A6 localStorage 落盘
    pool = page.evaluate(POOL_JS)
    news_pool = pool.get("dirs", {}).get("news", {})
    rec(
        "A6 localStorage daily_directions_v1 持久化 news 池：schemaVersion=1、date=today、engine=rule、3 条带 topicId+sourceUrl",
        pool.get("present") is True
        and pool.get("schemaVersion") == 1
        and news_pool.get("date") == today
        and news_pool.get("engine") == "rule"
        and news_pool.get("degraded") is False
        and len(news_pool.get("items", [])) == 3
        and all(i["id"] and i["url"] and i["title"] for i in news_pool.get("items", []))
        and len(pool.get("dirs", {})) == 1,
        f"date={news_pool.get('date')} items={len(news_pool.get('items', []))} dirs={list(pool.get('dirs', {}).keys())}",
    )
    news_ids_before = ",".join(i["id"] for i in news_pool.get("items", []))

    # A7 点击「银行考证」
    page.locator('[role="tab"][data-direction="cert"]').click()
    page.wait_for_timeout(1600)
    page.screenshot(path=".qa/shot_directions_cert.png", full_page=False)
    tabs2 = page.evaluate(TABS_JS)
    cert_calls = [c for c in state["calls"] if c["direction"] == "cert"]
    top = page.locator('section:has([role="tablist"])').first
    cert_text = top.inner_text()
    rec(
        "A7 点击「银行考证」tab：aria-selected 切到 cert（其余 false）、data-direction=cert 的 tab 高亮态唯一",
        [t["selected"] for t in tabs2] == ["false", "false", "true", "false", "false"],
        " / ".join(f"{t['dir']}={t['selected']}" for t in tabs2),
    )
    rec(
        "A8 点击后发出 1 次 direction=cert 请求（count=3）",
        len(cert_calls) == 1 and cert_calls[0]["count"] == 3,
        json.dumps(cert_calls, ensure_ascii=False),
    )
    rec(
        "A9 切换到「银行考证」后渲染 3 张 cert 卡片（标题为 cert 桩标题，不再显示 news 标题）",
        top.locator("article").count() == 3
        and all(t in cert_text for t in TITLES["cert"][0])
        and all(t not in cert_text for t in TITLES["news"][0]),
        f"cards={top.locator('article').count()} newsLeft={sum(1 for t in TITLES['news'][0] if t in cert_text)}",
    )
    pool2 = page.evaluate(POOL_JS)
    rec(
        "A10 切换方向后 news 池仍留在 localStorage（不丢），cert 池新增，两个 key 并存",
        news_ids_before == ",".join(i["id"] for i in pool2["dirs"].get("news", {}).get("items", []))
        and len(pool2["dirs"].get("cert", {}).get("items", [])) == 3
        and sorted(pool2["dirs"].keys()) == ["cert", "news"],
        f"dirs={ {k: len(v['items']) for k, v in pool2['dirs'].items()} }",
    )

    # A11 其余 3 个 tab 依次切换
    tab_ok = True
    tab_detail = []
    for key in ["daily", "growth", "campus"]:
        before = len(state["calls"])
        page.locator(f'[role="tab"][data-direction="{key}"]').click()
        page.wait_for_timeout(1600)
        sel = page.evaluate(TABS_JS)
        top = page.locator('section:has([role="tablist"])').first
        txt = top.inner_text()
        ok = (
            [t["dir"] for t in sel if t["selected"] == "true"] == [key]
            and top.locator("article").count() == 3
            and all(t in txt for t in TITLES[key][0])
            and len(state["calls"]) == before + 1
            and state["calls"][-1]["direction"] == key
        )
        tab_ok = tab_ok and ok
        tab_detail.append(f"{key}:cards={top.locator('article').count()},calls={len(state['calls'])}")
    rec(
        "A11 依次点击 daily / growth / campus：每次都切 aria-selected、各发 1 次对应 direction 请求、各渲染 3 张该方向卡片",
        tab_ok,
        " | ".join(tab_detail),
    )
    calls_dirs_all = [c["direction"] for c in state["calls"]]
    rec(
        "A12 5 个方向请求依次落地（news,cert,daily,growth,campus），每方向恰好 1 次",
        calls_dirs_all == ["news", "cert", "daily", "growth", "campus"] and len(state["calls"]) == 5,
        ",".join(calls_dirs_all),
    )
    pool3 = page.evaluate(POOL_JS)
    rec(
        "A13 5 个方向池全部落盘：各 3 条、date 均为今日",
        sorted(pool3["dirs"].keys()) == sorted([d for d, _ in DIRS])
        and all(len(v["items"]) == 3 and v["date"] == today and v["degraded"] is False for v in pool3["dirs"].values()),
        f"dirs={ {k: (len(v['items']), v['date']) for k, v in pool3['dirs'].items()} }",
    )

    # A14 回到 cert 再点「换一批」
    page.locator('[role="tab"][data-direction="cert"]').click()
    page.wait_for_timeout(900)
    calls_before_refresh = len(state["calls"])
    page.locator('button:has-text("换一批")').first.click()
    page.wait_for_timeout(1800)
    refresh_calls = state["calls"][calls_before_refresh:]
    top = page.locator('section:has([role="tablist"])').first
    txt_after = top.inner_text()
    rec(
        "A14 点击当前方向「换一批」：发出 1 次同 direction=cert 请求，count ≤ 3",
        len(refresh_calls) == 1 and refresh_calls[0]["direction"] == "cert" and refresh_calls[0]["count"] <= 3 and state["per_dir"]["cert"] == 2,
        json.dumps(refresh_calls, ensure_ascii=False),
    )
    rec(
        "A15 换一批后卡片标题更新为第 2 批（旧未采纳标题从卡片消失，仍为 3 张卡片）",
        top.locator("article").count() == 3
        and all(t in txt_after for t in TITLES["cert"][1])
        and all(t not in txt_after for t in TITLES["cert"][0]),
        f"cards={top.locator('article').count()} new={sum(1 for t in TITLES['cert'][1] if t in txt_after)}",
    )
    pool4 = page.evaluate(POOL_JS)
    rec(
        "A16 换一批后 cert 池落盘为第 2 批标题（3 条），其它方向池未被触碰",
        [i["title"] for i in pool4["dirs"]["cert"]["items"]] == TITLES["cert"][1]
        and len(pool4["dirs"]["news"]["items"]) == 3
        and [i["title"] for i in pool4["dirs"]["news"]["items"]] == TITLES["news"][0],
        f"cert={[i['title'][:8] for i in pool4['dirs']['cert']['items']]}",
    )
    rec(
        "A17 换一批成功 toast 出现（含「已换一批「银行考证」」）",
        page.evaluate("() => document.body.innerText.includes('已换一批「银行考证」')"),
    )

    # A18 「生成全部方向（5×3）」：5 个方向已有今日池 → 不再请求
    calls_before_all = len(state["calls"])
    page.locator('button:has-text("生成全部方向（5×3）")').first.click()
    page.wait_for_timeout(1500)
    rec(
        "A18 点击「生成全部方向（5×3）」时 5 方向均已有今日池 → 0 次新请求",
        len(state["calls"]) == calls_before_all,
        f"calls {calls_before_all}→{len(state['calls'])} dirs={[c['direction'] for c in state['calls']]}",
    )
    rec(
        "A19 上述跳过给出明确提示（含「均已生成」）",
        page.evaluate("() => document.body.innerText.includes('方向的选题均已生成')"),
    )

    # A20 tab chip 显示 n/3
    chips = page.evaluate(TABS_JS)
    rec(
        "A20 5 个 tab 的计数 chip 均显示 3/3（池已满）",
        all("3/3" in t["text"] for t in chips),
        " / ".join(t["text"] for t in chips),
    )

    # A21 忽略一张方向卡片
    table_before = page.evaluate(TABLE_JS)
    top = page.locator('section:has([role="tablist"])').first
    top.locator('button:has-text("忽略")').first.click()
    page.wait_for_timeout(800)
    table_after = page.evaluate(TABLE_JS)
    rec(
        "A21 点击方向卡片的「忽略」：toast 提示「已忽略该选题」且选题池表中「已忽略」行数 +1（列表/统计同步更新）",
        page.evaluate("() => document.body.innerText.includes('已忽略该选题')") and table_after["ignored"] == table_before["ignored"] + 1,
        f"ignored {table_before['ignored']}→{table_after['ignored']} rows={table_after['rows']}",
    )

    # A22 采纳按钮仍可用（不点击，避免触发写稿）
    info = page.evaluate(
        """() => {
      const sec = document.querySelector('section:has([role="tablist"])') || document.querySelector('section');
      const btns = Array.from(sec.querySelectorAll('button'));
      const adopt = btns.filter((b) => (b.textContent || '').includes('采纳并创作'));
      return { n: adopt.length, disabled: adopt.map((b) => b.disabled), titles: adopt.map((b) => b.getAttribute('title') || '') };
    }"""
    )
    rec(
        "A22 3 张方向卡片上的「采纳并创作」按钮存在且可用（有来源 → 未被禁用）",
        info["n"] == 3 and all(d is False for d in info["disabled"]),
        json.dumps(info, ensure_ascii=False)[:200],
    )

    rec("A23 全流程 0 条 pageerror / console.error", len(errs) == 0, " | ".join(errs[:3]) or "errors=0")

    # 刷新页面：已生成的 5 个方向复用当日池，不再联网
    calls_before_reload = len(state["calls"])
    page.reload(wait_until="networkidle")
    page.wait_for_timeout(1500)
    cards_after_reload = page.locator('section:has([role="tablist"])').first.locator("article").count()
    rec(
        "A24 刷新页面后复用当日池：0 次新请求，且首屏直接显示 news 的 3 张卡片（不闪现空态）",
        len(state["calls"]) == calls_before_reload and cards_after_reload == 3,
        f"calls {calls_before_reload}→{len(state['calls'])} cards={cards_after_reload}",
    )
    rec("A25 刷新后仍 0 条 pageerror / console.error", len(errs) == 0, " | ".join(errs[:3]) or "errors=0")
    ctx.close()

    # ================= 场景 B：联网降级（某方向 502） =================
    state_b = {"calls": [], "per_dir": {}}
    ctx_b = browser.new_context(viewport={"width": 1440, "height": 1000})
    page_b = ctx_b.new_page()
    errs_b = []
    page_b.on("pageerror", lambda e: errs_b.append("pageerror: " + str(e)))
    page_b.route("**/api/engine/**", make_handler(state_b, fail_dirs=("growth",)))
    # 让首屏 news 正常：news 不在 fail_dirs
    page_b.goto(f"{BASE}/topics", wait_until="networkidle")
    page_b.wait_for_timeout(1500)
    page_b.locator('[role="tab"][data-direction="growth"]').click()
    page_b.wait_for_timeout(1800)
    body_b = page_b.evaluate("() => document.body.innerText")
    pool_b = page_b.evaluate(POOL_JS)
    rec(
        "B1 某方向（银行职场提升）联网失败时：显示「今日暂无可用选题（联网降级）」空态，不冒充当日新选题",
        "今日暂无可用选题（联网降级）" in body_b,
        f"hasDegradedText={'今日暂无可用选题（联网降级）' in body_b}",
    )
    rec(
        "B2 降级方向落盘为 degraded 空池（items=0、degraded=true），news 池不受影响仍 3 条",
        pool_b["dirs"].get("growth", {}).get("degraded") is True
        and len(pool_b["dirs"].get("growth", {}).get("items", [])) == 0
        and len(pool_b["dirs"].get("news", {}).get("items", [])) == 3,
        f"growth={ {k: (v if k != 'items' else len(v)) for k, v in pool_b['dirs'].get('growth', {}).items()} }",
    )
    top_b = page_b.locator('section:has([role="tablist"])').first
    rec(
        "B3 降级方向卡片数为 0（不把旧选题顶上来），tab chip 显示「待生成」",
        top_b.locator("article").count() == 0
        and "待生成" in page_b.evaluate("() => document.querySelector('[role=tab][data-direction=growth]').textContent"),
        f"cards={top_b.locator('article').count()}",
    )
    rec("B4 降级场景无非预期 pageerror（业务错误不崩页）", len(errs_b) == 0, " | ".join(errs_b[:2]) or "errors=0")
    ctx_b.close()

    browser.close()

passed = sum(1 for r in R if r["ok"])
print(f"\n==== 浏览器 E2E（分方向智能选题）：合计 {len(R)} 项，通过 {passed} 项，失败 {len(R) - passed} 项 ====")
for r in R:
    if not r["ok"]:
        print("FAILED: " + r["name"] + " | " + r["detail"])
if passed != len(R):
    raise SystemExit(1)
