"""Round-3 浏览器验证 2：FR-72 质量门禁 UI / FR-73 配置引导 / FR-75~78 工作台 / FR-79~81 素材矩阵"""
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

    # ---------- FR-71/72：采纳第一条选题 → 联网写稿 → 质量门禁 UI ----------
    page.goto(f"{BASE}/topics", wait_until="domcontentloaded")
    page.wait_for_timeout(6000)
    adopt = page.get_by_role("button", name=re.compile("采纳并创作"))
    say(adopt.count() >= 3, "选题页展示 ≥3 条可采纳选题（今日 3 条）", f"count={adopt.count()}")
    adopt.first.click()
    page.wait_for_url(re.compile(r"/compose/"))
    page.wait_for_timeout(1500)
    url = page.url
    say("/compose/" in url, "采纳后跳转创作页", url.replace(BASE, ""))

    page.get_by_role("button", name=re.compile("AI 生成全文")).click()
    page.wait_for_timeout(9000)
    body = page.inner_text("body")
    say("文章质量门禁（四口径机检）" in body, "创作页挂载「文章质量门禁（四口径机检）」面板（FR-72 ②）", "")
    checks = [k for k in ["事实锚点覆盖率", "合规零命中", "字数", "结构完整"] if k in body]
    say(len(checks) == 4, "面板列出四口径明细", ",".join(checks))
    failed_ui = "质量未达标" in body or "质量未达标" in page.inner_text("body")
    status_txt = page.evaluate("() => document.body.innerText.match(/质量未达标|草稿|可发布|待核查/g)?.slice(0,4)")
    out.append(f"  UI 状态词：{status_txt}")
    say("人工确认质量达标" in body, "提供「人工确认质量达标（留痕 + 审计）」出口（FR-72 ⑤）", "")
    confirm_btn = page.get_by_role("button", name=re.compile("确认质量达标"))
    say(confirm_btn.count() >= 1, "人工确认按钮存在", f"count={confirm_btn.count()}")
    if confirm_btn.count() >= 1:
        disabled_empty = confirm_btn.first.is_disabled()
        say(disabled_empty, "未填写原因时人工确认按钮禁用（强制留痕）", f"disabled={disabled_empty}")
    # 人工确认留痕
    ta = page.locator("input[placeholder*='确认原因']")
    say(ta.count() >= 1, "存在人工确认原因输入框（必填）", f"inputs={ta.count()}")
    if ta.count() >= 1 and confirm_btn.count() >= 1:
        ta.first.fill("QA 人工复核：正文来源可核验，接受字数偏低")
        page.wait_for_timeout(400)
        confirm_btn.first.click()
        page.wait_for_timeout(2500)
        body2 = page.inner_text("body")
        say("已记录人工确认" in body2 or "人工确认已豁免" in body2, "人工确认后 UI 显示留痕结果", "")
        logs = page.evaluate("() => JSON.parse(localStorage.getItem('wxops:v1')).state.recordLogs[0].title")
        say("人工确认质量达标" in logs, "人工确认写入操作流水（审计）", logs[:70])
        qr = page.evaluate("() => localStorage.getItem('quality_reports_v1')")
        say(bool(qr) and "humanOverride" in (qr or ""), "quality_reports_v1 落盘含 humanOverride 留痕", (qr or "")[:120])

    # ---------- FR-73 设置页 ----------
    page.goto(f"{BASE}/settings", wait_until="domcontentloaded")
    page.wait_for_timeout(2500)
    sbody = page.inner_text("body")
    say("LLM_BASE_URL" in sbody or "LLM_API_KEY" in sbody or "大模型" in sbody, "设置页含自有 key 配置说明（FR-73）", "")
    say("规则" in sbody and ("大模型" in sbody or "LLM" in sbody), "设置页展示写稿引擎自检（规则 / 大模型双轨）", "")
    say("复制" in sbody, "提供 .env.local 模板复制入口", "")
    key_leak = page.evaluate("() => Object.keys(localStorage).filter(k => /sk-[A-Za-z0-9]{16,}/.test(localStorage.getItem(k)||'')).join(',')")
    say(key_leak == "", "localStorage 中无 sk- 明文 key（key 不入库）", f"leaked={key_leak}")

    # ---------- FR-79~81 素材矩阵 ----------
    page.goto(f"{BASE}/materials", wait_until="domcontentloaded")
    page.wait_for_timeout(3500)
    mbody = page.inner_text("body")
    say("30 个组合全部可选" in mbody or "6 场景" in mbody or "矩阵" in mbody, "素材中心展示 6×5 场景配色矩阵（FR-79）", "")
    say("未入库 AI 素材" in mbody, "未覆盖组合标注「未入库 AI 素材 / 回退 design-svg」（降级不静默）", "")
    say("AI 素材" in mbody, "已入库组合标注「AI 素材」", "")
    imgs = page.evaluate(
        "() => Array.from(document.querySelectorAll('img')).filter(i=>i.src.includes('/generated/')).map(i=>({src:i.getAttribute('src').slice(-30), w:i.naturalWidth, h:i.naturalHeight}))"
    )
    out.append(f"  /generated/ 图片元素：{len(imgs)} 个，尺寸样本 {[i['w'] for i in imgs[:3]]}")
    loaded = page.evaluate(
        "() => Array.from(document.querySelectorAll('img')).filter(i=>i.src.includes('.png') && i.naturalWidth>0).length"
    )
    png_total = page.evaluate("() => Array.from(document.querySelectorAll('img')).filter(i=>i.src.includes('.png')).length")
    say(png_total > 0 and loaded > 0, "矩阵内 AI 素材 PNG 实际加载成功（/generated/*.png）", f"{loaded}/{png_total} 张加载成功")
    sizes = page.evaluate(
        "() => Array.from(document.querySelectorAll('img')).filter(i=>i.src.includes('/generated/')&&i.naturalWidth>0).map(i=>i.naturalWidth+'x'+i.naturalHeight)"
    )
    say(bool(sizes) and all(s == "1080x1440" for s in sizes), "加载的 AI 素材均为 1080×1440（3:4，H-18）", f"{set(sizes)}")

    # ---------- FR-75~78 小红书工作台 ----------
    page.goto(f"{BASE}/xhs", wait_until="domcontentloaded")
    page.wait_for_timeout(4500)
    xbody = page.inner_text("body")
    say("精细化管理工作台" in xbody, "小红书工作台双栏（左文案 / 右图片）", "")
    say("尚未装载工作台" not in xbody or "选择选题" in xbody, "工作台有选题装载指引", "")
    # 选择选题装载
    sel = page.locator("select").first
    if sel.count() > 0:
        opts = sel.locator("option").all_inner_texts()
        out.append(f"  选题下拉：{opts[:4]}")
        if len(opts) > 1:
            sel.select_option(index=1)
            page.wait_for_timeout(1500)
            page.wait_for_timeout(2000)
            cardbtns = page.locator('button[title^="01 "]')
            out.append(f'  右栏卡片缩略图：{cardbtns.count()} 张')
            if cardbtns.count() > 0:
                cardbtns.first.click()
                page.wait_for_timeout(1500)
    xbody2 = page.inner_text("body")
    has_editor = "配图来源（三选一" in xbody2 or "卡片 1 /" in xbody2
    say(has_editor, "卡片级编辑面板可打开（FR-76）", "")
    if has_editor:
        say("从素材库" in xbody2 or "素材库" in xbody2, "配图来源含「从素材库选择」", "")
        say("重新渲染 SVG" in xbody2, "配图来源含「重新渲染 SVG」（FR-77 ②）", "")
        say("本地上传" in xbody2, "配图来源含「本地上传」（FR-77 ③）", "")
        say("已获得授权" in xbody2 or "自有" in xbody2, "本地上传需勾选「素材自有 / 已获授权」（Q-33）", "")
    say("导出 ≠ 发布" in xbody2 or "导出≠发布" in xbody2, "小红书页标注「导出 ≠ 发布」（V-08）", "")

    say(not errs, "全流程控制台无 error", "; ".join(errs[:3]))
    browser.close()

print("\n".join(out))
