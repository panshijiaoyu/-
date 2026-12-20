"""Round-2 回归验证 1：原 5 条回归用例 + 原缺陷复验 + 通过项回归（真实 Chrome）"""
import json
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
    page.on("pageerror", lambda e: errs.append("pageerror:" + str(e)))
    page.on("console", lambda m: errs.append("console:" + m.text) if m.type == "error" else None)
    return ctx, page, errs


STATUS_LABELS = ["草稿", "事实已核", "合规通过", "已人工复核", "可发布", "已排期", "已发布", "已退回"]


def status(page):
    for c in page.locator("section").first.locator("span.chip").all_inner_texts():
        c = c.strip()
        if c in STATUS_LABELS:
            return c
    return "?"


def toast(page):
    t = page.locator("[role=status]")
    return t.first.inner_text().replace("\n", " ") if t.count() else ""


def drawer(page):
    return page.locator("aside.fade-in")


def open_panel(page, tab=None):
    page.get_by_role("button", name="事实 / 合规 / 发布设置").click()
    page.wait_for_timeout(200)
    if tab:
        drawer(page).get_by_role("button", name=tab).click()
        page.wait_for_timeout(200)


def close_drawer(page):
    if drawer(page).count():
        drawer(page).get_by_role("button", name="关闭").click()
        page.wait_for_timeout(150)


def panel_text(page):
    return drawer(page).inner_text()


def return_count(page):
    m = re.search(r"退回 (\d+) 次", panel_text(page))
    return int(m.group(1)) if m else -1


def ls_article(page, aid):
    return page.evaluate(
        """(aid) => {
        const raw = localStorage.getItem('wxops:v1');
        if (!raw) return null;
        const s = JSON.parse(raw).state;
        const a = s.articles.find(x => x.id === aid);
        return a ? {status:a.status, returnCount:a.returnCount, compliance:a.compliance??null,
                    shareToken:a.shareToken??null, aiLabel:a.aiLabel, title:a.title,
                    block0:a.blocks && a.blocks[0] ? a.blocks[0].text : null,
                    scheduled:s.publishRecords.filter(r=>r.articleId===aid && r.status==='scheduled').length,
                    records:s.publishRecords.filter(r=>r.articleId===aid).map(r=>r.status)} : null;
    }""",
        aid,
    )


def ensure_persist(page):
    """切一次角色（同值）触发 persist 写入 localStorage"""
    page.goto(BASE + "/settings", wait_until="networkidle")
    page.wait_for_timeout(250)
    page.get_by_role("button", name=re.compile("管理员 ADMIN")).click()
    page.wait_for_timeout(250)


def run(browser, name, fn):
    ctx, page, errs = new_page(browser, accept_dl=False)
    try:
        ok, detail = fn(page, ctx)
    except Exception as e:  # noqa
        ok, detail = False, "EXCEPTION: " + str(e)[:300]
    if errs:
        detail += f" | errs={errs[:3]}"
    ctx.close()
    rec(name, ok, detail)


with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", headless=True)

    # ============================================================ R1: P0-01 回归
    def s_r1(page, ctx):
        page.goto(BASE + "/compose/ar_campus_first_year", wait_until="networkidle")
        page.wait_for_timeout(300)
        ta = page.locator("section:has-text('结构化正文')").last.locator("textarea").first
        ta.fill("人工复核之后加一句：本产品保本保息，零风险。")
        page.wait_for_timeout(300)
        st = status(page)
        open_panel(page, "发布设置")
        rc = return_count(page)
        close_drawer(page)
        ready_disabled = page.get_by_role("button", name="设为可发布").is_disabled()
        submit_disabled = page.get_by_role("button", name="提交人工复核").is_disabled()
        reason_txt = page.locator("section").first.inner_text()
        page.wait_for_timeout(100)
        a = ls_article(page, "ar_campus_first_year")
        page.goto(BASE + "/publish", wait_until="networkidle")
        page.wait_for_timeout(300)
        pub_txt = page.locator("section").first.inner_text()
        not_listed = "校招进银行首年" not in pub_txt
        ok = (
            st == "草稿" and rc == 1 and ready_disabled and submit_disabled
            and ("高危词" in reason_txt) and a and a["status"] == "DRAFT"
            and a["returnCount"] == 1 and not_listed
        )
        return ok, (
            f"改正文(保本保息)后 状态={st} 退回={rc} 设为可发布disabled={ready_disabled} "
            f"提交复核disabled={submit_disabled} 原因含高危词={'高危词' in reason_txt} "
            f"持久化={a and {k: a[k] for k in ('status','returnCount','compliance')}} /publish待发布未列出={not_listed}"
        )

    run(browser, "R1[P0-01] 已复核文章改正文(含高危词) → 回退草稿+returnCount 1+发表/提交均被禁", s_r1)

    # ============================================================ R1b: 正常改正文 → 回退 → 重新提交复核 → 可再 READY
    def s_r1b(page, ctx):
        page.goto(BASE + "/compose/ar_campus_first_year", wait_until="networkidle")
        page.wait_for_timeout(300)
        ta = page.locator("section:has-text('结构化正文')").last.locator("textarea").first
        ta.fill("正常修改后的段落，用于复验读回写。")
        page.wait_for_timeout(300)
        st1 = status(page)
        open_panel(page, "发布设置")
        rc1 = return_count(page)
        close_drawer(page)
        submit_disabled_after_edit = page.get_by_role("button", name="提交人工复核").is_disabled()
        # 重新提交复核 → 设为可发布
        page.get_by_role("button", name="提交人工复核").click()
        page.wait_for_timeout(300)
        st2 = status(page)
        close_drawer(page)
        ready_enabled = page.get_by_role("button", name="设为可发布").is_enabled()
        page.get_by_role("button", name="设为可发布").click()
        page.wait_for_timeout(300)
        st3 = status(page)
        ok = st1 == "草稿" and rc1 == 1 and (not submit_disabled_after_edit) and st2 == "已人工复核" and ready_enabled and st3 == "可发布"
        return ok, f"改正文后={st1}/rc={rc1} 提交可点={not submit_disabled_after_edit} → 提交后={st2} 设为可发布可点={ready_enabled} → {st3}"

    run(browser, "R1b 正常改正文 → 草稿(退回1) → 重新提交复核 → 设为可发布 全链路可恢复", s_r1b)

    # ============================================================ R2: P0-02 事实增删
    def s_r2a(page, ctx):
        page.goto(BASE + "/compose/ar_monthly_plan", wait_until="networkidle")
        page.wait_for_timeout(300)
        st0 = status(page)
        page.get_by_role("button", name="事实核查", exact=True).first.click()
        page.wait_for_timeout(250)
        n = drawer(page).locator('button[title="删除该事实"]').count()
        for _ in range(n):
            drawer(page).locator('button[title="删除该事实"]').first.click()
            page.wait_for_timeout(150)
        empty = "还没有事实论断" in panel_text(page)
        st1 = status(page)
        page.wait_for_timeout(100)
        a = ls_article(page, "ar_monthly_plan")
        page.goto(BASE + "/publish", wait_until="networkidle")
        page.wait_for_timeout(300)
        not_listed = "银行人的月度学习计划" not in page.locator("section").first.inner_text()
        ok = st0 == "可发布" and empty and st1 == "草稿" and a["returnCount"] == 1 and not_listed
        return ok, f"初始={st0} 删{n}条事实 空态={empty} 状态→{st1} rc={a['returnCount']} /publish待发布未列出={not_listed}"

    run(browser, "R2[P0-02] READY 删除全部事实（0 条）→ 回退草稿 + returnCount 1 + 不可排期", s_r2a)

    def s_r2b(page, ctx):
        page.goto(BASE + "/compose/ar_monthly_plan", wait_until="networkidle")
        page.wait_for_timeout(300)
        st0 = status(page)
        page.get_by_role("button", name="事实核查", exact=True).first.click()
        page.wait_for_timeout(250)
        drawer(page).get_by_role("button", name="新增事实").click()
        page.wait_for_timeout(250)
        st1 = status(page)
        ptext = panel_text(page)
        a = ls_article(page, "ar_monthly_plan")
        page.goto(BASE + "/publish", wait_until="networkidle")
        page.wait_for_timeout(300)
        not_listed = "银行人的月度学习计划" not in page.locator("section").first.inner_text()
        ok = st0 == "可发布" and st1 == "草稿" and ("未核实" in ptext) and a["returnCount"] == 1 and not_listed
        return ok, f"初始={st0} 新增未核实事实后={st1} 面板含未核实={'未核实' in ptext} rc={a['returnCount']} 未列出={not_listed}"

    run(browser, "R2b[P0-02] READY 新增 1 条未核实事实 → 回退草稿 + returnCount 1", s_r2b)

    # ============================================================ R3: P1-01/P1-02 已排期文章
    def s_r3(page, ctx):
        page.goto(BASE + "/compose/ar_afp_cfp", wait_until="networkidle")
        page.wait_for_timeout(300)
        st0 = status(page)
        submit_disabled = page.get_by_role("button", name="提交人工复核").is_disabled()
        open_panel(page, "发布设置")
        can_reject_disabled = drawer(page).get_by_role("button", name="退回修改").is_disabled()
        close_drawer(page)
        page.goto(BASE + "/publish", wait_until="networkidle")
        page.wait_for_timeout(300)
        tabs_before = page.locator("section").first.inner_text()
        records_before = page.locator("section").last.inner_text()
        # 回创作页改事实论断（不显式给 status → 自动降级 unverified）
        page.goto(BASE + "/compose/ar_afp_cfp", wait_until="networkidle")
        page.wait_for_timeout(300)
        page.get_by_role("button", name="事实核查", exact=True).first.click()
        page.wait_for_timeout(250)
        drawer(page).locator("textarea").first.fill("AFP 与 CFP 的培训与考试由行业机构组织")
        page.wait_for_timeout(300)
        st1 = status(page)
        sel_val = drawer(page).locator("select").first.input_value()
        close_drawer(page)
        open_panel(page, "发布设置")
        rc = return_count(page)
        close_drawer(page)
        a = ls_article(page, "ar_afp_cfp")
        page.goto(BASE + "/publish", wait_until="networkidle")
        page.wait_for_timeout(300)
        tabs_after = page.locator("section").first.inner_text()
        records_after = page.locator("section").last.inner_text()
        ok = (
            st0 == "已排期" and submit_disabled and can_reject_disabled
            and "已排期（1）" in tabs_before and "AFP 与 CFP" in records_before
            and st1 == "草稿" and sel_val == "unverified" and rc == 1
            and a["scheduled"] == 0 and a["status"] == "DRAFT"
            and "已排期（0）" in tabs_after and "AFP 与 CFP" not in records_after
        )
        return ok, (
            f"已排期初始: 提交复核disabled={submit_disabled} 退回修改disabled={can_reject_disabled} "
            f"tabs={'已排期（1）' in tabs_before} 发布记录含={'AFP 与 CFP' in records_before} | "
            f"改论断后 status={st1} 事实状态={sel_val} rc={rc} 排期记录数={a['scheduled']} | "
            f"tabs_after 已排期0={'已排期（0）' in tabs_after} 记录已移除={'AFP 与 CFP' not in records_after}"
        )

    run(browser, "R3[P1-01/02] 已排期文章改事实内容自动降级 unverified → 回退草稿 + 排期记录作废 + 不可提交复核/退回", s_r3)

    # ============================================================ R4: P1-03 词库更新 + 合规预检 block 出口
    def s_r4(page, ctx):
        page.goto(BASE + "/settings", wait_until="networkidle")
        page.wait_for_timeout(300)
        added = []
        for w in ["银行", "理财"]:
            page.locator('input[placeholder="新增词条，如：稳赚"]').fill(w)
            page.get_by_role("button", name="添加词条").click()
            page.wait_for_timeout(250)
            added.append(toast(page))
        page.goto(BASE + "/publish", wait_until="networkidle")
        page.wait_for_timeout(300)
        # (a) 出口实时复检：词库已更新，READY 文章在 /publish 直接点排期/标记发布应被拒
        art = page.locator("article:has-text('银行人的月度学习计划')")
        art.get_by_role("button", name="立即标记已发布").click()
        page.wait_for_timeout(250)
        t_pub = toast(page)
        art.get_by_role("button", name="排期").click()
        page.wait_for_timeout(250)
        t_sched = toast(page)
        page.wait_for_timeout(3500)  # 等 toast 消失
        listed_after = "银行人的月度学习计划" in page.locator("section").first.inner_text()
        # (b) 已排期文章 ar_afp_cfp 预检 block 后应回退并作废排期
        page.goto(BASE + "/compose/ar_afp_cfp", wait_until="networkidle")
        page.wait_for_timeout(300)
        page.get_by_role("button", name="合规预检", exact=True).first.click()
        page.wait_for_timeout(350)
        p_txt = panel_text(page)
        page.keyboard.press("Escape")
        page.locator("aside.fade-in").get_by_role("button", name="关闭").click()
        page.wait_for_timeout(200)
        st_afp = status(page)
        a_afp = ls_article(page, "ar_afp_cfp")
        # (c) READY 文章预检 block 后回退
        page.goto(BASE + "/compose/ar_monthly_plan", wait_until="networkidle")
        page.wait_for_timeout(300)
        page.get_by_role("button", name="合规预检", exact=True).first.click()
        page.wait_for_timeout(350)
        p_txt2 = panel_text(page)
        page.locator("aside.fade-in").get_by_role("button", name="关闭").click()
        page.wait_for_timeout(200)
        st_plan = status(page)
        a_plan = ls_article(page, "ar_monthly_plan")
        page.goto(BASE + "/publish", wait_until="networkidle")
        page.wait_for_timeout(300)
        tabs = page.locator("section").first.inner_text()
        no_sched = "已排期（0）" in tabs
        no_ready = "待发布（0）" in tabs
        ok = (
            "无法标记发布" in t_pub and "银行" in t_pub
            and "无法排期" in t_sched and "银行" in t_sched
            and listed_after
            and "高危阻断" in p_txt and st_afp == "草稿" and a_afp["returnCount"] == 1 and a_afp["scheduled"] == 0
            and "高危阻断" in p_txt2 and st_plan == "草稿" and a_plan["returnCount"] == 1
            and no_sched and no_ready
        )
        return ok, (
            f"加词={added} | /publish 标记发布='{t_pub}' 排期='{t_sched}' READY仍在列表={listed_after} | "
            f"已排期文章预检含高危阻断={'高危阻断' in p_txt} → status={st_afp} rc={a_afp['returnCount']} 排期记录={a_afp['scheduled']} | "
            f"READY 文章预检 → status={st_plan} rc={a_plan['returnCount']} | /publish 已排期0={no_sched} 待发布0={no_ready}"
        )

    run(browser, "R4[P1-03] 词库加高危词后：排期/发布出口实时复检拦截；合规预检 block 使 READY/SCHEDULED 回退+作废排期", s_r4)

    # ============================================================ R5: P1-06 小红书限制（门禁 + 双出口一致）
    def s_r5(page, ctx):
        page.goto(BASE + "/compose/ar_teller_to_rm", wait_until="networkidle")
        page.wait_for_timeout(300)
        title = "柜员转岗客户经理必备的三张证书与简历写法全解析附模板"  # 26 字
        page.locator('input[placeholder="输入文章标题"]').fill(title)
        page.wait_for_timeout(300)
        page.get_by_role("button", name="合规预检", exact=True).first.click()
        page.wait_for_timeout(300)
        page.locator("aside.fade-in").get_by_role("button", name="关闭").click()
        page.wait_for_timeout(200)
        page.get_by_role("button", name="提交人工复核").click()
        page.wait_for_timeout(300)
        page.locator("aside.fade-in").get_by_role("button", name="关闭").click()
        page.wait_for_timeout(200)
        st = status(page)
        ready_btn = page.get_by_role("button", name="设为可发布")
        ready_disabled = ready_btn.is_disabled()
        ready_title = ready_btn.get_attribute("title") or ""
        st_after_ready_try = st
        # compose 导出被拦且无下载
        dl = False
        try:
            with page.expect_download(timeout=1500):
                page.get_by_role("button", name="导出").first.click()
            dl = True
        except Exception:
            dl = False
        t_exp = toast(page)
        ok = (
            st == "已人工复核" and ready_disabled and ("小红书平台限制" in ready_title)
            and (not dl) and ("平台限制未满足" in t_exp) and ("26/20" in t_exp)
        )
        return ok, (
            f"26字标题 xhs 提交复核后状态={st} 设为可发布disabled={ready_disabled} title='{ready_title[:60]}' "
            f"compose导出下载={dl} toast='{t_exp}'"
        )

    run(browser, "R5[P1-06] 超限小红书文章：设为可发布被门禁拦截 + compose 导出被拦（文案一致）", s_r5)

    # ============================================================ R5b: /publish 导出（构造超限已发布文章）与正常导出
    def s_r5b(page_in, ctx):
        page = page_in
        ensure_persist(page)
        page.evaluate(
            """() => {
            const raw = JSON.parse(localStorage.getItem('wxops:v1'));
            raw.state.articles.unshift({
                id: 'ar_qa_over_xhs', title: '银行面试高频问题全解析：附三轮面试完整回答框架与评分表',
                platform: 'xhs', blocks: [{id:'bq1', type:'paragraph', text:'这是一段合规的测试正文。'}],
                styleId: 'business-classic', status: 'PUBLISHED', facts: [{id:'fq1', claim:'测试', sourceName:'来源', sourceUrl:'https://example.com', status:'verified', anchor:'[src:1]'}],
                returnCount: 0, aiLabel: true,
                xhs: { tags: ['t1','t2','t3','t4','t5','t6','t7','t8','t9','t10','t11','t12'], coverTitle: '超限测试' },
                createdAt: '2026-12-01 10:00', updatedAt: '2026-12-01 10:00'
            });
            localStorage.setItem('wxops:v1', JSON.stringify(raw));
        }"""
        )
        page.goto(BASE + "/publish", wait_until="networkidle")
        page.wait_for_timeout(400)
        page.get_by_role("button", name=re.compile("已发布（")).click()
        page.wait_for_timeout(250)
        over_dl = False
        try:
            with page.expect_download(timeout=1500):
                page.locator("article:has-text('银行面试高频问题全解析')").get_by_role("button", name="导出").click()
            over_dl = True
        except Exception:
            over_dl = False
        t_over = toast(page)
        page.wait_for_timeout(3500)
        # 正常种子小红书已发布文章导出仍应成功
        normal_dl = ""
        try:
            with page.expect_download(timeout=4000) as di:
                page.locator("article:has-text('银行面试高频问题：附回答框架')").get_by_role("button", name="导出").click()
            normal_dl = di.value.suggested_filename
        except Exception as e:
            normal_dl = "NO_DOWNLOAD:" + str(e)[:40]
        ok = (not over_dl) and ("平台限制未满足" in t_over) and ("标题 27/20" in t_over) and ("_小红书卡片.html" in normal_dl)
        return ok, f"超限文章下载={over_dl} toast='{t_over}' | 正常小红书已发布导出={normal_dl}"

    run(browser, "R5b[P1-06] /publish 导出：超限已发布文章被阻断（标题27/20），正常文章仍可导出", s_r5b)

    # ============================================================ D1: 6 套风格 + 样式切换不回退
    def s_d1(page, ctx):
        page.goto(BASE + "/compose/ar_monthly_plan", wait_until="networkidle")
        page.wait_for_timeout(300)
        st0 = status(page)
        base_text = page.locator(".lc-scope").first.inner_text()
        primaries = []
        texts_same = True
        for name in ["商务经典", "科技未来", "学院严谨", "清雅阅读", "活力青少", "极简高端"]:
            page.get_by_role("button", name=re.compile(name)).first.click()
            page.wait_for_timeout(120)
            pv = page.locator(".lc-scope").first
            primaries.append(pv.evaluate("el => getComputedStyle(el).getPropertyValue('--lc-primary').trim()"))
            if pv.inner_text() != base_text:
                texts_same = False
        st1 = status(page)
        a = ls_article(page, "ar_monthly_plan")
        # rc 看面板
        open_panel(page, "发布设置")
        rc = return_count(page)
        close_drawer(page)
        ok = len(set(primaries)) == 6 and texts_same and st0 == "可发布" and st1 == "可发布" and a["returnCount"] == 0 and rc == 0
        return ok, f"6 套主色={sorted(set(primaries))} 文本不变={texts_same} 状态 {st0}→{st1} rc={rc}"

    run(browser, "D1 回归：6 套风格切换（配色变/正文不变）且切换风格不触发回退", s_d1)

    # ============================================================ D2: READY 编辑正文/标题/切平台 回退+1
    def s_d2(page, ctx):
        page.goto(BASE + "/compose/ar_monthly_plan", wait_until="networkidle")
        page.wait_for_timeout(300)
        page.locator("section:has-text('结构化正文')").last.locator("textarea").first.fill("编辑后的正文内容。")
        page.wait_for_timeout(300)
        st_body = status(page)
        open_panel(page, "发布设置")
        rc1 = return_count(page)
        close_drawer(page)
        a = ls_article(page, "ar_monthly_plan")
        ok = st_body == "草稿" and rc1 == 1 and a["returnCount"] == 1
        return ok, f"READY 改正文 → {st_body} rc={rc1}"

    run(browser, "D2 回归：READY 编辑正文 → DRAFT + returnCount+1（指纹失效）", s_d2)

    # ============================================================ D3: 记录管理全链路（含 30 天前清理）
    def s_d3(page, ctx):
        page.goto(BASE + "/records", wait_until="networkidle")
        page.wait_for_timeout(300)

        def counts():
            t = page.locator("section").first.inner_text()
            l = re.search(r"操作流水（(\d+)）", t)
            r = re.search(r"回收站（(\d+)）", t)
            return (int(l.group(1)) if l else -1, int(r.group(1)) if r else -1)

        l0, r0 = counts()
        # 30 天前清理：应有 3 条并弹二次确认
        page.get_by_role("button", name=re.compile("按条件清理")).click()
        page.wait_for_timeout(120)
        page.get_by_role("button", name="清理 30 天前记录").click()
        page.wait_for_timeout(180)
        old_dlg = page.locator("[role=dialog]").inner_text()
        page.get_by_role("button", name="取消").click()
        page.wait_for_timeout(100)
        l_cancel, _ = counts()
        page.get_by_role("button", name=re.compile("按条件清理")).click()
        page.wait_for_timeout(120)
        page.get_by_role("button", name="清理 30 天前记录").click()
        page.wait_for_timeout(180)
        page.get_by_role("button", name=re.compile("清理 3 条")).click()
        page.wait_for_timeout(250)
        t_old = toast(page)
        l1, r1 = counts()
        page.wait_for_timeout(3200)
        # 单删：取消再确认
        page.locator('button[title="删除（移入回收站）"]').first.click()
        page.wait_for_timeout(150)
        dlg1 = page.locator("[role=dialog]").inner_text()
        page.get_by_role("button", name="取消").click()
        page.wait_for_timeout(120)
        l_c2, _ = counts()
        page.locator('button[title="删除（移入回收站）"]').first.click()
        page.wait_for_timeout(150)
        page.get_by_role("button", name="确认删除").click()
        page.wait_for_timeout(250)
        l2, r2 = counts()
        # 恢复
        page.get_by_role("button", name=re.compile("回收站（")).click()
        page.wait_for_timeout(200)
        page.locator("tbody tr").first.get_by_role("button", name="恢复").click()
        page.wait_for_timeout(150)
        rdlg = page.locator("[role=dialog]").inner_text()
        page.get_by_role("button", name="恢复", exact=True).last.click()
        page.wait_for_timeout(250)
        l3, r3 = counts()
        # 批量删 2
        page.get_by_role("button", name=re.compile("操作流水（")).click()
        page.wait_for_timeout(200)
        cbs = page.locator("tbody input[type=checkbox]")
        cbs.nth(0).check()
        cbs.nth(1).check()
        page.locator("button:has-text('批量删除所选')").click()
        page.wait_for_timeout(150)
        bdlg = page.locator("[role=dialog]").inner_text()
        page.locator('[role=dialog] button:has-text("删除 2 条")').click()
        page.wait_for_timeout(250)
        l4, r4 = counts()
        # 清空回收站 / 清空全部：仅验证二次确认弹窗
        page.get_by_role("button", name=re.compile("按条件清理")).click()
        page.wait_for_timeout(120)
        page.locator('button:has-text("清空回收站")').last.click()
        page.wait_for_timeout(180)
        recdlg = page.locator("[role=dialog]").inner_text()
        page.get_by_role("button", name="取消").click()
        page.wait_for_timeout(120)
        page.get_by_role("button", name=re.compile("按条件清理")).click()
        page.wait_for_timeout(120)
        page.get_by_role("button", name="清空全部记录").click()
        page.wait_for_timeout(180)
        alldlg = page.locator("[role=dialog]").inner_text()
        page.get_by_role("button", name="取消").click()
        page.wait_for_timeout(120)
        # 清理已忽略选题
        page.get_by_role("button", name=re.compile("按条件清理")).click()
        page.wait_for_timeout(120)
        page.get_by_role("button", name="清理已忽略选题").click()
        page.wait_for_timeout(180)
        igdlg = page.locator("[role=dialog]").inner_text()
        page.get_by_role("button", name=re.compile("清理 1 条")).click()
        page.wait_for_timeout(250)
        t_ig = toast(page)
        ok = (
            "影响条数：3 条" in old_dlg and "30 天前" in old_dlg
            and l_cancel == l0 and "已清理 3 条" in t_old and l1 == l0 - 3 and r1 == r0 + 3
            and "影响条数：1 条" in dlg1 and l_c2 == l0 - 3
            and l2 == l0 - 4 and r2 == r0 + 4
            and "恢复记录" in rdlg and l3 == l0 - 3 and r3 == r0 + 3
            and "影响条数：2 条" in bdlg and l4 == l0 - 5 and r4 == r0 + 5
            and "影响条数" in recdlg and "彻底删除" in recdlg
            and "影响条数" in alldlg and "不可恢复" in alldlg
            and "影响条数：1 条选题" in igdlg and "已清理 1 条已忽略选题" in t_ig
        )
        return ok, (
            f"初始流水={l0}/回收站={r0}；30天前弹窗='{old_dlg.splitlines()[0] if old_dlg else ''}' 条数={'影响条数：3 条' in old_dlg} "
            f"取消后={l_cancel} 确认后={l1}/{r1} toast='{t_old}'；单删取消={l_c2} 确认={l2}/{r2}；恢复弹窗={'恢复记录' in rdlg} 恢复后={l3}/{r3}；"
            f"批量弹窗={'影响条数：2 条' in bdlg} 后={l4}/{r4}；清空回收站弹窗={'影响条数' in recdlg}；清空全部弹窗={'不可恢复' in alldlg}；"
            f"已忽略选题弹窗={'影响条数：1 条选题' in igdlg} toast='{t_ig}'"
        )

    run(browser, "D3 回归：记录管理（30天前=3条二次确认、单删取消/确认、回收站恢复、批量、清空全部/回收站、清理已忽略选题）", s_d3)

    # ============================================================ D4: 分享只读 + 无效 token
    def s_d4(page, ctx):
        page.goto(BASE + "/compose/ar_campus_first_year", wait_until="networkidle")
        page.wait_for_timeout(300)
        open_panel(page, "发布设置")
        page.get_by_role("button", name=re.compile("生成只读分享链接")).click()
        page.wait_for_timeout(250)
        m = re.search(r"/share/([A-Za-z0-9]+)", panel_text(page))
        token = m.group(1) if m else ""
        p2 = ctx.new_page()
        p2.goto(f"{BASE}/share/{token}", wait_until="networkidle")
        p2.wait_for_timeout(300)
        dom = p2.evaluate(
            """() => ({b: document.querySelectorAll('button').length, i: document.querySelectorAll('input,textarea,select').length,
            e: document.querySelectorAll('[contenteditable]').length, t: document.body.innerText})"""
        )
        p3 = ctx.new_page()
        p3.goto(f"{BASE}/share/no-such-token-404", wait_until="networkidle")
        p3.wait_for_timeout(250)
        t3 = p3.locator("body").inner_text()
        ok = (
            bool(token) and dom["b"] == 0 and dom["i"] == 0 and dom["e"] == 0
            and "只读分享" in dom["t"] and "校招进银行首年" in dom["t"] and "已经过人工复核" in dom["t"]
            and "分享链接已失效" in t3
        )
        return ok, f"token={token} buttons={dom['b']} inputs={dom['i']} editable={dom['e']} AI已复核={'已经过人工复核' in dom['t']} 无效页={'分享链接已失效' in t3}"

    run(browser, "D4 回归：生成分享链接 → 只读页 0 button/0 input；无效 token 失效页", s_d4)

    # ============================================================ D5: VIEWER 只读（含上轮漏禁项）
    def s_d5(page, ctx):
        page.goto(BASE + "/settings", wait_until="networkidle")
        page.wait_for_timeout(250)
        page.get_by_role("button", name=re.compile("查看者 VIEWER")).click()
        page.wait_for_timeout(250)
        top = page.locator("header").inner_text()
        page.goto(BASE + "/compose/ar_monthly_plan", wait_until="networkidle")
        page.wait_for_timeout(300)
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
        open_panel(page, "发布设置")
        ps = drawer(page)
        r["reject"] = ps.get_by_role("button", name="退回修改").is_disabled()
        r["revert"] = ps.get_by_role("button", name="转为草稿").is_disabled()
        r["schedule"] = ps.get_by_role("button", name="排期").is_disabled()
        r["share"] = ps.get_by_role("button", name=re.compile("生成只读分享链接|撤销")).first.is_disabled()
        r["ai"] = ps.locator("input[type=checkbox]").first.is_disabled()
        close_drawer(page)
        page.goto(BASE + "/", wait_until="networkidle")
        page.wait_for_timeout(300)
        dash_adopt = page.get_by_role("button", name="采纳并创作").first.is_disabled()
        dash_ignore = page.get_by_role("button", name="忽略").first.is_disabled()
        page.goto(BASE + "/materials", wait_until="networkidle")
        page.wait_for_timeout(300)
        mat_del = page.locator('button[title*="删除配图"]').first.is_disabled()
        page.goto(BASE + "/publish", wait_until="networkidle")
        page.wait_for_timeout(300)
        pub_sched = page.locator("article:has-text('银行人的月度学习计划')").get_by_role("button", name="排期").is_disabled()
        ok = all(r.values()) and dash_adopt and dash_ignore and mat_del and pub_sched
        return ok, f"compose/面板={r} dashboard采纳disabled={dash_adopt} 忽略disabled={dash_ignore} 素材删除disabled={mat_del} publish排期disabled={pub_sched}"

    run(browser, "D5[P2-03] 回归：VIEWER 只读（创作页+抽屉+工作台+素材中心+发布页写按钮全部禁用）", s_d5)

    # ============================================================ D6: returnCount 3 次终止 + REJECTED 不可连点（P2-05）
    def s_d6(page, ctx):
        page.goto(BASE + "/compose/ar_campus_first_year", wait_until="networkidle")
        page.wait_for_timeout(300)
        open_panel(page, "发布设置")

        def reject_once():
            btn = drawer(page).get_by_role("button", name="退回修改")
            btn.click()
            page.wait_for_timeout(300)
            t = toast(page)
            page.wait_for_timeout(3200)
            return btn.is_disabled(), t

        dis1, t1 = reject_once()
        note1 = "当前为「已退回」" in panel_text(page)
        close_drawer(page)
        page.get_by_role("button", name="提交人工复核").click()
        page.wait_for_timeout(300)
        close_drawer(page)
        open_panel(page, "发布设置")
        dis2, t2 = reject_once()
        close_drawer(page)
        page.get_by_role("button", name="提交人工复核").click()
        page.wait_for_timeout(300)
        close_drawer(page)
        open_panel(page, "发布设置")
        dis3, t3 = reject_once()
        panel = panel_text(page)
        first_sec = page.locator("section").first.inner_text()
        rc = return_count(page)
        ok = (
            dis1 and "退回计数 1" in t1 and note1
            and "退回计数 2" in t2
            and "已终止" in t3 and "3 次" in t3 and "已终止，建议放弃该选题" in first_sec and "退回 3 次" in panel and rc == 3
        )
        return ok, f"第1次退回后按钮disabled={dis1} toast='{t1}' 已退回提示={note1}；第2次 toast='{t2}'；第3次 toast='{t3}' rc={rc} 顶栏终止提示={'已终止，建议放弃该选题' in first_sec}"

    run(browser, "D6[P2-05] 退回修改 3 次（中间需重新提交复核）→ 已终止提示；REJECTED 下退回/提交状态正确", s_d6)

    # ============================================================ D7: AI 标识文案随状态 + 工作台采纳
    def s_d7(page, ctx):
        page.goto(BASE + "/compose/ar_fund_vs_sec", wait_until="networkidle")
        page.wait_for_timeout(300)
        open_panel(page, "发布设置")
        t_draft = [l for l in panel_text(page).splitlines() if "AI 辅助生成" in l]
        close_drawer(page)
        page.goto(BASE + "/compose/ar_campus_first_year", wait_until="networkidle")
        page.wait_for_timeout(300)
        open_panel(page, "发布设置")
        t_rev = [l for l in panel_text(page).splitlines() if "AI 辅助生成" in l]
        close_drawer(page)
        page.goto(BASE + "/", wait_until="networkidle")
        page.wait_for_timeout(300)
        page.get_by_role("button", name="采纳并创作").first.click()
        page.wait_for_url(re.compile(r"/compose/.+"), timeout=5000)
        page.wait_for_timeout(300)
        ok = (
            any("尚未完成人工复核" in x for x in t_draft)
            and any("已经过人工复核" in x for x in t_rev)
            and "/compose/" in page.url
            and "结构化正文" in page.locator("body").inner_text()
        )
        return ok, f"DRAFT文案={t_draft} HUMAN_REVIEWED文案={t_rev} 采纳跳转={page.url}"

    run(browser, "D7 回归：AI 标识文案随真实复核状态变化；工作台采纳并创作跳转 /compose/:id", s_d7)

    browser.close()

print("==== Round-2 回归结果 ====")
for x in R:
    print(("PASS" if x["ok"] else "FAIL"), "|", x["name"])
    print("     ", x["detail"])
print("\n合计", len(R), "项，FAIL", sum(1 for x in R if not x["ok"]))
