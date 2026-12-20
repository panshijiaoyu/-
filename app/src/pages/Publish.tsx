import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarClock, CheckCircle2, Download, FilePlus2, Send } from 'lucide-react'
import { canWrite, useAppStore } from '../store/useAppStore'
import type { Article } from '../types'
import PlatformBadge from '../components/PlatformBadge'
import StatusBadge from '../components/StatusBadge'
import EmptyState from '../components/EmptyState'
import SampleTag from '../components/SampleTag'
import { dayOffset, shortDateTime } from '../lib/formatDate'
import { exportWechatHtml, exportXhsBundle, buildAiLabelText } from '../lib/exportHtml'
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
  const markPublished = useAppStore((s) => s.markPublished)
  const notify = useAppStore((s) => s.notify)
  const platformRules = useAppStore((s) => s.platformRules)
  const complianceWords = useAppStore((s) => s.complianceWords)

  const [tab, setTab] = useState<TabKey>('ready')
  const [scheduleMap, setScheduleMap] = useState<Record<string, string>>({})

  const writable = canWrite(role)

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

  return (
    <div className="space-y-5">
      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E8EC] px-5 py-3">
          <div className="flex items-center gap-1.5">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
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
            <p className="mt-1 text-xs text-[#6B7280]">排期与发布动作都会在这里留痕</p>
          </div>
          <span className="text-[12px] text-[#6B7280]">共 {publishRecords.length} 条</span>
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
              {publishRecords.length === 0 ? (
                <tr>
                  <td className="td" colSpan={6}>
                    <EmptyState text="暂无发布记录" />
                  </td>
                </tr>
              ) : (
                [...publishRecords]
                  .sort((a, b) => (b.scheduledAt ?? b.publishedAt ?? '').localeCompare(a.scheduledAt ?? a.publishedAt ?? ''))
                  .map((rec) => (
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
