import { Link, useParams } from 'react-router-dom'
import { Eye, Lock } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'
import StylePreview from '../components/StylePreview'
import { buildAiLabelText } from '../lib/exportHtml'
import { shortDateTime } from '../lib/formatDate'

/** 只读分享页：无登录、无任何编辑入口 */
export default function Share() {
  const { token } = useParams<{ token: string }>()
  const articles = useAppStore((s) => s.articles)
  const styles = useAppStore((s) => s.styles)
  const aiLabelTemplate = useAppStore((s) => s.aiLabelTemplate)
  const brand = useAppStore((s) => s.brand)

  const article = articles.find((a) => a.shareToken && a.shareToken === token)

  if (!article) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F6F8] p-6">
        <div className="w-full max-w-[460px] rounded-[14px] border border-[#E6E8EC] bg-white p-8 text-center shadow-card">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FDF3F2] text-[#B42318]">
            <Lock size={20} />
          </div>
          <h1 className="mt-4 text-[17px] font-semibold text-[#1F2933]">分享链接已失效</h1>
          <p className="mt-2 text-[13px] leading-relaxed text-[#6B7280]">
            该分享链接不存在，或已被作者撤销。请向分享者索取新的链接。
          </p>
          <p className="mt-4 text-[11.5px] text-[#9AA3AF]">token：{token ?? '—'}</p>
          <Link to="/" className="btn-ghost mt-5 inline-flex">
            返回工作台
          </Link>
        </div>
      </div>
    )
  }

  const theme = styles.find((s) => s.id === article.styleId) ?? styles[0]
  const aiLabelText = article.aiLabel ? buildAiLabelText(article, aiLabelTemplate) : ''

  return (
    <div className="min-h-screen bg-[#F0F2F5]">
      {/* 只读顶部条 */}
      <header className="border-b border-[#E6E8EC] bg-white">
        <div className="mx-auto flex max-w-[760px] items-center justify-between px-6 py-3">
          <div className="flex items-center gap-2">
            <div
              className="flex h-7 w-7 items-center justify-center rounded-md text-[13px] font-bold"
              style={{ background: brand.primary, color: brand.accent }}
            >
              银
            </div>
            <div className="text-[13.5px] font-semibold text-[#1F2933]">{brand.name}</div>
          </div>
          <span className="chip bg-[#EEF2F8] text-[11.5px] text-[#1F3A5F]">
            <Eye size={12} /> 只读分享
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-[760px] px-4 py-7">
        <div className="overflow-hidden rounded-[14px] border border-[#E6E8EC] bg-white shadow-card">
          <StylePreview article={article} theme={theme} aiLabelText={aiLabelText} />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#9AA3AF]">
          <span>本页面为只读分享快照，内容与排版均来自作者的内容创作稿。</span>
          <span>更新于 {shortDateTime(article.updatedAt)}</span>
        </div>
      </main>
    </div>
  )
}
