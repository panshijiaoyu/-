/**
 * 存储抽象层：一期使用 localStorage，二期可无缝切换到云端（把 adapter 换掉即可）。
 * key 约定：wxops:v1
 */

export const STORAGE_KEY = 'wxops:v1'

export interface StorageAdapter {
  /** 适配器名称，便于界面展示当前存储后端 */
  name: string
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

/** 内存适配器：SSR / 隐私模式 / 测试 时的兜底 */
export function createMemoryAdapter(): StorageAdapter {
  const store = new Map<string, string>()
  return {
    name: 'memory',
    getItem: (key) => (store.has(key) ? (store.get(key) as string) : null),
    setItem: (key, value) => {
      store.set(key, value)
    },
    removeItem: (key) => {
      store.delete(key)
    },
  }
}

/** 浏览器 localStorage 适配器（带异常兜底） */
export function createLocalAdapter(): StorageAdapter {
  const fallback = createMemoryAdapter()
  const available = (() => {
    try {
      const probe = '__wxops_probe__'
      window.localStorage.setItem(probe, '1')
      window.localStorage.removeItem(probe)
      return true
    } catch {
      return false
    }
  })()

  if (!available) return fallback

  return {
    name: 'localStorage',
    getItem: (key) => {
      try {
        return window.localStorage.getItem(key)
      } catch {
        return fallback.getItem(key)
      }
    },
    setItem: (key, value) => {
      try {
        window.localStorage.setItem(key, value)
      } catch {
        fallback.setItem(key, value)
      }
    },
    removeItem: (key) => {
      try {
        window.localStorage.removeItem(key)
      } catch {
        fallback.removeItem(key)
      }
    },
  }
}

let activeAdapter: StorageAdapter = typeof window === 'undefined' ? createMemoryAdapter() : createLocalAdapter()

export function getStorageAdapter(): StorageAdapter {
  return activeAdapter
}

/** 预留：后续接入云端存储时，注入新的 adapter */
export function setStorageAdapter(adapter: StorageAdapter): void {
  activeAdapter = adapter
}

/** 读取原始 JSON（用于数据管理里的导出/备份） */
export function readRawState(): string | null {
  return activeAdapter.getItem(STORAGE_KEY)
}

export const storageBackendName = (): string => activeAdapter.name

/* ==================================================================== *
 * 多命名空间持久化（AI 内容能力补齐 · 09 §4.4）
 *
 * 约束：
 * 1. `STORAGE_KEY = 'wxops:v1'`（version:2）保持不动，本期新增状态一律走独立 key，
 *    各自携带 `schemaVersion`，避免与既有 migrate 相互踩踏；
 * 2. 每个命名空间独立迁移钩子（NAMESPACE_MIGRATIONS），升级只影响自身；
 * 3. 读取失败 / 数据损坏一律回退 fallback 并重建，不抛错、不白屏。
 * ==================================================================== */

/** 6 个新增 localStorage 命名空间（全部独立 key，各带 schemaVersion:1） */
export const NAMESPACES = {
  /** 每日选题池：只存轻量索引 + 元数据，实体真源仍是 wxops:v1.topics */
  dailyTopics: 'daily_topics_v1',
  /** 分方向每日选题池：{ [direction]: DirectionTopicPool }（实体真源仍是 wxops:v1.topics） */
  dailyDirections: 'daily_directions_v1',
  /** 文章质量报告：{ [articleId]: QualityReport } */
  qualityReports: 'quality_reports_v1',
  /** 小红书精细化工作台：{ [topicId]: XhsWorkbench } */
  xhsWorkbench: 'xhs_workbench_v1',
  /** 素材清单本地覆盖态：{ enabledOverrides, syncedAt }（权威源仍是 public/generated/manifest.json） */
  assetManifest: 'asset_manifest_v1',
  /** LLM 配置元数据（不含 key） */
  llmConfig: 'llm_config_v1',
} as const

export type NamespaceName = keyof typeof NAMESPACES

/** 命名空间当前 schema 版本 */
export const NAMESPACE_SCHEMA_VERSION = 1

/** 命名空间落盘信封：{ schemaVersion, data } */
export interface NamespacedEnvelope<T> {
  schemaVersion: number
  data: T
}

/** 版本迁移钩子：输入旧版本原始数据，返回新版本数据 */
export type NamespaceMigration = (raw: unknown, fromVersion: number) => unknown

/**
 * 迁移钩子表（当前均为 v1 首版：仅做「裸数据 → 信封」兼容归一化）。
 * 后续版本升级只需在此登记 fromVersion → 新结构，不影响其它命名空间与 wxops:v1。
 */
export const NAMESPACE_MIGRATIONS: Record<NamespaceName, NamespaceMigration[]> = {
  dailyTopics: [(raw) => (raw && typeof raw === 'object' ? raw : null)],
  dailyDirections: [(raw) => (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {})],
  qualityReports: [(raw) => (raw && typeof raw === 'object' ? raw : {})],
  xhsWorkbench: [(raw) => (raw && typeof raw === 'object' ? raw : {})],
  assetManifest: [(raw) => (raw && typeof raw === 'object' ? raw : { enabledOverrides: {}, syncedAt: '' })],
  llmConfig: [(raw) => (raw && typeof raw === 'object' ? raw : { schemaVersion: 1, baseUrl: '', model: '' })],
}

function namespaceKey(name: NamespaceName): string {
  return NAMESPACES[name]
}

/** 读取命名空间原始字符串（损坏 / 不存在返回 null） */
function readNamespaceRaw(name: NamespaceName): string | null {
  try {
    return activeAdapter.getItem(namespaceKey(name))
  } catch {
    return null
  }
}

/**
 * 读取命名空间数据。
 * - 不存在 / 解析失败 → 返回 fallback（不抛错）；
 * - 旧版本（无信封 / schemaVersion 更低）→ 走迁移钩子归一化后返回新结构；
 * - 信封版本高于当前 → 视为不可读，回退 fallback（避免新版本数据被旧代码写坏）。
 */
export function getNamespaced<T>(name: NamespaceName, fallback: T): T {
  const raw = readNamespaceRaw(name)
  if (raw === null) return fallback
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return fallback
  }
  if (parsed === null || typeof parsed !== 'object') return fallback

  const envelope = parsed as Partial<NamespacedEnvelope<unknown>>
  const hasEnvelope = typeof envelope.schemaVersion === 'number' && 'data' in envelope

  if (hasEnvelope) {
    const version = envelope.schemaVersion as number
    if (version > NAMESPACE_SCHEMA_VERSION) return fallback
    if (version === NAMESPACE_SCHEMA_VERSION) {
      return (envelope.data as T) ?? fallback
    }
    // 低版本 → 逐级迁移
    let migrated: unknown = envelope.data
    const hooks = NAMESPACE_MIGRATIONS[name]
    for (let v = version; v < NAMESPACE_SCHEMA_VERSION; v += 1) {
      const hook = hooks[v - 1]
      if (hook) migrated = hook(migrated, v)
    }
    return (migrated as T) ?? fallback
  }

  // 无信封（历史裸数据）→ 走迁移钩子归一化
  let migrated: unknown = parsed
  const hooks = NAMESPACE_MIGRATIONS[name]
  for (let v = 0; v < NAMESPACE_SCHEMA_VERSION; v += 1) {
    const hook = hooks[v]
    if (hook) migrated = hook(migrated, v)
  }
  return (migrated as T) ?? fallback
}

/** 写入命名空间数据（自动包信封 + schemaVersion；失败静默，不阻断业务） */
export function setNamespaced<T>(name: NamespaceName, data: T): void {
  const envelope: NamespacedEnvelope<T> = { schemaVersion: NAMESPACE_SCHEMA_VERSION, data }
  try {
    activeAdapter.setItem(namespaceKey(name), JSON.stringify(envelope))
  } catch {
    // 配额满 / 隐私模式：静默降级（当前会话内存仍持有状态）
  }
}

/** 删除命名空间（重置 / 清理用） */
export function removeNamespaced(name: NamespaceName): void {
  try {
    activeAdapter.removeItem(namespaceKey(name))
  } catch {
    // 忽略
  }
}

/** 各命名空间的默认空值（清空 localStorage 后自动初始化用） */
export function namespaceDefaults(): Record<NamespaceName, unknown> {
  return {
    dailyTopics: null,
    dailyDirections: {},
    qualityReports: {},
    xhsWorkbench: {},
    assetManifest: { enabledOverrides: {}, syncedAt: '' },
    llmConfig: { schemaVersion: 1, baseUrl: '', model: '' },
  }
}

/**
 * 初始化缺失的命名空间（幂等）。
 * 清空 localStorage 后调用可保证 6 个命名空间自动就位，且完全不触碰 wxops:v1。
 * @returns 本次初始化（写入）的命名空间名称列表
 */
export function initNamespaces(): NamespaceName[] {
  const defaults = namespaceDefaults()
  const created: NamespaceName[] = []
  ;(Object.keys(NAMESPACES) as NamespaceName[]).forEach((name) => {
    const raw = readNamespaceRaw(name)
    if (raw === null) {
      setNamespaced(name, defaults[name])
      created.push(name)
    } else {
      // 已有数据：读一次触发迁移归一化，保证结构一致
      const value = getNamespaced<unknown>(name, defaults[name])
      if (value === null || value === undefined) {
        setNamespaced(name, defaults[name])
        created.push(name)
      }
    }
  })
  return created
}

/** 命名空间物理 key 一览（供数据管理 / 自检查看） */
export function namespaceKeyList(): string[] {
  return (Object.keys(NAMESPACES) as NamespaceName[]).map(namespaceKey)
}
