/**
 * 分方向每日选题编排（新需求：5 个方向各自维护当日 3 条带来源选题）。
 *
 * 存储：localStorage `daily_directions_v1`（命名空间 dailyDirections）
 *   = { [direction]: DirectionTopicPool }
 * 单一真源：池只存轻量索引 + 生成元数据，选题实体真源仍是 `wxops:v1.topics`。
 *
 * 与旧 `dailyTopics.ts`（混合 3 条、微信/小红书双端共用链路）互不影响：
 * 旧链路（XhsStudio / ensureDailyTopicsOnEnter）保持原样。
 */

import type { DailyTopicRef, DirectionTopicPool, DirectionTopicPools, GenEngine, Platform, PlatformFit, Topic } from '../types'
import { DAILY_TOPIC_COUNT, DEDUP_SIMILARITY, DEDUP_WINDOW_DAYS, judgeSourceTrust } from './config'
import { contentEngine } from './engine'
import { today } from './formatDate'
import { uid } from './id'
import { getNamespaced, setNamespaced } from './storage'
import {
  filterFreshTopics,
  focusForRotation,
  getRecentTitles,
  toPlatformFit,
  type HistoryTitle,
} from './dailyTopics'
import { directionLabel, isDirectionKey } from './topicDirections'

const NS = 'dailyDirections' as const

export interface EnsureDirectionOptions {
  force?: boolean
  platform?: 'all' | 'wechat' | 'xhs'
  focus?: string
  history?: HistoryTitle[]
  existingToday?: string[]
  existingTodayTopics?: Topic[]
}

export interface EnsureDirectionResult {
  pool: DirectionTopicPool
  topics: Topic[]
  generated: boolean
  message?: string
  /** 联网失败（区别于「本次未找到新选题」的空结果）；供界面展示失败终态与重试 */
  failed?: boolean
}

/* ------------------------------------------------------------------ *
 * 池读写（防御性归一化：损坏 / 缺失不抛错）
 * ------------------------------------------------------------------ */

function normalizeEngine(value: unknown): GenEngine {
  return value === 'llm' || value === 'rule' || value === 'template' || value === 'manual' || value === 'none' ? value : 'rule'
}

function normalizeRef(raw: unknown): DailyTopicRef | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Partial<DailyTopicRef>
  if (typeof r.topicId !== 'string' || !r.topicId) return null
  const sourceTrust = r.sourceTrust === 'authority' || r.sourceTrust === 'general' || r.sourceTrust === 'unknown' ? r.sourceTrust : 'unknown'
  const platformFit: PlatformFit =
    r.platformFit === 'WECHAT_ONLY' || r.platformFit === 'XHS_ONLY' || r.platformFit === 'BOTH' ? r.platformFit : 'BOTH'
  return {
    topicId: r.topicId,
    title: String(r.title ?? ''),
    sourceUrl: r.sourceUrl ? String(r.sourceUrl) : undefined,
    sourceTrust,
    platformFit,
    adopted: Boolean(r.adopted),
  }
}

function normalizePool(direction: string, raw: unknown): DirectionTopicPool | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const r = raw as Partial<DirectionTopicPool>
  const items = Array.isArray(r.items)
    ? r.items.map(normalizeRef).filter((x): x is DailyTopicRef => Boolean(x))
    : []
  return {
    schemaVersion: 1,
    date: String(r.date ?? ''),
    direction: String(r.direction ?? direction),
    generatedAt: String(r.generatedAt ?? ''),
    engine: normalizeEngine(r.engine),
    provider: String(r.provider ?? ''),
    model: r.model ? String(r.model) : undefined,
    degraded: Boolean(r.degraded),
    items,
    focusCursor: Number.isFinite(Number(r.focusCursor)) ? Number(r.focusCursor) : 0,
  }
}

/** 读取全部方向池（缺失 / 损坏返回 {}，每项归一化） */
export function readDirectionPools(): DirectionTopicPools {
  const raw = getNamespaced<Record<string, unknown> | null>(NS, null)
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  const out: DirectionTopicPools = {}
  Object.keys(raw).forEach((key) => {
    const pool = normalizePool(key, (raw as Record<string, unknown>)[key])
    if (pool) out[key] = pool
  })
  return out
}

export function readDirectionPool(direction: string): DirectionTopicPool | null {
  return readDirectionPools()[direction] ?? null
}

export function writeDirectionPool(pool: DirectionTopicPool): void {
  const pools = readDirectionPools()
  pools[pool.direction] = pool
  setNamespaced(NS, pools)
}

/** 该方向今日是否已有可用的非降级池 */
export function hasTodayDirectionPool(direction: string, pools?: DirectionTopicPools): boolean {
  const pool = (pools ?? readDirectionPools())[direction]
  return Boolean(pool && pool.date === today() && !pool.degraded && pool.items.length > 0)
}

/* ------------------------------------------------------------------ *
 * 生成
 * ------------------------------------------------------------------ */

function toPoolRef(t: Topic): DailyTopicRef {
  const fit = (t.platformFit ?? []).filter((p): p is Platform => p === 'wechat' || p === 'xhs')
  return {
    topicId: t.id,
    title: t.title,
    sourceUrl: t.sourceUrl,
    sourceTrust: judgeSourceTrust(t.sourceUrl),
    platformFit: toPlatformFit(fit.length ? fit : ['wechat']),
    adopted: false,
  }
}

/**
 * 确保某方向当日池可用；`force=true` 为换一批（已采纳项保留，只替换未采纳位）。
 * - 非 force 且当日池有效（非降级）→ 原样复用，不联网；
 * - 无新结果 → 不覆盖旧池（若旧池有效），返回明确 message；
 * - 联网异常 → 已有有效池则保留原池，否则写 degraded 空池（不伪造数据）。
 */
export async function ensureDirection(direction: string, opts: EnsureDirectionOptions = {}): Promise<EnsureDirectionResult> {
  if (!isDirectionKey(direction)) throw new Error(`未知的选题方向：${direction}`)

  const platform = opts.platform ?? 'all'
  const pools = readDirectionPools()
  const existing = pools[direction]
  const existingValid = Boolean(existing && existing.date === today() && existing.items.length > 0)
  const existingTodayTopics = opts.existingTodayTopics ?? []
  const topicById = new Map(existingTodayTopics.map((t) => [t.id, t]))

  if (!opts.force && existingValid && existing && !existing.degraded) {
    return { pool: existing, topics: [], generated: false }
  }

  let kept: DailyTopicRef[] = []
  let maxNew = DAILY_TOPIC_COUNT
  let rotation = 0
  let focus: string | undefined

  if (opts.force && existingValid && existing) {
    kept = existing.items.filter((item) => {
      const t = topicById.get(item.topicId)
      return item.adopted || t?.status === 'adopted'
    })
    maxNew = Math.max(0, DAILY_TOPIC_COUNT - kept.length)
    if (maxNew === 0) {
      return {
        pool: existing,
        topics: [],
        generated: false,
        message: '该方向今日 3 条选题均已采纳，暂无可替换的未采纳位',
      }
    }
    rotation = (existing.focusCursor ?? 0) + 1
    focus = opts.focus ?? focusForRotation(rotation)
  } else {
    maxNew = DAILY_TOPIC_COUNT
    rotation = 0
    focus = opts.focus ?? focusForRotation(0)
  }

  const recent = getRecentTitles(opts.history ?? [], DEDUP_WINDOW_DAYS)
  const seenTitles: string[] = [...recent, ...(opts.existingToday ?? [])]

  try {
    const res = await contentEngine.topics({
      platform,
      date: today(),
      count: maxNew,
      focus,
      exclude: recent,
      direction,
    })
    const engine: GenEngine = res.engine === 'llm' ? 'llm' : 'rule'
    const mapped: Topic[] = res.topics.map((t) => {
      const fitList = (t.platformFit ?? []).filter((p): p is Platform => p === 'wechat' || p === 'xhs')
      return {
        id: uid('tp'),
        title: t.title,
        angle: t.angle,
        score: t.score,
        reasons: t.reasons.slice(0, 3),
        platformFit: fitList.length ? fitList : ['wechat'],
        status: 'pending',
        date: today(),
        source: t.sourceLabel || `联网检索 · ${res.provider}`,
        category: t.category || directionLabel(direction),
        sourceUrl: t.sourceUrl,
        snippet: t.snippet,
        engine,
        basisTitle: t.basisTitle,
        direction: t.direction || direction,
      }
    })
    const fresh = filterFreshTopics(mapped, seenTitles, DEDUP_SIMILARITY).slice(0, maxNew)

    if (fresh.length === 0) {
      const message = '本次未找到新选题（7 天内或今日已推送过相近标题），请稍后再试'
      if (existingValid && existing) {
        return { pool: existing, topics: [], generated: false, message }
      }
      return {
        pool: {
          schemaVersion: 1,
          date: today(),
          direction,
          generatedAt: new Date().toISOString(),
          engine: 'rule',
          provider: '',
          degraded: false,
          items: [],
          focusCursor: rotation,
        },
        topics: [],
        generated: false,
        message,
      }
    }

    const freshRefs: DailyTopicRef[] = fresh.map(toPoolRef)
    const merged = [...kept, ...freshRefs].slice(0, DAILY_TOPIC_COUNT)
    const pool: DirectionTopicPool = {
      schemaVersion: 1,
      date: today(),
      direction,
      generatedAt: new Date().toISOString(),
      engine,
      provider: res.provider,
      model: res.model,
      degraded: false,
      items: merged,
      focusCursor: rotation,
    }
    const nextPools = readDirectionPools()
    nextPools[direction] = pool
    setNamespaced(NS, nextPools)
    return { pool, topics: fresh, generated: true }
  } catch (err) {
    const msg = (err as Error).message || '联网失败'
    if (existingValid && existing) {
      return { pool: existing, topics: [], generated: false, failed: true, message: `联网不可用，未生成新选题（${msg}）` }
    }
    const degraded: DirectionTopicPool = {
      schemaVersion: 1,
      date: today(),
      direction,
      generatedAt: new Date().toISOString(),
      engine: 'rule',
      provider: 'offline',
      degraded: true,
      items: [],
      focusCursor: rotation,
    }
    const nextPools = readDirectionPools()
    nextPools[direction] = degraded
    setNamespaced(NS, nextPools)
    return { pool: degraded, topics: [], generated: false, failed: true, message: `联网不可用，未生成新选题（${msg}）` }
  }
}
