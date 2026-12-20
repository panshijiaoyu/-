import { CheckCircle2, Plus, ShieldAlert, Trash2 } from 'lucide-react'
import type { Article, FactItem } from '../types'
import { factsReady, useAppStore } from '../store/useAppStore'

interface Props {
  article: Article
  disabled?: boolean
}

const STATUS_OPTIONS: Array<{ value: FactItem['status']; label: string; tone: string }> = [
  { value: 'verified', label: '已核实', tone: 'text-[#1B7A43]' },
  { value: 'unverified', label: '未核实', tone: 'text-[#9A6B18]' },
  { value: 'disputed', label: '存疑', tone: 'text-[#B42318]' },
]

export default function FactCheckPanel({ article, disabled = false }: Props) {
  const addFact = useAppStore((s) => s.addFact)
  const updateFact = useAppStore((s) => s.updateFact)
  const removeFact = useAppStore((s) => s.removeFact)
  const summary = factsReady(article)
  const percent = summary.total === 0 ? 0 : Math.round((summary.verified / summary.total) * 100)

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-[#E6E8EC] bg-[#F9FAFC] p-3.5">
        <div className="flex items-center justify-between">
          <div className="text-[13px] font-semibold text-[#1F2933]">事实核查</div>
          <span className={`chip ${summary.ok ? 'bg-[#EDF7F1] text-[#1B7A43]' : 'bg-[#FDF8EE] text-[#9A6B18]'}`}>
            {summary.ok ? <CheckCircle2 size={12} /> : <ShieldAlert size={12} />}
            已验证 {summary.verified} / {summary.total}
          </span>
        </div>
        <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[#E6E8EC]">
          <div
            className={`h-full rounded-full transition-all ${summary.ok ? 'bg-[#1B7A43]' : 'bg-[#C9A063]'}`}
            style={{ width: `${percent}%` }}
          />
        </div>
        <p className="mt-2.5 text-[12px] leading-relaxed text-[#6B7280]">
          事实不能瞎编：每条论断都要绑定权威来源，并在正文对应位置写入锚点（如 <code className="text-[#1F3A5F]">[src:1]</code>）。
          未全部核实前，无法提交人工复核。
        </p>
        {!summary.ok ? (
          <p className="mt-1.5 text-[12px] font-medium text-[#B42318]">{summary.message}</p>
        ) : (
          <p className="mt-1.5 text-[12px] font-medium text-[#1B7A43]">全部论断均已绑定来源，可提交人工复核</p>
        )}
      </div>

      {article.facts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#D9DEE6] px-4 py-6 text-center text-[12.5px] leading-relaxed text-[#6B7280]">
          还没有事实论断。
          <br />
          每写一条数据、政策或结论，都应该在这里登记来源。
        </div>
      ) : null}

      {article.facts.map((fact, index) => (
        <div key={fact.id} className="rounded-xl border border-[#E6E8EC] bg-white p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="chip bg-[#F0F2F5] text-[11px] text-[#6B7280]">事实 {index + 1}</span>
            <button
              type="button"
              disabled={disabled}
              onClick={() => removeFact(article.id, fact.id)}
              className="rounded-md p-1 text-[#6B7280] hover:bg-[#FDF3F2] hover:text-[#B42318] disabled:opacity-30"
              title="删除该事实"
            >
              <Trash2 size={14} />
            </button>
          </div>

          <label className="label">论断原文</label>
          <textarea
            value={fact.claim}
            disabled={disabled}
            onChange={(e) => updateFact(article.id, fact.id, { claim: e.target.value })}
            rows={2}
            placeholder="例：银行业专业人员职业资格考试分两个科目"
            className="textarea mb-2"
          />

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="label">来源名称</label>
              <input
                value={fact.sourceName}
                disabled={disabled}
                onChange={(e) => updateFact(article.id, fact.id, { sourceName: e.target.value })}
                placeholder="中国银行业协会"
                className="input mb-2"
              />
            </div>
            <div>
              <label className="label">锚点</label>
              <input
                value={fact.anchor}
                disabled={disabled}
                onChange={(e) => updateFact(article.id, fact.id, { anchor: e.target.value })}
                placeholder="[src:1]"
                className="input mb-2"
              />
            </div>
          </div>

          <label className="label">来源链接</label>
          <input
            value={fact.sourceUrl}
            disabled={disabled}
            onChange={(e) => updateFact(article.id, fact.id, { sourceUrl: e.target.value })}
            placeholder="https://…"
            className="input mb-2"
          />

          <label className="label">核实状态</label>
          <select
            value={fact.status}
            disabled={disabled}
            onChange={(e) => updateFact(article.id, fact.id, { status: e.target.value as FactItem['status'] })}
            className={`input ${STATUS_OPTIONS.find((o) => o.value === fact.status)?.tone ?? ''}`}
          >
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>

          {fact.sourceUrl ? (
            <a
              href={fact.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-block break-all text-[11.5px] text-[#2C4E7A] underline decoration-dotted hover:text-[#1F3A5F]"
            >
              {fact.sourceName || fact.sourceUrl}
            </a>
          ) : null}
        </div>
      ))}

      <button type="button" disabled={disabled} onClick={() => addFact(article.id)} className="btn-ghost w-full">
        <Plus size={15} /> 新增事实
      </button>
    </div>
  )
}
