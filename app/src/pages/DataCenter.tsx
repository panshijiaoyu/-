import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BarChart3, ClipboardPaste, Info, Plus } from 'lucide-react'
import {
  CartesianGrid,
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
import { dayOffset, formatNumber, today } from '../lib/formatDate'

const LINE_COLORS = ['#1F3A5F', '#C9A063', '#2C4E7A', '#1B7A43']

type RangeKey = 'all' | '7' | '30'

const RANGES: Array<{ key: RangeKey; label: string; days: number }> = [
  { key: 'all', label: '全部', days: 0 },
  { key: '7', label: '近 7 天', days: 7 },
  { key: '30', label: '近 30 天', days: 30 },
]

interface ImportRow {
  title: string
  platform: Platform
  date: string
  fields: Record<string, number>
}

export default function DataCenter() {
  const metrics = useAppStore((s) => s.metrics)
  const articles = useAppStore((s) => s.articles)
  const role = useAppStore((s) => s.role)
  const addMetric = useAppStore((s) => s.addMetric)
  const addMetrics = useAppStore((s) => s.addMetrics)
  const notify = useAppStore((s) => s.notify)
  const recordLogs = useAppStore((s) => s.recordLogs)

  const [searchParams] = useSearchParams()
  const prefillArticleId = searchParams.get('articleId')

  const [platform, setPlatform] = useState<Platform>('wechat')
  const [range, setRange] = useState<RangeKey>('all')
  const [formArticleId, setFormArticleId] = useState<string>('')
  const [manualTitle, setManualTitle] = useState('')
  const [formDate, setFormDate] = useState<string>(today())
  const [formFields, setFormFields] = useState<Record<string, string>>({})
  /** 趋势图图例显隐：小指标可单独关掉，避免贴 0 轴看不见 */
  const [hiddenKeys, setHiddenKeys] = useState<Set<string>>(new Set())
  /** 批量粘贴导入面板 */
  const [importOpen, setImportOpen] = useState(false)
  const [importText, setImportText] = useState('')

  const writable = canWrite(role)
  const dataLogs = useMemo(() => recordLogs.filter((l) => l.type === '数据').slice(0, 8), [recordLogs])
  const activeFields = METRIC_FIELDS[platform]
  const inactiveFields = INACTIVE_FIELDS[platform]
  const primaryKey = platform === 'wechat' ? 'reads' : 'views'
  const rangeDays = RANGES.find((r) => r.key === range)?.days ?? 0
  const rangeStart = rangeDays > 0 ? dayOffset(-(rangeDays - 1)) : ''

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
    setHiddenKeys(new Set())
  }

  const rows = useMemo(
    () => metrics.filter((m) => m.platform === platform && (rangeStart === '' || m.date >= rangeStart)),
    [metrics, platform, rangeStart],
  )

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

  /** 互动率 = （点赞 + 分享/评论/收藏）/ 阅读或浏览；仅本平台口径，不跨平台比较 */
  const interactionRate = (fields: Record<string, number>): string => {
    const base = fields[primaryKey] ?? 0
    if (base <= 0) return '—'
    const engage =
      platform === 'wechat'
        ? (fields.likes ?? 0) + (fields.shares ?? 0)
        : (fields.likes ?? 0) + (fields.comments ?? 0) + (fields.collects ?? 0)
    return `${((engage / base) * 100).toFixed(1)}%`
  }

  const toggleKey = (key: string) => {
    setHiddenKeys((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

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

  /**
   * 批量粘贴导入：每行一条，列顺序 = 日期, 标题, 指标1, 指标2…
   * 支持英文逗号 / 中文逗号 / Tab 分隔；首行表头（以「日期」开头）自动跳过。
   */
  const parseImport = (): { rows: ImportRow[]; errors: string[] } => {
    const out: ImportRow[] = []
    const errors: string[] = []
    const lines = importText.split(/\r?\n/)
    lines.forEach((raw, idx) => {
      const line = raw.trim()
      if (!line || line.startsWith('#')) return
      const cells = line.split(/\t|,|，/).map((c) => c.trim())
      if (idx === 0 && /^日期/.test(cells[0])) return
      if (cells.length < 2 + activeFields.length) {
        errors.push(`第 ${idx + 1} 行：列数不足（需要 日期,标题,${activeFields.map((f) => f.label).join(',')}）`)
        return
      }
      const [date, title, ...rest] = cells
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        errors.push(`第 ${idx + 1} 行：日期格式应为 YYYY-MM-DD（当前「${date}」）`)
        return
      }
      if (!title) {
        errors.push(`第 ${idx + 1} 行：标题为空`)
        return
      }
      const fields: Record<string, number> = {}
      let bad = false
      activeFields.forEach((f, i) => {
        const n = Number(rest[i])
        if (!Number.isFinite(n) || n < 0) {
          errors.push(`第 ${idx + 1} 行：${f.label} 应为非负数字（当前「${rest[i] ?? ''}」）`)
          bad = true
        } else {
          fields[f.key] = Math.round(n)
        }
      })
      if (bad) return
      out.push({ title, platform, date, fields })
    })
    return { rows: out, errors }
  }

  const handleImport = () => {
    if (!writable) return
    const { rows: parsed, errors } = parseImport()
    if (parsed.length === 0) {
      notify(errors[0] ?? '没有可导入的数据行，请按示例格式粘贴', 'error')
      return
    }
    const imported = addMetrics(parsed)
    if (errors.length > 0) {
      notify(`已导入 ${imported} 条，另有 ${errors.length} 行有问题已跳过：${errors[0]}`, 'warn')
    } else {
      setImportText('')
      setImportOpen(false)
    }
  }

  const importTemplate = `日期,标题,${activeFields.map((f) => f.label).join(',')}\n${today()},示例文章标题,${activeFields.map(() => '0').join(',')}`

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
          <div className="flex items-center gap-2">
            <div className="flex rounded-lg bg-[#F0F2F5] p-0.5">
              {RANGES.map((r) => (
                <button
                  key={r.key}
                  type="button"
                  onClick={() => setRange(r.key)}
                  className={`tab-btn px-2.5 py-1 text-[12px] ${
                    range === r.key ? 'bg-white text-[#1F3A5F] shadow-sm' : 'text-[#6B7280] hover:text-[#1F2933]'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <SampleTag text="示例数据 · 本地录入" />
          </div>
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
              {PLATFORM_META[platform].label} · {rangeDays > 0 ? `近 ${rangeDays} 天累计` : '全部日期累计'}（{new Set(rows.map((r) => r.date)).size} 天有数据）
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
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <BarChart3 size={16} className="text-[#1F3A5F]" />
            <span className="section-title">{PLATFORM_META[platform].label} · 指标趋势（按日期）</span>
            <span className="text-[11.5px] text-[#9AA3AF]">{rangeDays > 0 ? `近 ${rangeDays} 天` : '全部日期'}</span>
          </div>
          <span className="text-[11.5px] text-[#9AA3AF]">主指标看左轴，小指标看右轴；点击图例可显隐</span>
        </div>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          {activeFields.map((f, i) => {
            const hidden = hiddenKeys.has(f.key)
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => toggleKey(f.key)}
                aria-pressed={!hidden}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] transition-colors ${
                  hidden ? 'border-[#E6E8EC] bg-white text-[#9AA3AF] line-through' : 'border-transparent bg-[#F5F6F8] text-[#3A4655]'
                }`}
                title={hidden ? `显示${f.label}` : `隐藏${f.label}`}
              >
                <span className="h-2 w-2 rounded-full" style={{ background: hidden ? '#C6CCD6' : LINE_COLORS[i % LINE_COLORS.length] }} />
                {f.label}
              </button>
            )
          })}
        </div>
        <div className="h-[300px]">
          {trend.length === 0 ? (
            <EmptyState text="暂无数据" hint="在下方「录入数据」中添加一条记录，或使用批量导入" />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend} margin={{ top: 8, right: 4, left: -8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EDEFF3" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} width={52} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#9AA3AF' }} axisLine={false} tickLine={false} width={44} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 10, border: '1px solid #E6E8EC' }} />
                {activeFields.map((f, i) => (
                  <Line
                    key={f.key}
                    yAxisId={i === 0 ? 'left' : 'right'}
                    type="monotone"
                    dataKey={f.key}
                    name={f.label}
                    stroke={LINE_COLORS[i % LINE_COLORS.length]}
                    strokeWidth={i === 0 ? 2.4 : 1.8}
                    strokeDasharray={i === 0 ? undefined : '4 3'}
                    dot={{ r: i === 0 ? 3 : 2 }}
                    activeDot={{ r: 5 }}
                    hide={hiddenKeys.has(f.key)}
                    connectNulls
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
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="section-title">录入数据</div>
              <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">
                严格按平台分栏录入：当前为 {PLATFORM_META[platform].label}，不会与另一平台相加。
              </p>
            </div>
            <button
              type="button"
              className="btn-ghost btn-sm flex-none"
              disabled={!writable}
              onClick={() => setImportOpen((v) => !v)}
              title="从表格 / 平台后台复制多行数据，一次导入"
            >
              <ClipboardPaste size={13} /> 批量导入
            </button>
          </div>

          {importOpen ? (
            <div className="mt-3 rounded-xl border border-[#E6E8EC] bg-[#F9FAFC] p-3">
              <div className="text-[12.5px] font-medium text-[#1F2933]">批量粘贴导入（{PLATFORM_META[platform].label}）</div>
              <p className="mt-1 text-[11.5px] leading-relaxed text-[#6B7280]">
                每行一条，列顺序：<code className="text-[#1F3A5F]">日期, 标题, {activeFields.map((f) => f.label).join(', ')}</code>
                （英文 / 中文逗号或 Tab 分隔；首行表头可保留）。不符合格式的行会跳过并提示第一处错误。
              </p>
              <textarea
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                rows={5}
                disabled={!writable}
                placeholder={importTemplate}
                className="textarea mt-2 font-mono text-[12px] leading-relaxed"
              />
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button type="button" className="btn-primary btn-sm" disabled={!writable || !importText.trim()} onClick={handleImport}>
                  导入数据
                </button>
                <button
                  type="button"
                  className="btn-quiet btn-sm"
                  disabled={!writable}
                  onClick={() => setImportText(importTemplate)}
                >
                  填入示例
                </button>
                <button type="button" className="btn-quiet btn-sm ml-auto" onClick={() => setImportOpen(false)}>
                  收起
                </button>
              </div>
            </div>
          ) : null}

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

        {/* 录入与修改历史 */}
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4">
            <div>
              <div className="section-title">录入与修改历史</div>
              <p className="mt-1 text-xs text-[#6B7280]">
                数据以追加录入为准（不支持直接改数，录错请删除后重录）；每次录入都会写入操作流水，完整记录见「记录管理」。
              </p>
            </div>
            <span className="text-[12px] text-[#6B7280]">最近 {dataLogs.length} 条</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-t border-[#E6E8EC]">
              <thead className="bg-[#F9FAFC]">
                <tr>
                  <th className="th w-[160px]">时间</th>
                  <th className="th">操作内容</th>
                  <th className="th w-[100px]">状态</th>
                  <th className="th w-[100px]">操作人</th>
                </tr>
              </thead>
              <tbody>
                {dataLogs.length === 0 ? (
                  <tr>
                    <td className="td" colSpan={4}>
                      <EmptyState text="暂无数据录入记录" hint="录入或批量导入数据后，操作会自动留痕在这里" />
                    </td>
                  </tr>
                ) : (
                  dataLogs.map((log) => (
                    <tr key={log.id} className="border-t border-[#F0F2F5]">
                      <td className="td whitespace-nowrap text-[12.5px] text-[#6B7280]">{log.time}</td>
                      <td className="td text-[#1F2933]">{log.title}</td>
                      <td className="td">
                        <span className="chip bg-[#EDF7F1] text-[11px] text-[#1B7A43]">{log.status}</span>
                      </td>
                      <td className="td text-[12.5px] text-[#6B7280]">{log.operator}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* 排行表 */}
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4">
            <div>
              <div className="section-title">文章表现排行 · {PLATFORM_META[platform].label}</div>
              <p className="mt-1 text-xs text-[#6B7280]">
                按{platform === 'wechat' ? '阅读' : '浏览'}排序，仅统计本平台 · 互动率 =（{platform === 'wechat' ? '点赞 + 在看/分享' : '点赞 + 评论 + 收藏'}）÷ {platform === 'wechat' ? '阅读' : '浏览'}
              </p>
            </div>
            <span className="text-[12px] text-[#6B7280]">共 {ranking.length} 篇</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-t border-[#E6E8EC]">
              <thead className="bg-[#F9FAFC]">
                <tr>
                  <th className="th w-[52px]">#</th>
                  <th className="th">标题</th>
                  <th className="th w-[110px]">最近日期</th>
                  {activeFields.map((f) => (
                    <th key={f.key} className="th w-[96px] text-right">
                      {f.label}
                    </th>
                  ))}
                  <th className="th w-[90px] text-right">互动率</th>
                </tr>
              </thead>
              <tbody>
                {ranking.length === 0 ? (
                  <tr>
                    <td className="td" colSpan={4 + activeFields.length}>
                      <EmptyState text="暂无表现数据" hint={rangeDays > 0 ? '当前时间范围内没有数据，可切到「全部」查看' : '录入数据后自动生成排行'} />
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
                      <td className="td text-right font-medium tabular-nums text-[#1F3A5F]">{interactionRate(row.fields)}</td>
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
