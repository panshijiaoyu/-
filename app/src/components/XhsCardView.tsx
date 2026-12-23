import type { CSSProperties, ReactNode } from 'react'
import type { XhsCardPlan, XhsModuleIcon } from '../types'
import { CARD_KIND_LABEL, paletteMeta, sceneMeta, XHS_KICKER } from '../lib/xhsDesign'
import { XHS_MODULES } from '../lib/xhsKnowledge'

interface Props {
  card: XhsCardPlan
  index: number
  total: number
  className?: string
}

const SANS = "'Noto Sans SC','PingFang SC','Microsoft YaHei',sans-serif"
const SERIF = "'Noto Serif SC','Songti SC','SimSun',serif"
const NOTEBOOK_PAPER = 'linear-gradient(170deg,#FDF9F0 0%,#F7EEDD 100%)'

/** 知识卡 · 简约线性扁平图标（24×24 线性描边，currentColor 继承） */
export function LineIcon({ name, width, color }: { name: XhsModuleIcon; width: number; color?: string }) {
  const dim = `${width}cqw`
  const common = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: color ?? 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    style: { width: dim, height: dim, flex: 'none', display: 'block' },
  }
  switch (name) {
    case 'spark':
      return (
        <svg {...common}>
          <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" />
          <path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2z" />
        </svg>
      )
    case 'steps':
      return (
        <svg {...common}>
          <path d="M4 19h4v-4h4v-4h4V7h4" />
          <path d="M17 4l3 3-3 3" />
        </svg>
      )
    case 'tip':
      return (
        <svg {...common}>
          <path d="M9.5 18h5" />
          <path d="M10.5 21h3" />
          <path d="M12 3a6 6 0 0 0-3.8 10.6c.6.5.9 1.2.9 1.9v.5h5.8v-.5c0-.7.3-1.4.9-1.9A6 6 0 0 0 12 3z" />
        </svg>
      )
    case 'alert':
      return (
        <svg {...common}>
          <path d="M12 4l9 16H3L12 4z" />
          <path d="M12 10v4.5" />
          <path d="M12 17.4v.1" />
        </svg>
      )
    case 'check':
      return (
        <svg {...common}>
          <rect x="4" y="4" width="16" height="16" rx="4" />
          <path d="M8.2 12.4l2.5 2.5 5.1-5.3" />
        </svg>
      )
    case 'book':
      return (
        <svg {...common}>
          <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v14.5H6.5A2.5 2.5 0 0 0 4 20V5.5z" />
          <path d="M4 20a2.5 2.5 0 0 1 2.5-2.5H20V21H6.5A2.5 2.5 0 0 1 4 20z" />
        </svg>
      )
    case 'list':
    default:
      return (
        <svg {...common}>
          <path d="M9 6h11" />
          <path d="M9 12h11" />
          <path d="M9 18h11" />
          <circle cx="4.4" cy="6" r="1.1" />
          <circle cx="4.4" cy="12" r="1.1" />
          <circle cx="4.4" cy="18" r="1.1" />
        </svg>
      )
  }
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** 把文本中命中的重点词包成高亮节点（浅色标签底 + 强调色加粗） */
export function renderHighlighted(
  text: string,
  highlights: string[] | undefined,
  tone: { color: string; bg: string },
  withBg = true,
): ReactNode {
  const raw = String(text ?? '')
  const keys = Array.from(new Set((highlights ?? []).map((h) => String(h ?? '').trim()).filter(Boolean))).sort(
    (a, b) => b.length - a.length,
  )
  if (!keys.length || !raw) return raw
  const re = new RegExp(`(${keys.map(escapeRegExp).join('|')})`, 'g')
  const parts = raw.split(re)
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <span
        key={i}
        style={{
          color: tone.color,
          background: withBg ? tone.bg : 'transparent',
          borderRadius: '0.8cqw',
          padding: withBg ? '0 0.7cqw' : 0,
          fontWeight: 800,
        }}
      >
        {part}
      </span>
    ) : (
      <span key={i}>{part}</span>
    ),
  )
}

/** 把「报名时间：3月18日…」这类行拆成浅色标签 + 正文（与 Canvas 导出口径一致） */
export function splitLeadLabel(line: string): { label: string; text: string } | null {
  const m = /^([^：:]{1,5})[：:]\s*(.+)$/.exec(String(line ?? '').trim())
  if (!m) return null
  const label = m[1].trim()
  const text = m[2].trim()
  return label && text ? { label, text } : null
}

/**
 * 单张 3:4 小红书图集卡片（纯 CSS 设计层，尺寸全部用容器查询单位 cqw，随容器宽度等比缩放）。
 *
 * - layout='knowledge'（默认）：米白底 + 白色圆角卡片分区 + 浅色标签块 + 浅色小贴士框 +
 *   黑色大标题 + 重点词高亮 + 简约线性扁平图标 + 模块化排版（课程干货 / 知识笔记风，无复杂装饰）；
 *   有配图时图片放入顶部圆角图框，纸面仍保持米白低饱和；
 * - 其余旧版式（editorial / magazine / minimal / notebook / data）：保留原有排版，有配图时图片铺底 + 渐变压暗。
 */
export default function XhsCardView({ card, index, total, className = '' }: Props) {
  const pal = paletteMeta(card.palette)
  const scene = sceneMeta(card.scene)
  const hasImage = Boolean(card.imageUrl)
  const notebook = card.layout === 'notebook'
  const knowledge = card.layout === 'knowledge'
  const cover = card.kind === 'cover'
  const titleLen = card.title.replace(/\s+/g, '').length

  const ink = notebook ? '#2B1B14' : hasImage ? '#FFFFFF' : pal.ink
  const sub = notebook ? 'rgba(43,27,20,0.62)' : hasImage ? 'rgba(255,255,255,0.84)' : pal.sub
  const accent = pal.accent
  const ruleColor = hasImage ? 'rgba(255,255,255,0.24)' : notebook ? 'rgba(43,27,20,0.22)' : 'rgba(0,0,0,0.14)'
  const textShadow = hasImage ? '0 1px 12px rgba(0,0,0,0.35)' : 'none'

  const factor = titleLen > 16 ? 0.6 : titleLen > 12 ? 0.7 : titleLen > 9 ? 0.82 : titleLen > 6 ? 0.92 : 1
  const baseTitle =
    card.layout === 'magazine' ? (cover ? 11.4 : 8.8) : card.layout === 'editorial' ? (cover ? 9.8 : 7.8) : card.layout === 'minimal' ? 8.4 : card.layout === 'notebook' ? 8.6 : 8.2
  const titleSize = Math.max(5.2, baseTitle * factor)
  const lineSize = cover ? 3.5 : 3.75
  const lineMax = cover ? 2 : card.layout === 'magazine' ? 2 : 4
  const lines = card.lines.filter((l) => l.trim()).slice(0, lineMax)

  const shell: CSSProperties = { containerType: 'inline-size', aspectRatio: '3 / 4' } as CSSProperties
  const pagePad = '6.6cqw 7cqw 5.6cqw'

  /* ---------------- 知识卡（knowledge）变量：暖米白杂志式知识笔记风 ---------------- */
  const kTitleLen = card.title.replace(/\s+/g, '').length
  const kFactor = kTitleLen > 16 ? 0.6 : kTitleLen > 12 ? 0.72 : kTitleLen > 9 ? 0.84 : kTitleLen > 6 ? 0.94 : 1
  const kCoverCard = card.kind === 'cover'
  const kClosingCard = card.kind === 'scene'
  const kBase = kCoverCard ? (hasImage ? 8.4 : 10.2) : kClosingCard ? 6.6 : hasImage ? 5.9 : 8.2
  const kTitleSize = Math.max(4.2, kBase * kFactor)
  const kLines = card.lines.filter((l) => l.trim()).slice(0, kCoverCard ? 2 : 4)
  const kModuleKey = card.module ?? (kCoverCard ? 'cover' : 'points')
  const kModuleMeta = XHS_MODULES[kModuleKey] ?? XHS_MODULES.points
  const kIcon: XhsModuleIcon = card.moduleIcon ?? kModuleMeta.icon
  const kModuleLabel = card.moduleLabel ?? kModuleMeta.label
  const kNumbered = Boolean(card.numbered ?? kModuleMeta.numbered) && !kCoverCard && !kClosingCard
  const kHighlights = card.highlights ?? []
  const kInk = pal.ink
  const kText = 'rgba(43,32,24,0.88)'
  const kSub = 'rgba(43,32,24,0.56)'
  const kHair = 'rgba(92,64,36,0.12)'
  const kAccent = pal.accent
  const kAccentInk = pal.accentInk ?? pal.accent
  const kSoft = pal.accentSoft
  const kCardShadow = '0 1.2cqw 3.6cqw rgba(92,64,36,0.10)'
  const kHl = { color: kAccentInk, bg: 'transparent' }
  const kCoverSub = kCoverCard ? kLines[0] ?? '' : ''
  const kCoverMeta = kCoverCard ? kLines[1] ?? '' : ''

  const kChip = (label: string, icon: XhsModuleIcon) => (
    <div
      style={{
        display: 'inline-flex',
        alignSelf: 'flex-start',
        alignItems: 'center',
        gap: '1cqw',
        padding: '0.75cqw 2.1cqw',
        borderRadius: '1.2cqw',
        background: kSoft,
        color: kAccentInk,
        fontSize: '2.45cqw',
        fontWeight: 800,
        letterSpacing: '0.04em',
        lineHeight: 1.3,
        flex: 'none',
      }}
    >
      <LineIcon name={icon} width={2.9} color={kAccentInk} />
      <span style={{ whiteSpace: 'nowrap' }}>{label}</span>
    </div>
  )

  const kTitle = (size: number) => (
    <h3
      style={{
        margin: 0,
        fontFamily: SANS,
        fontWeight: 900,
        fontSize: `${size}cqw`,
        lineHeight: 1.16,
        color: kInk,
        letterSpacing: '-0.01em',
        whiteSpace: 'pre-line',
        wordBreak: 'break-word',
      }}
    >
      {renderHighlighted(card.title, kHighlights, kHl, false)}
    </h3>
  )

  const kImgBox = (widthCqw: number, heightCqw: number) => (
    <div
      style={{
        flex: 'none',
        width: `${widthCqw}cqw`,
        height: `${heightCqw}cqw`,
        borderRadius: '2.6cqw',
        overflow: 'hidden',
        border: `1px solid ${kHair}`,
        boxShadow: kCardShadow,
        background: kSoft,
      }}
    >
      <img
        src={card.imageUrl}
        alt=""
        draggable={false}
        style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 34%', display: 'block' }}
      />
    </div>
  )

  const topBar = (compact = false) => (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '2cqw',
        fontSize: '2.5cqw',
        letterSpacing: '0.12em',
        fontWeight: 600,
        color: sub,
        flex: 'none',
      }}
    >
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '1.4cqw', whiteSpace: 'nowrap', overflow: 'hidden' }}>
        {!compact ? <span style={{ width: '1.9cqw', height: '1.9cqw', borderRadius: '0.5cqw', background: accent, flex: 'none' }} /> : null}
        {compact ? `NO.${String(index + 1).padStart(2, '0')} — ${CARD_KIND_LABEL[card.kind]}` : XHS_KICKER}
      </span>
      <span
        style={{
          flex: 'none',
          padding: '0.7cqw 2.1cqw',
          borderRadius: '99cqw',
          fontSize: '2.3cqw',
          fontWeight: 700,
          letterSpacing: '0.04em',
          color: hasImage ? '#FFFFFF' : notebook ? '#2B1B14' : accent,
          background: hasImage ? 'rgba(255,255,255,0.16)' : notebook ? 'rgba(43,27,20,0.08)' : pal.accentSoft,
          border: hasImage ? '0.2cqw solid rgba(255,255,255,0.28)' : 'none',
        }}
      >
        {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
      </span>
    </div>
  )

  const footer = (hideBorder = false) => (
    <div
      style={{
        flex: 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        fontSize: '2.35cqw',
        letterSpacing: '0.08em',
        color: sub,
        paddingTop: '2.4cqw',
        marginTop: '2.8cqw',
        borderTop: hideBorder ? 'none' : `1px ${notebook ? 'dashed' : 'solid'} ${ruleColor}`,
      }}
    >
      <span>银行人考证成长</span>
      <span>{cover ? '滑动查看 →' : '收藏 · 转给需要的同事'}</span>
    </div>
  )

  const lineRows = (opts: { dotted?: boolean; numbered?: boolean; narrow?: boolean } = {}) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: opts.numbered ? '1.9cqw' : '1.6cqw' }}>
      {lines.map((line, i) => (
        <div key={i} style={{ display: 'flex', gap: '1.6cqw', alignItems: 'flex-start' }}>
          {opts.numbered ? (
            <span
              style={{
                flex: 'none',
                marginTop: '0.45cqw',
                width: '3.9cqw',
                height: '3.9cqw',
                borderRadius: '0.8cqw',
                background: accent,
                color: '#FFFFFF',
                fontSize: '2.5cqw',
                fontWeight: 800,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                lineHeight: 1,
              }}
            >
              {i + 1}
            </span>
          ) : opts.dotted ? (
            <span style={{ flex: 'none', width: '1.3cqw', height: '1.3cqw', borderRadius: '99cqw', background: accent, marginTop: '1.7cqw' }} />
          ) : (
            <span style={{ flex: 'none', color: accent, fontSize: `${lineSize}cqw`, lineHeight: 1.58, fontWeight: 800 }}>·</span>
          )}
          <span
            style={{
              fontSize: `${lineSize}cqw`,
              lineHeight: 1.58,
              color: ink,
              opacity: 0.92,
              textShadow,
              letterSpacing: opts.dotted ? '0.03em' : '0.01em',
            }}
          >
            {line}
          </span>
        </div>
      ))}
    </div>
  )

  const titleStyle = (font: string, weight: number, size: number, lh: number, extra: CSSProperties = {}): CSSProperties => ({
    margin: 0,
    fontFamily: font,
    fontWeight: weight,
    fontSize: `${size}cqw`,
    lineHeight: lh,
    color: ink,
    whiteSpace: 'pre-line',
    textShadow,
    wordBreak: 'break-word',
    ...extra,
  })

  /* ---------------- 知识卡主体（暖米白纸面 · 白色圆角卡片分区 · 黑色大标题 + 重点词高亮 · 模块化排版） ---------------- */
  const knowledgeTopBar = (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '2cqw', flex: 'none' }}>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '1.4cqw', fontSize: '2.3cqw', fontWeight: 700, letterSpacing: '0.08em', color: kSub, whiteSpace: 'nowrap' }}>
        <span style={{ width: '1.8cqw', height: '1.8cqw', borderRadius: '0.6cqw', background: kAccent, flex: 'none' }} />
        {XHS_KICKER}
      </span>
      <span style={{ flex: 'none', padding: '0.7cqw 2.1cqw', borderRadius: '99cqw', background: kSoft, color: kAccentInk, fontSize: '2.2cqw', fontWeight: 800, letterSpacing: '0.04em' }}>
        {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
      </span>
    </div>
  )

  const knowledgeFooter = (
    <div style={{ flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '2.2cqw', letterSpacing: '0.06em', color: kSub, paddingTop: '2cqw', marginTop: '1.8cqw', borderTop: `1px solid ${kHair}` }}>
      <span>银行人考证成长</span>
      <span>{kCoverCard ? '滑动查看 →' : '收藏 · 转给需要的同事'}</span>
    </div>
  )

  const knowledgeTip = card.tip ? (
    <div style={{ flex: 'none', marginTop: '2cqw', display: 'flex', alignItems: 'flex-start', gap: '1.5cqw', background: kSoft, border: `1px solid ${kAccent}22`, borderRadius: '2.2cqw', padding: '1.8cqw 2.3cqw' }}>
      <span style={{ marginTop: '0.1cqw', display: 'inline-flex' }}>
        <LineIcon name="tip" width={3.1} color={kAccentInk} />
      </span>
      <div style={{ fontSize: '2.55cqw', lineHeight: 1.5, color: kText }}>
        <span style={{ fontWeight: 800, color: kAccentInk, marginRight: '1cqw' }}>小贴士</span>
        <span>{card.tip}</span>
      </div>
    </div>
  ) : null

  const knowledgeBody = (
    <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', height: '100%', padding: '5.2cqw 5.6cqw 4.4cqw', color: kInk }}>
      {knowledgeTopBar}

      {kCoverCard ? (
        <>
          {/* 封面：黑色大标题 + 右侧配图 + 深红副标题 + 浅色胶囊标签 + 白色导读卡 */}
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '2.8cqw', marginTop: '3.2cqw', flex: 'none' }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              {kChip(kModuleLabel, kIcon)}
              <div style={{ display: 'flex', alignItems: 'stretch', gap: '1.6cqw', marginTop: '1.9cqw' }}>
                <span style={{ flex: 'none', width: '0.85cqw', borderRadius: '99cqw', background: kAccent, marginTop: '0.7cqw', marginBottom: '0.9cqw' }} />
                {kTitle(kTitleSize)}
              </div>
            </div>
            {hasImage ? kImgBox(29, 26) : null}
          </div>
          {kCoverSub ? (
            <div style={{ flex: 'none', marginTop: '2.1cqw', fontFamily: SANS, fontWeight: 800, fontSize: '3.85cqw', lineHeight: 1.42, color: kAccentInk, letterSpacing: '0.005em' }}>
              {renderHighlighted(kCoverSub, kHighlights, kHl, false)}
            </div>
          ) : null}
          {kCoverMeta ? (
            <div style={{ flex: 'none', alignSelf: 'flex-start', marginTop: '1.9cqw', display: 'inline-flex', alignItems: 'center', gap: '1.2cqw', padding: '0.95cqw 2.4cqw', borderRadius: '99cqw', background: kSoft, color: kAccentInk, fontSize: '2.55cqw', fontWeight: 700, letterSpacing: '0.02em' }}>
              <span style={{ width: '1.1cqw', height: '1.1cqw', borderRadius: '99cqw', background: kAccent, flex: 'none' }} />
              <span>{kCoverMeta}</span>
            </div>
          ) : null}
          <div style={{ flex: 1, minHeight: 0, marginTop: '2.8cqw', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <div style={{ background: '#FFFFFF', borderRadius: '3.4cqw', border: `1px solid ${kHair}`, boxShadow: kCardShadow, padding: '4.4cqw 3.6cqw' }}>
              {card.tip ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2.2cqw' }}>
                  <div style={{ display: 'inline-flex', alignSelf: 'flex-start', alignItems: 'center', gap: '1cqw', padding: '0.7cqw 2cqw', borderRadius: '99cqw', background: kSoft, color: kAccentInk, fontSize: '2.5cqw', fontWeight: 800, letterSpacing: '0.04em' }}>
                    <LineIcon name="tip" width={3} color={kAccentInk} />
                    小贴士
                  </div>
                  <div style={{ fontFamily: SANS, fontSize: '3.9cqw', lineHeight: 1.58, fontWeight: 700, color: kInk }}>{card.tip}</div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.6cqw' }}>
                  <span style={{ fontSize: '2.6cqw', fontWeight: 800, letterSpacing: '0.1em', color: kSub }}>本期知识导览</span>
                  <span style={{ fontSize: '3.6cqw', fontWeight: 900, color: kAccentInk }}>划到下一页，查看完整知识模块 →</span>
                </div>
              )}
            </div>
          </div>
        </>
      ) : kClosingCard ? (
        <>
          {/* 收尾金句卡：白色圆角卡片 + 左侧图标块 + 黑色大标题与深红金句（整体垂直居中） */}
          <div style={{ flex: 1, minHeight: 0, marginTop: '2.6cqw', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <div style={{ background: '#FFFFFF', borderRadius: '3.4cqw', border: `1px solid ${kHair}`, boxShadow: kCardShadow, padding: '4.8cqw 3.8cqw', display: 'flex', alignItems: 'center', gap: '3cqw' }}>
              <div style={{ flex: 'none', width: '17cqw', height: '17cqw', borderRadius: '3cqw', background: kSoft, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {hasImage ? (
                  <img src={card.imageUrl} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                ) : (
                  <LineIcon name={kIcon} width={8.4} color={kAccentInk} />
                )}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '2.45cqw', fontWeight: 800, letterSpacing: '0.12em', color: kAccentInk, marginBottom: '1.4cqw' }}>{kModuleLabel}</div>
                {kTitle(kTitleSize)}
                {kLines.map((line, i) => (
                  <div key={i} style={{ marginTop: i === 0 ? '1.6cqw' : '1.1cqw', fontFamily: SANS, fontSize: i === 0 ? '4.4cqw' : '3.5cqw', lineHeight: 1.4, fontWeight: i === 0 ? 900 : 700, color: kAccentInk }}>
                    {renderHighlighted(line, kHighlights, kHl, false)}
                  </div>
                ))}
              </div>
            </div>
            {knowledgeTip}
          </div>
        </>
      ) : (
        <>
          {/* 模块卡：浅色标签块 + 黑色大标题（可带右侧配图） + 白色圆角卡片分区 + 浅色小贴士框 */}
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '2.6cqw', marginTop: '2.9cqw', flex: 'none' }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              {kChip(kModuleLabel, kIcon)}
              <div style={{ display: 'flex', alignItems: 'stretch', gap: '1.5cqw', marginTop: '1.7cqw' }}>
                <span style={{ flex: 'none', width: '0.85cqw', borderRadius: '99cqw', background: kAccent, marginTop: '0.65cqw', marginBottom: '0.85cqw' }} />
                {kTitle(kTitleSize)}
              </div>
            </div>
            {hasImage ? kImgBox(26, 22) : null}
          </div>

          {/* 白色圆角卡片分区：要点行（浅色标签/编号/勾选 + 深红重点词高亮），卡片按内容自适应并在余下空间垂直居中 */}
          <div style={{ flex: 1, minHeight: 0, marginTop: '2.6cqw', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            {kLines.length ? (
              <div style={{ background: '#FFFFFF', borderRadius: '3.4cqw', padding: '3.1cqw 3.1cqw', border: `1px solid ${kHair}`, boxShadow: kCardShadow, display: 'flex', flexDirection: 'column', gap: kLines.length > 3 ? '2.2cqw' : '2.7cqw' }}>
                {kLines.map((line, i) => {
                  const pair = kNumbered ? null : splitLeadLabel(line)
                  const body = pair ? pair.text : line
                  const bodySize = kLines.length > 3 || Array.from(body).length > 20 ? 3.12 : 3.32
                  return (
                    <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '1.8cqw' }}>
                      {kNumbered ? (
                        <span style={{ flex: 'none', marginTop: '0.35cqw', width: '4.4cqw', height: '4.4cqw', borderRadius: '99cqw', background: kSoft, color: kAccentInk, fontSize: '2.5cqw', fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', lineHeight: 1 }}>
                          {i + 1}
                        </span>
                      ) : pair ? (
                        <span style={{ flex: 'none', marginTop: '0.35cqw', display: 'inline-flex', alignItems: 'center', padding: '0.5cqw 1.5cqw', borderRadius: '1cqw', background: kSoft, color: kAccentInk, fontSize: '2.55cqw', fontWeight: 800, lineHeight: 1.35, whiteSpace: 'nowrap' }}>
                          {pair.label}
                        </span>
                      ) : (
                        <span style={{ flex: 'none', marginTop: '0.45cqw', width: '3.4cqw', height: '3.4cqw', borderRadius: '1cqw', background: kSoft, color: kAccentInk, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                          <LineIcon name="check" width={2.2} color={kAccentInk} />
                        </span>
                      )}
                      <span style={{ flex: 1, minWidth: 0, fontSize: `${bodySize}cqw`, lineHeight: 1.6, fontWeight: 500, color: kText, letterSpacing: '0.005em', wordBreak: 'break-word' }}>
                        {renderHighlighted(body, kHighlights, kHl, false)}
                      </span>
                    </div>
                  )
                })}
              </div>
            ) : null}
          </div>

          {knowledgeTip}
        </>
      )}

      {knowledgeFooter}
    </div>
  )

  let body: ReactNode
  if (knowledge) {
    body = knowledgeBody
  } else if (card.layout === 'magazine') {
    body = (
      <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', height: '100%', padding: pagePad, color: ink }}>
        {topBar()}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', paddingBottom: '2cqw' }}>
          <span
            style={{
              alignSelf: 'flex-start',
              padding: '0.9cqw 2.6cqw',
              borderRadius: '1cqw',
              background: accent,
              color: '#FFFFFF',
              fontSize: '2.75cqw',
              fontWeight: 800,
              letterSpacing: '0.16em',
              marginBottom: '3cqw',
            }}
          >
            {cover ? '本期封面' : `${CARD_KIND_LABEL[card.kind]} · ${String(index + 1).padStart(2, '0')}`}
          </span>
          <h3 style={titleStyle(SANS, 900, titleSize, 1.18, { letterSpacing: '-0.01em' })}>{card.title}</h3>
          <div style={{ marginTop: '3.6cqw', width: '100%', height: '0.35cqw', background: hasImage ? 'rgba(255,255,255,0.4)' : pal.accentSoft }} />
          <div style={{ marginTop: '3.2cqw' }}>{lineRows()}</div>
        </div>
        {footer()}
      </div>
    )
  } else if (card.layout === 'minimal') {
    body = (
      <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', height: '100%', padding: '7.4cqw 8cqw 6.4cqw', color: ink }}>
        {topBar(true)}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ height: '0.25cqw', width: '100%', background: ruleColor, marginBottom: '5cqw' }} />
          <h3 style={titleStyle(SERIF, 700, titleSize, 1.44, { letterSpacing: '0.05em' })}>{card.title}</h3>
          <div style={{ height: '0.3cqw', width: '34%', background: accent, margin: '4.4cqw 0 4.2cqw' }} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.9cqw' }}>
            {lines.map((l, i) => (
              <p key={i} style={{ margin: 0, fontSize: `${lineSize}cqw`, lineHeight: 1.62, color: ink, opacity: 0.82, letterSpacing: '0.04em', textShadow }}>
                {l}
              </p>
            ))}
          </div>
        </div>
        {footer(true)}
      </div>
    )
  } else if (card.layout === 'notebook') {
    body = (
      <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', height: '100%', padding: '8.4cqw 8cqw 6cqw', color: ink }}>
        <div style={{ position: 'absolute', inset: '3.6cqw', border: '0.34cqw dashed rgba(43,27,20,0.26)', borderRadius: '2.6cqw', pointerEvents: 'none' }} />
        <div
          style={{
            position: 'absolute',
            top: '2cqw',
            left: '50%',
            width: '21cqw',
            height: '4.6cqw',
            marginLeft: '-10.5cqw',
            background: 'rgba(214,170,98,0.62)',
            borderRadius: '0.6cqw',
            transform: 'rotate(-2.5deg)',
            boxShadow: '0 0.4cqw 1cqw rgba(0,0,0,0.08)',
          }}
        />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '2.5cqw', letterSpacing: '0.1em', fontWeight: 600, color: sub, flex: 'none' }}>
          <span>{XHS_KICKER}</span>
          <span style={{ fontWeight: 700 }}>
            0{index + 1} / {String(total).padStart(2, '0')}
          </span>
        </div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <h3 style={titleStyle(SANS, 800, titleSize, 1.42, { letterSpacing: '0.01em' })}>
            <span style={{ background: `linear-gradient(transparent 64%, ${accent}66 64%)`, padding: '0 0.6cqw' }}>{card.title}</span>
          </h3>
          <div style={{ height: '1.05cqw', width: '15cqw', background: accent, borderRadius: '1cqw', margin: '3.4cqw 0 3.2cqw', opacity: 0.85 }} />
          {lineRows({ dotted: true })}
        </div>
        {footer()}
      </div>
    )
  } else if (card.layout === 'data') {
    body = (
      <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', height: '100%', padding: pagePad, color: ink }}>
        <span
          aria-hidden
          style={{
            position: 'absolute',
            right: '4.6cqw',
            top: '10cqw',
            fontSize: '25cqw',
            fontWeight: 900,
            lineHeight: 1,
            letterSpacing: '-0.04em',
            color: accent,
            opacity: hasImage ? 0.9 : 0.24,
            fontFamily: SANS,
            textShadow: hasImage ? '0 2px 20px rgba(0,0,0,0.45)' : 'none',
          }}
        >
          {String(index + 1).padStart(2, '0')}
        </span>
        {topBar()}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', position: 'relative' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '1.4cqw', fontSize: '2.8cqw', fontWeight: 700, letterSpacing: '0.14em', color: accent, marginBottom: '2.4cqw' }}>
            KEY POINTS · {CARD_KIND_LABEL[card.kind]}
          </span>
          <h3 style={titleStyle(SANS, 800, titleSize, 1.3, { letterSpacing: '0.01em' })}>{card.title}</h3>
          <div style={{ width: '9cqw', height: '1.2cqw', borderRadius: '1cqw', background: accent, margin: '3.2cqw 0 3.4cqw' }} />
          {lineRows({ numbered: true })}
        </div>
        {footer()}
      </div>
    )
  } else {
    // editorial（旧版：杂志刊头）
    body = (
      <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', height: '100%', padding: pagePad, color: ink }}>
        {topBar()}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', paddingBottom: '1cqw' }}>
          {cover ? (
            <span style={{ fontSize: '2.7cqw', fontWeight: 700, letterSpacing: '0.3em', color: accent, marginBottom: '2.4cqw' }}>
              KNOWLEDGE · 知识笔记
            </span>
          ) : null}
          <h3 style={titleStyle(SERIF, 900, titleSize, 1.26, { letterSpacing: '0.01em' })}>{card.title}</h3>
          <div style={{ width: '12.5cqw', height: '1.35cqw', borderRadius: '1cqw', background: accent, margin: '3.4cqw 0 3.2cqw' }} />
          {lineRows()}
        </div>
        {footer()}
      </div>
    )
  }

  return (
    <div className={`relative overflow-hidden rounded-[14px] ${className}`} style={shell}>
      {/* 底层：知识卡固定米白低饱和纸面；旧版式保持 配图铺底 或 纸面设计 */}
      {knowledge ? (
        <>
          <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(165deg, ${pal.paperFrom} 0%, ${pal.paperTo} 100%)` }} />
          <div style={{ position: 'absolute', right: '-18cqw', top: '-16cqw', width: '52cqw', height: '52cqw', borderRadius: '99cqw', background: `radial-gradient(circle, ${pal.glow} 0%, transparent 70%)`, opacity: 0.5 }} />
        </>
      ) : hasImage ? (
        <>
          <img src={card.imageUrl} alt="" draggable={false} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
          <div style={{ position: 'absolute', inset: 0, background: pal.scrim }} />
        </>
      ) : (
        <>
          <div style={{ position: 'absolute', inset: 0, background: notebook ? NOTEBOOK_PAPER : `linear-gradient(158deg, ${pal.paperFrom} 0%, ${pal.paperTo} 100%)` }} />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backgroundImage: notebook
                ? 'radial-gradient(circle, rgba(43,27,20,0.10) 0.28cqw, transparent 0.3cqw)'
                : `radial-gradient(circle, ${hasImage ? '#fff' : pal.ink} 0.26cqw, transparent 0.28cqw)`,
              backgroundSize: '3.4cqw 3.4cqw',
              opacity: notebook ? 0.5 : 0.10,
            }}
          />
          <div style={{ position: 'absolute', right: '-12cqw', top: '-10cqw', width: '58cqw', height: '58cqw', borderRadius: '99cqw', background: `radial-gradient(circle, ${pal.glow} 0%, transparent 68%)`, opacity: notebook ? 0.55 : 0.9 }} />
          <div
            aria-hidden
            style={{
              position: 'absolute',
              right: '2cqw',
              bottom: '10cqw',
              fontSize: '42cqw',
              lineHeight: 1,
              opacity: notebook ? 0.12 : 0.16,
              filter: 'grayscale(0.2)',
            }}
          >
            {scene.glyph}
          </div>
        </>
      )}
      {body}
    </div>
  )
}
