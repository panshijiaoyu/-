"""QA 独立复验（浏览器真实点击）：内容创作详情页「复制到公众号」是否真的把排版正文写进剪贴板。

只读探测：仅点击「复制到公众号」按钮、读取剪贴板与 toast，不改应用数据、不写 localStorage。
用法：python .qa/qa_mpcopy_browser_probe.py
依赖：.tmp-check/mpcopy_expected.json（由 .qa/qa_indep_mpcopy.ts 导出，同一篇文章的期望内容）
"""
import json
import re

from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:5174"
AID = "ar_fund_vs_sec"
EXP = json.load(open(".tmp-check/mpcopy_expected.json", encoding="utf-8"))

R = []


def rec(name, ok, detail=""):
    R.append({"name": name, "ok": bool(ok), "detail": str(detail)})
    print(("PASS | " if ok else "FAIL | ") + name + " | " + str(detail))


READ_CLIP = r"""
async () => {
  const out = { ok: false, types: [], html: '', text: '', err: '' };
  try {
    const items = await navigator.clipboard.read();
    for (const it of items) {
      for (const t of it.types) {
        out.types.push(t);
        const blob = await it.getType(t);
        if (t === 'text/html') out.html = await blob.text();
        if (t === 'text/plain') out.text = await blob.text();
      }
    }
    out.ok = true;
  } catch (e) {
    out.err = String(e && e.message ? e.message : e);
  }
  return out;
}
"""

BTN_ORDER = r"""
() => {
  const btns = Array.from(document.querySelectorAll('button'));
  const idx = (label) => btns.findIndex((b) => (b.textContent || '').includes(label));
  const copy = btns.find((b) => (b.textContent || '').includes('复制到公众号'));
  return {
    total: btns.length,
    iCopy: idx('复制到公众号'),
    iExport: idx('导出'),
    iReset: idx('重置'),
    disabled: copy ? copy.disabled : null,
    title: copy ? copy.getAttribute('title') : null,
    ariaLabel: copy ? copy.getAttribute('aria-label') : null,
    hasClipboard: !!(navigator.clipboard && navigator.clipboard.write),
    hasClipboardItem: typeof ClipboardItem !== 'undefined',
    secureContext: window.isSecureContext,
  };
}
"""

with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", headless=True)
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    ctx.grant_permissions(["clipboard-read", "clipboard-write"])
    page = ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
    page.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" else None)

    page.goto(f"{BASE}/compose/{AID}", wait_until="networkidle")
    page.wait_for_timeout(600)

    info = page.evaluate(BTN_ORDER)
    rec(
        "B1 浏览器：详情页工具栏存在「复制到公众号」按钮，可见且可用",
        info["iCopy"] >= 0 and info["disabled"] is False,
        f"iCopy={info['iCopy']} disabled={info['disabled']}",
    )
    rec(
        "B2 浏览器：按钮位于「导出」之前、「重置」更后（DOM 顺序）",
        info["iCopy"] >= 0 and info["iCopy"] < info["iExport"] < info["iReset"],
        f"copy={info['iCopy']} export={info['iExport']} reset={info['iReset']}",
    )
    rec(
        "B3 浏览器：按钮 title 说明用途（含「粘贴」与「标题请在后台标题栏填写」）",
        bool(info["title"]) and "复制到公众号" in info["title"] and "粘贴" in info["title"],
        (info["title"] or "")[:70],
    )
    rec(
        "B4 浏览器环境：127.0.0.1 为安全上下文，ClipboardItem + navigator.clipboard.write 均可用",
        info["secureContext"] and info["hasClipboard"] and info["hasClipboardItem"],
        f"secure={info['secureContext']} write={info['hasClipboard']} ClipboardItem={info['hasClipboardItem']}",
    )

    # 点击复制
    page.evaluate("async () => { try { await navigator.clipboard.writeText('QA-SENTINEL'); } catch (e) {} }")
    page.locator('button:has-text("复制到公众号")').first.click()
    page.wait_for_timeout(900)

    toast_ok = page.evaluate(
        "() => document.body.innerText.includes('已复制到公众号（含排版样式）：到公众号编辑器正文处直接粘贴即可，标题请单独填写')"
    )
    rec("B5 点击后成功 toast 出现（文案与实现一致）", toast_ok)

    clip = page.evaluate(READ_CLIP)
    rec("B6 剪贴板读回成功（grant clipboard-read/write）", clip["ok"], clip["err"] or f"types={clip['types']}")

    html = clip["html"] or ""
    # Chromium 读回富文本时会附带 StartFragment 注释与 charset meta，先剥掉再比结构
    norm = html.replace("<!--StartFragment-->", "").replace("<!--EndFragment-->", "")
    norm = re.sub(r"^<meta[^>]*charset[^>]*>", "", norm, flags=re.I)
    norm = re.sub(r"<meta[^>]*charset[^>]*>", "", norm, flags=re.I)

    rec(
        "B7 剪贴板 text/html：确实是公众号正文片段（<section 开头 / </section> 结尾，单个 section）",
        norm.strip().startswith("<section") and norm.strip().endswith("</section>") and norm.count("<section") == 1,
        f"len={len(norm)} head={norm[:90]!r}",
    )
    rec(
        "B8 剪贴板 text/html：含内联排版样式 max-width:677px，且不含 <h1 / doctype / <html / <body（不重复标题、无文档骨架）",
        "max-width:677px" in norm
        and "<h1" not in norm.lower()
        and "<!doctype" not in norm.lower()
        and "<html" not in norm.lower()
        and "<body" not in norm.lower(),
        f"maxWidth={'max-width:677px' in norm} h1={'<h1' in norm.lower()} doctype={'<!doctype' in norm.lower()}",
    )
    rec(
        "B9 剪贴板 text/html：HTML 未被清洗成纯文本（仍保留 p/ul/li/h2 等排版标签）",
        ("<p " in norm or "<p>" in norm) and ("<li " in norm or "<li>" in norm) and ("<h2 " in norm or "<h2>" in norm),
        f"p={'<p' in norm} li={'<li' in norm} h2={'<h2' in norm}",
    )

    plain = clip["text"] or ""
    # Chromium 写入 text/plain 时会把 \n 规范成 \r\n（Windows 行尾），比对前统一换行符
    plain_lf = plain.replace("\r\n", "\n")
    rec(
        "B10 剪贴板 text/plain：按换行符归一（CRLF→LF）后与 buildWechatPlainText(同一篇) 逐字符一致",
        plain_lf == EXP["plain"],
        f"clipboard={len(plain)} lf={len(plain_lf)} expected={len(EXP['plain'])} "
        f"crlf={plain.count(chr(13) + chr(10))} expectedNewlines={EXP['plain'].count(chr(10))}",
    )
    rec(
        "B11 剪贴板 text/plain：列表项以「• 」为前缀且不含 HTML 标签",
        "• " in plain and "<" not in plain,
        f"bullet={'• ' in plain} hasAngle={'<' in plain}",
    )

    # 富文本内容与期望片段的一致性（按文本内容比对，忽略 Chrome 的规范化）
    exp_body = EXP["clip"]
    exp_texts = re.findall(r">([^<>]{6,})<", exp_body)
    exp_texts = [t.strip() for t in exp_texts if t.strip()]
    missing = [t for t in exp_texts if t not in norm]
    rec(
        "B12 剪贴板 text/html：期望片段中的全部正文文本（段落/标题/列表/引用/图注/AI 标识）都能在剪贴板内容中逐条找到",
        len(exp_texts) > 0 and len(missing) == 0,
        f"texts={len(exp_texts)} missing={len(missing)}" + (f" first={missing[:2]}" if missing else ""),
    )
    rec(
        "B13 剪贴板 text/html：AI 标识文案在剪贴板内容中（article.aiLabel=true 时必现）",
        EXP["aiLabelText"] in norm,
        f"aiLabelText={EXP['aiLabelText']}",
    )

    rec("B14 浏览器：全流程 0 条 pageerror / console.error", len(errs) == 0, " | ".join(errs[:2]) or "errors=0")

    ctx.close()

    # ---------------- 兜底路径：模拟「非安全上下文 / 老浏览器」（navigator.clipboard 与 ClipboardItem 均不可用）----------------
    ctx2 = browser.new_context(viewport={"width": 1440, "height": 900})
    ctx2.add_init_script(
        """
        try { Object.defineProperty(navigator, 'clipboard', { get: () => undefined, configurable: true }); } catch (e) {}
        try { Object.defineProperty(window, 'ClipboardItem', { get: () => undefined, configurable: true }); } catch (e) {}
        """
    )
    page2 = ctx2.new_page()
    page2.goto(f"{BASE}/compose/{AID}", wait_until="networkidle")
    page2.wait_for_timeout(500)
    env2 = page2.evaluate(
        "() => ({ hasClipboard: !!(navigator.clipboard && navigator.clipboard.write), hasItem: typeof ClipboardItem !== 'undefined', hasExec: typeof document.execCommand === 'function' })"
    )
    rec(
        "B15 兜底场景：已屏蔽 navigator.clipboard 与 ClipboardItem（模拟 http 非安全上下文）",
        (not env2["hasClipboard"]) and (not env2["hasItem"]) and env2["hasExec"],
        json.dumps(env2),
    )

    page2.locator('button:has-text("复制到公众号")').first.click()
    page2.wait_for_timeout(1000)
    toast2 = page2.evaluate("() => document.body.innerText.includes('已复制到公众号（含排版样式）')")
    rec("B16 兜底场景：点击后仍走通（ContentEditable + execCommand），成功 toast 出现", toast2)
    ctx2.close()

    # 用一个具备剪贴板权限的新上下文读回：验证兜底写入的确实是带内联样式的富文本
    ctx3 = browser.new_context()
    ctx3.grant_permissions(["clipboard-read", "clipboard-write"])
    page3 = ctx3.new_page()
    page3.goto(f"{BASE}/", wait_until="domcontentloaded")
    page3.wait_for_timeout(500)
    clip2 = page3.evaluate(READ_CLIP)
    html2 = (clip2["html"] or "").replace("<!--StartFragment-->", "").replace("<!--EndFragment-->", "")
    rich_tags = [t for t in ("<p ", "<p>", "<ul", "<li", "<h2", "<blockquote", "<hr") if t in html2]
    rec(
        "B17 兜底写入的剪贴板仍是富文本（p / ul / li / h2 / blockquote 等块级标签与内联样式保留），未被降级成纯文本",
        len(rich_tags) >= 4 and ("font-size" in html2 or "color" in html2),
        f"len={len(html2)} tags={[t.strip('< ') for t in rich_tags]}",
    )
    rec(
        "B18 兜底写入同时带 text/plain（列表项「• 」前缀仍在）",
        "• " in (clip2["text"] or ""),
        f"plainLen={len(clip2['text'] or '')}",
    )
    rec(
        "B19 兜底路径现状记录：Blink 的 execCommand 序列化会丢掉最外层 <section> 容器（无 max-width:677px）——见观察项 QA-MP-02",
        ("<section" not in html2) and ("max-width:677px" not in html2) and ("<h1" not in html2.lower()),
        f"sections={html2.count('<section')} has677={'max-width:677px' in html2}",
    )
    ctx3.close()

    browser.close()

passed = sum(1 for r in R if r["ok"])
print(f"==== 浏览器 E2E（复制到公众号）：合计 {len(R)} 项，通过 {passed} 项，失败 {len(R) - passed} 项 ====")
if passed != len(R):
    raise SystemExit(1)
