import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarClock, CheckCircle2, Download, FilePlus2, Search, Send } from 'lucide-react'
import { canWrite, useAppStore } from '../store/useAppStore'
import type { Article, Platform, PublishRecord } from '../types'
import PlatformBadge from '../components/PlatformBadge'
import StatusBadge from '../components/StatusBadge'
import EmptyState from '../components/EmptyState'
import SampleTag from '../components/SampleTag'
import { dayOffset, shortDateTime, today } from '../lib/formatDate'
import { downloadFile, exportWechatHtml, exportXhsBundle, buildAiLabelText } from '../lib/exportHtml'
import { canBeReady, checkPlatformLimits } from '../lib/guards'

type TabKey = 'ready' | 'scheduled' | 'published'

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: 'ready', label: '待发布' },
  { key: 'scheduled', label: '已排期' },
  { key: 'published', label: '已发布' },
]

export default function Publish() {
  const navigate = useNavigate()
  const articles = useAppStore((s) => s.articles)
  const styles = useAppStore((s) => s.styles)
  const publishRecords = useAppStore((s) => s.publishRecords)
  const aiLabelTemplate = useAppStore((s) => s.aiLabelTemplate)
  const role = useAppStore((s) => s.role)
  const schedulePublish = useAppStore((s) => s.schedulePublish)
  const schedulePublishMany = useAppStore((s) => s.schedulePublishMany)
  const markPublished = useAppStore((s) => s.markPublished)
  const notify = useAppStore((s) => s.notify)
  const platformRules = useAppStore((s) => s.platformRules)
  const complianceWords = useAppStore((s) => s.complianceWords)

  const [tab, setTab] = useState<TabKey>('ready')
  const [scheduleMap, setScheduleMap] = useState<Record<string, string>>({})
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [batchAt, setBatchAt] = useState(`${dayOffset(1)}T09:00`)
  const [recordKeyword, setRecordKeyword] = useState('')
  const [recordPlatform, setRecordPlatform] = useState<'all' | Platform>('all')
  const [recordStatus, setRecordStatus] = useState<'all' | PublishRecord['status']>('all')

  const writable = canWrite(role)

  const filteredRecords = useMemo(() => {
    const kw = recordKeyword.trim().toLowerCase()
    return [...publishRecords]
      .sort((a, b) => (b.scheduledAt ?? b.publishedAt ?? '').localeCompare(a.scheduledAt ?? a.publishedAt ?? ''))
      .filter((r) => {
        if (recordPlatform !== 'all' && r.platform !== recordPlatform) return false
        if (recordStatus !== 'all' && r.status !== recordStatus) return false
        if (kw && !r.title.toLowerCase().includes(kw)) return false
        return true
      })
  }, [publishRecords, recordKeyword, recordPlatform, recordStatus])

  const handleExportRecords = () => {
    const esc = (v: string): string => `"${String(v ?? '').replace(/"/g, '""')}"`
    const lines = [
      ['标题', '平台', '状态', '排期时间', '发布时间', '导出类型'].map(esc).join(','),
      ...filteredRecords.map((r) =>
        [r.title, r.platform === 'wechat' ? '公众号' : '小红书', r.status === 'published' ? '已发布' : '已排期', r.scheduledAt ?? '', r.publishedAt ?? '', r.exportType ?? '']
          .map(esc)
          .join(','),
      ),
    ]
    downloadFile(`发布记录_${today()}.csv`, `\uFEFF${lines.join('\n')}`, 'text/csv;charset=utf-8')
    notify(`已导出 ${filteredRecords.length} 条发布记录（CSV）`, 'success')
  }

  const readyList = useMemo(() => articles.filter((a) => a.status === 'READY'), [articles])
  const scheduledList = useMemo(() => articles.filter((a) => a.status === 'SCHEDULED'), [articles])
  const publishedList = useMemo(
    () => articles.filter((a) => a.status === 'PUBLISHED').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [articles],
  )

  const lists: Record<TabKey, Article[]> = { ready: readyList, scheduled: scheduledList, published: publishedList }

  const scheduleValue = (id: string): string => scheduleMap[id] ?? `${dayOffset(1)}T09:00`

  const handleExport = (article: Article) => {
    // 导出口与 /compose 共用 checkPlatformLimits（单一真源），超限即阻断
    const gate = checkPlatformLimits(article, platformRules)
    if (!gate.ok) {
      notify(`平台限制未满足（${gate.over.join(' / ')}），已阻断导出`, 'error')
      return
    }
    const theme = styles.find((s) => s.id === article.styleId)
    if (article.platform === 'wechat') {
      exportWechatHtml(article, theme, article.aiLabel ? buildAiLabelText(article, aiLabelTemplate) : '')
    } else {
      exportXhsBundle(article, theme)
    }
  }

  const publishedTimeOf = (articleId: string): string => {
    const rec = publishRecords.find((r) => r.articleId === articleId && r.status === 'published')
    return rec?.publishedAt ?? '—'
  }

  const scheduledTimeOf = (articleId: string): string => {
    const rec = publishRecords.find((r) => r.articleId === articleId && r.status === 'scheduled')
    return rec?.scheduledAt ?? '—'
  }

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }
  const allReadySelected = readyList.length > 0 && readyList.every((a) => selectedIds.includes(a.id))
  const toggleSelectAllReady = () => {
    setSelectedIds(allReadySelected ? [] : readyList.map((a) => a.id))
  }
  const selectedReady = readyList.filter((a) => selectedIds.includes(a.id))
  const handleBatchSchedule = () => {
    const ids = selectedReady.map((a) => a.id)
    if (ids.length === 0) return
    schedulePublishMany(ids, batchAt.replace('T', ' '))
    setSelectedIds([])
  }
  const handleBatchExport = () => {
    if (selectedReady.length === 0) return
    selectedReady.forEach((a) => handleExport(a))
  }

  return (
    <div className="space-y-5">
      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E8EC] px-5 py-3">
          <div className="flex items-center gap-1.5">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  setTab(t.key)
                  setSelectedIds([])
                }}
                className={`tab-btn ${
                  tab === t.key ? 'bg-[#EEF2F8] text-[#1F3A5F]' : 'text-[#6B7280] hover:text-[#1F2933]'
                }`}
              >
                {t.label}（{lists[t.key].length}）
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <SampleTag />
            <button type="button" className="btn-ghost btn-sm" onClick={() => navigate('/compose')} disabled={!writable}>
              <FilePlus2 size={14} /> 新建 / 打开文章
            </button>
          </div>
        </div>

        <div className="p-5">
          {tab === 'ready' && readyList.length > 0 ? (
            <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-[#E6E8EC] bg-[#F9FAFC] px-3 py-2.5">
              <label className="flex cursor-pointer items-center gap-1.5 text-[12.5px] text-[#1F2933]">
                <input
                  type="checkbox"
                  checked={allReadySelected}
                  onChange={toggleSelectAllReady}
                  className="h-4 w-4 accent-[#1F3A5F]"
                />
                全选待发布（{readyList.length}）
              </label>
              <span className="text-[12px] text-[#9AA3AF]">已选 {selectedIds.length} 篇</span>
              <span className="mx-1 h-4 w-px bg-[#E6E8EC]" />
              <span className="text-[12px] text-[#6B7280]">统一排期时间</span>
              <input
                type="datetime-local"
                value={batchAt}
                disabled={!writable}
                onChange={(e) => setBatchAt(e.target.value)}
                className="input w-[190px] py-1.5 text-[13px]"
              />
              <button
                type="button"
                className="btn-primary btn-sm"
                disabled={!writable || selectedIds.length === 0}
                onClick={handleBatchSchedule}
              >
                <CalendarClock size={13} /> 批量排期（{selectedIds.length}）
              </button>
              <button
                type="button"
                className="btn-ghost btn-sm"
                disabled={selectedIds.length === 0}
                onClick={handleBatchExport}
              >
                <Download size={13} /> 批量导出（{selectedIds.length}）
              </button>
              <span className="text-[11.5px] text-[#9AA3AF]">批量排期逐篇复检事实 / 合规 / 平台限制门禁，未通过的自动跳过并提示原因</span>
            </div>
          ) : null}
          {lists[tab].length === 0 ? (
            <EmptyState
              text={`暂无${TABS.find((t) => t.key === tab)?.label}文章`}
              hint="文章需先完成「事实核查 → 合规预检 → 人工复核 → 设为可发布」才会出现在这里"
            />
          ) : (
            <div className="space-y-3">
              {lists[tab].map((article) => {
                // 实时门禁提示（与 markReady / schedulePublish / markPublished 同一实现）
                const gate = canBeReady(article, complianceWords, platformRules)
                return (
                <article key={article.id} className="rounded-xl border border-[#E6E8EC] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    {tab === 'ready' ? (
                      <input
                        type="checkbox"
                        aria-label={`选择 ${article.title}`}
                        checked={selectedIds.includes(article.id)}
                        onChange={() => toggleSelect(article.id)}
                        className="mt-1.5 h-4 w-4 flex-none accent-[#1F3A5F]"
                      />
                    ) : null}
                    <div className="min-w-[260px] flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-[14.5px] font-semibold text-[#1F2933]">{article.title || '（未填写标题）'}</h3>
                        <PlatformBadge platform={article.platform} />
                        <StatusBadge status={article.status} />
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[12px] text-[#6B7280]">
                        <span>更新 {shortDateTime(article.updatedAt)}</span>
                        {article.status === 'SCHEDULED' ? (
                          <span className="inline-flex items-center gap-1 text-[#2C4E7A]">
                            <CalendarClock size={12} /> 排期 {scheduledTimeOf(article.id)}
                          </span>
                        ) : null}
                        {article.status === 'PUBLISHED' ? (
                          <span className="inline-flex items-center gap-1 text-[#1B7A43]">
                            <CheckCircle2 size={12} /> 发布 {publishedTimeOf(article.id)}
                          </span>
                        ) : null}
                        <span>退回 {article.returnCount} 次</span>
                      </div>
                      {article.lastReturnReason ? (
                        <div className="mt-1 line-clamp-2 text-[11.5px] text-[#9A6B18]">最近退回原因：{article.lastReturnReason}</div>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button type="button" className="btn-ghost btn-sm" onClick={() => handleExport(article)}>
                        <Download size={13} /> 导出
                      </button>
                      <button
                        type="button"
                        className="btn-ghost btn-sm"
                        onClick={() => navigate(`/compose/${article.id}`)}
                      >
                        进入创作
                      </button>
                    </div>
                  </div>

                  {tab === 'ready' ? (
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#F0F2F5] pt-3">
                      {!gate.ok ? (
                        <div className="w-full text-[11.5px] font-medium text-[#B42318]">
                          不满足可发布条件：{gate.reasons.join('；')}
                        </div>
                      ) : null}
                      <input
                        type="datetime-local"
                        value={scheduleValue(article.id)}
                        disabled={!writable}
                        onChange={(e) => setScheduleMap((prev) => ({ ...prev, [article.id]: e.target.value }))}
                        className="input w-[210px] py-1.5 text-[13px]"
                      />
                      <button
                        type="button"
                        disabled={!writable}
                        className="btn-primary btn-sm"
                        onClick={() => schedulePublish(article.id, scheduleValue(article.id).replace('T', ' '))}
                      >
                        <CalendarClock size={13} /> 排期
                      </button>
                      <button
                        type="button"
                        disabled={!writable}
                        className="btn-gold btn-sm"
                        onClick={() => markPublished(article.id)}
                      >
                        <Send size={13} /> 立即标记已发布
                      </button>
                    </div>
                  ) : null}

                  {tab === 'scheduled' ? (
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#F0F2F5] pt-3">
                      {!gate.ok ? (
                        <div className="w-full text-[11.5px] font-medium text-[#B42318]">
                          实时复检未通过，无法标记发布：{gate.reasons.join('；')}
                        </div>
                      ) : null}
                      <button
                        type="button"
                        disabled={!writable}
                        className="btn-gold btn-sm"
                        onClick={() => markPublished(article.id)}
                      >
                        <Send size={13} /> 立即标记已发布
                      </button>
                      <span className="text-[11.5px] text-[#9AA3AF]">排期到期后由人工在平台发布，再回来标记</span>
                    </div>
                  ) : null}

                  {tab === 'published' ? (
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#F0F2F5] pt-3">
                      <button
                        type="button"
                        disabled={!writable}
                        className="btn-primary btn-sm"
                        onClick={() => navigate(`/data?articleId=${article.id}`)}
                      >
                        <FilePlus2 size={13} /> 录入数据
                      </button>
                      <span className="text-[11.5px] text-[#9AA3AF]">
                        平台指标口径不同：公众号录入阅读 / 点赞 / 在看·分享 / 涨粉；小红书录入浏览 / 点赞 / 评论 / 收藏
                      </span>
                    </div>
                  ) : null}
                </article>
                )
              })}
            </div>
          )}
        </div>
      </section>

      {/* 发布记录表 */}
      <section className="card overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4">
          <div>
            <div className="section-title">发布记录</div>
            <p className="mt-1 text-xs text-[#6B7280]">排期与发布动作都会在这里留痕 · 支持搜索 / 筛选 / 导出</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[12px] text-[#6B7280]">
              筛选结果 {filteredRecords.length} / 全部 {publishRecords.length} 条
            </span>
            <button type="button" className="btn-ghost btn-sm" onClick={handleExportRecords} disabled={filteredRecords.length === 0}>
              <Download size={13} /> 导出记录 CSV
            </button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-[#F0F2F5] bg-[#F9FAFC] px-5 py-3">
          <div className="relative">
            <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9AA3AF]" />
            <input
              value={recordKeyword}
              onChange={(e) => setRecordKeyword(e.target.value)}
              placeholder="搜索发布记录标题"
              className="input w-[210px] py-1.5 pl-7 text-[13px]"
            />
          </div>
          <select
            value={recordPlatform}
            onChange={(e) => setRecordPlatform(e.target.value as 'all' | Platform)}
            className="input w-[120px] py-1.5 text-[13px]"
          >
            <option value="all">全部平台</option>
            <option value="wechat">公众号</option>
            <option value="xhs">小红书</option>
          </select>
          <select
            value={recordStatus}
            onChange={(e) => setRecordStatus(e.target.value as 'all' | PublishRecord['status'])}
            className="input w-[120px] py-1.5 text-[13px]"
          >
            <option value="all">全部状态</option>
            <option value="scheduled">已排期</option>
            <option value="published">已发布</option>
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-t border-[#E6E8EC]">
            <thead className="bg-[#F9FAFC]">
              <tr>
                <th className="th">标题</th>
                <th className="th w-[100px]">平台</th>
                <th className="th w-[100px]">状态</th>
                <th className="th w-[150px]">排期时间</th>
                <th className="th w-[150px]">发布时间</th>
                <th className="th w-[120px]">导出类型</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.length === 0 ? (
                <tr>
                  <td className="td" colSpan={6}>
                    <EmptyState text="暂无发布记录" hint={publishRecords.length > 0 ? '调整搜索关键词或筛选条件' : '完成排期或发布后会自动留痕'} />
                  </td>
                </tr>
              ) : (
                filteredRecords.map((rec) => (
                    <tr key={rec.id} className="border-t border-[#F0F2F5] hover:bg-[#FBFCFD]">
                      <td className="td max-w-[340px]">
                        <div className="truncate font-medium text-[#1F2933]">{rec.title}</div>
                      </td>
                      <td className="td">
                        <PlatformBadge platform={rec.platform} />
                      </td>
                      <td className="td">
                        <span
                          className={`chip ${
                            rec.status === 'published' ? 'bg-[#1F3A5F] text-white' : 'bg-[#EAF0FB] text-[#2C4E7A]'
                          }`}
                        >
                          {rec.status === 'published' ? '已发布' : '已排期'}
                        </span>
                      </td>
                      <td className="td text-[#6B7280]">{rec.scheduledAt ?? '—'}</td>
                      <td className="td text-[#6B7280]">{rec.publishedAt ?? '—'}</td>
                      <td className="td text-[#6B7280]">{rec.exportType ?? '—'}</td>
                    </tr>
                  ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
