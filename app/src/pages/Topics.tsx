import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, ArrowRight, ChevronLeft, ChevronRight, ExternalLink, Filter, Globe, Lightbulb, Loader2, RefreshCw, Search, Sparkles, Trash2, WifiOff } from 'lucide-react'
import { useAppStore, canWrite } from '../store/useAppStore'
import type { DirectionTopicPool, Platform, Topic } from '../types'
import PlatformBadge from '../components/PlatformBadge'
import SampleTag from '../components/SampleTag'
import EmptyState from '../components/EmptyState'
import ConfirmDialog from '../components/ConfirmDialog'
import StatCard from '../components/StatCard'
import ProvenanceBadge from '../components/ProvenanceBadge'
import { shortDateTime, today } from '../lib/formatDate'
import { DATE_CHECK_INTERVAL_HOURS, SOURCE_TRUST_LABEL, judgeSourceTrust } from '../lib/config'
import { DEFAULT_DIRECTION_KEY, TOPIC_DIRECTIONS, directionLabel } from '../lib/topicDirections'

const STATUS_LABEL: Record<Topic['status'], { label: string; tone: string }> = {
  pending: { label: '待采纳', tone: 'bg-[#F0F2F5] text-[#6B7280]' },
  adopted: { label: '已采纳', tone: 'bg-[#EDF7F1] text-[#1B7A43]' },
  ignored: { label: '已忽略', tone: 'bg-[#F9FAFC] text-[#9AA3AF]' },
}

export default function Topics() {
  const navigate = useNavigate()
  const topics = useAppStore((s) => s.topics)
  const role = useAppStore((s) => s.role)
  const busy = useAppStore((s) => s.busy)
  const busyDirection = useAppStore((s) => s.busyDirection)
  const topicRun = useAppStore((s) => s.topicRun)
  const directionPools = useAppStore((s) => s.directionPools)
  const ensureDirectionTopicsOnEnter = useAppStore((s) => s.ensureDirectionTopicsOnEnter)
  const refreshDirectionBatch = useAppStore((s) => s.refreshDirectionBatch)
  const generateAllDirections = useAppStore((s) => s.generateAllDirections)
  const [adoptingId, setAdoptingId] = useState<string | null>(null)
  const [activeDir, setActiveDir] = useState<string>(DEFAULT_DIRECTION_KEY)
  const adoptTopic = useAppStore((s) => s.adoptTopic)
  const ignoreTopic = useAppStore((s) => s.ignoreTopic)
  const resetTopicStatus = useAppStore((s) => s.resetTopicStatus)
  const deleteTopic = useAppStore((s) => s.deleteTopic)

  /* ---------------- 分方向每日 3 条触发机制（FR-71 三档） ---------------- */
  // 主触发：进入选题页 / 点击方向菜单时确保该方向当日池（同日已生成则复用，不重复联网）
  useEffect(() => {
    void ensureDirectionTopicsOnEnter(activeDir)
  }, [ensureDirectionTopicsOnEnter, activeDir])

  // 辅助：页面常驻每 6 小时检查一次跨天（关闭页面不生成，无服务端 cron）
  useEffect(() => {
    const timer = setInterval(() => {
      void ensureDirectionTopicsOnEnter(activeDir)
    }, DATE_CHECK_INTERVAL_HOURS * 3600 * 1000)
    return () => clearInterval(timer)
  }, [ensureDirectionTopicsOnEnter, activeDir])

  const topicsById = useMemo(() => new Map(topics.map((t) => [t.id, t])), [topics])

  const dateAnchor = today()
  /** 读取某方向「今日」的池（过期池视为不存在） */
  const poolOf = (key: string): DirectionTopicPool | null => {
    const p = directionPools[key]
    return p && p.date === dateAnchor ? p : null
  }
  const activePool = poolOf(activeDir)

  /**
   * 降级且当日池为空（QA-R3-01 ⑤）：必须显式显示「今日暂无可用选题（联网降级）」，
   * **不得**把旧选题顶上来充当今日 3 条（与横幅「不冒充当日新选题」保持一致）。
   */
  const degradedEmpty = Boolean(activePool?.degraded && activePool.items.length === 0)

  const activeTopics = useMemo<Topic[]>(() => {
    const items = activePool?.items ?? []
    return items.map((item) => topicsById.get(item.topicId)).filter((t): t is Topic => Boolean(t))
  }, [activePool, topicsById])

  const noPools = TOPIC_DIRECTIONS.every((d) => !poolOf(d.key))

  const todayWebCount = useMemo(() => {
    return TOPIC_DIRECTIONS.reduce((sum, d) => {
      const p = directionPools[d.key]
      if (!p || p.date !== dateAnchor) return sum
      return sum + p.items.filter((i) => Boolean(i.sourceUrl)).length
    }, 0)
  }, [directionPools, dateAnchor])

  const [statusFilter, setStatusFilter] = useState<'all' | Topic['status']>('all')
  const [platformFilter, setPlatformFilter] = useState<'all' | Platform>('all')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [keyword, setKeyword] = useState('')
  const [sortBy, setSortBy] = useState<'default' | 'score' | 'date'>('default')
  const [page, setPage] = useState(1)
  const [pendingDelete, setPendingDelete] = useState<Topic | null>(null)
  const [pendingRestore, setPendingRestore] = useState<Topic | null>(null)

  const writable = canWrite(role)
  const generating = busy === 'topics'

  const categories = useMemo(() => Array.from(new Set(topics.map((t) => t.category))), [topics])

  /** 当前方向（或全局）最近一次联网生成失败 / 空结果终态：给用户明确失败提示与重试入口 */
  const activeRun = topicRun && (topicRun.scope === activeDir || topicRun.scope === 'all') ? topicRun : null

  const filtered = useMemo(() => {
    const kw = keyword.trim().toLowerCase()
    const list = topics.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false
      if (platformFilter !== 'all' && !t.platformFit.includes(platformFilter)) return false
      if (categoryFilter !== 'all' && t.category !== categoryFilter) return false
      if (kw) {
        const haystack = `${t.title} ${t.angle} ${t.category} ${t.source ?? ''} ${t.basisTitle ?? ''}`.toLowerCase()
        if (!haystack.includes(kw)) return false
      }
      return true
    })
    if (sortBy === 'score') return [...list].sort((a, b) => b.score - a.score)
    if (sortBy === 'date') return [...list].sort((a, b) => b.date.localeCompare(a.date) || b.score - a.score)
    return list
  }, [topics, statusFilter, platformFilter, categoryFilter, keyword, sortBy])

  const PAGE_SIZE = 10
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pagedTopics = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage],
  )

  const handleRetryActive = () => {
    if (busy) return
    if (activePool && activePool.items.length > 0) {
      void refreshDirectionBatch(activeDir)
    } else {
      void ensureDirectionTopicsOnEnter(activeDir)
    }
  }

  const stats = useMemo(() => {
    const total = topics.length
    const adopted = topics.filter((t) => t.status === 'adopted').length
    const pending = topics.filter((t) => t.status === 'pending').length
    const ignored = topics.filter((t) => t.status === 'ignored').length
    return { total, adopted, pending, ignored, rate: total === 0 ? 0 : Math.round((adopted / total) * 100) }
  }, [topics])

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

  return (
    <div className="space-y-5">
      {/* 今日推荐大卡 */}
      <section className="card card-pad">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[17px] font-semibold tracking-tight text-[#1F2933]">今日爆款主题推荐 · 分方向</h2>
              <span className={`chip text-[11.5px] ${todayWebCount > 0 ? 'bg-[#EDF7F1] text-[#1B7A43]' : 'bg-[#F0F2F5] text-[#6B7280]'}`}>
                <Globe size={12} /> {todayWebCount > 0 ? `联网实时生成 ${todayWebCount} 条` : '尚未联网生成'}
              </span>
              {activePool && activePool.items.length > 0 ? (
                <ProvenanceBadge
                  provenance={{
                    engine: activePool.engine,
                    provider: activePool.degraded ? undefined : activePool.provider,
                  }}
                  degraded={activePool.degraded}
                  degradedReason="联网不可用或未生成新选题，当前不冒充当日新选题"
                />
              ) : null}
              {noPools ? <SampleTag /> : null}
            </div>
            <p className="mt-1.5 text-[13px] text-[#6B7280]">
              按方向生成：银行资讯 / 银行人职场日常 / 银行考证 / 银行职场提升 / 银行校招求职，每个方向每日 3 条带来源的选题（可配大模型自动改写）；点击下方方向菜单切换查看。
              {activePool?.generatedAt ? ` 当前「${directionLabel(activeDir)}」池生成于 ${shortDateTime(activePool.generatedAt)}（${activePool.engine === 'llm' ? '联网·大模型' : '联网·规则'}）。` : ''}
            </p>
            {activePool?.degraded ? (
              <div className="mt-2 flex items-center gap-2 rounded-lg bg-[#FDF8EE] px-3 py-2 text-[12px] text-[#9A6B18]">
                <WifiOff size={13} /> 联网不可用，未生成当日新选题（已标记降级，不使用旧选题冒充当日新选题）
              </div>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!writable || Boolean(busy)}
              onClick={() => void refreshDirectionBatch(activeDir)}
              className="btn-ghost"
              title="换一批当前方向：只替换未采纳项，已采纳 / 已写稿的不被覆盖（7 天去重生效）"
            >
              <RefreshCw size={15} /> 换一批
            </button>
            <button
              type="button"
              disabled={!writable || Boolean(busy)}
              onClick={() => void generateAllDirections()}
              className="btn-primary"
              title="一次生成所有方向今日各 3 条选题（已生成的方向自动跳过）"
            >
              {generating ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
              {generating ? '生成中…' : '生成全部方向（5×3）'}
            </button>
          </div>
        </div>

        {/* 联网失败 / 空结果终态：明确告知并允许重试（按钮已恢复可点，不会停在生成中） */}
        {activeRun && !generating ? (
          <div
            role="status"
            className={`mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg px-3 py-2 text-[12.5px] ${
              activeRun.status === 'failed' ? 'bg-[#FDF3F2] text-[#B42318]' : 'bg-[#FDF8EE] text-[#9A6B18]'
            }`}
          >
            <span className="flex min-w-0 items-center gap-1.5">
              <AlertTriangle size={13} className="flex-none" />
              <span className="min-w-0 break-words">
                {activeRun.status === 'failed' ? '联网生成失败' : '本次未拿到新选题'}：{activeRun.message}
              </span>
            </span>
            <button type="button" disabled={!writable || Boolean(busy)} onClick={handleRetryActive} className="btn-ghost btn-sm flex-none">
              <RefreshCw size={13} /> 重试
            </button>
          </div>
        ) : null}

        {/* 方向菜单：点击切换查看各方向当日 3 条选题 */}
        <div role="tablist" aria-label="选题方向" className="mb-4 flex flex-wrap items-center gap-1.5 rounded-xl bg-[#F5F6F8] p-1.5">
          {TOPIC_DIRECTIONS.map((d) => {
            const p = poolOf(d.key)
            const n = p?.items.length ?? 0
            const active = d.key === activeDir
            const failed =
              !busy && n === 0 && topicRun !== null && (topicRun.scope === d.key || topicRun.scope === 'all') && topicRun.status === 'failed'
            return (
              <button
                key={d.key}
                type="button"
                role="tab"
                aria-selected={active}
                data-direction={d.key}
                onClick={() => setActiveDir(d.key)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors ${
                  active ? 'bg-[#1F3A5F] text-white shadow-sm' : 'text-[#3A4655] hover:bg-white hover:text-[#1F3A5F]'
                }`}
              >
                {d.label}
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10.5px] leading-none ${
                    active
                      ? 'bg-white/20 text-white'
                      : failed
                        ? 'bg-[#FBEAEA] text-[#B42318]'
                        : n > 0
                          ? 'bg-[#EDF7F1] text-[#1B7A43]'
                          : 'bg-white text-[#9AA3AF]'
                  }`}
                >
                  {n > 0 ? `${n}/3` : busy && busyDirection === d.key ? '生成中' : failed ? '生成失败' : '待生成'}
                </span>
              </button>
            )
          })}
        </div>

        {generating && activeTopics.length === 0 ? (
          <EmptyState
            text={
              busyDirection && busyDirection !== activeDir
                ? `已排队：「${directionLabel(activeDir)}」将在当前「${directionLabel(busyDirection)}」生成完成后自动生成…`
                : `正在联网检索「${directionLabel(activeDir)}」今日 3 条选题…`
            }
            hint={
              busyDirection && busyDirection !== activeDir
                ? '当前方向生成完成后会自动继续，无需手动操作'
                : '正在检索最新信息并校验来源时效，请稍候'
            }
            action={<Loader2 size={16} className="animate-spin text-[#1F3A5F]" />}
          />
        ) : activeTopics.length === 0 ? (
          degradedEmpty ? (
            <EmptyState
              text="今日暂无可用选题（联网降级）"
              hint="联网不可用或未拿到新选题，已保留空池、不使用旧选题冒充当日新选题。稍后可点右上角「换一批 / 生成全部方向」重试。"
              action={
                <button
                  type="button"
                  className="btn-primary btn-sm"
                  disabled={!writable || Boolean(busy)}
                  onClick={handleRetryActive}
                >
                  {generating ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />} 重试联网生成
                </button>
              }
            />
          ) : (
            <EmptyState
              text={`「${directionLabel(activeDir)}」方向今日尚未生成`}
              hint="点击下方按钮联网生成该方向的 3 条选题（每条带可核验来源）"
              action={
                <button
                  type="button"
                  className="btn-primary btn-sm"
                  disabled={!writable || Boolean(busy)}
                  onClick={() => void ensureDirectionTopicsOnEnter(activeDir)}
                >
                  联网生成「{directionLabel(activeDir)}」3 条
                </button>
              }
            />
          )
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {activeTopics.map((topic, index) => (
              <article
                key={topic.id}
                className="flex flex-col rounded-xl border border-[#E6E8EC] p-4 transition-colors hover:border-[#C6CEDA]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-baseline gap-2">
                    <span className="text-[11px] font-medium text-[#9AA3AF]">#{index + 1}</span>
                    <span className="text-[20px] font-semibold leading-none text-[#1F3A5F]">{topic.score}</span>
                    <span className="text-[11px] text-[#9AA3AF]">/ 100</span>
                  </div>
                  <span className="chip bg-[#F0F2F5] text-[#6B7280]">{topic.category}</span>
                </div>

                <h3 className="mt-2.5 text-[15px] font-semibold leading-snug text-[#1F2933]">{topic.title}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-[#6B7280]">{topic.angle}</p>

                <ul className="mt-3 flex-1 space-y-1.5">
                  {topic.reasons.slice(0, 3).map((reason, i) => (
                    <li key={i} className="flex gap-1.5 text-[12.5px] leading-relaxed text-[#3A4655]">
                      <span className="mt-[7px] h-1 w-1 flex-none rounded-full bg-[#C9A063]" />
                      {reason}
                    </li>
                  ))}
                </ul>

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  {topic.platformFit.map((p) => (
                    <PlatformBadge key={p} platform={p} />
                  ))}
                  <ProvenanceBadge
                    provenance={{
                      engine: topic.sourceUrl ? topic.engine ?? 'rule' : undefined,
                      source: judgeSourceTrust(topic.sourceUrl),
                    }}
                  />
                  {!topic.sourceUrl ? (
                    <span className="chip bg-[#FDF8EE] text-[11px] text-[#9A6B18]" title="无来源选题不得进入写稿（FR-71 ②）">
                      来源待补
                    </span>
                  ) : null}
                </div>

                {topic.sourceUrl ? (
                  <a
                    href={topic.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2.5 inline-flex items-center gap-1 truncate text-[11.5px] text-[#2C4E7A] underline decoration-dotted hover:text-[#1F3A5F]"
                    title={`${topic.basisTitle ?? topic.sourceUrl} · ${SOURCE_TRUST_LABEL[judgeSourceTrust(topic.sourceUrl)]}`}
                  >
                    <ExternalLink size={11} /> {topic.source ?? '来源'} · {topic.basisTitle ? topic.basisTitle.slice(0, 22) : topic.sourceUrl.slice(0, 32)}
                    <span className="ml-1 text-[10.5px] text-[#9AA3AF]">（{SOURCE_TRUST_LABEL[judgeSourceTrust(topic.sourceUrl)]}）</span>
                  </a>
                ) : (
                  <div className="mt-2.5 text-[11.5px] text-[#9AA3AF]">来源待补：无来源选题不可写稿</div>
                )}

                <div className="mt-3.5 flex items-center gap-2 border-t border-[#F0F2F5] pt-3">
                  <button
                    type="button"
                    disabled={!writable}
                    onClick={() => ignoreTopic(topic.id)}
                    className="btn-quiet btn-sm"
                  >
                    忽略
                  </button>
                  <button
                    type="button"
                    disabled={!writable || !topic.sourceUrl || Boolean(adoptingId) || Boolean(busy)}
                    onClick={() => void handleAdopt(topic.id)}
                    className="btn-primary btn-sm flex-1 disabled:opacity-40"
                    title={topic.sourceUrl ? '采纳后由大模型围绕选题直接撰写专业文章（自由行文，不限定结构/字数）' : '来源待补：无来源选题禁用写稿（FR-71 ②）'}
                  >
                    {adoptingId === topic.id ? (
                      <>
                        <Loader2 size={13} className="animate-spin" /> 大模型撰写中…
                      </>
                    ) : topic.sourceUrl ? (
                      <>
                        采纳并创作 <ArrowRight size={13} />
                      </>
                    ) : (
                      '来源待补 · 禁写稿'
                    )}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 数据看板小条 */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="选题总数" value={stats.total} hint="含待采纳 / 已采纳 / 已忽略" tone="muted" />
        <StatCard label="待采纳" value={stats.pending} hint="可继续采纳或忽略" tone="navy" icon={<Lightbulb size={17} />} />
        <StatCard
          label="选题采纳率"
          value={`${stats.rate}%`}
          hint={`已采纳 ${stats.adopted} / 总数 ${stats.total}`}
          tone="gold"
        />
        <StatCard label="已忽略" value={stats.ignored} hint="可在记录管理中批量清理" tone="muted" />
      </section>

      {/* 选题池列表 */}
      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div>
            <div className="section-title">选题池</div>
            <p className="mt-1 text-xs text-[#6B7280]">全部主题与处理状态</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1 text-xs text-[#6B7280]">
              <Filter size={13} /> 筛选
            </span>
            <div className="relative">
              <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9AA3AF]" />
              <input
                value={keyword}
                onChange={(e) => {
                  setKeyword(e.target.value)
                  setPage(1)
                }}
                placeholder="搜索标题 / 角度 / 来源"
                className="input w-[190px] py-1.5 pl-7 text-[13px]"
              />
            </div>
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as 'default' | 'score' | 'date')
                setPage(1)
              }}
              className="input w-[130px] py-1.5 text-[13px]"
              title="排序方式"
            >
              <option value="default">默认排序</option>
              <option value="score">评分从高到低</option>
              <option value="date">日期从新到旧</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'all' | Topic['status'])
                setPage(1)
              }}
              className="input w-[112px] py-1.5 text-[13px]"
            >
              <option value="all">全部状态</option>
              <option value="pending">待采纳</option>
              <option value="adopted">已采纳</option>
              <option value="ignored">已忽略</option>
            </select>
            <select
              value={platformFilter}
              onChange={(e) => {
                setPlatformFilter(e.target.value as 'all' | Platform)
                setPage(1)
              }}
              className="input w-[112px] py-1.5 text-[13px]"
            >
              <option value="all">全部平台</option>
              <option value="wechat">公众号</option>
              <option value="xhs">小红书</option>
            </select>
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value)
                setPage(1)
              }}
              className="input w-[124px] py-1.5 text-[13px]"
            >
              <option value="all">全部分类</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-t border-[#E6E8EC]">
            <thead className="bg-[#F9FAFC]">
              <tr>
                <th className="th">选题</th>
                <th className="th w-[70px]">评分</th>
                <th className="th w-[120px]">适配平台</th>
                <th className="th w-[100px]">分类</th>
                <th className="th w-[90px]">状态</th>
                <th className="th w-[110px]">日期</th>
                <th className="th w-[180px] text-right">操作</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td className="td" colSpan={7}>
                    <EmptyState text="没有符合条件的选题" hint="调整筛选条件，或点击「生成今日选题」" />
                  </td>
                </tr>
              ) : (
                pagedTopics.map((topic) => (
                  <tr key={topic.id} className="border-t border-[#F0F2F5] hover:bg-[#FBFCFD]">
                    <td className="td max-w-[360px]">
                      <div className="truncate font-medium text-[#1F2933]">{topic.title}</div>
                      <div className="mt-0.5 truncate text-[12px] text-[#9AA3AF]">{topic.angle}</div>
                    </td>
                    <td className="td font-semibold text-[#1F3A5F]">{topic.score}</td>
                    <td className="td">
                      <div className="flex flex-wrap gap-1">
                        {topic.platformFit.map((p) => (
                          <PlatformBadge key={p} platform={p} />
                        ))}
                      </div>
                    </td>
                    <td className="td text-[#6B7280]">{topic.category}</td>
                    <td className="td">
                      <span className={`chip ${STATUS_LABEL[topic.status].tone}`}>{STATUS_LABEL[topic.status].label}</span>
                    </td>
                    <td className="td text-[12.5px] text-[#6B7280]">{topic.date}</td>
                    <td className="td text-right">
                      <div className="flex items-center justify-end gap-1">
                        {topic.status === 'pending' ? (
                          <>
                            <button
                              type="button"
                              disabled={!writable || Boolean(adoptingId) || Boolean(busy)}
                              className="btn-ghost btn-sm"
                              title="采纳后由大模型围绕选题直接撰写专业文章"
                              onClick={() => void handleAdopt(topic.id)}
                            >
                              {adoptingId === topic.id ? <Loader2 size={13} className="animate-spin" /> : '采纳并撰写'}
                            </button>
                            <button
                              type="button"
                              disabled={!writable}
                              className="btn-quiet btn-sm"
                              onClick={() => ignoreTopic(topic.id)}
                            >
                              忽略
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            disabled={!writable}
                            className="btn-quiet btn-sm"
                            onClick={() => setPendingRestore(topic)}
                            title="恢复为待采纳（会先确认）"
                          >
                            恢复待采纳
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={!writable}
                          className="rounded-md p-1.5 text-[#6B7280] hover:bg-[#FDF3F2] hover:text-[#B42318] disabled:opacity-30"
                          onClick={() => setPendingDelete(topic)}
                          title="删除选题"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F0F2F5] px-5 py-3 text-[11.5px] text-[#9AA3AF]">
          <span>
            共 {filtered.length} 条 / 全部 {topics.length} 条 · 最近生成时间 {shortDateTime(topics[0]?.date)}
          </span>
          {filtered.length > PAGE_SIZE ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                className="btn-ghost btn-sm disabled:opacity-40"
                disabled={safePage <= 1}
                onClick={() => setPage(safePage - 1)}
                aria-label="上一页"
              >
                <ChevronLeft size={13} />
              </button>
              <span className="text-[12px] text-[#6B7280]">
                第 {safePage} / {totalPages} 页
              </span>
              <button
                type="button"
                className="btn-ghost btn-sm disabled:opacity-40"
                disabled={safePage >= totalPages}
                onClick={() => setPage(safePage + 1)}
                aria-label="下一页"
              >
                <ChevronRight size={13} />
              </button>
            </div>
          ) : null}
        </div>
      </section>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="删除选题"
        description={`确定删除选题「${pendingDelete?.title ?? ''}」吗？`}
        detail="影响条数：1 条。删除后会写入回收站流水，不影响已创建的文章。"
        confirmText="确认删除"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) deleteTopic(pendingDelete.id)
          setPendingDelete(null)
        }}
      />

      <ConfirmDialog
        open={pendingRestore !== null}
        title="恢复为待采纳"
        description={`确定把「${pendingRestore?.title ?? ''}」恢复为待采纳状态吗？`}
        detail="影响条数：1 条。恢复后该选题重新进入待采纳列表，可再次采纳或忽略。"
        confirmText="确认恢复"
        tone="primary"
        onCancel={() => setPendingRestore(null)}
        onConfirm={() => {
          if (pendingRestore) resetTopicStatus(pendingRestore.id)
          setPendingRestore(null)
        }}
      />
    </div>
  )
}
