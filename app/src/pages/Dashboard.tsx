import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  FileText,
  Lightbulb,
  ShieldCheck,
  Sparkles,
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
import { canWrite, pickTodayTopics, useAppStore } from '../store/useAppStore'
import type { Article } from '../types'
import StatCard from '../components/StatCard'
import StatusBadge from '../components/StatusBadge'
import PlatformBadge from '../components/PlatformBadge'
import SampleTag from '../components/SampleTag'
import EmptyState from '../components/EmptyState'
import { shortDateTime, today, weekdayCN } from '../lib/formatDate'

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
  const writable = canWrite(role)
  const todayTopics = useMemo(() => pickTodayTopics(topics), [topics])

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

  const recentArticles = useMemo(
    () => [...articles].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 6),
    [articles],
  )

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
          hint="按评分排序，可直接采纳并创作"
          tone="gold"
          icon={<Sparkles size={17} />}
        />
        <StatCard
          label="待复核文章"
          value={counts.pendingReview.length}
          hint="事实已核 / 合规通过，等待人工复核"
          tone="navy"
          icon={<ShieldCheck size={17} />}
        />
        <StatCard
          label="已发布"
          value={counts.published.length}
          hint="公众号 + 小红书合计（仅篇数，不做指标相加）"
          tone="green"
          icon={<CheckCircle2 size={17} />}
        />
        <StatCard
          label="记录总数"
          value={recordLogs.length}
          hint="选题 / 核查 / 合规 / 复核 / 发布 / 数据流水"
          tone="muted"
          icon={<CalendarDays size={17} />}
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
                    {group.items.slice(0, 4).map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => navigate(`/compose/${a.id}`)}
                        className="flex w-full items-center justify-between gap-2 rounded-lg border border-[#E6E8EC] px-3 py-2 text-left transition-colors hover:border-[#C6CEDA] hover:bg-[#F9FAFC]"
                      >
                        <span className="min-w-0 flex-1 truncate text-[13px] text-[#1F2933]">{a.title}</span>
                        <PlatformBadge platform={a.platform} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* 最近文章 */}
      <section className="card overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4">
          <div>
            <div className="section-title">最近文章</div>
            <p className="mt-1 text-xs text-[#6B7280]">按更新时间排序</p>
          </div>
          <button type="button" className="btn-ghost btn-sm" onClick={() => navigate('/compose')}>
            全部文章
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-t border-[#E6E8EC]">
            <thead className="bg-[#F9FAFC]">
              <tr>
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
                  <td className="td" colSpan={5}>
                    <EmptyState text="还没有文章" hint="从智能选题采纳，或直接新建空白文章" />
                  </td>
                </tr>
              ) : (
                recentArticles.map((a) => (
                  <tr key={a.id} className="border-t border-[#F0F2F5] hover:bg-[#FBFCFD]">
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
    </div>
  )
}
