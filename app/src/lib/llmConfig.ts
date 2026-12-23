/**
 * 大模型双轨配置引导（FR-73 / XF-14）
 *
 * 硬约束（FR-73 ④ / Q-30）：
 * - **key 不入库、不明文**：`llm_config_v1` 只存 `{ baseUrl, model, configuredAt, maskedHint }`；
 * - 完整 key 只能写在服务端 `app/.env.local`（前端读不到、不随导出包外泄）；
 * - 无 key 时必须明示「当前为规则引擎生成」，不得让用户误以为拿到真实大模型产物。
 */

import type { LlmConfig, Provenance } from '../types'
import type { EngineStatus } from './engine'
import { now } from './formatDate'
import { getNamespaced, setNamespaced } from './storage'

const DEFAULT_CONFIG: LlmConfig = {
  schemaVersion: 1,
  baseUrl: '',
  model: '',
  configuredAt: undefined,
  maskedHint: undefined,
}

/** 读取配置元数据（不含 key；缺失返回空配置） */
export function read(): LlmConfig {
  const raw = getNamespaced<Partial<LlmConfig> | null>('llmConfig', null)
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_CONFIG }
  return {
    schemaVersion: 1,
    baseUrl: String(raw.baseUrl ?? ''),
    model: String(raw.model ?? ''),
    configuredAt: raw.configuredAt ? String(raw.configuredAt) : undefined,
    maskedHint: raw.maskedHint ? String(raw.maskedHint) : undefined,
  }
}

/** 脱敏提示：前端永远拿不到完整 key，这里只写"已配置"语义 */
const MASKED_HINT = '****（仅存服务端 app/.env.local，前端不可见）'

/** 只持久化非敏感元数据（由引擎 status 派生） */
export function persistMeta(status: EngineStatus): LlmConfig {
  const llm = status.llm
  const next: LlmConfig = {
    schemaVersion: 1,
    baseUrl: llm?.configured ? String(llm.baseUrl ?? '') : '',
    model: llm?.configured ? String(llm.model ?? '') : '',
    configuredAt: llm?.configured ? read().configuredAt ?? now() : undefined,
    maskedHint: llm?.configured ? MASKED_HINT : undefined,
  }
  setNamespaced('llmConfig', next)
  return next
}

/** 常见 OpenAI 兼容大模型服务商预设（仅用于设置页带出接口地址与候选模型；不含任何密钥） */
export interface LlmProviderPreset {
  id: string
  label: string
  baseUrl: string
  models: string[]
  /** 该服务商 API Key 申请页 */
  keyUrl?: string
  note: string
}

export const LLM_PROVIDERS: LlmProviderPreset[] = [
  {
    id: 'deepseek',
    label: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com/v1',
    models: ['deepseek-chat', 'deepseek-reasoner'],
    keyUrl: 'https://platform.deepseek.com/api_keys',
    note: '深度求索官方 API；模型名也可直接填写控制台里可用的版本（如当前生效的模型）。',
  },
  {
    id: 'qwen',
    label: '通义千问',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    models: ['qwen-plus', 'qwen-max', 'qwen-turbo'],
    keyUrl: 'https://bailian.console.aliyun.com/',
    note: '阿里云百炼 OpenAI 兼容模式，使用百炼 API Key。',
  },
  {
    id: 'doubao',
    label: '豆包方舟',
    baseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
    models: [],
    keyUrl: 'https://console.volcengine.com/ark',
    note: '火山方舟：模型名填方舟控制台的模型 ID，或你的推理接入点 ID（ep-…）。',
  },
  {
    id: 'kimi',
    label: 'Kimi',
    baseUrl: 'https://api.moonshot.cn/v1',
    models: ['kimi-latest', 'moonshot-v1-8k', 'moonshot-v1-32k'],
    keyUrl: 'https://platform.moonshot.cn/console/api-keys',
    note: '月之暗面 Moonshot 开放平台。',
  },
  {
    id: 'zhipu',
    label: '智谱 GLM',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    models: ['glm-4-plus', 'glm-4-air', 'glm-4-flash'],
    keyUrl: 'https://open.bigmodel.cn/usercenter/apikeys',
    note: '智谱开放平台（BigModel）。',
  },
  {
    id: 'openai',
    label: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    models: ['gpt-4o-mini', 'gpt-4o'],
    keyUrl: 'https://platform.openai.com/api-keys',
    note: 'OpenAI 官方接口（需网络可访问）。',
  },
  {
    id: 'custom',
    label: '自定义',
    baseUrl: '',
    models: [],
    note: '任意 OpenAI 兼容 Chat Completions 端点（自建代理 / 本地模型均可，本地模型 Key 可填任意非空值如 ollama）。',
  },
]

/** 按接口地址匹配服务商预设（未命中返回「自定义」） */
export function matchLlmProvider(baseUrl: string): LlmProviderPreset {
  const norm = String(baseUrl ?? '').trim().replace(/\/+$/, '').toLowerCase()
  const hit = norm ? LLM_PROVIDERS.find((p) => p.id !== 'custom' && p.baseUrl.toLowerCase() === norm) : undefined
  return hit ?? LLM_PROVIDERS[LLM_PROVIDERS.length - 1]
}

/** 图像生成模型预设（OpenAI 兼容 Images Generations；仅用于设置页带出接口地址 / 候选模型 / 推荐尺寸，不含任何密钥） */
export interface ImageProviderPreset {
  id: string
  label: string
  baseUrl: string
  models: string[]
  sizes: string[]
  /** 该服务商 API Key 申请页 */
  keyUrl?: string
  note: string
}

export const IMAGE_PROVIDERS: ImageProviderPreset[] = [
  {
    id: 'doubao',
    label: '豆包 Seedream',
    baseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
    models: ['doubao-seedream-4-0-250828', 'doubao-seedream-3-0-t2i-250415'],
    sizes: ['1024x1536', '2K', '1024x1024'],
    keyUrl: 'https://console.volcengine.com/ark',
    note: '火山方舟 Images Generations：模型填方舟控制台的 Seedream 模型 ID 或推理接入点 ID（ep-…），尺寸可填宽x高或 2K。',
  },
  {
    id: 'zhipu',
    label: '智谱 CogView',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    models: ['cogview-4-250304', 'cogview-3-flash'],
    sizes: ['864x1152', '768x1344', '1024x1024'],
    keyUrl: 'https://open.bigmodel.cn/usercenter/apikeys',
    note: '智谱开放平台图像生成接口；864x1152 接近 3:4 竖版。',
  },
  {
    id: 'openai',
    label: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    models: ['gpt-image-1', 'dall-e-3'],
    sizes: ['1024x1536', '1024x1792', '1024x1024'],
    keyUrl: 'https://platform.openai.com/api-keys',
    note: 'gpt-image-1 推荐尺寸 1024x1536（竖版，展示时按 3:4 裁切）；dall-e-3 可选 1024x1792。',
  },
  {
    id: 'custom',
    label: '自定义',
    baseUrl: '',
    models: [],
    sizes: ['1024x1536'],
    note: '任意支持 POST {接口地址}/images/generations 的服务（返回 data[0].b64_json 或 data[0].url 即可）；本地模型 Key 可填任意非空值。',
  },
]

/** 按接口地址匹配图像模型服务商预设（未命中返回「自定义」） */
export function matchImageProvider(baseUrl: string): ImageProviderPreset {
  const norm = String(baseUrl ?? '').trim().replace(/\/+$/, '').toLowerCase()
  const hit = norm ? IMAGE_PROVIDERS.find((p) => p.id !== 'custom' && p.baseUrl.toLowerCase() === norm) : undefined
  return hit ?? IMAGE_PROVIDERS[IMAGE_PROVIDERS.length - 1]
}

/** `.env.local` 配置模板（设置页一键复制，FR-73 ⑤） */
export function envTemplate(): string {
  return [
    '# 复制到 app/.env.local（该文件不入库、不随导出包外泄）',
    '# 任意 OpenAI 兼容端点均可：DeepSeek / 通义千问 / 豆包方舟 / OpenAI …',
    'LLM_BASE_URL=https://api.deepseek.com/v1',
    'LLM_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
    'LLM_MODEL=deepseek-chat',
    '',
    '# 可选：联网检索增强（不配也可用必应中国免密钥检索）',
    '# TAVILY_API_KEY=',
    '# BOCHA_API_KEY=',
    '# SEARCH_PROVIDER=bing',
    '',
    '# 可选：图像模型（不配则用内置设计渲染器 SVG 兜底）',
    '# IMAGE_BASE_URL=',
    '# IMAGE_API_KEY=',
    '# IMAGE_MODEL=',
  ].join('\n')
}

/**
 * 引擎自检：把 status.llm 映射为统一的 Provenance。
 * - 已配置 → engine='llm'（真实大模型写稿）；
 * - 未配置 → engine='rule'（规则合成，UI 必须明示降级）。
 */
export function selfCheck(status?: EngineStatus | null): Provenance {
  const configured = Boolean(status?.llm?.configured)
  return {
    engine: configured ? 'llm' : 'rule',
    provider: configured ? String(status?.llm?.model ?? 'llm') : 'rule-engine',
  }
}

/** 写稿引擎自检文案（FR-73 ②/③，EnginePanel 与 Compose 共用） */
export function engineHint(status?: EngineStatus | null): { label: string; degraded: boolean; detail: string } {
  const configured = Boolean(status?.llm?.configured)
  if (!status || !status.available) {
    return {
      label: '写稿引擎：不可用（内容引擎未启动）',
      degraded: true,
      detail: '当前未检测到 /api/engine，无法联网生成与自动写稿；请通过 npm run dev / preview 启动。',
    }
  }
  if (!configured) {
    return {
      label: '写稿引擎：规则引擎（未配置大模型 key）',
      degraded: true,
      detail: '当前为规则引擎生成；如需更高质量，请在设置页复制 .env.local 模板并配置自有 key（费用自理）。',
    }
  }
  return {
    label: `写稿引擎：大模型（${status.llm?.model ?? 'llm'}）`,
    degraded: false,
    detail: `已配置大模型：${status.llm?.baseUrl ?? '—'}；key 仅存服务端 .env.local，前端不可见、不入库。`,
  }
}
