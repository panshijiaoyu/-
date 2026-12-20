import type { Article, Block, ComplianceHit, ComplianceResult, ComplianceWord, Platform, XhsNote } from '../types'
import { now } from './formatDate'

/** 抽取文章的"待检文本"：标题 + 正文块 + 话题标签 + 小红书图集卡片文案 */
export function collectArticleText(article: {
  title: string
  blocks: Block[]
  xhs?: XhsNote
}): string {
  const parts: string[] = [article.title]
  article.blocks.forEach((b) => {
    if (b.text) parts.push(b.text)
    if (b.items && b.items.length) parts.push(b.items.join(' '))
    if (b.caption) parts.push(b.caption)
  })
  if (article.xhs) {
    parts.push(article.xhs.coverTitle)
    parts.push(article.xhs.tags.join(' '))
    // 图集卡片上的文案同样是"已发布内容"，必须纳入合规预检（图片文字不能成为盲区）
    ;(article.xhs.cards ?? []).forEach((card) => {
      if (card.title) parts.push(card.title)
      if (card.lines.length) parts.push(card.lines.join(' '))
    })
  }
  return parts.filter(Boolean).join('\n')
}

/** 取命中位置前后 contextRadius 个字符作为上下文片段 */
function buildContext(text: string, index: number, length: number, radius = 12): string {
  const start = Math.max(0, index - radius)
  const end = Math.min(text.length, index + length + radius)
  const prefix = start > 0 ? '…' : ''
  const suffix = end < text.length ? '…' : ''
  return `${prefix}${text.slice(start, end).replace(/\s+/g, ' ')}${suffix}`
}

const MAX_HITS_PER_WORD = 3

/** 归一化时忽略的字符：空白、常见中英文分隔符与标点（避免「保本 保息」「保-本-保-息」绕过） */
const IGNORED_CHARS = /[\s\u3000·•\-—_.,，。、:：;；!！?？"'“”‘’()（）[\]【】<>《》/\\|]/

export interface NormalizedText {
  /** 归一化后的文本（NFKC + 小写 + 去分隔符） */
  text: string
  /** 归一化文本每个字符对应的原文下标 */
  map: number[]
}

/** 归一化并保留原文下标映射，便于回填命中上下文 */
export function normalizeText(input: string): NormalizedText {
  const chars: string[] = []
  const map: number[] = []
  for (let i = 0; i < input.length; i += 1) {
    const original = input[i]
    const normalized = original.normalize('NFKC').toLowerCase()
    for (const ch of normalized) {
      if (IGNORED_CHARS.test(ch)) continue
      chars.push(ch)
      map.push(i)
    }
  }
  return { text: chars.join(''), map }
}

/** 词条归一化（与文本用同一套规则） */
export function normalizeWord(word: string): string {
  return normalizeText(word).text
}

/**
 * 词库匹配：返回全部命中（同一词最多 3 处，避免刷屏）
 * 匹配前对文本与词条做归一化（NFKC + 去空白/分隔符），防止加空格绕过；
 * 上下文片段仍取原文，保证可读。
 */
export function matchCompliance(text: string, words: ComplianceWord[]): ComplianceHit[] {
  const hits: ComplianceHit[] = []
  const { text: normalized, map } = normalizeText(text)

  words.forEach((w) => {
    const needle = normalizeWord(w.word)
    if (!needle) return
    let from = 0
    let count = 0
    while (count < MAX_HITS_PER_WORD) {
      const idx = normalized.indexOf(needle, from)
      if (idx < 0) break
      const origStart = map[idx] ?? 0
      const origEndIndex = map[idx + needle.length - 1] ?? origStart
      hits.push({
        word: w.word.trim(),
        group: w.group,
        level: w.level,
        context: buildContext(text, origStart, Math.max(1, origEndIndex - origStart + 1)),
      })
      count += 1
      from = idx + needle.length
    }
  })

  // 高危前置，方便运营优先处理
  hits.sort((a, b) => (a.level === b.level ? 0 : a.level === 'block' ? -1 : 1))
  return hits
}

/** 执行合规预检：任一无豁免的高危词 → block；仅有提示词 → warn；无命中 → pass */
export function runComplianceCheck(text: string, words: ComplianceWord[]): ComplianceResult {
  const hits = matchCompliance(text, words)
  const hasBlock = hits.some((h) => h.level === 'block')
  const level: ComplianceResult['level'] = hasBlock ? 'block' : hits.length > 0 ? 'warn' : 'pass'
  return { level, hits, checkedAt: now() }
}

export function checkArticleCompliance(article: Article, words: ComplianceWord[]): ComplianceResult {
  return runComplianceCheck(collectArticleText(article), words)
}

/** 合规结果 → 中文标签 */
export const COMPLIANCE_LEVEL_LABEL: Record<ComplianceResult['level'], string> = {
  pass: '通过',
  warn: '存在提示词',
  block: '高危阻断',
}

/** 平台标题/正文长度上限（与系统设置中的规则表保持一致，作为兜底默认值） */
export const PLATFORM_LIMITS: Record<Platform, { title: number; body: number; cards: number; tags: number }> = {
  wechat: { title: 64, body: 50000, cards: 0, tags: 0 },
  xhs: { title: 20, body: 1000, cards: 18, tags: 10 },
}
