import type { Block, StyleTheme, XhsCard } from '../types'
import { paginateXhsCards } from '../lib/xhs'
import { themeVars } from './StylePreview'

interface CardViewProps {
  card: XhsCard
  total: number
  theme?: StyleTheme
}

/** 单张 3:4 卡片 */
export function XhsCardView({ card, total, theme }: CardViewProps) {
  return (
    <div className="xhs-card" style={themeVars(theme)}>
      <div className="xhs-card-band" />
      <div className="xhs-card-body">
        {card.kind === 'cover' ? (
          <>
            <div style={{ height: 14 }} />
            <h3
              style={{
                margin: '0 0 16px',
                fontFamily: 'var(--lc-font-title)',
                color: 'var(--lc-primary)',
                fontSize: 26,
                fontWeight: 800,
                lineHeight: 1.34,
                letterSpacing: '0.02em',
                whiteSpace: 'pre-line',
              }}
            >
              {card.title}
            </h3>
            {card.lines.map((line, i) => (
              <p
                key={i}
                style={{ margin: '0 0 8px', fontSize: 13, lineHeight: 1.7, color: 'var(--lc-muted)' }}
              >
                {line}
              </p>
            ))}
            <div
              style={{
                marginTop: 22,
                width: 56,
                height: 8,
                borderRadius: 999,
                background: 'var(--lc-primary-bright)',
              }}
            />
          </>
        ) : (
          <>
            <div
              style={{
                marginBottom: 12,
                width: 30,
                height: 3,
                borderRadius: 2,
                background: 'var(--lc-accent)',
              }}
            />
            {card.lines.map((line, i) => (
              <p
                key={i}
                style={{
                  margin: '0 0 9px',
                  fontSize: 14,
                  lineHeight: 1.72,
                  color: 'var(--lc-text)',
                }}
              >
                {line}
              </p>
            ))}
          </>
        )}
      </div>
      <div className="xhs-card-foot">
        <span>银行人考证与职业成长</span>
        <span>
          {card.index + 1} / {total}
        </span>
      </div>
    </div>
  )
}

interface PreviewProps {
  title: string
  coverTitle: string
  blocks: Block[]
  theme?: StyleTheme
  className?: string
}

/** 小红书 3:4 卡片图集预览（按 block / 字数自动分页） */
export default function XhsCardPreview({ title, coverTitle, blocks, theme, className = '' }: PreviewProps) {
  const cards = paginateXhsCards(title, coverTitle, blocks)
  return (
    <div className={`flex flex-wrap gap-4 ${className}`}>
      {cards.map((card) => (
        <XhsCardView key={card.index} card={card} total={cards.length} theme={theme} />
      ))}
    </div>
  )
}
