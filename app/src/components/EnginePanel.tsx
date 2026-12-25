import { useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle2, Globe, Image as ImageIcon, Layers, Loader2, Search, Server, Sparkles, WifiOff } from 'lucide-react'
import { contentEngine, ENGINE_CHANGED_EVENT, type EngineStatus } from '../lib/engine'
import { engineHint } from '../lib/llmConfig'
import { useAppStore } from '../store/useAppStore'
import { ASSET_MATRIX_SIZE } from '../lib/config'

/** 系统设置 · 内容引擎状态面板（联网检索 / 大模型 / 图像模型） */
export default function EnginePanel() {
  const [status, setStatus] = useState<EngineStatus | null>(null)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<string>('')
  const [testAt, setTestAt] = useState<string>('')
  const assetManifest = useAppStore((s) => s.assetManifest)
  const hint = engineHint(status)

  const entries = assetManifest.entries
  const aiAssets = entries.filter((e) => e.source === 'imagegen' && e.enabled !== false)
  const coveredCombos = new Set(aiAssets.map((e) => `${e.scene}__${e.palette}`)).size

  const load = () => {
    contentEngine.status().then(setStatus)
  }
  useEffect(() => {
    load()
    // 设置页切换大模型后即时刷新本面板（同一标签页事件）
    const onChanged = () => load()
    window.addEventListener(ENGINE_CHANGED_EVENT, onChanged)
    return () => window.removeEventListener(ENGINE_CHANGED_EVENT, onChanged)
  }, [])

  const handleTest = async () => {
    setTesting(true)
    setTestResult('')
    try {
      const res = await contentEngine.search('银行业专业人员职业资格考试 报名', 5)
      setTestResult(`检索成功（${res.provider}，${res.tookMs}ms，${res.items.length} 条）：${res.items.slice(0, 2).map((i) => `[${i.site}] ${i.title}`).join(' ｜ ')}`)
      load()
    } catch (err) {
      setTestResult(`检索失败：${(err as Error).message}`)
    } finally {
      setTestAt(new Date().toLocaleTimeString('zh-CN', { hour12: false }))
      setTesting(false)
    }
  }

  return (
    <section className="card card-pad">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Server size={16} className="text-[#1F3A5F]" />
          <span className="section-title">内容引擎（联网检索 / 大模型 / 图像模型）</span>
          <span className={`chip ${status?.available ? 'bg-[#EDF7F1] text-[#1B7A43]' : 'bg-[#FDF8EE] text-[#9A6B18]'}`}>
            {status === null ? '检测中…' : status.available ? '引擎在线' : '引擎离线（纯静态）'}
          </span>
        </div>
        <button type="button" className={testResult && !testResult.startsWith('检索成功') ? 'btn-primary btn-sm' : 'btn-ghost btn-sm'} disabled={testing} onClick={handleTest}>
          {testing ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />}
          {testing ? '测试中…' : testResult ? '重新测试' : '测试联网检索'}
        </button>
      </div>
      <p className="mt-1.5 text-[13px] leading-relaxed text-[#6B7280]">
        引擎随 <code className="text-[#1F3A5F]">npm run dev / preview</code> 启动（<code className="text-[#1F3A5F]">/api/engine/*</code>），密钥只存在服务端 <code className="text-[#1F3A5F]">.env.local</code>（模板见 <code className="text-[#1F3A5F]">app/.env.example</code>），不会进入浏览器。
        未配置任何密钥也可使用：检索走必应中国公开结果，配图为内置设计渲染器 SVG；公众号写稿需先配置大模型（未配置或失败会明确报错，不会生成模板稿），配置后写稿 / 选题 / 笔记拆解均走大模型。
      </p>

      {/* 写稿引擎实时自检（FR-73 ②③） */}
      <div className={`mt-3 flex flex-wrap items-center gap-2 rounded-lg px-3 py-2 text-[12px] ${hint.degraded ? 'bg-[#FDF8EE] text-[#9A6B18]' : 'bg-[#EDF7F1] text-[#1B7A43]'}`}>
        <Sparkles size={13} />
        <span className="font-medium">{hint.label}</span>
        <span className="text-[11.5px] opacity-80">{hint.detail}</span>
      </div>

      {/* 素材库命中统计（FR-81 / XF-17） */}
      <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg bg-[#F9FAFC] px-3 py-2 text-[12px] text-[#3A4655]">
        <Layers size={13} className="text-[#1F3A5F]" />
        <span>
          素材库命中：AI 素材 {aiAssets.length} 张 / 备案条目 {entries.length} 条 · 矩阵覆盖 {coveredCombos}/{ASSET_MATRIX_SIZE} 组合
          {coveredCombos < ASSET_MATRIX_SIZE ? '（未覆盖组合命中回退设计渲染器设计 SVG）' : ''}
        </span>
      </div>

      {testResult ? (
        <div
          role="status"
          className={`mt-3 flex items-start gap-2 rounded-xl border px-3.5 py-3 text-[12.5px] leading-relaxed ${
            testResult.startsWith('检索成功')
              ? 'border-[#BFE3CC] bg-[#EDF7F1] text-[#1B7A43]'
              : 'border-[#F3C6C2] bg-[#FDF3F2] text-[#B42318]'
          }`}
        >
          {testResult.startsWith('检索成功') ? (
            <CheckCircle2 size={16} className="mt-0.5 flex-none" />
          ) : (
            <AlertTriangle size={16} className="mt-0.5 flex-none" />
          )}
          <div className="min-w-0 flex-1">
            <div className="font-medium">
              {testResult.startsWith('检索成功') ? '连通性测试通过' : '连通性测试失败'}
              {testAt ? <span className="ml-2 text-[11px] font-normal opacity-70">测试时间 {testAt}</span> : null}
            </div>
            <div className="mt-1 break-words">{testResult}</div>
            {!testResult.startsWith('检索成功') ? (
              <div className="mt-1 text-[11.5px] opacity-90">
                请确认通过 <code>npm run dev</code> / <code>npm run preview</code> / Docker 启动（/api/engine/* 可用），或检查本机网络后点击右上角「重新测试」。
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-3">
        {/* 联网检索 */}
        <div className="rounded-xl border border-[#E6E8EC] bg-[#F9FAFC] p-3.5">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-[#1F2933]">
            <Globe size={15} className="text-[#1F3A5F]" /> 联网检索
            <span className="ml-auto text-[11px] font-normal text-[#9AA3AF]">当前：{status?.search?.active ?? '—'}</span>
          </div>
          <div className="mt-2.5 space-y-1.5">
            {(status?.search?.providers ?? []).map((p) => (
              <div key={p.id} className="flex items-start justify-between gap-2 text-[12px]">
                <div>
                  <div className="font-medium text-[#1F2933]">{p.label}</div>
                  <div className="text-[11px] text-[#9AA3AF]">{p.note}</div>
                </div>
                <span className={`chip flex-none ${p.ready ? 'bg-[#EDF7F1] text-[#1B7A43]' : 'bg-[#F0F2F5] text-[#9AA3AF]'}`}>{p.ready ? '可用' : '未配置'}</span>
              </div>
            ))}
          </div>
          <p className="mt-2.5 text-[11px] leading-relaxed text-[#9AA3AF]">env：TAVILY_API_KEY / BOCHA_API_KEY / SEARCH_PROVIDER</p>
        </div>

        {/* 大模型 */}
        <div className="rounded-xl border border-[#E6E8EC] bg-[#F9FAFC] p-3.5">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-[#1F2933]">
            <Sparkles size={15} className="text-[#9A6B18]" /> 大模型（写稿 / 选题 / 拆解笔记）
            <span className={`ml-auto chip ${status?.llm?.configured ? 'bg-[#EDF7F1] text-[#1B7A43]' : 'bg-[#FDF8EE] text-[#9A6B18]'}`}>
              {status?.llm?.configured ? '已配置' : '未配置'}
            </span>
          </div>
          <div className="mt-2.5 space-y-1 text-[12px] text-[#3A4655]">
            <div>
              模型：<span className="font-medium">{status?.llm?.configured ? status.llm.model : '—'}</span>
            </div>
            <div className="break-all">接口：{status?.llm?.configured ? status.llm.baseUrl : '—'}</div>
            <div className="text-[11.5px] leading-relaxed text-[#6B7280]">
              {status?.llm?.configured ? status.llm.note : '未配置时：公众号写稿会明确报错并提示先配置（不会生成模板稿）；选题 / 小红书笔记拆解仍可由规则引擎结合联网检索结果合成。'}
            </div>
          </div>
          <p className="mt-2.5 text-[11px] leading-relaxed text-[#9AA3AF]">env：LLM_BASE_URL / LLM_API_KEY / LLM_MODEL（OpenAI 兼容：DeepSeek、通义千问、豆包方舟、OpenAI 等）</p>
        </div>

        {/* 图像模型 */}
        <div className="rounded-xl border border-[#E6E8EC] bg-[#F9FAFC] p-3.5">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-[#1F2933]">
            <ImageIcon size={15} className="text-[#C0392B]" /> 图像模型（3:4 场景科普配图）
            <span className={`ml-auto chip ${status?.image?.configured ? 'bg-[#EDF7F1] text-[#1B7A43]' : 'bg-[#FDF8EE] text-[#9A6B18]'}`}>
              {status?.image?.configured ? `已配置 · ${status.image.model}` : '设计渲染器 SVG'}
            </span>
          </div>
          <div className="mt-2.5 space-y-1 text-[12px] text-[#3A4655]">
            <div>
              模型：<span className="font-medium">{status?.image?.configured ? status.image.model : `内置 ${status?.image?.fallbackModel ?? 'banker-design-v1'}`}</span>
            </div>
            <div className="text-[11.5px] leading-relaxed text-[#6B7280]">
              {status?.image?.configured
                ? '优先调用图像模型生成场景底图，失败时自动降级为设计渲染器；文字始终由平台排版层叠加。'
                : '未配置时：由内置设计渲染器输出 1080×1440 场景化竖版配图（6 大场景 × 5 套配色 × 5 种版式）。'}
            </div>
          </div>
          <p className="mt-2.5 text-[11px] leading-relaxed text-[#9AA3AF]">env：IMAGE_BASE_URL / IMAGE_API_KEY / IMAGE_MODEL / IMAGE_SIZE（OpenAI 兼容 Images Generations）</p>
        </div>
      </div>

      {status && !status.available ? (
        <div className="mt-3 flex items-center gap-2 rounded-lg bg-[#FDF8EE] px-3 py-2 text-[12px] text-[#9A6B18]">
          <WifiOff size={14} /> {status.error ?? '当前页面未检测到内容引擎，请通过 npm run dev 或 npm run preview 启动后再试。'}
        </div>
      ) : null}
    </section>
  )
}
