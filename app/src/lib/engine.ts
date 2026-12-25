import type { Block, GenEngine, XhsCardKind, XhsSceneKey, WebSource } from '../types'

/* ------------------------------------------------------------------ *
 * 内容引擎客户端：调用同源 /api/engine/*（由 Vite dev/preview 中间件提供）
 * 纯静态托管（无引擎服务）时，status 会返回 available:false，调用方需优雅降级。
 * ------------------------------------------------------------------ */

export interface EngineStatus {
  ok: boolean
  available: boolean
  time?: string
  search?: {
    active: string | null
    providers: Array<{ id: string; label: string; ready: boolean; note: string }>
  }
  llm?: { configured: boolean; model: string; baseUrl: string; note: string }
  image?: { configured: boolean; model: string; baseUrl?: string; size?: string; fallback: string; fallbackModel: string; note: string }
  error?: string
}

/** 引擎大模型配置变更事件：设置页保存后通知 EnginePanel / XhsStudio 等刷新状态 */
export const ENGINE_CHANGED_EVENT = 'wxops:engine-changed'

export interface LlmSaveResponse {
  ok: true
  /** 服务端返回的脱敏状态（不含任何 API Key） */
  status: EngineStatus
}

export interface ImageSaveResponse {
  ok: true
  /** 服务端返回的脱敏状态（不含任何 API Key） */
  status: EngineStatus
}

export interface SearchResponse {
  ok: true
  provider: string
  query: string
  tookMs: number
  items: Array<WebSource & { site: string; snippet: string }>
}

export interface GeneratedTopic {
  title: string
  angle: string
  category: string
  platformFit: Array<'wechat' | 'xhs'>
  score: number
  reasons: string[]
  sourceLabel: string
  sourceUrl: string
  basisTitle: string
  snippet: string
  engine: GenEngine
  /** 所属选题方向 key（分方向生成时返回） */
  direction?: string
}

export interface TopicsResponse {
  ok: true
  engine: GenEngine
  model?: string
  provider: string
  queries: string[]
  failures: string[]
  tookMs: number
  topics: GeneratedTopic[]
  /** 分方向生成时回传方向 key */
  direction?: string
}

export interface GeneratedCard {
  kind: XhsCardKind
  title: string
  lines: string[]
  layout: 'knowledge' | 'editorial' | 'magazine' | 'minimal' | 'notebook' | 'data'
  scene: XhsSceneKey
  palette: 'navy-gold' | 'ink-teal' | 'crimson-cream' | 'violet-mist' | 'forest-sand'
  imagePrompt: string
  imageStatus: 'idle'
  module?: 'cover' | 'points' | 'steps' | 'tips' | 'avoid' | 'checklist' | 'summary'
  moduleLabel?: string
  moduleIcon?: 'spark' | 'list' | 'steps' | 'tip' | 'alert' | 'check' | 'book'
  numbered?: boolean
  tip?: string
  highlights?: string[]
}

export interface GeneratedNote {
  title: string
  coverTitle: string
  body: string
  tags: string[]
  cards: GeneratedCard[]
  layout: string
}

export interface NoteResponse {
  ok: true
  engine: GenEngine
  model?: string
  warning?: string
  tookMs: number
  note: GeneratedNote
}

export interface GeneratedArticle {
  title: string
  blocks: Block[]
  /** 大模型自然行文原文（新契约 content；旧 blocks 输出时缺省） */
  content?: string
  facts: Array<{ claim: string; sourceName: string; sourceUrl: string; anchor: string }>
  xhs?: { coverTitle: string; tags: string[]; cards: GeneratedCard[]; layout: string }
}

export interface ArticleResponse {
  ok: true
  engine: GenEngine
  model?: string
  provider: string
  warning?: string
  tookMs: number
  sources: Array<{ n: number; title: string; url: string; site: string; snippet: string; date?: string }>
  article: GeneratedArticle
  /**
   * 仅失败响应（未配置大模型 / 大模型写稿失败 / 合规红线丢弃）携带。
   * 服务端返回 `{ ok:false, engine:'none', error }`（HTTP 200），由 request() 统一转成
   * `new Error(obj.error)` 抛出，绝不会作为成功响应进入调用方。
   */
  error?: string
}

export interface ImageResponse {
  ok: true
  url: string
  model: string
  provider: string
  fallback: boolean
  warning?: string
}

const BASE = '/api/engine'
const DEFAULT_TIMEOUT = 20000

export class EngineUnavailableError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'EngineUnavailableError'
  }
}

async function request<T>(path: string, init: RequestInit, timeoutMs = DEFAULT_TIMEOUT): Promise<T> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(`${BASE}${path}`, { ...init, signal: ctrl.signal })
    const text = await res.text()
    let data: unknown
    try {
      data = JSON.parse(text)
    } catch {
      // 网关 502 / 504 等会返回 HTML 错误页；静态托管时 /api 可能回退到 index.html（200 但非 JSON）
      if (!res.ok) throw new Error(`内容引擎暂时不可用（HTTP ${res.status}），请稍后重试`)
      throw new EngineUnavailableError('内容引擎未启动（未检测到 /api/engine 响应）')
    }
    const obj = data as { ok?: boolean; error?: string }
    if (!res.ok || obj.ok === false) throw new Error(obj.error || `引擎返回 ${res.status}`)
    return data as T
  } catch (err) {
    if (err instanceof EngineUnavailableError) throw err
    const e = err as Error
    if (e.name === 'AbortError') throw new Error('请求超时，请稍后重试')
    if (e instanceof TypeError) throw new EngineUnavailableError('内容引擎未启动或不可达')
    throw e
  } finally {
    clearTimeout(timer)
  }
}

function post<T>(path: string, body: unknown, timeoutMs?: number): Promise<T> {
  return request<T>(
    path,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body ?? {}),
    },
    timeoutMs,
  )
}

export const contentEngine = {
  /** 引擎状态（永不抛错：不可用时返回 available:false） */
  async status(): Promise<EngineStatus> {
    try {
      const data = await request<Omit<EngineStatus, 'available'>>('/status', { method: 'GET' }, 6000)
      return { ...data, available: true }
    } catch (err) {
      return { ok: false, available: false, error: (err as Error).message }
    }
  },
  /** 切换大模型：服务端写回 app/.env.local 并热生效；apiKey 只随请求提交，不回传、不入库 */
  async setLlm(input: { baseUrl: string; apiKey?: string; model: string }): Promise<LlmSaveResponse> {
    const data = await post<{ ok: true; status: Omit<EngineStatus, 'available'> }>('/llm', input, 20000)
    return { ...data, status: { ...data.status, available: true } }
  },
  /** 设置 / 清除图像生成模型：服务端写回 app/.env.local 并热生效；apiKey 只随请求提交，不回传、不入库 */
  async setImageModel(input: { baseUrl?: string; apiKey?: string; model?: string; size?: string; clear?: boolean }): Promise<ImageSaveResponse> {
    const data = await post<{ ok: true; status: Omit<EngineStatus, 'available'> }>('/image-model', input, 20000)
    return { ...data, status: { ...data.status, available: true } }
  },
  search(query: string, count = 8): Promise<SearchResponse> {
    return post<SearchResponse>('/search', { query, count }, 30000)
  },
  topics(input: {
    platform?: 'wechat' | 'xhs' | 'all'
    date?: string
    count?: number
    focus?: string
    exclude?: string[]
    /** 选题方向 key（不传则沿用旧版混合 3 条链路） */
    direction?: string
  }): Promise<TopicsResponse> {
    // 单方向联网 + 大模型改写真实耗时可达 100s+（daily 方向实测 105s），超时留足 180s
    return post<TopicsResponse>('/topics', input, 180000)
  },
  article(input: {
    topic: { title: string; angle?: string; category?: string }
    platform: 'wechat' | 'xhs'
    sources?: WebSource[]
    query?: string
  }): Promise<ArticleResponse> {
    return post<ArticleResponse>('/article', input, 120000)
  },
  xhs(input: {
    title: string
    lines: string[]
    facts?: Array<{ claim: string; sourceName: string; sourceUrl: string }>
    links?: WebSource[]
    layout?: string
  }): Promise<NoteResponse> {
    return post<NoteResponse>('/xhs', input, 120000)
  },
  image(input: {
    prompt: string
    kind?: string
    scene?: string
    palette?: string
    title?: string
    lines?: string[]
    badge?: string
  }): Promise<ImageResponse> {
    return post<ImageResponse>('/image', input, 150000)
  },
}
