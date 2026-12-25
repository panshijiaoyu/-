/**
 * 每日自动 3 条选题编排（FR-71 / FR-74 / XF-12）
 *
 * 三档触发（Q-28 默认方案，无服务端 cron）：
 * 1. 主触发 · 登录即生成：进入选题页时 `ensureToday()`，若 `daily_topics_v1.date` ≠ 今日（本地时区）立即生成；
 * 2. 辅助 · 手动换一批：`refreshBatch()`，**只替换未采纳项**，已采纳 / 已写稿的一律保留；
 * 3. 可选 · 页面常驻跨天检查：`probeDateChange()` 每 6 小时（`config.DATE_CHECK_INTERVAL_HOURS`）比对日期。
 *
 * 单一真源：`daily_topics_v1` 只存**轻量索引 + 生成元数据**（topicId 关联），
 * 选题实体真源仍是 `wxops:v1.topics`；本模块返回实体数组交由 store 合并，绝不双写实体。
 *
 * 断网：返回 `degraded:true` 的池（items 为空）+ 明确 message，绝不用旧选题冒充当日新选题。
 */

import type { DailyTopicPool, DailyTopicRef, GenEngine, Platform, PlatformFit, SourceTrust, Topic } from '../types'
import {
  DAILY_TOPIC_COUNT,
  DEDUP_SIMILARITY,
  DEDUP_WINDOW_DAYS,
  SOURCE_STALE_DAYS,
  TOPIC_FOCUS_ROTATION,
  TOPIC_REFRESH_BACKFILL_ROUNDS,
  TOPIC_RETRY_COOLDOWN_MINUTES,
  judgeSourceTrust,
} from './config'
import { contentEngine } from './engine'
import { parseTime, today } from './formatDate'
import { uid } from './id'
import { getNamespaced, setNamespaced } from './storage'

/* ------------------------------------------------------------------ *
 * 标题归一化与相似度（纯函数，7 天去重用）
 * ------------------------------------------------------------------ */

/** 标题归一化：全半角统一 + 小写 + 去空白/标点/话题符号 */
export function normalizeTitle(title: string): string {
  return (title ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[#＃·•\-—_.,，。、:：;；!！?？"'“”‘’()（）[\]【】<>《》/\\|%％\s]/g, '')
}

/** 字符二元组集合（中文无需分词即可稳定比较） */
function bigrams(text: string): string[] {
  const grams: string[] = []
  for (let i = 0; i < text.length - 1; i += 1) grams.push(text.slice(i, i + 2))
  if (grams.length === 0 && text.length === 1) grams.push(text)
  return grams
}

/**
 * 标题相似度（0~1）：字符二元组 Dice 系数。
 * 用途：7 天窗口内相似度 ≥ `DEDUP_SIMILARITY`（默认 0.8）视为重复选题。
 */
export function similarity(a: string, b: string): number {
  const x = normalizeTitle(a)
  const y = normalizeTitle(b)
  if (!x || !y) return 0
  if (x === y) return 1
  const ga = bigrams(x)
  const gb = bigrams(y)
  if (ga.length === 0 || gb.length === 0) return 0
  const pool = [...gb]
  let overlap = 0
  ga.forEach((g) => {
    const idx = pool.indexOf(g)
    if (idx >= 0) {
      overlap += 1
      pool.splice(idx, 1)
    }
  })
  return (2 * overlap) / (ga.length + gb.length)
}

/** 候选标题是否与已有标题重复（相似度 ≥ 阈值） */
export function isDuplicateTitle(candidate: string, existing: string[], threshold = DEDUP_SIMILARITY): boolean {
  return existing.some((t) => similarity(candidate, t) >= threshold)
}

/**
 * 从候选中剔除与「既有标题」重复的条目（QA-R3-06）。
 * - `existingTitles` = 7 天窗口标题（不含今日）+ 当日已出现标题（`state.topics` 当日 + 当日池索引）；
 * - 同批次内部同样去重（先收下的标题进入 seen，后续相似候选一并剔除）；
 * - 判定沿用 `isDuplicateTitle`（归一化后相似度 ≥ `DEDUP_SIMILARITY` 视为重复）。
 */
export function filterFreshTopics<T extends { title: string }>(
  candidates: T[],
  existingTitles: string[],
  threshold = DEDUP_SIMILARITY,
): T[] {
  const seen = [...existingTitles]
  const fresh: T[] = []
  candidates.forEach((candidate) => {
    if (isDuplicateTitle(candidate.title, seen, threshold)) return
    fresh.push(candidate)
    seen.push(candidate.title)
  })
  return fresh
}

/* ------------------------------------------------------------------ *
 * 池读写（daily_topics_v1）
 * ------------------------------------------------------------------ */

const EMPTY_POOL = (): DailyTopicPool => ({
  schemaVersion: 1,
  date: '',
  generatedAt: '',
  engine: 'rule',
  provider: '',
  degraded: false,
  items: [],
  focusCursor: 0,
})

/** 读取当日池（结构损坏 / 缺失时返回空池，不抛错） */
export function readPool(): DailyTopicPool {
  const raw = getNamespaced<Partial<DailyTopicPool> | null>('dailyTopics', null)
  if (!raw || typeof raw !== 'object') return EMPTY_POOL()
  return {
    schemaVersion: 1,
    date: String(raw.date ?? ''),
    generatedAt: String(raw.generatedAt ?? ''),
    engine: (raw.engine as GenEngine) ?? 'rule',
    provider: String(raw.provider ?? ''),
    degraded: Boolean(raw.degraded),
    items: Array.isArray(raw.items) ? (raw.items as DailyTopicRef[]) : [],
    focusCursor: Number.isFinite(Number(raw.focusCursor)) ? Number(raw.focusCursor) : 0,
  }
}

export function writePool(pool: DailyTopicPool): void {
  setNamespaced('dailyTopics', pool)
}

/** 宽松解析时间戳（ISO 优先，其次 'YYYY-MM-DD[ HH:mm]'） */
function timeOf(value?: string): number {
  if (!value) return 0
  const iso = Date.parse(value)
  if (!Number.isNaN(iso)) return iso
  return parseTime(value)
}

/**
 * 降级冷却（QA-R3-01）：degraded 池在冷却窗口（`TOPIC_RETRY_COOLDOWN_MINUTES`）内
 * 不再自动重试联网，避免每次进页都重复打网络、重复失败。
 */
export function inRetryCooldown(pool: DailyTopicPool = readPool(), nowMs = Date.now()): boolean {
  if (!pool.degraded || pool.date !== today()) return false
  const at = timeOf(pool.generatedAt)
  if (!at) return false
  return nowMs - at < TOPIC_RETRY_COOLDOWN_MINUTES * 60 * 1000
}

/**
 * 是否需要（自动）重新生成当日选题：
 * - 跨天（池日期 ≠ 今天）→ 是；
 * - 当日已有可用条目 → 否；
 * - 当日为空（含 degraded）：冷却内 → 否（不重复打网络）；冷却外 → 是。
 */
export function probeDateChange(): boolean {
  const pool = readPool()
  if (pool.date !== today()) return true
  if (pool.items.length > 0) return false
  return !inRetryCooldown(pool)
}

/** 今日是否已生成可用的当日池（同日不重复生成，XF-12 ①） */
export function hasTodayPool(): boolean {
  const pool = readPool()
  return pool.date === today() && !pool.degraded && pool.items.length > 0
}

/* ------------------------------------------------------------------ *
 * 7 天去重窗口
 * ------------------------------------------------------------------ */

export interface HistoryTitle {
  title: string
  date: string
}

/**
 * 取最近 N 天（默认 7 天）的标题，作为 7 天去重依据。
 * **不含「今天」**（QA-R3-01）：当日上午刚生成的 3 条标题若进入 exclude，
 * 引擎在固定候选集下会被排空 → 换一批恒 0 条。需要包含今天时显式传 `includeToday = true`。
 */
export function getRecentTitles(history: HistoryTitle[], days = DEDUP_WINDOW_DAYS, includeToday = false): string[] {
  const base = parseTime(today()) || Date.now()
  const titles: string[] = []
  history.forEach((h) => {
    const t = parseTime(h.date)
    if (!t) return
    const diffDays = Math.floor((base - t) / 86400000)
    if (diffDays <= 0) {
      // 当日（或时钟偏差导致的未来日期）：默认不作为去重依据
      if (includeToday && diffDays === 0) titles.push(h.title)
      return
    }
    if (diffDays <= days) titles.push(h.title)
  })
  return titles
}

/* ------------------------------------------------------------------ *
 * 适配平台 / 可信度映射
 * ------------------------------------------------------------------ */

/** 选题适配平台 → PlatformFit（FR-63 / FR-71 ④） */
export function toPlatformFit(platformFit: Platform[]): PlatformFit {
  const hasWechat = platformFit.includes('wechat')
  const hasXhs = platformFit.includes('xhs')
  if (hasWechat && hasXhs) return 'BOTH'
  if (hasWechat) return 'WECHAT_ONLY'
  if (hasXhs) return 'XHS_ONLY'
  return 'BOTH'
}

/** 来源时效：超过阈值（默认 365 天）标「较旧来源」 */
export function isStaleSource(date?: string, staleDays = SOURCE_STALE_DAYS): boolean {
  const t = parseTime(date)
  if (!t) return false
  return (Date.now() - t) / 86400000 > staleDays
}

/** 选题来源可信度 */
export function topicTrust(sourceUrl?: string): SourceTrust {
  return judgeSourceTrust(sourceUrl)
}

/* ------------------------------------------------------------------ *
 * 生成（联网）
 * ------------------------------------------------------------------ */

export interface DailyTopicsOptions {
  platform?: 'wechat' | 'xhs' | 'all'
  focus?: string
  /** 既有选题（`wxops:v1.topics` 快照），用于 7 天去重（由 store 注入，避免反向依赖） */
  history?: HistoryTitle[]
  /** 强制重新生成（换一批） */
  force?: boolean
  /**
   * 候选轮换游标（QA-R3-01）：不传 `focus` 时按 `TOPIC_FOCUS_ROTATION[rotation - 1]` 轮换检索主题；
   * 0 表示首次生成（沿用引擎默认主题）。
   */
  rotation?: number
  /**
   * 当日已出现标题（QA-R3-06）：`state.topics` 中 `date === today()` 的标题 + 当前当日池索引标题。
   * 换一批合并去重依据：今日已推送过的标题不得在后续批次重复出现。
   */
  existingToday?: string[]
  /**
   * 当日可复用选题实体（QA-R3-06 / 降级自愈）：`state.topics` 中 `date === today()` 的实体。
   * 仅主触发 / 降级恢复路径使用：引擎候选命中这些标题时**复用既有实体**重建当日池索引，
   * 既不重复新建实体、也不产生重复标题。「换一批」不使用（换一批必须拿到真正的新候选）。
   */
  existingTodayTopics?: Topic[]
  /**
   * 本轮最多接受的新选题条数（QA-R3-06）：= `DAILY_TOPIC_COUNT` - 已采纳条数，
   * 避免「已采纳保留 + 3 条新增」溢出当日池上限（池内 ≤ 3 条、新增全进索引、无孤儿选题）。
   * 缺省 `DAILY_TOPIC_COUNT`。
   */
  maxNew?: number
}

export interface DailyTopicsResult {
  pool: DailyTopicPool
  /** 本次新生成的选题实体（供 store 合并进 wxops:v1.topics）；复用当日池时为空 */
  topics: Topic[]
  /** true = 本次真的联网生成；false = 复用当日池 / 未拿到新结果 / 降级 */
  generated: boolean
  /** 降级 / 错误说明（断网时非空） */
  message?: string
  /** true = 联网（网络 / 服务）失败；false 或空 = 仅未找到新选题 */
  failed?: boolean
}

const GEN_FALLBACK: GenEngine = 'rule'

/** 轮换游标 → 本轮检索主题（不依赖引擎补位，靠换主题换候选） */
export function focusForRotation(rotation: number): string | undefined {
  if (!Number.isFinite(rotation) || rotation <= 0) return undefined
  if (TOPIC_FOCUS_ROTATION.length === 0) return undefined
  return TOPIC_FOCUS_ROTATION[(Math.floor(rotation) - 1) % TOPIC_FOCUS_ROTATION.length]
}

/**
 * 生成当日 3 条选题（或复用当日池）。
 * - `force=false`：当日池已存在且未降级 → 直接复用（同日 3 次进入不重复生成）；
 * - `force=true`：换一批（候选按 `rotation` 轮换主题；已采纳项由 store 合并时保留）；
 * - **无新结果**：保留原池不变（不置 degraded、不清空 items），只返回说明；
 * - **联网异常**（catch）：才写 degraded 空池 + message，不伪造数据。
 */
export async function ensureToday(opts: DailyTopicsOptions = {}): Promise<DailyTopicsResult> {
  const pool = readPool()
  if (!opts.force && pool.date === today() && pool.items.length > 0 && !pool.degraded) {
    return { pool, topics: [], generated: false }
  }
  return generate(opts)
}

/** 无新结果（非联网异常）的统一说明：保留原池、不置 degraded */
const EMPTY_RESULT_MESSAGE = '本次未找到新选题（7 天内或今日已推送过相近标题），已保留当前选题，请稍后再试'

/** 本轮最多接受的新选题条数（非法 / 缺省回退 `DAILY_TOPIC_COUNT`，且不超过当日池上限） */
function resolveMaxNew(value?: number): number {
  const n = Number(value)
  if (!Number.isFinite(n) || n <= 0) return DAILY_TOPIC_COUNT
  return Math.min(DAILY_TOPIC_COUNT, Math.floor(n))
}

/** 单次联网检索：只负责把引擎返回转成选题实体（去重决策由调用方做） */
async function fetchOnce(
  platform: 'wechat' | 'xhs' | 'all',
  focus: string | undefined,
  recent: string[],
): Promise<{ engine: GenEngine; provider: string; topics: Topic[] }> {
  const res = await contentEngine.topics({
    platform,
    date: today(),
    count: DAILY_TOPIC_COUNT,
    focus,
    exclude: recent,
  })
  const engine: GenEngine = res.engine === 'llm' ? 'llm' : GEN_FALLBACK
  const topics: Topic[] = res.topics.map((t) => ({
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
  return { engine, provider: res.provider, topics }
}

/** 选题实体 → 当日池轻量索引（单一真源：实体写 `wxops:v1.topics`，池只存索引） */
function toPoolRef(t: Topic): DailyTopicRef {
  return {
    topicId: t.id,
    title: t.title,
    sourceUrl: t.sourceUrl,
    sourceTrust: topicTrust(t.sourceUrl),
    platformFit: toPlatformFit(t.platformFit),
    // 复用当日已采纳实体时保留「已采纳」标记（换一批仍需保留该条）
    adopted: t.status === 'adopted',
  }
}

/** 构建非降级当日池（`focusCursor` 记为本次轮换轮次） */
function buildPool(topics: Topic[], engine: GenEngine, provider: string, rotation: number): DailyTopicPool {
  return {
    schemaVersion: 1,
    date: today(),
    generatedAt: new Date().toISOString(),
    engine,
    provider,
    degraded: false,
    items: topics.map(toPoolRef),
    focusCursor: rotation,
  }
}

/** 写降级空池（仅真联网异常时调用；冷却窗口内不重复重试） */
function writeDegradedPool(rotation: number): DailyTopicPool {
  const degraded: DailyTopicPool = {
    schemaVersion: 1,
    date: today(),
    generatedAt: new Date().toISOString(),
    engine: GEN_FALLBACK,
    provider: 'offline',
    degraded: true,
    items: [],
    focusCursor: rotation,
  }
  writePool(degraded)
  return degraded
}

/**
 * 手动换一批（QA-R3-01 / QA-R3-06）：
 * - 主轮次 `rotation = 当日池 focusCursor + 1`（用户可见的轮换游标，每次换一批只推进 1）；
 * - 去重依据：7 天窗口（不含今日）+ 当日已出现标题 + 本轮已收下的标题（批内去重）；
 * - 去重后不足本轮名额时，按 `rotation + attempt` 继续轮换检索主题补位（最多 `TOPIC_REFRESH_BACKFILL_ROUNDS` 轮）；
 * - 仍不足则接受已有新增并返回 `message` 明确告知（**不置 degraded**）；
 * - 一条都没有：走空结果分支（保留原池 / 真联网异常才降级）。
 */
export async function refreshBatch(opts: DailyTopicsOptions = {}): Promise<DailyTopicsResult> {
  const pool = readPool()
  const cursor = pool.date === today() ? pool.focusCursor ?? 0 : 0
  const rotation = Number.isFinite(Number(opts.rotation)) ? Number(opts.rotation) : cursor + 1
  return refreshBatchWithBackfill({ ...opts, force: true, rotation })
}

async function refreshBatchWithBackfill(opts: DailyTopicsOptions & { rotation: number }): Promise<DailyTopicsResult> {
  const platform = opts.platform ?? 'all'
  const history = opts.history ?? []
  // 去重窗口只取「早于今天」的标题（QA-R3-01：当日标题不作为 exclude，避免候选被排空）
  const recent = getRecentTitles(history, DEDUP_WINDOW_DAYS)
  const baseRotation = opts.rotation
  const maxNew = resolveMaxNew(opts.maxNew)
  const roundLimit = Math.max(0, Math.floor(TOPIC_REFRESH_BACKFILL_ROUNDS))
  // 当日已出现标题（QA-R3-06）：`state.topics` 当日标题 + 当日池索引标题
  const seenTitles: string[] = [...recent, ...(opts.existingToday ?? [])]
  const collected: Topic[] = []
  let engine: GenEngine = GEN_FALLBACK
  let provider = ''
  let networkError: Error | null = null

  for (let attempt = 0; attempt <= roundLimit; attempt += 1) {
    const rotation = baseRotation + attempt
    // 首轮尊重调用方指定的 focus；补位轮按轮换游标换检索主题（换候选集合，不改 platform）
    const focus = attempt === 0 && opts.focus ? opts.focus : focusForRotation(rotation)
    try {
      const fetched = await fetchOnce(platform, focus, recent)
      engine = fetched.engine
      provider = fetched.provider
      const room = Math.max(0, maxNew - collected.length)
      const fresh = filterFreshTopics(fetched.topics, seenTitles, DEDUP_SIMILARITY).slice(0, room)
      fresh.forEach((t) => {
        collected.push(t)
        seenTitles.push(t.title)
      })
      if (collected.length >= maxNew) break
    } catch (err) {
      // 真联网异常：不再继续补位（保留「降级不静默」语义，避免无谓重试）
      networkError = err instanceof Error ? err : new Error(String(err))
      break
    }
  }

  if (collected.length === 0) {
    if (networkError) {
      const degraded = writeDegradedPool(baseRotation)
      return {
        pool: degraded,
        topics: [],
        generated: false,
        failed: true,
        message: `联网不可用，未生成新选题（${networkError.message || '联网失败'}）`,
      }
    }
    // 无新结果 ≠ 联网不可用：保留原池（degraded / items 均不动），不污染当日选题
    const current = readPool()
    return { pool: current, topics: [], generated: false, message: EMPTY_RESULT_MESSAGE }
  }

  const nextPool = buildPool(collected, engine, provider, baseRotation)
  writePool(nextPool)
  // 候选有限（补位轮换后仍不足本轮名额）：接受已有新增并明确告知，绝不置 degraded
  const message =
    collected.length < maxNew ? `本次新增 ${collected.length} 条新选题（候选有限，已保留当前选题）` : undefined
  return { pool: nextPool, topics: collected, generated: true, message }
}

async function generate(opts: DailyTopicsOptions): Promise<DailyTopicsResult> {
  const platform = opts.platform ?? 'all'
  const history = opts.history ?? []
  // 去重窗口只取「早于今天」的标题：当日上午已生成的 3 条不作为 exclude（QA-R3-01）
  const recent = getRecentTitles(history, DEDUP_WINDOW_DAYS)
  const rotation = Number.isFinite(Number(opts.rotation)) ? Number(opts.rotation) : 0
  const focus = opts.focus ?? focusForRotation(rotation)
  const maxNew = resolveMaxNew(opts.maxNew)
  // 当日已出现标题（QA-R3-06）：今日已推送过的标题不得再以新条目重复出现
  const existingTodayTitles = opts.existingToday ?? []
  // 当日可复用实体（降级自愈 / 池索引重建）：同标题候选复用既有实体，不新建实体
  const reusable = opts.existingTodayTopics ?? []
  const accepted: Topic[] = []
  const acceptedTitles: string[] = []
  const reusedIds = new Set<string>()

  try {
    const fetched = await fetchOnce(platform, focus, recent)
    // 逐条判定（保持引擎返回顺序）：7 天去重 → 批内去重 → 复用当日既有实体 → 当日已出现则丢弃
    fetched.topics.forEach((candidate) => {
      if (accepted.length >= maxNew) return
      // ① 7 天窗口（不含今日）内出现过 → 丢弃
      if (isDuplicateTitle(candidate.title, recent, DEDUP_SIMILARITY)) return
      // ② 本轮内重复 → 丢弃
      if (isDuplicateTitle(candidate.title, acceptedTitles, DEDUP_SIMILARITY)) return
      // ③ 命中「当日已有实体」→ 复用既有实体重建当日池索引（不新建实体、不产生重复标题；降级自愈）
      const hit = reusable.find((t) => !reusedIds.has(t.id) && similarity(candidate.title, t.title) >= DEDUP_SIMILARITY)
      if (hit) {
        reusedIds.add(hit.id)
        accepted.push(hit)
        acceptedTitles.push(hit.title)
        return
      }
      // ④ 与当日已出现标题重复且无可复用实体 → 丢弃（QA-R3-06）
      if (isDuplicateTitle(candidate.title, existingTodayTitles, DEDUP_SIMILARITY)) return
      accepted.push(candidate)
      acceptedTitles.push(candidate.title)
    })

    if (accepted.length === 0) {
      // 无新结果 ≠ 联网不可用：保留原池（degraded / items 均不动），不污染当日选题
      const current = readPool()
      return { pool: current, topics: [], generated: false, message: EMPTY_RESULT_MESSAGE }
    }

    const nextPool = buildPool(accepted, fetched.engine, fetched.provider, rotation)
    writePool(nextPool)
    // 只返回新建的选题实体（复用实体已在 wxops:v1.topics 中，不重复写入）
    const freshTopics = accepted.filter((t) => !reusedIds.has(t.id))
    return { pool: nextPool, topics: freshTopics, generated: true }
  } catch (err) {
    const msg = (err as Error).message || '联网失败'
    // 只有真正的联网异常才置 degraded（写空池，冷却窗口内不重复重试）
    const degraded = writeDegradedPool(rotation)
    return {
      pool: degraded,
      topics: [],
      generated: false,
      failed: true,
      message: `联网不可用，未生成新选题（${msg}）`,
    }
  }
}
