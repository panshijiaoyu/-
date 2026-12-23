import { useEffect, useState } from 'react'
import { AlertCircle, Check, CheckCircle2, ClipboardCopy, ExternalLink, KeyRound, Loader2, RefreshCw, Sparkles } from 'lucide-react'
import type { LlmConfig } from '../types'
import { contentEngine, ENGINE_CHANGED_EVENT, type EngineStatus } from '../lib/engine'
import { engineHint, envTemplate, LLM_PROVIDERS, matchLlmProvider, type LlmProviderPreset } from '../lib/llmConfig'
import { shortDateTime } from '../lib/formatDate'

interface Props {
  status: EngineStatus | null
  config: LlmConfig
  /** 保存成功后回传最新引擎状态（父级同步 llmConfig 元数据并刷新 EnginePanel） */
  onChanged?: (status: EngineStatus) => void
}

/**
 * 大模型双轨配置引导（FR-73）。
 * 硬约束：key 不入库、不明文；
 * - 页面内「切换大模型」只把新 key 提交给本机服务端，由服务端写入 app/.env.local 并热生效；
 * - 响应只回传播脱敏状态（无 key），这里只展示非敏感元数据与状态自检。
 */
export default function LlmConfigHint({ status, config, onChanged }: Props) {
  const [copied, setCopied] = useState(false)
  const hint = engineHint(status)
  const template = envTemplate()

  /* ---------------- 切换大模型表单 ---------------- */
  const currentBase = status?.llm?.configured ? status.llm.baseUrl : config.baseUrl
  const currentModel = status?.llm?.configured ? status.llm.model : config.model
  const [inited, setInited] = useState(false)
  const [providerId, setProviderId] = useState('')
  const [baseUrl, setBaseUrl] = useState('')
  const [model, setModel] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [saving, setSaving] = useState(false)
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null)

  /** 首次拿到引擎状态时，用当前生效配置预填表单（只初始化一次，不覆盖用户编辑） */
  useEffect(() => {
    if (inited || status === null) return
    setInited(true)
    const p = matchLlmProvider(currentBase)
    setProviderId(p.id)
    setBaseUrl(currentBase || p.baseUrl)
    setModel(currentModel || p.models[0] || '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, inited])

  const activeProvider = LLM_PROVIDERS.find((p) => p.id === providerId)
  const modelOptions = Array.from(new Set([...(activeProvider?.models ?? []), ...(currentModel ? [currentModel] : [])]))
  const sameBase = Boolean(currentBase) && baseUrl.trim().replace(/\/+$/, '') === currentBase.replace(/\/+$/, '')
  const keyPlaceholder = sameBase ? '留空 = 沿用已保存的 Key（仅切换模型时）' : '粘贴新服务商的 API Key（更换接口地址必填）'

  const pickProvider = (p: LlmProviderPreset) => {
    setProviderId(p.id)
    setResult(null)
    if (p.id === 'custom') return
    const isCurrent = p.baseUrl.toLowerCase() === String(currentBase || '').toLowerCase()
    setBaseUrl(p.baseUrl)
    // 选回当前生效的服务商时保留当前模型名，避免把可用模型改掉
    setModel(isCurrent ? currentModel || p.models[0] || '' : p.models[0] || '')
  }

  const handleSave = async () => {
    if (saving) return
    setResult(null)
    const b = baseUrl.trim().replace(/\/+$/, '')
    const m = model.trim()
    const k = apiKey.trim()
    if (!/^https?:\/\/[^\s/]+/i.test(b)) {
      setResult({ ok: false, msg: '接口地址需以 http:// 或 https:// 开头（如 https://api.deepseek.com/v1）' })
      return
    }
    if (!m) {
      setResult({ ok: false, msg: '请选择或填写模型名称' })
      return
    }
    if (!k && !(sameBase && currentBase && (status?.llm?.configured ?? Boolean(config.baseUrl)))) {
      setResult({ ok: false, msg: '更换服务商 / 接口地址需要填写新的 API Key' })
      return
    }
    setSaving(true)
    try {
      const res = await contentEngine.setLlm({ baseUrl: b, model: m, apiKey: k || undefined })
      setApiKey('')
      const st = res.status
      setResult({
        ok: true,
        msg: `已切换：${st.llm?.model ?? m}（${st.llm?.baseUrl ?? b}）。后续写稿 / 选题 / 笔记拆解立即使用新模型，无需重启。`,
      })
      onChanged?.(st)
      if (typeof window !== 'undefined') window.dispatchEvent(new Event(ENGINE_CHANGED_EVENT))
    } catch (err) {
      setResult({ ok: false, msg: `切换失败：${(err as Error).message}` })
    } finally {
      setSaving(false)
    }
  }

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

      {/* 页面内切换大模型：写入 app/.env.local 并热生效 */}
      <div className="mt-3 rounded-xl border border-[#E6E8EC] bg-white p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-[#1F2933]">
            <RefreshCw size={14} className="text-[#1F3A5F]" /> 切换大模型
          </div>
          <span className="text-[11.5px] text-[#6B7280]">
            当前生效：
            {status?.llm?.configured ? (
              <strong className="text-[#1B7A43]">{matchLlmProvider(currentBase).label} · {status.llm.model}</strong>
            ) : (
              <span className="text-[#9A6B18]">未配置（规则引擎）</span>
            )}
          </span>
        </div>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {LLM_PROVIDERS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => pickProvider(p)}
              className={`rounded-full border px-3 py-1 text-[12px] transition-colors ${
                providerId === p.id
                  ? 'border-[#1F3A5F] bg-[#EEF3F9] font-medium text-[#1F3A5F]'
                  : 'border-[#E6E8EC] bg-white text-[#3A4655] hover:border-[#C9D3DF] hover:bg-[#F9FAFC]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
          <div>
            <label className="label" htmlFor="wxops-llm-model">模型名称</label>
            <input
              id="wxops-llm-model"
              className="input"
              list="wxops-llm-models"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder={activeProvider?.models[0] ?? '如 deepseek-chat / qwen-plus / ep-xxxx'}
              autoComplete="off"
              spellCheck={false}
            />
            <datalist id="wxops-llm-models">
              {modelOptions.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="label" htmlFor="wxops-llm-base">接口地址（Base URL，OpenAI 兼容）</label>
            <input
              id="wxops-llm-base"
              className="input break-all"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="https://api.deepseek.com/v1"
              autoComplete="off"
              spellCheck={false}
            />
          </div>
          <div className="lg:col-span-2">
            <label className="label" htmlFor="wxops-llm-key">
              API Key（只写入服务端 <code className="text-[#1F3A5F]">app/.env.local</code>，不回显、不入库）
            </label>
            <input
              id="wxops-llm-key"
              className="input"
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={keyPlaceholder}
              autoComplete="new-password"
              spellCheck={false}
            />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" className="btn-primary btn-sm" disabled={saving} onClick={handleSave}>
            {saving ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
            {saving ? '保存中…' : '保存并切换'}
          </button>
          {activeProvider?.keyUrl ? (
            <a href={activeProvider.keyUrl} target="_blank" rel="noreferrer" className="btn-ghost btn-sm">
              <ExternalLink size={13} /> 去 {activeProvider.label} 申请 Key
            </a>
          ) : null}
          <span className="text-[11px] leading-relaxed text-[#9AA3AF]">
            保存后立即生效，顶部引擎状态与写稿 / 选题 / 笔记拆解随即改用新模型。
          </span>
        </div>
        {activeProvider?.note ? <p className="mt-2 text-[11.5px] leading-relaxed text-[#9AA3AF]">{activeProvider.note}</p> : null}
        {result ? (
          <div className={`mt-2.5 flex items-start gap-2 rounded-lg px-3 py-2 text-[12px] leading-relaxed ${result.ok ? 'bg-[#EDF7F1] text-[#1B7A43]' : 'bg-[#FDF3F2] text-[#B42318]'}`}>
            {result.ok ? <CheckCircle2 size={14} className="mt-0.5 flex-none" /> : <AlertCircle size={14} className="mt-0.5 flex-none" />}
            <span>{result.msg}</span>
          </div>
        ) : null}
      </div>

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
