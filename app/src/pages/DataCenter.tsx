import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BarChart3, Info, Plus } from 'lucide-react'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { canWrite, useAppStore } from '../store/useAppStore'
import type { Platform } from '../types'
import { INACTIVE_FIELDS, METRIC_FIELDS, METRIC_NOTICE, PLATFORM_META } from '../lib/platform'
import PlatformBadge from '../components/PlatformBadge'
import EmptyState from '../components/EmptyState'
import SampleTag from '../components/SampleTag'
import { formatNumber, today } from '../lib/formatDate'

const LINE_COLORS = ['#1F3A5F', '#C9A063', '#2C4E7A', '#1B7A43']

export default function DataCenter() {
  const metrics = useAppStore((s) => s.metrics)
  const articles = useAppStore((s) => s.articles)
  const role = useAppStore((s) => s.role)
  const addMetric = useAppStore((s) => s.addMetric)
  const notify = useAppStore((s) => s.notify)

  const [searchParams] = useSearchParams()
  const prefillArticleId = searchParams.get('articleId')

  const [platform, setPlatform] = useState<Platform>('wechat')
  const [formArticleId, setFormArticleId] = useState<string>('')
  const [manualTitle, setManualTitle] = useState('')
  const [formDate, setFormDate] = useState<string>(today())
  const [formFields, setFormFields] = useState<Record<string, string>>({})

  const writable = canWrite(role)
  const activeFields = METRIC_FIELDS[platform]
  const inactiveFields = INACTIVE_FIELDS[platform]
  const primaryKey = platform === 'wechat' ? 'reads' : 'views'

  // 从「发布管理 · 录入数据」跳转时预填
  useEffect(() => {
    if (!prefillArticleId) return
    const target = articles.find((a) => a.id === prefillArticleId)
    if (!target) return
    setPlatform(target.platform)
    setFormArticleId(target.id)
  }, [prefillArticleId, articles])

  /** 切平台时清空表单，避免把公众号数据录成小红书 */
  const switchPlatform = (next: Platform) => {
    setPlatform(next)
    setFormArticleId('')
    setFormFields({})
    setManualTitle('')
  }

  const rows = useMemo(() => metrics.filter((m) => m.platform === platform), [metrics, platform])

  const totals = useMemo(() => {
    const result: Record<string, number> = {}
    activeFields.forEach((f) => {
      result[f.key] = rows.reduce((sum, r) => sum + (r.fields[f.key] ?? 0), 0)
    })
    return result
  }, [rows, activeFields])

  const trend = useMemo(() => {
    const map = new Map<string, Record<string, number>>()
    rows.forEach((r) => {
      const bucket = map.get(r.date) ?? {}
      activeFields.forEach((f) => {
        bucket[f.key] = (bucket[f.key] ?? 0) + (r.fields[f.key] ?? 0)
      })
      map.set(r.date, bucket)
    })
    return [...map.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, values]) => ({ date: date.slice(5), ...values }))
  }, [rows, activeFields])

  const ranking = useMemo(() => {
    const map = new Map<string, { title: string; date: string; platform: Platform; fields: Record<string, number> }>()
    rows.forEach((r) => {
      const key = r.articleId ?? `manual:${r.title}`
      const cur = map.get(key) ?? { title: r.title, date: r.date, platform: r.platform, fields: {} }
      activeFields.forEach((f) => {
        cur.fields[f.key] = (cur.fields[f.key] ?? 0) + (r.fields[f.key] ?? 0)
      })
      if (r.date > cur.date) cur.date = r.date
      map.set(key, cur)
    })
    return [...map.values()].sort((a, b) => (b.fields[primaryKey] ?? 0) - (a.fields[primaryKey] ?? 0))
  }, [rows, activeFields, primaryKey])

  const platformArticles = useMemo(
    () => articles.filter((a) => a.platform === platform && a.status === 'PUBLISHED'),
    [articles, platform],
  )

  const selectedArticle = platformArticles.find((a) => a.id === formArticleId)

  const handleSubmit = () => {
    if (!writable) return
    const title = selectedArticle?.title ?? manualTitle.trim()
    if (!title) {
      notify('请选择已发布文章，或填写文章标题', 'error')
      return
    }
    if (!formDate) {
      notify('请选择数据日期', 'error')
      return
    }
    const fields: Record<string, number> = {}
    activeFields.forEach((f) => {
      const raw = Number(formFields[f.key] ?? 0)
      fields[f.key] = Number.isFinite(raw) && raw >= 0 ? Math.round(raw) : 0
    })
    addMetric({
      articleId: selectedArticle?.id,
      title,
      platform,
      date: formDate,
      fields,
    })
    setFormFields({})
    setManualTitle('')
  }

  return (
    <div className="space-y-5">
      {/* 平台切换 + 口径提示 */}
      <section className="card card-pad">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            {(['wechat', 'xhs'] as Platform[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => switchPlatform(p)}
                className={`tab-btn ${
                  platform === p ? 'bg-[#EEF2F8] text-[#1F3A5F]' : 'text-[#6B7280] hover:text-[#1F2933]'
                }`}
              >
                {PLATFORM_META[p].label}
              </button>
            ))}
            <PlatformBadge platform={platform} size="md" />
          </div>
          <SampleTag text="示例数据 · 本地录入" />
        </div>
        <div className="mt-3 flex items-start gap-2 rounded-lg bg-[#FDF8EE] px-3 py-2.5 text-[12.5px] leading-relaxed text-[#9A6B18]">
          <Info size={15} className="mt-0.5 flex-none" />
          <div>
            <strong>两平台指标口径不同，不可相加。</strong>
            {METRIC_NOTICE[platform]}
          </div>
        </div>
      </section>

      {/* 指标卡 */}
      <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {activeFields.map((f) => (
          <div key={f.key} className="card card-pad">
            <div className="text-xs font-medium text-[#6B7280]">{f.label}</div>
            <div className="mt-2 text-[24px] font-semibold leading-none tracking-tight text-[#1F2933]">
              {formatNumber(totals[f.key] ?? 0)}
            </div>
            <div className="mt-2.5 text-[11.5px] text-[#9AA3AF]">
              {PLATFORM_META[platform].label} · 累计（近 {new Set(rows.map((r) => r.date)).size} 天）
            </div>
          </div>
        ))}
        {inactiveFields.map((f) => (
          <div key={f.key} className="rounded-[14px] border border-dashed border-[#E6E8EC] bg-[#FAFBFC] p-5">
            <div className="flex items-center justify-between">
              <div className="text-xs font-medium text-[#9AA3AF]">{f.label}</div>
              <span className="chip bg-[#F0F2F5] text-[10.5px] text-[#9AA3AF]">未接入</span>
            </div>
            <div className="mt-2 text-[20px] font-semibold leading-none text-[#C6CCD6]">—</div>
            <div className="mt-2.5 text-[11.5px] leading-relaxed text-[#B0B7C3]">
              待接入（需创作资质）
            </div>
          </div>
        ))}
      </section>

      {/* 趋势图 */}
      <section className="card card-pad">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <BarChart3 size={16} className="text-[#1F3A5F]" />
            <span className="section-title">{PLATFORM_META[platform].label} · 指标趋势（按日期）</span>
          </div>
          <span className="text-[11.5px] text-[#9AA3AF]">仅本平台指标，不与另一平台合并</span>
        </div>
        <div className="h-[300px]">
          {trend.length === 0 ? (
            <EmptyState text="暂无数据" hint="在下方「录入数据」中添加一条记录" />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EDEFF3" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#9AA3AF' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 10, border: '1px solid #E6E8EC' }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {activeFields.map((f, i) => (
                  <Line
                    key={f.key}
                    type="monotone"
                    dataKey={f.key}
                    name={f.label}
                    stroke={LINE_COLORS[i % LINE_COLORS.length]}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    activeDot={{ r: 5 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[420px_1fr]">
        {/* 录入表单 */}
        <section className="card card-pad">
          <div className="section-title">录入数据</div>
          <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">
            严格按平台分栏录入：当前为 {PLATFORM_META[platform].label}，不会与另一平台相加。
          </p>

          <div className="mt-4 space-y-3">
            <div>
              <label className="label">已发布文章（{PLATFORM_META[platform].label}）</label>
              <select
                value={formArticleId}
                disabled={!writable}
                onChange={(e) => setFormArticleId(e.target.value)}
                className="input"
              >
                <option value="">手动填写标题</option>
                {platformArticles.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title}
                  </option>
                ))}
              </select>
            </div>

            {formArticleId === '' ? (
              <div>
                <label className="label">文章标题</label>
                <input
                  value={manualTitle}
                  disabled={!writable}
                  onChange={(e) => setManualTitle(e.target.value)}
                  placeholder="例：银行面试高频问题"
                  className="input"
                />
              </div>
            ) : null}

            <div>
              <label className="label">数据日期</label>
              <input
                type="date"
                value={formDate}
                disabled={!writable}
                onChange={(e) => setFormDate(e.target.value)}
                className="input"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              {activeFields.map((f) => (
                <div key={f.key}>
                  <label className="label">{f.label}</label>
                  <input
                    type="number"
                    min={0}
                    value={formFields[f.key] ?? ''}
                    disabled={!writable}
                    onChange={(e) => setFormFields((prev) => ({ ...prev, [f.key]: e.target.value }))}
                    placeholder="0"
                    className="input"
                  />
                </div>
              ))}
            </div>

            <button type="button" disabled={!writable} onClick={handleSubmit} className="btn-primary w-full">
              <Plus size={15} /> 写入记录
            </button>

            <div className="rounded-lg bg-[#F9FAFC] px-3 py-2.5 text-[11.5px] leading-relaxed text-[#9AA3AF]">
              其余字段（{inactiveFields.map((f) => f.label).join(' / ')}）暂未接入，界面灰显标注「待接入（需创作资质）」，不参与任何计算。
            </div>
          </div>
        </section>

        {/* 排行表 */}
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4">
            <div>
              <div className="section-title">文章表现排行 · {PLATFORM_META[platform].label}</div>
              <p className="mt-1 text-xs text-[#6B7280]">按{platform === 'wechat' ? '阅读' : '浏览'}排序，仅统计本平台</p>
            </div>
            <span className="text-[12px] text-[#6B7280]">共 {ranking.length} 篇</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-t border-[#E6E8EC]">
              <thead className="bg-[#F9FAFC]">
                <tr>
                  <th className="th w-[52px]">#</th>
                  <th className="th">标题</th>
                  <th className="th w-[110px]">最近日期</th>
                  {activeFields.map((f) => (
                    <th key={f.key} className="th w-[100px] text-right">
                      {f.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ranking.length === 0 ? (
                  <tr>
                    <td className="td" colSpan={3 + activeFields.length}>
                      <EmptyState text="暂无表现数据" hint="录入数据后自动生成排行" />
                    </td>
                  </tr>
                ) : (
                  ranking.map((row, index) => (
                    <tr key={row.title} className="border-t border-[#F0F2F5] hover:bg-[#FBFCFD]">
                      <td className="td text-[#9AA3AF]">{index + 1}</td>
                      <td className="td max-w-[300px]">
                        <div className="truncate font-medium text-[#1F2933]">{row.title}</div>
                      </td>
                      <td className="td text-[12.5px] text-[#6B7280]">{row.date}</td>
                      {activeFields.map((f) => (
                        <td key={f.key} className="td text-right tabular-nums">
                          {formatNumber(row.fields[f.key] ?? 0)}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  )
}
