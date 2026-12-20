/**
 * 场景化素材库编排层（FR-79 ~ FR-82 / XF-17 / XF-18）
 *
 * 职责（唯一命中判定处，引擎零改动）：
 * - `loadManifest()`：读取权威源 `public/generated/manifest.json`；
 * - `query(scene, palette)`：按 6×5 矩阵检索可用素材；
 * - `resolve()`：**命中优先 AI 素材**（`/generated/*.png`，provider='imagegen-asset'）；
 * - `resolveAsset()`：未命中才调用引擎 `contentEngine.image()`（design-svg 兜底），
 *   命中判断只在本文档实现，页面 / 引擎内禁止出现第二套；
 * - `mergeEnabledOverrides()`：localStorage `asset_manifest_v1` 仅存 enabled 覆盖，权威以文件为准；
 * - `specCheck()`：3:4 / ≥720×960 / 单图体积阈值（可配置，V-05 待核实）。
 *
 * 容错：manifest.json 尚未生成 / 为空 / 格式异常时，一律返回空清单并走 design-svg 兜底，
 * 不抛错、不白屏。
 */

import type {
  AssetManifest,
  AssetManifestEntry,
  PaletteKey,
  ResolvedAsset,
  SceneKey,
} from '../types'
import { IMAGE_SPEC, MANIFEST_URL, PALETTE_KEYS, SCENE_KEYS } from './config'
import { contentEngine } from './engine'
import { getNamespaced, setNamespaced } from './storage'

/** localStorage：仅存 enabled 覆盖态与同步时间 */
export interface AssetManifestOverrides {
  enabledOverrides: Record<string, boolean>
  syncedAt: string
}

const EMPTY_MANIFEST: AssetManifest = { schemaVersion: 1, generatedAt: '', entries: [] }

/** manifest 中「无文字」约束的常见写法（任一命中即视为合规） */
const NO_TEXT_PATTERN = /(no\s*text|no\s*letters|no\s*numbers|no\s*watermark|text[- ]?free|without\s+text|无文字|无字母|无数字|不含文字|不要出现任何文字|禁止.*文字)/i

let cache: AssetManifest = EMPTY_MANIFEST
let loaded = false
let lastError: string | undefined

/* ------------------------------------------------------------------ *
 * 读取 / 缓存
 * ------------------------------------------------------------------ */

/** 同步快照（SSR 与首屏渲染用；未加载时为空清单，UI 走兜底分支） */
export function getManifestSnapshot(): AssetManifest {
  return cache
}

/** 最近一次加载的错误信息（供 UI 明示「素材清单未就绪」） */
export function getManifestError(): string | undefined {
  return lastError
}

export function isManifestLoaded(): boolean {
  return loaded
}

/** 测试 / 本地注入用：直接指定清单 */
export function setManifest(manifest: AssetManifest): void {
  cache = mergeEnabledOverrides(manifest)
  loaded = true
  lastError = undefined
}

function isScene(v: unknown): v is SceneKey {
  return typeof v === 'string' && (SCENE_KEYS as readonly string[]).includes(v)
}

function isPalette(v: unknown): v is PaletteKey {
  return typeof v === 'string' && (PALETTE_KEYS as readonly string[]).includes(v)
}

/**
 * 单条目入库校验（§7.2）：
 * 必要字段齐全 + `hasText === false` + prompt 含 no text 约束 + scene/palette 合法。
 */
export function isEntryValid(entry: Partial<AssetManifestEntry>): boolean {
  if (!entry || typeof entry.id !== 'string' || !entry.id.trim()) return false
  if (typeof entry.url !== 'string' || !entry.url.trim()) return false
  if (!isScene(entry.scene) || !isPalette(entry.palette)) return false
  if (entry.hasText !== false) return false
  if (typeof entry.prompt !== 'string' || !NO_TEXT_PATTERN.test(entry.prompt)) return false
  if (typeof entry.width !== 'number' || typeof entry.height !== 'number') return false
  return true
}

/** 归一化一条 manifest 条目（补默认值，保证下游读取安全） */
export function normalizeEntry(raw: Partial<AssetManifestEntry>): AssetManifestEntry {
  return {
    id: String(raw.id ?? ''),
    url: String(raw.url ?? ''),
    scene: raw.scene as SceneKey,
    palette: raw.palette as PaletteKey,
    kind: raw.kind === 'cover' || raw.kind === 'scene' ? raw.kind : 'content',
    orientation: '3:4',
    width: Number(raw.width ?? IMAGE_SPEC.width),
    height: Number(raw.height ?? IMAGE_SPEC.height),
    source: raw.source === 'user-upload' || raw.source === 'design-svg' ? raw.source : 'imagegen',
    model: String(raw.model ?? 'unknown'),
    hasText: false,
    prompt: String(raw.prompt ?? ''),
    generatedAt: String(raw.generatedAt ?? ''),
    enabled: raw.enabled !== false,
    version: Number(raw.version ?? 1),
  }
}

/**
 * 把 localStorage 的 enabled 覆盖合并进清单（文件为权威源，覆盖只影响 enabled）。
 * 覆盖优先：本地显式禁用 / 启用会覆盖文件中的 enabled 字段。
 */
export function mergeEnabledOverrides(manifest: AssetManifest): AssetManifest {
  const overrides = readOverrides().enabledOverrides
  if (!overrides || Object.keys(overrides).length === 0) return manifest
  return {
    ...manifest,
    entries: manifest.entries.map((e) =>
      Object.prototype.hasOwnProperty.call(overrides, e.id) ? { ...e, enabled: Boolean(overrides[e.id]) } : e,
    ),
  }
}

/**
 * 加载权威源 manifest.json（幂等 + 容错）。
 * 文件不存在 / 非 JSON / 网络失败 → 返回空清单（不回退旧数据冒充，不抛错）。
 */
export async function loadManifest(force = false): Promise<AssetManifest> {
  if (loaded && !force) return cache
  if (typeof fetch !== 'function') {
    cache = EMPTY_MANIFEST
    loaded = true
    lastError = '当前环境不支持 fetch，素材清单未加载'
    return cache
  }
  try {
    const res = await fetch(MANIFEST_URL, { cache: 'no-store' })
    if (!res.ok) throw new Error(`manifest ${res.status}`)
    const text = await res.text()
    const parsed = JSON.parse(text) as Partial<AssetManifest>
    const rawEntries = Array.isArray(parsed.entries) ? parsed.entries : []
    // 先按原始字段校验（hasText 恒 false / prompt 含 no text），再归一化补默认值
    const entries = rawEntries
      .filter((e) => isEntryValid(e as Partial<AssetManifestEntry>))
      .map((e) => normalizeEntry(e as Partial<AssetManifestEntry>))
    cache = mergeEnabledOverrides({
      schemaVersion: 1,
      generatedAt: String(parsed.generatedAt ?? ''),
      entries,
    })
    loaded = true
    lastError = undefined
  } catch (err) {
    cache = { ...EMPTY_MANIFEST, entries: [] }
    loaded = true
    lastError = (err as Error).message || '素材清单加载失败'
  }
  return cache
}

/* ------------------------------------------------------------------ *
 * enabled 覆盖（localStorage）
 * ------------------------------------------------------------------ */

export function readOverrides(): AssetManifestOverrides {
  const raw = getNamespaced<Partial<AssetManifestOverrides>>('assetManifest', { enabledOverrides: {}, syncedAt: '' })
  return {
    enabledOverrides: raw && typeof raw.enabledOverrides === 'object' && raw.enabledOverrides ? { ...raw.enabledOverrides } : {},
    syncedAt: String(raw?.syncedAt ?? ''),
  }
}

/** 写 enabled 覆盖（禁用后该素材不参与命中；文件仍是权威源） */
export function setEnabledOverride(id: string, enabled: boolean): AssetManifestOverrides {
  const current = readOverrides()
  const next: AssetManifestOverrides = {
    enabledOverrides: { ...current.enabledOverrides, [id]: enabled },
    syncedAt: new Date().toISOString(),
  }
  setNamespaced('assetManifest', next)
  cache = { ...cache, entries: cache.entries.map((e) => (e.id === id ? { ...e, enabled } : e)) }
  return next
}

/* ------------------------------------------------------------------ *
 * 检索
 * ------------------------------------------------------------------ */

/** 按场景 + 配色检索（默认只返回 enabled 的条目） */
export function query(scene: SceneKey, palette: PaletteKey, includeDisabled = false): AssetManifestEntry[] {
  return cache.entries.filter(
    (e) => (includeDisabled || e.enabled) && e.scene === scene && e.palette === palette,
  )
}

/** 矩阵中该组合是否已有 AI 素材（UI 用于标记「已有 AI 素材 / 仅设计渲染兜底」） */
export function hasAsset(scene: SceneKey, palette: PaletteKey): boolean {
  return query(scene, palette).length > 0
}

/** 已入库（合规）素材总数 / 矩阵覆盖率（供素材中心与自检展示） */
export function manifestStats(): { total: number; enabled: number; imagegen: number; coveredCombos: number } {
  const entries = cache.entries
  const combos = new Set(entries.filter((e) => e.enabled && e.source === 'imagegen').map((e) => `${e.scene}__${e.palette}`))
  return {
    total: entries.length,
    enabled: entries.filter((e) => e.enabled).length,
    imagegen: entries.filter((e) => e.source === 'imagegen').length,
    coveredCombos: combos.size,
  }
}

/* ------------------------------------------------------------------ *
 * 规格质检（FR-82 / V-04 / V-05）
 * ------------------------------------------------------------------ */

function ratioMatches(width: number, height: number): boolean {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return false
  return Math.abs(width / height - 3 / 4) < 0.01
}

/**
 * 规格质检：3:4、≥720×960、单图体积 ≤ 可配置阈值。
 * bytes 未知（如远端未测量）时只校验比例与分辨率。
 */
export function specCheck(width: number, height: number, bytes?: number): boolean {
  if (!ratioMatches(width, height)) return false
  if (width < IMAGE_SPEC.minWidth || height < IMAGE_SPEC.minHeight) return false
  if (typeof bytes === 'number' && Number.isFinite(bytes) && bytes > IMAGE_SPEC.maxBytes) return false
  return true
}

/** 单条 manifest 条目的规格质检 */
export function entrySpecCheck(entry: AssetManifestEntry, bytes?: number): boolean {
  if (!entry || entry.hasText !== false) return false
  if (entry.orientation !== IMAGE_SPEC.orientation && !ratioMatches(entry.width, entry.height)) return false
  return specCheck(entry.width, entry.height, bytes)
}

/* ------------------------------------------------------------------ *
 * 素材解析（命中优先，唯一判定处）
 * ------------------------------------------------------------------ */

function toResolved(entry: AssetManifestEntry): ResolvedAsset {
  return {
    url: entry.url,
    provider: 'imagegen-asset',
    source: 'imagegen',
    entry,
    fallback: false,
    width: entry.width,
    height: entry.height,
    model: entry.model,
  }
}

/** 未命中时的设计渲染兜底描述（同步；由 resolveAsset 补真实 SVG 地址） */
function fallbackDescriptor(): ResolvedAsset {
  return {
    url: '',
    provider: 'design-svg',
    source: 'design-svg',
    entry: undefined,
    fallback: true,
    width: IMAGE_SPEC.width,
    height: IMAGE_SPEC.height,
    model: 'banker-design-v1',
  }
}

/**
 * 同步解析：命中 AI 素材 → 返回 `/generated/*.png`（provider='imagegen-asset'）；
 * 未命中 → 返回 `fallback:true` 的 design-svg 描述（url 为空，需走 `resolveAsset` 让引擎渲染）。
 */
export function resolve(scene: SceneKey, palette: PaletteKey): ResolvedAsset {
  // 命中规则（PRD §4.3）：仅 `source='imagegen'` 且 `enabled=true` 且规格达标者参与命中
  const valid = query(scene, palette).filter((e) => e.source === 'imagegen' && entrySpecCheck(e))
  if (valid.length > 0) return toResolved(valid[0])
  return fallbackDescriptor()
}

/**
 * 显式「重新渲染设计 SVG」（FR-77 ②）：不走素材命中，直接请求引擎 design 渲染器。
 * 仅用于用户主动要求重渲染的场景；自动路径一律走 `resolveAsset()`（命中优先 AI 素材）。
 */
export async function renderDesignSvg(
  scene: SceneKey,
  palette: PaletteKey,
  opts: ResolveAssetOptions = {},
): Promise<ResolvedAsset> {
  try {
    const res = await contentEngine.image({
      prompt: opts.prompt ?? `${scene} ${palette} 场景化科普竖版配图（无文字）`,
      kind: opts.kind,
      scene,
      palette,
      title: opts.title,
      lines: opts.lines,
      badge: opts.badge,
    })
    return {
      url: res.url,
      provider: 'design-svg',
      source: 'design-svg',
      entry: undefined,
      fallback: true,
      width: IMAGE_SPEC.width,
      height: IMAGE_SPEC.height,
      model: res.model,
    }
  } catch (err) {
    lastError = (err as Error).message || '设计渲染失败'
    return fallbackDescriptor()
  }
}

export interface ResolveAssetOptions {
  /** 卡片类型的兜底提示（传给引擎 image 接口） */
  kind?: string
  /** 标题（传给引擎 image 接口） */
  title?: string
  /** 正文行（传给引擎 image 接口） */
  lines?: string[]
  /** 卡片编号（传给引擎 image 接口） */
  badge?: string
  /** 生图提示词（未命中时透传给引擎） */
  prompt?: string
}

/**
 * 异步解析（**唯一**允许触发引擎兜底的入口）：
 * 命中 AI 素材 → 直接返回素材（不调用引擎）；未命中 → 调用 `contentEngine.image()` 走 design-svg。
 */
export async function resolveAsset(
  scene: SceneKey,
  palette: PaletteKey,
  opts: ResolveAssetOptions = {},
): Promise<ResolvedAsset> {
  const direct = resolve(scene, palette)
  if (!direct.fallback) return direct
  try {
    const res = await contentEngine.image({
      prompt: opts.prompt ?? `${scene} ${palette} 场景化科普竖版配图（无文字）`,
      kind: opts.kind,
      scene,
      palette,
      title: opts.title,
      lines: opts.lines,
      badge: opts.badge,
    })
    return {
      url: res.url,
      provider: 'design-svg',
      source: 'design-svg',
      entry: undefined,
      fallback: true,
      width: IMAGE_SPEC.width,
      height: IMAGE_SPEC.height,
      model: res.model,
    }
  } catch (err) {
    // 引擎不可用（纯静态托管 / 断网）：仍返回兜底描述，由 UI 明示"待生成"
    lastError = (err as Error).message || '配图生成失败'
    return fallbackDescriptor()
  }
}
