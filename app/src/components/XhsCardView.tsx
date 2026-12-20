import type { CSSProperties, ReactNode } from 'react'
import type { XhsCardPlan } from '../types'
import { CARD_KIND_LABEL, paletteMeta, sceneMeta, XHS_KICKER } from '../lib/xhsDesign'

interface Props {
  card: XhsCardPlan
  index: number
  total: number
  className?: string
}

const SANS = "'Noto Sans SC','PingFang SC','Microsoft YaHei',sans-serif"
const SERIF = "'Noto Serif SC','Songti SC','SimSun',serif"
const NOTEBOOK_PAPER = 'linear-gradient(170deg,#FDF9F0 0%,#F7EEDD 100%)'

/**
 * 单张 3:4 小红书图集卡片（纯 CSS 设计层，尺寸全部用容器查询单位 cqw，随容器宽度等比缩放）。
 * 有配图（AI 生成或手填 URL）时：图片铺底 + 渐变压暗 + 文字排版；
 * 无配图时：配色纸面 + 场景水印 + 文字排版。
 */
export default function XhsCardView({ card, index, total, className = '' }: Props) {
  const pal = paletteMeta(card.palette)
  const scene = sceneMeta(card.scene)
  const hasImage = Boolean(card.imageUrl)
  const notebook = card.layout === 'notebook'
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
                color: pal.paperFrom,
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

  let body: ReactNode
  if (card.layout === 'magazine') {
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
              color: pal.paperFrom,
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
    // editorial（默认：杂志刊头）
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
      {/* 底层：配图 或 纸面设计 */}
      {hasImage ? (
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
