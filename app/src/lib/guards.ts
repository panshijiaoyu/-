import type {
  Article,
  ArticleStatus,
  ComplianceResult,
  ComplianceWord,
  HumanOverride,
  Platform,
  PlatformRule,
  QualityReport,
  WebSource,
} from '../types'
import { PLATFORM_LIMITS, collectArticleText, runComplianceCheck } from './wordlist'
import { paginateXhsCards, xhsBodyLength } from './xhs'
import { evaluate, isQualityGated, passQuality, type EvaluateOptions } from './quality'

/* ------------------------------------------------------------------ *
 * 门禁单一真源（Single Source of Truth）
 * 所有状态迁移入口（submitHumanReview / markReady / schedulePublish /
 * markPublished）与所有导出出口（Compose / Publish）都只调用这里的函数，
 * 且全部"实时计算"，绝不读 article.compliance 这类缓存。
 * ------------------------------------------------------------------ */

/** 进入人工复核阶段之后的状态：这些状态下任何实质性变更都要计一次退回 */
export const REVIEW_LOCKED_STATUS: ArticleStatus[] = ['HUMAN_REVIEWED', 'READY', 'SCHEDULED', 'PUBLISHED']

/** 允许「提交人工复核」的状态白名单 */
export const REVIEW_ELIGIBLE_STATUS: ArticleStatus[] = ['DRAFT', 'FACT_CHECKED', 'COMPLIANCE_PASSED', 'REJECTED']

/** 结构性字段：任一字段变化都视为"核查结论失效"（与 Article.fingerprint 的输入一致） */
export const STRUCTURAL_FIELDS = ['title', 'blocks', 'platform', 'xhs', 'aiLabel', 'aiLabelText', 'facts'] as const

/**
 * 一次内容 patch 是否属于"结构性变更"。
 * 结构性变更必须：状态回退 + 清 compliance / fingerprint / qualityReport 缓存（同一处判定）。
 */
export function isStructuralPatch(patch: Record<string, unknown>): boolean {
  return STRUCTURAL_FIELDS.some((key) => (patch as Record<string, unknown>)[key] !== undefined)
}

export function eligibleForReview(status: ArticleStatus): boolean {
  return REVIEW_ELIGIBLE_STATUS.includes(status)
}

/** 该状态是否属于"人工复核及之后"（回退时需要计退回次数） */
export function isReviewLocked(status: ArticleStatus): boolean {
  return REVIEW_LOCKED_STATUS.includes(status)
}

/** 事实是否全部已核实（且至少存在一条事实） */
export function factsReady(article: Article): { ok: boolean; total: number; verified: number; message: string } {
  const total = article.facts.length
  const verified = article.facts.filter((f) => f.status === 'verified').length
  if (total === 0) {
    return { ok: false, total, verified, message: '尚未添加事实论断，请先补充并绑定权威来源' }
  }
  if (verified < total) {
    const disputed = article.facts.filter((f) => f.status === 'disputed').length
    const unverified = article.facts.filter((f) => f.status === 'unverified').length
    return {
      ok: false,
      total,
      verified,
      message: `仍有 ${total - verified} 条论断未核实（未核实 ${unverified} / 存疑 ${disputed}）`,
    }
  }
  return { ok: true, total, verified, message: '全部论断均已绑定权威来源' }
}

/* ---------------------------- 平台限制 ---------------------------- */

export interface PlatformLimits {
  title: number
  body: number
  cards: number
  tags: number
}

function ruleNumber(rules: PlatformRule[] | undefined, key: string, fallback: number): number {
  const rule = rules?.find((r) => r.key === key)
  const parsed = Number(rule?.value)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

/** 平台限制从「系统设置 · 平台规则」实时解析，未配置时回落到内置默认值 */
export function resolvePlatformLimits(platform: Platform, rules?: PlatformRule[]): PlatformLimits {
  const base = PLATFORM_LIMITS[platform]
  if (!rules || rules.length === 0) return { ...base }
  return {
    title: ruleNumber(rules, `${platform}.title.max`, base.title),
    body: ruleNumber(rules, `${platform}.body.max`, base.body),
    cards: platform === 'xhs' ? ruleNumber(rules, 'xhs.cards.max', base.cards) : base.cards,
    tags: platform === 'xhs' ? ruleNumber(rules, 'xhs.tags.max', base.tags) : base.tags,
  }
}

export interface LimitCheckResult {
  ok: boolean
  /** 超限项的可读描述，如「标题 26/20 字」 */
  over: string[]
  limits: PlatformLimits
  counts: { title: number; body: number; cards: number; tags: number }
}

/** 统一的小红书 / 公众号限制校验（Compose、Publish、markReady 共用） */
export function checkPlatformLimits(article: Article, rules?: PlatformRule[]): LimitCheckResult {
  const limits = resolvePlatformLimits(article.platform, rules)
  const over: string[] = []
  const counts = { title: article.title.length, body: 0, cards: 0, tags: 0 }

  if (counts.title > limits.title) over.push(`标题 ${counts.title}/${limits.title} 字`)

  if (article.platform === 'xhs') {
    counts.body = xhsBodyLength(article.blocks)
    // 图集张数：优先以精细化图集（xhs.cards）为准，未建立图集时回退为按正文自动分页
    counts.cards = article.xhs?.cards?.length || paginateXhsCards(article.title, article.xhs?.coverTitle ?? article.title, article.blocks).length
    counts.tags = (article.xhs?.tags ?? []).length
    if (counts.body > limits.body) over.push(`正文 ${counts.body}/${limits.body} 字符`)
    if (counts.cards > limits.cards) over.push(`图集 ${counts.cards}/${limits.cards} 张`)
    if (counts.tags > limits.tags) over.push(`话题 ${counts.tags}/${limits.tags} 个`)
  }

  return { ok: over.length === 0, over, limits, counts }
}

/* ---------------------------- 可发布门禁 ---------------------------- */

/* ------------------------------------------------------------------ *
 * 文章质量门禁（FR-72 / H-16）—— 实时复算，绝不读缓存结论
 * ------------------------------------------------------------------ */

export interface QualityGateOptions extends EvaluateOptions {
  /** 人工确认留痕（来自 article.qualityOverride；只用于豁免判定，结论仍实时复算） */
  override?: HumanOverride
}

/** 运行质量门禁四口径机检（实时复算，返回新报告） */
export function runQualityGate(article: Article, sources: WebSource[] = [], opts: QualityGateOptions = {}): QualityReport {
  return evaluate(article, sources, opts)
}

/** 质量门禁是否放行（四口径全过，或存在绑定当前内容指纹的有效人工确认） */
export function qualityReady(
  article: Article,
  sources: WebSource[] = [],
  opts: QualityGateOptions = {},
): { ok: boolean; report: QualityReport; waived: boolean } {
  return passQuality(article, sources, opts)
}

export interface ReadyGateResult {
  ok: boolean
  reasons: string[]
  /** 实时复检得到的合规结果（可写回缓存用于展示，但门禁永不读缓存） */
  compliance: ComplianceResult
  /** 实时复算的质量报告（非门禁适用范围的稿件为 undefined） */
  quality?: QualityReport
  /** 已通过但被「人工确认」豁免的项（留痕可审计） */
  waived?: string[]
}

/**
 * 硬门禁：文章能否进入/停留在「可发布」及之后的出口。
 * 条件：facts≥1 且全部 verified、实时合规复检非 block、AI 标识开启、
 *       小红书平台限制（标题/正文/图集/话题）全部不超限、标题非空、
 *       以及（质量门禁适用范围）文章质量四口径达标或经人工确认留痕豁免。
 *
 * 说明：签名保持 `(article, words, rules)` 三参不变——质量门禁所需输入全部来自文章自身
 * （`generation.sources` + `qualityOverride`），因此门禁是纯函数，不读任何落盘缓存。
 */
export function canBeReady(article: Article, words: ComplianceWord[], rules?: PlatformRule[]): ReadyGateResult {
  const reasons: string[] = []
  const waived: string[] = []

  const facts = factsReady(article)
  if (!facts.ok) reasons.push(`事实核查未通过：${facts.message}`)

  const compliance = runComplianceCheck(collectArticleText(article), words)
  if (compliance.level === 'block') {
    const hitWords = Array.from(new Set(compliance.hits.filter((h) => h.level === 'block').map((h) => h.word)))
    reasons.push(`合规实时复检命中高危词：${hitWords.join('、')}`)
  }

  if (article.aiLabel !== true) reasons.push('需开启 AI 辅助生成标识')

  if (!article.title.trim()) reasons.push('标题不能为空')

  if (article.platform === 'xhs') {
    const limits = checkPlatformLimits(article, rules)
    if (!limits.ok) reasons.push(`小红书平台限制：${limits.over.join(' / ')}`)
  }

  // 质量门禁：并入同一出口，不新建旁路；结论实时复算（绝不读 qualityReport.passed 缓存）
  let quality: QualityReport | undefined
  if (isQualityGated(article)) {
    const gate = qualityReady(article, article.generation?.sources ?? [], { words, override: article.qualityOverride })
    quality = gate.report
    if (!gate.ok) {
      reasons.push(`质量门禁未通过：${gate.report.failures.join(' / ')}`)
    } else if (gate.waived) {
      const override = article.qualityOverride
      waived.push(
        `质量四口径未达标，已由人工确认豁免（${override?.operator ?? '未知操作人'} · ${override?.at ?? '—'}）：${override?.note ?? ''}`,
      )
    }
  }

  return { ok: reasons.length === 0, reasons, compliance, quality, waived }
}

/** 实时合规复检（供 UI 展示与门禁共用） */
export function liveCompliance(article: Article, words: ComplianceWord[]): ComplianceResult {
  return runComplianceCheck(collectArticleText(article), words)
}
