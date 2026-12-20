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
import type { Article, Topic, WorkbenchCard, XhsCardKind, XhsCardLayout, XhsCardPlan, XhsPaletteKey, XhsSceneKey } from '../types'
import XhsCardView from '../components/XhsCardView'
import CardEditor from '../components/CardEditor'
import ProvenanceBadge from '../components/ProvenanceBadge'
import EmptyState from '../components/EmptyState'
import StatusBadge from '../components/StatusBadge'
import { contentEngine, type EngineStatus } from '../lib/engine'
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
import { downloadCardPng, downloadXhsPack } from '../lib/xhsExport'
import { today } from '../lib/formatDate'
import { checkExportPackage, cardFileName, EXPORT_NOT_PUBLISH_NOTE } from '../lib/exportCheck'
import { XHS_LIMITS, judgeSourceTrust } from '../lib/config'
import { runComplianceCheck } from '../lib/wordlist'
import { estimateOverflow } from '../components/CardEditor'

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

  /* ---------------- 精细化管理工作台（FR-75 ~ FR-78） ---------------- */
  const dailyPool = useAppStore((s) => s.dailyPool)
  const xhsWorkbenches = useAppStore((s) => s.xhsWorkbench)
  const loadAssetManifest = useAppStore((s) => s.loadAssetManifest)
  const loadXhsWorkbench = useAppStore((s) => s.loadXhsWorkbench)
  const reloadXhsWorkbench = useAppStore((s) => s.reloadXhsWorkbench)
  const ensureDailyTopicsOnEnter = useAppStore((s) => s.ensureDailyTopicsOnEnter)
  const updateWorkbenchCard = useAppStore((s) => s.updateWorkbenchCard)
  const addWorkbenchCard = useAppStore((s) => s.addWorkbenchCard)
  const duplicateWorkbenchCard = useAppStore((s) => s.duplicateWorkbenchCard)
  const deleteWorkbenchCard = useAppStore((s) => s.deleteWorkbenchCard)
  const reorderWorkbenchCards = useAppStore((s) => s.reorderWorkbenchCards)
  const updateWorkbenchCopy = useAppStore((s) => s.updateWorkbenchCopy)
  const replaceCardAsset = useAppStore((s) => s.replaceCardAsset)
  const rollbackCardAsset = useAppStore((s) => s.rollbackCardAsset)
  const addLog = useAppStore((s) => s.addLog)

  const [wbTopicId, setWbTopicId] = useState<string>('')
  const [wbCardId, setWbCardId] = useState<string | null>(null)

  useEffect(() => {
    void loadAssetManifest()
  }, [loadAssetManifest])

  /**
   * QA-R3-04：首次直接进入 `/xhs` 也要保证当日选题池就位。
   * 走与 `/topics` 同一条幂等链路（已有可用当日池 → 只同步镜像，不重复联网；降级冷却内不重试）。
   */
  useEffect(() => {
    void ensureDailyTopicsOnEnter({ platform: 'xhs' })
  }, [ensureDailyTopicsOnEnter])

  /**
   * FR-74：小红书选题复用同一 `daily_topics_v1` 池，按 platform_fit ∈ {XHS_ONLY, BOTH} 筛选，
   * 并按 FR-68 个人号定位词库过滤（命中即不展示，标注"已按个人号合规过滤"）。
   */
  const xhsTopicCandidates = useMemo(() => {
    const fromPool = dailyPool.items
      .filter((it) => it.platformFit === 'XHS_ONLY' || it.platformFit === 'BOTH')
      .map((it) => topics.find((t) => t.id === it.topicId))
      .filter((t): t is Topic => Boolean(t))
    const base = fromPool.length > 0 ? fromPool : topics.filter((t) => t.platformFit.includes('xhs') && t.status !== 'ignored').slice(0, 3)
    const passed: Topic[] = []
    let filtered = 0
    base.forEach((t) => {
      const check = runComplianceCheck(`${t.title}\n${t.angle}`, complianceWords)
      if (check.level === 'block') filtered += 1
      else passed.push(t)
    })
    return { items: passed, filtered }
  }, [dailyPool.items, topics, complianceWords])

  useEffect(() => {
    // FR-71②：无 sourceUrl 的选题禁用写稿，故自动装载只选带来源的候选
    if (!wbTopicId) {
      const first = xhsTopicCandidates.items.find((t) => Boolean(t.sourceUrl))
      if (first) setWbTopicId(first.id)
    }
  }, [wbTopicId, xhsTopicCandidates.items])

  const wb = wbTopicId ? xhsWorkbenches[wbTopicId] ?? null : null
  useEffect(() => {
    if (wbTopicId && !wb) loadXhsWorkbench(wbTopicId)
  }, [wbTopicId, wb, loadXhsWorkbench])

  const wbCardIndex = wb?.cards.findIndex((c) => c.id === wbCardId) ?? -1
  const wbCard: WorkbenchCard | null = wb && wbCardIndex >= 0 ? wb.cards[wbCardIndex] : null
  const wbExportCheck = wb ? checkExportPackage(wb) : null
  const wbSelectedTopic = xhsTopicCandidates.items.find((t) => t.id === wbTopicId)
  /** QA-R3-02：工作台卡片数 vs「当前笔记」图集张数（不一致时提示可一键重新装载） */
  const wbArticle = wbTopicId ? articles.find((a) => a.topicId === wbTopicId && a.platform === 'xhs') : undefined
  const wbArticleCardCount = wbArticle?.xhs?.cards?.length ?? 0
  const wbOutOfSync = Boolean(wb && wbArticleCardCount > 0 && wb.cards.length !== wbArticleCardCount)
  /** QA-R3-04：是否还有可写稿的候选选题（带 sourceUrl） */
  const hasDraftableTopic = xhsTopicCandidates.items.some((t) => Boolean(t.sourceUrl))

  const handleWorkbenchExport = async () => {
    if (!wb) return
    const check = checkExportPackage(wb)
    if (!check.ok) {
      notify(`导出包完整性自检未通过：${check.reasons.join('；')}`, 'error')
      return
    }
    try {
      for (let i = 0; i < wb.cards.length; i += 1) {
        // eslint-disable-next-line no-await-in-loop
        await downloadCardPng(wb.cards[i], i, wb.cards.length, cardFileName(wb.cards[i], i))
      }
      const pseudo: Article = {
        id: `wb_${wb.topicId}`,
        title: wb.title,
        platform: 'xhs',
        blocks: wb.body.split('\n').map((text, i) => ({ id: `bk_wb_${i}`, type: 'paragraph' as const, text })),
        styleId: '',
        status: 'DRAFT',
        facts: [],
        returnCount: 0,
        aiLabel: wb.aiLabelConfirmed,
        xhs: { tags: wb.tags, coverTitle: wb.title, cards: wb.cards },
        createdAt: wb.updatedAt,
        updatedAt: wb.updatedAt,
      }
      downloadXhsPack(pseudo, wb.cards)
      addLog(
        '发布',
        `导出小红书图集包：${wb.title}（${wb.cards.length} 张 PNG + 文案/话题/AI声明/风险提示/manifest；${EXPORT_NOT_PUBLISH_NOTE}）`,
        '已导出',
      )
      notify('导出包 6 类文件已生成（导出 ≠ 发布，请到创作中心手动发布）', 'success')
    } catch (err) {
      notify(`导出失败：${(err as Error).message || '未知错误'}`, 'error')
    }
  }

  const writable = canWrite(role)

  /* ---------------- 引擎状态 ---------------- */
  const [engine, setEngine] = useState<EngineStatus | null>(null)
  const refreshEngine = () => {
    contentEngine.status().then(setEngine)
  }
  useEffect(() => {
    refreshEngine()
  }, [])
  useEffect(() => {
    if (!busy) refreshEngine()
  }, [busy])

  /* ---------------- 选择笔记 / 卡片 ---------------- */
  const xhsArticles = useMemo(() => articles.filter((a) => a.platform === 'xhs'), [articles])
  const [selectedId, setSelectedId] = useState<string>(params.get('article') ?? '')
  const selected = xhsArticles.find((a) => a.id === selectedId) ?? xhsArticles.find((a) => a.id === params.get('article')) ?? xhsArticles[0]
  const [editingCardId, setEditingCardId] = useState<string | null>(null)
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
  const editingCard = cards.find((c) => c.id === editingCardId) ?? null
  const editingIndex = editingCard ? cards.findIndex((c) => c.id === editingCard.id) : -1
  const layout: XhsCardLayout = selected?.xhs?.layout ?? 'editorial'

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
  const topicsEngine = useMemo(() => {
    const t = topics.find((x) => x.sourceUrl)
    return t ? t.engine ?? 'rule' : null
  }, [topics])

  const handleTopics = async () => {
    // 与智能选题共用 `lib/dailyTopics.refreshBatch`（归一化去重 + 7 天窗口 + 降级标记）
    await refreshDailyBatch({ platform: 'xhs' })
  }

  const handleFromTopic = async (topic: Topic) => {
    const article = await generateXhsFromTopic(topic.id)
    if (article) {
      // QA-R3-02：生成稿的 6 张图集卡片必须立刻进入工作台（已有工作台也要按新卡片重建）
      setWbTopicId(topic.id)
      setWbCardId(null)
      reloadXhsWorkbench(topic.id)
      setSelectedId(article.id)
      window.setTimeout(() => editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
    }
  }

  /** QA-R3-02：手动「重新装载」—— 用最新笔记卡片重建工作台卡组 */
  const handleReloadWorkbench = () => {
    if (!wb) return
    reloadXhsWorkbench(wb.topicId)
    setWbCardId(null)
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
    notify(`已导出 ${ok} / ${cards.length} 张 PNG（1080×1440）；如浏览器拦截多文件下载，请允许后重试`, ok === cards.length ? 'success' : 'warn')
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

      {/* 精细化管理工作台：左文案 / 右图片（FR-75 ~ FR-78） */}
      <section className="card card-pad">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[17px] font-semibold tracking-tight text-[#1F2933]">精细化管理工作台（左文案 / 右图片）</h2>
              <span className="chip bg-[#FDECEC] text-[11px] text-[#C0392B]">纯知识科普 · 不营销 / 不导流 / 不卖课</span>
              {xhsTopicCandidates.filtered > 0 ? (
                <span className="chip bg-[#FDF8EE] text-[11px] text-[#9A6B18]">
                  已按个人号合规过滤 {xhsTopicCandidates.filtered} 条
                </span>
              ) : null}
              {wbOutOfSync ? (
                <span
                  className="chip bg-[#FDF8EE] text-[11px] text-[#9A6B18]"
                  title="工作台卡片数与最新笔记图集不一致：点右侧「重新装载」用最新笔记卡片重建"
                >
                  工作台卡片 {wb?.cards.length ?? 0} 张 ≠ 当前笔记 {wbArticleCardCount} 张，请点「重新装载」
                </span>
              ) : null}
            </div>
            <p className="mt-1.5 text-[13px] leading-relaxed text-[#6B7280]">
              选题来自当日选题池（daily_topics_v1，与公众号共用同一池）；卡片级编辑改文案不重置图片、换图片不重置文案。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              className="input w-[260px] py-1.5 text-[13px]"
              value={wbTopicId}
              onChange={(e) => {
                setWbTopicId(e.target.value)
                setWbCardId(null)
              }}
            >
              <option value="">选择当日小红书选题…</option>
              {xhsTopicCandidates.items.map((t) => (
                <option key={t.id} value={t.id} disabled={!t.sourceUrl}>
                  {Array.from(t.title).slice(0, 20).join('')}
                  {t.sourceUrl ? '' : '（来源待补 · 禁写稿）'}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn-ghost btn-sm"
              disabled={!writable || !wb}
              title="用最新笔记卡片重建工作台卡组（左栏文案保留）"
              onClick={handleReloadWorkbench}
            >
              <RefreshCw size={13} /> 重新装载
            </button>
            <button
              type="button"
              className="btn-primary btn-sm"
              disabled={!writable || !wb || !wbExportCheck?.ok}
              title={
                !wb
                  ? '请先选择选题并装载工作台'
                  : wbExportCheck?.ok
                    ? '导出 6 类文件（导出 ≠ 发布）'
                    : `导出被阻断：${wbExportCheck?.reasons.join('；')}`
              }
              onClick={() => void handleWorkbenchExport()}
            >
              <Download size={13} /> 导出包（导出≠发布）
            </button>
          </div>
        </div>

        {!wb ? (
          <EmptyState
            text={hasDraftableTopic ? '尚未装载工作台' : '今日暂无可写稿的小红书选题（来源待补）'}
            hint={
              hasDraftableTopic
                ? '选择一条当日小红书选题后会自动装载（无对应的笔记时按选题生成 5 张初始卡片：封面 + 要点 + 风险提示 …）'
                : '当日选题池为空或来源待补（无来源禁用写稿）。可去「智能选题」联网生成今日 3 条带来源选题后再回来。'
            }
            action={
              !hasDraftableTopic ? (
                <button type="button" className="btn-primary btn-sm" onClick={() => navigate('/topics')}>
                  去智能选题生成今日选题 <ArrowRight size={13} />
                </button>
              ) : null
            }
          />
        ) : (
          <>
            {/* 状态条：来源 / 合规 / 一致性 / AI 标识 */}
            <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg bg-[#F9FAFC] px-3 py-2 text-[12px]">
              <span className="text-[#6B7280]">选题来源：</span>
              {wbSelectedTopic ? (
                <a
                  href={wbSelectedTopic.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[#2C4E7A] underline decoration-dotted"
                >
                  <ExternalLink size={11} /> {wbSelectedTopic.source ?? '来源'}
                </a>
              ) : (
                <span className="text-[#9AA3AF]">—</span>
              )}
              <ProvenanceBadge
                provenance={{
                  engine: wbSelectedTopic?.sourceUrl ? wbSelectedTopic.engine ?? 'rule' : undefined,
                  source: judgeSourceTrust(wbSelectedTopic?.sourceUrl),
                }}
              />
              <span className={`chip ${wb.complianceStatus === 'block' ? 'bg-[#FDF3F2] text-[#B42318]' : wb.complianceStatus === 'warn' ? 'bg-[#FDF8EE] text-[#9A6B18]' : 'bg-[#EDF7F1] text-[#1B7A43]'}`}>
                合规：{wb.complianceStatus}
              </span>
              <span className={`chip ${wb.factStatus === 'diff' ? 'bg-[#FDF3F2] text-[#B42318]' : wb.factStatus === 'consistent' ? 'bg-[#EDF7F1] text-[#1B7A43]' : 'bg-[#F0F2F5] text-[#6B7280]'}`}>
                事实一致性：{wb.factStatus}
              </span>
              <label className="ml-auto flex items-center gap-1.5 text-[12px] text-[#3A4655]">
                <input
                  type="checkbox"
                  checked={wb.aiLabelConfirmed}
                  disabled={!writable}
                  onChange={(e) => updateWorkbenchCopy(wb.topicId, { aiLabelConfirmed: e.target.checked })}
                />
                已确认 AI 辅助生成标识
              </label>
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-[360px_1fr]">
              {/* ---------- 左栏：文案 ---------- */}
              <div className="space-y-3">
                <div className="rounded-xl border border-[#E6E8EC] p-3">
                  <label className="block text-[12px] text-[#6B7280]">
                    标题（≤{XHS_LIMITS.titleMax} 字）
                    <span className={`float-right ${wb.title.length > XHS_LIMITS.titleMax ? 'text-[#B42318]' : 'text-[#9AA3AF]'}`}>
                      {wb.title.length}/{XHS_LIMITS.titleMax}
                    </span>
                    <input
                      className="input mt-1 w-full py-1.5 text-[13px]"
                      value={wb.title}
                      disabled={!writable}
                      onChange={(e) => updateWorkbenchCopy(wb.topicId, { title: e.target.value })}
                    />
                  </label>
                  <label className="mt-2 block text-[12px] text-[#6B7280]">
                    正文（≤{XHS_LIMITS.bodyMax} 字符）
                    <span className={`float-right ${wb.body.length > XHS_LIMITS.bodyMax ? 'text-[#B42318]' : 'text-[#9AA3AF]'}`}>
                      {wb.body.length}/{XHS_LIMITS.bodyMax}
                    </span>
                    <textarea
                      className="input mt-1 h-[180px] w-full py-1.5 text-[13px] leading-relaxed"
                      value={wb.body}
                      disabled={!writable}
                      onChange={(e) => updateWorkbenchCopy(wb.topicId, { body: e.target.value })}
                    />
                  </label>
                  <div className="mt-2">
                    <div className="text-[12px] text-[#6B7280]">
                      话题（≤{XHS_LIMITS.tagsMax} 个）
                      <span className="float-right text-[#9AA3AF]">{wb.tags.length}/{XHS_LIMITS.tagsMax}</span>
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {wb.tags.map((t, i) => (
                        <span key={`${t}-${i}`} className="chip bg-[#EEF2F8] text-[11px] text-[#2C4E7A]">
                          #{t}
                          {writable ? (
                            <button
                              type="button"
                              className="ml-1 text-[#9AA3AF] hover:text-[#B42318]"
                              onClick={() => updateWorkbenchCopy(wb.topicId, { tags: wb.tags.filter((_, idx) => idx !== i) })}
                            >
                              ×
                            </button>
                          ) : null}
                        </span>
                      ))}
                    </div>
                    <input
                      className="input mt-1.5 w-full py-1.5 text-[12.5px]"
                      placeholder="输入话题后回车添加"
                      disabled={!writable || wb.tags.length >= XHS_LIMITS.tagsMax}
                      onKeyDown={(e) => {
                        if (e.key !== 'Enter') return
                        e.preventDefault()
                        const value = (e.target as HTMLInputElement).value.trim().replace(/^#/, '')
                        if (!value) return
                        if (wb.tags.includes(value)) return
                        updateWorkbenchCopy(wb.topicId, { tags: [...wb.tags, value] })
                        ;(e.target as HTMLInputElement).value = ''
                      }}
                    />
                  </div>
                </div>

                {/* 导出完整性自检 */}
                {wbExportCheck ? (
                  <div
                    className={`rounded-xl border p-3 text-[12px] leading-relaxed ${
                      wbExportCheck.ok ? 'border-[#CFE7DA] bg-[#F3FAF6] text-[#1B7A43]' : 'border-[#F3D9C9] bg-[#FDF8EE] text-[#9A6B18]'
                    }`}
                  >
                    <div className="font-medium">
                      导出包完整性自检：{wbExportCheck.ok ? '6 类文件齐全，可导出' : `未通过（${wbExportCheck.reasons.length} 项）`}
                    </div>
                    {!wbExportCheck.ok ? (
                      <ul className="mt-1 list-disc space-y-0.5 pl-4">
                        {wbExportCheck.reasons.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    ) : null}
                    <div className="mt-1 text-[11px] text-[#9AA3AF]">
                      预期文件：{wbExportCheck.files.join(' / ')}
                    </div>
                    <div className="mt-1 text-[11px]">导出 ≠ 发布（无官方发布 API，需人工上传）</div>
                  </div>
                ) : null}
              </div>

              {/* ---------- 右栏：图片（卡片序列） ---------- */}
              <div className="space-y-3">
                <div className="rounded-xl border border-[#E6E8EC] p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[12.5px] font-medium text-[#1F2933]">
                      图集卡片 {wb.cards.length}/{XHS_LIMITS.cardsMax}（含封面，3:4）
                    </div>
                    <button
                      type="button"
                      className="btn-ghost btn-sm"
                      disabled={!writable || wb.cards.length >= XHS_LIMITS.cardsMax}
                      onClick={() => {
                        const id = addWorkbenchCard(wb.topicId)
                        if (id) setWbCardId(id)
                      }}
                    >
                      <Plus size={13} /> 新增卡片
                    </button>
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-2 md:grid-cols-4 xl:grid-cols-5">
                    {wb.cards.map((card) => (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() => setWbCardId(card.id)}
                        className={`rounded-lg border p-1.5 text-left transition-colors ${
                          wbCardId === card.id ? 'border-[#1F3A5F] bg-[#F4F8FF]' : 'border-[#E6E8EC] hover:border-[#C6CEDA]'
                        }`}
                        title={`${card.badge} ${card.title}`}
                      >
                        <div className="relative flex aspect-[3/4] items-center justify-center overflow-hidden rounded bg-[#F5F6F8]">
                          {card.imageUrl ? (
                            <img src={card.imageUrl} alt={card.title} className="h-full w-full object-cover" />
                          ) : (
                            <span className="text-[10.5px] text-[#9AA3AF]">待配图</span>
                          )}
                          <span className="absolute left-1 top-1 rounded bg-black/60 px-1 text-[10px] text-white">{card.badge}</span>
                        </div>
                        <div className="mt-1 truncate text-[11px] text-[#3A4655]">{card.title || '未命名'}</div>
                        <div className="truncate text-[10px] text-[#9AA3AF]">
                          {card.scene} · {card.palette}
                        </div>
                        {estimateOverflow(card).overflow ? (
                          <div className="text-[10px] text-[#B42318]">文字越界</div>
                        ) : null}
                      </button>
                    ))}
                  </div>
                </div>

                {wbCard ? (
                  <CardEditor
                    card={wbCard}
                    index={wbCardIndex}
                    total={wb.cards.length}
                    canWrite={writable}
                    onPatch={(patch) => updateWorkbenchCard(wb.topicId, wbCard.id, patch)}
                    onDuplicate={() => duplicateWorkbenchCard(wb.topicId, wbCard.id)}
                    onDelete={() => {
                      deleteWorkbenchCard(wb.topicId, wbCard.id)
                      setWbCardId(null)
                    }}
                    onMove={(dir) => {
                      const ids = wb.cards.map((c) => c.id)
                      const from = wbCardIndex
                      const to = from + dir
                      if (to < 0 || to >= ids.length) return
                      const next = [...ids]
                      ;[next[from], next[to]] = [next[to], next[from]]
                      reorderWorkbenchCards(wb.topicId, next)
                    }}
                    onReplace={(asset, mode) => void replaceCardAsset(wb.topicId, wbCard.id, asset, mode)}
                    onRollback={() => rollbackCardAsset(wb.topicId, wbCard.id)}
                  />
                ) : (
                  <div className="rounded-xl border border-dashed border-[#D9DEE6] px-4 py-8 text-center text-[12.5px] text-[#6B7280]">
                    点击上方任意卡片进入卡片级编辑（标题 / 正文行 / 场景 / 配色 / 编号 / 配图替换）
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </section>

      {/* 联网推荐选题（小红书向） */}
      <section className="card card-pad">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-[17px] font-semibold tracking-tight text-[#1F2933]">联网推荐 · 小红书今日选题</h2>
              <span className="chip bg-[#EEF2F8] text-[11.5px] text-[#2C4E7A]">
                <Search size={12} /> {topicsEngine === 'llm' ? '联网 + 大模型' : topicsEngine === 'rule' ? '联网 + 规则合成' : '联网检索'}
              </span>
            </div>
            <p className="mt-1.5 text-[13px] text-[#6B7280]">
              实时检索全网最新信息，按「小红书口语化短标题（≤20 字）+ 收藏价值」筛选 3 条；点「一键出笔记」自动生成标题、正文、话题与图集卡片。
            </p>
          </div>
          <button type="button" disabled={!writable || Boolean(busy)} onClick={handleTopics} className="btn-primary">
            {generatingTopics ? <Loader2 size={15} className="animate-spin" /> : <RefreshCw size={15} />}
            {generatingTopics ? '联网检索中…' : '联网生成 3 条小红书选题'}
          </button>
        </div>

        {xhsTopics.length === 0 ? (
          <EmptyState text="暂无小红书向的待采纳选题" hint="点击右上角「联网生成 3 条小红书选题」，或到「智能选题」采纳" />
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
                  <a
                    href={topic.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2.5 inline-flex items-center gap-1 truncate text-[11.5px] text-[#2C4E7A] underline decoration-dotted hover:text-[#1F3A5F]"
                    title={topic.basisTitle ?? topic.sourceUrl}
                  >
                    <ExternalLink size={11} /> {topic.basisTitle ? topic.basisTitle.slice(0, 26) : topic.sourceUrl.slice(0, 36)}
                  </a>
                ) : null}
                <div className="mt-3.5 flex items-center gap-2 border-t border-[#F0F2F5] pt-3">
                  <button type="button" disabled={!writable || Boolean(busy)} onClick={() => ignoreTopic(topic.id)} className="btn-quiet btn-sm">
                    忽略
                  </button>
                  <button
                    type="button"
                    disabled={!writable || Boolean(busy) || !topic.sourceUrl}
                    title={topic.sourceUrl ? '一键生成小红书笔记与图集卡片' : '来源待补：无来源选题禁用写稿（FR-71 ②）'}
                    onClick={() => handleFromTopic(topic)}
                    className="btn-primary btn-sm flex-1"
                    style={{ background: '#C0392B' }}
                  >
                    {busy ? <Loader2 size={13} className="animate-spin" /> : <Wand2 size={13} />}
                    {topic.sourceUrl ? '一键出笔记' : '来源待补 · 禁写稿'}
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
                      onClick={() => selected && generateXhsNote(selected.id)}
                      className="btn-ghost btn-sm"
                      title="调用内容引擎把当前正文与事实重写为小红书笔记（标题/正文/话题/图集卡片）"
                    >
                      {writingThis ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />} AI 拆解笔记
                    </button>
                    <button
                      type="button"
                      disabled={!writable || Boolean(busy)}
                      onClick={handlePlanCards}
                      className="btn-ghost btn-sm"
                      title="按当前正文自动分页重建图集卡片（会覆盖现有卡片与配图）"
                    >
                      <Layers size={13} /> 按正文重建图集
                    </button>
                    <button
                      type="button"
                      disabled={!writable}
                      onClick={() => deleteArticle(selected.id)}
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
                    <span className="section-title">图集管理（3:4 竖版 · 1080×1440）</span>
                    <span className={`chip ${cardsOver ? 'bg-[#FBEAEA] text-[#B42318]' : 'bg-[#F0F2F5] text-[#6B7280]'}`}>
                      卡片 {cards.length} / {limits.cards} 张 · 已配图 {readyImages}
                    </span>
                    <span
                      className="chip bg-[#F0F2F5] text-[11px] text-[#6B7280]"
                      title="本区沿用旧版 xhs.cards（文章内图集）；上方「精细化管理工作台」用 xhs_workbench_v1，两套数据各自独立，请勿交叉编辑同一篇"
                    >
                      旧版兼容入口（与上方工作台数据独立）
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
                    hint="点击「AI 拆解笔记」让引擎生成整套卡片；或「按正文重建图集」按当前正文分页；也可以手动新增卡片"
                  />
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 2xl:grid-cols-4">
                      {cards.map((card, i) => {
                        const generating = busy === `img:${selected.id}:${card.id}` || card.imageStatus === 'generating'
                        const active = card.id === editingCardId
                        return (
                          <div key={card.id} className={`group relative rounded-[16px] border-2 p-1.5 transition-colors ${active ? 'border-[#C0392B]' : 'border-transparent hover:border-[#E6E8EC]'}`}>
                            <button type="button" onClick={() => setEditingCardId(active ? null : card.id)} className="block w-full cursor-pointer text-left" title="点击编辑这张卡片">
                              <XhsCardView card={card} index={i} total={cards.length} />
                            </button>

                            {/* 左上角类型 / 右上角状态 */}
                            <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-1">
                              <span className="rounded-md bg-black/45 px-1.5 py-0.5 text-[10.5px] font-medium text-white backdrop-blur-sm">
                                {CARD_KIND_LABEL[card.kind]} · {String(i + 1).padStart(2, '0')}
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
                                卡片正文行（每行一条，最多 4 行 · 封面卡最多展示 2 行）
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
                                      imagePrompt: buildImagePrompt({ scene: editingCard.scene, palette: editingCard.palette, title: editingCard.title, kind: editingCard.kind }),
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
                    小红书无自动发布接口：导出「文案包 TXT + 1080×1440 PNG 图集」，到创作中心按图集顺序手动发布。导出前请确认无高危词、事实已核实。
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
                      {exporting === 'all' ? '正在导出 PNG…' : `下载全部配图 PNG（${cards.length} 张）`}
                    </button>
                    <div className="text-center text-[11px] text-[#9AA3AF]">1080×1440 · 3:4 · PNG 可直接上传小红书</div>
                  </div>
                </div>
              </section>
            </>
          )}
        </div>
      </div>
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
