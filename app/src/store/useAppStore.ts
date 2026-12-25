import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type {
  Article,
  Block,
  BlockType,
  BrandConfig,
  ComplianceResult,
  ComplianceWord,
  DailyTopicPool,
  DirectionTopicPools,
  FactItem,
  GenEngine,
  GenerationMeta,
  HumanOverride,
  ImageAsset,
  LlmConfig,
  MetricRecord,
  Platform,
  PlatformRule,
  PublishRecord,
  QualityReport,
  RecordLog,
  RecycleItem,
  Reference,
  ResolvedAsset,
  Role,
  StyleTheme,
  ToastMessage,
  Topic,
  WebSource,
  WorkbenchCard,
  XhsCard,
  XhsCardKind,
  XhsCardLayout,
  XhsCardPlan,
  XhsNote,
  XhsPaletteKey,
  XhsSceneKey,
  XhsWorkbench,
  AssetManifest,
} from '../types'
import { STYLE_THEMES, DEFAULT_STYLE_ID } from '../data/styles'
import { buildSeedData, TOPIC_TEMPLATES } from '../data/seed'
import { uid, shareToken as makeShareToken } from '../lib/id'
import { fingerprintArticle } from '../lib/hash'
import {
  canBeReady,
  eligibleForReview,
  factsReady,
  isReviewLocked,
  isStructuralPatch,
  liveCompliance,
  runQualityGate,
} from '../lib/guards'
import { collectArticleText, runComplianceCheck } from '../lib/wordlist'
import { now, parseTime, today } from '../lib/formatDate'
import {
  STORAGE_KEY,
  getNamespaced,
  getStorageAdapter,
  initNamespaces,
  removeNamespaced,
  setNamespaced,
  type NamespaceName,
} from '../lib/storage'
import { contentEngine, type EngineStatus } from '../lib/engine'
import {
  buildImagePrompt,
  createCard,
  defaultPalette,
  defaultSceneFor,
  planCardsFromBlocks,
} from '../lib/xhsDesign'
import {
  ensureToday as ensureDailyTopics,
  filterFreshTopics,
  hasTodayPool,
  inRetryCooldown,
  refreshBatch as refreshDailyBatchTopics,
  readPool as readDailyPool,
  type HistoryTitle,
} from '../lib/dailyTopics'
import { ensureDirection, hasTodayDirectionPool, readDirectionPools } from '../lib/directionTopics'
import { DEFAULT_DIRECTION_KEY, TOPIC_DIRECTIONS, directionLabel } from '../lib/topicDirections'
import { DAILY_TOPIC_COUNT, DEDUP_SIMILARITY } from '../lib/config'
import { isOverrideValid, isQualityGated } from '../lib/quality'
import * as xhsWorkbenchService from '../lib/xhsWorkbench'
import { createWorkbench } from '../lib/xhsWorkbench'
import { getManifestSnapshot, loadManifest, renderDesignSvg, resolveAsset, setEnabledOverride } from '../lib/assetManifest'
import { persistMeta as persistLlmMeta, read as readLlmConfig } from '../lib/llmConfig'
import { xhsBodyText } from '../lib/xhs'

/** 重新导出：门禁与事实校验的唯一实现位于 lib/guards.ts */
export { factsReady }

/* ------------------------------------------------------------------ *
 * 角色权限
 * ------------------------------------------------------------------ */
export function canWrite(role: Role): boolean {
  return role === 'ADMIN' || role === 'EDITOR'
}

export function canAdmin(role: Role): boolean {
  return role === 'ADMIN'
}

export const ROLE_LABEL: Record<Role, string> = {
  ADMIN: '管理员',
  EDITOR: '编辑',
  VIEWER: '查看者',
}

function operatorOf(role: Role): string {
  if (role === 'ADMIN') return '管理员'
  if (role === 'EDITOR') return '编辑部'
  return '查看者'
}

/* ------------------------------------------------------------------ *
 * 工具
 * ------------------------------------------------------------------ */
const BLOCK_TYPE_LABEL: Record<BlockType, string> = {
  heading: '小标题',
  paragraph: '段落',
  quote: '引用',
  list: '要点列表',
  image: '图片占位',
  divider: '分割线',
  callout: '提示卡',
}

export function blockTypeLabel(type: BlockType): string {
  return BLOCK_TYPE_LABEL[type]
}

export function createBlock(type: BlockType): Block {
  const base: Block = { id: uid('bk'), type }
  switch (type) {
    case 'list':
      return { ...base, items: [''] }
    case 'image':
      return { ...base, caption: '' }
    case 'divider':
      return base
    case 'heading':
      return { ...base, text: '' }
    case 'quote':
      return { ...base, text: '' }
    case 'callout':
      return { ...base, text: '' }
    default:
      return { ...base, text: '' }
  }
}

/** 事实是否全部已核实（实现见 lib/guards.ts，此处仅保留导出以兼容既有引用） */
const MAX_RETURN = 3
export const MAX_RETURN_COUNT = MAX_RETURN

/** 结构性字段白名单：允许通过 updateArticle 修改的内容字段（不含 status / returnCount / compliance） */
export type ArticlePatch = Partial<
  Pick<Article, 'title' | 'blocks' | 'platform' | 'xhs' | 'aiLabel' | 'aiLabelText' | 'styleId' | 'styleOverrides' | 'topicId' | 'generation'>
>

/** 新建文章的白名单入参（丢弃 status / returnCount / compliance 等流程字段） */
export type CreateArticleInput = Partial<
  Pick<Article, 'title' | 'platform' | 'blocks' | 'styleId' | 'topicId' | 'xhs' | 'facts' | 'aiLabel'>
>

/** 内部：文章内容变更的统一入口（facts 也走这里，避免多套失效逻辑） */
type ArticleMutationPatch = ArticlePatch & { facts?: FactItem[] }

/** 联网生成的小红书笔记卡片（引擎返回，不含 id） */
export interface GeneratedCardInput {
  kind: XhsCardKind
  title: string
  lines: string[]
  layout?: XhsCardLayout
  scene?: XhsSceneKey
  palette?: XhsPaletteKey
  module?: XhsCardPlan['module']
  moduleLabel?: string
  moduleIcon?: XhsCardPlan['moduleIcon']
  numbered?: boolean
  tip?: string
  highlights?: string[]
  imagePrompt?: string
  imageStatus?: 'idle'
}

/** 把引擎返回的卡片计划补全 id / 默认版式 / 默认提示词 */
function materializeCards(cards: GeneratedCardInput[], defaultLayout: XhsCardLayout = 'knowledge'): XhsCardPlan[] {
  return cards.slice(0, 18).map((c, i) => {
    const kind: XhsCardKind = c.kind === 'cover' || c.kind === 'scene' ? c.kind : 'content'
    const scene = c.scene ?? defaultSceneFor(kind, i)
    const palette = c.palette ?? defaultPalette(i)
    const layout = c.layout ?? (kind === 'cover' && defaultLayout === 'editorial' ? 'magazine' : defaultLayout)
    return createCard(
      kind,
      {
        title: (c.title ?? '').slice(0, 24) || `卡片 ${i + 1}`,
        lines: (c.lines ?? []).map((l) => String(l).slice(0, 30)).filter(Boolean).slice(0, 5),
        scene,
        palette,
        layout,
        module: c.module,
        moduleLabel: c.moduleLabel,
        moduleIcon: c.moduleIcon,
        numbered: c.numbered,
        tip: c.tip,
        highlights: c.highlights,
        imagePrompt: c.imagePrompt ?? buildImagePrompt({ scene, palette, title: c.title ?? '', kind, layout }),
        imageStatus: 'idle',
      },
      layout,
      i,
    )
  })
}

/** 正文文本行 → 段落块（用于小红书正文 textarea 与块模型互转） */
function linesToBlocks(lines: string[]): Block[] {
  const blocks: Block[] = []
  lines.forEach((line, i) => {
    if (i === 0 && /^[①②③④⑤⑥⑦⑧⑨⑩]/.test(line.trim())) {
      blocks.push({ id: uid('bk'), type: 'heading', text: line.trim() })
    } else {
      blocks.push({ id: uid('bk'), type: 'paragraph', text: line })
    }
  })
  return blocks.length ? blocks : [{ id: uid('bk'), type: 'paragraph', text: '' }]
}

const GEN_LABEL: Record<string, string> = { llm: '大模型', rule: '规则合成', template: '模板池', manual: '人工', none: '未配置大模型' }

/** 「清空全部数据」需要一并清理的 6 个独立命名空间（不触碰 wxops:v1） */
const NAMESPACE_RESET_LIST: NamespaceName[] = ['dailyTopics', 'dailyDirections', 'qualityReports', 'xhsWorkbench', 'assetManifest', 'llmConfig']

/**
 * 内容变更的统一处理（单一真源）：
 * 只要"结构性字段"导致指纹变化 → 清 compliance / fingerprint 缓存，状态回退 DRAFT，
 * 处于人工复核及之后的状态还要计一次退回（上限 3），并作废关联的排期记录。
 */
function mutateArticle(current: Article, patch: ArticleMutationPatch): { next: Article; invalidated: boolean } {
  // 结构性字段清单的唯一真源在 lib/guards.ts（STRUCTURAL_FIELDS），此处不再另写一份
  const isStructural = isStructuralPatch(patch as Record<string, unknown>)
  const next: Article = { ...current, ...patch, updatedAt: now() }

  if (!isStructural) {
    next.fingerprint = current.fingerprint ?? fingerprintArticle(current)
    return { next, invalidated: false }
  }

  const oldFp = current.fingerprint ?? fingerprintArticle(current)
  const newFp = fingerprintArticle(next)

  if (newFp === oldFp) {
    next.fingerprint = newFp
    return { next, invalidated: false }
  }

  // 内容发生实质变更 → 核查结论失效（合规 / 指纹 / 质量人工确认留痕一并清空）
  next.compliance = undefined
  next.fingerprint = undefined
  next.qualityOverride = undefined
  if (current.status !== 'DRAFT') {
    if (isReviewLocked(current.status)) {
      next.returnCount = Math.min(MAX_RETURN, current.returnCount + 1)
    }
    next.status = 'DRAFT'
  }
  return { next, invalidated: true }
}

type SetState = (partial: Partial<AppState>) => void

/** 作废（删除）该文章的待排期记录：文章回退草稿后不留悬挂的排期记录 */
function cancelScheduled(records: PublishRecord[], articleId: string): PublishRecord[] {
  return records.filter((r) => !(r.articleId === articleId && r.status === 'scheduled'))
}

/** 批量版：一次性作废多篇文章的待排期记录（清空全部文章时使用） */
function cancelScheduledMany(records: PublishRecord[], articleIds: Set<string>): PublishRecord[] {
  return records.filter((r) => !(r.status === 'scheduled' && articleIds.has(r.articleId)))
}

/** 清空全部文章的合规结论与指纹缓存（词库变化后调用，强制下次实时复检） */
function resetArticleCaches(articles: Article[]): Article[] {
  return articles.map((a) =>
    a.compliance === undefined && a.fingerprint === undefined
      ? a
      : { ...a, compliance: undefined, fingerprint: undefined },
  )
}

/** 应用一次内容变更，返回新数组与是否需要作废排期 */
function applyArticleMutation(
  state: AppState,
  id: string,
  patch: ArticleMutationPatch,
): {
  articles: Article[]
  publishRecords: PublishRecord[]
  /** 结构性变更（或内容指纹变化）时同步清空质量报告缓存（与 compliance/fingerprint 同清） */
  qualityReports: Record<string, QualityReport>
  invalidated: boolean
  reverted: boolean
} | null {
  const current = state.articles.find((a) => a.id === id)
  if (!current) return null
  const { next, invalidated } = mutateArticle(current, patch)
  // 结构性变更 → 质量报告缓存失效（FR-72 / QA P0-01 教训：缓存必须与内容同生共死）
  const qualityReports = invalidated ? withoutKey(state.qualityReports, id) : state.qualityReports
  if (invalidated) setNamespaced('qualityReports', qualityReports)
  return {
    articles: state.articles.map((a) => (a.id === id ? next : a)),
    publishRecords: invalidated ? cancelScheduled(state.publishRecords, id) : state.publishRecords,
    qualityReports,
    invalidated,
    reverted: invalidated && current.status !== 'DRAFT',
  }
}

/** 不可变地删掉一个 key（返回新对象；不存在时返回原对象，避免无意义重渲染） */
function withoutKey<T>(map: Record<string, T>, key: string): Record<string, T> {
  if (!(key in map)) return map
  const next = { ...map }
  delete next[key]
  return next
}

/** 不可变地删掉一批 key（返回新对象；一个都不命中时返回原对象） */
function withoutKeys<T>(map: Record<string, T>, keys: Set<string>): Record<string, T> {
  const next: Record<string, T> = {}
  let changed = false
  Object.keys(map).forEach((key) => {
    if (keys.has(key)) {
      changed = true
      return
    }
    next[key] = map[key]
  })
  return changed ? next : map
}

/** 统一的文章内容提交入口（updateArticle / updateBlocks / facts 系列共用） */
function commitArticleMutation(
  get: () => AppState,
  set: SetState,
  id: string,
  patch: ArticleMutationPatch,
): boolean {
  const state = get()
  const applied = applyArticleMutation(state, id, patch)
  if (!applied) return false
  set({
    articles: applied.articles,
    publishRecords: applied.publishRecords,
    qualityReports: applied.qualityReports,
    toast: applied.reverted
      ? { id: uid('ts'), text: '内容已变更，需重新核查（状态已回退为草稿）', kind: 'warn' }
      : state.toast,
  })
  return true
}

/** 最近一次联网选题任务的终态（成功不记录，失败 / 空结果记录；仅瞬时展示用，不持久化） */
export interface TopicRunState {
  /** 方向 key；'daily' = 小红书工坊使用的每日混合池；'all' = 一次生成全部方向 */
  scope: string
  status: 'failed' | 'empty'
  message: string
  at: string
}

/* ------------------------------------------------------------------ *
 * Store 类型
 * ------------------------------------------------------------------ */
export interface AppState {
  // ---------- 持久化数据 ----------
  articles: Article[]
  topics: Topic[]
  references: Reference[]
  publishRecords: PublishRecord[]
  metrics: MetricRecord[]
  recordLogs: RecordLog[]
  recycleBin: RecycleItem[]
  complianceWords: ComplianceWord[]
  platformRules: PlatformRule[]
  styles: StyleTheme[]
  images: ImageAsset[]
  brand: BrandConfig
  defaultStyleId: string
  role: Role
  aiLabelEnabled: boolean
  aiLabelTemplate: string
  topicRotation: number

  // ---------- AI 内容能力补齐（独立命名空间的内存镜像，真源为各自 localStorage key） ----------
  /** daily_topics_v1：当日选题池（轻量索引 + 元数据，实体真源仍是 topics） */
  dailyPool: DailyTopicPool
  /** daily_directions_v1：分方向当日选题池（5 方向各自 3 条，轻量索引） */
  directionPools: DirectionTopicPools
  /** quality_reports_v1：{ [articleId]: QualityReport } */
  qualityReports: Record<string, QualityReport>
  /** xhs_workbench_v1：{ [topicId]: XhsWorkbench } */
  xhsWorkbench: Record<string, XhsWorkbench>
  /** asset_manifest_v1（文件 manifest 的内存镜像，enabled 覆盖生效后） */
  assetManifest: AssetManifest
  /** llm_config_v1（只含非敏感元数据） */
  llmConfig: LlmConfig

  // ---------- 瞬时状态 ----------
  toast: ToastMessage | null
  /** 进行中的异步生成任务标识（不持久化），如 'topics' / 'write:ar_x' / 'img:ar_x:cardId' */
  busy: string | null
  /** 当前正在生成的选题方向 key（不持久化；generateAllDirections 随循环更新） */
  busyDirection: string | null
  /** 生成期间用户切 tab 想生成、但被 busy 拦下的方向 key（不持久化；以最后切的为准） */
  queuedDirection: string | null
  /** 最近一次联网选题任务的失败 / 空结果终态（不持久化；成功后清空） */
  topicRun: TopicRunState | null

  notify: (text: string, kind?: ToastMessage['kind']) => void
  clearToast: () => void

  // ---------- 选题 ----------
  generateTopics: () => Topic[]
  ensureTodayTopics: () => void
  adoptTopic: (topicId: string, opts?: { platform?: Platform; autoWrite?: boolean }) => Promise<Article | null>
  ignoreTopic: (topicId: string) => void
  resetTopicStatus: (topicId: string) => void
  deleteTopic: (topicId: string) => void
  addTopicFromReference: (ref: Reference) => Topic | null
  /** 联网检索 → 生成今日 3 条选题（失败时回退模板池并明确提示） */
  generateDailyTopics: (opts?: { platform?: 'wechat' | 'xhs' | 'all'; focus?: string }) => Promise<Topic[]>

  // ---------- 文章 ----------
  createArticle: (input?: CreateArticleInput) => Article | null
  /** 只接受内容字段（title/blocks/platform/xhs/aiLabel/styleId…），不接受 status */
  updateArticle: (id: string, patch: ArticlePatch) => void
  updateBlocks: (id: string, blocks: Block[]) => void
  /** 重置文章：清空正文 / 事实 / 核查结果 / 生成信息，回到空白草稿（不可恢复；写流水） */
  resetArticle: (id: string) => boolean
  deleteArticle: (id: string) => void
  /** 批量删除文章（进回收站，可整批还原），返回删除篇数 */
  deleteArticles: (ids: string[]) => number
  /**
   * 清空全部文章：移除所有文章 + 取消其待排期发布记录 + 写回收站流水。
   * 只读角色 / 无文章时返回 0（不改状态）；成功返回被清空的篇数。
   */
  clearAllArticles: () => number
  setArticleStyle: (id: string, styleId: string) => void
  updateXhs: (id: string, patch: Partial<XhsNote>) => void
  /** 专用状态迁移：转为草稿（清 compliance 缓存；READY 及之后计一次退回） */
  revertToDraft: (id: string) => void
  /** 自动撰写：调用内容引擎填充正文 / 事实 / 小红书笔记（事实默认待核实） */
  autoWriteArticle: (articleId: string) => Promise<{ ok: boolean; message: string; engine?: string }>
  /** 小红书：从当前文章内容重新拆解笔记（标题 / 封面 / 正文 / 话题 / 图集卡片） */
  generateXhsNote: (articleId: string) => Promise<boolean>
  /** 小红书：按正文自动分页重建图集卡片计划（覆盖现有卡片） */
  planXhsCards: (articleId: string) => void
  /** 小红书图集卡片 CRUD */
  updateXhsCard: (articleId: string, cardId: string, patch: Partial<XhsCardPlan>) => void
  addXhsCard: (articleId: string, kind?: XhsCardKind) => string | null
  removeXhsCard: (articleId: string, cardId: string) => void
  moveXhsCard: (articleId: string, cardId: string, dir: -1 | 1) => void
  /** 小红书：拖拽排序（按传入的新顺序重排卡片） */
  reorderXhsCards: (articleId: string, orderedIds: string[]) => void
  /** 小红书：把指定卡片设为封面（移到第 1 张） */
  setXhsCardCover: (articleId: string, cardId: string) => void
  /** 小红书：为单张卡片生成 3:4 场景配图（AI 图像模型 / 设计渲染器） */
  generateXhsCardImage: (articleId: string, cardId: string) => Promise<boolean>
  /** 小红书：批量生成图集配图（onlyIdle=true 时跳过已有图） */
  generateXhsImages: (articleId: string, onlyIdle?: boolean) => Promise<number>
  /** 小红书：从联网选题一键出笔记（采纳 → 自动写稿 → 生成笔记与图集卡片） */
  generateXhsFromTopic: (topicId: string) => Promise<Article | null>

  // ---------- 事实核查 ----------
  addFact: (articleId: string) => void
  updateFact: (articleId: string, factId: string, patch: Partial<FactItem>) => void
  removeFact: (articleId: string, factId: string) => void
  runFactCheck: (articleId: string) => { ok: boolean; message: string }

  // ---------- 合规 ----------
  runCompliance: (articleId: string) => ComplianceResult | null

  // ---------- 状态机 ----------
  submitHumanReview: (articleId: string) => boolean
  markReady: (articleId: string) => boolean
  rejectArticle: (articleId: string, reason?: string) => void
  schedulePublish: (articleId: string, at: string) => boolean
  /** 批量排期（仅对 READY 且通过出口门禁的文章生效），返回成功篇数与失败明细 */
  schedulePublishMany: (articleIds: string[], at: string) => { ok: number; failed: Array<{ title: string; reason: string }> }
  markPublished: (articleId: string) => boolean
  generateShare: (articleId: string) => string | null
  revokeShare: (articleId: string) => void

  // ---------- 数据 ----------
  addMetric: (input: { articleId?: string; title: string; platform: Platform; date: string; fields: Record<string, number> }) => void
  /** 批量录入（CSV / 粘贴导入）：一次写入并只记一条流水，返回成功条数 */
  addMetrics: (inputs: Array<{ articleId?: string; title: string; platform: Platform; date: string; fields: Record<string, number> }>) => number

  // ---------- 记录流水 / 回收站 ----------
  addLog: (type: string, title: string, status?: string, operator?: string) => void
  deleteLogs: (ids: string[]) => void
  cleanLogsOlderThan: (days: number) => void
  cleanIgnoredTopics: () => void
  restoreFromRecycle: (ids: string[]) => void
  purgeFromRecycle: (ids: string[]) => void
  emptyRecycle: () => void
  clearAllLogs: () => void

  // ---------- 系统设置 ----------
  setRole: (role: Role) => void
  addComplianceWord: (word: string, group: string, level: ComplianceWord['level']) => boolean
  /** 批量导入词条（词库导入）：返回新增与跳过条数，只记一条流水 */
  importComplianceWords: (items: Array<{ word: string; group: string; level: ComplianceWord['level'] }>) => { added: number; skipped: number }
  removeComplianceWord: (word: string, group: string) => void
  updatePlatformRule: (key: string, value: string) => void
  updatePlatformRuleVerify: (key: string, verifyStatus: PlatformRule['verifyStatus']) => void
  setAiLabel: (enabled: boolean, template?: string) => void
  setBrand: (patch: Partial<BrandConfig>) => void
  setDefaultStyle: (styleId: string) => void
  addImage: (
    url: string,
    name?: string,
    extra?: { tags?: string[]; width?: number; height?: number; source?: 'url' | 'upload' },
  ) => boolean
  removeImage: (id: string) => void
  exportAllData: () => string
  resetAllData: () => void

  // ---------- AI 内容能力补齐（T12 ~ T15） ----------
  /** FR-71 主触发：进入选题页即检查并生成当日 3 条（同日不重复生成） */
  ensureDailyTopicsOnEnter: (opts?: { platform?: 'wechat' | 'xhs' | 'all'; focus?: string }) => Promise<void>
  /** FR-71 手动换一批：只替换未采纳项，已采纳 / 已写稿的一律保留 */
  refreshDailyBatch: (opts?: { platform?: 'wechat' | 'xhs' | 'all' }) => Promise<void>
  /** 分方向：进入选题页 / 切换方向时确保该方向当日 3 条（已生成则复用，不重复联网） */
  ensureDirectionTopicsOnEnter: (direction?: string) => Promise<void>
  /** 分方向：换一批当前方向（已采纳项保留，只替换未采纳位） */
  refreshDirectionBatch: (direction: string) => Promise<void>
  /** 分方向：一次生成所有方向今日各 3 条（已生成的方向自动跳过） */
  generateAllDirections: () => Promise<void>
  /** FR-72：实时评估文章质量并按结论更新状态（不达标 → DRAFT_QUALITY_FAIL） */
  evaluateQuality: (articleId: string) => QualityReport | null
  /** FR-72 ⑤：人工确认质量达标（留痕 + 审计日志），状态回到 DRAFT 继续流程 */
  confirmQualityOverride: (articleId: string, note: string) => boolean
  /** FR-75：装载（或从笔记/文章初始化）小红书工作台；force=true 时按最新笔记卡片重建 */
  loadXhsWorkbench: (topicId: string, opts?: { force?: boolean }) => XhsWorkbench | null
  /** QA-R3-02：「重新装载」—— 用最新笔记卡片重建工作台卡组（保留左栏文案与合规状态） */
  reloadXhsWorkbench: (topicId: string) => XhsWorkbench | null
  /** 保存工作台（写 xhs_workbench_v1 并同步内存镜像） */
  saveXhsWorkbench: (wb: XhsWorkbench) => void
  /** FR-76：卡片级编辑（浅合并，文案 / 图片分字段） */
  updateWorkbenchCard: (topicId: string, cardId: string, patch: Partial<WorkbenchCard>) => void
  /** FR-76：新增 / 复制 / 删除 / 排序 */
  addWorkbenchCard: (topicId: string, kind?: XhsCardKind) => string | null
  duplicateWorkbenchCard: (topicId: string, cardId: string) => void
  deleteWorkbenchCard: (topicId: string, cardId: string) => void
  reorderWorkbenchCards: (topicId: string, orderedIds: string[]) => void
  /** FR-75：左栏文案（标题 / 正文 / 话题 / 状态） */
  updateWorkbenchCopy: (
    topicId: string,
    patch: Partial<Pick<XhsWorkbench, 'title' | 'body' | 'tags' | 'complianceStatus' | 'factStatus' | 'aiLabelConfirmed'>>,
  ) => void
  /** FR-77：三来源替换配图（命中优先 AI 素材，未命中调引擎兜底）+ 规格质检 + 历史留痕 */
  replaceCardAsset: (topicId: string, cardId: string, asset?: ResolvedAsset, mode?: 'auto' | 'svg') => Promise<boolean>
  /** FR-77：一键回退上一张素材 */
  rollbackCardAsset: (topicId: string, cardId: string) => boolean
  /** FR-73：写入 LLM 配置元数据（不含 key） */
  setLlmMeta: (status: EngineStatus) => void
  /** FR-81：加载素材清单（权威源 public/generated/manifest.json） */
  loadAssetManifest: (force?: boolean) => Promise<AssetManifest>
  /** FR-81：禁用 / 启用素材（只写 enabled 覆盖，文件仍是权威源） */
  toggleAssetEnabled: (id: string, enabled: boolean) => void
}

/* ------------------------------------------------------------------ *
 * 小红书工作台构建（QA-R3-02 / QA-R3-03）
 * ------------------------------------------------------------------ */

/**
 * 由「最新笔记卡片」构建工作台（装载 / 重新装载共用一处，避免两套口径漂移）：
 * - 已有笔记 → 卡片直接取 `article.xhs.cards`；没有图集时按正文分页；
 * - 无笔记（只有选题）→ 按选题角度生成初始计划并补齐占位卡（FR-75 ② 5~18 张）；
 * - 已有工作台时保留左栏文案（title/body/tags）与合规/一致状态，不覆盖用户改动。
 */
function buildWorkbenchFromTopic(state: AppState, topicId: string): XhsWorkbench | null {
  const existing = xhsWorkbenchService.load(topicId)
  const article = state.articles.find((a) => a.topicId === topicId && a.platform === 'xhs')
  const topic = state.topics.find((t) => t.id === topicId)
  if (!article && !topic) return null

  const fallbackBlocks: Block[] = [
    { id: `bk_wb_${topicId}_0`, type: 'paragraph', text: topic?.angle ?? topic?.title ?? '' },
    { id: `bk_wb_${topicId}_1`, type: 'paragraph', text: topic?.snippet ?? topic?.basisTitle ?? '' },
  ]
  const baseBlocks = article?.blocks?.length ? article.blocks : fallbackBlocks
  const baseTitle = article?.title ?? topic?.title ?? '未命名小红书笔记'
  const coverTitle = article?.xhs?.coverTitle ?? baseTitle
  const articleCards = article?.xhs?.cards?.length ? article.xhs.cards : []
  const planned = articleCards.length
    ? articleCards
    : planCardsFromBlocks(baseTitle, coverTitle, baseBlocks, article?.xhs?.layout ?? 'knowledge')
  // 卡片不足 FR-75 ② 下限（无笔记 / 正文太短 / 历史种子只有 2~3 张）时补齐占位卡
  const cards = xhsWorkbenchService.padPlaceholderCards(planned, baseTitle)

  const wb = createWorkbench({
    topicId,
    title: existing?.title ?? Array.from(baseTitle).slice(0, 20).join(''),
    body: existing?.body ?? (article ? xhsBodyText(article.blocks) : topic?.angle ?? ''),
    tags: existing?.tags ?? (article?.xhs?.tags ?? (topic?.category ? [topic.category] : [])),
    cards,
    complianceStatus: existing?.complianceStatus,
    factStatus: existing?.factStatus,
    aiLabelConfirmed: existing?.aiLabelConfirmed ?? article?.aiLabel === true,
  })
  xhsWorkbenchService.save(wb)
  return wb
}

/** QA-DIR-01：生成结束后的队列收尾 —— 生成期间被 busy 拦下的方向在此自动续跑 */
function drainQueuedDirection(get: () => AppState, set: (partial: Partial<AppState>) => void): void {
  const queued = get().queuedDirection
  if (!queued) return
  set({ queuedDirection: null })
  if (hasTodayDirectionPool(queued, readDirectionPools())) return
  void get().ensureDirectionTopicsOnEnter(queued)
}

/* ------------------------------------------------------------------ *
 * Store 实现
 * ------------------------------------------------------------------ */
const seed = buildSeedData()

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      // ---------- 初始数据（种子） ----------
      articles: seed.articles,
      topics: seed.topics,
      references: seed.references,
      publishRecords: seed.publishRecords,
      metrics: seed.metrics,
      recordLogs: seed.recordLogs,
      recycleBin: [],
      complianceWords: seed.complianceWords,
      platformRules: seed.platformRules,
      styles: STYLE_THEMES,
      images: seed.images,
      brand: seed.brand,
      defaultStyleId: seed.defaultStyleId ?? DEFAULT_STYLE_ID,
      role: 'ADMIN',
      aiLabelEnabled: seed.aiLabelEnabled,
      aiLabelTemplate: seed.aiLabelTemplate,
      topicRotation: seed.topicRotation,
      // AI 内容能力补齐：6 个命名空间先初始化（幂等），再读内存镜像
      dailyPool: (() => {
        initNamespaces()
        return readDailyPool()
      })(),
      directionPools: readDirectionPools(),
      qualityReports: getNamespaced<Record<string, QualityReport>>('qualityReports', {}),
      xhsWorkbench: getNamespaced<Record<string, XhsWorkbench>>('xhsWorkbench', {}),
      assetManifest: { schemaVersion: 1, generatedAt: '', entries: [] },
      llmConfig: readLlmConfig(),
      toast: null,
      busy: null,
      busyDirection: null,
      queuedDirection: null,
      topicRun: null,

      notify: (text, kind = 'info') => set({ toast: { id: uid('ts'), text, kind } }),
      clearToast: () => set({ toast: null }),

      /* ================= 选题 ================= */
      generateTopics: () => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，仅可浏览', 'warn')
          return []
        }
        const usedTitles = new Set(state.topics.filter((t) => t.status !== 'ignored').map((t) => t.title))
        const picks: Topic[] = []
        let cursor = state.topicRotation
        let scanned = 0
        while (picks.length < 3 && scanned < TOPIC_TEMPLATES.length) {
          const tpl = TOPIC_TEMPLATES[cursor % TOPIC_TEMPLATES.length]
          cursor += 1
          scanned += 1
          if (usedTitles.has(tpl.title)) continue
          picks.push({
            id: uid('tp'),
            title: tpl.title,
            angle: tpl.angle,
            score: tpl.baseScore,
            reasons: tpl.reasons,
            platformFit: tpl.platformFit,
            status: 'pending',
            date: today(),
            source: tpl.source,
            category: tpl.category,
          })
        }
        if (picks.length === 0) {
          state.notify('选题模板池已用完，请清理已忽略/已采纳选题后再生成', 'warn')
          return []
        }
        set({
          topics: [...picks, ...state.topics],
          topicRotation: cursor % TOPIC_TEMPLATES.length,
          recordLogs: [
            makeLog('选题', `生成今日 ${picks.length} 条选题推荐：${picks.map((p) => p.category).join(' / ')}`, '已完成', operatorOf(state.role)),
            ...state.recordLogs,
          ],
        })
        state.notify(`已生成 ${picks.length} 条今日选题推荐`, 'success')
        return picks
      },

      ensureTodayTopics: () => {
        const state = get()
        if (!canWrite(state.role)) return
        const pendingToday = state.topics.filter((t) => t.status === 'pending' && t.date === today())
        if (pendingToday.length >= 3) return
        state.generateTopics()
      },

      /** 联网检索 → 今日 3 条选题（引擎不可用/失败时回退模板池，并明确告知用户） */
      generateDailyTopics: async (opts) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，仅可浏览', 'warn')
          return []
        }
        if (state.busy) {
          state.notify('已有生成任务进行中，请稍候', 'warn')
          return []
        }
        const platform = opts?.platform ?? 'all'
        set({ busy: 'topics' })
        try {
          // 当日已有的联网选题标题作为去重依据（避免同一天重复推送）
          const exclude = state.topics
            .filter((t) => t.date === today() && t.status !== 'ignored' && t.sourceUrl)
            .map((t) => t.title)
          const res = await contentEngine.topics({ platform, date: today(), count: 3, focus: opts?.focus, exclude })
          const engine: GenEngine = res.engine === 'llm' ? 'llm' : 'rule'
          const picks: Topic[] = res.topics.map((t) => ({
            id: uid('tp'),
            title: t.title,
            angle: t.angle,
            score: t.score,
            reasons: t.reasons.slice(0, 3),
            platformFit: t.platformFit,
            status: 'pending',
            date: today(),
            source: t.sourceLabel || `联网检索 · ${res.provider}`,
            category: t.category,
            sourceUrl: t.sourceUrl,
            snippet: t.snippet,
            engine,
            basisTitle: t.basisTitle,
          }))
          const latest = get()
          set({
            topics: [...picks, ...latest.topics],
            busy: null,
            topicRotation: latest.topicRotation,
            recordLogs: [
              makeLog(
                '选题',
                `联网生成今日 ${picks.length} 条选题（${GEN_LABEL[engine]}${res.model ? ' · ' + res.model : ''}；检索：${res.provider}；${res.queries.length} 组关键词）`,
                '已完成',
                operatorOf(latest.role),
              ),
              ...latest.recordLogs,
            ],
          })
          latest.notify(`已联网生成 ${picks.length} 条今日选题（${GEN_LABEL[engine]}）`, 'success')
          return picks
        } catch (err) {
          const msg = (err as Error).message || '未知错误'
          set({ busy: null })
          const fallback = get().generateTopics()
          get().notify(
            `联网生成失败：${msg}${fallback.length ? '；已回退本地模板池生成' : ''}`,
            'warn',
          )
          return fallback
        }
      },

      adoptTopic: async (topicId, opts) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法采纳选题', 'warn')
          return null
        }
        const topic = state.topics.find((t) => t.id === topicId)
        if (!topic) return null
        // FR-71②（QA 观察项 3）：**联网生成的选题**（带 engine 标记）若无 sourceUrl，
        // store 层一律拦截不建稿；既有「模板池」种子选题（无 engine）沿用原链路（离线兜底，非联网产物）。
        if (!topic.sourceUrl && topic.engine) {
          state.notify('该选题来源待补：无来源选题禁用写稿（FR-71 ②），请先换一批带来源的选题', 'warn')
          return null
        }
        const autoWrite = opts?.autoWrite !== false
        if (autoWrite && state.busy) {
          state.notify('已有生成任务进行中，请稍候', 'warn')
          return null
        }
        const platform: Platform = opts?.platform ?? topic.platformFit[0] ?? 'wechat'
        const rawTitle = topic.title
        const title = platform === 'xhs' && rawTitle.length > 20 ? rawTitle.slice(0, 20) : rawTitle
        const prevStatus = topic.status
        const article: Article = {
          id: uid('ar'),
          title,
          platform,
          topicId: topic.id,
          // 不写任何占位正文 / 提纲句：正文一律由大模型围绕选题直接撰写（见下方 autoWriteArticle）。
          // 若大模型未配置或撰写失败，整条草稿会被撤销（回滚），不会留下空壳草稿。
          blocks: [],
          styleId: state.defaultStyleId,
          status: 'DRAFT',
          facts: [],
          returnCount: 0,
          aiLabel: state.aiLabelEnabled,
          xhs:
            platform === 'xhs'
              ? { tags: [topic.category], coverTitle: title, layout: 'knowledge', cards: [], engine: topic.engine }
              : undefined,
          generation: topic.sourceUrl
            ? {
                engine: topic.engine ?? 'rule',
                searchProvider: 'web',
                generatedAt: now(),
                sources: [{ title: topic.basisTitle ?? topic.title, url: topic.sourceUrl, site: (topic.source ?? '').replace(/^联网检索 · /, ''), snippet: topic.snippet }],
              }
            : undefined,
          createdAt: now(),
          updatedAt: now(),
        }
        article.fingerprint = fingerprintArticle(article)

        set({
          articles: [article, ...state.articles],
          // 自动撰写时先不改选题状态：写成功才置为「已采纳」，失败则保持原状态
          topics: state.topics.map((t) => (t.id === topicId && !autoWrite ? { ...t, status: 'adopted' } : t)),
          recordLogs: [
            makeLog('文章', `采纳选题：${title}`, '已完成', operatorOf(state.role)),
            ...state.recordLogs,
          ],
        })

        if (!autoWrite) {
          return article
        }

        // 大模型直接围绕选题撰写专业文章（自由行文、不限定结构/字数）；失败则回滚，不留占位稿
        const res = await get().autoWriteArticle(article.id)
        if (!res.ok) {
          const cur = get()
          set({
            articles: cur.articles.filter((a) => a.id !== article.id),
            topics: cur.topics.map((t) => (t.id === topicId ? { ...t, status: prevStatus } : t)),
            recordLogs: [
              makeLog('文章', `选题写稿失败，已撤销草稿：${title}（${res.message || '未知原因'}）`, '失败', operatorOf(cur.role)),
              ...cur.recordLogs,
            ],
          })
          return null
        }
        const cur = get()
        set({
          topics: cur.topics.map((t) => (t.id === topicId ? { ...t, status: 'adopted' } : t)),
        })
        return cur.articles.find((a) => a.id === article.id) ?? null
      },

      ignoreTopic: (topicId) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法操作', 'warn')
          return
        }
        const topic = state.topics.find((t) => t.id === topicId)
        if (!topic) return
        set({
          topics: state.topics.map((t) => (t.id === topicId ? { ...t, status: 'ignored' } : t)),
          recordLogs: [
            makeLog('选题', `忽略选题：${topic.title}`, '已忽略', operatorOf(state.role)),
            ...state.recordLogs,
          ],
        })
        state.notify('已忽略该选题', 'info')
      },

      resetTopicStatus: (topicId) => {
        const state = get()
        if (!canWrite(state.role)) return
        set({ topics: state.topics.map((t) => (t.id === topicId ? { ...t, status: 'pending' } : t)) })
      },

      deleteTopic: (topicId) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法删除', 'warn')
          return
        }
        const topic = state.topics.find((t) => t.id === topicId)
        if (!topic) return
        set({
          topics: state.topics.filter((t) => t.id !== topicId),
          recycleBin: [
            { id: uid('rc'), deletedAt: now(), payload: makeLog('选题', `删除选题：${topic.title}`, '已删除', operatorOf(state.role)) },
            ...state.recycleBin,
          ],
        })
        state.notify('选题已删除', 'success')
      },

      addTopicFromReference: (ref) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法创建选题', 'warn')
          return null
        }
        const topic: Topic = {
          id: uid('tp'),
          title: `二创参考：${ref.angleSuggest.slice(0, 26)}`,
          angle: ref.angleSuggest,
          score: ref.score,
          reasons: [
            `参考爆款分 ${ref.score}，来自${ref.platform === 'wechat' ? '公众号' : '小红书'}样本`,
            ref.summary,
            `原数据可信度：${ref.credibility}（仅参考角度与结构，不得照搬原文）`,
          ].map((r) => (r.length > 60 ? `${r.slice(0, 60)}…` : r)),
          platformFit: [ref.platform, ref.platform === 'wechat' ? 'xhs' : 'wechat'],
          status: 'pending',
          date: today(),
          source: `参考情报 · ${ref.platform === 'wechat' ? '公众号' : '小红书'}`,
          category: ref.tags[0] ?? '二创参考',
        }
        set({
          topics: [topic, ...state.topics],
          recordLogs: [
            makeLog('选题', `从参考情报生成选题：${topic.title}`, '已完成', operatorOf(state.role)),
            ...state.recordLogs,
          ],
        })
        state.notify('已生成选题并导入选题池（待采纳）', 'success')
        return topic
      },

      /* ================= 文章 ================= */
      createArticle: (input) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法创建文章', 'warn')
          return null
        }
        const platform: Platform = input?.platform === 'xhs' ? 'xhs' : 'wechat'
        const title = (input?.title ?? '未命名文章').trim() || '未命名文章'
        // 字段白名单：只取业务字段，status / returnCount / compliance / fingerprint 一律由系统决定
        const article: Article = {
          id: uid('ar'),
          title,
          platform,
          blocks: input?.blocks ?? [{ id: uid('bk'), type: 'paragraph', text: '' }],
          styleId: input?.styleId ?? state.defaultStyleId,
          styleOverrides: undefined,
          status: 'DRAFT',
          facts: input?.facts ?? [],
          returnCount: 0,
          aiLabel: input?.aiLabel ?? state.aiLabelEnabled,
          aiLabelText: undefined,
          xhs: platform === 'xhs' ? { tags: [], coverTitle: title.slice(0, 12), layout: 'knowledge', cards: [], ...(input?.xhs ?? {}) } : input?.xhs,
          topicId: input?.topicId,
          compliance: undefined,
          shareToken: undefined,
          createdAt: now(),
          updatedAt: now(),
        }
        article.fingerprint = fingerprintArticle(article)
        set({
          articles: [article, ...state.articles],
          recordLogs: [
            makeLog('文章', `创建文章：${article.title}`, '已完成', operatorOf(state.role)),
            ...state.recordLogs,
          ],
        })
        return article
      },

      updateArticle: (id, patch) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，编辑已禁用', 'warn')
          return
        }
        // 只允许内容字段进入（类型层面已禁止 status；运行时再兜一层）
        const safePatch: ArticlePatch = {
          title: patch.title,
          blocks: patch.blocks,
          platform: patch.platform,
          xhs: patch.xhs,
          aiLabel: patch.aiLabel,
          aiLabelText: patch.aiLabelText,
          styleId: patch.styleId,
          styleOverrides: patch.styleOverrides,
          topicId: patch.topicId,
          generation: patch.generation,
        }
        Object.keys(safePatch).forEach((key) => {
          if ((safePatch as Record<string, unknown>)[key] === undefined) {
            delete (safePatch as Record<string, unknown>)[key]
          }
        })
        commitArticleMutation(get, set, id, safePatch)
      },

      updateBlocks: (id, blocks) => {
        if (!canWrite(get().role)) {
          get().notify('当前为「查看者」角色，编辑已禁用', 'warn')
          return
        }
        commitArticleMutation(get, set, id, { blocks })
      },

      resetArticle: (id) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法重置文章', 'warn')
          return false
        }
        const cur = state.articles.find((a) => a.id === id)
        if (!cur) return false
        // 清空正文（仅留一个空段落）、事实清单、生成信息；结构性变更会经统一入口清掉合规 / 质量留痕并回退 DRAFT
        const patch: ArticleMutationPatch = {
          blocks: [{ id: uid('bk'), type: 'paragraph', text: '' }],
          facts: [],
          generation: undefined,
          ...(cur.xhs ? { xhs: { ...cur.xhs, cards: [] } } : {}),
        }
        const ok = commitArticleMutation(get, set, id, patch)
        if (!ok) return false
        const latest = get()
        set({
          recordLogs: [
            makeLog('文章', `重置文章：${cur.title}（已清空正文、事实与核查结果，回到空白草稿）`, '已完成', operatorOf(latest.role)),
            ...latest.recordLogs,
          ],
        })
        get().notify('已重置为空白草稿：正文、事实与核查结果已清空', 'success')
        return true
      },

      deleteArticle: (id) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法删除', 'warn')
          return
        }
        const article = state.articles.find((a) => a.id === id)
        if (!article) return
        // 文章删除后不留悬挂的待排期记录，质量报告缓存同生共死
        const qualityReports = withoutKey(state.qualityReports, id)
        if (qualityReports !== state.qualityReports) setNamespaced('qualityReports', qualityReports)
        set({
          articles: state.articles.filter((a) => a.id !== id),
          publishRecords: cancelScheduled(state.publishRecords, id),
          qualityReports,
          recycleBin: [
            {
              id: uid('rc'),
              deletedAt: now(),
              payload: makeLog('文章', `删除文章：${article.title}`, '已删除', operatorOf(state.role)),
              // 文章快照：可在「记录管理 · 回收站」还原（恢复后回到删除时的状态）
              articles: [article],
            },
            ...state.recycleBin,
          ],
        })
        state.notify('文章已删除（回收站可还原）', 'success')
      },

      deleteArticles: (ids) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法删除', 'warn')
          return 0
        }
        const idSet = new Set(ids)
        const targets = state.articles.filter((a) => idSet.has(a.id))
        if (targets.length === 0) return 0
        const targetIds = new Set(targets.map((a) => a.id))
        const qualityReports = withoutKeys(state.qualityReports, targetIds)
        if (qualityReports !== state.qualityReports) setNamespaced('qualityReports', qualityReports)
        const recycleItems: RecycleItem[] = targets.map((article) => ({
          id: uid('rc'),
          deletedAt: now(),
          payload: makeLog('文章', `删除文章：${article.title}`, '已删除', operatorOf(state.role)),
          articles: [article],
        }))
        set({
          articles: state.articles.filter((a) => !idSet.has(a.id)),
          publishRecords: targets.reduce((recs, a) => cancelScheduled(recs, a.id), state.publishRecords),
          qualityReports,
          recycleBin: [...recycleItems, ...state.recycleBin],
        })
        state.notify(`已删除 ${targets.length} 篇文章（回收站可还原）`, 'success')
        return targets.length
      },

      clearAllArticles: () => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法清空文章', 'warn')
          return 0
        }
        const count = state.articles.length
        if (count === 0) {
          state.notify('当前没有可清空的文章', 'info')
          return 0
        }
        // 流水标题摘要：最多列 3 篇，超出以「等」收尾，避免流水过长
        const previews = state.articles.slice(0, 3).map((a) => a.title || '未命名文章')
        const titleSummary = `${previews.join('、')}${count > previews.length ? ' 等' : ''}`
        const removedIds = new Set(state.articles.map((a) => a.id))
        const qualityReports = withoutKeys(state.qualityReports, removedIds)
        if (qualityReports !== state.qualityReports) setNamespaced('qualityReports', qualityReports)
        set({
          articles: [],
          publishRecords: cancelScheduledMany(state.publishRecords, removedIds),
          qualityReports,
          recycleBin: [
            {
              id: uid('rc'),
              deletedAt: now(),
              payload: makeLog('文章', `清空全部文章：${count} 篇（${titleSummary}）`, '已清空', operatorOf(state.role)),
              // 整批文章快照：回收站可一键还原
              articles: [...state.articles],
            },
            ...state.recycleBin,
          ],
        })
        state.notify(`已清空全部 ${count} 篇文章`, 'success')
        return count
      },

      setArticleStyle: (id, styleId) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法切换风格', 'warn')
          return
        }
        const exists = state.styles.some((s) => s.id === styleId)
        if (!exists) return
        set({
          articles: state.articles.map((a) => (a.id === id ? { ...a, styleId, updatedAt: now() } : a)),
        })
      },

      updateXhs: (id, patch) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法编辑', 'warn')
          return
        }
        const current = state.articles.find((a) => a.id === id)
        if (!current) return
        const base: XhsNote = current.xhs ?? { tags: [], coverTitle: current.title, layout: 'knowledge', cards: [] }
        const nextXhs: XhsNote = {
          tags: patch.tags ?? base.tags,
          coverTitle: patch.coverTitle ?? base.coverTitle,
          layout: patch.layout ?? base.layout,
          cards: patch.cards ?? base.cards,
          engine: patch.engine ?? base.engine,
          generatedAt: patch.generatedAt ?? base.generatedAt,
        }
        get().updateArticle(id, { xhs: nextXhs })
      },

      revertToDraft: (id) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法操作', 'warn')
          return
        }
        const article = state.articles.find((a) => a.id === id)
        if (!article || article.status === 'DRAFT') return
        const counted = isReviewLocked(article.status)
        set({
          articles: state.articles.map((a) =>
            a.id === id
              ? {
                  ...a,
                  status: 'DRAFT',
                  compliance: undefined,
                  fingerprint: undefined,
                  returnCount: counted ? Math.min(MAX_RETURN, article.returnCount + 1) : article.returnCount,
                  updatedAt: now(),
                }
              : a,
          ),
          publishRecords: cancelScheduled(state.publishRecords, id),
          toast: {
            id: uid('ts'),
            text: counted ? '已转为草稿，并记一次退回（需重新核查）' : '已转为草稿（需重新核查）',
            kind: 'warn',
          },
        })
      },

      /* ================= 联网内容引擎：自动写稿 / 小红书工坊 ================= */
      autoWriteArticle: async (articleId) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法自动写稿', 'warn')
          return { ok: false, message: '只读角色' }
        }
        const article = state.articles.find((a) => a.id === articleId)
        if (!article) return { ok: false, message: '文章不存在' }
        if (state.busy) {
          state.notify('已有生成任务进行中，请稍候', 'warn')
          return { ok: false, message: '任务进行中' }
        }
        const topic = state.topics.find((t) => t.id === article.topicId)
        const sources: WebSource[] = []
        if (topic?.sourceUrl) {
          sources.push({
            title: topic.basisTitle ?? topic.title,
            url: topic.sourceUrl,
            site: (topic.source ?? '').replace(/^联网检索 · /, ''),
            snippet: topic.snippet,
          })
        } else if (article.generation?.sources?.length) {
          sources.push(...article.generation.sources)
        }
        set({ busy: `write:${articleId}` })
        try {
          const res = await contentEngine.article({
            topic: { title: topic?.title ?? article.title, angle: topic?.angle, category: topic?.category },
            platform: article.platform,
            sources: sources.length ? sources : undefined,
            query: article.title || topic?.title,
          })
          const cur = get()
          const latest = cur.articles.find((a) => a.id === articleId)
          if (!latest) return { ok: false, message: '文章已被删除' }
          const gen = res.article
          const blocks: Block[] = gen.blocks.map((b) => ({
            id: uid('bk'),
            type: b.type,
            ...(b.text !== undefined ? { text: b.text } : {}),
            ...(b.items ? { items: b.items } : {}),
          }))
          // 机器生成的事实一律先记为「未核实」：必须由人工在事实核查面板逐条确认来源后才能过门禁
          const facts: FactItem[] = (gen.facts ?? []).map((f, i) => ({
            id: uid('ft'),
            claim: f.claim,
            sourceName: f.sourceName,
            sourceUrl: f.sourceUrl,
            status: 'unverified' as const,
            anchor: f.anchor || `[src:${i + 1}]`,
          }))
          const meta: GenerationMeta = {
            engine: res.engine,
            model: res.model,
            searchProvider: res.provider,
            query: topic?.title ?? latest.title,
            generatedAt: now(),
            sources: res.sources.map((s) => ({ title: s.title, url: s.url, site: s.site, snippet: s.snippet, date: s.date })),
          }
          const patch: ArticleMutationPatch = { blocks, facts, generation: meta }
          if (gen.title) {
            patch.title = latest.platform === 'xhs' ? Array.from(gen.title).slice(0, 20).join('') : gen.title.slice(0, 64)
          }
          if (latest.platform === 'xhs' && gen.xhs) {
            const layout: XhsCardLayout = (gen.xhs.layout as XhsCardLayout) || 'knowledge'
            patch.xhs = {
              tags: gen.xhs.tags.slice(0, 10).map((t) => t.replace(/^#/, '')),
              coverTitle: gen.xhs.coverTitle || patch.title || latest.title,
              layout,
              cards: materializeCards(gen.xhs.cards as GeneratedCardInput[], layout),
              engine: res.engine,
              generatedAt: now(),
            }
          }
          const applied = applyArticleMutation(cur, articleId, patch)
          if (!applied) return { ok: false, message: '文章不存在' }
          set({
            articles: applied.articles,
            publishRecords: applied.publishRecords,
            busy: null,
            recordLogs: [
              makeLog(
                '文章',
                `自动撰写${latest.platform === 'wechat' ? '公众号文章' : '小红书笔记'}：${patch.title ?? latest.title}（${GEN_LABEL[res.engine] ?? res.engine}${res.model ? ' · ' + res.model : ''}；事实 ${facts.length} 条待核实）`,
                '已完成',
                operatorOf(cur.role),
              ),
              ...cur.recordLogs,
            ],
          })
          const warn = res.warning ? `（${res.warning}）` : ''
          // FR-72 ②：生成后自动质量评估（四口径机检；不达标立即置 DRAFT_QUALITY_FAIL 并列原因）
          const report = get().evaluateQuality(articleId)
          const qualityNote = report && !report.passed && latest.platform === 'wechat'
            ? `；质量门禁未通过 ${report.failures.length} 项，已置「质量未达标」待修改或人工确认`
            : ''
          get().notify(
            `已生成${latest.platform === 'wechat' ? '全文' : '笔记'}${facts.length ? `，${facts.length} 条论断待事实核查确认` : ''}${warn}${qualityNote}`,
            res.warning || qualityNote ? 'warn' : 'success',
          )
          return { ok: true, message: res.warning ?? '', engine: res.engine }
        } catch (err) {
          // 明确报错、不改动现有文章内容（未配置大模型 / 大模型写稿失败均不会返回模板稿）
          set({ busy: null })
          const msg = (err as Error).message || '未知错误'
          get().notify(`AI 写稿失败：${msg}`, 'error')
          return { ok: false, message: msg }
        }
      },

      generateXhsNote: async (articleId) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法生成笔记', 'warn')
          return false
        }
        const article = state.articles.find((a) => a.id === articleId)
        if (!article) return false
        if (article.platform !== 'xhs') {
          state.notify('请先把文章切换为「小红书版」，再生成笔记拆解', 'warn')
          return false
        }
        if (state.busy) {
          state.notify('已有生成任务进行中，请稍候', 'warn')
          return false
        }
        const lines: string[] = []
        article.blocks.forEach((b) => {
          if (b.type === 'list') (b.items ?? []).forEach((it) => it.trim() && lines.push(`· ${it.trim()}`))
          else if (b.text?.trim()) lines.push(b.text.trim())
        })
        set({ busy: `xhs:${articleId}` })
        try {
          const res = await contentEngine.xhs({
            title: article.title,
            lines,
            facts: article.facts.map((f) => ({ claim: f.claim, sourceName: f.sourceName, sourceUrl: f.sourceUrl })),
            links: article.generation?.sources,
            layout: article.xhs?.layout ?? 'knowledge',
          })
          const cur = get()
          const latest = cur.articles.find((a) => a.id === articleId)
          if (!latest) return false
          const note = res.note
          const layout = (latest.xhs?.layout ?? 'knowledge') as XhsCardLayout
          const patch: ArticleMutationPatch = {
            title: Array.from(note.title).slice(0, 20).join(''),
            blocks: linesToBlocks(note.body.split('\n')),
            xhs: {
              tags: note.tags.slice(0, 10).map((t) => t.replace(/^#/, '')),
              coverTitle: note.coverTitle,
              layout,
              cards: materializeCards(note.cards as GeneratedCardInput[], layout),
              engine: res.engine,
              generatedAt: now(),
            },
          }
          const applied = applyArticleMutation(cur, articleId, patch)
          if (!applied) return false
          set({
            articles: applied.articles,
            publishRecords: applied.publishRecords,
            busy: null,
            recordLogs: [
              makeLog(
                '文章',
                `拆解小红书笔记：${patch.title}（${GEN_LABEL[res.engine]}；${note.cards.length} 张卡片）`,
                '已完成',
                operatorOf(cur.role),
              ),
              ...cur.recordLogs,
            ],
          })
          get().notify(`已生成小红书笔记：${note.cards.length} 张图集卡片${res.warning ? `（${res.warning}）` : ''}`, res.warning ? 'warn' : 'success')
          return true
        } catch (err) {
          set({ busy: null })
          get().notify(`生成笔记失败：${(err as Error).message || '未知错误'}`, 'error')
          return false
        }
      },

      planXhsCards: (articleId) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法编辑图集', 'warn')
          return
        }
        const article = state.articles.find((a) => a.id === articleId)
        if (!article) return
        const layout = article.xhs?.layout ?? 'knowledge'
        const cards = planCardsFromBlocks(article.title, article.xhs?.coverTitle ?? article.title, article.blocks, layout)
        get().updateXhs(articleId, { cards, layout })
        state.notify(`已按正文重建 ${cards.length} 张图集卡片`, 'success')
      },

      updateXhsCard: (articleId, cardId, patch) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法编辑卡片', 'warn')
          return
        }
        const article = state.articles.find((a) => a.id === articleId)
        if (!article?.xhs?.cards) return
        const cards = article.xhs.cards.map((card) => {
          if (card.id !== cardId) return card
          const merged: XhsCardPlan = { ...card, ...patch, id: card.id, updatedAt: now() }
          // 标题 / 场景 / 配色变化时自动重写 prompt（用户显式传入 imagePrompt 时不覆盖）
          if (
            patch.imagePrompt === undefined &&
            (patch.scene !== undefined || patch.palette !== undefined || (patch.title !== undefined && patch.title !== card.title))
          ) {
            merged.imagePrompt = buildImagePrompt({ scene: merged.scene, palette: merged.palette, title: merged.title, kind: merged.kind, layout: merged.layout })
          }
          return merged
        })
        get().updateXhs(articleId, { cards })
      },

      addXhsCard: (articleId, kind = 'content') => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法新增卡片', 'warn')
          return null
        }
        const article = state.articles.find((a) => a.id === articleId)
        if (!article) return null
        const existing = article.xhs?.cards ?? []
        if (existing.length >= 18) {
          state.notify('图集已达上限 18 张，请先删除不用的卡片', 'error')
          return null
        }
        const layout = article.xhs?.layout ?? 'knowledge'
        const card = createCard(
          kind,
          {
            title: kind === 'cover' ? article.xhs?.coverTitle ?? article.title : '新卡片标题',
            lines: kind === 'scene' ? ['在这里写场景卡的说明'] : ['要点一', '要点二'],
            scene: defaultSceneFor(kind, existing.length),
            palette: defaultPalette(existing.length),
            layout,
          },
          layout,
          existing.length,
        )
        get().updateXhs(articleId, { cards: [...existing, card] })
        get().notify('已新增图集卡片', 'success')
        return card.id
      },

      removeXhsCard: (articleId, cardId) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法删除卡片', 'warn')
          return
        }
        const article = state.articles.find((a) => a.id === articleId)
        if (!article?.xhs?.cards) return
        get().updateXhs(articleId, { cards: article.xhs.cards.filter((c) => c.id !== cardId) })
      },

      moveXhsCard: (articleId, cardId, dir) => {
        const state = get()
        if (!canWrite(state.role)) return
        const article = state.articles.find((a) => a.id === articleId)
        const cards = article?.xhs?.cards
        if (!cards) return
        const idx = cards.findIndex((c) => c.id === cardId)
        const target = idx + dir
        if (idx < 0 || target < 0 || target >= cards.length) return
        const next = [...cards]
        ;[next[idx], next[target]] = [next[target], next[idx]]
        get().updateXhs(articleId, { cards: next })
      },

      reorderXhsCards: (articleId, orderedIds) => {
        const state = get()
        if (!canWrite(state.role)) return
        const article = state.articles.find((a) => a.id === articleId)
        const cards = article?.xhs?.cards
        if (!cards || cards.length < 2) return
        const byId = new Map(cards.map((c) => [c.id, c]))
        const ordered = orderedIds
          .map((id) => byId.get(id))
          .filter((c): c is NonNullable<typeof c> => Boolean(c))
        if (ordered.length !== cards.length) return
        const changed = ordered.some((c, i) => c.id !== cards[i].id)
        if (changed) get().updateXhs(articleId, { cards: ordered })
      },

      setXhsCardCover: (articleId, cardId) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法调整卡片', 'warn')
          return
        }
        const article = state.articles.find((a) => a.id === articleId)
        const cards = article?.xhs?.cards
        if (!cards) return
        const idx = cards.findIndex((c) => c.id === cardId)
        if (idx <= 0) return
        const next = [cards[idx], ...cards.filter((_, i) => i !== idx)]
        get().updateXhs(articleId, { cards: next })
        state.notify('已设为封面（移到第 1 张）', 'success')
      },

      generateXhsCardImage: async (articleId, cardId) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法生成配图', 'warn')
          return false
        }
        if (state.busy) {
          state.notify('已有生成任务进行中，请稍候', 'warn')
          return false
        }
        const article = state.articles.find((a) => a.id === articleId)
        const card = article?.xhs?.cards?.find((c) => c.id === cardId)
        if (!article || !card) return false
        const idx = article.xhs!.cards!.findIndex((c) => c.id === cardId)
        set({ busy: `img:${articleId}:${cardId}` })
        // 先把卡片标记为生成中（不改变文本指纹，不会触发状态回退）
        get().updateXhsCard(articleId, cardId, { imageStatus: 'generating', imageError: undefined })
        try {
          const res = await contentEngine.image({
            prompt: card.imagePrompt,
            kind: card.kind,
            scene: card.scene,
            palette: card.palette,
            title: card.title,
            lines: card.lines,
            badge: String(idx + 1).padStart(2, '0'),
          })
          const cur = get()
          const latest = cur.articles.find((a) => a.id === articleId)
          const latestCards = latest?.xhs?.cards ?? []
          if (!latestCards.some((c) => c.id === cardId)) {
            set({ busy: null })
            return false
          }
          get().updateXhs(articleId, {
            cards: latestCards.map((c) =>
              c.id === cardId
                ? { ...c, imageUrl: res.url, imageModel: res.model, imageProvider: res.provider, imageStatus: 'ready' as const, imageError: undefined, updatedAt: now() }
                : c,
            ),
          })
          // 同步进素材中心「配图库」（按 URL 去重）
          const after = get()
          if (!after.images.some((i) => i.url === res.url)) {
            set({
              images: [
                { id: uid('img'), url: res.url, name: `${latest?.title ?? '小红书'} · 图 ${idx + 1}（${res.provider === 'design-svg' ? '设计模板' : res.model}）`, createdAt: now() },
                ...after.images,
              ],
            })
          }
          set({ busy: null })
          get().notify(
            `配图已生成（${res.provider === 'design-svg' ? '设计渲染器' : res.model}）${res.warning ? ` · ${res.warning}` : ''}`,
            res.warning ? 'warn' : 'success',
          )
          return true
        } catch (err) {
          set({ busy: null })
          const msg = (err as Error).message || '未知错误'
          get().updateXhsCard(articleId, cardId, { imageStatus: 'failed', imageError: msg })
          get().notify(`配图生成失败：${msg}`, 'error')
          return false
        }
      },

      generateXhsImages: async (articleId, onlyIdle = true) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法生成配图', 'warn')
          return 0
        }
        const cards = state.articles.find((a) => a.id === articleId)?.xhs?.cards ?? []
        const targets = cards.filter((c) => (onlyIdle ? !(c.imageStatus === 'ready' && c.imageUrl) : true)).map((c) => c.id)
        if (targets.length === 0) {
          state.notify('所有卡片都已有配图（可单张重新生成）', 'info')
          return 0
        }
        let ok = 0
        for (const id of targets) {
          // eslint-disable-next-line no-await-in-loop
          const done = await get().generateXhsCardImage(articleId, id)
          if (done) ok += 1
        }
        get().notify(`批量生成完成：成功 ${ok} / ${targets.length} 张`, ok === targets.length ? 'success' : 'warn')
        return ok
      },

      generateXhsFromTopic: async (topicId) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法生成内容', 'warn')
          return null
        }
        if (state.busy) {
          state.notify('已有生成任务进行中，请稍候', 'warn')
          return null
        }
        const topic = state.topics.find((t) => t.id === topicId)
        if (!topic) return null
        // FR-71②：无 sourceUrl（来源待补）的选题禁止写稿，避免无来源内容进入成稿
        if (!topic.sourceUrl) {
          state.notify('该选题来源待补：无来源选题禁用写稿（FR-71 ②）', 'warn')
          return null
        }
        // adoptTopic 内部已由大模型直接撰写（autoWrite 默认开启），失败则整条草稿回滚
        const article = await state.adoptTopic(topicId, { platform: 'xhs' })
        return article
      },

      /* ================= 事实核查 ================= */
      addFact: (articleId) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法编辑', 'warn')
          return
        }
        const article = state.articles.find((a) => a.id === articleId)
        if (!article) return
        const nextIndex = article.facts.length + 1
        const fact: FactItem = {
          id: uid('ft'),
          claim: '',
          sourceName: '',
          sourceUrl: '',
          status: 'unverified',
          anchor: `[src:${nextIndex}]`,
        }
        // 新增事实 = 事实结论失效 → 走统一的内容变更路径（facts 属于结构性字段）
        commitArticleMutation(get, set, articleId, { facts: [...article.facts, fact] })
      },

      updateFact: (articleId, factId, patch) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法编辑', 'warn')
          return
        }
        const article = state.articles.find((a) => a.id === articleId)
        if (!article) return
        // 修改论断内容 / 来源即视为原核实结论失效：未显式给出 status 时自动降为 unverified
        const touchedClaim =
          patch.claim !== undefined || patch.sourceName !== undefined || patch.sourceUrl !== undefined
        const nextFacts = article.facts.map((f) => {
          if (f.id !== factId) return f
          const merged = { ...f, ...patch }
          if (touchedClaim && patch.status === undefined) merged.status = 'unverified'
          return merged
        })
        // 事实状态/内容变更同样走统一失效路径（任一非 DRAFT 状态都会回退）
        commitArticleMutation(get, set, articleId, { facts: nextFacts })
      },

      removeFact: (articleId, factId) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法编辑', 'warn')
          return
        }
        const article = state.articles.find((a) => a.id === articleId)
        if (!article) return
        commitArticleMutation(get, set, articleId, { facts: article.facts.filter((f) => f.id !== factId) })
      },

      runFactCheck: (articleId) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法执行核查', 'warn')
          return { ok: false, message: '当前角色为只读' }
        }
        const article = state.articles.find((a) => a.id === articleId)
        if (!article) return { ok: false, message: '文章不存在' }
        const status = factsReady(article)
        if (!status.ok) {
          if (article.status !== 'DRAFT') {
            set({
              articles: state.articles.map((a) =>
                a.id === articleId ? { ...a, status: 'DRAFT', compliance: undefined, updatedAt: now() } : a,
              ),
              publishRecords: cancelScheduled(state.publishRecords, articleId),
            })
          }
          state.notify(`事实核查未通过：${status.message}`, 'error')
          return { ok: false, message: status.message }
        }
        const nextStatus: Article['status'] =
          article.status === 'DRAFT' || article.status === 'REJECTED' ? 'FACT_CHECKED' : article.status
        set({
          articles: state.articles.map((a) =>
            a.id === articleId ? { ...a, status: nextStatus, updatedAt: now() } : a,
          ),
          recordLogs: [
            makeLog('核查', `事实核查通过：${status.verified} / ${status.total} 论断已核实 —— ${article.title}`, '已完成', operatorOf(state.role)),
            ...state.recordLogs,
          ],
        })
        state.notify(`事实核查通过（${status.verified}/${status.total}）`, 'success')
        return { ok: true, message: status.message }
      },

      /* ================= 合规 ================= */
      runCompliance: (articleId) => {
        const state = get()
        const article = state.articles.find((a) => a.id === articleId)
        if (!article) return null
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法执行预检', 'warn')
          return null
        }
        const result = liveCompliance(article, state.complianceWords)
        let nextStatus = article.status
        let nextReturnCount = article.returnCount
        let cancelScheduledRecords = false

        if (result.level === 'block') {
          // 高危词命中：任何非草稿状态一律回退（人工复核及之后还要计一次退回）
          if (article.status !== 'DRAFT') {
            nextStatus = 'DRAFT'
            if (isReviewLocked(article.status)) {
              nextReturnCount = Math.min(MAX_RETURN, article.returnCount + 1)
            }
            cancelScheduledRecords = true
          }
        } else if (article.status === 'FACT_CHECKED' || article.status === 'DRAFT') {
          if (factsReady(article).ok) nextStatus = 'COMPLIANCE_PASSED'
        }

        set({
          articles: state.articles.map((a) =>
            a.id === articleId
              ? {
                  ...a,
                  // 说明：block 结果保留用于展示命中词；它不构成"通行缓存"，
                  // 所有门禁（canBeReady / submitHumanReview / 排期 / 发布）都实时重算。
                  compliance: result,
                  fingerprint: result.level === 'block' ? undefined : a.fingerprint,
                  status: nextStatus,
                  returnCount: nextReturnCount,
                  updatedAt: now(),
                }
              : a,
          ),
          publishRecords: cancelScheduledRecords
            ? cancelScheduled(state.publishRecords, articleId)
            : state.publishRecords,
          recordLogs: [
            makeLog(
              '合规',
              result.level === 'block'
                ? `合规预检阻断：${article.title}（命中高危词 ${result.hits.filter((h) => h.level === 'block').length} 处）`
                : result.level === 'warn'
                  ? `合规预检提示：${article.title}（命中 ${result.hits.length} 处提示词）`
                  : `合规预检通过：${article.title}`,
              result.level === 'block' ? '已阻断' : '已完成',
              result.level === 'pass' ? '系统' : operatorOf(state.role),
            ),
            ...state.recordLogs,
          ],
        })
        if (result.level === 'block') {
          state.notify('合规预检未通过：命中高危词，已硬阻断并回退为草稿', 'error')
        } else if (result.level === 'warn') {
          state.notify(`合规预检有 ${result.hits.length} 处提示，请人工确认`, 'warn')
        } else {
          state.notify('合规预检通过', 'success')
        }
        return result
      },

      /* ================= 状态机 ================= */
      submitHumanReview: (articleId) => {
        const state = get()
        const article = state.articles.find((a) => a.id === articleId)
        if (!article) return false
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法提交复核', 'warn')
          return false
        }
        // 状态白名单：只有待提交复核阶段才能提交，已排期/已发布不可被打回
        if (!eligibleForReview(article.status)) {
          state.notify('当前状态不可提交人工复核（仅草稿 / 事实已核 / 合规通过 / 已退回可提交）', 'error')
          return false
        }
        const facts = factsReady(article)
        if (!facts.ok) {
          state.notify(`无法提交人工复核：${facts.message}`, 'error')
          return false
        }
        // 门禁实时复检，绝不使用缓存 compliance
        const compliance = liveCompliance(article, state.complianceWords)
        if (compliance.level === 'block') {
          state.notify('无法提交人工复核：合规实时复检命中高危词，需先修改', 'error')
          return false
        }
        set({
          articles: state.articles.map((a) =>
            a.id === articleId
              ? { ...a, status: 'HUMAN_REVIEWED', compliance, updatedAt: now() }
              : a,
          ),
          recordLogs: [
            makeLog('复核', `提交人工复核：${article.title}`, '已完成', operatorOf(state.role)),
            ...state.recordLogs,
          ],
        })
        state.notify('已提交人工复核', 'success')
        return true
      },

      markReady: (articleId) => {
        const state = get()
        const article = state.articles.find((a) => a.id === articleId)
        if (!article) return false
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法操作', 'warn')
          return false
        }
        if (article.status !== 'HUMAN_REVIEWED') {
          state.notify('需先完成人工复核，才能设为可发布', 'error')
          return false
        }
        // 硬门禁：facts 全部核实 + 实时合规复检非 block + AI 标识开启 + 小红书限制
        const gate = canBeReady(article, state.complianceWords, state.platformRules)
        if (!gate.ok) {
          state.notify(`不满足可发布条件：${gate.reasons.join('；')}`, 'error')
          return false
        }
        set({
          articles: state.articles.map((a) =>
            a.id === articleId
              ? {
                  ...a,
                  status: 'READY',
                  compliance: gate.compliance,
                  fingerprint: fingerprintArticle(a),
                  updatedAt: now(),
                }
              : a,
          ),
          recordLogs: [
            makeLog('复核', `设为可发布：${article.title}`, '已完成', operatorOf(state.role)),
            ...state.recordLogs,
          ],
        })
        state.notify('已设为可发布（READY）', 'success')
        return true
      },

      rejectArticle: (articleId, reason) => {
        const state = get()
        const article = state.articles.find((a) => a.id === articleId)
        if (!article) return
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法操作', 'warn')
          return
        }
        // 仅"已人工复核 / 可发布"可退回；已退回的文章需先重新提交复核
        if (article.status !== 'HUMAN_REVIEWED' && article.status !== 'READY') {
          state.notify('当前状态不可退回修改（仅已人工复核 / 可发布可退回）', 'error')
          return
        }
        const nextCount = Math.min(MAX_RETURN, article.returnCount + 1)
        const trimmedReason = (reason ?? '').trim()
        set({
          articles: state.articles.map((a) =>
            a.id === articleId
              ? {
                  ...a,
                  status: 'REJECTED',
                  returnCount: nextCount,
                  lastReturnReason: trimmedReason || a.lastReturnReason,
                  updatedAt: now(),
                }
              : a,
          ),
          publishRecords: cancelScheduled(state.publishRecords, articleId),
          recordLogs: [
            makeLog(
              '复核',
              `退回修改：${article.title}（第 ${nextCount} 次退回）${trimmedReason ? ` · 原因：${trimmedReason}` : ''}`,
              '待处理',
              operatorOf(state.role),
            ),
            ...state.recordLogs,
          ],
        })
        state.notify(
          nextCount >= MAX_RETURN_COUNT ? '已终止，建议放弃该选题（退回已达 3 次）' : `已退回修改，退回计数 ${nextCount}`,
          'warn',
        )
      },

      schedulePublish: (articleId, at) => {
        const state = get()
        const article = state.articles.find((a) => a.id === articleId)
        if (!article) return false
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法排期', 'warn')
          return false
        }
        if (article.status !== 'READY') {
          state.notify('仅「可发布」状态的文章可以排期', 'error')
          return false
        }
        // 排期出口实时复检（facts + 合规 + AI 标识 + 小红书限制）
        const gate = canBeReady(article, state.complianceWords, state.platformRules)
        if (!gate.ok) {
          state.notify(`无法排期：${gate.reasons.join('；')}`, 'error')
          return false
        }
        if (!at) {
          state.notify('请选择排期时间', 'error')
          return false
        }
        const record: PublishRecord = {
          id: uid('pb'),
          articleId: article.id,
          platform: article.platform,
          title: article.title,
          scheduledAt: at,
          status: 'scheduled',
          exportType: article.platform === 'wechat' ? 'wechat-html' : 'xhs-html',
        }
        set({
          articles: state.articles.map((a) => (a.id === articleId ? { ...a, status: 'SCHEDULED', updatedAt: now() } : a)),
          publishRecords: [record, ...state.publishRecords],
          recordLogs: [
            makeLog('发布', `排期发布：${article.title}（${at}）`, '待处理', operatorOf(state.role)),
            ...state.recordLogs,
          ],
        })
        state.notify(`已排期：${at}`, 'success')
        return true
      },

      schedulePublishMany: (articleIds, at) => {
        const state = get()
        const failed: Array<{ title: string; reason: string }> = []
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法排期', 'warn')
          return { ok: 0, failed }
        }
        if (!at) {
          state.notify('请选择排期时间', 'error')
          return { ok: 0, failed }
        }
        const wanted = new Set(articleIds)
        const scheduable: Article[] = []
        state.articles.forEach((article) => {
          if (!wanted.has(article.id)) return
          if (article.status !== 'READY') {
            failed.push({ title: article.title, reason: '仅「可发布」状态可排期' })
            return
          }
          const gate = canBeReady(article, state.complianceWords, state.platformRules)
          if (!gate.ok) {
            failed.push({ title: article.title, reason: gate.reasons.join('；') })
            return
          }
          scheduable.push(article)
        })
        if (scheduable.length === 0) {
          state.notify(failed.length > 0 ? `批量排期未执行：${failed[0].reason}` : '未选择可排期的文章', 'error')
          return { ok: 0, failed }
        }
        const ids = new Set(scheduable.map((a) => a.id))
        const records: PublishRecord[] = scheduable.map((article) => ({
          id: uid('pb'),
          articleId: article.id,
          platform: article.platform,
          title: article.title,
          scheduledAt: at,
          status: 'scheduled',
          exportType: article.platform === 'wechat' ? 'wechat-html' : 'xhs-html',
        }))
        set({
          articles: state.articles.map((a) => (ids.has(a.id) ? { ...a, status: 'SCHEDULED', updatedAt: now() } : a)),
          publishRecords: [...records, ...state.publishRecords],
          recordLogs: [
            makeLog('发布', `批量排期发布 ${records.length} 篇（${at}）`, '待处理', operatorOf(state.role)),
            ...scheduable.map((a) => makeLog('发布', `排期发布：${a.title}（${at}）`, '待处理', operatorOf(state.role))),
            ...state.recordLogs,
          ],
        })
        state.notify(
          failed.length > 0
            ? `已排期 ${scheduable.length} 篇，${failed.length} 篇未通过门禁（${failed[0].title}：${failed[0].reason}）`
            : `已批量排期 ${scheduable.length} 篇：${at}`,
          failed.length > 0 ? 'warn' : 'success',
        )
        return { ok: scheduable.length, failed }
      },

      markPublished: (articleId) => {
        const state = get()
        const article = state.articles.find((a) => a.id === articleId)
        if (!article) return false
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法操作', 'warn')
          return false
        }
        if (article.status !== 'READY' && article.status !== 'SCHEDULED') {
          state.notify('仅「可发布 / 已排期」的文章可以标记发布', 'error')
          return false
        }
        // 发布出口实时复检（不读缓存 compliance）
        const gate = canBeReady(article, state.complianceWords, state.platformRules)
        if (!gate.ok) {
          state.notify(`无法标记发布：${gate.reasons.join('；')}`, 'error')
          return false
        }
        const publishedAt = now()
        const existing = state.publishRecords.find((r) => r.articleId === articleId && r.status === 'scheduled')
        const publishRecords = existing
          ? state.publishRecords.map((r) =>
              r.id === existing.id ? { ...r, status: 'published' as const, publishedAt } : r,
            )
          : [
              {
                id: uid('pb'),
                articleId: article.id,
                platform: article.platform,
                title: article.title,
                publishedAt,
                status: 'published' as const,
                exportType: article.platform === 'wechat' ? 'wechat-html' : 'xhs-html',
              },
              ...state.publishRecords,
            ]
        set({
          articles: state.articles.map((a) => (a.id === articleId ? { ...a, status: 'PUBLISHED', updatedAt: now() } : a)),
          publishRecords,
          recordLogs: [
            makeLog(
              '发布',
              `${article.platform === 'wechat' ? '公众号' : '小红书'}发布：${article.title}`,
              '已完成',
              operatorOf(state.role),
            ),
            ...state.recordLogs,
          ],
        })
        state.notify('已标记为已发布', 'success')
        return true
      },

      generateShare: (articleId) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法生成分享链接', 'warn')
          return null
        }
        const article = state.articles.find((a) => a.id === articleId)
        if (!article) return null
        const token = article.shareToken ?? makeShareToken()
        set({
          articles: state.articles.map((a) => (a.id === articleId ? { ...a, shareToken: token, updatedAt: now() } : a)),
          recordLogs: [
            makeLog('系统', `生成只读分享链接：${article.title}`, '已完成', operatorOf(state.role)),
            ...state.recordLogs,
          ],
        })
        state.notify('已生成只读分享链接', 'success')
        return token
      },

      revokeShare: (articleId) => {
        const state = get()
        if (!canWrite(state.role)) return
        set({
          articles: state.articles.map((a) => (a.id === articleId ? { ...a, shareToken: undefined } : a)),
        })
        state.notify('已撤销分享链接', 'info')
      },

      /* ================= 数据 ================= */
      addMetric: (input) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法录入数据', 'warn')
          return
        }
        const record: MetricRecord = {
          id: uid('mr'),
          articleId: input.articleId,
          title: input.title,
          platform: input.platform,
          date: input.date,
          fields: input.fields,
        }
        set({
          metrics: [record, ...state.metrics],
          recordLogs: [
            makeLog(
              '数据',
              `录入${input.platform === 'wechat' ? '公众号' : '小红书'}数据：${input.title}（${input.date}）`,
              '已完成',
              operatorOf(state.role),
            ),
            ...state.recordLogs,
          ],
        })
        state.notify('数据已录入', 'success')
      },

      addMetrics: (inputs) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法录入数据', 'warn')
          return 0
        }
        const valid = inputs.filter((i) => i.title.trim() && i.date && Object.keys(i.fields).length > 0)
        if (valid.length === 0) {
          state.notify('没有可导入的有效数据行', 'warn')
          return 0
        }
        const records: MetricRecord[] = valid.map((input) => ({
          id: uid('mr'),
          articleId: input.articleId,
          title: input.title.trim(),
          platform: input.platform,
          date: input.date,
          fields: input.fields,
        }))
        set({
          metrics: [...records, ...state.metrics],
          recordLogs: [
            makeLog('数据', `批量导入 ${records.length} 条数据（${valid[0].platform === 'wechat' ? '公众号' : '小红书'}，${valid[0].date} 起）`, '已完成', operatorOf(state.role)),
            ...state.recordLogs,
          ],
        })
        state.notify(`已批量导入 ${records.length} 条数据`, 'success')
        return records.length
      },

      /* ================= 记录流水 ================= */
      addLog: (type, title, status = '已完成', operator) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法写入操作流水', 'warn')
          return
        }
        set({
          recordLogs: [makeLog(type, title, status, operator ?? operatorOf(state.role)), ...state.recordLogs],
        })
      },

      deleteLogs: (ids) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法删除记录', 'warn')
          return
        }
        const idSet = new Set(ids)
        const removed = state.recordLogs.filter((l) => idSet.has(l.id))
        if (removed.length === 0) return
        const nextRecycle: RecycleItem[] = removed.map((l) => ({ id: uid('rc'), deletedAt: now(), payload: l }))
        set({
          recordLogs: state.recordLogs.filter((l) => !idSet.has(l.id)),
          recycleBin: [...nextRecycle, ...state.recycleBin],
        })
        state.notify(`已删除 ${removed.length} 条记录，可在回收站恢复`, 'success')
      },

      cleanLogsOlderThan: (days) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法清理记录', 'warn')
          return
        }
        const threshold = Date.now() - days * 86400000
        const removed = state.recordLogs.filter((l) => parseTime(l.time) > 0 && parseTime(l.time) < threshold)
        if (removed.length === 0) {
          state.notify(`没有 ${days} 天前的记录可清理`, 'info')
          return
        }
        const idSet = new Set(removed.map((l) => l.id))
        set({
          recordLogs: state.recordLogs.filter((l) => !idSet.has(l.id)),
          recycleBin: [...removed.map((l) => ({ id: uid('rc'), deletedAt: now(), payload: l })), ...state.recycleBin],
        })
        state.notify(`已清理 ${removed.length} 条 ${days} 天前的记录`, 'success')
      },

      cleanIgnoredTopics: () => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法清理', 'warn')
          return
        }
        const ignored = state.topics.filter((t) => t.status === 'ignored')
        if (ignored.length === 0) {
          state.notify('没有已忽略的选题', 'info')
          return
        }
        set({
          topics: state.topics.filter((t) => t.status !== 'ignored'),
          recycleBin: [
            ...ignored.map((t) => ({
              id: uid('rc'),
              deletedAt: now(),
              payload: makeLog('选题', `清理已忽略选题：${t.title}`, '已删除', operatorOf(state.role)),
            })),
            ...state.recycleBin,
          ],
        })
        state.notify(`已清理 ${ignored.length} 条已忽略选题`, 'success')
      },

      restoreFromRecycle: (ids) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法恢复', 'warn')
          return
        }
        const idSet = new Set(ids)
        const items = state.recycleBin.filter((r) => idSet.has(r.id))
        if (items.length === 0) return
        // 文章快照还原：跳过当前已存在的同 id 文章（避免重复），按原顺序补回
        const existingIds = new Set(state.articles.map((a) => a.id))
        const restoredArticles: Article[] = []
        items.forEach((item) => {
          ;(item.articles ?? []).forEach((a) => {
            if (existingIds.has(a.id)) return
            existingIds.add(a.id)
            restoredArticles.push(a)
          })
        })
        set({
          recycleBin: state.recycleBin.filter((r) => !idSet.has(r.id)),
          recordLogs: [...items.map((i) => ({ ...i.payload, time: now() })), ...state.recordLogs],
          ...(restoredArticles.length > 0 ? { articles: [...restoredArticles, ...state.articles] } : {}),
        })
        state.notify(
          `已恢复 ${items.length} 条记录${restoredArticles.length > 0 ? `，并还原 ${restoredArticles.length} 篇文章` : ''}`,
          'success',
        )
      },

      purgeFromRecycle: (ids) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法彻底删除', 'warn')
          return
        }
        const idSet = new Set(ids)
        set({ recycleBin: state.recycleBin.filter((r) => !idSet.has(r.id)) })
        state.notify('已彻底删除', 'success')
      },

      emptyRecycle: () => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法清空回收站', 'warn')
          return
        }
        set({ recycleBin: [] })
        state.notify('回收站已清空', 'success')
      },

      clearAllLogs: () => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法清空记录', 'warn')
          return
        }
        set({ recordLogs: [] })
        state.notify('全部记录已清空', 'success')
      },

      /* ================= 系统设置 ================= */
      setRole: (role) => {
        // 演示用的角色切换始终允许，否则无法切回管理员
        set({ role })
        get().notify(`当前角色已切换为：${ROLE_LABEL[role]}`, 'info')
      },

      addComplianceWord: (word, group, level) => {
        const state = get()
        if (!canAdmin(state.role)) {
          state.notify('仅「管理员」可维护合规词库', 'warn')
          return false
        }
        const trimmed = word.trim()
        if (!trimmed) {
          state.notify('词条不能为空', 'error')
          return false
        }
        if (state.complianceWords.some((w) => w.word === trimmed && w.group === group)) {
          state.notify('该分组下已存在相同词条', 'warn')
          return false
        }
        set({
          complianceWords: [{ word: trimmed, group, level }, ...state.complianceWords],
          // 词库变化 → 全量合规结论与指纹缓存失效（下次预检/出口复检都会实时重算）
          articles: resetArticleCaches(state.articles),
          recordLogs: [makeLog('系统', `新增合规词条：${trimmed}（${group} · ${level === 'block' ? '高危阻断' : '提示'}）`, '已完成', operatorOf(state.role)), ...state.recordLogs],
        })
        state.notify('词条已添加；既有文章的合规结论已失效，将在下一次预检/发布出口实时复检', 'success')
        return true
      },

      importComplianceWords: (items) => {
        const state = get()
        if (!canAdmin(state.role)) {
          state.notify('仅「管理员」可维护合规词库', 'warn')
          return { added: 0, skipped: items.length }
        }
        const seen = new Set(state.complianceWords.map((w) => `${w.group}__${w.word}`))
        const addedList: ComplianceWord[] = []
        let skipped = 0
        items.forEach((item) => {
          const word = (item.word ?? '').trim()
          const group = (item.group ?? '').trim()
          const level: ComplianceWord['level'] = item.level === 'block' ? 'block' : 'warn'
          if (!word || !group) {
            skipped += 1
            return
          }
          const key = `${group}__${word}`
          if (seen.has(key)) {
            skipped += 1
            return
          }
          seen.add(key)
          addedList.push({ word, group, level })
        })
        if (addedList.length === 0) {
          state.notify('没有可导入的新词条（可能已存在或格式不正确）', 'warn')
          return { added: 0, skipped }
        }
        set({
          complianceWords: [...addedList, ...state.complianceWords],
          articles: resetArticleCaches(state.articles),
          recordLogs: [
            makeLog(
              '系统',
              `批量导入合规词条：新增 ${addedList.length} 条${skipped > 0 ? `（跳过 ${skipped} 条）` : ''}`,
              '已完成',
              operatorOf(state.role),
            ),
            ...state.recordLogs,
          ],
        })
        state.notify(`已导入 ${addedList.length} 条词条${skipped > 0 ? `，跳过 ${skipped} 条` : ''}；既有文章合规结论已失效`, 'success')
        return { added: addedList.length, skipped }
      },

      removeComplianceWord: (word, group) => {
        const state = get()
        if (!canAdmin(state.role)) {
          state.notify('仅「管理员」可维护合规词库', 'warn')
          return
        }
        set({
          complianceWords: state.complianceWords.filter((w) => !(w.word === word && w.group === group)),
          articles: resetArticleCaches(state.articles),
          recordLogs: [makeLog('系统', `删除合规词条：${word}（${group}）`, '已完成', operatorOf(state.role)), ...state.recordLogs],
        })
        state.notify('词条已删除；既有文章的合规结论已失效', 'success')
      },

      updatePlatformRule: (key, value) => {
        const state = get()
        if (!canAdmin(state.role)) {
          state.notify('仅「管理员」可修改平台规则', 'warn')
          return
        }
        const prev = state.platformRules.find((r) => r.key === key)
        const label = prev?.label ?? key
        set({
          platformRules: state.platformRules.map((r) => (r.key === key ? { ...r, value } : r)),
          recordLogs: [makeLog('系统', `修改平台规则：${label} ${prev?.value ?? '—'} → ${value}${prev?.unit ?? ''}`, '已完成', operatorOf(state.role)), ...state.recordLogs],
        })
      },

      updatePlatformRuleVerify: (key, verifyStatus) => {
        const state = get()
        if (!canAdmin(state.role)) {
          state.notify('仅「管理员」可修改核实状态', 'warn')
          return
        }
        const prev = state.platformRules.find((r) => r.key === key)
        set({
          platformRules: state.platformRules.map((r) => (r.key === key ? { ...r, verifyStatus } : r)),
          recordLogs: [
            makeLog('系统', `平台规则核实状态：${prev?.label ?? key} → ${verifyStatus === 'verified' ? '已核实' : '待核实'}`, '已完成', operatorOf(state.role)),
            ...state.recordLogs,
          ],
        })
      },

      setAiLabel: (enabled, template) => {
        const state = get()
        if (!canAdmin(state.role)) {
          state.notify('仅「管理员」可修改 AI 标识设置', 'warn')
          return
        }
        // 布尔兜底：非 true 一律视为关闭（防止 UI 传入 undefined 把开关写坏）
        set({
          aiLabelEnabled: enabled === true,
          aiLabelTemplate: typeof template === 'string' ? template : state.aiLabelTemplate,
          recordLogs: [makeLog('系统', `更新 AI 标识设置：${enabled === true ? '开启' : '关闭'}${typeof template === 'string' ? '（含文案模板）' : ''}`, '已完成', operatorOf(state.role)), ...state.recordLogs],
        })
      },

      setBrand: (patch) => {
        const state = get()
        if (!canAdmin(state.role)) {
          state.notify('仅「管理员」可修改品牌 VI', 'warn')
          return
        }
        set({ brand: { ...state.brand, ...patch } })
      },

      setDefaultStyle: (styleId) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法修改默认风格', 'warn')
          return
        }
        if (!state.styles.some((s) => s.id === styleId)) return
        set({ defaultStyleId: styleId })
        state.notify('已设为默认排版风格', 'success')
      },

      addImage: (url, name, extra) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法添加配图', 'warn')
          return false
        }
        const trimmed = url.trim()
        const isData = /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(trimmed)
        if (!isData && !/^https?:\/\//i.test(trimmed)) {
          state.notify('请输入以 http:// 或 https:// 开头的图片地址，或直接上传本地图片', 'error')
          return false
        }
        const tags = (extra?.tags ?? []).map((t) => t.trim()).filter(Boolean)
        const asset: ImageAsset = {
          id: uid('img'),
          url: trimmed,
          name: name?.trim() || `配图 ${state.images.length + 1}`,
          createdAt: now(),
          source: extra?.source ?? (isData ? 'upload' : 'url'),
          ...(tags.length > 0 ? { tags } : {}),
          ...(extra?.width ? { width: extra.width } : {}),
          ...(extra?.height ? { height: extra.height } : {}),
        }
        set({ images: [asset, ...state.images] })
        state.notify('配图已添加', 'success')
        return true
      },

      removeImage: (id) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法删除配图', 'warn')
          return
        }
        set({ images: state.images.filter((i) => i.id !== id) })
        state.notify('配图已删除', 'success')
      },

      exportAllData: () => {
        const s = get()
        const payload = {
          exportedAt: now(),
          schema: 'wxops:v1',
          articles: s.articles,
          topics: s.topics,
          references: s.references,
          publishRecords: s.publishRecords,
          metrics: s.metrics,
          recordLogs: s.recordLogs,
          recycleBin: s.recycleBin,
          complianceWords: s.complianceWords,
          platformRules: s.platformRules,
          images: s.images,
          brand: s.brand,
          defaultStyleId: s.defaultStyleId,
          aiLabelEnabled: s.aiLabelEnabled,
          aiLabelTemplate: s.aiLabelTemplate,
        }
        return JSON.stringify(payload, null, 2)
      },

      resetAllData: () => {
        const state = get()
        if (!canAdmin(state.role)) {
          state.notify('仅「管理员」可清空全部数据', 'warn')
          return
        }
        const fresh = buildSeedData()
        // 6 个独立命名空间一并清空并重建默认值（不回写 wxops:v1 的其它字段）
        NAMESPACE_RESET_LIST.forEach((name) => removeNamespaced(name))
        initNamespaces()
        set({
          articles: fresh.articles,
          topics: fresh.topics,
          references: fresh.references,
          publishRecords: fresh.publishRecords,
          metrics: fresh.metrics,
          recordLogs: fresh.recordLogs,
          recycleBin: [],
          complianceWords: fresh.complianceWords,
          platformRules: fresh.platformRules,
          images: fresh.images,
          brand: fresh.brand,
          defaultStyleId: fresh.defaultStyleId,
          aiLabelEnabled: fresh.aiLabelEnabled,
          aiLabelTemplate: fresh.aiLabelTemplate,
          topicRotation: fresh.topicRotation,
          // 命名空间内存镜像同步复位
          dailyPool: readDailyPool(),
          directionPools: readDirectionPools(),
          busyDirection: null,
          queuedDirection: null,
          topicRun: null,
          qualityReports: {},
          xhsWorkbench: {},
          llmConfig: readLlmConfig(),
          toast: { id: uid('ts'), text: '已重置为初始种子数据', kind: 'success' },
        })
      },

      /* ================= AI 内容能力补齐（T12 ~ T15） ================= */

      /** FR-71 主触发：进入选题页即检查当日池，需要时联网生成 3 条（同日不重复生成） */
      ensureDailyTopicsOnEnter: async (opts) => {
        const state = get()
        if (!canWrite(state.role)) return
        if (state.busy) return
        const poolNow = readDailyPool()
        // ① 同日已有可用池 → 仅同步内存镜像，不重复生成（XF-12 ①）；
        // ② 当日池为空且处于降级冷却窗口 → 不再重试联网（QA-R3-01：避免每次进页都打一次必应并再次失败）
        if (hasTodayPool() || inRetryCooldown(poolNow)) {
          set({ dailyPool: poolNow })
          return
        }
        set({ busy: 'topics' })
        try {
          // 去重依据只取「早于今天」的标题：当日已生成的 3 条不参与 exclude（QA-R3-01）
          const history: HistoryTitle[] = state.topics
            .filter((t) => t.date !== today())
            .map((t) => ({ title: t.title, date: t.date }))
          // 当日已出现标题（QA-R3-06）：今日已推送过的标题不再重复出现（state.topics 当日 + 当日池索引）
          const todaysTopics = state.topics.filter((t) => t.date === today())
          const existingToday = [...todaysTopics.map((t) => t.title), ...poolNow.items.map((i) => i.title)]
          const res = await ensureDailyTopics({
            platform: opts?.platform ?? 'all',
            focus: opts?.focus,
            history,
            existingToday,
            // 降级自愈 / 池索引重建：命中当日既有实体时复用实体（不新建同标题条目）
            existingTodayTopics: todaysTopics,
          })
          const cur = get()
          if (!res.pool.degraded && res.pool.items.length > 0) {
            const added = res.topics.length
            // 单一真源：实体写 wxops:v1.topics，daily_topics_v1 只留索引（topicId 关联）
            set({
              topics: [...res.topics, ...cur.topics],
              dailyPool: res.pool,
              busy: null,
              topicRun: null,
              recordLogs: [
                makeLog(
                  '选题',
                  added > 0
                    ? `每日自动生成 ${added} 条选题（${res.pool.engine === 'llm' ? '联网·大模型' : '联网·规则'}；检索：${res.pool.provider}）`
                    : `恢复当日选题池（复用今日已有 ${res.pool.items.length} 条选题，未重复生成）`,
                  '已完成',
                  operatorOf(cur.role),
                ),
                ...cur.recordLogs,
              ],
            })
            cur.notify(
              added > 0
                ? `已自动生成 ${added} 条今日选题（每条带可核验来源）`
                : `已恢复当日选题池（复用今日已有 ${res.pool.items.length} 条选题，未重复生成）`,
              'success',
            )
          } else {
            // 失败 / 空结果都落终态：界面据此显示「失败 + 重试」或「暂无新选题」，不再让按钮停在生成中
            set({
              dailyPool: res.pool,
              busy: null,
              topicRun: {
                scope: 'daily',
                status: res.failed ? 'failed' : 'empty',
                message: res.message ?? (res.pool.degraded ? '联网不可用，未生成新选题（已标记降级）' : '本次未找到新选题，请稍后再试'),
                at: now(),
              },
            })
            // 区分「无新结果」（pool 未变、未降级）与「联网异常」（pool.degraded=true）
            cur.notify(
              res.message ?? (res.pool.degraded ? '联网不可用，未生成新选题（已标记降级）' : '本次未找到新选题，请稍后再试'),
              res.pool.degraded ? 'warn' : 'info',
            )
          }
        } catch (err) {
          const msg = (err as Error).message || '未知错误'
          set({
            busy: null,
            topicRun: { scope: 'daily', status: 'failed', message: `每日选题生成失败：${msg}`, at: now() },
          })
          get().notify(`每日选题生成失败：${msg}`, 'warn')
        }
      },

      /** FR-71 辅助：手动换一批 —— 只替换未采纳项，已采纳 / 已写稿的一律保留 */
      refreshDailyBatch: async (opts) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法换一批', 'warn')
          return
        }
        if (state.busy) {
          state.notify('已有生成任务进行中，请稍候', 'warn')
          return
        }
        // 已采纳的当日条目一律保留（含已写稿的）：以 wxops:v1.topics 状态为准
        const adoptedRefs = state.dailyPool.items.filter((item) => {
          const topic = state.topics.find((t) => t.id === item.topicId)
          return item.adopted || topic?.status === 'adopted'
        })
        const keptIds = new Set(adoptedRefs.map((r) => r.topicId))
        // 本轮新增名额 = 当日池上限 - 已采纳条数（池内 ≤ 3 条，新增条目必须全部进池索引，不留孤儿）
        const maxNew = Math.max(0, DAILY_TOPIC_COUNT - adoptedRefs.length)
        if (maxNew === 0) {
          state.notify('当日 3 条选题均已采纳，暂无可替换的未采纳位（请先写稿或重置当日数据）', 'info')
          return
        }
        // 当日已出现标题（QA-R3-06）：state.topics 当日标题 + 当日池索引标题，换一批不得重复出现
        const existingToday = [
          ...state.topics.filter((t) => t.date === today()).map((t) => t.title),
          ...state.dailyPool.items.map((i) => i.title),
        ]

        set({ busy: 'topics' })
        try {
          // 去重依据只取「早于今天」的标题（QA-R3-01）
          const history: HistoryTitle[] = state.topics
            .filter((t) => t.date !== today())
            .map((t) => ({ title: t.title, date: t.date }))
          const res = await refreshDailyBatchTopics({
            platform: opts?.platform ?? 'all',
            history,
            existingToday,
            maxNew,
          })
          const cur = get()

          // 合并前按「当日已出现标题」兜底去重（与 dailyTopics 同源同判据，双保险；QA-R3-06）
          const freshTopics = filterFreshTopics(res.topics, existingToday, DEDUP_SIMILARITY)
          const freshIds = new Set(freshTopics.map((t) => t.id))
          const freshRefs = res.pool.items.filter((r) => !keptIds.has(r.topicId) && freshIds.has(r.topicId))

          if (freshTopics.length === 0 || freshRefs.length === 0) {
            // 两条不同的失败语义（QA-R3-01）：
            // ① 联网异常（pool.degraded=true，空池）→ 镜像降级态，明确告知是降级；
            // ② 只是没拿到新结果 → 原池一字不动（不写库、不置 degraded），仅提示稍后再试。
            if (res.pool.degraded) {
              set({
                busy: null,
                dailyPool: res.pool,
                topicRun: { scope: 'daily', status: res.failed ? 'failed' : 'empty', message: res.message ?? '联网不可用，换一批未生效（已标记降级）', at: now() },
              })
              cur.notify(res.message ?? '联网不可用，换一批未生效（已标记降级）', 'warn')
            } else {
              set({
                busy: null,
                topicRun: { scope: 'daily', status: res.failed ? 'failed' : 'empty', message: res.message ?? '本次未找到新选题，请稍后再试', at: now() },
              })
              cur.notify(res.message ?? '本次未找到新选题，请稍后再试', 'info')
            }
            return
          }

          const merged = [...adoptedRefs, ...freshRefs].slice(0, DAILY_TOPIC_COUNT)
          const pool: DailyTopicPool = { ...res.pool, items: merged, degraded: false }
          setNamespaced('dailyTopics', pool)

          set({
            topics: [...freshTopics, ...cur.topics],
            dailyPool: pool,
            busy: null,
            topicRun: null,
            recordLogs: [
              makeLog(
                '选题',
                `换一批今日选题：新增 ${freshTopics.length} 条，保留已采纳 ${adoptedRefs.length} 条（已采纳项不被覆盖；检索主题轮换至「${res.pool.focusCursor ?? 0}」）`,
                '已完成',
                operatorOf(cur.role),
              ),
              ...cur.recordLogs,
            ],
          })
          // 候选有限（补位轮换后仍不足）→ 用明确文案；否则常规成功文案
          cur.notify(
            res.message ??
              `已换一批：新增 ${freshTopics.length} 条${adoptedRefs.length ? `，保留已采纳 ${adoptedRefs.length} 条` : ''}（当日池未降级）`,
            res.message ? 'info' : 'success',
          )
        } catch (err) {
          const msg = (err as Error).message || '未知错误'
          set({ busy: null, topicRun: { scope: 'daily', status: 'failed', message: `换一批失败：${msg}`, at: now() } })
          get().notify(`换一批失败：${msg}`, 'warn')
        }
      },

      /** 分方向：进入选题页 / 切换方向时确保该方向当日 3 条（已有池则幂等复用） */
      ensureDirectionTopicsOnEnter: async (direction = DEFAULT_DIRECTION_KEY) => {
        const state = get()
        if (!canWrite(state.role)) return
        if (state.busy) {
          // QA-DIR-01：生成期间切 tab 不丢弃请求，记入队列；当前任务结束后由 drainQueuedDirection 自动续跑
          if (!hasTodayDirectionPool(direction)) set({ queuedDirection: direction })
          return
        }
        set({ busy: 'topics', busyDirection: direction, queuedDirection: null })
        try {
          const label = directionLabel(direction)
          // 去重依据只取「早于今天」的标题（与旧链路同口径；当日标题另走 existingToday）
          const history: HistoryTitle[] = state.topics
            .filter((t) => t.date !== today())
            .map((t) => ({ title: t.title, date: t.date }))
          const todaysTopics = state.topics.filter((t) => t.date === today())
          const existingToday = [...todaysTopics.map((t) => t.title), ...(state.directionPools[direction]?.items ?? []).map((i) => i.title)]
          const res = await ensureDirection(direction, {
            history,
            existingToday,
            existingTodayTopics: todaysTopics,
          })
          const cur = get()
          const pools = readDirectionPools()
          if (res.topics.length > 0) {
            const added = res.topics.length
            set({
              topics: [...res.topics, ...cur.topics],
              directionPools: pools,
              busy: null,
              busyDirection: null,
              topicRun: null,
              recordLogs: [
                makeLog(
                  '选题',
                  `生成「${label}」今日 ${added} 条选题（${GEN_LABEL[res.pool.engine]}${res.pool.model ? ' · ' + res.pool.model : ''}；检索：${res.pool.provider}）`,
                  '已完成',
                  operatorOf(cur.role),
                ),
                ...cur.recordLogs,
              ],
            })
            cur.notify(
              added >= DAILY_TOPIC_COUNT
                ? `已生成「${label}」3 条选题（每条带可核验来源）`
                : `已生成「${label}」${added} 条选题（每条带可核验来源）`,
              'success',
            )
          } else if (res.message) {
            set({
              directionPools: pools,
              busy: null,
              busyDirection: null,
              topicRun: {
                scope: direction,
                status: res.failed || res.pool.degraded ? 'failed' : 'empty',
                message: res.message,
                at: now(),
              },
            })
            cur.notify(res.message, res.pool.degraded ? 'warn' : 'info')
          } else {
            // 复用当日池：静默同步内存镜像，不打扰用户
            set({ directionPools: pools, busy: null, busyDirection: null, topicRun: null })
          }
        } catch (err) {
          set({
            busy: null,
            busyDirection: null,
            topicRun: { scope: direction, status: 'failed', message: `生成「${directionLabel(direction)}」选题失败：${(err as Error).message || '未知错误'}`, at: now() },
          })
          get().notify(`生成「${directionLabel(direction)}」选题失败：${(err as Error).message || '未知错误'}`, 'warn')
        } finally {
          drainQueuedDirection(get, set)
        }
      },

      /** 分方向：换一批当前方向（已采纳项保留，只替换未采纳位） */
      refreshDirectionBatch: async (direction) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法换一批', 'warn')
          return
        }
        if (state.busy) {
          state.notify('已有生成任务进行中，请稍候', 'warn')
          return
        }
        const label = directionLabel(direction)
        const poolNow = state.directionPools[direction] ?? readDirectionPools()[direction]
        const poolItems = poolNow && poolNow.date === today() ? poolNow.items : []
        const todaysTopics = state.topics.filter((t) => t.date === today())
        const history: HistoryTitle[] = state.topics
          .filter((t) => t.date !== today())
          .map((t) => ({ title: t.title, date: t.date }))
        const existingToday = [...todaysTopics.map((t) => t.title), ...poolItems.map((i) => i.title)]
        const keptCount = poolItems.filter((item) => {
          const t = todaysTopics.find((x) => x.id === item.topicId)
          return item.adopted || t?.status === 'adopted'
        }).length

        set({ busy: 'topics', busyDirection: direction })
        try {
          const res = await ensureDirection(direction, {
            force: true,
            history,
            existingToday,
            existingTodayTopics: todaysTopics,
          })
          const cur = get()
          const pools = readDirectionPools()
          if (res.topics.length > 0) {
            const added = res.topics.length
            set({
              topics: [...res.topics, ...cur.topics],
              directionPools: pools,
              busy: null,
              busyDirection: null,
              topicRun: null,
              recordLogs: [
                makeLog(
                  '选题',
                  `换一批「${label}」选题：新增 ${added} 条${keptCount ? `，保留已采纳 ${keptCount} 条` : ''}（已采纳项不被覆盖；检索主题轮换至「${res.pool.focusCursor ?? 0}」）`,
                  '已完成',
                  operatorOf(cur.role),
                ),
                ...cur.recordLogs,
              ],
            })
            cur.notify(
              `已换一批「${label}」：新增 ${added} 条${keptCount ? `，保留已采纳 ${keptCount} 条` : ''}`,
              'success',
            )
          } else if (res.message) {
            set({
              directionPools: pools,
              busy: null,
              busyDirection: null,
              topicRun: {
                scope: direction,
                status: res.failed || res.pool.degraded ? 'failed' : 'empty',
                message: res.message,
                at: now(),
              },
            })
            cur.notify(res.message, res.pool.degraded ? 'warn' : 'info')
          } else {
            set({ directionPools: pools, busy: null, busyDirection: null, topicRun: null })
          }
        } catch (err) {
          set({
            busy: null,
            busyDirection: null,
            topicRun: { scope: direction, status: 'failed', message: `换一批「${label}」失败：${(err as Error).message || '未知错误'}`, at: now() },
          })
          get().notify(`换一批「${label}」失败：${(err as Error).message || '未知错误'}`, 'warn')
        } finally {
          drainQueuedDirection(get, set)
        }
      },

      /** 分方向：一次生成所有方向今日各 3 条（已生成的方向自动跳过） */
      generateAllDirections: async () => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，仅可浏览', 'warn')
          return
        }
        if (state.busy) {
          state.notify('已有生成任务进行中，请稍候', 'warn')
          return
        }
        const poolsBefore = readDirectionPools()
        const pendingDirs = TOPIC_DIRECTIONS.filter((d) => !hasTodayDirectionPool(d.key, poolsBefore))
        if (pendingDirs.length === 0) {
          set({ directionPools: poolsBefore })
          state.notify(`今日 ${TOPIC_DIRECTIONS.length} 个方向的选题均已生成（可点「换一批」刷新当前方向）`, 'info')
          return
        }
        set({ busy: 'topics', busyDirection: null, queuedDirection: null, topicRun: null })
        const failures: string[] = []
        let hardFailed = false
        let totalAdded = 0
        let doneDirs = 0
        try {
          for (let i = 0; i < pendingDirs.length; i += 1) {
            const d = pendingDirs[i]
            set({ busyDirection: d.key })
            get().notify(`正在生成「${d.label}」（${i + 1}/${pendingDirs.length}）…`, 'info')
            const latest = get()
            const history: HistoryTitle[] = latest.topics
              .filter((t) => t.date !== today())
              .map((t) => ({ title: t.title, date: t.date }))
            const todaysTopics = latest.topics.filter((t) => t.date === today())
            const existingToday = [...todaysTopics.map((t) => t.title), ...(latest.directionPools[d.key]?.items ?? []).map((it) => it.title)]
            try {
              const res = await ensureDirection(d.key, {
                history,
                existingToday,
                existingTodayTopics: todaysTopics,
              })
              const cur = get()
              const pools = readDirectionPools()
              if (res.topics.length > 0) {
                totalAdded += res.topics.length
                doneDirs += 1
                set({
                  topics: [...res.topics, ...cur.topics],
                  directionPools: pools,
                  recordLogs: [
                    makeLog(
                      '选题',
                      `生成「${d.label}」今日 ${res.topics.length} 条选题（${GEN_LABEL[res.pool.engine]}${res.pool.model ? ' · ' + res.pool.model : ''}；检索：${res.pool.provider}）`,
                      '已完成',
                      operatorOf(cur.role),
                    ),
                    ...cur.recordLogs,
                  ],
                })
              } else if (res.message) {
                set({ directionPools: pools })
                if (res.failed || res.pool.degraded) hardFailed = true
                failures.push(`${d.label}：${res.message}`)
              } else {
                set({ directionPools: pools })
              }
            } catch (err) {
              hardFailed = true
              failures.push(`${d.label}：${(err as Error).message || '未知错误'}`)
            }
          }
        } finally {
          set({
            busy: null,
            busyDirection: null,
            ...(failures.length > 0
              ? {
                  topicRun: {
                    scope: 'all',
                    status: (hardFailed ? 'failed' : 'empty') as TopicRunState['status'],
                    message: `部分方向未生成：${failures.join('；')}`,
                    at: now(),
                  },
                }
              : { topicRun: null }),
          })
          drainQueuedDirection(get, set)
        }
        if (failures.length > 0) {
          get().notify(`已生成 ${doneDirs} 个方向；部分方向失败：${failures.slice(0, 2).join('；')}`, 'warn')
        } else {
          get().notify(`已生成 ${doneDirs} 个方向共 ${totalAdded} 条今日选题`, 'success')
        }
      },

      /** FR-72：生成后自动质量评估（实时复算；不达标 → DRAFT_QUALITY_FAIL + failures[]） */
      evaluateQuality: (articleId) => {
        const state = get()
        const article = state.articles.find((a) => a.id === articleId)
        if (!article) return null
        const report = runQualityGate(article, article.generation?.sources ?? [], {
          words: state.complianceWords,
          override: article.qualityOverride,
        })
        const qualityReports = { ...state.qualityReports, [articleId]: report }
        setNamespaced('qualityReports', qualityReports)

        let nextStatus: Article['status'] = article.status
        if (isQualityGated(article)) {
          const recheckable: Article['status'][] = ['DRAFT', 'FACT_CHECKED', 'COMPLIANCE_PASSED', 'REJECTED', 'DRAFT_QUALITY_FAIL']
          // 人工确认留痕有效（绑定当前内容指纹）时视为放行，不回退到 DRAFT_QUALITY_FAIL
          const waived = isOverrideValid(article.qualityOverride, article)
          const gateOk = report.passed || waived
          if (!gateOk && recheckable.includes(article.status)) nextStatus = 'DRAFT_QUALITY_FAIL'
          if (gateOk && article.status === 'DRAFT_QUALITY_FAIL') nextStatus = 'DRAFT'
        }

        set({
          qualityReports,
          articles: state.articles.map((a) =>
            a.id === articleId ? { ...a, status: nextStatus, updatedAt: a.status === nextStatus ? a.updatedAt : now() } : a,
          ),
        })
        return report
      },

      /** FR-72 ⑤：人工确认质量达标（留痕 + 审计日志，计入抽检样本） */
      confirmQualityOverride: (articleId, note) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法确认质量', 'warn')
          return false
        }
        const article = state.articles.find((a) => a.id === articleId)
        if (!article) return false
        const trimmed = (note ?? '').trim()
        if (!trimmed) {
          state.notify('人工确认必须填写原因（留痕可审计）', 'error')
          return false
        }
        const report = runQualityGate(article, article.generation?.sources ?? [], { words: state.complianceWords })
        if (report.passed) {
          state.notify('当前文章已通过质量门禁，无需人工确认', 'info')
          return false
        }
        const override: HumanOverride = {
          at: now(),
          operator: operatorOf(state.role),
          note: trimmed,
          // 留痕绑定当前内容指纹：正文再改 → 留痕自动失效（杜绝绕过）
          fingerprint: report.fingerprint,
        }
        const nextReport: QualityReport = { ...report, humanOverride: override }
        const qualityReports = { ...state.qualityReports, [articleId]: nextReport }
        setNamespaced('qualityReports', qualityReports)
        set({
          qualityReports,
          articles: state.articles.map((a) =>
            a.id === articleId
              ? {
                  ...a,
                  qualityOverride: override,
                  status: a.status === 'DRAFT_QUALITY_FAIL' ? ('DRAFT' as const) : a.status,
                  updatedAt: now(),
                }
              : a,
          ),
          recordLogs: [
            makeLog('质量', `人工确认质量达标：${article.title}（原因：${trimmed}；未达标项：${report.failures.length} 项）`, '已确认', operatorOf(state.role)),
            ...state.recordLogs,
          ],
        })
        state.notify('已记录人工确认（留痕 + 审计），文章回到草稿可继续流程', 'success')
        return true
      },

      /**
       * FR-75：装载工作台。
       * - 已存在且 `force !== true` → 直接用（保留用户编辑）；
       * - 否则按「最新文章 / 笔记卡片计划」重建（QA-R3-02：一键出笔记后必须能刷新到 6 张真实卡片）；
       * - 无笔记时按选题角度生成初始计划并补齐占位卡到 5 张（FR-75 ②）。
       */
      loadXhsWorkbench: (topicId, opts) => {
        const state = get()
        const existing = xhsWorkbenchService.load(topicId)
        if (existing && opts?.force !== true) {
          set({ xhsWorkbench: { ...state.xhsWorkbench, [topicId]: existing } })
          return existing
        }
        const wb = buildWorkbenchFromTopic(state, topicId)
        if (!wb) return null
        set({ xhsWorkbench: { ...get().xhsWorkbench, [topicId]: wb } })
        return wb
      },

      /** QA-R3-02：「重新装载」—— 用最新笔记卡片重建工作台卡组（保留左栏文案与合规状态） */
      reloadXhsWorkbench: (topicId) => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法重新装载工作台', 'warn')
          return null
        }
        const wb = buildWorkbenchFromTopic(state, topicId)
        if (!wb) {
          state.notify('没有可装载的选题或笔记', 'warn')
          return null
        }
        set({ xhsWorkbench: { ...get().xhsWorkbench, [topicId]: wb } })
        state.notify(`已按最新笔记卡片重新装载工作台（${wb.cards.length} 张）`, 'success')
        return wb
      },

      saveXhsWorkbench: (wb) => {
        if (!canWrite(get().role)) {
          get().notify('当前为「查看者」角色，无法保存工作台', 'warn')
          return
        }
        xhsWorkbenchService.save(wb)
        set({ xhsWorkbench: { ...get().xhsWorkbench, [wb.topicId]: wb } })
      },

      updateWorkbenchCard: (topicId, cardId, patch) => {
        if (!canWrite(get().role)) {
          get().notify('当前为「查看者」角色，无法编辑卡片', 'warn')
          return
        }
        const next = xhsWorkbenchService.updateCard(topicId, cardId, patch)
        if (!next) return
        const wb = xhsWorkbenchService.load(topicId)
        if (wb) set({ xhsWorkbench: { ...get().xhsWorkbench, [topicId]: wb } })
      },

      addWorkbenchCard: (topicId, kind = 'content') => {
        if (!canWrite(get().role)) {
          get().notify('当前为「查看者」角色，无法新增卡片', 'warn')
          return null
        }
        const card = xhsWorkbenchService.addCard(topicId, kind)
        if (!card) {
          get().notify('图集已达上限 18 张，请拆分笔记或删除不用的卡片', 'error')
          return null
        }
        const wb = xhsWorkbenchService.load(topicId)
        if (wb) set({ xhsWorkbench: { ...get().xhsWorkbench, [topicId]: wb } })
        return card.id
      },

      duplicateWorkbenchCard: (topicId, cardId) => {
        if (!canWrite(get().role)) {
          get().notify('当前为「查看者」角色，无法复制卡片', 'warn')
          return
        }
        const card = xhsWorkbenchService.duplicateCard(topicId, cardId)
        if (!card) {
          get().notify('图集已达上限 18 张，无法复制', 'error')
          return
        }
        const wb = xhsWorkbenchService.load(topicId)
        if (wb) set({ xhsWorkbench: { ...get().xhsWorkbench, [topicId]: wb } })
      },

      deleteWorkbenchCard: (topicId, cardId) => {
        if (!canWrite(get().role)) {
          get().notify('当前为「查看者」角色，无法删除卡片', 'warn')
          return
        }
        xhsWorkbenchService.deleteCard(topicId, cardId)
        const wb = xhsWorkbenchService.load(topicId)
        if (wb) set({ xhsWorkbench: { ...get().xhsWorkbench, [topicId]: wb } })
      },

      reorderWorkbenchCards: (topicId, orderedIds) => {
        if (!canWrite(get().role)) return
        xhsWorkbenchService.reorderCards(topicId, orderedIds)
        const wb = xhsWorkbenchService.load(topicId)
        if (wb) set({ xhsWorkbench: { ...get().xhsWorkbench, [topicId]: wb } })
      },

      updateWorkbenchCopy: (topicId, patch) => {
        if (!canWrite(get().role)) {
          get().notify('当前为「查看者」角色，无法编辑文案', 'warn')
          return
        }
        xhsWorkbenchService.updateCopy(topicId, patch)
        const wb = xhsWorkbenchService.load(topicId)
        if (wb) set({ xhsWorkbench: { ...get().xhsWorkbench, [topicId]: wb } })
      },

      replaceCardAsset: async (topicId, cardId, asset, mode = 'auto') => {
        const state = get()
        if (!canWrite(state.role)) {
          state.notify('当前为「查看者」角色，无法替换配图', 'warn')
          return false
        }
        const wb = state.xhsWorkbench[topicId] ?? xhsWorkbenchService.load(topicId)
        const card = wb?.cards.find((c) => c.id === cardId)
        if (!wb || !card) return false
        const askOpts = {
          kind: card.kind,
          title: card.title,
          lines: card.lines,
          badge: card.badge,
          prompt: card.imagePrompt,
        }
        // 未指定素材时：命中优先 AI 素材（唯一判定处在 assetManifest.resolveAsset），未命中才调引擎兜底
        const target: ResolvedAsset =
          asset ?? (mode === 'svg' ? await renderDesignSvg(card.scene, card.palette, askOpts) : await resolveAsset(card.scene, card.palette, askOpts))
        const res = xhsWorkbenchService.replaceAsset(topicId, cardId, target)
        if (!res.ok) {
          state.notify(`配图替换被阻断：${res.reason ?? '素材不合格'}`, 'error')
          return false
        }
        const latest = xhsWorkbenchService.load(topicId)
        if (latest) set({ xhsWorkbench: { ...get().xhsWorkbench, [topicId]: latest } })
        state.notify(
          target.provider === 'imagegen-asset'
            ? '已使用 AI 场景素材（素材库命中）'
            : target.provider === 'user-upload'
              ? '已替换为本地上传图片（须确认素材自有 / 已授权）'
              : '未命中 AI 素材，已回退设计渲染图',
          'success',
        )
        return true
      },

      rollbackCardAsset: (topicId, cardId) => {
        if (!canWrite(get().role)) {
          get().notify('当前为「查看者」角色，无法回退素材', 'warn')
          return false
        }
        const res = xhsWorkbenchService.rollbackAsset(topicId, cardId)
        if (!res.ok) {
          get().notify(res.reason ?? '没有可回退的历史素材', 'info')
          return false
        }
        const wb = xhsWorkbenchService.load(topicId)
        if (wb) set({ xhsWorkbench: { ...get().xhsWorkbench, [topicId]: wb } })
        get().notify('已回退到上一张素材', 'success')
        return true
      },

      /** FR-73：写入 LLM 配置元数据（只存 baseUrl / model / 脱敏提示，key 不入库） */
      setLlmMeta: (status) => {
        const cfg = persistLlmMeta(status)
        set({ llmConfig: cfg })
      },

      /** FR-81：加载素材清单（权威源 public/generated/manifest.json；容错，不抛错） */
      loadAssetManifest: async (force = false) => {
        const manifest = await loadManifest(force)
        set({ assetManifest: manifest })
        return manifest
      },

      /** FR-81：禁用 / 启用素材（只写 enabled 覆盖，文件仍为权威源） */
      toggleAssetEnabled: (id, enabled) => {
        if (!canWrite(get().role)) {
          get().notify('当前为「查看者」角色，无法变更素材状态', 'warn')
          return
        }
        setEnabledOverride(id, enabled)
        set({ assetManifest: getManifestSnapshot() })
        get().notify(enabled ? '已启用该素材（重新参与命中）' : '已禁用该素材（不再参与命中）', 'success')
      },
    }),
    {
      name: STORAGE_KEY,
      version: 2,
      storage: createJSONStorage(() => getStorageAdapter()),
      // v1 → v2：合入「今日联网样例」（3 条联网选题 + 公众号全文 + 小红书图文笔记），按 id 去重，不覆盖用户已有数据
      migrate: (persisted, version) => {
        const state = (persisted ?? {}) as Partial<AppState>
        if (version >= 2 || !Array.isArray(state.articles)) return state as AppState
        try {
          const fresh = buildSeedData()
          const articleIds = new Set(state.articles.map((a) => a.id))
          const topics = Array.isArray(state.topics) ? state.topics : []
          const topicIds = new Set(topics.map((t) => t.id))
          const images = Array.isArray(state.images) ? state.images : []
          const newArticles = fresh.articles.filter((a) => a.id.startsWith('ar_web_') && !articleIds.has(a.id))
          const newTopics = fresh.topics.filter((t) => t.id.startsWith('tp_web_') && !topicIds.has(t.id))
          const newImages = fresh.images.filter((i) => i.id.startsWith('img_web_') && !images.some((x) => x.url === i.url))
          return {
            ...state,
            articles: [...newArticles, ...state.articles],
            topics: [...newTopics, ...topics],
            images: [...newImages, ...images],
          } as AppState
        } catch {
          return state as AppState
        }
      },
      /**
       * 注意（单一真源）：本期新增的 6 个命名空间（daily_topics_v1 / daily_directions_v1 / quality_reports_v1 /
       * xhs_workbench_v1 / asset_manifest_v1 / llm_config_v1）**不进入** wxops:v1 的 partialize，
       * 它们由 lib/storage.ts 的独立 key 承载（各自 schemaVersion:1 + 独立迁移钩子），
       * store 里的同名字段只是内存镜像，写入时由同一个 action 同步到命名空间——
       * 避免"同一条数据存两份"造成的状态漂移（QA P0-01 / P0-02 教训）。
       * `wxops:v1` 保持 version:2 与其既有 migrate 完全不动。
       */
      partialize: (state) => ({
        articles: state.articles,
        topics: state.topics,
        references: state.references,
        publishRecords: state.publishRecords,
        metrics: state.metrics,
        recordLogs: state.recordLogs,
        recycleBin: state.recycleBin,
        complianceWords: state.complianceWords,
        platformRules: state.platformRules,
        styles: state.styles,
        images: state.images,
        brand: state.brand,
        defaultStyleId: state.defaultStyleId,
        role: state.role,
        aiLabelEnabled: state.aiLabelEnabled,
        aiLabelTemplate: state.aiLabelTemplate,
        topicRotation: state.topicRotation,
      }),
    },
  ),
)

/* ------------------------------------------------------------------ *
 * 日志工厂
 * ------------------------------------------------------------------ */
function makeLog(type: string, title: string, status: string, operator: string): RecordLog {
  return { id: uid('lg'), time: now(), type, title, status, operator }
}

/* ------------------------------------------------------------------ *
 * 选择器辅助
 * ------------------------------------------------------------------ */
/** 今日待采纳推荐选题（不足 3 条时取最新的 pending 补齐展示） */
export function pickTodayTopics(topics: Topic[]): Topic[] {
  const todayPending = topics.filter((t) => t.date === today() && t.status === 'pending')
  if (todayPending.length >= 3) return todayPending.slice(0, 3)
  const rest = topics.filter((t) => t.status === 'pending' && t.date !== today())
  return [...todayPending, ...rest].slice(0, 3)
}

/**
 * 注意：该选择器返回新数组，只适合在非 hook 场景（如服务端/测试）使用；
 * React 组件里请用 useMemo(() => pickTodayTopics(topics), [topics])。
 */
export function selectTodayTopics(state: AppState): Topic[] {
  return pickTodayTopics(state.topics)
}

export function selectArticleById(state: AppState, id?: string): Article | undefined {
  if (!id) return undefined
  return state.articles.find((a) => a.id === id)
}

export function selectThemeById(state: AppState, id: string): StyleTheme | undefined {
  return state.styles.find((s) => s.id === id) ?? state.styles[0]
}

export function selectComplianceResult(article: Article, words: ComplianceWord[]): ComplianceResult {
  return article.compliance ?? runComplianceCheck(collectArticleText(article), words)
}

/** 供数据页/详情页直接取 xhs 卡片（不含 UI 依赖） */
export type { XhsCard }
