import { AlertTriangle, CheckCircle2, RefreshCw, ShieldAlert, XCircle } from 'lucide-react'
import type { Article } from '../types'
import { useAppStore } from '../store/useAppStore'
import { COMPLIANCE_LEVEL_LABEL } from '../lib/wordlist'

interface Props {
  article: Article
  disabled?: boolean
}

const LEVEL_STYLE: Record<string, { wrap: string; icon: typeof CheckCircle2; text: string }> = {
  pass: { wrap: 'border-[#BFE5CE] bg-[#F0FAF4] text-[#1B7A43]', icon: CheckCircle2, text: 'text-[#1B7A43]' },
  warn: { wrap: 'border-[#F0DDB4] bg-[#FDF8EE] text-[#9A6B18]', icon: AlertTriangle, text: 'text-[#9A6B18]' },
  block: { wrap: 'border-[#F3C6C2] bg-[#FDF3F2] text-[#B42318]', icon: XCircle, text: 'text-[#B42318]' },
}

export default function CompliancePanel({ article, disabled = false }: Props) {
  const runCompliance = useAppStore((s) => s.runCompliance)
  const result = article.compliance
  const style = result ? LEVEL_STYLE[result.level] : LEVEL_STYLE.warn
  const Icon = result ? style.icon : ShieldAlert

  return (
    <div className="space-y-3">
      <div className={`rounded-xl border p-3.5 ${result ? style.wrap : 'border-[#E6E8EC] bg-[#F9FAFC] text-[#6B7280]'}`}>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <Icon size={16} />
            <div>
              <div className="text-[13px] font-semibold">
                {result ? COMPLIANCE_LEVEL_LABEL[result.level] : '尚未执行合规预检'}
              </div>
              <div className="mt-0.5 text-[11.5px] opacity-80">
                {result?.checkedAt ? `最近预检：${result.checkedAt}` : '点击下方按钮对全文进行词库预检'}
              </div>
            </div>
          </div>
          {result ? (
            <span className="chip bg-white/70 text-[11px] text-current">命中 {result.hits.length} 处</span>
          ) : null}
        </div>

        {result?.level === 'block' ? (
          <p className="mt-2.5 rounded-lg bg-white/70 px-2.5 py-2 text-[12px] leading-relaxed">
            命中高危词，已硬阻断：需修改文案后重新预检，否则无法提交人工复核。
          </p>
        ) : null}
        {result?.level === 'warn' ? (
          <p className="mt-2.5 rounded-lg bg-white/70 px-2.5 py-2 text-[12px] leading-relaxed">
            仅命中提示词（非硬阻断）。请人工确认是否需要改写，再决定是否继续。
          </p>
        ) : null}
        {result?.level === 'pass' ? (
          <p className="mt-2.5 rounded-lg bg-white/70 px-2.5 py-2 text-[12px] leading-relaxed">
            未命中合规词库，可继续流程。
          </p>
        ) : null}
      </div>

      <button
        type="button"
        disabled={disabled}
        onClick={() => runCompliance(article.id)}
        className="btn-primary w-full"
      >
        <RefreshCw size={14} /> {result ? '重新预检' : '执行合规预检'}
      </button>

      {result && result.hits.length > 0 ? (
        <div className="space-y-2">
          {result.hits.map((hit, i) => (
            <div
              key={`${hit.word}-${i}`}
              className="rounded-xl border border-[#E6E8EC] bg-white px-3 py-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`chip ${
                      hit.level === 'block' ? 'bg-[#FBEAEA] text-[#B42318]' : 'bg-[#FDF8EE] text-[#9A6B18]'
                    }`}
                  >
                    {hit.level === 'block' ? '高危' : '提示'}
                  </span>
                  <span className="text-[13px] font-semibold text-[#1F2933]">{hit.word}</span>
                </div>
                <span className="chip bg-[#F0F2F5] text-[11px] text-[#6B7280]">{hit.group}</span>
              </div>
              <div className="mt-1.5 rounded-lg bg-[#F9FAFC] px-2.5 py-1.5 text-[12px] leading-relaxed text-[#3A4655]">
                {hit.context}
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <div className="rounded-xl border border-[#E6E8EC] bg-[#F9FAFC] p-3 text-[12px] leading-relaxed text-[#6B7280]">
        合规前置：广告法极限词、金融禁语、导流违规、转化引导、虚假人设五组词库统一预检。词库可在「系统设置 · 合规词库」中维护。
      </div>
    </div>
  )
}
