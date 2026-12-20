import { useState } from 'react'
import { AlertTriangle, CheckCircle2, RefreshCw, ShieldCheck, XCircle } from 'lucide-react'
import type { Article, QualityReport } from '../types'
import { CHECK_LABEL, isQualityGated } from '../lib/quality'
import { QUALITY_THRESHOLD } from '../lib/config'
import { shortDateTime } from '../lib/formatDate'

interface Props {
  article: Article
  report: QualityReport | null
  canWrite: boolean
  /** 人工确认质量达标（留痕 + 审计） */
  onOverride: (note: string) => void
  /** 重新机检 */
  onReevaluate: () => void
}

/**
 * 文章质量门禁面板（FR-72 / XF-13）。
 * 展示四口径机检结果、未达标原因与人工确认出口；
 * 注意：此面板展示的是**最近一次机检快照**，门禁判定本身永远在 `guards.canBeReady()` 实时复算。
 */
export default function QualityReportPanel({ article, report, canWrite, onOverride, onReevaluate }: Props) {
  const [note, setNote] = useState('')
  const gated = isQualityGated(article)

  if (!gated) {
    return (
      <section className="card card-pad">
        <div className="flex items-center gap-2">
          <ShieldCheck size={16} className="text-[#1F3A5F]" />
          <span className="section-title">文章质量门禁（四口径机检）</span>
          <span className="chip bg-[#F0F2F5] text-[11px] text-[#6B7280]">非生成稿，不适用</span>
        </div>
        <p className="mt-1.5 text-[13px] leading-relaxed text-[#6B7280]">
          质量门禁适用于「联网选题 + 真实来源 → 自动生成」的公众号文章（FR-72）。
          当前文章为人工撰写，继续走事实核查 / 合规预检 / AI 标识四项既有门禁。
        </p>
      </section>
    )
  }

  const passed = report?.passed ?? false
  const failures = report?.failures ?? []

  return (
    <section className="card card-pad">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck size={16} className="text-[#1F3A5F]" />
          <span className="section-title">文章质量门禁（四口径机检）</span>
          {report === null ? (
            <span className="chip bg-[#F0F2F5] text-[11px] text-[#6B7280]">尚未评估</span>
          ) : passed ? (
            <span className="chip bg-[#EDF7F1] text-[11px] text-[#1B7A43]">
              <CheckCircle2 size={12} /> 四口径全部达标
            </span>
          ) : (
            <span className="chip bg-[#FDF3F2] text-[11px] text-[#B42318]">
              <XCircle size={12} /> 未达标 {failures.length} 项
            </span>
          )}
          {report?.humanOverride ? (
            <span
              className="chip bg-[#FDF8EE] text-[11px] text-[#9A6B18]"
              title={`留痕：${report.humanOverride.operator} · ${report.humanOverride.at} · ${report.humanOverride.note}`}
            >
              人工确认已豁免
            </span>
          ) : null}
        </div>
        <button type="button" className="btn-ghost btn-sm" onClick={onReevaluate} title="实时重新机检四口径">
          <RefreshCw size={13} /> 重新机检
        </button>
      </div>

      <p className="mt-1.5 text-[13px] leading-relaxed text-[#6B7280]">
        四口径：事实锚点覆盖 ≥{Math.round(QUALITY_THRESHOLD.anchorCoverageMin * 100)}%（锚点可解析到已登记来源）、合规零命中、
        正文非空（大模型自由行文，不设字数上下限）、≥{QUALITY_THRESHOLD.sourceMin} 条真实来源（不限定小标题 / 固定结构）。
        任一不达标即置「质量未达标」，不得设为可发布。
      </p>

      {report ? (
        <>
          <div className="mt-3 grid grid-cols-1 gap-2 lg:grid-cols-2">
            {report.checks.map((c) => (
              <div
                key={c.key}
                className={`rounded-lg border px-3 py-2 text-[12.5px] leading-relaxed ${
                  c.ok ? 'border-[#DCEFE3] bg-[#F4FBF7] text-[#1B7A43]' : 'border-[#F5D6D3] bg-[#FDF3F2] text-[#B42318]'
                }`}
              >
                <div className="flex items-center gap-1.5 font-medium">
                  {c.ok ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                  {CHECK_LABEL[c.key]}
                </div>
                <div className="mt-0.5 text-[#3A4655]">{c.detail}</div>
              </div>
            ))}
          </div>

          {!passed && failures.length > 0 ? (
            <div className="mt-3 rounded-lg bg-[#FDF3F2] px-3 py-2 text-[12.5px] leading-relaxed text-[#B42318]">
              <div className="flex items-center gap-1.5 font-medium">
                <AlertTriangle size={13} /> 未达标项（阻断进入可发布 / 排期 / 发布）
              </div>
              <ul className="mt-1 list-disc space-y-1 pl-5">
                {failures.map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="mt-3 text-[11.5px] text-[#9AA3AF]">
            检测时间 {shortDateTime(report.checkedAt)} · 引擎 {report.engine === 'llm' ? '大模型' : report.engine === 'rule' ? '规则合成' : report.engine === 'none' ? '未配置大模型' : report.engine}
            {report.humanOverride
              ? ` · 人工确认：${report.humanOverride.operator} · ${shortDateTime(report.humanOverride.at)} · 原因「${report.humanOverride.note}」`
              : ''}
          </div>
        </>
      ) : (
        <div className="mt-3 rounded-lg bg-[#F9FAFC] px-3 py-2 text-[12.5px] text-[#6B7280]">
          尚未对该文章执行质量机检。生成文章后会自动评估一次，也可点击右上角「重新机检」。
        </div>
      )}

      {report && !passed && !report.humanOverride ? (
        <div className="mt-3 rounded-xl border border-[#E6E8EC] p-3">
          <div className="text-[13px] font-medium text-[#1F2933]">人工确认质量达标（留痕 + 审计）</div>
          <p className="mt-1 text-[12px] leading-relaxed text-[#6B7280]">
            仅在人工逐项核对认为内容可发布时使用。确认后会记录操作人、时间、原因与内容指纹；
            正文再次修改时留痕自动失效，需重新机检。
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <input
              className="input min-w-[220px] flex-1 py-1.5 text-[13px]"
              placeholder="填写确认原因（必填，可审计）"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              disabled={!canWrite}
            />
            <button
              type="button"
              className="btn-primary btn-sm"
              disabled={!canWrite || !note.trim()}
              onClick={() => {
                onOverride(note.trim())
                setNote('')
              }}
              title={canWrite ? '记录人工确认并留痕' : '当前角色不可写'}
            >
              确认质量达标
            </button>
          </div>
        </div>
      ) : null}

      {report?.humanOverride ? (
        <div className="mt-3 rounded-lg bg-[#FDF8EE] px-3 py-2 text-[12px] leading-relaxed text-[#9A6B18]">
          已记录人工确认：{report.humanOverride.operator} · {report.humanOverride.at} · 原因「{report.humanOverride.note}」
        </div>
      ) : null}
    </section>
  )
}
