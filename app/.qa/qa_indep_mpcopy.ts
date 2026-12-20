/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * QA 独立复验（5174）：内容创作详情页「复制到公众号」。
 *
 * 原则：
 *  - 不引用 scripts/selfcheck.ts 的任何断言结论，用例全部自建；
 *  - 只读 src/**，不改动产品源码；
 *  - Article / StyleTheme 夹具全部独立构造（不复用 seed 数据）；
 *  - SSR 渲染用例以种子文章为「结构底座」再替换 blocks/title/platform/role（zustand v4 SSR 读 getInitialState）。
 *
 * 运行：node .qa/build_qa_indep_mpcopy.mjs && node .tmp-check/qa_indep_mpcopy.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { useAppStore } from '../src/store/useAppStore'
import Compose from '../src/pages/Compose'
import type { Article, Block, StyleTheme } from '../src/types'
import {
  buildAiLabelText,
  buildWechatClipboardHtml,
  buildWechatHtml,
  buildWechatPlainText,
  copyWechatForMp,
} from '../src/lib/exportHtml'
// @ts-ignore 基线快照为纯 JS（改动前打包产物原文抽取），不参与类型检查
import { buildWechatHtml as buildWechatHtmlBaseline } from './baseline_exporthtml_pre_mpcopy.mjs'

let pass = 0
let fail = 0
const failures: string[] = []
function check(name: string, ok: boolean, evidence = ''): void {
  if (ok) {
    pass += 1
    console.log(`PASS | ${name}${evidence ? ' | ' + evidence : ''}`)
  } else {
    fail += 1
    failures.push(`${name}${evidence ? ' | ' + evidence : ''}`)
    console.log(`FAIL | ${name}${evidence ? ' | ' + evidence : ''}`)
  }
}
const sha = (s: string): string => createHash('sha256').update(s, 'utf8').digest('hex')
void sha

/* ============================================================
 * 0. 夹具：独立构造的 Article / StyleTheme
 * ============================================================ */
const AI_LABEL = '本文由 AI 辅助生成，尚未完成人工复核。'

function mkArticle(over: Partial<Article> = {}): Article {
  return {
    id: 'qa-mp-1',
    title: 'QA 夹具标题-独立构造',
    platform: 'wechat',
    blocks: [],
    styleId: 'qa-style-1',
    status: 'DRAFT',
    facts: [],
    returnCount: 0,
    aiLabel: true,
    createdAt: '2026-12-20 09:00',
    updatedAt: '2026-12-20 09:00',
    ...over,
  } as Article
}

const FULL_BLOCKS: Block[] = [
  { id: 'b1', type: 'heading', text: '小标题一：先看费率' },
  { id: 'b2', type: 'paragraph', text: '正文第一段，含换行\n第二行内容。' },
  { id: 'b3', type: 'list', items: ['要点一：管理费率', '要点二：历史回撤', '   '] },
  { id: 'b4', type: 'quote', text: '引用：理财有风险，投资需谨慎。' },
  { id: 'b5', type: 'callout', text: '提示：本文不构成投资建议。' },
  { id: 'b6', type: 'image', imageUrl: 'https://example.com/a.png?v=1&w=2', caption: '图注：基金与证券对比' },
  { id: 'b7', type: 'divider' },
  { id: 'b8', type: 'paragraph', text: '正文第二段：收尾。' },
]

const MULTI_LEVEL_BLOCKS: Block[] = [
  { id: 'm1', type: 'heading', text: '第一章 总览' },
  { id: 'm2', type: 'paragraph', text: '概览正文。' },
  { id: 'm3', type: 'heading', text: '第二章 费率对比' },
  { id: 'm4', type: 'list', items: ['A 类：申购费 1.5%', 'B 类：无申购费', 'C 类：销售服务费'] },
  { id: 'm5', type: 'heading', text: '第三章 结论' },
  { id: 'm6', type: 'quote', text: '结论引用块。' },
]

const SPECIAL_BLOCKS: Block[] = [
  { id: 's1', type: 'paragraph', text: 'A & B < C > D "双引号" \'单引号\' 结束' },
  { id: 's2', type: 'heading', text: '<b>粗体？</b> & <img src=x>' },
  { id: 's3', type: 'list', items: ['1 < 2 & 3 > 0', '"引号项"'] },
  { id: 's4', type: 'paragraph', text: '<script>alert(1)</script>' },
]

const FIX = {
  full: mkArticle({ id: 'fx-full', blocks: FULL_BLOCKS }),
  noAi: mkArticle({ id: 'fx-noai', blocks: FULL_BLOCKS, aiLabel: false }),
  empty: mkArticle({ id: 'fx-empty', blocks: [] }),
  blankText: mkArticle({ id: 'fx-blank', blocks: [{ id: 'w1', type: 'paragraph', text: '   ' }] }),
  multi: mkArticle({ id: 'fx-multi', blocks: MULTI_LEVEL_BLOCKS }),
  special: mkArticle({ id: 'fx-special', blocks: SPECIAL_BLOCKS }),
  xhs: mkArticle({ id: 'fx-xhs', platform: 'xhs', blocks: FULL_BLOCKS }),
}
const ALL_FIXTURES: Array<[string, Article]> = Object.entries(FIX) as Array<[string, Article]>

/** 主题 A：带完整自定义 token，用于验证 token 真正流入内联样式 */
const THEME_A: StyleTheme = {
  id: 'qa-theme-a',
  name: 'QA 主题 A',
  desc: '',
  scene: '',
  swatch: ['#123456', '#AA5500'],
  tokens: {
    '--lc-primary': '#123456',
    '--lc-accent': '#AA5500',
    '--lc-bg': '#FCFCFA',
    '--lc-text': '#222222',
    '--lc-muted': '#777777',
    '--lc-title-size': '28px',
    '--lc-body-size': '15px',
    '--lc-line-height': '1.8',
    '--lc-radius': '10px',
    '--lc-quote-style': 'card',
    '--lc-quote-bg': '#EFEFEF',
    '--lc-quote-border': '#123456',
    '--lc-divider-style': 'dashed',
    '--lc-title-deco': 'gradient',
    '--lc-title-align': 'left',
    '--lc-para-indent': '2em',
  },
}

/** 主题矩阵：7 种 title-deco × 不同 quote / divider 风格（用于与改动前基线逐字节比对） */
const DECOS = ['none', 'underline', 'gradient', 'thin-line', 'block-tag', 'numbered', 'double']
const QUOTES = ['left-bar', 'hairline', 'card']
const DIVS = ['solid', 'double', 'dashed', 'hairline']
const MATRIX_THEMES: StyleTheme[] = DECOS.map((deco, i) => ({
  id: `qa-t-${deco}`,
  name: `QA 主题 ${deco}`,
  desc: '',
  scene: '',
  swatch: ['#1F3A5F', '#C9A063'],
  tokens: {
    '--lc-primary': i % 2 === 0 ? '#1F3A5F' : '#2B4C7E',
    '--lc-primary-bright': '#345E8C',
    '--lc-accent': i % 3 === 0 ? '#C9A063' : '#B08B4F',
    '--lc-bg': '#FFFFFF',
    '--lc-text': '#1F2933',
    '--lc-muted': '#6B7280',
    '--lc-title-align': i % 2 === 0 ? 'center' : 'left',
    '--lc-title-weight': '700',
    '--lc-title-size': '24px',
    '--lc-title-deco': deco,
    '--lc-body-size': '16px',
    '--lc-line-height': '1.75',
    '--lc-para-indent': i % 2 === 0 ? '0' : '2em',
    '--lc-quote-bg': '#F5F6F8',
    '--lc-quote-border': '#1F3A5F',
    '--lc-quote-style': QUOTES[i % 3],
    '--lc-quote-text': '#1F2933',
    '--lc-radius': i % 2 === 0 ? '12px' : '8px',
    '--lc-card-bg': '#FFFFFF',
    '--lc-card-border': '#E6E8EC',
    '--lc-card-text': '#1F2933',
    '--lc-divider-style': DIVS[i % 4],
    '--lc-divider-color': '#E6E8EC',
    '--lc-letter-spacing': '0.02em',
  },
}))

/* ============================================================
 * 工具：标签配平 / 按钮标签抽取
 * ============================================================ */
const BALANCE_TAGS = ['section', 'div', 'p', 'ul', 'li', 'h1', 'h2', 'h3', 'blockquote', 'span']
function tagBalance(html: string): { ok: boolean; detail: string } {
  const bad: string[] = []
  for (const t of BALANCE_TAGS) {
    const open = (html.match(new RegExp(`<${t}(?=[\\s>])`, 'g')) ?? []).length
    const close = (html.match(new RegExp(`</${t}>`, 'g')) ?? []).length
    if (open !== close) bad.push(`${t} 开${open}/闭${close}`)
  }
  return { ok: bad.length === 0, detail: bad.length ? bad.join(' ') : 'balanced' }
}

function btnTag(html: string, label: string): string {
  const textIdx = html.indexOf(`${label}</button>`)
  if (textIdx < 0) return ''
  const start = html.lastIndexOf('<button', textIdx)
  const end = html.indexOf('>', start)
  return start >= 0 && end > start ? html.slice(start, end + 1) : ''
}

/** 按花括号配对截取函数体（源码静态检查用启发式；本文件涉及的函数体内字符串无不成对花括号） */
function fnBody(src: string, marker: string): string {
  const i = src.indexOf(marker)
  if (i < 0) return ''
  const start = src.indexOf('{', i)
  if (start < 0) return ''
  let depth = 0
  for (let p = start; p < src.length; p += 1) {
    const ch = src[p]
    if (ch === '{') depth += 1
    else if (ch === '}') {
      depth -= 1
      if (depth === 0) return src.slice(start, p + 1)
    }
  }
  return ''
}

/* ============================================================
 * 1. buildWechatClipboardHtml：片段形态（纯正文，单一 <section>）
 * ============================================================ */
const clips: Record<string, string> = {}
for (const [name, a] of ALL_FIXTURES) clips[name] = buildWechatClipboardHtml(a, THEME_A, AI_LABEL)

check(
  'C1 所有夹具：clip 以 <section style=" 开头、以 </section> 结尾，且恰有 1 个 <section> / </section>',
  ALL_FIXTURES.every(([n]) => {
    const c = clips[n]
    return (
      c.startsWith('<section style="') &&
      c.endsWith('</section>') &&
      (c.match(/<section(?=[\s>])/g) ?? []).length === 1 &&
      (c.match(/<\/section>/g) ?? []).length === 1
    )
  }),
  `len=${ALL_FIXTURES.map(([n]) => `${n}:${clips[n].length}`).join(',')}`,
)

check(
  'C2 所有夹具：clip 不含 <!doctype / <html / <head / <body / <h1（无文档骨架、无标题）',
  ALL_FIXTURES.every(([n]) => {
    const c = clips[n].toLowerCase()
    return !c.includes('<!doctype') && !c.includes('<html') && !c.includes('<head') && !c.includes('<body') && !c.includes('<h1')
  }),
)

check(
  'C3 所有夹具：clip 的 section 打开标签含 max-width:677px 与内联 font-family / line-height / padding',
  ALL_FIXTURES.every(([n]) => {
    const open = clips[n].slice(0, clips[n].indexOf('>') + 1)
    return (
      open.includes('max-width:677px') &&
      open.includes('font-family:') &&
      open.includes('line-height:') &&
      open.includes('padding:')
    )
  }),
)

check(
  'C4 所有夹具：clip 无 class= / <style / <script（纯内联样式，公众号不会丢弃）',
  ALL_FIXTURES.every(([n]) => !/\sclass=/i.test(clips[n]) && !/<style/i.test(clips[n]) && !/<script/i.test(clips[n])),
)

check(
  'C5 所有夹具：clip 的标签开闭配平（section/div/p/ul/li/h2/blockquote/span）',
  ALL_FIXTURES.every(([n]) => tagBalance(clips[n]).ok),
  ALL_FIXTURES.map(([n]) => `${n}:${tagBalance(clips[n]).detail}`).join(' '),
)

check(
  'C6 所有夹具：clip 不含 undefined / null / NaN 文本泄漏，也不产生自闭合 <section .../>',
  ALL_FIXTURES.every(([n]) => {
    const c = clips[n]
    return !/\bundefined\b/.test(c) && !/\bnull\b/.test(c) && !/\bNaN\b/.test(c) && !/<section[^>]*\/>/.test(c)
  }),
)

check(
  'C7 full 夹具：clip 含正文段落文本、列表要点、引用、callout、图注（正文完整渲染）',
  clips.full.includes('正文第一段，含换行') &&
    clips.full.includes('<br/>') &&
    clips.full.includes('要点一：管理费率') &&
    clips.full.includes('引用：理财有风险') &&
    clips.full.includes('提示：本文不构成投资建议') &&
    clips.full.includes('图注：基金与证券对比') &&
    clips.full.includes('<hr style='),
)

check(
  'C8 full 夹具：clip 含 AI 标识文本与虚线分隔（aiLabel=true）',
  clips.full.includes(AI_LABEL) && clips.full.includes('border-top:1px dashed'),
)

check(
  'C9 noAi 夹具：aiLabel=false 时 clip 不含 AI 标识文本，也不含 AI 标识专用的虚线分隔 div',
  !clips.noAi.includes(AI_LABEL) &&
    !clips.noAi.includes('margin-top:22px;padding-top:12px;border-top:1px dashed') &&
    clips.full.includes('margin-top:22px;padding-top:12px;border-top:1px dashed') &&
    clips.noAi.length < clips.full.length,
  `noAi=${clips.noAi.length} full=${clips.full.length}`,
)

check(
  'C10 所有夹具：clip 不含文章标题（标题由公众号后台标题栏单独填写，不重复）',
  ALL_FIXTURES.every(([n, a]) => !clips[n].includes(a.title)),
  `title=${FIX.full.title}`,
)

check(
  'C11 multi 夹具：clip 含 3 个 <h2> 小标题且无 <h1（多级标题安全降级为 h2）',
  (clips.multi.match(/<h2(?=[\s>])/g) ?? []).length === 3 &&
    clips.multi.includes('第一章 总览') &&
    clips.multi.includes('第三章 结论') &&
    !clips.multi.includes('<h1'),
  `h2=${(clips.multi.match(/<h2(?=[\s>])/g) ?? []).length}`,
)

check(
  'C12 special 夹具：HTML 特殊字符被转义（&lt;script&gt; / &amp; / &quot; / &#39;），不产生可执行标签',
  clips.special.includes('&lt;script&gt;alert(1)&lt;/script&gt;') &&
    clips.special.includes('&amp;') &&
    clips.special.includes('&quot;') &&
    clips.special.includes('&#39;') &&
    clips.special.includes('&lt;b&gt;粗体？&lt;/b&gt;') &&
    !clips.special.includes('<script') &&
    !clips.special.includes('<img src=x>') &&
    !clips.special.includes('<b>'),
)

check(
  'C13 主题 token 生效：clip 内联样式含主题 A 的 primary / body-size / bg / radius',
  clips.full.includes('color:#123456') &&
    clips.full.includes('font-size:15px') &&
    clips.full.includes('background:#FCFCFA') &&
    clips.full.includes('border-radius:10px') &&
    clips.full.includes('line-height:1.8'),
)

check(
  'C14 主题 token 生效：clip 引用块按 quoteStyle=card 渲染（圆角）、分隔线按 dividerStyle=dashed',
  clips.full.includes('border-left:4px solid #123456') &&
    clips.full.includes('border-radius:10px;') &&
    clips.full.includes('border-top:1px dashed'),
)

const overrideArt = mkArticle({ blocks: FULL_BLOCKS, styleOverrides: { '--lc-primary': '#ABCDEF', '--lc-body-size': '17px' } })
const clipOverride = buildWechatClipboardHtml(overrideArt, THEME_A, AI_LABEL)
check(
  'C15 styleOverrides 覆盖主题 token：clip 用 #ABCDEF / 17px，且不再出现主题 A 的 #123456 / 15px',
  clipOverride.includes('color:#ABCDEF') &&
    clipOverride.includes('font-size:17px') &&
    !clipOverride.includes('color:#123456') &&
    !clipOverride.includes('font-size:15px'),
)

check(
  'C16 theme=undefined：clip 回落到默认 token（max-width:677px、默认 #1F3A5F 仍生效），不抛错',
  (() => {
    try {
      const c = buildWechatClipboardHtml(FIX.full, undefined, AI_LABEL)
      return c.startsWith('<section style="') && c.includes('max-width:677px') && c.includes('color:#1F3A5F')
    } catch {
      return false
    }
  })(),
)

check(
  'C17 空正文夹具：clip 仍结构合法（单一 section、配平、无 undefined），aiLabel=false 时正文区为空串',
  clips.empty.startsWith('<section style="') &&
    clips.empty.endsWith('</section>') &&
    tagBalance(clips.empty).ok &&
    !/\bundefined\b/.test(clips.empty) &&
    (() => {
      const c = buildWechatClipboardHtml(FIX.empty, THEME_A, '')
      return c.startsWith('<section style="') && c.endsWith('</section>') && tagBalance(c).ok
    })(),
  `len=${clips.empty.length}`,
)

check(
  'C18 仅空白文本夹具：clip 结构合法、不产生 undefined，且仍带 AI 标识',
  tagBalance(clips.blankText).ok && !/\bundefined\b/.test(clips.blankText) && clips.blankText.includes(AI_LABEL),
)

/* ============================================================
 * 2. 回归：buildWechatHtml 完整文档未被破坏 + 单一真源
 * ============================================================ */
const fulls: Record<string, string> = {}
for (const [name, a] of ALL_FIXTURES) fulls[name] = buildWechatHtml(a, THEME_A, AI_LABEL)

check(
  'R1 所有夹具：完整导出 HTML 仍有 <!doctype / <html / <head / <body / </html> 文档骨架',
  ALL_FIXTURES.every(([n]) => {
    const h = fulls[n]
    return (
      h.startsWith('<!doctype html>') &&
      h.includes('<html lang="zh-CN">') &&
      h.includes('<head>') &&
      h.includes('<body style="') &&
      h.trimEnd().endsWith('</html>')
    )
  }),
)

check(
  'R2 所有夹具：完整导出 HTML 仍含 <h1 标题（与标题文本），且标题只出现在 h1 内',
  ALL_FIXTURES.every(([n, a]) => {
    const h = fulls[n]
    return h.includes('<h1 style=') && h.includes(`>${a.title}</h1>`) && (h.match(/<h1/g) ?? []).length === 1
  }),
)

check(
  'R3 单一真源：clip 的 section 打开标签是完整 HTML 的子串（同一份样式串）',
  ALL_FIXTURES.every(([n]) => {
    const openTag = clips[n].slice(0, clips[n].indexOf('>') + 1)
    return fulls[n].includes(openTag)
  }),
)

check(
  'R4 单一真源：clip 的正文 inner（去首尾换行）是完整 HTML 的子串（同一份正文渲染）',
  ALL_FIXTURES.every(([n]) => {
    const c = clips[n]
    const inner = c.slice(c.indexOf('>') + 2, c.length - '\n</section>'.length)
    return inner.length === 0 || fulls[n].includes(inner)
  }),
)

check(
  'R5 唯一差异：完整 HTML 的 section 内 = <h1> + 标题装饰线 + clip 的正文 inner（正文一字不差）',
  (() => {
    const h = fulls.full
    const openEnd = h.indexOf('>', h.indexOf('<section'))
    const fullInner = h.slice(openEnd + 2, h.lastIndexOf('\n</section>'))
    const c = clips.full
    const clipInner = c.slice(c.indexOf('>') + 2, c.length - '\n</section>'.length)
    return fullInner.startsWith('<h1 style=') && fullInner.endsWith(clipInner) && clipInner.length > 0
  })(),
)

check(
  'R6 题目装饰线不进入 clip：theme deco=gradient 时 full 含渐变装饰线 div，clip 不含',
  fulls.full.includes('linear-gradient(90deg,') && !clips.full.includes('linear-gradient(90deg,'),
)

/* ============================================================
 * 3. 与「改动前」基线逐字节比对（84 样本）
 * ============================================================ */
const baselineSrc = readFileSync(resolve('.qa/baseline_exporthtml_pre_mpcopy.mjs'), 'utf8')
check(
  'B0 基线快照确为改动前形态：不含 copyWechatForMp / wechatBodyInner / buildWechatClipboardHtml，且含未拆分的 buildWechatHtml',
  !baselineSrc.includes('copyWechatForMp') &&
    !baselineSrc.includes('wechatBodyInner') &&
    !baselineSrc.includes('buildWechatClipboardHtml') &&
    baselineSrc.includes('export function buildWechatHtml'),
)

const sampleArticles: Article[] = [
  mkArticle({ id: 'mx-full', blocks: FULL_BLOCKS }),
  mkArticle({ id: 'mx-noai', blocks: FULL_BLOCKS, aiLabel: false }),
  mkArticle({ id: 'mx-empty', blocks: [] }),
  mkArticle({ id: 'mx-multi', blocks: MULTI_LEVEL_BLOCKS }),
  mkArticle({ id: 'mx-special', blocks: SPECIAL_BLOCKS }),
  mkArticle({ id: 'mx-xhs', platform: 'xhs', blocks: FULL_BLOCKS }),
]

let samples = 0
let identical = 0
const diffSamples: string[] = []
const newDigest = createHash('sha256')
const oldDigest = createHash('sha256')
for (const theme of MATRIX_THEMES) {
  for (const base of sampleArticles) {
    for (const withAi of [true, false]) {
      const a: Article = { ...base, aiLabel: withAi }
      const label = withAi ? AI_LABEL : ''
      const nw = buildWechatHtml(a, theme, label)
      const od = buildWechatHtmlBaseline(a, theme, label)
      samples += 1
      if (nw === od) identical += 1
      else diffSamples.push(`${theme.id}/${base.id}/ai=${withAi}`)
      newDigest.update(nw)
      oldDigest.update(od)
    }
  }
}
check(
  'B1 84 样本（7 主题 × 6 夹具 × 2 AI 标识）：改动后 buildWechatHtml 与改动前基线逐字节一致',
  samples === 84 && identical === 84,
  `samples=${samples} identical=${identical}${diffSamples.length ? ' diff=' + diffSamples.slice(0, 3).join(',') : ''}`,
)
check(
  'B2 84 样本聚合 sha256：改后 == 改前',
  newDigest.digest('hex') === oldDigest.digest('hex'),
  `samples=${samples}`,
)

/* ============================================================
 * 4. buildWechatPlainText：纯文本兜底
 * ============================================================ */
const plainFull = buildWechatPlainText(FIX.full)
check(
  'P1 full 夹具：段落文本入列、列表项以 "• " 为前缀、块之间以空行（\\n\\n）分隔',
  plainFull.includes('正文第一段，含换行') &&
    plainFull.includes('• 要点一：管理费率') &&
    plainFull.includes('• 要点二：历史回撤') &&
    plainFull.split('\n\n').length >= 5,
)

check(
  'P2 full 夹具：纯文本不含任何 HTML 标签（< 不出现）',
  !plainFull.includes('<') && !plainFull.includes('>'),
  `len=${plainFull.length}`,
)

check(
  'P3 full 夹具：divider 被跳过（不产出分隔行）、image 取 caption、空白列表项被跳过（不产出空的 "• " 行）',
  plainFull.includes('图注：基金与证券对比') &&
    !/\n•\s*\n/.test(plainFull) &&
    !/\n•\s*$/.test(plainFull) &&
    plainFull.split('\n\n').every((seg) => seg.trim().length > 0),
)

check(
  'P4 full 夹具：标题块（heading）文本按原样入列；只有列表项带 "• " 前缀',
  plainFull.includes('小标题一：先看费率') &&
    !plainFull.includes('• 正文第一段') &&
    !plainFull.includes('• 小标题一'),
)

check(
  'P5 empty 夹具：空正文返回空字符串（不抛错、不产出占位文本）',
  buildWechatPlainText(FIX.empty) === '',
)

check(
  'P6 blankText 夹具：纯空白段落被 trim 后跳过（返回空串）',
  buildWechatPlainText(FIX.blankText) === '',
)

const plainSpecial = buildWechatPlainText(FIX.special)
check(
  'P7 special 夹具：纯文本保留原始字符（不转义 & < > 引号）',
  plainSpecial.includes('A & B < C > D "双引号" \'单引号\' 结束') && plainSpecial.includes('1 < 2 & 3 > 0'),
)

check(
  'P8 multi 夹具：多级标题按顺序入列，列表 3 项均带 "• "',
  buildWechatPlainText(FIX.multi).includes('第一章 总览') &&
    buildWechatPlainText(FIX.multi).includes('第三章 结论') &&
    (buildWechatPlainText(FIX.multi).match(/^• /gm) ?? []).length === 3,
)

/* ============================================================
 * 5. copyWechatForMp：Node / 无 document 环境
 * ============================================================ */
const nodeHasNoDoc = typeof (globalThis as any).document === 'undefined'
check('D1 环境前提：Node 下 document 未定义（SSR / 非浏览器场景）', nodeHasNoDoc)

let ssrResult: boolean | string = 'threw'
let ssrError = ''
try {
  ssrResult = await copyWechatForMp(FIX.full, THEME_A, AI_LABEL)
} catch (e) {
  ssrError = String((e as Error)?.message ?? e)
}
check(
  'D2 copyWechatForMp(article, theme, label) 在无 document 环境返回 false 且不抛错',
  ssrResult === false && ssrError === '',
  `ret=${String(ssrResult)} err=${ssrError || 'none'}`,
)

let ssrEdges: Array<boolean | string> = []
try {
  ssrEdges = [
    await copyWechatForMp(FIX.empty, undefined, ''),
    await copyWechatForMp(FIX.noAi, undefined, ''),
    await copyWechatForMp(FIX.special, THEME_A, AI_LABEL),
    await copyWechatForMp(FIX.xhs, THEME_A, AI_LABEL),
  ]
} catch (e) {
  ssrEdges = [String((e as Error)?.message ?? e)]
}
check(
  'D3 copyWechatForMp：空正文 / 无主题 / 无 AI 标识 / 特殊字符 / 小红书平台 各边界均返回 false 且不抛错',
  ssrEdges.length === 4 && ssrEdges.every((r) => r === false),
  `rets=${ssrEdges.map(String).join(',')}`,
)

check(
  'D4 copyWechatForMp 源码存在且为 async（返回 Promise<boolean>）',
  /export async function copyWechatForMp\(/.test(readFileSync(resolve('src/lib/exportHtml.ts'), 'utf8')),
)

/* ============================================================
 * 6. Compose.tsx 源码守卫（独立于 selfcheck）
 * ============================================================ */
const composeSrc = readFileSync(resolve('src/pages/Compose.tsx'), 'utf8')
const exportSrc = readFileSync(resolve('src/lib/exportHtml.ts'), 'utf8')
const selfcheckSrc = readFileSync(resolve('scripts/selfcheck.ts'), 'utf8')

check(
  'S1 Compose：引入 ClipboardCopy（lucide）与 copyWechatForMp（exportHtml）',
  /import\s*\{[^}]*\bClipboardCopy\b[^}]*\}\s*from\s*'lucide-react'/.test(composeSrc) &&
    /import\s*\{[^}]*\bcopyWechatForMp\b[^}]*\}\s*from\s*'\.\.\/lib\/exportHtml'/.test(composeSrc),
)

const iCopy = composeSrc.indexOf('复制到公众号</') >= 0 ? composeSrc.indexOf('复制到公众号</') : composeSrc.lastIndexOf('复制到公众号')
const iExportBtn = composeSrc.indexOf('<Download size={14} /> 导出')
const iResetBtn = composeSrc.indexOf('<RotateCcw size={14} /> 重置')
const iSepBeforeCopy = composeSrc.lastIndexOf('<span className="mx-1 h-4 w-px bg-[#E6E8EC]" />', iCopy)
check(
  'S2 Compose 工具栏顺序：分隔线 → 「复制到公众号」→ 「导出」→ 「重置」',
  iSepBeforeCopy > 0 && iCopy > iSepBeforeCopy && iExportBtn > iCopy && iResetBtn > iExportBtn,
  `sep=${iSepBeforeCopy} copy=${iCopy} export=${iExportBtn} reset=${iResetBtn}`,
)

const copyBtnBlock = composeSrc.slice(composeSrc.lastIndexOf('<button', iCopy), composeSrc.indexOf('</button>', iCopy) + 9)
check(
  'S3 Compose 按钮：onClick=handleCopyMp、图标 ClipboardCopy（size 14）、文案含「复制到公众号」',
  copyBtnBlock.includes('onClick={handleCopyMp}') &&
    copyBtnBlock.includes('<ClipboardCopy size={14} /> 复制到公众号') &&
    copyBtnBlock.includes('type="button"'),
)

check(
  'S4 Compose 按钮：title 或 aria-label 说明用途（含「粘贴」与「标题请在后台标题栏填写」）',
  /title="[^"]*复制到公众号[^"]*粘贴[^"]*标题请在后台标题栏填写[^"]*"/.test(copyBtnBlock) ||
    /aria-label="[^"]*复制到公众号[^"]*"/.test(copyBtnBlock),
  `title=${/title="([^"]{0,80})/.exec(copyBtnBlock)?.[1] ?? 'none'}…`,
)

check(
  'S5 Compose 按钮 disabled：覆盖「只读(!writable) + busy + 正文全空」三条件（缺一即不合格）',
  /disabled=\{[\s\S]{0,220}?!writable[\s\S]{0,220}?busy[\s\S]{0,220}?blocks\.every\([\s\S]{0,160}?trim\(\)[\s\S]{0,60}?\.some\(/.test(
    copyBtnBlock,
  ),
)

check(
  'S6 Compose 按钮 disabled：正文全空判定的两个维度都在（text 与 items 均需为空才算空）',
  copyBtnBlock.includes("!(b.text ?? '').trim()") && copyBtnBlock.includes("!(b.items ?? []).some((i) => i.trim())"),
)

const iHandle = composeSrc.indexOf('const handleCopyMp = async () => {')
const handleBlock = composeSrc.slice(iHandle, iHandle + 700)
check(
  'S7 handleCopyMp：await copyWechatForMp(article, theme, aiLabelText)（与导出同一份入参）',
  iHandle > 0 && handleBlock.includes('await copyWechatForMp(article, theme, aiLabelText)'),
)

check(
  'S8 handleCopyMp：成功 toast 文案与 PRD 一致（含「含排版样式」「直接粘贴」「标题请单独填写」）',
  handleBlock.includes('已复制到公众号（含排版样式）：到公众号编辑器正文处直接粘贴即可，标题请单独填写') &&
    handleBlock.includes("notify('已复制到公众号"),
)

check(
  'S9 handleCopyMp：失败 toast 文案含「复制失败」「不支持写入剪贴板」「导出」「剪切板权限(err)」降级引导',
  handleBlock.includes('复制失败：当前浏览器不支持写入剪贴板，请改用「导出」后再复制，或检查剪贴板权限') &&
    handleBlock.includes("notify('复制失败"),
)

check(
  'S10 handleCopyMp：fn 内无 platform 分支（复制内容始终为公众号内联样式，不因平台不同而变）',
  iHandle > 0 && !handleBlock.includes('platform ===') && !handleBlock.includes("platform ==="),
)

check(
  'S11 复制按钮不触发任何确认弹窗状态（不碰 setResetOpen / setPendingRow / setClearAllOpen）',
  !copyBtnBlock.includes('setResetOpen') &&
    !copyBtnBlock.includes('setPendingRow') &&
    !copyBtnBlock.includes('setClearAllOpen') &&
    copyBtnBlock.includes('onClick={handleCopyMp}'),
)

check(
  'S12 与「重置」互不干扰：重置仍走 setResetOpen + ConfirmDialog，且重置按钮不在复制按钮块内',
  composeSrc.includes('onClick={() => setResetOpen(true)}') &&
    composeSrc.includes('<ConfirmDialog') &&
    !copyBtnBlock.includes('重置'),
)

check(
  'S13 差异记录（非缺陷）：复制不走 checkPlatformLimits 门禁，导出走（超限时导出被阻断、复制仍可用）',
  composeSrc.slice(composeSrc.indexOf('const handleExport'), composeSrc.indexOf('const handleExport') + 700).includes(
    'checkPlatformLimits',
  ) && !handleBlock.includes('checkPlatformLimits'),
)

/* ============================================================
 * 7. exportHtml.ts 三层兜底与单一真源源码核对
 * ============================================================ */
check(
  'E1 exportHtml：buildWechatClipboardHtml 复用 wechatSectionStyle + wechatBodyInner（单一真源，非复制粘贴）',
  /export function buildWechatClipboardHtml[\s\S]{0,300}wechatSectionStyle\(s\)[\s\S]{0,300}wechatBodyInner\(article, s, aiLabelText\)/.test(
    exportSrc,
  ) &&
    /export function buildWechatHtml[\s\S]{0,900}wechatSectionStyle\(s\)[\s\S]{0,900}wechatBodyInner\(article, s, aiLabelText\)/.test(
      exportSrc,
    ),
)

check(
  'E2 exportHtml：styleWechatSection 样式串只在 wechatSectionStyle 出现一次定义（未内联重复）',
  (exportSrc.match(/max-width:677px/g) ?? []).length === 1,
  `occurrences=${(exportSrc.match(/max-width:677px/g) ?? []).length}`,
)

check(
  'E3 exportHtml：三层兜底顺序正确 —— clipboard.write(ClipboardItem text/html) → execCommand 兜底 → writeText',
  (() => {
    const fn = exportSrc.slice(exportSrc.indexOf('export async function copyWechatForMp'))
    const order = [
      fn.indexOf('navigator.clipboard') >= 0 ? fn.indexOf('ClipboardItem') : -1,
      fn.indexOf('copyHtmlByExecCommand(html)'),
      fn.indexOf('writeText('),
    ]
    return order[0] > 0 && order[1] > order[0] && order[2] > order[1]
  })(),
)

check(
  'E4 exportHtml：ClipboardItem 同时写 text/html 与 text/plain（纯文本兜底同批写入）',
  /new ClipboardItem\(\{\s*'text\/html':\s*new Blob\(\[html\], \{ type: 'text\/html' \}\),\s*'text\/plain':\s*new Blob\(\[plain\], \{ type: 'text\/plain' \}\),?\s*\}\)/.test(
    exportSrc,
  ),
)

check(
  'E5 exportHtml：每层失败均被 try/catch 吞掉并继续下一层（三段独立 try/catch，函数末尾 return false）',
  (() => {
    const fn = fnBody(exportSrc, 'export async function copyWechatForMp')
    const tryCount = (fn.match(/\btry \{/g) ?? []).length
    const catchCount = (fn.match(/\} catch \(err\) \{/g) ?? []).length
    return tryCount === 3 && catchCount === 3 && /return false;?\s*\n?\s*\}$/.test(fn.trimEnd())
  })(),
  (() => {
    const fn = fnBody(exportSrc, 'export async function copyWechatForMp')
    return `try=${(fn.match(/\btry \{/g) ?? []).length} catch=${(fn.match(/\} catch \(err\) \{/g) ?? []).length} tail=${fn.trimEnd().slice(-24).replace(/\s+/g, ' ')}`
  })(),
)

check(
  'E6 exportHtml：copyWechatForMp 入口先守 SSR（typeof document / navigator 检查后才做构建）',
  /export async function copyWechatForMp\([\s\S]{0,260}if \(typeof document === 'undefined' \|\| typeof navigator === 'undefined'\) return false/.test(
    exportSrc,
  ),
)

check(
  'E7 exportHtml：execCommand 兜底使用隐藏 contentEditable 容器，并在 finally 中移除（不留 DOM 残留）',
  (() => {
    const fn = fnBody(exportSrc, 'function copyHtmlByExecCommand')
    return (
      fn.includes("holder.setAttribute('contenteditable', 'true')") &&
      fn.includes("holder.style.position = 'fixed'") &&
      fn.includes("document.execCommand('copy')") &&
      /finally \{[\s\S]{0,300}holder\.parentNode\.removeChild\(holder\)/.test(fn)
    )
  })(),
)

check(
  'E8 selfcheck：第 13 段含 7 条「复制到公众号」断言（源码抽查，不复用其结论）',
  (selfcheckSrc.match(/复制到公众号[^']*'/g) ?? []).length >= 7 &&
    selfcheckSrc.includes("/* ---------- 13. 复制到公众号（正文片段进剪贴板） ---------- */"),
  `hits=${(selfcheckSrc.match(/复制到公众号/g) ?? []).length}`,
)

/* ============================================================
 * 8. SSR 真实渲染：按钮存在性 / 禁用条件 / 位置
 * ============================================================ */
const storeAny = useAppStore as any
const initState: any = storeAny.getInitialState()
const seedForRender: any = initState.articles.find((a: any) => a.platform === 'wechat')

const realError = console.error
const capturedErr: string[] = []
console.error = (...args: any[]) => {
  const s = String(args[0] ?? '')
  if (s.includes('useLayoutEffect does nothing on the server')) return
  capturedErr.push(s.slice(0, 160))
  realError(...args)
}

/**
 * SSR 渲染受控状态的做法（实测结论）：
 *  zustand v4 的 useSyncExternalStoreWithSelector 在 SSR 下读 api.getInitialState()，
 *  而 create() 用 Object.assign 把 api 的属性「拷贝」到 hook 上，
 *  因此替换 useAppStore.getInitialState 无效 —— 必须**原地改** getInitialState() 返回的那个对象。
 *  下面所有用例都在 finally 中把被改过的键还原，不做任何持久化写入。
 */
function renderWithInitial(id: string, patches: Record<string, unknown>): string {
  const saved: Record<string, unknown> = {}
  for (const k of Object.keys(patches)) saved[k] = initState[k]
  for (const k of Object.keys(patches)) initState[k] = patches[k]
  try {
    return renderToStaticMarkup(
      createElement(
        MemoryRouter,
        { initialEntries: [`/compose/${id}`] },
        createElement(Routes, null, createElement(Route, { path: '/compose/:id', element: createElement(Compose) })),
      ),
    )
  } finally {
    for (const k of Object.keys(saved)) initState[k] = saved[k]
  }
}

const renderArticle = (article: any, extra: Record<string, unknown> = {}): string => {
  const { id } = article
  return renderWithInitial(id, {
    articles: [{ ...seedForRender, ...article }],
    ...extra,
  })
}

try {
  const RID = 'qa-render-1'
  const baseArt = { id: RID, title: 'QA 渲染夹具文章', platform: 'wechat', blocks: FULL_BLOCKS }

  const htmlAdmin = renderArticle(baseArt)
  const adminBtn = btnTag(htmlAdmin, '复制到公众号')
  check(
    'U1 SSR（ADMIN + 有正文）：工具栏渲染出「复制到公众号」按钮，且不带 disabled',
    adminBtn !== '' && !/\bdisabled\b/.test(adminBtn) && htmlAdmin.includes('复制到公众号</button>'),
    `tag=${adminBtn.replace(/\s+/g, ' ').slice(0, 110)}…`,
  )

  check(
    'U2 SSR：按钮带 title 用途说明（含「粘贴」与「标题请在后台标题栏填写」）',
    /title="复制到公众号：[^"]*粘贴[^"]*标题请在后台标题栏填写[^"]*"/.test(adminBtn),
  )

  const iSep = htmlAdmin.indexOf('<span class="mx-1 h-4 w-px bg-[#E6E8EC]"></span>')
  const iCopyTxt = htmlAdmin.indexOf('复制到公众号</button>')
  const iExportTxt = htmlAdmin.indexOf('导出</button>')
  const iResetTxt = htmlAdmin.indexOf('重置</button>')
  check(
    'U3 SSR 渲染顺序：分隔线 → 复制到公众号 → 导出 → 重置（复制在导出之前）',
    iSep > 0 && iCopyTxt > iSep && iExportTxt > iCopyTxt && iResetTxt > iExportTxt,
    `sep=${iSep} copy=${iCopyTxt} export=${iExportTxt} reset=${iResetTxt}`,
  )

  const htmlViewer = renderArticle(baseArt, { role: 'VIEWER' })
  const viewerBtn = btnTag(htmlViewer, '复制到公众号')
  check(
    'U4 SSR（只读角色 VIEWER）：按钮仍渲染但被 disabled（disabled 条件含 !writable）',
    viewerBtn !== '' && /\bdisabled=""/.test(viewerBtn),
    `tag=${viewerBtn.replace(/\s+/g, ' ').slice(0, 110)}…`,
  )

  const htmlEmpty = renderArticle({ ...baseArt, blocks: [] })
  const emptyBtn = btnTag(htmlEmpty, '复制到公众号')
  check('U5 SSR（blocks=[] 正文全空）：按钮被 disabled', emptyBtn !== '' && /\bdisabled=""/.test(emptyBtn))

  const htmlBlank = renderArticle({ ...baseArt, blocks: [{ id: 'w1', type: 'paragraph', text: '   ' }] })
  const blankBtn = btnTag(htmlBlank, '复制到公众号')
  check(
    'U6 SSR（仅空白文本段落）：按钮被 disabled（正文全空判定含 trim）',
    blankBtn !== '' && /\bdisabled=""/.test(blankBtn),
  )

  const htmlItemsOnly = renderArticle({ ...baseArt, blocks: [{ id: 'l1', type: 'list', items: ['只有列表项'] }] })
  const itemsBtn = btnTag(htmlItemsOnly, '复制到公众号')
  check(
    'U7 SSR（仅列表 items 非空、text 为空）：按钮可用（disabled 判定覆盖 items 维度）',
    itemsBtn !== '' && !/\bdisabled\b/.test(itemsBtn),
    `tag=${itemsBtn.replace(/\s+/g, ' ').slice(0, 110)}…`,
  )

  const htmlBusy = renderArticle(baseArt, { busy: 'write:qa' })
  const busyBtn = btnTag(htmlBusy, '复制到公众号')
  check('U8 SSR（busy 非空）：按钮被 disabled（disabled 条件含 busy）', busyBtn !== '' && /\bdisabled=""/.test(busyBtn))

  const htmlXhs = renderArticle({ ...baseArt, platform: 'xhs' })
  const xhsBtn = btnTag(htmlXhs, '复制到公众号')
  check(
    'U9 SSR（platform=xhs）：按钮同样渲染且可用（盲点核查：功能不因平台隐藏，复制内容仍为公众号内联样式）',
    xhsBtn !== '' && !/\bdisabled\b/.test(xhsBtn),
  )

  const htmlImgOnly = renderArticle({
    ...baseArt,
    blocks: [{ id: 'i1', type: 'image', imageUrl: 'https://example.com/a.png', caption: '只有图注的图片块' }],
  })
  const imgBtn = btnTag(htmlImgOnly, '复制到公众号')
  check(
    'U10 SSR（仅有图片块 + 图注，text/items 均空）：按钮为 disabled —— 现状记录，见报告观察项 QA-MP-01',
    imgBtn !== '' && /\bdisabled=""/.test(imgBtn),
  )

  check(
    'U11 SSR：全部渲染过程无 React 错误（已过滤 useLayoutEffect 的 SSR 提示）',
    capturedErr.length === 0,
    capturedErr.length ? capturedErr.slice(0, 2).join(' | ') : 'errors=0',
  )
} catch (e) {
  check('SSR 渲染用例执行未抛错', false, String((e as Error)?.stack ?? e).split('\n').slice(0, 3).join(' '))
} finally {
  console.error = realError
}

/* ============================================================
 * 9. 给浏览器 E2E 探针导出「同一篇文章的期望剪贴板内容」
 *    （用种子文章 ar_fund_vs_sec，与 qa_mpcopy_browser_probe.py 对齐）
 * ============================================================ */
try {
  const probeId = 'ar_fund_vs_sec'
  const probeArt = initState.articles.find((a: any) => a.id === probeId)
  if (probeArt) {
    const probeTheme = initState.styles.find((s: any) => s.id === probeArt.styleId) ?? initState.styles[0]
    const probeLabel = probeArt.aiLabel ? buildAiLabelText(probeArt, initState.aiLabelTemplate) : ''
    writeFileSync(
      '.tmp-check/mpcopy_expected.json',
      JSON.stringify(
        {
          id: probeId,
          title: probeArt.title,
          aiLabelText: probeLabel,
          clip: buildWechatClipboardHtml(probeArt, probeTheme, probeLabel),
          plain: buildWechatPlainText(probeArt),
          styleId: probeArt.styleId,
          themeId: probeTheme?.id ?? '',
        },
        null,
        2,
      ),
      'utf8',
    )
    check(
      'X1 期望产物已导出（供浏览器 E2E 比对）：.tmp-check/mpcopy_expected.json',
      buildWechatClipboardHtml(probeArt, probeTheme, probeLabel).startsWith('<section style="'),
      `id=${probeId} styleId=${probeArt.styleId} theme=${probeTheme?.id} aiLabel=${probeArt.aiLabel}`,
    )
  } else {
    check('X1 期望产物已导出（供浏览器 E2E 比对）', false, `未找到文章 ${probeId}`)
  }
} catch (e) {
  check('X1 期望产物导出未抛错', false, String((e as Error)?.message ?? e))
}

console.log(`==== QA 独立复验（复制到公众号）：合计 ${pass + fail} 项，通过 ${pass} 项，失败 ${fail} 项 ====`)
if (fail > 0) {
  console.log(failures.join('\n'))
  process.exit(1)
}
