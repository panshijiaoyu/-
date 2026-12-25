import { AlertTriangle, CheckCircle2, Plus, ShieldAlert, Trash2 } from 'lucide-react'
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

/** 拼出正文纯文本（不含标题），用于核对事实锚点是否真实写在正文里 */
function bodyTextOf(article: Article): string {
  const parts: string[] = []
  article.blocks.forEach((b) => {
    if (b.text) parts.push(b.text)
    if (b.caption) parts.push(b.caption)
    if (b.items?.length) parts.push(b.items.join(' '))
  })
  return parts.join('\n')
}

const TRUSTED_DOMAINS = [
  'gov.cn',
  'edu.cn',
  'org.cn',
  'icbc.com.cn',
  'ccb.com.cn',
  'boc.cn',
  'abchina.com',
  'bankcomm.com',
  'cmbchina.com',
  'psbc.com',
  'cebbank.com',
  'cib.com.cn',
  'spdb.com.cn',
  'citicbank.com',
  'cmbc.com.cn',
  'hxb.com.cn',
  'cgbchina.com.cn',
  'china-cba.net',
  'chsi.com.cn',
  'xuexin.com.cn',
]

/** 来源可信度粗判：官方域名 / https / 第三方 / 缺失 */
function sourceTrust(url: string): { label: string; tone: string } {
  const u = url.trim()
  if (!u) return { label: '未提供来源链接', tone: 'bg-[#FDF8EE] text-[#9A6B18]' }
  if (!/^https?:\/\//i.test(u)) return { label: '链接格式无效', tone: 'bg-[#FDF3F2] text-[#B42318]' }
  let host = ''
  try {
    host = new URL(u).hostname.toLowerCase()
  } catch {
    return { label: '链接格式无效', tone: 'bg-[#FDF3F2] text-[#B42318]' }
  }
  const trusted = TRUSTED_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`))
  if (trusted && u.startsWith('https://')) return { label: '官方 / 权威来源（https）', tone: 'bg-[#EDF7F1] text-[#1B7A43]' }
  if (trusted) return { label: '官方 / 权威来源（http 未加密）', tone: 'bg-[#FDF8EE] text-[#9A6B18]' }
  if (u.startsWith('https://')) return { label: `第三方来源 · ${host}（需人工判断）`, tone: 'bg-[#EEF2F8] text-[#2C4E7A]' }
  return { label: `第三方来源 · ${host}（非加密链接）`, tone: 'bg-[#FDF8EE] text-[#9A6B18]' }
}

export default function FactCheckPanel({ article, disabled = false }: Props) {
  const addFact = useAppStore((s) => s.addFact)
  const updateFact = useAppStore((s) => s.updateFact)
  const removeFact = useAppStore((s) => s.removeFact)
  const summary = factsReady(article)
  const percent = summary.total === 0 ? 0 : Math.round((summary.verified / summary.total) * 100)

  const pendingFacts = article.facts
    .map((f, i) => ({ fact: f, index: i + 1 }))
    .filter(({ fact }) => fact.status !== 'verified')
  const bodyText = bodyTextOf(article)
  const anchorIssues = article.facts
    .map((f, i) => ({ fact: f, index: i + 1 }))
    .filter(({ fact }) => !fact.anchor.trim() || !bodyText.includes(fact.anchor.trim()))
    .map(({ fact, index }) => ({
      index,
      claim: fact.claim,
      anchor: fact.anchor.trim(),
      reason: !fact.anchor.trim() ? '未填写锚点' : `锚点 ${fact.anchor.trim()} 未出现在正文`,
    }))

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

        {pendingFacts.length > 0 ? (
          <div className="mt-3 rounded-lg border border-[#F0DDB4] bg-[#FFFCF5] p-2.5" role="status">
            <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#9A6B18]">
              <AlertTriangle size={13} /> 待处理论断 {pendingFacts.length} 条（未核实 / 存疑，不可提交人工复核）
            </div>
            <ul className="mt-1.5 space-y-1">
              {pendingFacts.map(({ fact, index }) => (
                <li key={fact.id} className="flex items-start gap-1.5 text-[11.5px] leading-relaxed">
                  <span className="flex-none rounded bg-[#FDF3F2] px-1 text-[10.5px] font-medium text-[#B42318]">
                    事实 {index}
                  </span>
                  <span className={`min-w-0 flex-1 break-words ${fact.status === 'disputed' ? 'text-[#B42318]' : 'text-[#7A5A12]'}`}>
                    {fact.claim?.trim() || '（未填写论断原文）'}
                  </span>
                  <span className="flex-none text-[10.5px] text-[#9AA3AF]">
                    {fact.status === 'disputed' ? '存疑' : '未核实'}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {article.facts.length > 0 && anchorIssues.length > 0 ? (
          <div className="mt-2 rounded-lg border border-[#E6E8EC] bg-white p-2.5">
            <div className="text-[11.5px] font-medium text-[#6B7280]">正文锚点核对：{anchorIssues.length} 条论断未在正文标注</div>
            <ul className="mt-1 space-y-0.5">
              {anchorIssues.map((issue) => (
                <li key={`${issue.index}-${issue.anchor}`} className="text-[11px] leading-relaxed text-[#9AA3AF]">
                  事实 {issue.index}：{issue.reason}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>

      {article.facts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#D9DEE6] px-4 py-6 text-center text-[12.5px] leading-relaxed text-[#6B7280]">
          还没有事实论断。
          <br />
          每写一条数据、政策或结论，都应该在这里登记来源。
        </div>
      ) : null}

      {article.facts.map((fact, index) => {
        const trust = sourceTrust(fact.sourceUrl)
        const cardTone =
          fact.status === 'disputed'
            ? 'border-[#F3C6C2] bg-[#FFF9F8]'
            : fact.status === 'unverified'
              ? 'border-[#F0DDB4] bg-[#FFFCF5]'
              : 'border-[#E6E8EC] bg-white'
        const statusMeta = STATUS_OPTIONS.find((o) => o.value === fact.status)
        return (
          <div key={fact.id} className={`rounded-xl border p-3 ${cardTone}`}>
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="chip bg-[#F0F2F5] text-[11px] text-[#6B7280]">事实 {index + 1}</span>
                {fact.status !== 'verified' ? (
                  <span
                    className={`chip text-[10.5px] ${
                      fact.status === 'disputed' ? 'bg-[#FDF3F2] text-[#B42318]' : 'bg-[#FDF8EE] text-[#9A6B18]'
                    }`}
                  >
                    <AlertTriangle size={10} /> {statusMeta?.label ?? '未核实'}
                  </span>
                ) : null}
              </div>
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

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className={`chip text-[10.5px] ${trust.tone}`}>{trust.label}</span>
              {fact.sourceUrl ? (
                <a
                  href={fact.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block break-all text-[11.5px] text-[#2C4E7A] underline decoration-dotted hover:text-[#1F3A5F]"
                >
                  {fact.sourceName || fact.sourceUrl}
                </a>
              ) : null}
            </div>
          </div>
        )
      })}

      <button type="button" disabled={disabled} onClick={() => addFact(article.id)} className="btn-ghost w-full">
        <Plus size={15} /> 新增事实
      </button>
    </div>
  )
}
