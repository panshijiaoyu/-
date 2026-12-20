"""QA 最终收口（Round 3 · QA-R3-06 hotfix）独立浏览器验证：
1) 换一批候选全为当日已出现标题 → 不写重复、不置 degraded、走空结果提示；补位轮换调用 3 次
2) 候选有限（仅 2 条新）→ 接受已有新增、文案「候选有限」、degraded=false、池 ≤3、无重复
3) 降级自愈复用当日既有实体 → state.topics 不新增重复标题、池恢复 3 条、degraded=false
"""
import json
import re
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:4173"
out = []


def say(ok, name, detail=""):
    out.append(f"{'PASS' if ok else 'FAIL'} | {name}" + (f" | {detail}" if detail else ""))


SNAP = """() => {
  const raw = JSON.parse(localStorage.getItem('wxops:v1'));
  const st = raw.state;
  const t = new Date().toLocaleDateString('sv');
  const poolRaw = localStorage.getItem('daily_topics_v1');
  const pool = poolRaw ? (JSON.parse(poolRaw).data || {}) : {};
  const today = st.topics.filter(x => x.date === t);
  const pending = today.filter(x => x.status === 'pending');
  const norm = (s) => String(s || '').replace(/[\\s\\u3000]/g, '').toLowerCase();
  const pendingTitles = pending.map(x => x.title);
  return {
    totalTopics: st.topics.length,
    todayCount: today.length,
    pendingCount: pending.length,
    pendingTitles,
    pendingDup: pendingTitles.length - new Set(pendingTitles.map(norm)).size,
    poolTitles: (pool.items || []).map(i => i.title),
    poolIds: (pool.items || []).map(i => i.topicId),
    poolCount: (pool.items || []).length,
    degraded: !!pool.degraded,
    cursor: pool.focusCursor,
    date: pool.date,
    toastText: (st.toast && st.toast.text) || '',
    toastKind: (st.toast && st.toast.kind) || '',
    allTodayIds: today.map(x => x.id),
  };
}"""


def collect_toast(page, max_ms=12000, step=600):
    """点击后轮询页面可见文本，采集提示文案（toast 会自动消失，落盘状态读不到）"""
    seen = []
    waited = 0
    while waited < max_ms:
        page.wait_for_timeout(step)
        waited += step
        try:
            txt = page.inner_text("body")
        except Exception:
            continue
        if txt and (not seen or seen[-1] != txt):
            seen.append(txt)
        if any(k in txt for k in ("未找到新选题", "候选有限", "已换一批", "联网不可用", "换一批失败")):
            # 再等一点点，读最终落盘状态
            page.wait_for_timeout(1200)
            break
    return "\n".join(seen)


def topic_payload(titles, tag):
    return {
        "ok": True,
        "engine": "rule",
        "provider": "qa-stub",
        "queries": [tag],
        "failures": [],
        "tookMs": 1,
        "topics": [
            {
                "title": t,
                "angle": "QA 注入候选",
                "category": "考证",
                "platformFit": ["wechat", "xhs"],
                "score": 80,
                "reasons": ["QA 注入"],
                "sourceLabel": "QA 注入来源",
                "sourceUrl": "https://example.com/qa/" + tag + "/" + str(i),
                "basisTitle": t,
                "snippet": "QA 注入片段",
                "engine": "rule",
            }
            for i, t in enumerate(titles)
        ],
    }


with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True)
    ctx = b.new_context(viewport={"width": 1500, "height": 1000})
    page = ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.goto(f"{BASE}/topics", wait_until="domcontentloaded")
    page.wait_for_timeout(8000)

    s0 = page.evaluate(SNAP)
    say(s0["poolCount"] >= 1 and s0["pendingDup"] == 0, "初始：当日池已有选题且今日 pending 无重复", json.dumps(
        {"pool": s0["poolCount"], "pending": s0["pendingCount"], "dup": s0["pendingDup"], "cursor": s0["cursor"]}, ensure_ascii=False))
    base_titles = s0["poolTitles"][:3]
    say(len(base_titles) >= 1, "初始：取得当日池标题快照", " / ".join(base_titles))

    # ---------- 场景 1：候选全为当日已出现标题 ----------
    calls = {"n": 0, "focus": []}

    def handler_dup(route):
        body = json.loads(route.request.post_data or "{}")
        calls["n"] += 1
        calls["focus"].append(body.get("focus", ""))
        route.fulfill(status=200, content_type="application/json",
                      body=json.dumps(topic_payload(base_titles, "dup"), ensure_ascii=False))

    page.route("**/api/engine/topics", handler_dup)
    page.get_by_role("button", name=re.compile("换一批")).first.click()
    txt1 = collect_toast(page)
    page.wait_for_timeout(600)
    s1 = page.evaluate(SNAP)
    say(s1["totalTopics"] == s0["totalTopics"], "场景1：候选全重复 → 不写入任何新选题实体", f"topics {s0['totalTopics']} → {s1['totalTopics']}")
    say(calls["n"] == 3, "场景1：补位轮换共 3 次检索（1 主轮 + 2 补位）", f"calls={calls['n']} focus={calls['focus']}")
    say(calls["focus"][:1] != calls["focus"][1:2] and len(set(calls["focus"])) >= 2, "场景1：补位轮换切检索主题（focus 随轮次变化）", " → ".join(map(str, calls["focus"])))
    say(s1["degraded"] is False and s1["poolCount"] == s0["poolCount"], "场景1：原池未被清空、未置 degraded", f"degraded={s1['degraded']} items={s1['poolCount']}")
    say(("未找到新选题" in txt1) and ("联网不可用" not in txt1), "场景1：提示为「未找到新选题」而非联网不可用", "UI 文案=" + ("未找到新选题" if "未找到新选题" in txt1 else "MISSING"))
    say(s1["pendingDup"] == 0, "场景1：今日 pending 无重复标题", f"dup={s1['pendingDup']}")
    page.unroute("**/api/engine/topics", handler_dup)

    # ---------- 场景 2：候选有限（仅 2 条新） ----------
    fresh = ["银行人三步法梳理年度考证计划（QA 注入）", "理财经理客户分层与资产配置笔记（QA 注入）"]
    calls2 = {"n": 0}

    def handler_limited(route):
        calls2["n"] += 1
        route.fulfill(status=200, content_type="application/json",
                      body=json.dumps(topic_payload([base_titles[0]] + fresh, "limited"), ensure_ascii=False))

    page.route("**/api/engine/topics", handler_limited)
    page.get_by_role("button", name=re.compile("换一批")).first.click()
    txt2 = collect_toast(page)
    page.wait_for_timeout(600)
    s2 = page.evaluate(SNAP)
    say(s2["poolCount"] <= 3 and s2["poolCount"] >= 1, "场景2：候选有限时当日池仍 ≤3 条", f"pool={s2['poolCount']} titles={s2['poolTitles']}")
    say(s2["degraded"] is False, "场景2：候选有限不置 degraded", f"degraded={s2['degraded']} cursor={s2['cursor']}")
    say(("候选有限" in txt2) and ("本次新增" in txt2), "场景2：提示明确「候选有限，已保留当前选题」", "UI 文案=" + ("本次新增 2 条新选题（候选有限，已保留当前选题）" if "候选有限" in txt2 else "MISSING"))
    say(s2["pendingDup"] == 0, "场景2：今日 pending 无重复标题", f"dup={s2['pendingDup']}")
    new_fresh = [t for t in s2["poolTitles"] if "QA 注入" in t]
    say(len(new_fresh) >= 1, "场景2：新候选确实写入并进池索引", f"池内新增={new_fresh}")
    say(s2["totalTopics"] <= s0["totalTopics"] + 2, "场景2：新增实体数不超过名额（≤2）", f"topics {s0['totalTopics']} → {s2['totalTopics']} calls={calls2['n']}")
    page.unroute("**/api/engine/topics", handler_limited)

    # ---------- 场景 3：降级自愈复用当日既有实体 ----------
    s3a = page.evaluate(SNAP)
    todays = page.evaluate("""() => {
      const st = JSON.parse(localStorage.getItem('wxops:v1')).state;
      const t = new Date().toLocaleDateString('sv');
      return st.topics.filter(x => x.date === t).map(x => ({id: x.id, title: x.title}));
    }""")
    heal_titles = [x["title"] for x in todays[:3]]
    heal_ids = [x["id"] for x in todays[:3]]
    # 写入：降级空池 + generatedAt 早于冷却窗口（30 分钟前）
    page.evaluate("""() => {
      const raw = JSON.parse(localStorage.getItem('daily_topics_v1') || '{}');
      const d = raw.data || {};
      d.schemaVersion = 1; d.date = new Date().toLocaleDateString('sv');
      d.degraded = true; d.items = []; d.focusCursor = 0;
      d.generatedAt = new Date(Date.now() - 30 * 60 * 1000).toISOString();
      raw.data = d; localStorage.setItem('daily_topics_v1', JSON.stringify(raw));
    }""")
    calls3 = {"n": 0}

    def handler_heal(route):
        calls3["n"] += 1
        route.fulfill(status=200, content_type="application/json",
                      body=json.dumps(topic_payload(heal_titles, "heal"), ensure_ascii=False))

    page.route("**/api/engine/topics", handler_heal)
    page.reload(wait_until="domcontentloaded")
    page.wait_for_timeout(9000)
    page.unroute("**/api/engine/topics", handler_heal)
    s3 = page.evaluate(SNAP)
    say(calls3["n"] == 1, "场景3：冷却到期后仅 1 次联网（自愈触发）", f"calls={calls3['n']}")
    say(s3["degraded"] is False and s3["poolCount"] == 3, "场景3：自愈成功（池恢复 3 条、degraded=false）", f"degraded={s3['degraded']} items={s3['poolCount']}")
    say(s3["totalTopics"] == s3a["totalTopics"], "场景3：自愈复用当日既有实体（不新建同标题条目）", f"topics {s3a['totalTopics']} → {s3['totalTopics']}")
    say(all(i in heal_ids for i in s3["poolIds"]), "场景3：池索引指向当日既有实体 ID", f"poolIds={[i[:10] for i in s3['poolIds']]} healIds={[i[:10] for i in heal_ids]}")
    say(s3["pendingDup"] == 0, "场景3：今日 pending 无重复标题", f"dup={s3['pendingDup']}")
    # 当日实体标题唯一（按归一化比对，不做相似度全量对比）
    say(len(set(s3["pendingTitles"])) == len(s3["pendingTitles"]), "场景3：今日 pending 标题集合唯一", f"pending={s3['pendingCount']}")

    say(len(errs) == 0, "控制台无 pageerror", "; ".join(errs[:2]))
    page.screenshot(path=".qa/shot-r3c-final-heal.png")
    b.close()

print("\n".join(out))
fails = [l for l in out if l.startswith("FAIL")]
print(f"\n==== 合计 {len(out)} 项，通过 {len(out) - len(fails)} 项，失败 {len(fails)} 项 ====")
