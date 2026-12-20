"""QA 独立复验：内容创作详情页 /compose/:id 预览栏「下方空白」样式修复的几何测量。

只读探测，不改应用状态；对 DOM 的临时改写在页面内执行且随即还原。
用法：python .qa/qa_preview_blank_probe.py
"""
import json
import sys

from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:5174"
AID = "ar_campus_first_year"
R = []


def rec(name, ok, detail):
    R.append({"name": name, "ok": bool(ok), "detail": detail})
    print(("PASS | " if ok else "FAIL | ") + name + " | " + str(detail))


METRICS = r"""
() => {
  const sec = document.querySelector('section[class*="xl:sticky"]');
  if (!sec) return { found: false };
  const grid = sec.parentElement;
  const header = sec.children[0];
  const inner = sec.children[1];
  const main = document.querySelector('main');
  const sr = sec.getBoundingClientRect();
  const ir = inner.getBoundingClientRect();
  const hr = header.getBoundingClientRect();
  const mr = main.getBoundingClientRect();
  const scs = getComputedStyle(sec);
  const ics = getComputedStyle(inner);
  const gcs = getComputedStyle(grid);
  const mcs = getComputedStyle(main);
  return {
    found: true,
    viewport: { w: window.innerWidth, h: window.innerHeight },
    sectionClass: sec.className,
    section: { top: sr.top, bottom: sr.bottom, h: sr.height },
    header: { h: hr.height },
    inner: { top: ir.top, bottom: ir.bottom, h: ir.height },
    gapBelowInner: +(sr.bottom - ir.bottom).toFixed(2),
    stretchedExtra: +(sr.height - (hr.height + ir.height)).toFixed(2),
    borderY: +(parseFloat(scs.borderTopWidth) + parseFloat(scs.borderBottomWidth)).toFixed(2),
    sectionStyle: { position: scs.position, top: scs.top, alignSelf: scs.alignSelf, overflow: scs.overflow },
    innerStyle: { maxHeight: ics.maxHeight, overflowY: ics.overflowY, position: ics.position },
    gridStyle: { display: gcs.display, alignItems: gcs.alignItems, cols: gcs.gridTemplateColumns },
    main: { top: mr.top, bottom: mr.bottom, h: mr.height, clientH: main.clientHeight, scrollH: main.scrollHeight,
            overflowY: mcs.overflowY, scrollTop: main.scrollTop, paddingTop: parseFloat(mcs.paddingTop),
            paddingBottom: parseFloat(mcs.paddingBottom) },
    innerScrollable: inner.scrollHeight > inner.clientHeight,
    sectionFitsMain: sr.height <= main.clientHeight,
  };
}
"""


def open_page(browser, w, h):
    ctx = browser.new_context(viewport={"width": w, "height": h})
    page = ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
    page.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" else None)
    page.goto(f"{BASE}/compose/{AID}", wait_until="networkidle")
    page.wait_for_timeout(600)
    return ctx, page, errs


# Chromium 会把 flex-start 归一化为 flow-start / start；统一视为「非 stretch」
START_VALS = ("start", "flex-start", "flow-start", "self-start")


def stretched_ok(m):
    """无空白判定：section 高度 = header + 内部容器 + 上下边框（.card 自带 1px border）"""
    return abs(m["stretchedExtra"] - m["borderY"]) <= 1.0


with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", headless=True)

    # ---------------- 1. xl 视口（1440x900）：网格/预览栏几何 ----------------
    ctx, page, errs = open_page(browser, 1440, 900)
    m = page.evaluate(METRICS)
    rec("1440x900：找到预览 section 且网格为两栏", m.get("found") and len(m["gridStyle"]["cols"].split()) == 2,
        f"cols={m['gridStyle']['cols']}")
    rec("1440x900：网格 align-items 已生效（非 stretch）", m["gridStyle"]["alignItems"] in START_VALS,
        m["gridStyle"]["alignItems"])
    rec("1440x900：section 未被拉伸（高度=header+内部滚动容器+边框，下方无空白）",
        stretched_ok(m) and abs(m["gapBelowInner"] - m["borderY"]) <= 1.0,
        f"stretchedExtra={m['stretchedExtra']} borderY={m['borderY']} gapBelowInner={m['gapBelowInner']} "
        f"secH={m['section']['h']:.1f} headerH={m['header']['h']:.1f} innerH={m['inner']['h']:.1f}")
    rec("1440x900：section 为 sticky / top 0 / align-self start / overflow hidden",
        m["sectionStyle"]["position"] == "sticky" and m["sectionStyle"]["top"] == "0px"
        and m["sectionStyle"]["alignSelf"] in START_VALS and m["sectionStyle"]["overflow"] == "hidden",
        json.dumps(m["sectionStyle"], ensure_ascii=False))
    rec("1440x900：内部滚动容器 max-height=780px / overflow-y auto / 自身非 sticky",
        m["innerStyle"]["maxHeight"] == "780px" and m["innerStyle"]["overflowY"] == "auto"
        and m["innerStyle"]["position"] == "static",
        json.dumps(m["innerStyle"], ensure_ascii=False))
    rec("1440x900：<main> 为 overflow-y auto（sticky 的滚动容器前提）", m["main"]["overflowY"] == "auto",
        json.dumps(m["main"], ensure_ascii=False))

    # ---------------- 2. 滚动后 sticky 是否真正跟随 ----------------
    page.evaluate("() => { const m = document.querySelector('main'); m.scrollTop = 500; }")
    page.wait_for_timeout(300)
    s = page.evaluate(METRICS)
    # sticky top:0 相对 main 的 padding 内沿吸附（内边距 24px 内均视为正常跟随）
    sec_top = s["section"]["top"]
    main_top = page.evaluate("() => document.querySelector('main').getBoundingClientRect().top")
    pad_top = s["main"]["paddingTop"]
    rec("1440x900：main 下滚 500px 后预览栏吸顶跟随（section.top 落在 main.top ~ main.top+padding 之间）",
        0 <= sec_top - main_top <= pad_top + 2 and s["main"]["scrollTop"] >= 500,
        f"scrollTop={s['main']['scrollTop']} secTop={sec_top:.1f} mainTop={main_top:.1f} padTop={pad_top}")
    rec("1440x900：滚动后 section 仍未超出网格容器底部（不溢出/不被裁切）",
        s["section"]["bottom"] <= page.evaluate(
            "() => document.querySelector('section[class*=\"xl:sticky\"]').parentElement.getBoundingClientRect().bottom"
        ) + 1.5, f"secBottom={s['section']['bottom']:.1f}")

    # ---------------- 3. 短内容模拟：右栏高度应随内容收缩，不产生空白 ----------------
    short = page.evaluate(
        r"""
        () => {
          const sec = document.querySelector('section[class*="xl:sticky"]');
          const inner = sec.children[1];
          const keep = Array.from(inner.children).map((n) => n.style.display);
          Array.from(inner.children).forEach((n) => (n.style.display = 'none'));
          inner.style.overflowY = 'hidden';
          const sr = sec.getBoundingClientRect();
          const hr = sec.children[0].getBoundingClientRect();
          const ir = inner.getBoundingClientRect();
          const scs = getComputedStyle(sec);
          const out = { secH: sr.height, headerH: hr.height, innerH: ir.height, gap: sr.bottom - ir.bottom,
                        borderY: parseFloat(scs.borderTopWidth) + parseFloat(scs.borderBottomWidth),
                        stretched: sr.height - (hr.height + ir.height) };
          Array.from(inner.children).forEach((n, i) => (n.style.display = keep[i]));
          inner.style.overflowY = '';
          return out;
        }
        """
    )
    rec("短内容模拟（隐藏预览内容）：section 收缩为 header+内边距+边框，无拉伸空白",
        abs(short["stretched"] - short["borderY"]) <= 1.0 and short["secH"] < 150,
        json.dumps(short, ensure_ascii=False))
    rec("1440x900：无 console/pageerror", len(errs) == 0, errs[:2])
    ctx.close()

    # ---------------- 4. 低于 xl 断点（1000px）：单列 + 无 sticky 副作用 ----------------
    ctx, page, errs = open_page(browser, 1000, 800)
    m2 = page.evaluate(METRICS)
    rec("1000x800（<xl）：单列布局且 section position 为 static（无 sticky 副作用）",
        len(m2["gridStyle"]["cols"].split()) == 1 and m2["sectionStyle"]["position"] == "static",
        f"cols={m2['gridStyle']['cols']} position={m2['sectionStyle']['position']}")
    rec("1000x800：单列下 section 同样无拉伸空白",
        stretched_ok(m2), f"stretchedExtra={m2['stretchedExtra']} borderY={m2['borderY']}")
    ctx.close()

    # ---------------- 5. 其它常见视口：预览栏高度与 main 可视高度关系 ----------------
    for w, h in [(1920, 1080), (1366, 768), (1536, 864)]:
        ctx, page, _ = open_page(browser, w, h)
        mm = page.evaluate(METRICS)
        over = mm["section"]["h"] - mm["main"]["clientH"]
        rec(f"{w}x{h}：无拉伸空白（信息项，附带 main 可视高度对比）",
            stretched_ok(mm),
            f"stretchedExtra={mm['stretchedExtra']} borderY={mm['borderY']} secH={mm['section']['h']:.0f} "
            f"mainClientH={mm['main']['clientH']} 超出视口={over:.0f}px")
        if over > 2:
            # 短视口下预览栏高于 main 可视高度：验证滚到底后底部可达，且内部可滚动
            page.evaluate("() => { const m = document.querySelector('main'); m.scrollTop = m.scrollHeight; }")
            page.wait_for_timeout(300)
            tail = page.evaluate(METRICS)
            rec(f"{w}x{h}：滚到页尾后预览栏底部可达（底部不永久被裁切）",
                tail["section"]["bottom"] <= tail["main"]["top"] + tail["main"]["clientH"] + 2,
                f"secBottom={tail['section']['bottom']:.1f} mainBottom="
                f"{tail['main']['top'] + tail['main']['clientH']:.1f} innerScrollable={tail['innerScrollable']}")
        ctx.close()

    browser.close()

failed = [r for r in R if not r["ok"]]
print(f"\n==== 合计 {len(R)} 项，通过 {len(R) - len(failed)} 项，失败 {len(failed)} 项 ====")
sys.exit(1 if failed else 0)
