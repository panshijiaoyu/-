import { useState } from 'react'
import { Check, ClipboardCopy, KeyRound, Sparkles } from 'lucide-react'
import type { LlmConfig } from '../types'
import type { EngineStatus } from '../lib/engine'
import { engineHint, envTemplate } from '../lib/llmConfig'
import { shortDateTime } from '../lib/formatDate'

interface Props {
  status: EngineStatus | null
  config: LlmConfig
}

/**
 * 大模型双轨配置引导（FR-73）。
 * 硬约束：key 不入库、不明文；这里只提供 `.env.local` 模板复制与状态自检。
 */
export default function LlmConfigHint({ status, config }: Props) {
  const [copied, setCopied] = useState(false)
  const hint = engineHint(status)
  const template = envTemplate()

  const handleCopy = () => {
    try {
      void navigator.clipboard.writeText(template)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  return (
    <section className="card card-pad">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles size={16} className="text-[#9A6B18]" />
          <span className="section-title">大模型能力配置引导（双轨：规则兜底 / 自带 key）</span>
          <span className={`chip text-[11px] ${hint.degraded ? 'bg-[#FDF8EE] text-[#9A6B18]' : 'bg-[#EDF7F1] text-[#1B7A43]'}`}>
            {hint.degraded ? '规则引擎' : '大模型'}
          </span>
        </div>
        <button type="button" className="btn-ghost btn-sm" onClick={handleCopy}>
          {copied ? <Check size={13} /> : <ClipboardCopy size={13} />}
          {copied ? '已复制' : '复制 .env.local 模板'}
        </button>
      </div>

      <p className="mt-1.5 text-[13px] leading-relaxed text-[#6B7280]">
        {hint.detail}
      </p>

      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E6E8EC] bg-[#F9FAFC] p-3.5">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-[#1F2933]">
            <KeyRound size={14} className="text-[#1F3A5F]" /> 当前配置（非敏感元数据）
          </div>
          <div className="mt-2 space-y-1 text-[12px] text-[#3A4655]">
            <div>
              写稿引擎：<span className="font-medium">{status?.llm?.configured ? `大模型（${config.model || status.llm.model}）` : '规则引擎（未配置 key）'}</span>
            </div>
            <div className="break-all">接口地址：{config.baseUrl || status?.llm?.baseUrl || '—'}</div>
            <div>模型：{config.model || status?.llm?.model || '—'}</div>
            <div>配置时间：{config.configuredAt ? shortDateTime(config.configuredAt) : '—'}</div>
            <div className="break-all text-[11.5px] text-[#9AA3AF]">
              key 提示：{config.maskedHint ?? '未配置'}
            </div>
          </div>
          <p className="mt-2 text-[11.5px] leading-relaxed text-[#9AA3AF]">
            重要：完整 key 只写在服务端 <code>app/.env.local</code>，不写入 localStorage、不明文展示、不随导出包外泄。
          </p>
        </div>

        <div className="rounded-xl border border-[#E6E8EC] p-3.5">
          <div className="text-[13px] font-semibold text-[#1F2933]">配置模板（复制后写入 app/.env.local）</div>
          <pre className="mt-2 max-h-[210px] overflow-auto rounded-lg bg-[#1F2933] p-3 text-[11px] leading-relaxed text-[#E6E8EC]">
            {template}
          </pre>
        </div>
      </div>
    </section>
  )
}
