"""Round-2 缺陷复验（原 A–K 11 项）：断言「缺陷不再复现」（ok=True 表示原缺陷已修复）"""
import os
import re
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:5173"
OUT = os.path.dirname(os.path.abspath(__file__))
R = []


def rec(name, ok, detail):
    R.append({"name": name, "ok": bool(ok), "detail": detail})


def new_page(browser, accept_dl=False):
    ctx = browser.new_context(viewport={"width": 1440, "height": 900}, accept_downloads=accept_dl)
    page = ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
    page.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" else None)
    return ctx, page, errs


def compose_status(page):
    sec = page.locator("section").first
    for c in sec.locator("span.chip").all_inner_texts():
        c = c.strip()
        if c in ["草稿", "事实已核", "合规通过", "已人工复核", "可发布", "已排期", "已发布", "已退回"]:
            return c
    return "UNKNOWN"


def toast(page):
    t = page.locator("[role=status]")
    return t.first.inner_text().replace("\n", " ") if t.count() else ""


def ls_article(page, aid):
    return page.evaluate(
        """(aid) => {
        const raw = localStorage.getItem('wxops:v1');
        if (!raw) return null;
        const s = JSON.parse(raw).state;
        const a = s.articles.find(x => x.id === aid);
        return a ? {status:a.status, returnCount:a.returnCount, aiLabel:a.aiLabel,
                    scheduled:s.publishRecords.filter(r=>r.articleId===aid && r.status==='scheduled').length} : null;
    }""",
        aid,
    )


with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", headless=True)

    # ---------------------------------------------------------------- A. 404 资源（原 P2-07 favicon）
    ctx, page, errs = new_page(browser)
    bad = []
    page.on("response", lambda r: bad.append((r.status, r.url)) if r.status >= 400 else None)
    page.goto(BASE + "/", wait_until="networkidle")
    page.wait_for_timeout(500)
    rec("A[原P2-07] 首屏无 4xx 资源（favicon 已提供）且无 console/pageerror",
        len(bad) == 0 and len(errs) == 0, f"4xx={bad} errs={errs[:3]}")
    ctx.close()

    # ---------------------------------------------------------------- B. 原 P0-01：HUMAN_REVIEWED 改正文必须回退 DRAFT
    ctx, page, errs = new_page(browser)
    page.goto(BASE + "/compose/ar_campus_first_year", wait_until="networkidle")
    page.wait_for_timeout(300)
    st0 = compose_status(page)
    ta = page.locator("section:has-text('结构化正文')").last.locator("textarea").first
    ta.fill("这是人工复核之后被修改的正常正文内容。")
    page.wait_for_timeout(300)
    st1 = compose_status(page)
    ready_disabled = page.get_by_role("button", name="设为可发布").is_disabled()
    ready_title = page.get_by_role("button", name="设为可发布").get_attribute("title") or ""
    page.wait_for_timeout(120)
    a = ls_article(page, "ar_campus_first_year")
    page.goto(BASE + "/publish", wait_until="networkidle")
    page.wait_for_timeout(300)
    listed = "校招进银行首年：先考哪本证，怎么排期" in page.locator("section").first.inner_text()
    rec("B[原P0-01] 已人工复核文章改正文 → 回退草稿 + returnCount1 + 设为可发布被禁 + 不在待发布",
        st0 == "已人工复核" and st1 == "草稿" and ready_disabled and a and a["status"] == "DRAFT"
        and a["returnCount"] == 1 and (not listed),
        f"状态 {st0}→{st1}；设为可发布 disabled={ready_disabled} title='{ready_title[:50]}'；"
        f"持久化 status={a and a['status']} rc={a and a['returnCount']}；待发布列表含该文={listed}")
    ctx.close()

    # ---------------------------------------------------------------- C. 原 P2-10 / READY 改正文：DRAFT + rc+1
    ctx, page, errs = new_page(browser)
    page.goto(BASE + "/compose/ar_monthly_plan", wait_until="networkidle")
    page.wait_for_timeout(300)
    st0 = compose_status(page)
    ta = page.locator("section:has-text('结构化正文')").last.locator("textarea").first
    ta.fill("READY 状态后我又改了正文，看看会不会回退。")
    page.wait_for_timeout(300)
    st1 = compose_status(page)
    a = ls_article(page, "ar_monthly_plan")
    rec("C[原P2-10] 可发布(READY)编辑正文 → 草稿 且 returnCount+1",
        st0 == "可发布" and st1 == "草稿" and a and a["returnCount"] == 1,
        f"状态 {st0}→{st1}；rc={a and a['returnCount']}")
    ctx.close()

    # ---------------------------------------------------------------- D. 原 P0-02：READY 删除全部事实
    ctx, page, errs = new_page(browser)
    page.goto(BASE + "/compose/ar_monthly_plan", wait_until="networkidle")
    page.wait_for_timeout(300)
    st0 = compose_status(page)
    page.get_by_role("button", name="事实核查", exact=True).first.click()
    page.wait_for_timeout(250)
    aside = page.locator("aside.fade-in")
    n = aside.locator('button[title="删除该事实"]').count()
    for _ in range(n):
        aside.locator('button[title="删除该事实"]').first.click()
        page.wait_for_timeout(120)
    facts_gone = "还没有事实论断" in aside.inner_text()
    st1 = compose_status(page)
    a = ls_article(page, "ar_monthly_plan")
    page.goto(BASE + "/publish", wait_until="networkidle")
    page.wait_for_timeout(300)
    listed = "银行人的月度学习计划" in page.locator("section").first.inner_text()
    rec("D[原P0-02] 可发布文章删除全部事实（0 条）→ 回退草稿 + rc1 + 不可排期/不在待发布",
        st0 == "可发布" and facts_gone and st1 == "草稿" and a and a["returnCount"] == 1 and a["scheduled"] == 0 and (not listed),
        f"删 {n} 条事实 空态={facts_gone}；状态 {st0}→{st1}；rc={a and a['returnCount']} scheduled={a and a['scheduled']}；待发布含该文={listed}")
    ctx.close()

    # ---------------------------------------------------------------- E. 原 P0-02：READY 新增未核实事实
    ctx, page, errs = new_page(browser)
    page.goto(BASE + "/compose/ar_monthly_plan", wait_until="networkidle")
    page.wait_for_timeout(300)
    st0 = compose_status(page)
    page.get_by_role("button", name="事实核查", exact=True).first.click()
    page.wait_for_timeout(250)
    page.locator("aside.fade-in").get_by_role("button", name="新增事实").click()
    page.wait_for_timeout(250)
    aside_txt = page.locator("aside.fade-in").inner_text()
    st1 = compose_status(page)
    a = ls_article(page, "ar_monthly_plan")
    page.goto(BASE + "/publish", wait_until="networkidle")
    page.wait_for_timeout(300)
    listed = "银行人的月度学习计划" in page.locator("section").first.inner_text()
    rec("E[原P0-02] 可发布文章新增 1 条未核实事实 → 回退草稿 + rc1 + 不可排期/不在待发布",
        st0 == "可发布" and ("未核实" in aside_txt) and st1 == "草稿" and a and a["returnCount"] == 1 and a["scheduled"] == 0 and (not listed),
        f"状态 {st0}→{st1}；面板含未核实={'未核实' in aside_txt}；rc={a and a['returnCount']}；待发布含该文={listed}")
    ctx.close()

    # ---------------------------------------------------------------- F. 原 P1-01/P1-02：SCHEDULED 改事实
    ctx, page, errs = new_page(browser)
    page.goto(BASE + "/compose/ar_afp_cfp", wait_until="networkidle")
    page.wait_for_timeout(300)
    st0 = compose_status(page)
    submit_dis0 = page.get_by_role("button", name="提交人工复核").is_disabled()
    page.get_by_role("button", name="事实核查", exact=True).first.click()
    page.wait_for_timeout(250)
    aside = page.locator("aside.fade-in")
    aside.locator("select").first.select_option("unverified")
    page.wait_for_timeout(250)
    st1 = compose_status(page)
    aside_txt = aside.inner_text()
    a1 = ls_article(page, "ar_afp_cfp")
    aside.locator("select").first.select_option("verified")
    page.wait_for_timeout(250)
    st1b = compose_status(page)
    submit_en_after = page.get_by_role("button", name="提交人工复核").is_enabled()
    aside.get_by_role("button", name="关闭").click()
    page.wait_for_timeout(150)
    page.goto(BASE + "/publish", wait_until="networkidle")
    page.wait_for_timeout(300)
    tabs = page.locator("section").first.inner_text()
    no_sched = "已排期（0）" in tabs
    listed_sched = "AFP 与 CFP" in page.locator("section").first.inner_text()
    rec("F[原P1-01/02] 已排期文章事实改未核实 → 自动降级 unverified + 回退草稿 + rc1 + 排期记录作废；已排期态不可提交复核",
        st0 == "已排期" and submit_dis0 and st1 == "草稿" and ("未核实" in aside_txt)
        and a1 and a1["scheduled"] == 0 and st1b == "草稿" and submit_en_after and no_sched and (not listed_sched),
        f"初始={st0} 提交复核disabled={submit_dis0}；改未核实→{st1} 未核实提示={'未核实' in aside_txt} rc={a1 and a1['returnCount']} scheduled={a1 and a1['scheduled']}；"
        f"改回已核实→{st1b}（草稿态提交按钮可点={submit_en_after}）；/publish 已排期0={no_sched} 仍在已排期列表={listed_sched}")
    ctx.close()

    # ---------------------------------------------------------------- G. 原 P1-05：READY 关闭 AI 标识
    ctx, page, errs = new_page(browser)
    page.goto(BASE + "/compose/ar_monthly_plan", wait_until="networkidle")
    page.wait_for_timeout(300)
    st0 = compose_status(page)
    page.get_by_role("button", name="事实 / 合规 / 发布设置").click()
    page.wait_for_timeout(200)
    page.locator("aside.fade-in").get_by_role("button", name="发布设置").click()
    page.wait_for_timeout(200)
    cb = page.locator("aside.fade-in input[type=checkbox]").first
    before = cb.is_checked()
    cb.uncheck()
    page.wait_for_timeout(300)
    st1 = compose_status(page)
    a = ls_article(page, "ar_monthly_plan")
    page.locator("aside.fade-in").get_by_role("button", name="关闭").click()
    page.wait_for_timeout(150)
    page.goto(BASE + "/publish", wait_until="networkidle")
    page.wait_for_timeout(300)
    listed = "银行人的月度学习计划" in page.locator("section").first.inner_text()
    rec("G[原P1-05] 可发布文章关闭 AI 标识 → 回退草稿 + rc1 + 不在待发布（aiLabel 属结构性字段）",
        st0 == "可发布" and before is True and st1 == "草稿" and a and a["aiLabel"] is False
        and a["returnCount"] == 1 and (not listed),
        f"AI 标识 {before}→False；状态 {st0}→{st1}；持久化 aiLabel={a and a['aiLabel']} rc={a and a['returnCount']}；待发布含该文={listed}")
    ctx.close()

    # ---------------------------------------------------------------- H. 原 P1-04：Settings 改模板不误关 AI 默认开关
    ctx, page, errs = new_page(browser)
    page.goto(BASE + "/settings", wait_until="networkidle")
    page.wait_for_timeout(300)
    cb = page.locator("input[type=checkbox]").first
    cb_before = cb.is_checked()
    tpl = page.locator('label:has-text("文案模板") + input')
    tpl.click()
    tpl.type("X", delay=30)
    page.wait_for_timeout(250)
    cb_after = page.locator("input[type=checkbox]").first.is_checked()
    tpl_val = page.locator('label:has-text("文案模板") + input').input_value()
    page.goto(BASE + "/topics", wait_until="networkidle")
    page.wait_for_timeout(300)
    page.get_by_role("button", name="采纳并创作").first.click()
    page.wait_for_url(re.compile(r"/compose/.+"), timeout=5000)
    page.wait_for_timeout(300)
    page.get_by_role("button", name="事实 / 合规 / 发布设置").click()
    page.wait_for_timeout(200)
    page.locator("aside.fade-in").get_by_role("button", name="发布设置").click()
    page.wait_for_timeout(200)
    new_ai = page.locator("aside.fade-in input[type=checkbox]").first.is_checked()
    rec("H[原P1-04] 系统设置编辑 AI 标识模板不会误关「新建文章默认开启 AI 标识」；新采纳文章仍默认带标识",
        cb_before is True and cb_after is True and tpl_val.endswith("X") and new_ai is True,
        f"默认开关 {cb_before}→改模板后 {cb_after}；模板值={tpl_val!r}；新采纳文章 AI 标识勾选={new_ai}")
    ctx.close()

    # ---------------------------------------------------------------- I. 原 P1-03：词库新增高危词 → 实时复检拦截
    ctx, page, errs = new_page(browser)
    page.goto(BASE + "/settings", wait_until="networkidle")
    page.wait_for_timeout(300)
    w_input = page.locator('input[placeholder="新增词条，如：稳赚"]')
    w_input.fill("银行")
    page.get_by_role("button", name="添加词条").click()
    page.wait_for_timeout(300)
    t_add = toast(page)
    w_input.fill("理财")
    page.get_by_role("button", name="添加词条").click()
    page.wait_for_timeout(300)
    t_add2 = toast(page)
    page.goto(BASE + "/compose/ar_afp_cfp", wait_until="networkidle")
    page.wait_for_timeout(300)
    page.get_by_role("button", name="合规预检", exact=True).first.click()
    page.wait_for_timeout(300)
    aside_txt = page.locator("aside.fade-in").inner_text()
    st_after_check = compose_status(page)
    a = ls_article(page, "ar_afp_cfp")
    page.locator("aside.fade-in").get_by_role("button", name="关闭").click()
    page.wait_for_timeout(150)
    page.goto(BASE + "/publish", wait_until="networkidle")
    page.wait_for_timeout(300)
    page.get_by_role("button", name=re.compile("已排期（")).click()
    page.wait_for_timeout(200)
    sched_txt = page.locator("section").first.inner_text()
    has_sched_entry = "AFP 与 CFP" in sched_txt
    page.wait_for_timeout(100)
    rec("I[原P1-03] 词库新增高危词后：合规预检命中 block → 已排期文章回退草稿 + rc1 + 排期记录作废 + 不在已排期列表",
        "已添加" in t_add and "已添加" in t_add2 and "高危阻断" in aside_txt and st_after_check == "草稿"
        and a and a["scheduled"] == 0 and a["returnCount"] == 1 and (not has_sched_entry),
        f"加词 toast={t_add!r}/{t_add2!r}；预检含高危阻断={'高危阻断' in aside_txt}；状态={st_after_check}；rc={a and a['returnCount']} scheduled={a and a['scheduled']}；"
        f"/publish 已排期列表仍含该文={has_sched_entry}")
    ctx.close()

    # ---------------------------------------------------------------- J. 原 P2-04：词库空格绕过 / 单字「最」误伤
    ctx, page, errs = new_page(browser)
    page.goto(BASE + "/compose/ar_fund_vs_sec", wait_until="networkidle")
    page.wait_for_timeout(300)
    ta = page.locator("section:has-text('结构化正文')").last.locator("textarea").first

    def precheck(text):
        ta.fill(text)
        page.wait_for_timeout(250)
        page.get_by_role("button", name="合规预检", exact=True).first.click()
        page.wait_for_timeout(300)
        txt = page.locator("aside.fade-in").inner_text()
        return "高危阻断" in txt, ("未命中" in txt or "通过" in txt or "无" in txt), txt

    blk_normal, _, txt_normal = precheck("最近很多同学问考证顺序怎么排，最后再决定是否报名。")
    page.locator("aside.fade-in").get_by_role("button", name="关闭").click()
    page.wait_for_timeout(150)
    blk_space1, _, _ = precheck("本产品保本 保息，稳赚不赔。")
    page.locator("aside.fade-in").get_by_role("button", name="关闭").click()
    page.wait_for_timeout(150)
    blk_space2, _, _ = precheck("本产品保 本 保 息。")
    rec("J[原P2-04] 「最近/最后」不再误伤（无高危阻断）；「保本 保息」「保 本 保 息」空格绕过仍被 block",
        (not blk_normal) and blk_space1 and blk_space2,
        f"「最近…最后…」高危阻断={blk_normal}；「保本 保息」高危阻断={blk_space1}；「保 本 保 息」高危阻断={blk_space2}")
    ctx.close()

    # ---------------------------------------------------------------- K. 原 P1-06：/publish 导出校验小红书超限
    ctx, page, errs = new_page(browser, accept_dl=True)
    page.goto(BASE + "/settings", wait_until="networkidle")
    page.wait_for_timeout(250)
    page.get_by_role("button", name=re.compile("管理员 ADMIN")).click()
    page.wait_for_timeout(250)
    page.evaluate(
        """() => {
        const raw = JSON.parse(localStorage.getItem('wxops:v1'));
        const a = raw.state.articles.find(x => x.id === 'ar_interview_20');
        a.title = '银行面试高频问题全解析：附三轮面试完整回答框架与评分表';
        a.xhs.tags = ['t1','t2','t3','t4','t5','t6','t7','t8','t9','t10','t11','t12'];
        localStorage.setItem('wxops:v1', JSON.stringify(raw));
    }"""
    )
    page.goto(BASE + "/publish", wait_until="networkidle")
    page.wait_for_timeout(400)
    page.get_by_role("button", name=re.compile("已发布（")).click()
    page.wait_for_timeout(250)
    dl_ok = False
    try:
        with page.expect_download(timeout=1500):
            page.locator("article:has-text('银行面试高频问题')").get_by_role("button", name="导出").click()
        dl_ok = True
    except Exception:
        dl_ok = False
    t_over = toast(page)
    rec("K[原P1-06] /publish 超限已发布文章导出被阻断（无下载，提示平台限制未满足）",
        (not dl_ok) and "平台限制未满足" in t_over and "标题 27/20" in t_over,
        f"下载发生={dl_ok}；toast={t_over!r}")
    ctx.close()

    browser.close()

print("==== Round-2 原缺陷复验（PASS=原缺陷已修复/不再复现）====")
for x in R:
    print(("PASS" if x["ok"] else "FAIL"), "|", x["name"])
    print("     ", x["detail"])
print("\n条目数:", len(R), "FAIL:", sum(1 for x in R if not x["ok"]))
