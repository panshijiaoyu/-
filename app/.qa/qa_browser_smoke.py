"""QA 浏览器验证脚本 1：逐路由冒烟 + console/pageerror 监听"""
import json
import os
import sys
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:5173"
OUT = os.path.dirname(os.path.abspath(__file__))

ROUTES = [
    ("/", ["今日 3 条爆款选题推荐", "待办", "最近文章", "双平台数据概览"]),
    ("/topics", ["今日 3 条爆款主题推荐", "选题池", "选题采纳率"]),
    ("/compose", ["选择一篇文章开始创作"]),
    ("/compose/ar_fund_vs_sec", ["结构化正文", "排版风格", "事实核查"]),
    ("/materials", ["排版风格库（6 套）", "配图库", "品牌 VI"]),
    ("/reference", ["参考情报使用说明", "二创角度建议"]),
    ("/publish", ["待发布", "已排期", "已发布", "发布记录"]),
    ("/data", ["两平台指标口径不同，不可相加", "录入数据", "文章表现排行"]),
    ("/records", ["操作流水", "回收站", "按条件清理"]),
    ("/settings", ["角色切换", "平台规则配置", "合规词库管理", "AI 标识设置", "数据管理"]),
    ("/share/s2026banker", ["只读分享"]),
    ("/share/invalid-token-xyz", ["分享链接已失效"]),
]

report = []

with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", headless=True)
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    page = ctx.new_page()
    console_errors = []
    page_errors = []
    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: page_errors.append(str(e)))

    # 首屏先访问 / 让 store 从种子初始化 localStorage
    page.goto(BASE + "/", wait_until="networkidle")
    page.wait_for_timeout(300)

    for path, expects in ROUTES:
        console_errors.clear()
        page_errors.clear()
        nav_error = ""
        try:
            page.goto(BASE + path, wait_until="domcontentloaded")
            page.wait_for_timeout(700)
        except Exception as e:  # noqa
            nav_error = str(e)
        body = page.locator("body").inner_text()
        missing = [e for e in expects if e not in body]
        entry = {
            "path": path,
            "nav_error": nav_error,
            "body_len": len(body),
            "text_len": len(body.strip()),
            "missing_expect": missing,
            "console_errors": list(console_errors),
            "page_errors": list(page_errors),
            "title": page.title(),
        }
        report.append(entry)

    # 无效路由重定向
    page.goto(BASE + "/not-a-route", wait_until="domcontentloaded")
    page.wait_for_timeout(500)
    report.append({"path": "/not-a-route", "final_url": page.url})

    # 分享页 DOM 中是否包含任何编辑类元素
    page.goto(BASE + "/share/s2026banker", wait_until="networkidle")
    page.wait_for_timeout(500)
    share_dom = page.evaluate(
        """() => ({
        buttons: document.querySelectorAll('button').length,
        inputs: document.querySelectorAll('input,textarea,select').length,
        editables: document.querySelectorAll('[contenteditable]').length,
        text: document.body.innerText.slice(0, 500),
    })"""
    )
    report.append({"share_dom": share_dom})
    page.screenshot(path=os.path.join(OUT, "shot-share.png"), full_page=False)

    browser.close()

print(json.dumps(report, ensure_ascii=False, indent=1))
