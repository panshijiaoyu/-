import type { XhsCardPlan, XhsModuleIcon, XhsPaletteKey } from '../types'

/** 总图（信息全览 1080×1440）的数据模型：由当前图集卡片自动汇总而来 */
export interface OverviewModule {
  label: string
  icon: XhsModuleIcon
  title: string
  lines: string[]
  highlights: string[]
  numbered: boolean
}

export interface OverviewModel {
  title: string
  subtitle: string
  meta: string
  modules: OverviewModule[]
  closing: { title: string; lines: string[]; icon: XhsModuleIcon } | null
  palette: XhsPaletteKey
  imageUrl?: string
  totalCards: number
}

export interface OverviewMetrics {
  scale: number
  titleCqw: number
  subCqw: number
  metaCqw: number
  modTitleCqw: number
  chipCqw: number
  bodyCqw: number
  lineHeight: number
  rowGapCqw: number
  cardPadYCqw: number
  cardPadXCqw: number
  cardGapCqw: number
  closingPadYCqw: number
  closingTitleCqw: number
  closingLine1Cqw: number
  closingLine2Cqw: number
  closingIconCqw: number
}

/** 以 em 估算文本宽度：中文/全角 1em，西文数字约 0.55em */
export function overviewTextEm(text: string): number {
  let n = 0
  for (const ch of Array.from(String(text ?? ''))) {
    n += /[\u2e80-\u9fff\uff00-\uffef]/.test(ch) ? 1 : 0.55
  }
  return n
}

function estWrappedLines(text: string, widthCqw: number, fontCqw: number): number {
  const em = overviewTextEm(text)
  const perLine = Math.max(4, (widthCqw / Math.max(0.1, fontCqw)) * 0.94)
  return Math.max(1, Math.ceil(em / perLine))
}

/** 由图集卡片自动汇总总图数据：封面 → 全部模块卡（标题 + 全部要点）→ 收尾金句 → 配色/配图 */
export function buildOverviewModel(cards: XhsCardPlan[], fallbackTitle = '银行人考证与职业成长'): OverviewModel | null {
  const list = (cards ?? []).filter(Boolean)
  if (!list.length) return null
  const cover = list.find((c) => c.kind === 'cover') ?? list[0]
  const closingCard = [...list].reverse().find((c) => c.kind === 'scene') ?? null
  const moduleCards = list.filter((c) => c.id !== cover.id && c.id !== closingCard?.id && c.kind !== 'scene')

  const rawTitle = String(cover.title ?? '').replace(/\s*\n+\s*/g, ' · ').trim() || fallbackTitle
  const coverLines = (cover.lines ?? []).map((l) => String(l ?? '').trim()).filter(Boolean)
  const isMetaLine = (l: string) => /共\s*\d+\s*个知识模块|建议收藏/.test(l)
  let subtitle = ''
  let meta = ''
  if (coverLines.length) {
    if (isMetaLine(coverLines[0]) && coverLines.length === 1) {
      meta = coverLines[0]
    } else {
      subtitle = coverLines[0]
      meta = coverLines[1] ?? ''
    }
  }
  if (!meta) meta = `共 ${moduleCards.length} 个知识模块 · 建议收藏`
  // 汇总图以实际模块数为准（防止封面胶囊计数过期）
  meta = meta.replace(/共\s*\d+\s*个知识模块/, `共 ${moduleCards.length} 个知识模块`)

  const modules: OverviewModule[] = moduleCards
    .map((c) => ({
      label: String(c.moduleLabel ?? '核心要点').trim() || '核心要点',
      icon: (c.moduleIcon ?? 'list') as XhsModuleIcon,
      title: String(c.title ?? '').replace(/\s*\n+\s*/g, ' ').trim(),
      lines: (c.lines ?? []).map((l) => String(l ?? '').trim()).filter(Boolean),
      highlights: (c.highlights ?? []).filter(Boolean),
      numbered: Boolean(c.numbered),
    }))
    .filter((m) => m.title || m.lines.length)

  const closing = closingCard
    ? {
        title: String(closingCard.title ?? '').replace(/\s*\n+\s*/g, ' ').trim(),
        lines: (closingCard.lines ?? []).map((l) => String(l ?? '').trim()).filter(Boolean).slice(0, 2),
        icon: (closingCard.moduleIcon ?? 'book') as XhsModuleIcon,
      }
    : null

  const imageCard = cover.imageUrl ? cover : list.find((c) => c.imageUrl)
  return {
    title: rawTitle,
    subtitle,
    meta,
    modules,
    closing: closing && (closing.title || closing.lines.length) ? closing : null,
    palette: cover.palette ?? 'crimson-cream',
    imageUrl: imageCard?.imageUrl,
    totalCards: list.length,
  }
}

/**
 * 根据内容量自动计算总图字号与间距（单位 cqw，卡宽 100 / 高 133.33）：
 * 典型 4 模块 11 条要点可直接铺满 3:4；模块或要点更多时按 0.03 步进整体缩放，保证信息全部装入一页。
 */
export function computeOverviewMetrics(model: OverviewModel): OverviewMetrics {
  const hasImage = Boolean(model.imageUrl)
  const titleEm = overviewTextEm(model.title)
  const titleBase = (titleEm <= 8 ? 7.2 : titleEm <= 12 ? 6.2 : titleEm <= 18 ? 5.4 : 4.7) * (hasImage ? 0.9 : 1)
  const titleAvailW = 89.2 - (hasImage ? 29.4 : 0)
  const titleLines = Math.min(2, estWrappedLines(model.title, titleAvailW, titleBase))
  const subC = 3.3
  const subLines = model.subtitle ? estWrappedLines(model.subtitle, 89.2, subC) : 0
  const metaC = 2.3
  const base = {
    titleC: titleBase,
    subC,
    metaC,
    modTitleC: 2.85,
    chipC: 2.05,
    bodyC: 2.38,
    lineHeight: 1.38,
    rowGap: 0.62,
    cardPadY: 1.8,
    cardPadX: 2.3,
    cardGap: 1.45,
    closingPadY: 1.8,
    closingTitleC: 3.25,
    closingLine1C: 2.65,
    closingLine2C: 2.15,
    closingIconC: 8.4,
  }
  const estimate = (s: number): number => {
    const titleH = titleLines * base.titleC * s * 1.16
    const subH = model.subtitle ? 1.05 + subLines * base.subC * s * 1.42 : 0
    const metaH = base.metaC * s * 2.0 + 1.0
    const headerH = titleH + subH + metaH + 1.9
    const innerW = 89.2 - base.cardPadX * s * 2 - 5.4 * s
    const bodyC = base.bodyC * s
    const modsH = model.modules.reduce((sum, m) => {
      const effLines = m.lines.reduce((n, l) => n + estWrappedLines(l, innerW, bodyC), 0)
      const h =
        base.cardPadY * s * 2 +
        base.modTitleC * s * 1.28 +
        0.75 * s +
        effLines * bodyC * base.lineHeight +
        Math.max(0, m.lines.length - 1) * base.rowGap * s
      return sum + h
    }, 0)
    const gaps = Math.max(0, model.modules.length - 1) * base.cardGap * s + (model.modules.length && model.closing ? base.cardGap * s : 0)
    const closingH = model.closing
      ? base.closingPadY * s * 2 +
        Math.max(
          base.closingIconC * s,
          base.closingTitleC * s * 1.3 +
            0.7 * s +
            (model.closing.lines[0] ? base.closingLine1C * s * 1.35 : 0) +
            (model.closing.lines[1] ? 0.45 * s + base.closingLine2C * s * 1.35 : 0),
        )
      : 0
    return headerH + modsH + gaps + closingH
  }
  const budget = 118.6
  let scale = 1
  while (scale > 0.56 && estimate(scale) > budget) scale = Math.round((scale - 0.03) * 100) / 100
  const r = (v: number) => Math.round(v * 100) / 100
  return {
    scale,
    titleCqw: r(base.titleC * scale),
    subCqw: r(base.subC * scale),
    metaCqw: r(base.metaC * scale),
    modTitleCqw: r(base.modTitleC * scale),
    chipCqw: r(base.chipC * scale),
    bodyCqw: r(base.bodyC * scale),
    lineHeight: base.lineHeight,
    rowGapCqw: r(base.rowGap * scale),
    cardPadYCqw: r(base.cardPadY * scale),
    cardPadXCqw: r(base.cardPadX * scale),
    cardGapCqw: r(base.cardGap * scale),
    closingPadYCqw: r(base.closingPadY * scale),
    closingTitleCqw: r(base.closingTitleC * scale),
    closingLine1Cqw: r(base.closingLine1C * scale),
    closingLine2Cqw: r(base.closingLine2C * scale),
    closingIconCqw: r(base.closingIconC * scale),
  }
}

/** 总图纯文本（供文案包 / 自检） */
export function overviewPlainText(model: OverviewModel): string {
  const lines: string[] = [`【总图】1080×1440 信息全览（自动汇总全部知识模块）`, model.title]
  if (model.subtitle) lines.push(model.subtitle)
  if (model.meta) lines.push(model.meta)
  model.modules.forEach((m, i) => {
    lines.push(`${i + 1}. [${m.label}] ${m.title}`)
    m.lines.forEach((l) => lines.push(`   · ${l}`))
  })
  if (model.closing) {
    lines.push(model.closing.title)
    model.closing.lines.forEach((l) => lines.push(l))
  }
  return lines.join('\n')
}
