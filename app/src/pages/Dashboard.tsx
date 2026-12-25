import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  FileText,
  Lightbulb,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { canWrite, factsReady, pickTodayTopics, useAppStore } from '../store/useAppStore'
import type { Article, ArticleStatus } from '../types'
import StatCard from '../components/StatCard'
import StatusBadge from '../components/StatusBadge'
import PlatformBadge from '../components/PlatformBadge'
import SampleTag from '../components/SampleTag'
import EmptyState from '../components/EmptyState'
import ConfirmDialog from '../components/ConfirmDialog'
import { daysAgo, shortDateTime, today, weekdayCN } from '../lib/formatDate'
import { liveCompliance } from '../lib/guards'
import { STATUS_META } from '../lib/platform'

function greeting(): string {
  const h = new Date().getHours()
  if (h < 6) return '凌晨好'
  if (h < 11) return '上午好'
  if (h < 14) return '中午好'
  if (h < 18) return '下午好'
  return '晚上好'
}

interface SeriesPoint {
  date: string
  value: number
}

export default function Dashboard() {
  const navigate = useNavigate()
  const articles = useAppStore((s) => s.articles)
  const topics = useAppStore((s) => s.topics)
  const metrics = useAppStore((s) => s.metrics)
  const recordLogs = useAppStore((s) => s.recordLogs)
  const adoptTopic = useAppStore((s) => s.adoptTopic)
  const ignoreTopic = useAppStore((s) => s.ignoreTopic)
  const busy = useAppStore((s) => s.busy)
  const [adoptingId, setAdoptingId] = useState<string | null>(null)
  const role = useAppStore((s) => s.role)
  const complianceWords = useAppStore((s) => s.complianceWords)
  const writable = canWrite(role)
  const todayTopics = useMemo(() => pickTodayTopics(topics), [topics])

  const todayStr = today()
  const todayLogCount = useMemo(() => recordLogs.filter((l) => l.time.startsWith(todayStr)).length, [recordLogs, todayStr])
  const todayNewArticles = useMemo(() => articles.filter((a) => (a.createdAt ?? '').startsWith(todayStr)).length, [articles, todayStr])
  const overdueDays = 3
  const [recentKeyword, setRecentKeyword] = useState('')
  const [recentStatus, setRecentStatus] = useState<'all' | ArticleStatus>('all')
  const [recentSelected, setRecentSelected] = useState<string[]>([])
  const [batchDeleteOpen, setBatchDeleteOpen] = useState(false)
  const deleteArticles = useAppStore((s) => s.deleteArticles)

  /** 阻塞原因（用业务语言告诉运营这篇卡在哪里，而不是只给状态名） */
  const blockerOf = (a: Article): string => {
    if (a.status === 'DRAFT_QUALITY_FAIL') return '机检未达标，需修改或人工确认'
    if (a.status === 'PUBLISHED') return '已发布'
    if (a.status === 'READY') return '待排期或标记发布'
    if (a.status === 'SCHEDULED') return '已排期，到期后人工发布'
    if (a.status === 'HUMAN_REVIEWED') return '待设为可发布'
    if (a.status === 'REJECTED') return `已退回修改（第 ${a.returnCount} 次）`
    const facts = factsReady(a)
    if (!facts.ok) return facts.message
    const comp = liveCompliance(a, complianceWords)
    if (comp.level === 'block') return `合规命中高危词 ${comp.hits.filter((h) => h.level === 'block').length} 处`
    if (a.status === 'FACT_CHECKED') return '事实已核，待合规预检与提交复核'
    if (a.status === 'COMPLIANCE_PASSED') return '合规已过，待提交人工复核'
    return '待提交人工复核'
  }

  const counts = useMemo(() => {
    const pendingReview = articles.filter((a) => a.status === 'FACT_CHECKED' || a.status === 'COMPLIANCE_PASSED')
    const draft = articles.filter((a) => a.status === 'DRAFT')
    const ready = articles.filter((a) => a.status === 'READY')
    const published = articles.filter((a) => a.status === 'PUBLISHED')
    return {
      pendingReview,
      draft,
      ready,
      published,
      todayPending: topics.filter((t) => t.status === 'pending' && t.date === today()),
    }
  }, [articles, topics])

  const recentArticles = useMemo(() => {
    const kw = recentKeyword.trim().toLowerCase()
    return [...articles]
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .filter((a) => {
        if (recentStatus !== 'all' && a.status !== recentStatus) return false
        if (kw && !`${a.title} ${a.platform === 'wechat' ? '公众号' : '小红书'}`.toLowerCase().includes(kw)) return false
        return true
      })
      .slice(0, 8)
  }, [articles, recentKeyword, recentStatus])

  const statusOptions = useMemo(() => {
    const present = new Set(articles.map((a) => a.status))
    return Array.from(present).map((s) => ({ value: s, label: STATUS_META[s].label }))
  }, [articles])

  const wechatSeries = useMemo<SeriesPoint[]>(() => {
    const map = new Map<string, number>()
    metrics
      .filter((m) => m.platform === 'wechat')
      .forEach((m) => map.set(m.date, (map.get(m.date) ?? 0) + (m.fields.reads ?? 0)))
    return [...map.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, value]) => ({ date: date.slice(5), value }))
  }, [metrics])

  const xhsSeries = useMemo<SeriesPoint[]>(() => {
    const map = new Map<string, number>()
    metrics
      .filter((m) => m.platform === 'xhs')
      .forEach((m) => map.set(m.date, (map.get(m.date) ?? 0) + (m.fields.views ?? 0)))
    return [...map.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, value]) => ({ date: date.slice(5), value }))
  }, [metrics])

  const handleAdopt = async (topicId: string) => {
    if (adoptingId) return
    setAdoptingId(topicId)
    try {
      // 采纳即由大模型围绕选题直接撰写专业文章（失败会回滚，不生成占位稿）
      const article = await adoptTopic(topicId)
      if (article) navigate(`/compose/${article.id}`)
    } finally {
      setAdoptingId(null)
    }
  }

  const todoGroups: Array<{ key: string; label: string; hint: string; items: Article[]; tone: string }> = [
    { key: 'draft', label: '待核查', hint: '事实/合规未完成', items: counts.draft, tone: 'bg-[#F0F2F5] text-[#6B7280]' },
    {
      key: 'review',
      label: '待复核',
      hint: '等待人工复核',
      items: counts.pendingReview,
      tone: 'bg-[#E8F1FB] text-[#1F5FAF]',
    },
    { key: 'ready', label: '待发布', hint: '已可发布，等待排期', items: counts.ready, tone: 'bg-[#FBF3E4] text-[#9A6B18]' },
  ]

  return (
    <div className="space-y-5">
      {/* 欢迎语 */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[22px] font-semibold tracking-tight text-[#1F2933]">
            {greeting()}，今天也把「事实」放在第一位
          </h2>
          <p className="mt-1.5 text-[13px] text-[#6B7280]">
            {today()} {weekdayCN()} · 面向银行校招与在职银行人的考证规划内容号
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" className="btn-ghost" onClick={() => navigate('/topics')}>
            <Lightbulb size={15} /> 生成今日选题
          </button>
          <button type="button" className="btn-primary" onClick={() => navigate('/compose')}>
            <FileText size={15} /> 开始创作
          </button>
        </div>
      </div>

      {/* 4 个统计卡 */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="今日推荐选题"
          value={counts.todayPending.length}
          hint={`今日待采纳 ${counts.todayPending.length} 条 · 点击进入智能选题`}
          tone="gold"
          icon={<Sparkles size={17} />}
          onClick={() => navigate('/topics')}
        />
        <StatCard
          label="待复核文章"
          value={counts.pendingReview.length}
          hint="事实已核 / 合规通过，等待人工复核 · 点击进入内容创作"
          tone="navy"
          icon={<ShieldCheck size={17} />}
          onClick={() => navigate('/compose')}
        />
        <StatCard
          label="已发布"
          value={counts.published.length}
          hint={`今日新增 ${todayNewArticles} 篇 · 两平台合计仅篇数，指标不加总`}
          tone="green"
          icon={<CheckCircle2 size={17} />}
          onClick={() => navigate('/publish')}
        />
        <StatCard
          label="记录总数"
          value={recordLogs.length}
          hint={`今日新增 ${todayLogCount} 条 · 点击查看操作流水`}
          tone="muted"
          icon={<CalendarDays size={17} />}
          onClick={() => navigate('/records')}
        />
      </div>

      {/* 今日推荐 + 待办 */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.55fr_1fr]">
        <section className="card card-pad">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <div className="section-title">今日 3 条爆款选题推荐</div>
              <p className="mt-1 text-xs text-[#6B7280]">
                {todayTopics.some((t) => t.sourceUrl)
                  ? '联网实时检索生成，附原文来源，按评分排序'
                  : '本地规则从选题模板池生成，按评分排序（在「智能选题」可联网生成最新 3 条）'}
              </p>
            </div>
            {todayTopics.some((t) => t.sourceUrl) ? (
              <span className="chip bg-[#EDF7F1] text-[11.5px] text-[#1B7A43]">联网实时</span>
            ) : (
              <SampleTag />
            )}
          </div>

          {todayTopics.length === 0 ? (
            <EmptyState
              text="今天还没有推荐选题"
              hint="点击「生成今日选题」，从模板池轮换出 3 条不同的选题方向"
              action={
                <button type="button" className="btn-primary" onClick={() => navigate('/topics')}>
                  去智能选题
                </button>
              }
            />
          ) : (
            <div className="space-y-3">
              {todayTopics.map((topic) => (
                <article
                  key={topic.id}
                  className="rounded-xl border border-[#E6E8EC] p-4 transition-colors hover:border-[#C6CEDA]"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex h-14 w-14 flex-none flex-col items-center justify-center rounded-xl bg-[#EEF2F8]">
                      <span className="text-[19px] font-semibold leading-none text-[#1F3A5F]">{topic.score}</span>
                      <span className="mt-1 text-[10px] text-[#6B7280]">评分</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-[15px] font-semibold leading-snug text-[#1F2933]">{topic.title}</h3>
                      </div>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-[#6B7280]">{topic.angle}</p>
                      <ul className="mt-2 space-y-1">
                        {topic.reasons.map((reason, i) => (
                          <li key={i} className="flex gap-1.5 text-[12.5px] leading-relaxed text-[#3A4655]">
                            <span className="mt-[7px] h-1 w-1 flex-none rounded-full bg-[#C9A063]" />
                            {reason}
                          </li>
                        ))}
                      </ul>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {topic.platformFit.map((p) => (
                            <PlatformBadge key={p} platform={p} />
                          ))}
                          <span className="chip bg-[#F0F2F5] text-[#6B7280]">{topic.category}</span>
                          {topic.sourceUrl ? (
                            <a
                              href={topic.sourceUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[11.5px] text-[#2C4E7A] underline decoration-dotted hover:text-[#1F3A5F]"
                              title={topic.basisTitle ?? topic.sourceUrl}
                            >
                              <ExternalLink size={11} /> 查看来源
                            </a>
                          ) : null}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            className="btn-quiet btn-sm"
                            disabled={!writable}
                            title={writable ? undefined : '当前为「查看者」角色，无法操作选题'}
                            onClick={() => ignoreTopic(topic.id)}
                          >
                            忽略
                          </button>
                          <button
                            type="button"
                            className="btn-primary btn-sm"
                            disabled={!writable || Boolean(adoptingId) || Boolean(busy)}
                            title={writable ? '采纳后由大模型围绕选题直接撰写专业文章（自由行文，不限定结构/字数）' : '当前为「查看者」角色，无法采纳选题'}
                            onClick={() => void handleAdopt(topic.id)}
                          >
                            {adoptingId === topic.id ? '大模型撰写中…' : '采纳并创作'} <ArrowRight size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="card card-pad">
          <div className="section-title">待办</div>
          <p className="mt-1 text-xs text-[#6B7280]">按流程状态分组，点击卡片进入创作</p>
          <div className="mt-4 space-y-4">
            {todoGroups.map((group) => (
              <div key={group.key}>
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`chip ${group.tone}`}>{group.label}</span>
                    <span className="text-[11.5px] text-[#9AA3AF]">{group.hint}</span>
                  </div>
                  <span className="text-[12px] font-medium text-[#6B7280]">{group.items.length}</span>
                </div>
                {group.items.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-[#E6E8EC] px-3 py-2.5 text-[12px] text-[#9AA3AF]">
                    暂无{group.label}文章
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {group.items.slice(0, 4).map((a) => {
                      const waitDays = daysAgo(a.updatedAt)
                      return (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => navigate(`/compose/${a.id}`)}
                          className="flex w-full items-start justify-between gap-2 rounded-lg border border-[#E6E8EC] px-3 py-2 text-left transition-colors hover:border-[#C6CEDA] hover:bg-[#F9FAFC]"
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] text-[#1F2933]">{a.title}</span>
                            <span className="mt-0.5 block truncate text-[11.5px] text-[#9AA3AF]" title={blockerOf(a)}>
                              {blockerOf(a)}
                            </span>
                          </span>
                          <span className="flex flex-none flex-col items-end gap-1">
                            <PlatformBadge platform={a.platform} />
                            {waitDays > overdueDays ? (
                              <span className="chip bg-[#FBEAEA] text-[10.5px] text-[#B42318]">滞留 {waitDays} 天</span>
                            ) : null}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* 最近文章 */}
      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div>
            <div className="section-title">最近文章</div>
            <p className="mt-1 text-xs text-[#6B7280]">按更新时间排序 · 可搜索与按状态筛选 · 支持勾选批量删除（进回收站可还原）</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {writable && recentSelected.length > 0 ? (
              <button type="button" className="btn-danger btn-sm" onClick={() => setBatchDeleteOpen(true)}>
                <Trash2 size={13} /> 批量删除（{recentSelected.length}）
              </button>
            ) : null}
            <div className="relative">
              <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9AA3AF]" />
              <input
                value={recentKeyword}
                onChange={(e) => setRecentKeyword(e.target.value)}
                placeholder="搜索文章标题"
                className="input w-[180px] py-1.5 pl-7 text-[12.5px]"
              />
            </div>
            <select
              value={recentStatus}
              onChange={(e) => setRecentStatus(e.target.value as 'all' | ArticleStatus)}
              className="input w-[130px] py-1.5 text-[12.5px]"
            >
              <option value="all">全部状态</option>
              {statusOptions.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <button type="button" className="btn-ghost btn-sm" onClick={() => navigate('/compose')}>
              全部文章
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-t border-[#E6E8EC]">
            <thead className="bg-[#F9FAFC]">
              <tr>
                {writable ? (
                  <th className="th w-[40px]">
                    <input
                      type="checkbox"
                      aria-label="全选当前列表文章"
                      checked={recentArticles.length > 0 && recentArticles.every((a) => recentSelected.includes(a.id))}
                      onChange={(e) =>
                        setRecentSelected(
                          e.target.checked
                            ? Array.from(new Set([...recentSelected, ...recentArticles.map((a) => a.id)]))
                            : recentSelected.filter((id) => !recentArticles.some((a) => a.id === id)),
                        )
                      }
                      className="h-4 w-4 accent-[#1F3A5F]"
                    />
                  </th>
                ) : null}
                <th className="th">标题</th>
                <th className="th w-[110px]">平台</th>
                <th className="th w-[130px]">状态</th>
                <th className="th w-[130px]">更新时间</th>
                <th className="th w-[100px] text-right">操作</th>
              </tr>
            </thead>
            <tbody>
              {recentArticles.length === 0 ? (
                <tr>
                  <td className="td" colSpan={writable ? 6 : 5}>
                    <EmptyState text="还没有文章" hint="从智能选题采纳，或直接新建空白文章" />
                  </td>
                </tr>
              ) : (
                recentArticles.map((a) => (
                  <tr key={a.id} className="border-t border-[#F0F2F5] hover:bg-[#FBFCFD]">
                    {writable ? (
                      <td className="td">
                        <input
                          type="checkbox"
                          aria-label={`选择 ${a.title || '未命名文章'}`}
                          checked={recentSelected.includes(a.id)}
                          onChange={() =>
                            setRecentSelected((prev) =>
                              prev.includes(a.id) ? prev.filter((id) => id !== a.id) : [...prev, a.id],
                            )
                          }
                          className="h-4 w-4 accent-[#1F3A5F]"
                        />
                      </td>
                    ) : null}
                    <td className="td max-w-[380px]">
                      <div className="truncate font-medium text-[#1F2933]">{a.title || '（未填写标题）'}</div>
                    </td>
                    <td className="td">
                      <PlatformBadge platform={a.platform} />
                    </td>
                    <td className="td">
                      <StatusBadge status={a.status} />
                    </td>
                    <td className="td text-[#6B7280]">{shortDateTime(a.updatedAt)}</td>
                    <td className="td text-right">
                      <button
                        type="button"
                        className="btn-quiet btn-sm"
                        onClick={() => navigate(`/compose/${a.id}`)}
                      >
                        进入创作
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 双平台数据概览 */}
      <section className="card card-pad">
        <div className="mb-1 flex items-center justify-between">
          <div className="section-title">双平台数据概览</div>
          <span className="chip bg-[#FDF8EE] text-[#9A6B18]">
            <BarChart3 size={12} /> 两平台指标口径不同，不可相加
          </span>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="rounded-xl border border-[#E6E8EC] p-4">
            <div className="flex items-center justify-between">
              <div className="text-[13px] font-semibold text-[#1F2933]">公众号 · 阅读趋势</div>
              <PlatformBadge platform="wechat" />
            </div>
            <div className="mt-3 h-[190px]">
              {wechatSeries.length === 0 ? (
                <EmptyState text="暂无公众号数据" hint="在「数据中心」录入后即可看到趋势" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={wechatSeries} margin={{ top: 6, right: 4, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EDEFF3" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#9AA3AF' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      formatter={(v) => [`${String(v)}`, '阅读']}
                      contentStyle={{ fontSize: 12, borderRadius: 10, border: '1px solid #E6E8EC' }}
                    />
                    <Bar dataKey="value" fill="#1F3A5F" radius={[5, 5, 0, 0]} maxBarSize={26} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-[#E6E8EC] p-4">
            <div className="flex items-center justify-between">
              <div className="text-[13px] font-semibold text-[#1F2933]">小红书 · 浏览趋势</div>
              <PlatformBadge platform="xhs" />
            </div>
            <div className="mt-3 h-[190px]">
              {xhsSeries.length === 0 ? (
                <EmptyState text="暂无小红书数据" hint="在「数据中心」录入后即可看到趋势" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={xhsSeries} margin={{ top: 6, right: 4, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EDEFF3" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#9AA3AF' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      formatter={(v) => [`${String(v)}`, '浏览']}
                      contentStyle={{ fontSize: 12, borderRadius: 10, border: '1px solid #E6E8EC' }}
                    />
                    <Bar dataKey="value" fill="#C9A063" radius={[5, 5, 0, 0]} maxBarSize={26} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
        <p className="mt-3 text-[11.5px] text-[#9AA3AF]">
          数据来源：本系统内「数据中心」录入的示例数据（示例数据，不代表真实后台数据）。
        </p>
      </section>

      <ConfirmDialog
        open={batchDeleteOpen}
        title={`批量删除 ${recentSelected.length} 篇文章`}
        description="所选文章会移入「记录管理 · 回收站」，可在回收站中还原；待排期记录会同时取消。"
        detail="删除后对应文章的质量报告缓存一并清除；回收站还原时保留文章删除前的状态与内容。"
        confirmText={`确认删除（${recentSelected.length}）`}
        onCancel={() => setBatchDeleteOpen(false)}
        onConfirm={() => {
          deleteArticles(recentSelected)
          setRecentSelected([])
          setBatchDeleteOpen(false)
        }}
      />
    </div>
  )
}
