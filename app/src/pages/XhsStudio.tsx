import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Download,
  ExternalLink,
  GripVertical,
  Image as ImageIcon,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react'
import { canWrite, useAppStore } from '../store/useAppStore'
import type { Article, Topic, XhsCardKind, XhsCardLayout, XhsCardPlan, XhsModuleIcon, XhsModuleKey, XhsPaletteKey, XhsSceneKey } from '../types'
import XhsCardView from '../components/XhsCardView'
import XhsOverviewView from '../components/XhsOverviewView'
import EmptyState from '../components/EmptyState'
import ConfirmDialog from '../components/ConfirmDialog'
import StatusBadge from '../components/StatusBadge'
import { contentEngine, ENGINE_CHANGED_EVENT, type EngineStatus } from '../lib/engine'
import { canBeReady, checkPlatformLimits, liveCompliance, factsReady, resolvePlatformLimits } from '../lib/guards'
import { xhsBodyText } from '../lib/xhs'
import {
  buildImagePrompt,
  CARD_KIND_LABEL,
  XHS_LAYOUTS,
  XHS_PALETTES,
  XHS_PALETTE_KEYS,
  XHS_SCENES,
} from '../lib/xhsDesign'
import { XHS_MODULE_ICONS, XHS_MODULE_KEYS, XHS_MODULES } from '../lib/xhsKnowledge'
import { downloadCardPng, downloadOverviewPng, downloadXhsPack } from '../lib/xhsExport'
import { buildOverviewModel } from '../lib/xhsOverview'
import { today } from '../lib/formatDate'

const TITLE_LIMIT_ANCHOR = 20

function engineChips(engine: EngineStatus | null): Array<{ label: string; ok: boolean }> {
  if (!engine) return [{ label: '引擎检测中…', ok: false }]
  if (!engine.available) return [{ label: `内容引擎不可用${engine.error ? `：${engine.error}` : ''}`, ok: false }]
  const searchName = engine.search?.active === 'bing' ? '必应中国（免密钥）' : engine.search?.active === 'tavily' ? 'Tavily' : engine.search?.active === 'bocha' ? '博查' : '未就绪'
  return [
    { label: `联网检索：${searchName}`, ok: Boolean(engine.search?.active) },
    { label: `大模型：${engine.llm?.configured ? engine.llm.model : '未配置 → 规则合成'}`, ok: Boolean(engine.llm?.configured) },
    { label: `图像模型：${engine.image?.configured ? engine.image.model : '未配置 → 设计渲染器 SVG'}`, ok: Boolean(engine.image?.configured) },
  ]
}

export default function XhsStudio() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const articles = useAppStore((s) => s.articles)
  const topics = useAppStore((s) => s.topics)
  const role = useAppStore((s) => s.role)
  const busy = useAppStore((s) => s.busy)
  const topicRun = useAppStore((s) => s.topicRun)
  const platformRules = useAppStore((s) => s.platformRules)
  const complianceWords = useAppStore((s) => s.complianceWords)
  /** FR-74：小红书向选题统一走 `daily_topics_v1` 池（与智能选题同一生成链路，7 天去重） */
  const refreshDailyBatch = useAppStore((s) => s.refreshDailyBatch)
  const generateXhsFromTopic = useAppStore((s) => s.generateXhsFromTopic)
  const generateXhsNote = useAppStore((s) => s.generateXhsNote)
  const planXhsCards = useAppStore((s) => s.planXhsCards)
  const addXhsCard = useAppStore((s) => s.addXhsCard)
  const removeXhsCard = useAppStore((s) => s.removeXhsCard)
  const moveXhsCard = useAppStore((s) => s.moveXhsCard)
  const reorderXhsCards = useAppStore((s) => s.reorderXhsCards)
  const setXhsCardCover = useAppStore((s) => s.setXhsCardCover)
  const updateXhsCard = useAppStore((s) => s.updateXhsCard)
  const generateXhsCardImage = useAppStore((s) => s.generateXhsCardImage)
  const generateXhsImages = useAppStore((s) => s.generateXhsImages)
  const updateXhs = useAppStore((s) => s.updateXhs)
  const updateArticle = useAppStore((s) => s.updateArticle)
  const updateBlocks = useAppStore((s) => s.updateBlocks)
  const ignoreTopic = useAppStore((s) => s.ignoreTopic)
  const createArticle = useAppStore((s) => s.createArticle)
  const deleteArticle = useAppStore((s) => s.deleteArticle)
  const notify = useAppStore((s) => s.notify)

  const ensureDailyTopicsOnEnter = useAppStore((s) => s.ensureDailyTopicsOnEnter)

  /**
   * QA-R3-04：首次直接进入 `/xhs` 也要保证当日选题池就位。
   * 走与 `/topics` 同一条幂等链路（已有可用当日池 → 只同步镜像，不重复联网；降级冷却内不重试）。
   */
  useEffect(() => {
    void ensureDailyTopicsOnEnter({ platform: 'xhs' })
  }, [ensureDailyTopicsOnEnter])

  const writable = canWrite(role)

  /* ---------------- 引擎状态 ---------------- */
  const [engine, setEngine] = useState<EngineStatus | null>(null)
  const refreshEngine = () => {
    contentEngine.status().then(setEngine)
  }
  useEffect(() => {
    refreshEngine()
    // 设置页切换大模型后刷新顶部引擎状态 chips（在设置页修改后跳回本页时也会重新挂载拉取）
    window.addEventListener(ENGINE_CHANGED_EVENT, refreshEngine)
    return () => window.removeEventListener(ENGINE_CHANGED_EVENT, refreshEngine)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => {
    if (!busy) refreshEngine()
  }, [busy])

  /* ---------------- 选择笔记 / 卡片 ---------------- */
  const xhsArticles = useMemo(() => articles.filter((a) => a.platform === 'xhs'), [articles])
  const [selectedId, setSelectedId] = useState<string>(params.get('article') ?? '')
  const selected = xhsArticles.find((a) => a.id === selectedId) ?? xhsArticles.find((a) => a.id === params.get('article')) ?? xhsArticles[0]
  const [editingCardId, setEditingCardId] = useState<string | null>(null)
  const [draggingCardId, setDraggingCardId] = useState<string | null>(null)
  const [tagInput, setTagInput] = useState('')
  const [exporting, setExporting] = useState<string | null>(null)
  const [urlInput, setUrlInput] = useState('')
  const editorRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    setEditingCardId(null)
    setTagInput('')
    setUrlInput('')
  }, [selected?.id])

  const cards = selected?.xhs?.cards ?? []
  /** 总图：每次图集变化自动从全部卡片汇总（不需要额外模型调用） */
  const overview = useMemo(() => buildOverviewModel(cards, selected?.title ?? ''), [cards, selected?.title])
  const editingCard = cards.find((c) => c.id === editingCardId) ?? null
  const editingIndex = editingCard ? cards.findIndex((c) => c.id === editingCard.id) : -1
  const layout: XhsCardLayout = selected?.xhs?.layout ?? 'knowledge'

  const limitCheck = selected ? checkPlatformLimits(selected, platformRules) : null
  const limits = resolvePlatformLimits('xhs', platformRules)
  const bodyText = selected ? xhsBodyText(selected.blocks) : ''
  const liveResult = selected ? liveCompliance(selected, complianceWords) : null
  const factSummary = selected ? factsReady(selected) : null
  const readyGate = selected ? canBeReady(selected, complianceWords, platformRules) : null
  const blockWords = liveResult ? Array.from(new Set(liveResult.hits.filter((h) => h.level === 'block').map((h) => h.word))) : []
  const warnWords = liveResult ? Array.from(new Set(liveResult.hits.filter((h) => h.level === 'warn').map((h) => h.word))) : []
  const readyImages = cards.filter((c) => c.imageStatus === 'ready' && c.imageUrl).length

  /* ---------------- 联网推荐（小红书向） ---------------- */
  const xhsTopics = useMemo(() => {
    const list = topics.filter((t) => t.status === 'pending' && t.platformFit.includes('xhs'))
    const todayList = list.filter((t) => t.date === today())
    const rest = list.filter((t) => t.date !== today())
    return [...todayList, ...rest].slice(0, 3)
  }, [topics])

  const generatingTopics = busy === 'topics'
  /** 小红书向每日选题最近一次失败 / 空结果终态（仅展示 scope=daily；成功后自动清空） */
  const xhsRun = topicRun && topicRun.scope === 'daily' ? topicRun : null
  const topicsEngine = useMemo(() => {
    const t = topics.find((x) => x.sourceUrl)
    return t ? t.engine ?? 'rule' : null
  }, [topics])

  const handleTopics = async () => {
    // 与智能选题共用 `lib/dailyTopics.refreshBatch`（归一化去重 + 7 天窗口 + 降级标记）
    await refreshDailyBatch({ platform: 'xhs' })
  }

  /**
   * 每张选题卡的「一键出笔记」各是各的状态：
   * 点击哪张只让哪张显示生成中，其余卡片保持可点（依次排队），各自生成各自的小红书笔记。
   * 底层仍走 store 单任务锁，队列逐条执行，避免同一时刻并发写入 store。
   */
  const [topicJobs, setTopicJobs] = useState<Record<string, 'queued' | 'running'>>({})
  const topicQueueRef = useRef<string[]>([])
  const topicRunningRef = useRef(false)
  const topicActive = Object.keys(topicJobs).length > 0
  /** 危险操作二次确认（AI 拆解 / 重建图集 / 删除笔记） */
  const [confirm, setConfirm] = useState<{
    title: string
    description: string
    detail: string
    confirmText: string
    onConfirm: () => void
  } | null>(null)

  const runTopicQueue = async () => {
    if (topicRunningRef.current) return
    topicRunningRef.current = true
    try {
      while (topicQueueRef.current.length) {
        const topicId = topicQueueRef.current[0]
        // 等待页面其他全局生成任务（联网刷新 / 批量配图等）结束，避免与 store 单任务锁冲突而误报失败；
        // 最多等待 200s，超时后继续尝试（避免其他任务的 busy 异常时本队列永久停在「排队中」）
        const startedAt = Date.now()
        while (useAppStore.getState().busy && Date.now() - startedAt < 200000) {
          await new Promise<void>((resolve) => {
            let settled = false
            let unsub: () => void = () => {}
            let timer = 0
            const done = () => {
              if (settled) return
              settled = true
              window.clearTimeout(timer)
              unsub()
              resolve()
            }
            timer = window.setTimeout(done, 5000)
            unsub = useAppStore.subscribe((s) => {
              if (!s.busy) done()
            })
          })
        }
        setTopicJobs((prev) => ({ ...prev, [topicId]: 'running' }))
        let article: Article | null = null
        try {
          article = await generateXhsFromTopic(topicId)
        } finally {
          topicQueueRef.current = topicQueueRef.current.filter((id) => id !== topicId)
          setTopicJobs((prev) => {
            const next = { ...prev }
            delete next[topicId]
            return next
          })
        }
        if (article) {
          setSelectedId(article.id)
          window.setTimeout(() => editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
        }
      }
    } finally {
      topicRunningRef.current = false
    }
  }

  const handleFromTopic = (topic: Topic) => {
    if (!topic.sourceUrl) return
    if (topicJobs[topic.id] || topicQueueRef.current.includes(topic.id)) return
    setTopicJobs((prev) => ({ ...prev, [topic.id]: 'queued' }))
    topicQueueRef.current.push(topic.id)
    void runTopicQueue()
  }

  /* ---------------- 笔记编辑 ---------------- */
  const writingThis = Boolean(selected && (busy === `write:${selected.id}` || busy === `xhs:${selected.id}`))

  const handleBodyChange = (value: string) => {
    if (!selected) return
    const stamp = Date.now().toString(36)
    const blocks = value.split('\n').map((line, i) => ({
      id: `bk_${stamp}_${i}`,
      type: (/^[①②③④⑤⑥⑦⑧⑨⑩]/.test(line.trim()) ? 'heading' : 'paragraph') as 'heading' | 'paragraph',
      text: line,
    }))
    updateBlocks(selected.id, blocks)
  }

  const handleAddTag = () => {
    if (!selected) return
    const next = tagInput.trim().replace(/^#/, '').slice(0, 12)
    if (!next) return
    const tags = selected.xhs?.tags ?? []
    if (tags.includes(next)) {
      notify('该话题已存在', 'warn')
      return
    }
    if (tags.length >= limits.tags) {
      notify(`话题已达上限 ${limits.tags} 个`, 'error')
      return
    }
    updateXhs(selected.id, { tags: [...tags, next] })
    setTagInput('')
  }

  const handleRemoveTag = (tag: string) => {
    if (!selected) return
    updateXhs(selected.id, { tags: (selected.xhs?.tags ?? []).filter((t) => t !== tag) })
  }

  const handleNewNote = () => {
    const created = createArticle({ title: '未命名小红书笔记', platform: 'xhs' })
    if (created) setSelectedId(created.id)
  }

  /* ---------------- 图集操作 ---------------- */
  const handlePlanCards = () => {
    if (!selected) return
    planXhsCards(selected.id)
  }

  const handleAddCard = (kind: XhsCardKind) => {
    if (!selected) return
    const id = addXhsCard(selected.id, kind)
    if (id) {
      setEditingCardId(id)
      window.setTimeout(() => editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 80)
    }
  }

  const handleDropOnCard = (targetId: string) => {
    const fromId = draggingCardId
    setDraggingCardId(null)
    if (!selected || !fromId || fromId === targetId) return
    const ids = cards.map((c) => c.id)
    const from = ids.indexOf(fromId)
    const to = ids.indexOf(targetId)
    if (from < 0 || to < 0) return
    ids.splice(from, 1)
    ids.splice(to, 0, fromId)
    reorderXhsCards(selected.id, ids)
  }

  const handleDeleteCard = (card: XhsCardPlan) => {
    if (!selected) return
    removeXhsCard(selected.id, card.id)
    if (editingCardId === card.id) setEditingCardId(null)
  }

  /* ---------------- 配图生成 ---------------- */
  const handleGenCard = async (card: XhsCardPlan) => {
    if (!selected) return
    await generateXhsCardImage(selected.id, card.id)
  }

  const handleGenBatch = async () => {
    if (!selected) return
    await generateXhsImages(selected.id, true)
  }

  const handleApplyUrl = () => {
    if (!selected || !editingCard) return
    const url = urlInput.trim()
    if (!/^https?:\/\//i.test(url)) {
      notify('请输入以 http:// 或 https:// 开头的图片地址', 'error')
      return
    }
    updateXhsCard(selected.id, editingCard.id, { imageUrl: url, imageStatus: 'ready', imageProvider: 'manual', imageModel: 'manual', imageError: undefined })
    setUrlInput('')
  }

  /* ---------------- 导出 ---------------- */
  const handleDownloadTxt = () => {
    if (!selected) return
    downloadXhsPack(selected, cards)
    notify('已导出发布文案包 TXT（含图集脚本与事实来源）', 'success')
  }

  const handleDownloadOverview = async () => {
    if (!selected || !overview) return
    try {
      setExporting('overview')
      await downloadOverviewPng(overview, `${selected.title.slice(0, 20) || '小红书'}_总图.png`)
      notify('已导出总图 PNG（1080×1440，信息全览）', 'success')
    } catch (err) {
      notify(`导出总图失败：${(err as Error).message}`, 'error')
    } finally {
      setExporting(null)
    }
  }

  const handleDownloadOne = async (card: XhsCardPlan, index: number) => {
    try {
      setExporting(card.id)
      await downloadCardPng(card, index, cards.length, `${selected?.title.slice(0, 20) ?? '小红书'}_${String(index + 1).padStart(2, '0')}.png`)
      notify(`已导出第 ${index + 1} 张 PNG（1080×1440）`, 'success')
    } catch (err) {
      notify(`导出失败：${(err as Error).message}`, 'error')
    } finally {
      setExporting(null)
    }
  }

  const handleDownloadAllPng = async () => {
    if (!selected || cards.length === 0) return
    setExporting('all')
    let ok = 0
    let overviewOk = false
    if (overview) {
      try {
        await downloadOverviewPng(overview, `${selected.title.slice(0, 20) || '小红书'}_总图.png`)
        overviewOk = true
      } catch {
        /* 总图失败不阻断逐张导出 */
      }
      await new Promise((r) => window.setTimeout(r, 320))
    }
    for (let i = 0; i < cards.length; i += 1) {
      try {
        // eslint-disable-next-line no-await-in-loop
        await downloadCardPng(cards[i], i, cards.length, `${selected.title.slice(0, 20)}_${String(i + 1).padStart(2, '0')}.png`)
        ok += 1
      } catch {
        /* 单张失败不阻断其余 */
      }
      // eslint-disable-next-line no-await-in-loop
      await new Promise((r) => window.setTimeout(r, 320))
    }
    setExporting(null)
    notify(`已导出${overviewOk ? '总图 + ' : ''}${ok} / ${cards.length} 张 PNG（1080×1440）；如浏览器拦截多文件下载，请允许后重试`, ok === cards.length && (!overview || overviewOk) ? 'success' : 'warn')
  }

  const titleOver = limitCheck ? limitCheck.counts.title > limits.title : false
  const bodyOver = limitCheck ? limitCheck.counts.body > limits.body : false
  const cardsOver = limitCheck ? limitCheck.counts.cards > limits.cards : false
  const tagsOver = limitCheck ? limitCheck.counts.tags > limits.tags : false

  return (
    <div className="space-y-5">
      {/* 引擎状态条 */}
      <section className="card flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip bg-[#FDECEC] text-[#C0392B]">
            <Layers size={12} /> 小红书图文工坊
          </span>
          {engineChips(engine).map((c) => (
            <span key={c.label} className={`chip ${c.ok ? 'bg-[#EDF7F1] text-[#1B7A43]' : 'bg-[#FDF8EE] text-[#9A6B18]'}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${c.ok ? 'bg-[#1B7A43]' : 'bg-[#C9A063]'}`} />
              {c.label}
            </span>
          ))}
        </div>
        <div className="text-[11.5px] text-[#9AA3AF]">
          小红书不提供创作者自动发布接口 · 仅支持「联网选题 → 自动笔记 → 场景配图 → 导出人工发布」 · 禁止 AI 自动互动
        </div>
      </section>

      {/* 联网推荐选题（小红书向） */}
      <section className="card card-pad">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[17px] font-semibold tracking-tight text-[#1F2933]">联网推荐 · 小红书今日选题</h2>
              <span className="chip bg-[#FDECEC] text-[11.5px] text-[#C0392B]">
                <Sparkles size={12} /> 借鉴：小红书 + 抖音
              </span>
              <span className="chip bg-[#EEF2F8] text-[11.5px] text-[#2C4E7A]">
                <Search size={12} /> {topicsEngine === 'llm' ? '联网 + 大模型' : topicsEngine === 'rule' ? '联网 + 规则合成' : '联网检索'}
              </span>
            </div>
            <p className="mt-1.5 text-[13px] text-[#6B7280]">
              主要借鉴「小红书笔记 + 抖音短视频」的爆款选题与表达（真实经历 / 避雷 / 上岸经验 / 备考打卡），并结合当日联网检索与抖音热榜，筛选 3 条小红书口播短标题（≤20 字）；点「一键出笔记」自动生成标题、正文、话题与图集卡片。
            </p>
          </div>
          <button type="button" disabled={!writable || Boolean(busy) || topicActive} onClick={handleTopics} className="btn-primary">
            {generatingTopics ? <Loader2 size={15} className="animate-spin" /> : <RefreshCw size={15} />}
            {generatingTopics ? '联网检索中…' : '联网生成 3 条小红书选题'}
          </button>
        </div>

        {xhsRun && !generatingTopics ? (
          <div
            role="status"
            className={`mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg px-3 py-2 text-[12.5px] ${
              xhsRun.status === 'failed' ? 'bg-[#FDF3F2] text-[#B42318]' : 'bg-[#FDF8EE] text-[#9A6B18]'
            }`}
          >
            <span className="flex min-w-0 items-center gap-1.5">
              <AlertCircle size={13} className="flex-none" />
              <span className="min-w-0 break-words">
                {xhsRun.status === 'failed' ? '联网生成失败' : '本次未拿到新选题'}：{xhsRun.message}
              </span>
            </span>
            <button type="button" disabled={!writable || Boolean(busy) || topicActive} onClick={() => void handleTopics()} className="btn-ghost btn-sm flex-none">
              <RefreshCw size={13} /> 重试
            </button>
          </div>
        ) : null}

        {xhsTopics.length === 0 ? (
          <EmptyState
            text="暂无小红书向的待采纳选题"
            hint="点击右上角「联网生成 3 条小红书选题」，借鉴小红书 + 抖音的爆款笔记与短视频表达，或到「智能选题」采纳"
            action={
              <button type="button" className="btn-primary btn-sm" onClick={() => navigate('/topics')}>
                去智能选题生成今日选题 <ArrowRight size={13} />
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {xhsTopics.map((topic, index) => (
              <article key={topic.id} className="flex flex-col rounded-xl border border-[#E6E8EC] p-4 transition-colors hover:border-[#E8B4B0]">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-baseline gap-2">
                    <span className="text-[11px] font-medium text-[#9AA3AF]">#{index + 1}</span>
                    <span className="text-[20px] font-semibold leading-none text-[#C0392B]">{topic.score}</span>
                    <span className="text-[11px] text-[#9AA3AF]">/ 100</span>
                  </div>
                  <div className="flex items-center gap-1">
                    {topic.sourceUrl ? (
                      <span className="chip bg-[#EDF7F1] text-[11px] text-[#1B7A43]">
                        {topic.engine === 'llm' ? '联网·大模型' : '联网·规则'}
                      </span>
                    ) : (
                      <span className="chip bg-[#F0F2F5] text-[11px] text-[#6B7280]">模板池</span>
                    )}
                    <span className="chip bg-[#FDECEC] text-[11px] text-[#C0392B]">{topic.category}</span>
                  </div>
                </div>
                <h3 className="mt-2.5 text-[15.5px] font-semibold leading-snug text-[#1F2933]">{topic.title}</h3>
                <p className="mt-2 text-[12.5px] leading-relaxed text-[#6B7280]">{topic.angle}</p>
                <ul className="mt-3 flex-1 space-y-1.5">
                  {topic.reasons.slice(0, 3).map((reason, i) => (
                    <li key={i} className="flex gap-1.5 text-[12px] leading-relaxed text-[#3A4655]">
                      <span className="mt-[7px] h-1 w-1 flex-none rounded-full bg-[#C0392B]" />
                      {reason}
                    </li>
                  ))}
                </ul>
                {topic.sourceUrl ? (
                  <div className="mt-2.5 flex items-center gap-1.5">
                    <span className="chip flex-none bg-[#F0F2F5] text-[10.5px] text-[#6B7280]" title={`来源：${topic.source}`}>
                      {topic.source}
                    </span>
                    <a
                      href={topic.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-w-0 items-center gap-1 truncate text-[11.5px] text-[#2C4E7A] underline decoration-dotted hover:text-[#1F3A5F]"
                      title={topic.basisTitle ?? topic.sourceUrl}
                    >
                      <ExternalLink size={11} className="flex-none" /> {topic.basisTitle ? topic.basisTitle.slice(0, 26) : topic.sourceUrl.slice(0, 36)}
                    </a>
                  </div>
                ) : null}
                <div className="mt-3.5 flex items-center gap-2 border-t border-[#F0F2F5] pt-3">
                  <button
                    type="button"
                    disabled={!writable || Boolean(topicJobs[topic.id]) || (Boolean(busy) && !topicActive)}
                    onClick={() => ignoreTopic(topic.id)}
                    className="btn-quiet btn-sm"
                  >
                    忽略
                  </button>
                  <button
                    type="button"
                    disabled={!writable || Boolean(topicJobs[topic.id]) || (Boolean(busy) && !topicActive) || !topic.sourceUrl}
                    title={
                      topicJobs[topic.id]
                        ? '正在为该选题单独生成笔记，不影响其他选题'
                        : topic.sourceUrl
                          ? '一键生成小红书笔记与图集卡片（仅生成这一条选题）'
                          : '来源待补：无来源选题禁用写稿（FR-71 ②）'
                    }
                    onClick={() => handleFromTopic(topic)}
                    className="btn-primary btn-sm flex-1"
                    style={{ background: '#C0392B' }}
                  >
                    {topicJobs[topic.id] === 'running' ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <Wand2 size={13} />
                    )}
                    {topic.sourceUrl
                      ? topicJobs[topic.id] === 'running'
                        ? '生成中…'
                        : topicJobs[topic.id] === 'queued'
                          ? '排队中…'
                          : '一键出笔记'
                      : '来源待补 · 禁写稿'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 笔记工作台 */}
      <div ref={editorRef} className="grid grid-cols-1 gap-4 xl:grid-cols-[300px_1fr]">
        {/* 笔记列表 */}
        <aside className="card flex max-h-[860px] flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#E6E8EC] px-4 py-3">
            <div>
              <div className="section-title">小红书笔记</div>
              <p className="mt-0.5 text-[11.5px] text-[#9AA3AF]">共 {xhsArticles.length} 篇</p>
            </div>
            <button type="button" disabled={!writable} onClick={handleNewNote} className="btn-ghost btn-sm" title="新建空白小红书笔记">
              <Plus size={13} /> 新建
            </button>
          </div>
          <div className="flex-1 space-y-1 overflow-y-auto p-2">
            {xhsArticles.length === 0 ? (
              <div className="px-3 py-6 text-center text-[12px] leading-relaxed text-[#9AA3AF]">
                还没有小红书笔记
                <br />
                从上方「一键出笔记」开始
              </div>
            ) : (
              xhsArticles.map((a) => {
                const count = a.xhs?.cards?.length ?? 0
                const imgs = (a.xhs?.cards ?? []).filter((c) => c.imageUrl).length
                const active = a.id === selected?.id
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setSelectedId(a.id)}
                    className={`block w-full rounded-xl border px-3 py-2.5 text-left transition-colors ${
                      active ? 'border-[#E8B4B0] bg-[#FEF7F6]' : 'border-transparent hover:border-[#E6E8EC] hover:bg-[#F9FAFC]'
                    }`}
                  >
                    <div className="line-clamp-2 text-[13px] font-medium leading-snug text-[#1F2933]">{a.title || '（未填写标题）'}</div>
                    <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-[#9AA3AF]">
                      <StatusBadge status={a.status} />
                      <span>
                        {count > 0 ? `图集 ${count} 张 · 已配图 ${imgs}` : '未建图集'}
                      </span>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </aside>

        {/* 编辑区 */}
        <div className="min-w-0 space-y-4">
          {!selected ? (
            <section className="card card-pad">
              <EmptyState text="还没有小红书笔记" hint="在上方选择一条联网选题，点击「一键出笔记」；或点左侧「新建」空白笔记" />
            </section>
          ) : (
            <>
              {/* 文案精细化 */}
              <section className="card p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="section-title">文案精细化管理</span>
                    <StatusBadge status={selected.status} />
                    {selected.xhs?.engine ? (
                      <span className="chip bg-[#F0F2F5] text-[11px] text-[#6B7280]">
                        拆解来源：{selected.xhs.engine === 'llm' ? '大模型' : selected.xhs.engine === 'rule' ? '规则合成' : selected.xhs.engine === 'template' ? '模板池' : '人工'}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={!writable || Boolean(busy)}
                      onClick={() => {
                        if (!selected) return
                        setConfirm({
                          title: 'AI 拆解笔记',
                          description: `将用当前正文与事实重新生成「${selected.title || '未命名笔记'}」的标题、正文、话题与图集卡片。`,
                          detail: `影响条数：1 篇。现有标题 / 正文 / ${selected.xhs?.cards?.length ?? 0} 张图集卡片会被覆盖（图集配图同被清空），不可撤销。`,
                          confirmText: '确认重新拆解',
                          onConfirm: () => {
                            void generateXhsNote(selected.id)
                          },
                        })
                      }}
                      className="btn-ghost btn-sm"
                      title="调用内容引擎把当前正文与事实重写为小红书笔记（标题/正文/话题/图集卡片）"
                    >
                      {writingThis ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />} AI 拆解笔记
                    </button>
                    <button
                      type="button"
                      disabled={!writable || Boolean(busy)}
                      onClick={() => {
                        if (!selected) return
                        setConfirm({
                          title: '按正文重建图集',
                          description: `将按当前正文重新分页生成「${selected.title || '未命名笔记'}」的图集卡片。`,
                          detail: `影响条数：1 篇。现有 ${selected.xhs?.cards?.length ?? 0} 张卡片（含已生成的配图）会被覆盖，不可撤销。`,
                          confirmText: '确认重建图集',
                          onConfirm: handlePlanCards,
                        })
                      }}
                      className="btn-ghost btn-sm"
                      title="按当前正文自动分页重建图集卡片（会覆盖现有卡片与配图）"
                    >
                      <Layers size={13} /> 按正文重建图集
                    </button>
                    <button
                      type="button"
                      disabled={!writable}
                      onClick={() => {
                        if (!selected) return
                        setConfirm({
                          title: '删除笔记',
                          description: `确定删除「${selected.title || '未命名笔记'}」吗？`,
                          detail: '影响条数：1 篇。删除后可在「记录管理 · 回收站」还原（恢复后回到删除时的状态）。',
                          confirmText: '确认删除',
                          onConfirm: () => {
                            deleteArticle(selected.id)
                            setEditingCardId(null)
                          },
                        })
                      }}
                      className="btn-quiet btn-sm text-[#B42318]"
                      title="删除这篇笔记"
                    >
                      <Trash2 size={13} /> 删除
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_260px]">
                  <div>
                    <label className="label">
                      笔记标题（小红书 ≤ {limits.title} 字）{' '}
                      <span className={titleOver ? 'font-semibold text-red-600' : 'text-[#9AA3AF]'}>
                        {limitCheck?.counts.title ?? 0} / {TITLE_LIMIT_ANCHOR}
                        {titleOver ? ' 已超限' : ''}
                      </span>
                    </label>
                    <input
                      value={selected.title}
                      disabled={!writable}
                      onChange={(e) => updateArticle(selected.id, { title: e.target.value })}
                      placeholder="口语化短标题，例如：银行人考证｜银行从业要点"
                      className={`input ${titleOver ? 'border-red-400' : ''}`}
                    />
                  </div>
                  <div>
                    <label className="label">默认卡片版式（新增卡片时生效）</label>
                    <select
                      value={layout}
                      disabled={!writable}
                      onChange={(e) => updateXhs(selected.id, { layout: e.target.value as XhsCardLayout })}
                      className="input"
                    >
                      {XHS_LAYOUTS.map((l) => (
                        <option key={l.key} value={l.key}>
                          {l.label} · {l.desc}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-[1fr_260px]">
                  <div>
                    <label className="label">
                      笔记正文（≤ {limits.body} 字符，①②③ 开头自动识别为小标题）{' '}
                      <span className={bodyOver ? 'font-semibold text-red-600' : 'text-[#9AA3AF]'}>
                        {limitCheck?.counts.body ?? 0} / {limits.body}
                      </span>
                    </label>
                    <textarea
                      value={bodyText}
                      disabled={!writable}
                      onChange={(e) => handleBodyChange(e.target.value)}
                      rows={11}
                      placeholder="① 最新动态&#10;…&#10;&#10;② 和银行人有什么关系&#10;…&#10;&#10;③ 可以马上做的 3 件事&#10;· …"
                      className={`textarea leading-relaxed ${bodyOver ? 'border-red-400' : ''}`}
                    />
                  </div>
                  <div className="space-y-3">
                    <div>
                      <label className="label">封面标题（可换行，不超过 2 行）</label>
                      <textarea
                        value={selected.xhs?.coverTitle ?? selected.title}
                        disabled={!writable}
                        onChange={(e) => updateXhs(selected.id, { coverTitle: e.target.value })}
                        rows={2}
                        className="textarea text-[12.5px]"
                      />
                    </div>
                    <div>
                      <label className="label">
                        话题标签（{selected.xhs?.tags?.length ?? 0} / {limits.tags}）
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {(selected.xhs?.tags ?? []).map((tag) => (
                          <span key={tag} className="chip bg-[#EEF2F8] text-[11.5px] text-[#2C4E7A]">
                            #{tag}
                            <button type="button" disabled={!writable} onClick={() => handleRemoveTag(tag)} className="ml-0.5 opacity-50 hover:opacity-100 disabled:opacity-20" title="移除话题">
                              <X size={11} />
                            </button>
                          </span>
                        ))}
                        {(selected.xhs?.tags?.length ?? 0) === 0 ? <span className="text-[11.5px] text-[#9AA3AF]">暂无话题，建议 6-10 个</span> : null}
                      </div>
                      <div className="mt-2 flex items-center gap-1.5">
                        <input
                          value={tagInput}
                          disabled={!writable}
                          onChange={(e) => setTagInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault()
                              handleAddTag()
                            }
                          }}
                          placeholder="输入话题后回车"
                          className="input flex-1 py-1.5 text-[12.5px]"
                        />
                        <button type="button" disabled={!writable} className="btn-ghost btn-sm" onClick={handleAddTag}>
                          <Plus size={13} /> 添加
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* 图集精细化管理 */}
              <section className="card p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="section-title">图集管理（3:4 竖版知识卡 · 1080×1440）</span>
                    <span className="chip bg-[#F3EFE6] text-[11px] text-[#6B6255]">米白底 · 白色圆角分区 · 重点词高亮</span>
                    <span className={`chip ${cardsOver ? 'bg-[#FBEAEA] text-[#B42318]' : 'bg-[#F0F2F5] text-[#6B7280]'}`}>
                      卡片 {cards.length} / {limits.cards} 张 · 已配图 {readyImages}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" disabled={!writable} onClick={() => handleAddCard('content')} className="btn-ghost btn-sm">
                      <Plus size={13} /> 内容卡
                    </button>
                    <button type="button" disabled={!writable} onClick={() => handleAddCard('scene')} className="btn-ghost btn-sm">
                      <Plus size={13} /> 场景卡
                    </button>
                    <button type="button" disabled={!writable} onClick={() => handleAddCard('cover')} className="btn-ghost btn-sm">
                      <Plus size={13} /> 封面卡
                    </button>
                    <button
                      type="button"
                      disabled={!writable || Boolean(busy) || cards.length === 0}
                      onClick={handleGenBatch}
                      className="btn-primary btn-sm"
                      style={{ background: '#C0392B' }}
                      title="为所有还没有配图的卡片批量生成 3:4 场景配图"
                    >
                      {busy?.startsWith('img:') ? <Loader2 size={13} className="animate-spin" /> : <ImageIcon size={13} />}
                      批量生成配图
                    </button>
                  </div>
                </div>

                {cards.length === 0 ? (
                  <EmptyState
                    text="还没有图集卡片"
                    hint="点击「AI 拆解笔记」自动提取文章精华模块（要点 / 步骤 / 贴士 / 避坑 / 清单）生成整套知识卡；或「按正文重建图集」；也可以手动新增卡片"
                  />
                ) : (
                  <>
                    {/* 总图（信息全览）：自动汇总全部模块，与卡片同时生成 */}
                    {overview ? (
                      <div className="mb-4 rounded-2xl border border-[#EFE3D2] bg-[#FCF8F1] p-3.5">
                        <div className="flex flex-wrap items-start gap-4">
                          <div className="w-[212px] flex-none">
                            <XhsOverviewView model={overview} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="section-title">总图 · 信息全览（自动汇总）</span>
                              <span className="chip bg-[#F3EFE6] text-[11px] text-[#6B6255]">3:4 · 1080×1440</span>
                              <span className="chip bg-[#FDECEC] text-[11px] text-[#C0392B]">含 {overview.modules.length} 个知识模块 · 全部要点</span>
                            </div>
                            <p className="mt-1.5 text-[12px] leading-relaxed text-[#6B7280]">
                              无需单独生成：图集每次改动都会同步汇总成一张总图（封面大标题 + 深红副标题 + 全部模块白色圆角卡片 + 全部要点 + 收尾金句），字号随内容量自动缩放，一页看全；适合做首图 / 收藏图或单独发「一图流」。
                            </p>
                            <div className="mt-2.5 flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                disabled={exporting !== null}
                                onClick={handleDownloadOverview}
                                className="btn-primary btn-sm"
                                style={{ background: '#C0392B' }}
                              >
                                {exporting === 'overview' ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
                                下载总图 PNG
                              </button>
                              <span className="text-[11.5px] text-[#9AA3AF]">「下载全部配图 PNG」会自动包含总图，无需重复点击</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : null}

                    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 2xl:grid-cols-4">
                      {cards.map((card, i) => {
                        const generating = busy === `img:${selected.id}:${card.id}` || card.imageStatus === 'generating'
                        const active = card.id === editingCardId
                        return (
                          <div
                            key={card.id}
                            onDragOver={(e) => {
                              if (draggingCardId) e.preventDefault()
                            }}
                            onDrop={(e) => {
                              e.preventDefault()
                              handleDropOnCard(card.id)
                            }}
                            className={`group relative rounded-[16px] border-2 p-1.5 transition-colors ${active ? 'border-[#C0392B]' : 'border-transparent hover:border-[#E6E8EC]'} ${
                              draggingCardId && draggingCardId !== card.id ? 'border-dashed border-[#C0392B]/50' : ''
                            } ${draggingCardId === card.id ? 'opacity-50' : ''}`}
                          >
                            <button type="button" onClick={() => setEditingCardId(active ? null : card.id)} className="block w-full cursor-pointer text-left" title="点击编辑这张卡片">
                              <XhsCardView card={card} index={i} total={cards.length} />
                            </button>

                            {/* 左上角类型 / 右上角状态 */}
                            <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-1">
                              <span className="rounded-md bg-black/45 px-1.5 py-0.5 text-[10.5px] font-medium text-white backdrop-blur-sm">
                                {CARD_KIND_LABEL[card.kind]} · {String(i + 1).padStart(2, '0')}
                                {i === 0 ? ' · 封面' : ''}
                              </span>
                            </div>
                            <div className="absolute right-3 top-3">
                              {generating ? (
                                <span className="inline-flex items-center gap-1 rounded-md bg-black/55 px-1.5 py-0.5 text-[10.5px] text-white">
                                  <Loader2 size={11} className="animate-spin" /> 生成中
                                </span>
                              ) : card.imageStatus === 'ready' && card.imageUrl ? (
                                <span className="rounded-md bg-[#1B7A43]/90 px-1.5 py-0.5 text-[10.5px] text-white">已配图</span>
                              ) : card.imageStatus === 'failed' ? (
                                <span className="rounded-md bg-[#B42318]/90 px-1.5 py-0.5 text-[10.5px] text-white">失败</span>
                              ) : (
                                <span className="rounded-md bg-black/45 px-1.5 py-0.5 text-[10.5px] text-white">待配图</span>
                              )}
                            </div>

                            {/* 底部操作条 */}
                            <div className="mt-1.5 flex items-center justify-between gap-1 px-0.5">
                              <div className="flex items-center gap-0.5">
                                <span
                                  draggable={writable && !busy}
                                  onDragStart={(e) => {
                                    setDraggingCardId(card.id)
                                    e.dataTransfer.effectAllowed = 'move'
                                    e.dataTransfer.setData('text/plain', card.id)
                                  }}
                                  onDragEnd={() => setDraggingCardId(null)}
                                  className={`rounded p-1 text-[#9AA3AF] ${writable && !busy ? 'cursor-grab hover:bg-[#F0F2F5]' : 'opacity-30'}`}
                                  title="拖到另一张卡片上可调整顺序（也可用前移 / 后移）"
                                >
                                  <GripVertical size={13} />
                                </span>
                                <button type="button" disabled={!writable || i === 0} onClick={() => moveXhsCard(selected.id, card.id, -1)} className="rounded p-1 text-[#6B7280] hover:bg-[#F0F2F5] disabled:opacity-25" title="前移">
                                  <ArrowUp size={13} />
                                </button>
                                <button type="button" disabled={!writable || i === cards.length - 1} onClick={() => moveXhsCard(selected.id, card.id, 1)} className="rounded p-1 text-[#6B7280] hover:bg-[#F0F2F5] disabled:opacity-25" title="后移">
                                  <ArrowDown size={13} />
                                </button>
                                <button type="button" disabled={!writable || Boolean(busy)} onClick={() => handleGenCard(card)} className="rounded p-1 text-[#2C4E7A] hover:bg-[#EEF2F8] disabled:opacity-25" title={card.imageUrl ? '重新生成配图' : '生成配图'}>
                                  {generating ? <Loader2 size={13} className="animate-spin" /> : <ImageIcon size={13} />}
                                </button>
                                <button type="button" disabled={exporting === card.id || exporting === 'all'} onClick={() => handleDownloadOne(card, i)} className="rounded p-1 text-[#2C4E7A] hover:bg-[#EEF2F8] disabled:opacity-25" title="导出 PNG（1080×1440）">
                                  {exporting === card.id ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
                                </button>
                              </div>
                              <div className="flex items-center gap-0.5">
                                {i > 0 ? (
                                  <button
                                    type="button"
                                    disabled={!writable}
                                    onClick={() => setXhsCardCover(selected.id, card.id)}
                                    className="rounded px-1.5 py-0.5 text-[11px] text-[#9A6B18] hover:bg-[#FDF8EE] disabled:opacity-30"
                                    title="设为封面（移到第 1 张）"
                                  >
                                    设为封面
                                  </button>
                                ) : null}
                                <button type="button" onClick={() => setEditingCardId(active ? null : card.id)} className={`rounded px-1.5 py-0.5 text-[11px] ${active ? 'bg-[#FDECEC] text-[#C0392B]' : 'text-[#6B7280] hover:bg-[#F0F2F5]'}`}>
                                  编辑
                                </button>
                                <button type="button" disabled={!writable} onClick={() => handleDeleteCard(card)} className="rounded p-1 text-[#6B7280] hover:bg-[#FDF3F2] hover:text-[#B42318] disabled:opacity-25" title="删除卡片">
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>

                    {/* 卡片编辑面板 */}
                    {editingCard ? (
                      <div className="fade-in mt-4 rounded-2xl border border-[#F0D7D4] bg-[#FFFBFB] p-4">
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="chip bg-[#FDECEC] text-[#C0392B]">
                              编辑第 {editingIndex + 1} 张 · {CARD_KIND_LABEL[editingCard.kind]}
                            </span>
                            <span className="text-[11.5px] text-[#9AA3AF]">
                              提示词里的场景与配色由左侧选项决定；修改会实时预览在卡片上
                            </span>
                          </div>
                          <button type="button" onClick={() => setEditingCardId(null)} className="btn-quiet btn-sm">
                            <X size={13} /> 收起
                          </button>
                        </div>

                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_240px]">
                          <div className="space-y-3">
                            <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
                              <div>
                                <label className="label">卡片类型</label>
                                <select
                                  value={editingCard.kind}
                                  disabled={!writable}
                                  onChange={(e) => updateXhsCard(selected.id, editingCard.id, { kind: e.target.value as XhsCardKind })}
                                  className="input"
                                >
                                  <option value="cover">封面卡</option>
                                  <option value="content">内容卡</option>
                                  <option value="scene">场景卡</option>
                                </select>
                              </div>
                              <div>
                                <label className="label">版式</label>
                                <select
                                  value={editingCard.layout}
                                  disabled={!writable}
                                  onChange={(e) => updateXhsCard(selected.id, editingCard.id, { layout: e.target.value as XhsCardLayout })}
                                  className="input"
                                >
                                  {XHS_LAYOUTS.map((l) => (
                                    <option key={l.key} value={l.key}>
                                      {l.label}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <label className="label">场景</label>
                                <select
                                  value={editingCard.scene}
                                  disabled={!writable}
                                  onChange={(e) => updateXhsCard(selected.id, editingCard.id, { scene: e.target.value as XhsSceneKey })}
                                  className="input"
                                >
                                  {XHS_SCENES.map((s) => (
                                    <option key={s.key} value={s.key}>
                                      {s.label}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <label className="label">配色</label>
                                <select
                                  value={editingCard.palette}
                                  disabled={!writable}
                                  onChange={(e) => updateXhsCard(selected.id, editingCard.id, { palette: e.target.value as XhsPaletteKey })}
                                  className="input"
                                >
                                  {XHS_PALETTE_KEYS.map((k) => (
                                    <option key={k} value={k}>
                                      {XHS_PALETTES[k].label}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            {editingCard.layout === 'knowledge' ? (
                              <div className="rounded-xl border border-[#EFE7DA] bg-white/70 p-3">
                                <div className="mb-2 flex flex-wrap items-center gap-2 text-[11.5px] text-[#9AA3AF]">
                                  <span className="chip bg-[#F3EFE6] text-[11px] text-[#6B6255]">知识卡排版</span>
                                  米白底 · 白色圆角卡片分区 · 浅色标签块 · 浅色小贴士框 · 黑色大标题 · 重点词高亮 · 线性扁平图标
                                </div>
                                <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
                                  <div>
                                    <label className="label">精华模块</label>
                                    <select
                                      value={editingCard.module ?? (editingCard.kind === 'cover' ? 'cover' : 'points')}
                                      disabled={!writable}
                                      onChange={(e) => {
                                        const key = e.target.value as XhsModuleKey
                                        const meta = XHS_MODULES[key]
                                        updateXhsCard(selected.id, editingCard.id, {
                                          module: key,
                                          moduleLabel: meta.label,
                                          moduleIcon: meta.icon,
                                          numbered: meta.numbered,
                                        })
                                      }}
                                      className="input"
                                    >
                                      {XHS_MODULE_KEYS.map((k) => (
                                        <option key={k} value={k}>
                                          {XHS_MODULES[k].label}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                  <div>
                                    <label className="label">模块图标（线性）</label>
                                    <select
                                      value={editingCard.moduleIcon ?? XHS_MODULES[editingCard.module ?? 'points'].icon}
                                      disabled={!writable}
                                      onChange={(e) => updateXhsCard(selected.id, editingCard.id, { moduleIcon: e.target.value as XhsModuleIcon })}
                                      className="input"
                                    >
                                      {XHS_MODULE_ICONS.map((ic) => (
                                        <option key={ic.key} value={ic.key}>
                                          {ic.label}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                  <div>
                                    <label className="label">浅色标签块文案（≤ 10 字）</label>
                                    <input
                                      value={editingCard.moduleLabel ?? ''}
                                      disabled={!writable}
                                      onChange={(e) => updateXhsCard(selected.id, editingCard.id, { moduleLabel: e.target.value.slice(0, 10) })}
                                      className="input"
                                      placeholder="核心要点"
                                    />
                                  </div>
                                  <div className="flex flex-col justify-end">
                                    <label className="flex cursor-pointer items-center gap-2 pb-2 text-[12.5px] text-[#3A4655]">
                                      <input
                                        type="checkbox"
                                        checked={editingCard.numbered ?? false}
                                        disabled={!writable}
                                        onChange={(e) => updateXhsCard(selected.id, editingCard.id, { numbered: e.target.checked })}
                                        className="h-3.5 w-3.5"
                                      />
                                      步骤 / 流程编号
                                    </label>
                                  </div>
                                </div>
                                <div className="mt-2.5 grid grid-cols-1 gap-2.5 md:grid-cols-2">
                                  <div>
                                    <label className="label">重点词高亮（用空格或 / 分隔，命中标题与正文的关键词）</label>
                                    <input
                                      value={(editingCard.highlights ?? []).join(' / ')}
                                      disabled={!writable}
                                      onChange={(e) =>
                                        updateXhsCard(selected.id, editingCard.id, {
                                          highlights: e.target.value
                                            .split(/[\/／,，\s]+/)
                                            .map((h) => h.trim())
                                            .filter(Boolean)
                                            .slice(0, 6),
                                        })
                                      }
                                      className="input"
                                      placeholder="例如：银行从业 / 报名 / 3 步"
                                    />
                                  </div>
                                  <div>
                                    <label className="label">浅色小贴士框文案（≤ 36 字）</label>
                                    <input
                                      value={editingCard.tip ?? ''}
                                      disabled={!writable}
                                      onChange={(e) => updateXhsCard(selected.id, editingCard.id, { tip: e.target.value.slice(0, 36) })}
                                      className="input"
                                      placeholder="例如：先收藏，按顺序逐条对照"
                                    />
                                  </div>
                                </div>
                              </div>
                            ) : null}

                            <div>
                              <label className="label">卡片标题（≤ 16 字效果最佳）</label>
                              <input
                                value={editingCard.title}
                                disabled={!writable}
                                onChange={(e) => updateXhsCard(selected.id, editingCard.id, { title: e.target.value })}
                                className="input"
                              />
                            </div>
                            <div>
                              <label className="label">
                                卡片正文行（每行一条，最多 4 行 · 封面卡最多展示 2 行 · 知识卡建议每行 ≤ 22 字）
                              </label>
                              <textarea
                                value={editingCard.lines.join('\n')}
                                disabled={!writable}
                                onChange={(e) => updateXhsCard(selected.id, editingCard.id, { lines: e.target.value.split('\n') })}
                                rows={4}
                                className="textarea text-[13px]"
                              />
                            </div>
                            <div>
                              <div className="flex items-center justify-between">
                                <label className="label">生图提示词（场景化科普竖版配图 · 3:4）</label>
                                <button
                                  type="button"
                                  disabled={!writable}
                                  onClick={() =>
                                    updateXhsCard(selected.id, editingCard.id, {
                                      imagePrompt: buildImagePrompt({ scene: editingCard.scene, palette: editingCard.palette, title: editingCard.title, kind: editingCard.kind, layout: editingCard.layout }),
                                    })
                                  }
                                  className="mb-1 text-[11.5px] text-[#2C4E7A] underline decoration-dotted hover:text-[#1F3A5F] disabled:opacity-40"
                                >
                                  按当前标题 / 场景 / 配色重写提示词
                                </button>
                              </div>
                              <textarea
                                value={editingCard.imagePrompt}
                                disabled={!writable}
                                onChange={(e) => updateXhsCard(selected.id, editingCard.id, { imagePrompt: e.target.value })}
                                rows={6}
                                className="textarea text-[12px] leading-relaxed"
                              />
                              <p className="mt-1 text-[11px] leading-relaxed text-[#9AA3AF]">
                                提示词已约束「画面内不出现文字」，标题与正文由平台排版层叠加，避免图像模型写错汉字；生成后会自动进入素材中心配图库。
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                disabled={!writable || Boolean(busy)}
                                onClick={() => handleGenCard(editingCard)}
                                className="btn-primary btn-sm"
                                style={{ background: '#C0392B' }}
                              >
                                {busy === `img:${selected.id}:${editingCard.id}` ? <Loader2 size={13} className="animate-spin" /> : <Wand2 size={13} />}
                                {editingCard.imageUrl ? '重新生成配图' : '生成配图'}
                              </button>
                              {editingCard.imageUrl ? (
                                <>
                                  <button
                                    type="button"
                                    disabled={!writable}
                                    onClick={() => updateXhsCard(selected.id, editingCard.id, { imageUrl: undefined, imageStatus: 'idle', imageModel: undefined, imageProvider: undefined, imageError: undefined })}
                                    className="btn-quiet btn-sm"
                                  >
                                    移除配图
                                  </button>
                                  <span className="text-[11.5px] text-[#6B7280]">
                                    当前：{editingCard.imageProvider === 'design-svg' ? '设计渲染器 SVG' : editingCard.imageProvider === 'manual' ? '手动 URL' : editingCard.imageModel ?? editingCard.imageProvider}
                                  </span>
                                </>
                              ) : null}
                            </div>
                            {editingCard.imageError ? (
                              <div className="rounded-lg bg-[#FDF3F2] px-3 py-2 text-[12px] text-[#B42318]">生成失败：{editingCard.imageError}</div>
                            ) : null}
                            <div className="flex items-center gap-1.5">
                              <input
                                value={urlInput}
                                disabled={!writable}
                                onChange={(e) => setUrlInput(e.target.value)}
                                placeholder="或粘贴已有图片地址 https://…"
                                className="input flex-1 py-1.5 text-[12.5px]"
                              />
                              <button type="button" disabled={!writable || !urlInput.trim()} onClick={handleApplyUrl} className="btn-ghost btn-sm">
                                应用为配图
                              </button>
                            </div>
                          </div>

                          <div className="space-y-2">
                            <div className="mx-auto w-[220px]">
                              <XhsCardView card={editingCard} index={editingIndex} total={cards.length} className="shadow-card" />
                            </div>
                            <p className="text-center text-[11px] text-[#9AA3AF]">
                              实时预览 · 第 {editingIndex + 1} / {cards.length} 张
                            </p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p className="mt-3 text-[12px] text-[#9AA3AF]">点击任意卡片可编辑它的文案、版式、场景与生图提示词。</p>
                    )}
                  </>
                )}
              </section>

              {/* 发布检查 + 导出 */}
              <section className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_320px]">
                <div className="card p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <span className="section-title">发布前检查</span>
                    <span className="text-[11.5px] text-[#9AA3AF]">与门禁同源（lib/guards.ts 实时计算）</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                    <CheckItem ok={!titleOver} label={`标题 ${limitCheck?.counts.title ?? 0}/${limits.title}`} />
                    <CheckItem ok={!bodyOver} label={`正文 ${limitCheck?.counts.body ?? 0}/${limits.body}`} />
                    <CheckItem ok={!cardsOver} label={`图集 ${limitCheck?.counts.cards ?? 0}/${limits.cards}`} />
                    <CheckItem ok={!tagsOver} label={`话题 ${limitCheck?.counts.tags ?? 0}/${limits.tags}`} />
                    <CheckItem ok={cards.length > 0 && readyImages === cards.length} label={`配图 ${readyImages}/${cards.length || 0}`} />
                    <CheckItem ok={Boolean(factSummary?.ok)} label={`事实 ${factSummary?.verified ?? 0}/${factSummary?.total ?? 0}`} />
                    <CheckItem ok={selected.aiLabel === true} label={`AI 标识 ${selected.aiLabel ? '已开启' : '未开启'}`} />
                    <CheckItem ok={liveResult?.level !== 'block'} label={`合规 ${liveResult?.level === 'pass' ? '通过' : liveResult?.level === 'warn' ? '有提示词' : '命中高危词'}`} />
                  </div>
                  {blockWords.length > 0 ? (
                    <div className="mt-3 rounded-lg bg-[#FDF3F2] px-3 py-2 text-[12.5px] text-[#B42318]">
                      <b>高危阻断词：</b>
                      {blockWords.join('、')}（改完才能提交复核 / 导出）
                    </div>
                  ) : null}
                  {warnWords.length > 0 ? (
                    <div className="mt-2 rounded-lg bg-[#FDF8EE] px-3 py-2 text-[12.5px] text-[#9A6B18]">
                      <b>提示词：</b>
                      {warnWords.join('、')}（请人工判断是否替换）
                    </div>
                  ) : null}
                  <div className="mt-3 text-[12px] leading-relaxed text-[#6B7280]">
                    {readyGate?.ok
                      ? '当前满足「可发布」门禁（可到内容创作页提交人工复核并设为可发布）。'
                      : `距离「可发布」还差：${readyGate?.reasons.join('；') || '—'}`}
                  </div>
                </div>

                <div className="card flex flex-col p-4">
                  <div className="mb-2 flex items-center gap-2">
                    <span className="section-title">导出发布</span>
                  </div>
                  <p className="mb-3 text-[12px] leading-relaxed text-[#6B7280]">
                    小红书无自动发布接口：导出「文案包 TXT + 1080×1440 PNG 图集（含信息全览总图）」，到创作中心按图集顺序手动发布。导出前请确认无高危词、事实已核实。
                  </p>
                  <div className="mt-auto space-y-2">
                    <button type="button" disabled={Boolean(busy)} onClick={handleDownloadTxt} className="btn-ghost w-full">
                      <Download size={14} /> 导出发布文案包 TXT
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(busy) || exporting !== null || cards.length === 0}
                      onClick={handleDownloadAllPng}
                      className="btn-primary w-full"
                      style={{ background: '#C0392B' }}
                    >
                      {exporting === 'all' ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                      {exporting === 'all' ? '正在导出 PNG…' : `下载全部配图 PNG（总图 + ${cards.length} 张）`}
                    </button>
                    <div className="text-center text-[11px] text-[#9AA3AF]">1080×1440 · 3:4 · PNG 可直接上传小红书</div>
                  </div>
                </div>
              </section>
            </>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirm !== null}
        title={confirm?.title ?? ''}
        description={confirm?.description}
        detail={confirm?.detail}
        confirmText={confirm?.confirmText ?? '确认'}
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          confirm?.onConfirm()
          setConfirm(null)
        }}
      />
    </div>
  )
}

function CheckItem({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-[12px] ${ok ? 'border-[#CFE7DA] bg-[#F3FAF6] text-[#1B7A43]' : 'border-[#F3D9C9] bg-[#FDF8EE] text-[#9A6B18]'}`}>
      {ok ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
      <span className="truncate">{label}</span>
    </div>
  )
}
