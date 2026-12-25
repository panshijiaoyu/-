import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCopy,
  Download,
  Eye,
  FileText,
  Layers,
  Loader2,
  Plus,
  RotateCcw,
  Settings2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react'
import {
  MAX_RETURN_COUNT,
  canWrite,
  factsReady,
  useAppStore,
} from '../store/useAppStore'
import type { Platform } from '../types'
import BlockEditor from '../components/BlockEditor'
import ConfirmDialog from '../components/ConfirmDialog'
import StylePreview from '../components/StylePreview'
import XhsCardPreview from '../components/XhsCardPreview'
import XhsCardView from '../components/XhsCardView'
import StyleSwitcher from '../components/StyleSwitcher'
import StatusBadge from '../components/StatusBadge'
import PlatformBadge from '../components/PlatformBadge'
import FactCheckPanel from '../components/FactCheckPanel'
import CompliancePanel from '../components/CompliancePanel'
import PublishSettingsPanel from '../components/PublishSettingsPanel'
import EmptyState from '../components/EmptyState'
import QualityReportPanel from '../components/QualityReportPanel'
import ProvenanceBadge from '../components/ProvenanceBadge'
import {
  buildAiLabelText,
  copyWechatForMp,
  downloadFile,
  exportWechatHtml,
  exportXhsBundle,
  safeFileName,
} from '../lib/exportHtml'
import { buildXhsCopy } from '../lib/xhs'
import {
  canBeReady,
  checkPlatformLimits,
  eligibleForReview,
  liveCompliance,
  resolvePlatformLimits,
} from '../lib/guards'
import { shortDateTime } from '../lib/formatDate'
import { fingerprintArticle } from '../lib/hash'
import { judgeSourceTrust } from '../lib/config'

type PanelTab = 'facts' | 'compliance' | 'publish'

/** 空态列表页的单卡操作：清空正文（保留文章）/ 删除文章 */
type RowAction = 'clear' | 'delete'

const PANEL_TABS: Array<{ key: PanelTab; label: string }> = [
  { key: 'facts', label: '事实核查' },
  { key: 'compliance', label: '合规预检' },
  { key: 'publish', label: '发布设置' },
]

export default function Compose() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const articles = useAppStore((s) => s.articles)
  const styles = useAppStore((s) => s.styles)
  const platformRules = useAppStore((s) => s.platformRules)
  const complianceWords = useAppStore((s) => s.complianceWords)
  const aiLabelTemplate = useAppStore((s) => s.aiLabelTemplate)
  const role = useAppStore((s) => s.role)
  const updateArticle = useAppStore((s) => s.updateArticle)
  const updateBlocks = useAppStore((s) => s.updateBlocks)
  const resetArticle = useAppStore((s) => s.resetArticle)
  const deleteArticle = useAppStore((s) => s.deleteArticle)
  const clearAllArticles = useAppStore((s) => s.clearAllArticles)
  const setArticleStyle = useAppStore((s) => s.setArticleStyle)
  const updateXhs = useAppStore((s) => s.updateXhs)
  const runFactCheck = useAppStore((s) => s.runFactCheck)
  const runCompliance = useAppStore((s) => s.runCompliance)
  const submitHumanReview = useAppStore((s) => s.submitHumanReview)
  const markReady = useAppStore((s) => s.markReady)
  const createArticle = useAppStore((s) => s.createArticle)
  const autoWriteArticle = useAppStore((s) => s.autoWriteArticle)
  const busy = useAppStore((s) => s.busy)
  const notify = useAppStore((s) => s.notify)
  const qualityReports = useAppStore((s) => s.qualityReports)
  const evaluateQuality = useAppStore((s) => s.evaluateQuality)
  const confirmQualityOverride = useAppStore((s) => s.confirmQualityOverride)

  const [previewPlatform, setPreviewPlatform] = useState<Platform>('wechat')
  const [panelOpen, setPanelOpen] = useState(false)
  const [panelTab, setPanelTab] = useState<PanelTab>('facts')
  const [tagInput, setTagInput] = useState('')
  const [resetOpen, setResetOpen] = useState(false)
  /** 空态列表页：单卡的待确认动作（清空正文 / 删除文章），null 表示无弹窗 */
  const [pendingRow, setPendingRow] = useState<{ id: string; kind: RowAction } | null>(null)
  /** 空态列表页：「清空全部文章」确认弹窗 */
  const [clearAllOpen, setClearAllOpen] = useState(false)

  const article = useMemo(() => articles.find((a) => a.id === id), [articles, id])

  useEffect(() => {
    if (article) setPreviewPlatform(article.platform)
  }, [article?.id, article?.platform])

  /**
   * FR-72：打开一篇「生成稿」时补做一次质量机检（生成时已自动评估一次，
   * 这里兜住"历史文章 / 刷新后没有报告"的情况）。含义：报告永远是内容当前版本的快照。
   */
  useEffect(() => {
    if (!article) return
    if (!article.generation) return
    const existing = qualityReports[article.id]
    if (existing && existing.fingerprint === fingerprintArticle(article)) return
    evaluateQuality(article.id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [article?.id])

  const writable = canWrite(role)
  const theme = useMemo(() => styles.find((s) => s.id === article?.styleId) ?? styles[0], [styles, article?.styleId])

  if (!article) {
    return (
      <div className="space-y-5">
        <section className="card card-pad">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <div className="section-title">{id ? '文章不存在' : '选择一篇文章开始创作'}</div>
              <p className="mt-1 text-xs text-[#6B7280]">
                {id ? '该文章可能已被删除' : '从下面的列表进入，或新建一篇空白文章'}
              </p>
            </div>
            <div className="flex flex-none items-center gap-2">
              {articles.length > 0 ? (
                <button
                  type="button"
                  disabled={!writable}
                  className="btn-danger btn-sm"
                  title="清空全部文章（写入回收站流水，不可恢复）"
                  aria-label="清空全部文章"
                  onClick={() => setClearAllOpen(true)}
                >
                  <Trash2 size={14} /> 清空全部文章
                </button>
              ) : null}
              <button
                type="button"
                disabled={!writable}
                className="btn-primary"
                onClick={() => {
                  const created = createArticle({ title: '未命名文章', platform: 'wechat' })
                  if (created) navigate(`/compose/${created.id}`)
                }}
              >
                <Plus size={15} /> 新建空白文章
              </button>
            </div>
          </div>
          {articles.length === 0 ? (
            <EmptyState text="还没有任何文章" hint="先去「智能选题」采纳一条推荐选题" />
          ) : (
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {articles.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center gap-2 rounded-xl border border-[#E6E8EC] px-3.5 py-3 transition-colors hover:border-[#C6CEDA] hover:bg-[#F9FAFC]"
                >
                  <Link to={`/compose/${a.id}`} className="flex min-w-0 flex-1 items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate text-[13.5px] font-medium text-[#1F2933]">{a.title || '（未填写标题）'}</div>
                      <div className="mt-1 flex items-center gap-2 text-[11.5px] text-[#9AA3AF]">
                        <PlatformBadge platform={a.platform} />
                        <span>{shortDateTime(a.updatedAt)}</span>
                      </div>
                    </div>
                    <StatusBadge status={a.status} />
                  </Link>
                  <div className="flex flex-none items-center gap-1">
                    <button
                      type="button"
                      disabled={!writable}
                      className="btn-quiet btn-sm"
                      title="清空正文（保留文章，回到空白草稿）"
                      aria-label="清空正文"
                      onClick={() => setPendingRow({ id: a.id, kind: 'clear' })}
                    >
                      <RotateCcw size={13} /> 清空
                    </button>
                    <button
                      type="button"
                      disabled={!writable}
                      className="btn-quiet btn-sm text-[#B42318] hover:bg-[#FDF3F2] hover:text-[#B42318]"
                      title="删除文章（写入回收站流水）"
                      aria-label="删除文章"
                      onClick={() => setPendingRow({ id: a.id, kind: 'delete' })}
                    >
                      <Trash2 size={13} /> 删除
                    </button>
                  </div>
                  <ConfirmDialog
                    open={pendingRow !== null && pendingRow.id === a.id && pendingRow.kind === 'clear'}
                    title={`清空「${a.title || '未命名文章'}」？`}
                    description={`该文章当前的 ${a.blocks.length} 个内容块、${a.facts.length} 条事实将被清空，并回到空白草稿（标题与平台保留）。`}
                    detail="影响条数：1 篇。清空不可恢复，可再点「AI 生成全文」重新撰写。"
                    confirmText="确认清空"
                    onCancel={() => setPendingRow(null)}
                    onConfirm={() => {
                      resetArticle(a.id)
                      setPendingRow(null)
                    }}
                  />
                  <ConfirmDialog
                    open={pendingRow !== null && pendingRow.id === a.id && pendingRow.kind === 'delete'}
                    title="删除文章"
                    description={`确定删除「${a.title || '未命名文章'}」吗？该文章会从列表中移除。`}
                    detail="影响条数：1 篇。删除后写入回收站流水（可在记录管理查看），不影响其它文章。"
                    confirmText="确认删除"
                    onCancel={() => setPendingRow(null)}
                    onConfirm={() => {
                      deleteArticle(a.id)
                      setPendingRow(null)
                    }}
                  />
                </div>
              ))}
            </div>
          )}
          <ConfirmDialog
            open={clearAllOpen}
            title="清空全部文章"
            description={`将移除全部 ${articles.length} 篇文章，并同时取消它们的待排期发布记录。`}
            detail={`影响条数：${articles.length} 篇。全部文章会从列表移除并写入回收站流水；不可恢复。`}
            confirmText="确认清空全部"
            onCancel={() => setClearAllOpen(false)}
            onConfirm={() => {
              clearAllArticles()
              setClearAllOpen(false)
            }}
          />
        </section>
      </div>
    )
  }

  const platform = article.platform
  // 平台限制、可发布门禁、提交复核条件全部来自 lib/guards.ts（单一真源）
  const limits = resolvePlatformLimits(platform, platformRules)
  const limitCheck = checkPlatformLimits(article, platformRules)
  const titleLimit = limits.title
  const bodyLimit = limits.body
  const cardsLimit = limits.cards
  const tagsLimit = limits.tags

  const xhsBodyCount = limitCheck.counts.body
  const xhsCardCount = limitCheck.counts.cards
  const xhsTags = article.xhs?.tags ?? []

  /** 正文纯文本字数（不含空白）与预计阅读时长（按 400 字 / 分钟估算，仅公众号正文口径） */
  const bodyChars = article.blocks.reduce((sum, b) => {
    const text = `${b.text ?? ''}${(b.items ?? []).join('')}`.replace(/\s/g, '')
    return sum + text.length
  }, 0)
  const readMinutes = bodyChars > 0 ? Math.max(1, Math.round(bodyChars / 400)) : 0
  /** 自动保存时间（编辑即写入本地存储，updatedAt 即最近一次保存时间） */
  const savedHM = article.updatedAt.length >= 16 ? article.updatedAt.slice(11, 16) : ''

  const titleOver = limitCheck.counts.title > titleLimit
  const bodyOver = limitCheck.counts.body > bodyLimit
  const cardsOver = limitCheck.counts.cards > cardsLimit
  const tagsOver = limitCheck.counts.tags > tagsLimit

  const facts = factsReady(article)
  const liveResult = liveCompliance(article, complianceWords)
  const aiLabelText = article.aiLabel ? buildAiLabelText(article, aiLabelTemplate) : ''

  const reviewEligible = eligibleForReview(article.status)
  const submitDisabled = !writable || !reviewEligible || !facts.ok || liveResult.level === 'block'
  const blockWords = Array.from(
    new Set(liveResult.hits.filter((h) => h.level === 'block').map((h) => h.word)),
  ).join('、')
  const submitReason = !writable
    ? '当前角色为只读'
    : !reviewEligible
      ? '当前状态不可提交人工复核（仅草稿 / 事实已核 / 合规通过 / 已退回可提交）'
      : !facts.ok
        ? facts.message
        : liveResult.level === 'block'
          ? `合规实时复检命中高危词：${blockWords}`
          : ''

  // 可发布门禁：facts + 实时合规 + AI 标识 + 小红书限制
  const readyGate = canBeReady(article, complianceWords, platformRules)
  const readyDisabled = !writable || article.status !== 'HUMAN_REVIEWED' || !readyGate.ok
  const readyReason =
    article.status !== 'HUMAN_REVIEWED' ? '需先完成人工复核' : readyGate.reasons.join('；')

  // 质量门禁快照（展示用；门禁结论仍由 canBeReady 实时复算，不读此缓存）
  const qualityReport = qualityReports[article.id] ?? null
  const generationSources = article.generation?.sources ?? []
  const generationProvenance = article.generation
    ? {
        engine: article.generation.engine,
        provider: article.generation.searchProvider,
        source: judgeSourceTrust(generationSources[0]?.url),
      }
    : undefined

  const openPanel = (tab: PanelTab) => {
    setPanelTab(tab)
    setPanelOpen(true)
  }

  const handleExport = () => {
    // 导出出口统一走 checkPlatformLimits（与 /publish 完全一致），任一平台超限即阻断
    const gate = checkPlatformLimits(article, platformRules)
    if (!gate.ok) {
      notify(`平台限制未满足（${gate.over.join(' / ')}），已阻断导出`, 'error')
      return
    }
    if (platform === 'wechat') {
      exportWechatHtml(article, theme, aiLabelText)
      notify('已导出公众号 HTML（内联样式），可直接粘贴到公众号编辑器', 'success')
      return
    }
    exportXhsBundle(article, theme)
    downloadFile(`${safeFileName(article.title)}_小红书文案.txt`, buildXhsCopy(article.title, article.blocks, xhsTags), 'text/plain;charset=utf-8')
    notify('已导出小红书卡片 HTML + 文案 txt（卡片请在浏览器中截图）', 'success')
  }

  /**
   * 复制到公众号：把排版后的正文（内联样式）写进剪贴板，
   * 到公众号后台编辑器正文处直接粘贴即可保留排版（标题在后台标题栏单独填写）。
   */
  const handleCopyMp = async () => {
    const ok = await copyWechatForMp(article, theme, aiLabelText)
    if (ok) {
      notify('已复制到公众号（含排版样式）：到公众号编辑器正文处直接粘贴即可，标题请单独填写', 'success')
      return
    }
    notify('复制失败：当前浏览器不支持写入剪贴板，请改用「导出」后再复制，或检查剪贴板权限', 'error')
  }

  const addTag = () => {
    const next = tagInput.trim().replace(/^#/, '')
    if (!next) return
    if (xhsTags.includes(next)) {
      notify('该话题已存在', 'warn')
      return
    }
    if (xhsTags.length >= tagsLimit) {
      notify(`话题已达上限 ${tagsLimit} 个`, 'error')
      return
    }
    updateXhs(article.id, { tags: [...xhsTags, next] })
    setTagInput('')
  }

  const switchPlatform = (next: Platform) => {
    if (next === article.platform) return
    updateArticle(article.id, { platform: next })
    setPreviewPlatform(next)
  }

  return (
    <div className="space-y-4">
      {/* 顶栏 */}
      <section className="card p-4">
        <div className="flex flex-wrap items-start gap-3">
          <div className="min-w-[280px] flex-1">
            <div className="flex items-center gap-2">
              <input
                value={article.title}
                disabled={!writable}
                onChange={(e) => updateArticle(article.id, { title: e.target.value })}
                placeholder="输入文章标题"
                className={`w-full rounded-lg border bg-white px-2.5 py-2 text-[17px] font-semibold text-[#1F2933] outline-none transition-colors focus:border-[#1F3A5F] disabled:bg-[#F9FAFC] ${
                  titleOver ? 'border-red-400' : 'border-[#E6E8EC]'
                }`}
              />
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11.5px]">
              <span className={titleOver ? 'font-medium text-red-600' : 'text-[#9AA3AF]'}>
                标题 {article.title.length} / {titleLimit} 字{titleOver ? '（已超限）' : ''}
              </span>
              <span className="text-[#D9DEE6]">|</span>
              <span className="text-[#9AA3AF]">指纹 {article.fingerprint ?? '—'}</span>
              <span className="text-[#D9DEE6]">|</span>
              <span className="text-[#9AA3AF]">更新 {shortDateTime(article.updatedAt)}</span>
              <span className="text-[#D9DEE6]">|</span>
              <span
                className={`inline-flex items-center gap-1 ${bodyOver ? 'font-medium text-red-600' : 'text-[#6B7280]'}`}
                title="正文字数按非空白字符统计；超过平台限制会即时标红，并在导出 / 发布前阻断"
              >
                正文 {platform === 'xhs' ? xhsBodyCount : bodyChars} 字
                {platform === 'xhs' ? ` / ${bodyLimit}` : ''} · 约 {readMinutes} 分钟阅读
              </span>
              <span className="text-[#D9DEE6]">|</span>
              <span className="inline-flex items-center gap-1 text-[#1B7A43]" title="编辑内容会实时写入本地存储（localStorage），刷新或误关页面不丢稿">
                <CheckCircle2 size={12} /> 草稿已自动保存{savedHM ? ` ${savedHM}` : ''}
              </span>
            </div>
            {article.generation ? (
              <div className="mt-1 flex flex-wrap items-center gap-2 text-[11.5px] text-[#9AA3AF]">
                <ProvenanceBadge provenance={generationProvenance ?? { engine: article.generation.engine }} />
                <span>
                  检索：{article.generation.searchProvider ?? '—'} · 来源 {article.generation.sources?.length ?? 0} 条 · {shortDateTime(article.generation.generatedAt)}
                </span>
              </div>
            ) : null}
          </div>

          <div className="flex flex-none items-center gap-2">
            <div className="flex rounded-lg bg-[#F0F2F5] p-0.5">
              {(['wechat', 'xhs'] as Platform[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  disabled={!writable}
                  onClick={() => switchPlatform(p)}
                  className={`tab-btn px-3 py-1 text-[12.5px] ${
                    article.platform === p ? 'bg-white text-[#1F3A5F] shadow-sm' : 'text-[#6B7280] hover:text-[#1F2933]'
                  }`}
                >
                  {p === 'wechat' ? '公众号版' : '小红书版'}
                </button>
              ))}
            </div>
            <StatusBadge status={article.status} size="md" />
          </div>
        </div>

        {article.returnCount >= MAX_RETURN_COUNT ? (
          <div className="mt-3 flex items-center gap-2 rounded-lg bg-[#FDF3F2] px-3 py-2 text-[12.5px] font-medium text-[#B42318]">
            <AlertTriangle size={14} /> 已终止，建议放弃该选题（退回已达 {MAX_RETURN_COUNT} 次）
          </div>
        ) : null}

        <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-[#F0F2F5] pt-3.5">
          <span className="text-[11px] font-medium text-[#9AA3AF]">写作</span>
          <button
            type="button"
            disabled={!writable || Boolean(busy)}
            className="btn-ghost btn-sm"
            title="调用大模型写稿（专业公众号自由行文，不限定结构 / 字数；未配置或失败会明确报错，不会用模板稿代替；生成的事实默认「未核实」，需逐条人工确认）"
            onClick={() => autoWriteArticle(article.id)}
          >
            {busy === `write:${article.id}` ? <Loader2 size={14} className="animate-spin" /> : <Wand2 size={14} />}
            {busy === `write:${article.id}` ? '联网撰写中…' : 'AI 生成全文'}
          </button>
          <button
            type="button"
            className="btn-ghost btn-sm"
            onClick={handleCopyMp}
            disabled={
              !writable ||
              Boolean(busy) ||
              article.blocks.every((b) => !(b.text ?? '').trim() && !(b.items ?? []).some((i) => i.trim()))
            }
            title="复制到公众号：把排版后的正文（内联样式）写入剪贴板，到公众号编辑器正文处直接粘贴即可（标题请在后台标题栏填写）"
          >
            <ClipboardCopy size={14} /> 复制到公众号
          </button>
          <button type="button" className="btn-ghost btn-sm" onClick={handleExport}>
            <Download size={14} /> 导出
          </button>

          <span className="mx-1 h-4 w-px bg-[#E6E8EC]" />
          <span className="text-[11px] font-medium text-[#9AA3AF]">校验与复核</span>
          <button
            type="button"
            disabled={!writable}
            className="btn-ghost btn-sm"
            onClick={() => {
              runFactCheck(article.id)
              openPanel('facts')
            }}
          >
            <ShieldCheck size={14} /> 事实核查
          </button>
          <button
            type="button"
            disabled={!writable}
            className="btn-ghost btn-sm"
            onClick={() => {
              runCompliance(article.id)
              openPanel('compliance')
            }}
          >
            <CheckCircle2 size={14} /> 合规预检
          </button>
          <button
            type="button"
            disabled={submitDisabled}
            title={submitReason || '提交人工复核'}
            className="btn-primary btn-sm"
            onClick={() => {
              if (submitHumanReview(article.id)) openPanel('publish')
            }}
          >
            提交人工复核
          </button>
          <button
            type="button"
            disabled={readyDisabled}
            title={readyReason || '设为可发布'}
            className="btn-gold btn-sm"
            onClick={() => markReady(article.id)}
          >
            设为可发布
          </button>

          <span className="mx-1 h-4 w-px bg-[#E6E8EC]" />
          <span className="text-[11px] font-medium text-[#9AA3AF]">发布</span>
          <button type="button" className="btn-quiet btn-sm" onClick={() => openPanel('publish')}>
            <Settings2 size={14} /> 事实 / 合规 / 发布设置
          </button>
          <button
            type="button"
            className="btn-quiet btn-sm ml-auto text-[#B42318] hover:bg-[#FDF3F2] hover:text-[#96180F]"
            disabled={!writable || Boolean(busy)}
            title="重置本文：清空正文、事实与核查结果，回到空白草稿（不可恢复）"
            onClick={() => setResetOpen(true)}
          >
            <RotateCcw size={14} /> 重置
          </button>
        </div>

        {submitReason && article.status !== 'PUBLISHED' ? (
          <p className="mt-2 text-[11.5px] text-[#9AA3AF]">「提交人工复核」当前不可用：{submitReason}</p>
        ) : null}
      </section>

      {/* 质量门禁（FR-72）：四口径机检 + 人工确认留痕 */}
      <QualityReportPanel
        article={article}
        report={qualityReport}
        canWrite={writable}
        onOverride={(note) => {
          confirmQualityOverride(article.id, note)
        }}
        onReevaluate={() => {
          evaluateQuality(article.id)
          notify('已重新执行四口径机检', 'info')
        }}
      />

      {/* 风格切换 */}
      <section className="card p-4">
        <div className="mb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles size={15} className="text-[#C9A063]" />
            <span className="section-title">排版风格</span>
            <span className="text-[11.5px] text-[#9AA3AF]">
              当前：{theme?.name} · 只切换 CSS 变量，正文零丢失
            </span>
          </div>
          <span className="chip bg-[#F0F2F5] text-[11px] text-[#6B7280]">内容与样式分离</span>
        </div>
        <StyleSwitcher
          themes={styles}
          value={article.styleId}
          disabled={!writable}
          onChange={(styleId) => setArticleStyle(article.id, styleId)}
        />
      </section>

      {/* 主体：编辑器 + 预览 */}
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[1fr_460px]">
        <section className="card p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText size={15} className="text-[#1F3A5F]" />
              <span className="section-title">结构化正文</span>
            </div>
            <span className="text-[11.5px] text-[#9AA3AF]">{article.blocks.length} 个内容块</span>
          </div>
          <BlockEditor
            blocks={article.blocks}
            disabled={!writable}
            onChange={(blocks) => updateBlocks(article.id, blocks)}
          />
        </section>

        <section className="card overflow-hidden xl:sticky xl:top-0 xl:self-start">
          <div className="flex items-center justify-between border-b border-[#E6E8EC] px-4 py-3">
            <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#1F2933]">
              <Eye size={15} /> 预览
            </div>
            <div className="flex rounded-lg bg-[#F0F2F5] p-0.5">
              {(['wechat', 'xhs'] as Platform[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPreviewPlatform(p)}
                  className={`tab-btn px-2.5 py-1 text-[12px] ${
                    previewPlatform === p ? 'bg-white text-[#1F3A5F] shadow-sm' : 'text-[#6B7280]'
                  }`}
                >
                  {p === 'wechat' ? '公众号预览' : '小红书预览'}
                </button>
              ))}
            </div>
          </div>

          <div className="max-h-[780px] overflow-y-auto bg-[#F1F3F6] p-4">
            {previewPlatform === 'wechat' ? (
              <StylePreview article={article} theme={theme} aiLabelText={aiLabelText} className="shadow-card" />
            ) : (
              <div className="space-y-4">
                {/* 小红书计速 */}
                <div className="rounded-xl border border-[#E6E8EC] bg-white p-3">
                  <div className="grid grid-cols-2 gap-2 text-[11.5px]">
                    <div className={titleOver ? 'font-medium text-red-600' : 'text-[#6B7280]'}>
                      标题 {article.title.length} / {titleLimit}
                    </div>
                    <div className={bodyOver ? 'font-medium text-red-600' : 'text-[#6B7280]'}>
                      正文 {xhsBodyCount} / {bodyLimit}
                    </div>
                    <div className={cardsOver ? 'font-medium text-red-600' : 'text-[#6B7280]'}>
                      图集 {xhsCardCount} / {cardsLimit} 张
                    </div>
                    <div className={tagsOver ? 'font-medium text-red-600' : 'text-[#6B7280]'}>
                      话题 {xhsTags.length} / {tagsLimit}
                    </div>
                  </div>
                  {titleOver || bodyOver || cardsOver || tagsOver ? (
                    <div className="mt-2 rounded-lg bg-[#FDF3F2] px-2.5 py-2 text-[11.5px] font-medium text-[#B42318]">
                      已超限：{titleOver ? '标题 ' : ''}
                      {bodyOver ? '正文 ' : ''}
                      {cardsOver ? '图集 ' : ''}
                      {tagsOver ? '话题 ' : ''}
                      需调整后才能导出
                    </div>
                  ) : (
                    <div className="mt-2 text-[11.5px] text-[#9AA3AF]">
                      3:4 竖版卡片自动分页，符合小红书发布限制
                    </div>
                  )}

                  <div className="mt-3">
                    <div className="label">封面标题（可换行）</div>
                    <textarea
                      value={article.xhs?.coverTitle ?? article.title}
                      disabled={!writable}
                      onChange={(e) => updateXhs(article.id, { coverTitle: e.target.value })}
                      rows={2}
                      className="textarea text-[12.5px]"
                    />
                  </div>

                  <div className="mt-3">
                    <div className="label">话题标签（最多 {tagsLimit} 个）</div>
                    <div className="flex flex-wrap gap-1.5">
                      {xhsTags.map((tag) => (
                        <span
                          key={tag}
                          className="chip bg-[#EEF2F8] text-[11.5px] text-[#2C4E7A]"
                        >
                          #{tag}
                          <button
                            type="button"
                            disabled={!writable}
                            onClick={() => updateXhs(article.id, { tags: xhsTags.filter((t) => t !== tag) })}
                            className="ml-0.5 opacity-50 hover:opacity-100 disabled:opacity-20"
                            title="移除话题"
                          >
                            <X size={11} />
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="mt-2 flex items-center gap-1.5">
                      <input
                        value={tagInput}
                        disabled={!writable}
                        onChange={(e) => setTagInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            addTag()
                          }
                        }}
                        placeholder="输入话题后回车"
                        className="input flex-1 py-1.5 text-[12.5px]"
                      />
                      <button type="button" disabled={!writable} className="btn-ghost btn-sm" onClick={addTag}>
                        <Plus size={13} /> 添加
                      </button>
                    </div>
                  </div>
                </div>

                <div className="mt-2 flex items-center justify-between rounded-lg bg-[#FFF7F6] px-2.5 py-2 text-[11.5px] text-[#6B7280]">
                  <span className="inline-flex items-center gap-1">
                    <Layers size={12} className="text-[#C0392B]" />
                    {article.xhs?.cards?.length ? `精细图集 ${article.xhs.cards.length} 张 · 已配图 ${article.xhs.cards.filter((c) => c.imageUrl).length}` : '尚未建立精细图集'}
                  </span>
                  <Link to={`/xhs?article=${article.id}`} className="font-medium text-[#C0392B] hover:underline">
                    进入小红书工坊 →
                  </Link>
                </div>

                {article.xhs?.cards && article.xhs.cards.length > 0 ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      {article.xhs.cards.map((c, i) => (
                        <XhsCardView key={c.id} card={c} index={i} total={article.xhs!.cards!.length} className="shadow-card" />
                      ))}
                    </div>
                    <p className="text-center text-[11.5px] text-[#9AA3AF]">图集文案 / 版式 / 场景配图请到「小红书工坊」精细管理</p>
                  </div>
                ) : (
                  <XhsCardPreview
                    title={article.title}
                    coverTitle={article.xhs?.coverTitle ?? article.title}
                    blocks={article.blocks}
                    theme={theme}
                    className="justify-center"
                  />
                )}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* 抽屉面板 */}
      {panelOpen ? (
        <div className="fixed inset-0 z-[70] flex justify-end">
          <div className="absolute inset-0 bg-[#101828]/25" onClick={() => setPanelOpen(false)} aria-hidden />
          <aside className="fade-in relative flex h-full w-[440px] max-w-[92vw] flex-col border-l border-[#E6E8EC] bg-[#F9FAFC] shadow-pop">
            <div className="flex items-center justify-between border-b border-[#E6E8EC] bg-white px-4 py-3">
              <div className="flex items-center gap-1">
                {PANEL_TABS.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setPanelTab(tab.key)}
                    className={`tab-btn ${
                      panelTab === tab.key ? 'bg-[#EEF2F8] text-[#1F3A5F]' : 'text-[#6B7280] hover:text-[#1F2933]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="btn-quiet p-1.5"
                onClick={() => setPanelOpen(false)}
                title="关闭"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {panelTab === 'facts' ? <FactCheckPanel article={article} disabled={!writable} /> : null}
              {panelTab === 'compliance' ? <CompliancePanel article={article} disabled={!writable} /> : null}
              {panelTab === 'publish' ? <PublishSettingsPanel article={article} disabled={!writable} /> : null}
            </div>
          </aside>
        </div>
      ) : null}

      <ConfirmDialog
        open={resetOpen}
        title="重置本文"
        description={`确定重置「${article.title}」吗？正文（共 ${article.blocks.length} 个内容块）、${article.facts.length} 条事实、合规 / 质量核查结果与生成信息都会被清空，回到空白草稿。`}
        detail="影响条数：1 篇。重置不可恢复（可重新点「AI 生成全文」再次撰写）；标题与平台保留。"
        confirmText="确认重置"
        onCancel={() => setResetOpen(false)}
        onConfirm={() => {
          resetArticle(article.id)
          setResetOpen(false)
        }}
      />
    </div>
  )
}
