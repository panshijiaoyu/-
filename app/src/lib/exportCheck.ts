/**
 * 小红书导出包完整性自检（FR-78 / XF-16）
 *
 * 导出包必须包含 6 类文件：
 * 1. `01-cover.png` … `NN-card.png`（按卡片顺序编号的 3:4 配图）
 * 2. `文案.txt`（标题 + 正文）
 * 3. `话题.txt`
 * 4. `AI声明勾选清单.md`
 * 5. `风险提示.txt`
 * 6. `manifest.json`
 *
 * 导出前强制校验：比例 3:4、张数 ≤18、标题 ≤20 字、正文 ≤1000 字符、话题 ≤10、
 * 合规通过、事实一致性通过、AI 标识已确认。
 *
 * 红线：**导出 ≠ 发布**（V-08 无官方发布 API，小红书侧不提供自动发布）。
 */

import type { ExportCheckResult, WorkbenchCard, XhsWorkbench } from '../types'
import { IMAGE_SPEC, XHS_LIMITS } from './config'

/** 导出包固定文本件 */
export const EXPORT_TEXT_FILES = ['文案.txt', '话题.txt', 'AI声明勾选清单.md', '风险提示.txt', 'manifest.json'] as const

/** 导出条目的固定文件名：01-cover.png / 02-card.png … */
export function cardFileName(card: WorkbenchCard, index: number): string {
  const prefix = String(index + 1).padStart(2, '0')
  const label = card.kind === 'cover' ? 'cover' : card.kind === 'scene' ? 'scene' : 'card'
  return `${prefix}-${label}.png`
}

/** 导出包全部预期文件名（配图 + 5 个文本/清单件） */
export function expectedFiles(wb: XhsWorkbench): string[] {
  const images = wb.cards.map((c, i) => cardFileName(c, i))
  return [...images, ...EXPORT_TEXT_FILES]
}

/**
 * 导出包完整性自检：返回缺失项 + 阻断原因 + 预期文件清单。
 * `ok === true` 才允许下载导出包。
 */
export function checkExportPackage(wb: XhsWorkbench, opts: { minCards?: number } = {}): ExportCheckResult {
  const minCards = opts.minCards ?? XHS_LIMITS.cardsMin
  const missing: string[] = []
  const reasons: string[] = []
  const files = expectedFiles(wb)

  /* ---------- 6 类文件完整性 ---------- */
  if (wb.cards.length === 0) {
    missing.push('01-cover.png（无卡片）')
  }
  wb.cards.forEach((c, i) => {
    if (!c.imageUrl) missing.push(`${cardFileName(c, i)}（缺配图）`)
  })
  if (!wb.title.trim()) missing.push('文案.txt（标题为空）')
  if (!wb.body.trim()) missing.push('文案.txt（正文为空）')
  if (wb.tags.length === 0) missing.push('话题.txt（无话题）')
  if (!wb.aiLabelConfirmed) missing.push('AI声明勾选清单.md（未确认 AI 生成标识）')
  // 风险提示由导出包固定生成，只在工作台缺失正文时视为不可生成
  if (!wb.body.trim() && wb.cards.length === 0) missing.push('风险提示.txt（内容为空）')

  /* ---------- 硬性校验（阻断导出） ---------- */
  if (wb.title.length > XHS_LIMITS.titleMax) reasons.push(`标题 ${wb.title.length}/${XHS_LIMITS.titleMax} 字`)
  if (wb.body.length > XHS_LIMITS.bodyMax) reasons.push(`正文 ${wb.body.length}/${XHS_LIMITS.bodyMax} 字符`)
  if (wb.tags.length > XHS_LIMITS.tagsMax) reasons.push(`话题 ${wb.tags.length}/${XHS_LIMITS.tagsMax} 个`)
  if (wb.cards.length > XHS_LIMITS.cardsMax) reasons.push(`图集 ${wb.cards.length}/${XHS_LIMITS.cardsMax} 张，超限请拆分笔记`)
  if (wb.cards.length < minCards) reasons.push(`图集 ${wb.cards.length} 张，至少需 ${minCards} 张（FR-75 ②）`)
  if (wb.complianceStatus === 'block') reasons.push('合规预检命中高危词，禁止导出')
  if (wb.factStatus === 'diff') reasons.push('事实一致性校验未通过，禁止导出')
  if (!wb.aiLabelConfirmed) reasons.push('尚未确认 AI 生成标识（FR-35 / FR-67）')

  wb.cards.forEach((c, i) => {
    if (c.title.length > XHS_LIMITS.cardTitleMax) {
      reasons.push(`卡片 ${cardFileName(c, i)} 标题 ${c.title.length}/${XHS_LIMITS.cardTitleMax} 字`)
    }
    if (c.lines.length > XHS_LIMITS.cardLinesMax) {
      reasons.push(`卡片 ${cardFileName(c, i)} 正文 ${c.lines.length}/${XHS_LIMITS.cardLinesMax} 行`)
    }
    if (c.imageUrl && c.specOk === false) {
      reasons.push(`卡片 ${cardFileName(c, i)} 配图规格不达标（需 ${IMAGE_SPEC.orientation}、≥${IMAGE_SPEC.minWidth}×${IMAGE_SPEC.minHeight}）`)
    }
  })

  if (missing.length > 0) reasons.push(`导出包缺少 ${missing.length} 项：${missing.slice(0, 4).join('、')}${missing.length > 4 ? ' 等' : ''}`)

  return { ok: reasons.length === 0, missing, reasons, files }
}

/** 导出包内「导出 ≠ 发布」提示文案（写入 AI声明 / 风险提示） */
export const EXPORT_NOT_PUBLISH_NOTE =
  '导出 ≠ 发布：本导出包为人工上传素材，平台无官方发布 API，小红书侧不提供自动发布 / 自动互动能力。'
