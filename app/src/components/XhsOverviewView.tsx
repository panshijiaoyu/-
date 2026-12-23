import type { CSSProperties } from 'react'
import { LineIcon, renderHighlighted, splitLeadLabel } from './XhsCardView'
import { paletteMeta } from '../lib/xhsDesign'
import { computeOverviewMetrics, type OverviewModel } from '../lib/xhsOverview'

const SANS = "'Noto Sans SC','PingFang SC','Microsoft YaHei',sans-serif"

/**
 * 小红书「总图」：3:4（1080×1440）信息全览图，参考暖米白杂志式知识笔记风。
 * 自动汇总当前图集：封面大标题 + 深红副标题 + 浅色胶囊 + 全部模块白色圆角卡片（标签块 + 标题 + 全部要点）
 * + 收尾金句白卡 + 页脚；按内容量自动缩放字号/间距，保证一页装下全部信息。
 * 与 xhsExport.renderOverviewCanvas（Canvas 1080×1440 导出）同口径。
 */
export default function XhsOverviewView({ model, className = '' }: { model: OverviewModel; className?: string }) {
  const pal = paletteMeta(model.palette)
  const m = computeOverviewMetrics(model)
  const ink = pal.ink
  const text = 'rgba(43,32,24,0.88)'
  const sub = 'rgba(43,32,24,0.56)'
  const hair = 'rgba(92,64,36,0.12)'
  const accent = pal.accent
  const accentInk = pal.accentInk ?? pal.accent
  const soft = pal.accentSoft
  const cardShadow = '0 0.9cqw 2.6cqw rgba(92,64,36,0.10)'
  const hl = { color: accentInk, bg: 'transparent' }
  const hasImage = Boolean(model.imageUrl)
  const chipSize = Math.max(1.75, m.chipCqw)
  const badgeSize = Math.max(1.55, m.chipCqw * 0.92)
  const dot = Math.max(0.55, badgeSize * 0.36)

  const shell: CSSProperties = { containerType: 'inline-size', aspectRatio: '3 / 4' } as CSSProperties

  return (
    <div className={`relative overflow-hidden rounded-[14px] ${className}`} style={shell}>
      {/* 底层：暖米白低饱和纸面 + 一处暖色柔光晕（无复杂装饰） */}
      <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(165deg, ${pal.paperFrom} 0%, ${pal.paperTo} 100%)` }} />
      <div
        style={{
          position: 'absolute',
          right: '-18cqw',
          top: '-16cqw',
          width: '52cqw',
          height: '52cqw',
          borderRadius: '99cqw',
          background: `radial-gradient(circle, ${pal.glow} 0%, transparent 70%)`,
          opacity: 0.5,
        }}
      />

      <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', height: '100%', padding: '4.8cqw 5.4cqw 4.2cqw', color: ink }}>
        {/* 头部：黑色大标题 + 深红副标题 + 浅色胶囊标签 + 右上角配图 */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '2.4cqw', flex: 'none' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'stretch', gap: '1.1cqw' }}>
              <span style={{ flex: 'none', width: '0.65cqw', borderRadius: '99cqw', background: accent, marginTop: '0.55cqw', marginBottom: '0.55cqw' }} />
              <h3
                style={{
                  margin: 0,
                  fontFamily: SANS,
                  fontWeight: 900,
                  fontSize: `${m.titleCqw}cqw`,
                  lineHeight: 1.16,
                  color: ink,
                  letterSpacing: '-0.01em',
                  whiteSpace: 'pre-line',
                  wordBreak: 'break-word',
                }}
              >
                {renderHighlighted(model.title, [], hl, false)}
              </h3>
            </div>
            {model.subtitle ? (
              <div style={{ marginTop: '1.05cqw', fontFamily: SANS, fontWeight: 800, fontSize: `${m.subCqw}cqw`, lineHeight: 1.42, color: accentInk, letterSpacing: '0.005em' }}>
                {renderHighlighted(model.subtitle, [], hl, false)}
              </div>
            ) : null}
            {model.meta ? (
              <div
                style={{
                  alignSelf: 'flex-start',
                  marginTop: '1.05cqw',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.8cqw',
                  padding: `${0.5 * m.scale}cqw ${1.7 * m.scale}cqw`,
                  borderRadius: '99cqw',
                  background: soft,
                  color: accentInk,
                  fontSize: `${m.metaCqw}cqw`,
                  fontWeight: 700,
                  letterSpacing: '0.02em',
                  lineHeight: 1.35,
                }}
              >
                <span style={{ width: '0.8cqw', height: '0.8cqw', borderRadius: '99cqw', background: accent, flex: 'none' }} />
                <span>{model.meta}</span>
              </div>
            ) : null}
          </div>
          {hasImage ? (
            <div style={{ flex: 'none', width: '27cqw', height: '23cqw', borderRadius: '2.4cqw', overflow: 'hidden', border: `1px solid ${hair}`, boxShadow: cardShadow, background: soft }}>
              <img src={model.imageUrl} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 34%', display: 'block' }} />
            </div>
          ) : null}
        </div>

        {/* 全部模块：白色圆角卡片，每张卡含浅色标签块 + 黑色标题 + 全部要点（深红重点词高亮） */}
        <div style={{ flex: 1, minHeight: 0, marginTop: '1.9cqw', display: 'flex', flexDirection: 'column', gap: `${m.cardGapCqw}cqw` }}>
          {model.modules.map((mod, mi) => (
            <div
              key={mi}
              style={{
                flex: 'none',
                background: '#FFFFFF',
                borderRadius: '2.7cqw',
                border: `1px solid ${hair}`,
                boxShadow: cardShadow,
                padding: `${m.cardPadYCqw}cqw ${m.cardPadXCqw}cqw`,
                display: 'flex',
                flexDirection: 'column',
                gap: `${Math.max(0.45, 0.78 * m.scale)}cqw`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.9cqw', minWidth: 0 }}>
                <span
                  style={{
                    flex: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.45cqw',
                    padding: `${0.3 * m.scale}cqw ${1.05 * m.scale}cqw`,
                    borderRadius: '0.85cqw',
                    background: soft,
                    color: accentInk,
                    fontSize: `${chipSize}cqw`,
                    fontWeight: 800,
                    letterSpacing: '0.03em',
                    lineHeight: 1.3,
                  }}
                >
                  <LineIcon name={mod.icon} width={chipSize * 1.02} color={accentInk} />
                  <span>{mod.label}</span>
                </span>
                <span style={{ flex: 'none', width: '0.42cqw', alignSelf: 'stretch', background: accent, borderRadius: '99cqw', margin: '0.22cqw 0' }} />
                <span
                  style={{
                    flex: 1,
                    minWidth: 0,
                    fontFamily: SANS,
                    fontWeight: 900,
                    fontSize: `${m.modTitleCqw}cqw`,
                    lineHeight: 1.24,
                    color: ink,
                    letterSpacing: '-0.005em',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {mod.title}
                </span>
              </div>

              {mod.lines.length ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: `${m.rowGapCqw}cqw` }}>
                  {mod.lines.map((line, li) => {
                    const pair = mod.numbered ? null : splitLeadLabel(line)
                    const body = pair ? pair.text : line
                    return (
                      <div key={li} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.9cqw' }}>
                        {mod.numbered ? (
                          <span
                            style={{
                              flex: 'none',
                              marginTop: '0.12cqw',
                              width: `${badgeSize * 1.28}cqw`,
                              height: `${badgeSize * 1.28}cqw`,
                              borderRadius: '99cqw',
                              background: soft,
                              color: accentInk,
                              fontSize: `${badgeSize}cqw`,
                              fontWeight: 800,
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              lineHeight: 1,
                            }}
                          >
                            {li + 1}
                          </span>
                        ) : pair ? (
                          <span
                            style={{
                              flex: 'none',
                              marginTop: '0.1cqw',
                              display: 'inline-flex',
                              alignItems: 'center',
                              padding: `${0.12 * m.scale}cqw ${0.8 * m.scale}cqw`,
                              borderRadius: '0.65cqw',
                              background: soft,
                              color: accentInk,
                              fontSize: `${badgeSize}cqw`,
                              fontWeight: 800,
                              lineHeight: 1.35,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {pair.label}
                          </span>
                        ) : (
                          <span style={{ flex: 'none', width: `${dot}cqw`, height: `${dot}cqw`, borderRadius: '99cqw', background: accent, marginTop: `${badgeSize * 0.7}cqw` }} />
                        )}
                        <span style={{ flex: 1, minWidth: 0, fontSize: `${m.bodyCqw}cqw`, lineHeight: m.lineHeight, color: text, fontWeight: 500, letterSpacing: '0.002em', wordBreak: 'break-word' }}>
                          {renderHighlighted(body, mod.highlights, hl, false)}
                        </span>
                      </div>
                    )
                  })}
                </div>
              ) : null}
            </div>
          ))}
        </div>

        {/* 收尾金句卡：白色圆角卡片 + 图标块 + 黑色标题 + 深红金句 */}
        {model.closing ? (
          <div
            style={{
              flex: 'none',
              marginTop: `${m.cardGapCqw}cqw`,
              background: '#FFFFFF',
              borderRadius: '2.7cqw',
              border: `1px solid ${hair}`,
              boxShadow: cardShadow,
              padding: `${m.closingPadYCqw}cqw ${Math.max(1.8, m.cardPadXCqw)}cqw`,
              display: 'flex',
              alignItems: 'center',
              gap: '1.6cqw',
            }}
          >
            <div
              style={{
                flex: 'none',
                width: `${m.closingIconCqw}cqw`,
                height: `${m.closingIconCqw}cqw`,
                borderRadius: '1.8cqw',
                background: soft,
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <LineIcon name={model.closing.icon} width={m.closingIconCqw * 0.5} color={accentInk} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: `${m.closingTitleCqw}cqw`, lineHeight: 1.22, color: ink, letterSpacing: '-0.005em' }}>
                {model.closing.title}
              </div>
              {model.closing.lines.map((line, i) => (
                <div
                  key={i}
                  style={{
                    marginTop: i === 0 ? '0.55cqw' : '0.32cqw',
                    fontFamily: SANS,
                    fontWeight: i === 0 ? 900 : 700,
                    fontSize: `${i === 0 ? m.closingLine1Cqw : m.closingLine2Cqw}cqw`,
                    lineHeight: 1.32,
                    color: accentInk,
                  }}
                >
                  {renderHighlighted(line, [], hl, false)}
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {/* 页脚 */}
        <div
          style={{
            flex: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '1.9cqw',
            letterSpacing: '0.06em',
            color: sub,
            paddingTop: '1.15cqw',
            marginTop: '1.15cqw',
            borderTop: `1px solid ${hair}`,
          }}
        >
          <span>银行人考证成长</span>
          <span>共 {model.modules.length} 个知识模块 · 一页看懂全部信息</span>
        </div>
      </div>
    </div>
  )
}
