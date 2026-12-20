"""QA 浏览器验证脚本 2：核心交互路径（8 条）真实点击验证"""
import json
import os
import re
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:5173"
OUT = os.path.dirname(os.path.abspath(__file__))
R = []          # 结果条目
LOG = []        # 过程记录


def rec(name, ok, detail):
    R.append({"name": name, "ok": bool(ok), "detail": detail})


def log(msg):
    LOG.append(msg)


def new_page(browser):
    ctx = browser.new_context(viewport={"width": 1440, "height": 900}, accept_downloads=True)
    page = ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
    page.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" else None)
    return ctx, page, errs


STATUS_LABELS = ["草稿", "事实已核", "合规通过", "已人工复核", "可发布", "已排期", "已发布", "已退回"]


def compose_status(page):
    sec = page.locator("section").first
    chips = sec.locator("span.chip").all_inner_texts()
    for c in chips:
        c = c.strip()
        for s in STATUS_LABELS:
            if c == s:
                return s
    return "UNKNOWN:" + "|".join(c.strip() for c in chips)


def toast_text(page):
    t = page.locator("[role=status]")
    if t.count() == 0:
        return ""
    return t.first.inner_text().replace("\n", " ")


with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", headless=True)

    # ------------------------------------------------------------------ 1. 工作台采纳选题 → /compose/:id
    ctx, page, errs = new_page(browser)
    page.goto(BASE + "/", wait_until="networkidle")
    page.get_by_role("button", name="采纳并创作").first.click()
    page.wait_for_url(re.compile(r"/compose/.+"), timeout=5000)
    page.wait_for_timeout(300)
    url = page.url
    title_val = page.locator('input[placeholder="输入文章标题"]').input_value()
    st_new = compose_status(page)
    rec("1. 工作台「采纳并创作」进入 /compose/:id（草稿、标题取自选题）", "/compose/ar_" in url and len(title_val) > 0 and st_new == "草稿",
        f"url={url} title={title_val[:24]} 状态={st_new} errs={errs}")

    # ------------------------------------------------------------------ 2. 6 套风格切换，样式变、正文零丢失
    preview = page.locator(".lc-scope").first
    base_text = preview.inner_text()
    blocks_txt = page.locator("section:has-text('结构化正文')").last.inner_text()
    block_cnt = re.search(r"(\d+)\s*个内容块", blocks_txt)
    block_cnt = block_cnt.group(1) if block_cnt else "?"

    base_var = preview.evaluate("el => getComputedStyle(el).getPropertyValue('--lc-primary').trim()")
    theme_names = ["商务经典", "科技未来", "学院严谨", "清雅阅读", "活力青少", "极简高端"]
    theme_report = []
    all_ok = True
    for name in theme_names:
        page.get_by_role("button", name=re.compile(name)).first.click()
        page.wait_for_timeout(120)
        pv = page.locator(".lc-scope").first
        v = pv.evaluate("el => getComputedStyle(el).getPropertyValue('--lc-primary').trim()")
        txt = pv.inner_text()
        deco = page.locator(".lc-title").first.get_attribute("data-deco")
        theme_report.append({"theme": name, "primary": v, "deco": deco, "text_same": txt == base_text})
        if txt != base_text:
            all_ok = False
        base_text = txt
    blocks_txt2 = page.locator("section:has-text('结构化正文')").last.inner_text()
    block_cnt2 = re.search(r"(\d+)\s*个内容块", blocks_txt2)
    block_cnt2 = block_cnt2.group(1) if block_cnt2 else "?"
    primaries = {t["primary"] for t in theme_report}
    rec("2. 切换 6 套风格：配色/标题装饰变化、正文文本不变、块数不变",
        all_ok and block_cnt == block_cnt2 and len(primaries) >= 5,
        f"块数 {block_cnt}->{block_cnt2}；6 套主色={sorted(primaries)}；样式={[(t['theme'], t['deco']) for t in theme_report]}")
    ctx.close()

    # ------------------------------------------------------------------ 3. 事实核查：改 unverified → 提交被禁
    ctx, page, errs = new_page(browser)
    page.goto(BASE + "/compose/ar_campus_first_year", wait_until="networkidle")
    page.wait_for_timeout(300)
    st0 = compose_status(page)
    submit = page.get_by_role("button", name="提交人工复核")
    dis0 = submit.is_disabled()   # HUMAN_REVIEWED 非可提交状态 → 应禁用（P1-02 修复）
    page.get_by_role("button", name="事实核查", exact=True).first.click()
    page.wait_for_timeout(200)
    aside = page.locator("aside.fade-in")
    aside.locator("select").first.select_option("unverified")
    page.wait_for_timeout(200)
    st1 = compose_status(page)
    submit = page.get_by_role("button", name="提交人工复核")
    dis1 = submit.is_disabled()
    sec_txt = page.locator("section").first.inner_text()
    reason_shown = "当前不可用" in sec_txt
    fact_hint = aside.inner_text()
    aside.locator("select").first.select_option("verified")
    page.wait_for_timeout(200)
    st2 = compose_status(page)
    en2 = page.get_by_role("button", name="提交人工复核").is_enabled()
    rec("3. 已人工复核文章提交复核按钮禁用；事实改 unverified → 回退草稿且提交禁用；改回 verified 后（草稿态）提交恢复可用",
        st0 == "已人工复核" and dis0 and st1 == "草稿" and dis1 and reason_shown and en2,
        f"状态 {st0}→{st1}→{st2}；初始(已人工复核)提交禁用={dis0}→改unverified后禁用={dis1}→改回verified后可提交={en2}；原因文案={reason_shown}；面板提示含「未核实」={'未核实' in fact_hint}")
    ctx.close()

    # ------------------------------------------------------------------ 4. 合规阻断：正文加"保本保息"
    ctx, page, errs = new_page(browser)
    page.goto(BASE + "/compose/ar_campus_first_year", wait_until="networkidle")
    page.wait_for_timeout(300)
    ta = page.locator("section:has-text('结构化正文')").last.locator("textarea").first
    ta.fill("保本保息，稳赚不赔，零风险。")
    page.wait_for_timeout(250)
    st_after_edit = compose_status(page)
    page.get_by_role("button", name="合规预检", exact=True).first.click()
    page.wait_for_timeout(300)
    aside_txt = page.locator("aside.fade-in").inner_text() if page.locator("aside.fade-in").count() else ""
    sub = page.get_by_role("button", name="提交人工复核")
    reason_txt = page.locator("section").first.inner_text()
    rec("4. 正文写入「保本保息」→ 合规预检命中高危词硬阻断、提交人工复核禁用",
        st_after_edit == "草稿" and "高危阻断" in aside_txt and sub.is_disabled() and "命中高危词" in reason_txt,
        f"编辑后状态={st_after_edit}；档板含高危阻断={'高危阻断' in aside_txt}；提交禁用={sub.is_disabled()}；"
        f"命中词={[w for w in ['保本保息', '稳赚不赔', '零风险'] if w in aside_txt]}")
    ctx.close()

    # ------------------------------------------------------------------ 5. 小红书视图：卡片分页 + 计数
    ctx, page, errs = new_page(browser)
    page.goto(BASE + "/compose/ar_teller_to_rm", wait_until="networkidle")
    page.wait_for_timeout(400)
    pv_text = page.locator("section:has-text('预览')").first.inner_text()
    cards = page.locator(".xhs-card").count()
    cnt_cards = re.search(r"图集 (\d+) / (\d+) 张", pv_text)
    cnt_title = re.search(r"标题 (\d+) / (\d+)", pv_text)
    cnt_body = re.search(r"正文 (\d+) / (\d+)", pv_text)
    cnt_tags = re.search(r"话题 (\d+) / (\d+)", pv_text)
    cards_match = bool(cnt_cards) and int(cnt_cards.group(1)) == cards and cards >= 2
    # 话题上限：加到 10 后被拦
    tag_input = page.locator('input[placeholder="输入话题后回车"]')
    for i in range(6):
        tag_input.fill(f"补充话题{i}")
        tag_input.press("Enter")
        page.wait_for_timeout(80)
    tag_txt = page.locator("section:has-text('预览')").first.inner_text()
    tags_now = re.search(r"话题 (\d+) / (\d+)", tag_txt)
    tag_input.fill("第十一个话题")
    tag_input.press("Enter")
    page.wait_for_timeout(150)
    t_msg = toast_text(page)
    tags_after = re.search(r"话题 (\d+) / (\d+)", page.locator("section:has-text('预览')").first.inner_text())
    # 超限标题 → 导出被拦
    page.locator('input[placeholder="输入文章标题"]').fill("这是一个超过二十个字的小红书标题用来验证超限提示与导出阻断")
    page.wait_for_timeout(200)
    over_txt = page.locator("section:has-text('预览')").first.inner_text()
    page.get_by_role("button", name="导出").first.click()
    page.wait_for_timeout(200)
    exp_toast = toast_text(page)
    rec("5. 小红书卡片分页与计数（标题/正文/图集/话题），超限阻断导出",
        cards_match and bool(cnt_title) and cnt_title.group(2) == "20" and bool(cnt_body) and cnt_body.group(2) == "1000"
        and tags_now and tags_now.group(1) == "10" and "上线" not in t_msg and "上限" in t_msg and tags_after.group(1) == "10"
        and "已超限" in over_txt and "平台限制未满足" in exp_toast and "标题 29/20" in exp_toast,
        f"卡片={cards} 图集计数={cnt_cards.group(0) if cnt_cards else None} 标题={cnt_title.group(0) if cnt_title else None} "
        f"正文={cnt_body.group(0) if cnt_body else None} 话题={tags_now.group(0) if tags_now else None} "
        f"第11个话题提示='{t_msg}' 话题数={tags_after.group(0) if tags_after else None} 导出提示='{exp_toast}'")
    ctx.close()

    # ------------------------------------------------------------------ 6. 记录管理：二次确认 → 回收站 → 恢复
    ctx, page, errs = new_page(browser)
    page.goto(BASE + "/records", wait_until="networkidle")
    page.wait_for_timeout(300)

    def log_count():
        t = page.locator("section").first.inner_text()
        m = re.search(r"操作流水（(\d+)）", t)
        return int(m.group(1)) if m else -1

    def recycle_count():
        t = page.locator("section").first.inner_text()
        m = re.search(r"回收站（(\d+)）", t)
        return int(m.group(1)) if m else -1

    c0 = log_count()
    r0 = recycle_count()
    # 30 天前清理（种子含 3 条 30 天前流水，P2-06 修复）→ 二次确认显示影响 3 条
    page.get_by_role("button", name=re.compile("按条件清理")).click()
    page.wait_for_timeout(120)
    page.get_by_role("button", name="清理 30 天前记录").click()
    page.wait_for_timeout(180)
    old_dlg = page.locator("[role=dialog]").inner_text()
    page.get_by_role("button", name=re.compile("清理 3 条")).click()
    page.wait_for_timeout(250)
    old_toast = toast_text(page)
    c_after_old = log_count()
    r_after_old = recycle_count()
    page.wait_for_timeout(3200)
    # 单条删除：取消 → 不生效
    page.locator('button[title="删除（移入回收站）"]').first.click()
    page.wait_for_timeout(150)
    dlg = page.locator('[role=dialog]')
    dlg_txt = dlg.inner_text()
    page.get_by_role("button", name="取消").click()
    page.wait_for_timeout(120)
    c_cancel = log_count()
    # 单条删除：确认
    page.locator('button[title="删除（移入回收站）"]').first.click()
    page.wait_for_timeout(150)
    dlg_txt2 = page.locator("[role=dialog]").inner_text()
    page.get_by_role("button", name="确认删除").click()
    page.wait_for_timeout(200)
    c1 = log_count()
    r1 = recycle_count()
    # 回收站恢复
    page.get_by_role("button", name=re.compile("回收站（")).click()
    page.wait_for_timeout(200)
    rec_row = page.locator("tbody tr").first
    rec_row.get_by_role("button", name="恢复").click()
    page.wait_for_timeout(150)
    rdlg = page.locator("[role=dialog]").inner_text()
    page.get_by_role("button", name="恢复", exact=True).last.click()
    page.wait_for_timeout(200)
    c2 = log_count()
    r2 = recycle_count()
    # 批量删除两条
    page.get_by_role("button", name=re.compile("操作流水（")).click()
    page.wait_for_timeout(200)
    cbs = page.locator("tbody input[type=checkbox]")
    cbs.nth(0).check()
    cbs.nth(1).check()
    batch_btn = page.locator("button:has-text('批量删除所选')")
    batch_label = batch_btn.inner_text()
    batch_btn.click()
    page.wait_for_timeout(150)
    bdlg = page.locator("[role=dialog]").inner_text()
    page.locator('[role=dialog] button:has-text("删除 2 条")').click()
    page.wait_for_timeout(200)
    c3 = log_count()
    r3 = recycle_count()
    # 按条件清理：清空全部记录 / 清空回收站（只看二次确认，不确认）
    page.get_by_role("button", name=re.compile("按条件清理")).click()
    page.wait_for_timeout(120)
    page.get_by_role("button", name="清空全部记录").click()
    page.wait_for_timeout(150)
    alldlg = page.locator("[role=dialog]").inner_text()
    page.get_by_role("button", name="取消").click()
    page.wait_for_timeout(100)
    page.get_by_role("button", name=re.compile("按条件清理")).click()
    page.wait_for_timeout(120)
    page.locator('button:has-text("清空回收站")').last.click()
    page.wait_for_timeout(150)
    recdlg = page.locator("[role=dialog]").inner_text()
    page.get_by_role("button", name="取消").click()
    page.wait_for_timeout(100)
    # 清理已忽略选题
    page.get_by_role("button", name=re.compile("按条件清理")).click()
    page.wait_for_timeout(120)
    page.get_by_role("button", name="清理已忽略选题").click()
    page.wait_for_timeout(150)
    igdlg = page.locator("[role=dialog]").inner_text()
    page.get_by_role("button", name=re.compile("清理 1 条")).click()
    page.wait_for_timeout(200)
    ig_toast = toast_text(page)

    ok6 = (
        "影响条数：3 条" in old_dlg and "30 天前" in old_dlg
        and "已清理 3 条 30 天前的记录" in old_toast and c_after_old == c0 - 3 and r_after_old == r0 + 3
        and "影响条数：1 条" in dlg_txt and c_cancel == c0 - 3
        and "影响条数：1 条" in dlg_txt2 and c1 == c0 - 4 and r1 == r0 + 4
        and "恢复记录" in rdlg and c2 == c0 - 3 and r2 == r0 + 3
        and "（2）" in batch_label and "影响条数：2 条" in bdlg and c3 == c0 - 5 and r3 == r0 + 5
        and "影响条数" in alldlg and "不可恢复" in alldlg
        and "影响条数" in recdlg and "彻底删除" in recdlg
        and "影响条数：1 条选题" in igdlg and "已清理 1 条" in ig_toast
    )
    rec("6. 记录管理：30 天前清理/单条/批量删除与清理全部走二次确认并显示影响条数，回收站可恢复", ok6,
        f"初始流水={c0}/回收站={r0}；30天前弹窗={'影响条数：3 条' in old_dlg} 清理后={c_after_old}/{r_after_old} toast={old_toast!r}；"
        f"单删弹窗含条数={'影响条数：1 条' in dlg_txt} 取消后={c_cancel} 确认后={c1}/回收站={r1} 恢复后={c2}/{r2}；"
        f"批量弹窗={'影响条数：2 条' in bdlg} 批量后={c3}/{r3}；清空全部弹窗={'不可恢复' in alldlg} 清空回收站弹窗={'彻底删除' in recdlg}；"
        f"已忽略选题弹窗={'影响条数：1 条选题' in igdlg} toast={ig_toast!r}")
    ctx.close()

    # ------------------------------------------------------------------ 7. 角色 VIEWER 只读
    ctx, page, errs = new_page(browser)
    page.goto(BASE + "/settings", wait_until="networkidle")
    page.get_by_role("button", name=re.compile("查看者 VIEWER")).click()
    page.wait_for_timeout(200)
    topbar = page.locator("header").inner_text()
    page.goto(BASE + "/compose/ar_monthly_plan", wait_until="networkidle")
    page.wait_for_timeout(300)
    r = {
        "只读标识": "只读模式" in topbar,
        "标题输入禁用": page.locator('input[placeholder="输入文章标题"]').is_disabled(),
        "正文编辑器禁用": page.locator("section:has-text('结构化正文')").last.locator("textarea").first.is_disabled(),
        "风格按钮禁用": page.locator("section:has-text('排版风格')").get_by_role("button").first.is_disabled(),
        "提交复核禁用": page.get_by_role("button", name="提交人工复核").is_disabled(),
        "设为可发布禁用": page.get_by_role("button", name="设为可发布").is_disabled(),
        "事实核查按钮禁用": page.get_by_role("button", name="事实核查", exact=True).first.is_disabled(),
        "合规预检按钮禁用": page.get_by_role("button", name="合规预检", exact=True).first.is_disabled(),
    }
    # 打开抽屉面板（按钮本身未禁用，属只读查询入口）
    page.get_by_role("button", name="事实 / 合规 / 发布设置").click()
    page.wait_for_timeout(200)
    panel_btns = page.locator("aside button").all()
    panel_disabled = [b.is_disabled() for b in panel_btns if b.inner_text().strip() not in ("", "关闭")]
    aside_txt = page.locator("aside.fade-in").inner_text()
    # 发布设置面板的写按钮
    page.locator("aside.fade-in").get_by_role("button", name="发布设置").click()
    page.wait_for_timeout(200)
    ps = page.locator("aside.fade-in")
    r["退回修改禁用"] = ps.get_by_role("button", name="退回修改").is_disabled()
    r["转为草稿禁用"] = ps.get_by_role("button", name="转为草稿").is_disabled()
    r["排期禁用"] = ps.get_by_role("button", name="排期").is_disabled()
    r["生成分享禁用"] = ps.get_by_role("button", name=re.compile("生成只读分享链接|撤销")).first.is_disabled()
    # 工作台、素材中心、发布页是否有漏禁的写按钮（P2-03 修复后应全部 disabled，不再点击避免卡死）
    page.goto(BASE + "/", wait_until="networkidle")
    page.wait_for_timeout(300)
    dash_adopt_disabled = page.get_by_role("button", name="采纳并创作").first.is_disabled()
    dash_ignore_disabled = page.get_by_role("button", name="忽略").first.is_disabled()
    page.goto(BASE + "/materials", wait_until="networkidle")
    page.wait_for_timeout(300)
    mat_del_disabled = page.locator('button[title*="删除配图"]').first.is_disabled()
    page.goto(BASE + "/publish", wait_until="networkidle")
    page.wait_for_timeout(300)
    pub_sched_disabled = page.locator("article:has-text('银行人的月度学习计划')").get_by_role("button", name="排期").is_disabled()
    rec("7. 角色切 VIEWER：全站写操作禁用（创作页/面板）",
        all(r.values()),
        f"创作页检查={r}；抽屉其它按钮 disabled 列表={panel_disabled}")
    rec("7b. VIEWER 下工作台「采纳并创作/忽略」、素材中心删除配图、发布页排期按钮均禁用（P2-03）",
        dash_adopt_disabled and dash_ignore_disabled and mat_del_disabled and pub_sched_disabled,
        f"dashboard 采纳 disabled={dash_adopt_disabled} 忽略 disabled={dash_ignore_disabled}；"
        f"素材中心删除配图 disabled={mat_del_disabled}；publish 排期 disabled={pub_sched_disabled}")
    ctx.close()

    # ------------------------------------------------------------------ 8. 只读分享页
    ctx, page, errs = new_page(browser)
    page.goto(BASE + "/compose/ar_campus_first_year", wait_until="networkidle")
    page.wait_for_timeout(300)
    page.get_by_role("button", name="事实 / 合规 / 发布设置").click()
    page.wait_for_timeout(200)
    page.locator("aside.fade-in").get_by_role("button", name="发布设置").click()
    page.wait_for_timeout(200)
    page.get_by_role("button", name=re.compile("生成只读分享链接")).click()
    page.wait_for_timeout(250)
    share_txt = page.locator("aside.fade-in").inner_text()
    m = re.search(r"/share/([A-Za-z0-9]+)", share_txt)
    token = m.group(1) if m else ""
    ai_txt_panel = page.locator("aside.fade-in").inner_text()
    page2 = ctx.new_page()
    page2.goto(f"{BASE}/share/{token}", wait_until="networkidle")
    page2.wait_for_timeout(300)
    dom = page2.evaluate(
        """() => ({
        buttons: document.querySelectorAll('button').length,
        inputs: document.querySelectorAll('input,textarea,select').length,
        editable: document.querySelectorAll('[contenteditable=true]').length,
        text: document.body.innerText,
    })"""
    )
    page2.screenshot(path=os.path.join(OUT, "shot-share-generated.png"))
    page3 = ctx.new_page()
    page3.goto(f"{BASE}/share/no-such-token-404", wait_until="networkidle")
    page3.wait_for_timeout(300)
    invalid_txt = page3.locator("body").inner_text()
    rec("8. 生成分享链接→ /share/:token 只读且无任何编辑元素；无效 token 显示失效页",
        bool(token) and dom["buttons"] == 0 and dom["inputs"] == 0 and dom["editable"] == 0
        and "只读分享" in dom["text"] and "校招进银行首年" in dom["text"]
        and "已经过人工复核" in dom["text"] and "分享链接已失效" in invalid_txt,
        f"token={token} buttons={dom['buttons']} inputs={dom['inputs']} editable={dom['editable']} "
        f"AI文案含已复核={'已经过人工复核' in dom['text']} 无效页={'分享链接已失效' in invalid_txt}")
    ctx.close()

    browser.close()

print("==== 交互验证结果 ====")
for x in R:
    print(("PASS" if x["ok"] else "FAIL"), "|", x["name"])
    print("     ", x["detail"])
print("\n失败/待关注条目数:", sum(1 for x in R if not x["ok"]))
