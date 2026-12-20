/**
 * 文章质量门禁机检（FR-72 / H-16 / XF-13）
 *
 * 四口径（全部纯函数、可复现，不读任何缓存结论）：
 * 1. 事实锚点覆盖率：正文事实论断带 `[src:n]` 锚点且锚点可解析到**已登记来源** ≥ 90%；
 * 2. 合规零命中：合规词库命中数 = 0（命中即阻断，沿用 FR-34 / FR-68）；
 * 3. 正文非空：大模型自由行文**不设字数上下限**，仅要求正文有内容（不再按 1200~2000 字判定）；
 * 4. 真实来源：≥1 条真实 sourceUrl；**不限定行文结构**（小标题 / 引言 / 风险提示全部可选，不算失败项）。
 *
 * 适用范围（见 `isQualityGated`）：FR-72 的「基于选题 + 真实来源生成公众号文章」链路，
 * 即带引擎生成元数据（`article.generation`）的**公众号**文章。
 * 既有人工稿件继续走 FR-03 / 人工复核 / 合规 / 事实四项门禁，不因新增口径被回退（XF-19）。
 */

import type {
  Article,
  GenEngine,
  HumanOverride,
  QualityCheckItem,
  QualityReport,
  QualityThreshold,
  WebSource,
  ComplianceWord,
} from '../types'
import { QUALITY_THRESHOLD } from './config'
import { fingerprintArticle } from './hash'
import { now } from './formatDate'
import { collectArticleText, runComplianceCheck } from './wordlist'
import { COMPLIANCE_WORDS } from '../data/seed'

/** 正文锚点正则：`[src:1]` */
const ANCHOR_RE = /\[src:(\d+)\]/g

/** 有效来源链接（必须是 http/https） */
const URL_RE = /^https?:\/\/[^\s]+$/i

/* ------------------------------------------------------------------ *
 * 适用范围与文本工具
 * ------------------------------------------------------------------ */

/**
 * 是否属于质量门禁适用范围。
 * 不可绕过：`generation` 由引擎写入，`updateArticle` 白名单不允许把它改成 undefined
 * （undefined 字段在 safePatch 阶段被删除），因此生成稿无法靠"去掉标记"跳过门禁。
 */
export function isQualityGated(article: Article): boolean {
  return article.platform === 'wechat' && Boolean(article.generation)
}

/** 正文文字（不含标题）：段落/小标题/引用/提示卡/列表项/图片说明 */
export function bodyPlainText(article: Article): string {
  const parts: string[] = []
  article.blocks.forEach((b) => {
    if (b.text) parts.push(b.text)
    if (b.items && b.items.length) parts.push(b.items.join(' '))
    if (b.caption) parts.push(b.caption)
  })
  return parts.join('\n')
}

/** 正文字数（不含空白字符） */
export function bodyWordCount(article: Article): number {
  return bodyPlainText(article).replace(/\s+/g, '').length
}

/** 抽取文本中出现的全部锚点编号（去重，按出现顺序） */
export function extractAnchors(text: string): string[] {
  const found: string[] = []
  ANCHOR_RE.lastIndex = 0
  let m = ANCHOR_RE.exec(text)
  while (m !== null) {
    if (!found.includes(m[1])) found.push(m[1])
    m = ANCHOR_RE.exec(text)
  }
  return found
}

/** 锚点字符串 → 编号（`[src:3]` → '3'；非法返回 ''） */
export function anchorNumber(anchor?: string): string {
  if (!anchor) return ''
  const m = /\[src:(\d+)\]/.exec(anchor)
  return m ? m[1] : ''
}

function isRealUrl(url?: string): boolean {
  return typeof url === 'string' && URL_RE.test(url.trim())
}

/** 已登记来源 URL 集合（引擎返回 sources / 文章生成元数据里的来源） */
function registeredUrls(article: Article, sources: WebSource[]): Set<string> {
  const set = new Set<string>()
  const push = (url?: string) => {
    if (isRealUrl(url)) set.add((url as string).trim().replace(/\/$/, ''))
  }
  sources.forEach((s) => push(s.url))
  ;(article.generation?.sources ?? []).forEach((s) => push(s.url))
  return set
}

/* ------------------------------------------------------------------ *
 * 口径 1：事实锚点覆盖率
 * ------------------------------------------------------------------ */

export function checkAnchorCoverage(
  article: Article,
  sources: WebSource[] = [],
  threshold: QualityThreshold = QUALITY_THRESHOLD,
): QualityCheckItem {
  const body = bodyPlainText(article)
  const facts = article.facts
  const total = facts.length
  const registered = registeredUrls(article, sources)
  const anchorsInText = extractAnchors(body)

  // 正文里出现但没有任何论断登记的锚点 → 属于"未登记来源"，直接判不合格
  const unregistered = anchorsInText.filter((n) => !facts.some((f) => anchorNumber(f.anchor) === n))

  let covered = 0
  facts.forEach((f) => {
    const num = anchorNumber(f.anchor)
    const anchorInText = Boolean(num) && (body.includes(`[src:${num}]`) || body.includes(f.anchor))
    const url = (f.sourceUrl ?? '').trim()
    // 锚点可解析到已登记来源：URL 合法，且（若引擎给出了来源表）必须落在来源表内
    const resolvable = isRealUrl(url) && (registered.size === 0 || registered.has(url.replace(/\/$/, '')))
    if (anchorInText && resolvable) covered += 1
  })

  const coverage = total === 0 ? 0 : covered / total
  const ok = total > 0 && coverage >= threshold.anchorCoverageMin && unregistered.length === 0

  const pct = Math.round(coverage * 100)
  const minPct = Math.round(threshold.anchorCoverageMin * 100)
  const parts: string[] = []
  if (total === 0) {
    parts.push('正文未登记任何事实论断（无锚点可核）')
  } else {
    parts.push(`锚点覆盖 ${covered}/${total}=${pct}%（阈值 ≥${minPct}%）`)
  }
  if (unregistered.length > 0) parts.push(`存在 ${unregistered.length} 个未登记锚点：[src:${unregistered.join(']、[src:')}]`)

  return { key: 'anchorCoverage', ok, detail: parts.join('；'), measured: Number(coverage.toFixed(4)), threshold: threshold.anchorCoverageMin }
}

/* ------------------------------------------------------------------ *
 * 口径 2：合规零命中
 * ------------------------------------------------------------------ */

export function checkCompliance(article: Article, words: ComplianceWord[] = COMPLIANCE_WORDS): QualityCheckItem {
  const result = runComplianceCheck(collectArticleText(article), words)
  const hits = result.hits
  const ok = hits.length === 0
  const blockWords = Array.from(new Set(hits.filter((h) => h.level === 'block').map((h) => h.word)))
  const detail = ok
    ? '合规命中 0 处'
    : `合规命中 ${hits.length} 处${blockWords.length ? `（高危：${blockWords.slice(0, 5).join('、')}）` : `（提示词：${Array.from(new Set(hits.map((h) => h.word))).slice(0, 5).join('、')}）`}`
  return { key: 'compliance', ok, detail, measured: hits.length, threshold: 0 }
}

/* ------------------------------------------------------------------ *
 * 口径 3：正文非空（自由行文，不设字数上下限）
 * ------------------------------------------------------------------ */

export function checkWordCount(article: Article, threshold: QualityThreshold = QUALITY_THRESHOLD): QualityCheckItem {
  const count = bodyWordCount(article)
  // 大模型自由行文不设字数下限与上限：只要求正文非空（wordCountMax / h2Min 不再参与判定）
  const ok = count >= threshold.wordCountMin
  return {
    key: 'wordCount',
    ok,
    detail: ok ? `正文 ${count} 字（自由行文，不设字数上下限）` : '正文为空（自由行文不设字数上下限，但需有正文内容）',
    measured: count,
    threshold: threshold.wordCountMin,
  }
}

/* ------------------------------------------------------------------ *
 * 口径 4：真实来源（不限定行文结构）
 * ------------------------------------------------------------------ */

export function checkStructure(article: Article, threshold: QualityThreshold = QUALITY_THRESHOLD): QualityCheckItem {
  const blocks = article.blocks
  // 仅为展示保留小标题计数：行文结构自由，小标题 / 引言 / 风险提示都不再作为失败项
  const headings = blocks.filter((b) => b.type === 'heading' && (b.text ?? '').trim().length > 0).length

  // 来源列表：至少 1 条真实 sourceUrl（事实论断来源 + 生成元数据来源，按 URL 去重）
  const sourceUrls = new Set<string>()
  article.facts.forEach((f) => isRealUrl(f.sourceUrl) && sourceUrls.add((f.sourceUrl as string).trim().replace(/\/$/, '')))
  ;(article.generation?.sources ?? []).forEach((s) => {
    if (isRealUrl(s.url)) sourceUrls.add(s.url.trim().replace(/\/$/, ''))
  })
  const sourceCount = sourceUrls.size

  const ok = sourceCount >= threshold.sourceMin
  return {
    key: 'structure',
    ok,
    detail: ok
      ? `行文结构自由（小标题 ${headings} 个，不作要求）；真实来源 ${sourceCount} 条`
      : `缺少真实来源：已登记 ${sourceCount} 条（要求 ≥${threshold.sourceMin} 条 http/https 来源链接）`,
    measured: sourceCount,
    threshold: threshold.sourceMin,
  }
}

/* ------------------------------------------------------------------ *
 * 总评估
 * ------------------------------------------------------------------ */

export interface EvaluateOptions {
  threshold?: Partial<QualityThreshold>
  /** 合规词库（调用方传入 store 里的合规词库，保证与全站同一份词库） */
  words?: ComplianceWord[]
  /** 人工确认质量达标留痕（来自 article.qualityOverride；结论本身仍实时复算） */
  override?: HumanOverride
}

/** 四口径合并阈值 */
export function resolveThreshold(partial?: Partial<QualityThreshold>): QualityThreshold {
  return { ...QUALITY_THRESHOLD, ...(partial ?? {}) }
}

/**
 * 生成文章质量报告（纯函数：同样的输入必然得到同样的结论）。
 * 注意：`passed` 可由 humanOverride 豁免，但豁免必须绑定内容指纹，正文再改即失效。
 */
export function evaluate(article: Article, sources: WebSource[] = [], opts: EvaluateOptions = {}): QualityReport {
  const threshold = resolveThreshold(opts.threshold)
  const checks: QualityCheckItem[] = [
    checkAnchorCoverage(article, sources, threshold),
    checkCompliance(article, opts.words ?? COMPLIANCE_WORDS),
    checkWordCount(article, threshold),
    checkStructure(article, threshold),
  ]
  const failures = checks.filter((c) => !c.ok).map((c) => `${CHECK_LABEL[c.key]}：${c.detail}`)
  const engine: GenEngine = article.generation?.engine ?? 'manual'
  // 留痕仅在「绑定当前内容指纹」时进入报告：正文再改 → 留痕自动失效（不写入报告）
  const humanOverride = isOverrideValid(opts.override, article) ? opts.override : undefined
  return {
    articleId: article.id,
    schemaVersion: 1,
    checkedAt: now(),
    engine,
    fingerprint: fingerprintArticle(article),
    passed: failures.length === 0,
    checks,
    failures,
    ...(humanOverride ? { humanOverride } : {}),
  }
}

export const CHECK_LABEL: Record<QualityCheckItem['key'], string> = {
  anchorCoverage: '事实锚点覆盖率',
  compliance: '合规零命中',
  wordCount: '正文非空（不设字数上下限）',
  structure: '真实来源（不限定行文结构）',
}

/** 人工确认是否有效：必须存在留痕（含原因），且留痕绑定的是**当前内容指纹**（正文改过即失效） */
export function isOverrideValid(override: HumanOverride | undefined, article: Article): boolean {
  if (!override) return false
  const fp = fingerprintArticle(article)
  return override.fingerprint === fp && Boolean(override.note.trim())
}

/**
 * 该文章是否可以通过质量门禁。
 * 结论永远实时复算；唯一可豁免的是「人工确认留痕」，且必须绑定当前内容指纹。
 */
export function passQuality(
  article: Article,
  sources: WebSource[] = [],
  opts: EvaluateOptions = {},
): { ok: boolean; report: QualityReport; waived: boolean } {
  const report = evaluate(article, sources, opts)
  if (report.passed) return { ok: true, report, waived: false }
  const waived = isOverrideValid(opts.override ?? report.humanOverride, article)
  return { ok: waived, report, waived }
}
