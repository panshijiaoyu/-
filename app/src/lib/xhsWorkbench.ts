/**
 * 小红书精细化管理工作台（FR-75 ~ FR-78）
 *
 * 核心约束：
 * 1. **文案与图片分字段**：`renderText` / `textLayer`（文案与渲染参数）与 `assetId`（图片）
 *    分开存储；`updateCard(patch)` 只做浅合并，保证"改文案不重置图片、换图片不重置文案"；
 * 2. **文字与画面分离**（FR-80）：底图无字，文字由渲染层叠加，`renderText` 独立于素材；
 * 3. 卡片级 CRUD + 排序 + 复制 + 删除 + 新增（≤18 张），索引与顺序同步维护；
 * 4. 图片替换记录 `assetHistory`，可一键回退；替换时执行规格质检（3:4 / ≥720×960 / 体积）。
 *
 * 持久化：localStorage `xhs_workbench_v1` → { [topicId]: XhsWorkbench }（独立命名空间）。
 */

import type {
  AssetHistoryItem,
  AssetSource,
  CardKind,
  ResolvedAsset,
  TextLayer,
  WorkbenchCard,
  XhsCardPlan,
  XhsWorkbench,
} from '../types'
import { IMAGE_SPEC, TEXT_LAYER_SPEC, XHS_LIMITS } from './config'
import { now } from './formatDate'
import { uid } from './id'
import { entrySpecCheck } from './assetManifest'
import { getNamespaced, setNamespaced } from './storage'

/* ------------------------------------------------------------------ *
 * 默认值工厂
 * ------------------------------------------------------------------ */

/** 默认文字层（安全区 / 字号 / 对比度均来自 config.ts，禁止硬编码） */
export function defaultTextLayer(kind: CardKind): TextLayer {
  return {
    fontFamily: TEXT_LAYER_SPEC.fontFamily,
    fontSize: kind === 'cover' ? TEXT_LAYER_SPEC.coverFontSize : TEXT_LAYER_SPEC.cardFontSize,
    color: TEXT_LAYER_SPEC.color,
    safeArea: { ...TEXT_LAYER_SPEC.safeArea },
    contrastRatio: TEXT_LAYER_SPEC.minContrastRatio,
  }
}

/** 编号「01」…「18」 */
export function badgeOf(index: number): string {
  return String(index + 1).padStart(2, '0')
}

/** XhsCardPlan → WorkbenchCard（补齐工作台字段，文案与图片分字段） */
export function toWorkbenchCard(plan: XhsCardPlan, index: number): WorkbenchCard {
  return {
    ...plan,
    badge: badgeOf(index),
    renderText: { title: plan.title, lines: [...plan.lines] },
    textLayer: defaultTextLayer(plan.kind),
    assetId: plan.imageUrl ? plan.id : undefined,
    assetSource: 'design-svg',
    assetHistory: [],
    specOk: IMAGE_SPEC.width >= IMAGE_SPEC.minWidth && IMAGE_SPEC.height >= IMAGE_SPEC.minHeight,
    updatedAt: plan.updatedAt ?? now(),
  }
}

/** 由卡片计划数组构建工作台（装载引擎产物用） */
export function createWorkbench(input: {
  topicId: string
  title: string
  body: string
  tags: string[]
  cards: XhsCardPlan[]
  complianceStatus?: XhsWorkbench['complianceStatus']
  factStatus?: XhsWorkbench['factStatus']
  aiLabelConfirmed?: boolean
}): XhsWorkbench {
  const cards = input.cards.slice(0, XHS_LIMITS.cardsMax).map((c, i) => toWorkbenchCard(c, i))
  return {
    schemaVersion: 1,
    topicId: input.topicId,
    title: input.title,
    body: input.body,
    tags: input.tags.slice(0, XHS_LIMITS.tagsMax),
    cards,
    complianceStatus: input.complianceStatus ?? 'pass',
    factStatus: input.factStatus ?? 'unchecked',
    aiLabelConfirmed: Boolean(input.aiLabelConfirmed),
    updatedAt: now(),
  }
}

/**
 * 无笔记（或笔记卡片不足）时补齐占位卡，使装载结果满足 FR-75 ②「图集 5~18 张」口径。
 * 占位卡沿用现有卡片结构，文案明确写「待补充」，避免用户误以为是成稿内容。
 */
export function padPlaceholderCards(plans: XhsCardPlan[], title: string): XhsCardPlan[] {
  const next = [...plans]
  if (next.length >= XHS_LIMITS.cardsMin) return next

  const seeds: Array<{ kind: CardKind; title: string; lines: string[] }> = [
    { kind: 'content', title: '核心要点（待补充）', lines: ['要点一：…', '要点二：…', '要点三：…'] },
    { kind: 'content', title: '具体怎么做（待补充）', lines: ['第一步：…', '第二步：…', '第三步：…'] },
    { kind: 'content', title: '常见误区（待补充）', lines: ['误区一：…', '误区二：…'] },
    { kind: 'scene', title: '风险提示', lines: ['本文仅做知识科普，不构成任何投资或报考建议。', '具体政策以官方公告为准。'] },
    { kind: 'content', title: '收藏 + 关注', lines: ['先收藏，需要时翻出来看。', `更多「${Array.from(title).slice(0, 12).join('')}」内容见主页。`] },
  ]

  let i = 0
  while (next.length < XHS_LIMITS.cardsMin) {
    const seed = seeds[i % seeds.length]
    const last = next[next.length - 1]
    next.push({
      id: uid('xc'),
      kind: seed.kind,
      title: seed.title.slice(0, XHS_LIMITS.cardTitleMax),
      lines: seed.lines.slice(0, XHS_LIMITS.cardLinesMax),
      layout: last?.layout ?? 'editorial',
      scene: last?.scene ?? 'desk-study',
      palette: last?.palette ?? 'navy-gold',
      imagePrompt: '',
      imageStatus: 'idle',
      updatedAt: now(),
    })
    i += 1
  }
  return next
}

/* ------------------------------------------------------------------ *
 * 存取（xhs_workbench_v1）
 * ------------------------------------------------------------------ */

type WorkbenchMap = Record<string, XhsWorkbench>

export function loadAll(): WorkbenchMap {
  const raw = getNamespaced<WorkbenchMap>('xhsWorkbench', {})
  return raw && typeof raw === 'object' ? raw : {}
}

function writeAll(map: WorkbenchMap): void {
  setNamespaced('xhsWorkbench', map)
}

export function load(topicId: string): XhsWorkbench | null {
  const wb = loadAll()[topicId]
  if (!wb || typeof wb !== 'object') return null
  return wb
}

export function save(wb: XhsWorkbench): void {
  const map = loadAll()
  map[wb.topicId] = { ...wb, updatedAt: now() }
  writeAll(map)
}

export function remove(topicId: string): void {
  const map = loadAll()
  if (!(topicId in map)) return
  delete map[topicId]
  writeAll(map)
}

/** 内部：对某工作台做原子更新（读写一次，避免多处写导致状态漂移） */
function mutate(topicId: string, fn: (wb: XhsWorkbench) => XhsWorkbench): XhsWorkbench | null {
  const map = loadAll()
  const current = map[topicId]
  if (!current) return null
  const next = { ...fn(current), updatedAt: now() }
  map[topicId] = next
  writeAll(map)
  return next
}

/* ------------------------------------------------------------------ *
 * 卡片级 CRUD（文案 / 图片分字段，浅合并）
 * ------------------------------------------------------------------ */

/** 重排编号（顺序即编号，保证 01…NN 连续） */
function renumber(cards: WorkbenchCard[]): WorkbenchCard[] {
  return cards.map((c, i) => (c.badge === badgeOf(i) ? c : { ...c, badge: badgeOf(i) }))
}

/**
 * 更新单张卡片：**浅合并** patch。
 * - 只改 `title` / `lines` → 自动同步 `renderText`，`assetId` / `imageUrl` 原样保留（改文案不重置图片）；
 * - 只改 `assetId` / `imageUrl` → `renderText` / `title` / `lines` 原样保留（换图片不重置文案）。
 */
export function updateCard(topicId: string, cardId: string, patch: Partial<WorkbenchCard>): WorkbenchCard | null {
  let result: WorkbenchCard | null = null
  mutate(topicId, (wb) => {
    const cards = wb.cards.map((card) => {
      if (card.id !== cardId) return card
      // 文案字段：仅当 patch 显式给出时才更新，且同步 renderText
      const nextTitle = patch.title !== undefined ? patch.title.slice(0, XHS_LIMITS.cardTitleMax) : card.title
      const nextLines = patch.lines !== undefined ? patch.lines.slice(0, XHS_LIMITS.cardLinesMax) : card.lines
      const merged: WorkbenchCard = {
        ...card,
        ...patch,
        id: card.id,
        title: nextTitle,
        lines: nextLines,
        renderText:
          patch.renderText !== undefined
            ? patch.renderText
            : patch.title !== undefined || patch.lines !== undefined
              ? { title: nextTitle, lines: nextLines }
              : card.renderText,
        textLayer: patch.textLayer ? { ...card.textLayer, ...patch.textLayer } : card.textLayer,
        updatedAt: now(),
      }
      result = merged
      return merged
    })
    return { ...wb, cards }
  })
  return result
}

/** 拖拽排序（按传入 id 顺序重排，缺失 id 保序追加在后） */
export function reorderCards(topicId: string, orderedIds: string[]): XhsWorkbench | null {
  return mutate(topicId, (wb) => {
    const byId = new Map(wb.cards.map((c) => [c.id, c]))
    const next: WorkbenchCard[] = []
    orderedIds.forEach((id) => {
      const card = byId.get(id)
      if (card) {
        next.push(card)
        byId.delete(id)
      }
    })
    byId.forEach((c) => next.push(c))
    return { ...wb, cards: renumber(next) }
  })
}

/** 复制一张卡片（插在原卡片之后；超过上限则拒绝） */
export function duplicateCard(topicId: string, cardId: string): WorkbenchCard | null {
  let created: WorkbenchCard | null = null
  mutate(topicId, (wb) => {
    if (wb.cards.length >= XHS_LIMITS.cardsMax) return wb
    const idx = wb.cards.findIndex((c) => c.id === cardId)
    if (idx < 0) return wb
    const src = wb.cards[idx]
    const copy: WorkbenchCard = {
      ...src,
      id: uid('xc'),
      renderText: { title: src.renderText.title, lines: [...src.renderText.lines] },
      textLayer: { ...src.textLayer, safeArea: { ...src.textLayer.safeArea } },
      assetHistory: [...src.assetHistory],
      updatedAt: now(),
    }
    const next = [...wb.cards]
    next.splice(idx + 1, 0, copy)
    created = copy
    return { ...wb, cards: renumber(next) }
  })
  return created
}

/** 删除一张卡片（至少保留 1 张，避免图集为空） */
export function deleteCard(topicId: string, cardId: string): XhsWorkbench | null {
  return mutate(topicId, (wb) => {
    if (wb.cards.length <= 1) return wb
    return { ...wb, cards: renumber(wb.cards.filter((c) => c.id !== cardId)) }
  })
}

/** 新增一张卡片（默认沿用当前卡片的 scene / palette；总数 ≤18） */
export function addCard(topicId: string, kind: CardKind = 'content'): WorkbenchCard | null {
  let created: WorkbenchCard | null = null
  mutate(topicId, (wb) => {
    if (wb.cards.length >= XHS_LIMITS.cardsMax) return wb
    const last = wb.cards[wb.cards.length - 1]
    const index = wb.cards.length
    const plan: XhsCardPlan = {
      id: uid('xc'),
      kind,
      title: kind === 'cover' ? wb.title : '新卡片标题',
      lines: kind === 'scene' ? ['场景说明'] : ['要点一', '要点二'],
      layout: last?.layout ?? 'editorial',
      scene: last?.scene ?? 'desk-study',
      palette: last?.palette ?? 'navy-gold',
      imagePrompt: last?.imagePrompt ?? '',
      imageStatus: 'idle',
      updatedAt: now(),
    }
    const card = toWorkbenchCard(plan, index)
    created = card
    return { ...wb, cards: renumber([...wb.cards, card]) }
  })
  return created
}

/* ------------------------------------------------------------------ *
 * 图片替换 / 回退（FR-77）
 * ------------------------------------------------------------------ */

export interface ReplaceAssetResult {
  ok: boolean
  reason?: string
  card?: WorkbenchCard
}

/**
 * 用解析后的素材替换卡片配图（三来源：素材库 / SVG 重渲染 / 本地上传）。
 * - 规格质检不达标直接阻断（3:4、≥720×960、体积阈值）；
 * - 记录 `assetHistory`（含被替换的旧 URL），支持一键回退；
 * - **不动文案字段**（renderText / title / lines 保持原值）。
 */
export function replaceAsset(topicId: string, cardId: string, asset: ResolvedAsset): ReplaceAssetResult {
  const width = asset.width || IMAGE_SPEC.width
  const height = asset.height || IMAGE_SPEC.height
  const bytes = (asset as ResolvedAsset & { bytes?: number }).bytes

  if (!asset.url) return { ok: false, reason: '素材地址为空，无法替换（请先生成配图）' }
  if (asset.entry && !entrySpecCheck(asset.entry, bytes)) {
    return { ok: false, reason: `素材规格不达标：需 ${IMAGE_SPEC.orientation}、≥${IMAGE_SPEC.minWidth}×${IMAGE_SPEC.minHeight}` }
  }
  const ratioOk = Math.abs(width / height - 3 / 4) < 0.01
  if (!ratioOk || width < IMAGE_SPEC.minWidth || height < IMAGE_SPEC.minHeight) {
    return { ok: false, reason: `素材规格不达标：${width}×${height}（需 ${IMAGE_SPEC.orientation}、≥${IMAGE_SPEC.minWidth}×${IMAGE_SPEC.minHeight}）` }
  }
  if (typeof bytes === 'number' && bytes > IMAGE_SPEC.maxBytes) {
    return { ok: false, reason: `单图体积超过阈值 ${Math.round(IMAGE_SPEC.maxBytes / 1024 / 1024)}MB（V-05 可配置）` }
  }

  let card: WorkbenchCard | null = null
  mutate(topicId, (wb) => {
    const cards = wb.cards.map((c) => {
      if (c.id !== cardId) return c
      const historyItem: AssetHistoryItem = {
        assetId: c.assetId ?? '',
        source: c.assetSource ?? 'design-svg',
        replacedAt: now(),
        url: c.imageUrl,
      }
      const next: WorkbenchCard = {
        ...c,
        // 只动图片字段：文案 / 文字层 / 标题 / 正文行一律不覆盖
        assetId: asset.entry?.id ?? c.assetId ?? '',
        assetSource: asset.source as AssetSource,
        imageUrl: asset.url,
        imageProvider: asset.provider,
        imageModel: asset.model ?? c.imageModel,
        imageStatus: 'ready',
        imageError: undefined,
        specOk: true,
        assetHistory: [...c.assetHistory, historyItem],
        updatedAt: now(),
      }
      card = next
      return next
    })
    return { ...wb, cards }
  })
  if (!card) return { ok: false, reason: '卡片不存在' }
  return { ok: true, card }
}

/** 一键回退到上一张素材（弹栈）；无历史可回退时返回 false */
export function rollbackAsset(topicId: string, cardId: string): { ok: boolean; reason?: string; card?: WorkbenchCard } {
  let card: WorkbenchCard | null = null
  let reason: string | undefined
  mutate(topicId, (wb) => {
    const cards = wb.cards.map((c) => {
      if (c.id !== cardId) return c
      if (c.assetHistory.length === 0) {
        reason = '没有可回退的历史素材'
        return c
      }
      const last = c.assetHistory[c.assetHistory.length - 1]
      const rest = c.assetHistory.slice(0, -1)
      const next: WorkbenchCard = {
        ...c,
        assetId: last.assetId || undefined,
        assetSource: last.source,
        imageUrl: last.url,
        imageStatus: last.url ? 'ready' : 'idle',
        imageError: undefined,
        assetHistory: rest,
        updatedAt: now(),
      }
      card = next
      return next
    })
    return { ...wb, cards }
  })
  if (!card) return { ok: false, reason: reason ?? '卡片不存在' }
  return { ok: true, card }
}

/* ------------------------------------------------------------------ *
 * 文案字段与合规状态（左栏）
 * ------------------------------------------------------------------ */

/** 更新左栏文案（标题 ≤20 字 / 正文 ≤1000 字符 / 话题 ≤10 个） */
export function updateCopy(
  topicId: string,
  patch: Partial<Pick<XhsWorkbench, 'title' | 'body' | 'tags' | 'complianceStatus' | 'factStatus' | 'aiLabelConfirmed'>>,
): XhsWorkbench | null {
  return mutate(topicId, (wb) => ({
    ...wb,
    title: patch.title !== undefined ? patch.title.slice(0, XHS_LIMITS.titleMax) : wb.title,
    body: patch.body !== undefined ? patch.body.slice(0, XHS_LIMITS.bodyMax) : wb.body,
    tags: patch.tags !== undefined ? patch.tags.slice(0, XHS_LIMITS.tagsMax) : wb.tags,
    complianceStatus: patch.complianceStatus ?? wb.complianceStatus,
    factStatus: patch.factStatus ?? wb.factStatus,
    aiLabelConfirmed: patch.aiLabelConfirmed ?? wb.aiLabelConfirmed,
  }))
}

/** 工作台是否满足导出前置条件（字数 / 张数 / 合规 / 一致性 / AI 标识） */
export function workbenchReadyCheck(wb: XhsWorkbench): { ok: boolean; reasons: string[] } {
  const reasons: string[] = []
  if (wb.title.length > XHS_LIMITS.titleMax) reasons.push(`标题 ${wb.title.length}/${XHS_LIMITS.titleMax} 字`)
  if (wb.body.length > XHS_LIMITS.bodyMax) reasons.push(`正文 ${wb.body.length}/${XHS_LIMITS.bodyMax} 字符`)
  if (wb.tags.length > XHS_LIMITS.tagsMax) reasons.push(`话题 ${wb.tags.length}/${XHS_LIMITS.tagsMax} 个`)
  if (wb.cards.length > XHS_LIMITS.cardsMax) reasons.push(`卡片 ${wb.cards.length}/${XHS_LIMITS.cardsMax} 张（请拆分笔记）`)
  // 口径统一为 FR-75 ②「图集 5~18 张」（与 exportCheck.cardsMin 同源）
  if (wb.cards.length < XHS_LIMITS.cardsMin) reasons.push(`图集 ${wb.cards.length} 张，至少需 ${XHS_LIMITS.cardsMin} 张（FR-75 ②）`)
  if (wb.complianceStatus === 'block') reasons.push('合规预检命中高危词，禁止导出')
  if (wb.factStatus === 'diff') reasons.push('事实一致性校验未通过，禁止导出')
  if (!wb.aiLabelConfirmed) reasons.push('尚未确认 AI 生成标识')
  return { ok: reasons.length === 0, reasons }
}

/** 供素材中心展示：当前被工作台引用的素材 id 列表 */
export function referencedAssetIds(): string[] {
  const ids = new Set<string>()
  Object.values(loadAll()).forEach((wb) => {
    wb.cards.forEach((c) => {
      if (c.assetId) ids.add(c.assetId)
    })
  })
  return Array.from(ids)
}
