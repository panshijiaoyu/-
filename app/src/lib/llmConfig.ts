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
