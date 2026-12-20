import { useState, type CSSProperties } from 'react'
import type { Article, Block, StyleTheme } from '../types'

/** 把风格 token 注入为内联 CSS 变量（内容与样式分离的关键） */
export function themeVars(theme?: StyleTheme, overrides?: Record<string, string>): CSSProperties {
  const tokens: Record<string, string> = { ...(theme?.tokens ?? {}), ...(overrides ?? {}) }
  return tokens as unknown as CSSProperties
}

export function tokenOf(theme: StyleTheme | undefined, name: string, fallback: string): string {
  const v = theme?.tokens?.[name]
  return v && v.trim().length > 0 ? v : fallback
}

function SafeImage({ src, alt }: { src?: string; alt: string }) {
  const [failed, setFailed] = useState(false)
  if (!src || failed) {
    return <div className="lc-figure-ph">图片占位 · 可在编辑器中填写图片地址</div>
  }
  return <img src={src} alt={alt} onError={() => setFailed(true)} />
}

interface BlockProps {
  block: Block
  theme?: StyleTheme
}

export function BlockView({ block, theme }: BlockProps) {
  switch (block.type) {
    case 'heading':
      if (!block.text?.trim()) return null
      return <h2 className="lc-heading">{block.text}</h2>

    case 'paragraph':
      if (!block.text?.trim()) return null
      return <p className="lc-p">{block.text}</p>

    case 'quote':
      if (!block.text?.trim()) return null
      return (
        <blockquote className="lc-quote" data-style={tokenOf(theme, '--lc-quote-style', 'left-bar')}>
          {block.text}
        </blockquote>
      )

    case 'callout':
      if (!block.text?.trim()) return null
      return <div className="lc-callout">{block.text}</div>

    case 'list': {
      const items = (block.items ?? []).filter((i) => i.trim().length > 0)
      if (items.length === 0) return null
      return (
        <ul className="lc-list">
          {items.map((item, i) => (
            <li key={`${block.id}-${i}`}>{item}</li>
          ))}
        </ul>
      )
    }

    case 'image':
      return (
        <figure className="lc-figure">
          <SafeImage src={block.imageUrl} alt={block.caption ?? '配图'} />
          {block.caption?.trim() ? <figcaption className="lc-figure-cap">{block.caption}</figcaption> : null}
        </figure>
      )

    case 'divider':
      return <hr className="lc-divider" data-style={tokenOf(theme, '--lc-divider-style', 'solid')} />

    default:
      return null
  }
}

interface ArticleBodyProps {
  article: Pick<Article, 'title' | 'blocks' | 'styleOverrides' | 'aiLabel'>
  theme?: StyleTheme
  aiLabelText?: string
  showTitle?: boolean
  className?: string
}

/** 公众号预览：只换 CSS 变量，正文（blocks）不动 */
export default function StylePreview({
  article,
  theme,
  aiLabelText,
  showTitle = true,
  className = '',
}: ArticleBodyProps) {
  const deco = tokenOf(theme, '--lc-title-deco', 'none')
  const align = tokenOf(theme, '--lc-title-align', 'center')
  const aiEnabled = article.aiLabel && Boolean(aiLabelText)

  return (
    <div className={`lc-scope ${className}`} style={themeVars(theme, article.styleOverrides)}>
      {showTitle ? (
        <h1 className="lc-title" data-deco={deco} data-align={align} data-num="01">
          {article.title || '（未填写标题）'}
        </h1>
      ) : null}
      {article.blocks.map((b) => (
        <BlockView key={b.id} block={b} theme={theme} />
      ))}
      {aiEnabled ? (
        <div className="lc-ai-badge">
          <span className="rounded border border-current px-1 text-[10px] leading-4 opacity-70">AI</span>
          <span>{aiLabelText}</span>
        </div>
      ) : null}
    </div>
  )
}
