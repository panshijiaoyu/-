import { useMemo, useState, type ReactNode } from 'react'
import { BookOpen, ExternalLink, Flame, Info, MessageCircle, Star, ThumbsUp } from 'lucide-react'
import { canWrite, useAppStore } from '../store/useAppStore'
import type { Platform, Reference } from '../types'
import PlatformBadge from '../components/PlatformBadge'
import SampleTag from '../components/SampleTag'
import EmptyState from '../components/EmptyState'
import { formatNumber } from '../lib/formatDate'

function Stat({ icon, value }: { icon: ReactNode; value: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-[12px] text-[#6B7280]">
      {icon}
      {formatNumber(value)}
    </span>
  )
}

export default function ReferencePage() {
  const references = useAppStore((s) => s.references)
  const role = useAppStore((s) => s.role)
  const addTopicFromReference = useAppStore((s) => s.addTopicFromReference)
  const [platform, setPlatform] = useState<Platform>('wechat')
  const [imported, setImported] = useState<string[]>([])
  const [sortBy, setSortBy] = useState<'score' | 'likes' | 'collects' | 'comments'>('score')

  const writable = canWrite(role)
  const list = useMemo(() => {
    const base = references.filter((r) => r.platform === platform)
    const sorted = [...base].sort((a, b) => (sortBy === 'score' ? b.score - a.score : b[sortBy] - a[sortBy]))
    return sorted
  }, [references, platform, sortBy])

  const handleUse = (ref: Reference) => {
    const topic = addTopicFromReference(ref)
    if (topic) setImported((prev) => [...prev, ref.id])
  }

  return (
    <div className="space-y-5">
      {/* 说明卡片 */}
      <section className="card card-pad">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-[#FBF5EA] text-[#9A6B18]">
            <Info size={17} />
          </div>
          <div className="min-w-0">
            <div className="section-title">参考情报使用说明（合规提示）</div>
            <ul className="mt-2 space-y-1.5 text-[12.5px] leading-relaxed text-[#6B7280]">
              <li>· 仅参考选题角度、结构编排与叙事节奏，<strong className="text-[#1F2933]">不得照搬原文</strong>、不得复制他人数据与结论。</li>
              <li>· 数据来源说明：本页样本数据为内置<strong className="text-[#1F2933]">示例数据</strong>（含少量标注为「公开数据」的公开榜单口径），不代表抓取结果，也不用于对外引用。</li>
              <li>· 小红书目前不提供官方图文发布 API，本平台的「小红书发布」为人工发布后的状态登记，不做任何自动化操作。</li>
              <li>· 二次创作必须重新完成事实核查与合规预检，参考分数不能作为事实依据。</li>
            </ul>
          </div>
        </div>
      </section>

      {/* 平台切换 */}
      <section className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#E6E8EC] px-5 py-3">
          <div className="flex items-center gap-1.5">
            {(['wechat', 'xhs'] as Platform[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPlatform(p)}
                className={`tab-btn ${platform === p ? 'bg-[#EEF2F8] text-[#1F3A5F]' : 'text-[#6B7280] hover:text-[#1F2933]'}`}
              >
                {p === 'wechat' ? '公众号' : '小红书'}（{references.filter((r) => r.platform === p).length}）
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="ref-sort" className="text-[12px] text-[#6B7280]">
              排序
            </label>
            <select
              id="ref-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'score' | 'likes' | 'collects' | 'comments')}
              className="input w-[130px] py-1.5 text-[12.5px]"
            >
              <option value="score">综合分从高到低</option>
              <option value="likes">按点赞数</option>
              <option value="collects">按收藏数</option>
              <option value="comments">按评论数</option>
            </select>
            <SampleTag />
          </div>
        </div>

        {list.length === 0 ? (
          <EmptyState text="该平台暂无参考样本" />
        ) : (
          <div className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-2">
            {list.map((ref) => (
              <article key={ref.id} className="flex flex-col rounded-xl border border-[#E6E8EC] p-4">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-[14.5px] font-semibold leading-snug text-[#1F2933]">{ref.title}</h3>
                  <span className="flex flex-none items-center gap-1 rounded-lg bg-[#EEF2F8] px-2 py-1 text-[12px] font-semibold text-[#1F3A5F]">
                    <Flame size={13} /> {ref.score}
                  </span>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-3">
                  <PlatformBadge platform={ref.platform} />
                  <Stat icon={<ThumbsUp size={13} />} value={ref.likes} />
                  <Stat icon={<Star size={13} />} value={ref.collects} />
                  <Stat icon={<MessageCircle size={13} />} value={ref.comments} />
                </div>

                <p className="mt-2.5 text-[12.5px] leading-relaxed text-[#6B7280]">{ref.summary}</p>

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  {ref.tags.map((tag) => (
                    <span key={tag} className="chip bg-[#F0F2F5] text-[11px] text-[#6B7280]">
                      #{tag}
                    </span>
                  ))}
                  <span
                    className={`chip text-[11px] ${
                      ref.credibility === '公开数据'
                        ? 'bg-[#EDF7F1] text-[#1B7A43]'
                        : 'bg-[#F9FAFC] text-[#9AA3AF]'
                    }`}
                    title="数据可信度标注"
                  >
                    {ref.credibility}
                  </span>
                </div>

                <div className="mt-3 rounded-lg bg-[#F9FAFC] px-3 py-2 text-[12px] leading-relaxed text-[#3A4655]">
                  <span className="font-medium text-[#1F3A5F]">二创角度建议：</span>
                  {ref.angleSuggest}
                </div>

                <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[#F0F2F5] pt-3">
                  <span className="text-[11.5px] text-[#9AA3AF]">
                    {imported.includes(ref.id) ? '已导入选题池 · 可到「智能选题」采纳' : '参考后需重新核查事实'}
                  </span>
                  <button
                    type="button"
                    disabled={!writable}
                    className="btn-primary btn-sm"
                    onClick={() => handleUse(ref)}
                  >
                    <BookOpen size={13} /> 作为二创参考
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        <div className="flex items-center gap-1.5 border-t border-[#F0F2F5] px-5 py-3 text-[11.5px] text-[#9AA3AF]">
          <ExternalLink size={12} /> 平台规则会变化，发布前请以对应平台发布页提示为准（见「系统设置 · 平台规则」）。
        </div>
      </section>
    </div>
  )
}
