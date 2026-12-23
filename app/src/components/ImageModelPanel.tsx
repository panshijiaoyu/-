import { useEffect, useState } from 'react'
import { AlertCircle, Check, CheckCircle2, ExternalLink, Image as ImageIcon, Loader2, RotateCcw } from 'lucide-react'
import { contentEngine, ENGINE_CHANGED_EVENT, type EngineStatus } from '../lib/engine'
import { IMAGE_PROVIDERS, matchImageProvider, type ImageProviderPreset } from '../lib/llmConfig'

/**
 * 图像生成模型配置面板（设置页）。
 * 硬约束：API Key 只提交给本机服务端并写入 app/.env.local，不回显、不入库；响应只回传脱敏后的 engine status。
 * 面板自身不保存任何配置，保存 / 清除后通过事件通知 EnginePanel 与其它页面刷新。
 */
export default function ImageModelPanel() {
  const [status, setStatus] = useState<EngineStatus | null>(null)
  const [inited, setInited] = useState(false)
  const [providerId, setProviderId] = useState('')
  const [baseUrl, setBaseUrl] = useState('')
  const [model, setModel] = useState('')
  const [size, setSize] = useState('1024x1536')
  const [apiKey, setApiKey] = useState('')
  const [saving, setSaving] = useState(false)
  const [clearing, setClearing] = useState(false)
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null)

  const load = () => {
    contentEngine.status().then(setStatus)
  }

  useEffect(() => {
    load()
    const onChanged = () => load()
    window.addEventListener(ENGINE_CHANGED_EVENT, onChanged)
    return () => window.removeEventListener(ENGINE_CHANGED_EVENT, onChanged)
  }, [])

  const cfg = status?.image
  const configured = Boolean(cfg?.configured)
  const currentBase = configured ? String(cfg?.baseUrl ?? '') : ''
  const currentModel = configured ? String(cfg?.model ?? '') : ''

  /** 首次拿到引擎状态时，用当前生效配置预填表单（只初始化一次，不覆盖用户编辑） */
  useEffect(() => {
    if (inited || status === null) return
    setInited(true)
    if (!configured) return
    const p = matchImageProvider(currentBase)
    setProviderId(p.id)
    setBaseUrl(currentBase)
    setModel(currentModel)
    setSize(String(cfg?.size || '1024x1536'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, inited])

  const activeProvider = IMAGE_PROVIDERS.find((p) => p.id === providerId)
  const modelOptions = Array.from(new Set([...(activeProvider?.models ?? []), ...(currentModel ? [currentModel] : [])]))
  const sizeOptions = Array.from(new Set([...(activeProvider?.sizes ?? []), currentModel ? String(cfg?.size || '1024x1536') : '1024x1536']))
  const sameBase = Boolean(currentBase) && baseUrl.trim().replace(/\/+$/, '') === currentBase.replace(/\/+$/, '')
  const keyPlaceholder = sameBase && configured ? '留空 = 沿用已保存的 Key（仅换模型 / 尺寸时）' : '粘贴该服务商的 API Key（更换接口地址必填）'

  const pickProvider = (p: ImageProviderPreset) => {
    setProviderId(p.id)
    setResult(null)
    if (p.id === 'custom') return
    const isCurrent = p.baseUrl.toLowerCase() === currentBase.toLowerCase()
    setBaseUrl(p.baseUrl)
    setModel(isCurrent ? currentModel || p.models[0] || '' : p.models[0] || '')
    setSize(isCurrent ? String(cfg?.size || p.sizes[0] || '1024x1536') : p.sizes[0] || '1024x1536')
  }

  const handleSave = async () => {
    if (saving || clearing) return
    setResult(null)
    const b = baseUrl.trim().replace(/\/+$/, '')
    const m = model.trim()
    const sz = size.trim() || '1024x1536'
    const k = apiKey.trim()
    if (!/^https?:\/\/[^\s/]+/i.test(b)) {
      setResult({ ok: false, msg: '接口地址需以 http:// 或 https:// 开头（如 https://ark.cn-beijing.volces.com/api/v3）' })
      return
    }
    if (!m) {
      setResult({ ok: false, msg: '请选择或填写图像模型名称' })
      return
    }
    if (!/^\d{2,4}x\d{2,4}$/.test(sz) && !/^[124]K$/i.test(sz)) {
      setResult({ ok: false, msg: '生成尺寸格式应为 宽x高（如 1024x1536），或服务商支持的分级（如 2K）' })
      return
    }
    if (!k && !(sameBase && configured)) {
      setResult({ ok: false, msg: '更换服务商 / 接口地址需要填写新的 API Key' })
      return
    }
    setSaving(true)
    try {
      const res = await contentEngine.setImageModel({ baseUrl: b, model: m, size: sz, apiKey: k || undefined })
      setApiKey('')
      setStatus(res.status)
      setResult({
        ok: true,
        msg: `已启用图像模型：${res.status.image?.model ?? m}（${res.status.image?.baseUrl ?? b} · ${res.status.image?.size ?? sz}）。生成配图时优先调用该模型，失败会自动降级为设计渲染器。`,
      })
      window.dispatchEvent(new Event(ENGINE_CHANGED_EVENT))
    } catch (err) {
      setResult({ ok: false, msg: `保存失败：${(err as Error).message}` })
    } finally {
      setSaving(false)
    }
  }

  const handleClear = async () => {
    if (saving || clearing) return
    setResult(null)
    setClearing(true)
    try {
      const res = await contentEngine.setImageModel({ clear: true })
      setApiKey('')
      setStatus(res.status)
      setProviderId('')
      setBaseUrl('')
      setModel('')
      setSize('1024x1536')
      setResult({ ok: true, msg: '已移除图像模型配置，配图恢复为内置设计渲染器（SVG 场景图）。' })
      window.dispatchEvent(new Event(ENGINE_CHANGED_EVENT))
    } catch (err) {
      setResult({ ok: false, msg: `移除失败：${(err as Error).message}` })
    } finally {
      setClearing(false)
    }
  }

  return (
    <section className="card card-pad">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ImageIcon size={16} className="text-[#C0392B]" />
          <span className="section-title">图像生成模型配置（生图 API，未配置用内置设计渲染器）</span>
          <span className={`chip text-[11px] ${configured ? 'bg-[#EDF7F1] text-[#1B7A43]' : 'bg-[#FDF8EE] text-[#9A6B18]'}`}>
            {configured ? `已启用 · ${cfg?.model ?? '图像模型'}` : '设计渲染器 SVG'}
          </span>
        </div>
        <span className="text-[11.5px] text-[#6B7280]">
          当前生效：
          {configured ? (
            <strong className="text-[#1B7A43]">{matchImageProvider(currentBase).label} · {cfg?.model} · {cfg?.size || '1024x1536'}</strong>
          ) : (
            <span className="text-[#9A6B18]">内置设计渲染器（banker-design-v1）</span>
          )}
        </span>
      </div>

      <p className="mt-1.5 text-[13px] leading-relaxed text-[#6B7280]">
        用于小红书知识卡的「场景科普配图」底图（3:4 竖版，文字始终由平台排版层叠加，避免模型写错汉字）。 未配置时使用内置设计渲染器输出
        SVG 场景图；配置后生成配图优先调用该图像模型，失败自动降级为设计渲染器并给出提示。 保存后写入服务端{' '}
        <code className="text-[#1F3A5F]">app/.env.local</code>（<code className="text-[#1F3A5F]">IMAGE_BASE_URL / IMAGE_API_KEY / IMAGE_MODEL / IMAGE_SIZE</code>）并立即生效，无需重启。
      </p>

      <div className="mt-3 rounded-xl border border-[#E6E8EC] bg-white p-3.5">
        <div className="text-[13px] font-semibold text-[#1F2933]">设置图像生成模型</div>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {IMAGE_PROVIDERS.map((p) => (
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
            <label className="label" htmlFor="wxops-image-model">模型名称</label>
            <input
              id="wxops-image-model"
              className="input"
              list="wxops-image-models"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder={activeProvider?.models[0] ?? '如 doubao-seedream-4-0-250828 / gpt-image-1 / 推理接入点 ep-xxxx'}
              autoComplete="off"
              spellCheck={false}
            />
            <datalist id="wxops-image-models">
              {modelOptions.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="label" htmlFor="wxops-image-base">接口地址（Base URL，OpenAI 兼容 Images Generations）</label>
            <input
              id="wxops-image-base"
              className="input break-all"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="https://ark.cn-beijing.volces.com/api/v3"
              autoComplete="off"
              spellCheck={false}
            />
          </div>
          <div>
            <label className="label" htmlFor="wxops-image-size">生成尺寸（宽x高，或服务商支持的 2K 等分级）</label>
            <input
              id="wxops-image-size"
              className="input"
              list="wxops-image-sizes"
              value={size}
              onChange={(e) => setSize(e.target.value)}
              placeholder="1024x1536"
              autoComplete="off"
              spellCheck={false}
            />
            <datalist id="wxops-image-sizes">
              {sizeOptions.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="label" htmlFor="wxops-image-key">
              API Key（只写入服务端 <code className="text-[#1F3A5F]">app/.env.local</code>，不回显、不入库）
            </label>
            <input
              id="wxops-image-key"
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
          <button type="button" className="btn-primary btn-sm" disabled={saving || clearing} onClick={handleSave}>
            {saving ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
            {saving ? '保存中…' : '保存并启用'}
          </button>
          {configured ? (
            <button type="button" className="btn-ghost btn-sm" disabled={saving || clearing} onClick={handleClear}>
              {clearing ? <Loader2 size={13} className="animate-spin" /> : <RotateCcw size={13} />}
              {clearing ? '移除中…' : '恢复设计渲染器（移除图像模型）'}
            </button>
          ) : null}
          {activeProvider?.keyUrl ? (
            <a href={activeProvider.keyUrl} target="_blank" rel="noreferrer" className="btn-ghost btn-sm">
              <ExternalLink size={13} /> 去 {activeProvider.label} 申请 Key
            </a>
          ) : null}
          <span className="text-[11px] leading-relaxed text-[#9AA3AF]">保存后立即生效，无需重启；生成配图见「小红书工坊 → 图集管理 → 批量生成配图 / 单张生成配图」。</span>
        </div>
        {activeProvider?.note ? <p className="mt-2 text-[11.5px] leading-relaxed text-[#9AA3AF]">{activeProvider.note}</p> : null}
        {result ? (
          <div className={`mt-2.5 flex items-start gap-2 rounded-lg px-3 py-2 text-[12px] leading-relaxed ${result.ok ? 'bg-[#EDF7F1] text-[#1B7A43]' : 'bg-[#FDF3F2] text-[#B42318]'}`}>
            {result.ok ? <CheckCircle2 size={14} className="mt-0.5 flex-none" /> : <AlertCircle size={14} className="mt-0.5 flex-none" />}
            <span>{result.msg}</span>
          </div>
        ) : null}
      </div>
    </section>
  )
}
