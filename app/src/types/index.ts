/**
 * 全局数据类型定义（银行人金融考证与职业成长 · 双平台内容运营平台）
 * 约束：Article.blocks 内不存任何样式字段，样式完全由 StyleTheme 的 CSS 变量注入。
 */

export type Platform = 'wechat' | 'xhs'

export type ArticleStatus =
  | 'DRAFT'
  | 'FACT_CHECKED'
  | 'COMPLIANCE_PASSED'
  /** 质量门禁未达标（FR-72）：四口径机检任一不通过 */
  | 'DRAFT_QUALITY_FAIL'
  | 'HUMAN_REVIEWED'
  | 'READY'
  | 'SCHEDULED'
  | 'PUBLISHED'
  | 'REJECTED'

export type Role = 'ADMIN' | 'EDITOR' | 'VIEWER'

/** 事实核查条目：每个事实性论断必须绑定权威来源 */
export interface FactItem {
  id: string
  /** 论断原文 */
  claim: string
  /** 来源名称，如「中国银行业协会」 */
  sourceName: string
  /** 来源链接 */
  sourceUrl: string
  status: 'verified' | 'unverified' | 'disputed'
  /** 正文锚点，如 [src:1] */
  anchor: string
}

export type BlockType = 'heading' | 'paragraph' | 'quote' | 'list' | 'image' | 'divider' | 'callout'

/** 结构化正文块（无任何样式字段） */
export interface Block {
  id: string
  type: BlockType
  text?: string
  items?: string[]
  caption?: string
  /** 关联的事实锚点，如 ['[src:1]'] */
  factRefs?: string[]
  /** 仅 image 块使用：图片地址（内容，不是样式） */
  imageUrl?: string
}

export interface ComplianceHit {
  word: string
  group: string
  /** 'block' 高危硬阻断 / 'warn' 提示 */
  level: string
  /** 上下文片段 */
  context: string
}

export interface ComplianceResult {
  level: 'pass' | 'warn' | 'block'
  hits: ComplianceHit[]
  checkedAt?: string
}

/* ------------------------------------------------------------------ *
 * 联网内容引擎 / 小红书图集精细化
 * ------------------------------------------------------------------ */

/**
 * 单个内容任务的生成引擎：
 * - llm=大模型（公众号写稿唯一引擎，自由行文）
 * - rule=规则合成（仅小红书选题 / 笔记拆解兜底；公众号写稿已无规则模板稿）
 * - template=本地模板池，manual=人工
 * - none=未配置大模型 / 写稿失败（对应 ok:false 的失败响应，不落库）
 */
export type GenEngine = 'llm' | 'rule' | 'template' | 'manual' | 'none'

/** 联网检索来源条目 */
export interface WebSource {
  title: string
  url: string
  /** 站点中文名，如「中国银行业协会」 */
  site?: string
  snippet?: string
  /** 发布日期或相对时间（来自搜索结果） */
  date?: string
}

/** 文章生成元数据（非结构性字段：不参与指纹，不影响状态机） */
export interface GenerationMeta {
  engine: GenEngine
  model?: string
  searchProvider?: string
  query?: string
  generatedAt: string
  sources?: WebSource[]
}

export type XhsCardKind = 'cover' | 'content' | 'scene'
export type XhsCardLayout = 'knowledge' | 'editorial' | 'magazine' | 'minimal' | 'notebook' | 'data'
export type XhsSceneKey = 'bank-hall' | 'desk-study' | 'exam-room' | 'growth-stairs' | 'data-chart' | 'city-finance'
export type XhsPaletteKey = 'navy-gold' | 'ink-teal' | 'crimson-cream' | 'violet-mist' | 'forest-sand'
/** 知识卡精华模块（自动从文章提取：封面 / 核心要点 / 实操步骤 / 实用贴士 / 避坑提醒 / 行动清单 / 一页总结） */
export type XhsModuleKey = 'cover' | 'points' | 'steps' | 'tips' | 'avoid' | 'checklist' | 'summary'
/** 知识卡简约线性扁平图标（内置 SVG 线性图标，不依赖 emoji） */
export type XhsModuleIcon = 'spark' | 'list' | 'steps' | 'tip' | 'alert' | 'check' | 'book'
export type ImageStatus = 'idle' | 'generating' | 'ready' | 'failed'

/**
 * 小红书图集卡片（精细化管理的最小单元）
 * 一张卡片 = 一条文案（标题/正文行）+ 一个版式 + 一个场景配图（AI 生成或手填 URL）
 */
export interface XhsCardPlan {
  id: string
  kind: XhsCardKind
  /** 卡片主标题（封面大字 / 内页小标题） */
  title: string
  /** 卡片正文行 */
  lines: string[]
  layout: XhsCardLayout
  /** 场景化配图场景 */
  scene: XhsSceneKey
  palette: XhsPaletteKey
  /** 知识卡（layout='knowledge'）：精华模块标识（封面 / 核心要点 / 实操步骤 / 实用贴士 / 避坑提醒 / 行动清单 / 一页总结） */
  module?: XhsModuleKey
  /** 知识卡：浅色标签块文案（默认取模块名，可改成文章小标题） */
  moduleLabel?: string
  /** 知识卡：简约线性扁平图标 */
  moduleIcon?: XhsModuleIcon
  /** 知识卡：正文行按步骤/流程编号展示 */
  numbered?: boolean
  /** 知识卡：浅色小贴士框文案 */
  tip?: string
  /** 知识卡：重点词（在标题与正文行中命中时高亮） */
  highlights?: string[]
  /** 生图提示词（可编辑后重新生成） */
  imagePrompt: string
  imageUrl?: string
  imageModel?: string
  imageProvider?: string
  imageStatus: ImageStatus
  imageError?: string
  /** 更新时间（仅展示） */
  updatedAt?: string
}

/** 小红书笔记扩展信息（Article.xhs） */
export interface XhsNote {
  tags: string[]
  coverTitle: string
  /** 新卡片默认版式 */
  layout?: XhsCardLayout
  /** 精细图集：为空时回退为按正文自动分页的文本卡片 */
  cards?: XhsCardPlan[]
  engine?: GenEngine
  generatedAt?: string
}

export interface Article {
  id: string
  title: string
  platform: Platform
  topicId?: string
  blocks: Block[]
  styleId: string
  styleOverrides?: Record<string, string>
  status: ArticleStatus
  facts: FactItem[]
  returnCount: number
  /** 最近一次退回修改的原因（人工填写，留痕展示用） */
  lastReturnReason?: string
  aiLabel: boolean
  aiLabelText?: string
  compliance?: ComplianceResult
  /** 人工确认质量达标留痕（绑定内容指纹；结构性变更时与 compliance/fingerprint 同清） */
  qualityOverride?: HumanOverride
  xhs?: XhsNote
  generation?: GenerationMeta
  createdAt: string
  updatedAt: string
  fingerprint?: string
  shareToken?: string
}

export interface Topic {
  id: string
  title: string
  angle: string
  score: number
  reasons: string[]
  platformFit: Platform[]
  status: 'pending' | 'adopted' | 'ignored'
  date: string
  source?: string
  category: string
  /** 联网检索命中的来源链接（模板池/参考情报选题没有） */
  sourceUrl?: string
  /** 联网检索命中的原文摘要 */
  snippet?: string
  /** 选题由哪种引擎产出 */
  engine?: GenEngine
  /** 来源文章标题 */
  basisTitle?: string
  /** 所属选题方向 key（见 lib/topicDirections.ts；旧选题 / 模板池可能没有） */
  direction?: string
}

export interface Reference {
  id: string
  title: string
  platform: Platform
  likes: number
  collects: number
  comments: number
  score: number
  tags: string[]
  summary: string
  credibility: '公开数据' | '示例数据'
  angleSuggest: string
}

export interface PublishRecord {
  id: string
  articleId: string
  platform: Platform
  title: string
  scheduledAt?: string
  publishedAt?: string
  status: 'scheduled' | 'published'
  exportType?: string
}

export interface MetricRecord {
  id: string
  articleId?: string
  title: string
  platform: Platform
  date: string
  /** 公众号：reads/likes/shares/followers；小红书：views/likes/comments/collects */
  fields: Record<string, number>
}

export interface StyleTheme {
  id: string
  name: string
  desc: string
  scene: string
  tokens: Record<string, string>
  swatch: string[]
}

/** 记录流水 */
export interface RecordLog {
  id: string
  time: string
  /** 选题 / 文章 / 核查 / 合规 / 复核 / 发布 / 数据 / 系统 */
  type: string
  title: string
  status: string
  operator: string
}

/** 回收站条目（软删除的记录流水；文章删除时附带文章快照，可还原） */
export interface RecycleItem {
  id: string
  deletedAt: string
  payload: RecordLog
  /** 被删除 / 清空的文章快照（单篇删除为 1 篇，清空全部为整批）；存在时可从回收站还原 */
  articles?: Article[]
}

export interface ComplianceWord {
  word: string
  group: string
  level: 'block' | 'warn'
}

export interface PlatformRule {
  key: string
  label: string
  value: string
  unit: string
  platform: Platform
  source: string
  verifyStatus: 'verified' | 'pending'
  note: string
}

export interface ImageAsset {
  id: string
  /** 外链 http(s) 地址或本地上传的 data:image/* 数据地址 */
  url: string
  name: string
  createdAt: string
  /** 标签，便于检索 */
  tags?: string[]
  /** 图片原始尺寸（本地上传时校验并记录） */
  width?: number
  height?: number
  /** 来源：外链 / 本地上传 */
  source?: 'url' | 'upload'
}

export interface BrandConfig {
  name: string
  primary: string
  accent: string
  slogan: string
}

export interface ToastMessage {
  id: string
  text: string
  kind: 'success' | 'error' | 'info' | 'warn'
}

/** 小红书卡片分页结果 */
export interface XhsCard {
  index: number
  /** cover 表示封面卡 */
  kind: 'cover' | 'content'
  title: string
  lines: string[]
}

/** 选题生成模板 */
export interface TopicTemplate {
  title: string
  angle: string
  category: string
  platformFit: Platform[]
  baseScore: number
  reasons: string[]
  source: string
}

/* ==================================================================== *
 * AI 内容能力补齐（第三次增量 · FR-70 ~ FR-82）
 * 约定：全部为增量追加，既有结构保持向后兼容；新增字段均可选或带默认值。
 * ==================================================================== */

/** 来源可信度等级：白名单（政府 / 央行 / 行业协会 / 权威媒体）/ 一般来源 / 未知 */
export type SourceTrust = 'authority' | 'general' | 'unknown'

/** 选题适配平台（FR-63 / FR-71） */
export type PlatformFit = 'WECHAT_ONLY' | 'XHS_ONLY' | 'BOTH'

/** 素材来源类型（FR-77 / FR-81） */
export type AssetSource = 'imagegen' | 'design-svg' | 'user-upload'

/** 场景键：取值必须与引擎 SERVER_SCENES 完全一致（禁止前端另建枚举） */
export type SceneKey = XhsSceneKey

/** 配色键：取值必须与引擎 SERVER_PALETTES 完全一致（禁止前端另建枚举） */
export type PaletteKey = XhsPaletteKey

/** 卡片类型（封面 / 内容 / 场景） */
export type CardKind = XhsCardKind

/**
 * 降级可观测：UI 徽标推导的唯一入参（H-19）
 * 任何降级（断网 / 无 key / 较旧来源 / 设计渲染 / 本地上传）都必须在此显式表达。
 */
export interface Provenance {
  /** 生成引擎：llm=真实大模型，rule=规则合成，template=模板池，manual=人工 */
  engine?: GenEngine
  /** 提供方：bing-cn / tavily / imagegen-asset / design-svg / user-upload ... */
  provider?: string
  /** 来源可信度 */
  source?: SourceTrust
  /** 来源超过时效阈值（默认 365 天） */
  stale?: boolean
}

/** 联网检索可观测结果（FR-70）—— search 接口返回的可视化包装 */
export interface SearchObservation {
  ok: boolean
  provider: string
  tookMs: number
  items: Array<
    WebSource & {
      site: string
      snippet: string
      trust: SourceTrust
      stale: boolean
      publishedAt?: string
    }
  >
  /** true = 联网失败走了缓存 / 内置知识（不得伪造为真实联网结果） */
  degraded: boolean
  degradedReason?: string
}

/** 每日选题池条目 —— 只存轻量索引与元数据，实体真源仍是 wxops:v1.topics */
export interface DailyTopicRef {
  /** 关联 wxops:v1.topics[].id（唯一真源） */
  topicId: string
  /** 标题快照（用于 7 天去重与展示） */
  title: string
  /** 无来源 → 禁用写稿（FR-71 ②） */
  sourceUrl?: string
  sourceTrust: SourceTrust
  platformFit: PlatformFit
  adopted: boolean
}

/** 每日选题池（localStorage: daily_topics_v1）—— 轻量索引 + 生成上下文，不存实体 */
export interface DailyTopicPool {
  schemaVersion: 1
  /** 本地时区 YYYY-MM-DD（日期锚） */
  date: string
  /** ISO 8601 */
  generatedAt: string
  engine: GenEngine
  provider: string
  /** true = 联网失败 / 走兜底，不冒充当日新选题 */
  degraded: boolean
  /** 固定 3 条 */
  items: DailyTopicRef[]
  /**
   * 「换一批」候选轮换游标（QA-R3-01）：每次换一批 +1，用于轮换检索主题
   * （`config.TOPIC_FOCUS_ROTATION`），让候选集合变化；缺省视为 0。
   */
  focusCursor?: number
}

/** 单个方向的当日选题池（localStorage: daily_directions_v1[direction]） */
export interface DirectionTopicPool {
  schemaVersion: 1
  /** 本地时区 YYYY-MM-DD（日期锚） */
  date: string
  /** 方向 key（news / daily / cert / growth / campus） */
  direction: string
  /** ISO 8601 */
  generatedAt: string
  engine: GenEngine
  provider: string
  model?: string
  /** true = 联网失败，空池占位，不冒充当日新选题 */
  degraded: boolean
  /** 固定 ≤3 条（轻量索引，实体真源仍是 wxops:v1.topics） */
  items: DailyTopicRef[]
  focusCursor: number
}

/** 分方向选题池集合：{ [direction]: DirectionTopicPool } */
export type DirectionTopicPools = Record<string, DirectionTopicPool>

/** 质量问题阈值（FR-72 / Q-31 可配置，统一在 lib/config.ts 落默认值） */
export interface QualityThreshold {
  /** 事实锚点覆盖率下限，默认 0.9 */
  anchorCoverageMin: number
  /** 正文非空下限，默认 1（大模型自由行文不设字数上下限，仅要求正文非空） */
  wordCountMin: number
  /** @deprecated 自由行文不设字数上限：0 表示不限制（保留字段兼容旧报告） */
  wordCountMax: number
  /** @deprecated 自由行文不限定小标题数量：0 表示不限制（保留字段兼容旧报告） */
  h2Min: number
  /** 已登记真实来源数量下限，默认 1 */
  sourceMin: number
  /** 来源时效阈值（天），默认 365 */
  staleDays: number
}

/** 单口径机检结果 */
export interface QualityCheckItem {
  key: 'anchorCoverage' | 'compliance' | 'wordCount' | 'structure'
  ok: boolean
  /** 人类可读说明，如「锚点覆盖 6/8=75% < 90%」 */
  detail: string
  /** 实测值（比例或计数） */
  measured?: number
  /** 阈值 */
  threshold?: number
}

/** 人工确认质量达标留痕（FR-72 ⑤） */
export interface HumanOverride {
  at: string
  operator: string
  note: string
  /** 留痕所绑定的内容指纹：正文再改即失效，杜绝绕过 */
  fingerprint: string
}

/** 文章质量报告（localStorage: quality_reports_v1 → { [articleId]: QualityReport }） */
export interface QualityReport {
  articleId: string
  schemaVersion: 1
  checkedAt: string
  engine: GenEngine
  fingerprint: string
  passed: boolean
  checks: QualityCheckItem[]
  /** 未达标项清单（FR-72 ①） */
  failures: string[]
  humanOverride?: HumanOverride
}

/** 文字层安全区（四边留白，单位 px，基于 1080×1440 画布） */
export interface SafeArea {
  top: number
  right: number
  bottom: number
  left: number
}

/** 文字层渲染参数：与底图分离，改字不重生成图（FR-80） */
export interface TextLayer {
  fontFamily: string
  fontSize: number
  color: string
  safeArea: SafeArea
  /** 文字与底色对比度（≥4.5:1，H-07 / H-11） */
  contrastRatio: number
}

/** 文字层文本（标题 / 正文行 / 编号），与底图分离存储（FR-80） */
export interface RenderText {
  title: string
  lines: string[]
}

/** 素材替换历史（FR-77 ④ 可回退） */
export interface AssetHistoryItem {
  assetId: string
  source: AssetSource
  replacedAt: string
  /** 替换前使用的素材（回退目标） */
  url?: string
}

/** 工作台卡片：文案（renderText / textLayer）与图片（assetId）分字段存储，互不覆盖 */
export interface WorkbenchCard extends XhsCardPlan {
  /** 卡片编号「01」…（FR-76） */
  badge: string
  /** 文字层文本，与底图分离（FR-80） */
  renderText: RenderText
  textLayer: TextLayer
  /** 当前使用素材（→ AssetManifestEntry.id） */
  assetId?: string
  assetSource: AssetSource
  /** 素材替换历史（最新在后） */
  assetHistory: AssetHistoryItem[]
  /** 素材规格质检结果（3:4 + ≥720×960 + 体积阈值） */
  specOk: boolean
}

/** 小红书精细化工作台（localStorage: xhs_workbench_v1 → { [topicId]: XhsWorkbench }） */
export interface XhsWorkbench {
  schemaVersion: 1
  /** 关联 daily_topics_v1.items[].topicId */
  topicId: string
  /** ≤20 字 */
  title: string
  /** ≤1000 字符 */
  body: string
  /** ≤10 个 */
  tags: string[]
  /** 5~18 张（含封面） */
  cards: WorkbenchCard[]
  complianceStatus: 'pass' | 'warn' | 'block'
  factStatus: 'consistent' | 'diff' | 'unchecked'
  aiLabelConfirmed: boolean
  updatedAt: string
}

/** 素材清单条目（权威源：public/generated/manifest.json） */
export interface AssetManifestEntry {
  /** = 文件名去扩展名 */
  id: string
  /** /generated/<filename> */
  url: string
  scene: SceneKey
  palette: PaletteKey
  kind: CardKind
  orientation: '3:4'
  width: number
  height: number
  source: AssetSource
  /** 图像模型标识 / 'banker-design-v1' */
  model: string
  /** 恒 false（FR-80：底图不含任何文字） */
  hasText: boolean
  /** 生成 prompt（含 no text 约束，可审计） */
  prompt: string
  generatedAt: string
  enabled: boolean
  version: number
}

/** 素材清单（文件形态） */
export interface AssetManifest {
  schemaVersion: 1
  generatedAt: string
  entries: AssetManifestEntry[]
}

/** 已解析的素材（命中 imagegen 或回退 design-svg） */
export interface ResolvedAsset {
  url: string
  provider: 'imagegen-asset' | 'design-svg' | 'user-upload'
  source: AssetSource
  /** 命中的 manifest 条目（design-svg 兜底时为空） */
  entry?: AssetManifestEntry
  /** 是否走了兜底（true = 未命中 AI 素材库） */
  fallback: boolean
  width: number
  height: number
  model?: string
}

/** LLM 配置元数据（localStorage: llm_config_v1）—— 只存非敏感字段，key 仅存 app/.env.local */
export interface LlmConfig {
  schemaVersion: 1
  /** 脱敏展示用（来自 status.llm.baseUrl） */
  baseUrl: string
  model: string
  configuredAt?: string
  /** 形如 'sk-****abcd'，禁止存完整 key */
  maskedHint?: string
}

/** 小红书导出包完整性自检结果（FR-78） */
export interface ExportCheckResult {
  ok: boolean
  /** 缺失的 6 类文件 / 要素 */
  missing: string[]
  /** 阻断原因（比例 / 张数 / 字数 / 合规 / 一致性 / AI 标识） */
  reasons: string[]
  /** 预期文件名：01-cover.png … NN-card.png + 5 个文本件 */
  files: string[]
}
