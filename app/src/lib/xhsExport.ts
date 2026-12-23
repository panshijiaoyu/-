import type { Article, XhsCardPlan } from '../types'
import { CARD_KIND_LABEL, cardsPlainText, paletteMeta, sceneMeta, XHS_KICKER } from './xhsDesign'
import { xhsBodyText } from './xhs'
import { buildOverviewModel, computeOverviewMetrics, type OverviewModel } from './xhsOverview'

/* ------------------------------------------------------------------ *
 * 小红书图集导出：1080×1440 PNG（浏览器 Canvas 重绘设计层）
 * 桌面浏览器端导出，不依赖服务端；图片为同源 /generated/* 或可跨域 URL。
 * ------------------------------------------------------------------ */

export const PNG_W = 1080
export const PNG_H = 1440

const SANS = '"Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif'
const SERIF = '"SimSun","Songti SC","Noto Serif SC",serif'

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    const timer = window.setTimeout(() => resolve(null), 12000)
    img.onload = () => {
      window.clearTimeout(timer)
      resolve(img)
    }
    img.src = src
  })
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const out: string[] = []
  String(text ?? '')
    .split('\n')
    .forEach((para) => {
      const raw = para.trim()
      if (!raw) return
      let line = ''
      for (const ch of Array.from(raw)) {
        const test = line + ch
        if (ctx.measureText(test).width > maxWidth && line.length > 0) {
          out.push(line)
          line = ch
        } else {
          line = test
        }
      }
      if (line) out.push(line)
    })
  return out
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const rr = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + rr, y)
  ctx.arcTo(x + w, y, x + w, y + h, rr)
  ctx.arcTo(x + w, y + h, x, y + h, rr)
  ctx.arcTo(x, y + h, x, y, rr)
  ctx.arcTo(x, y, x + w, y, rr)
  ctx.closePath()
}

function drawCoverImage(ctx: CanvasRenderingContext2D, img: HTMLImageElement): void {
  const scale = Math.max(PNG_W / img.naturalWidth, PNG_H / img.naturalHeight)
  const w = img.naturalWidth * scale
  const h = img.naturalHeight * scale
  ctx.drawImage(img, (PNG_W - w) / 2, (PNG_H - h) / 2, w, h)
}


/* ------------------------------------------------------------------ *
 * 知识卡（layout='knowledge'）Canvas 重绘：
 * 暖米白低饱和纸面 + 浅色标签块 + 黑色大标题 + 重点词高亮（深红加粗）+ 白色圆角卡片分区
 * + 浅色小贴士框 + 简约线性扁平图标 + 杂志式模块化排版（与 XhsCardView 视觉口径一致）
 * ------------------------------------------------------------------ */
const K_TEXT = 'rgba(43,32,24,0.88)'
const K_SUB = 'rgba(43,32,24,0.56)'
const K_HAIR = 'rgba(92,64,36,0.12)'

function withAlpha(hex: string, alpha: number): string {
  const h = String(hex ?? '').replace('#', '')
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.padEnd(6, '0').slice(0, 6)
  const r = parseInt(full.slice(0, 2), 16) || 0
  const g = parseInt(full.slice(2, 4), 16) || 0
  const b = parseInt(full.slice(4, 6), 16) || 0
  return `rgba(${r},${g},${b},${alpha})`
}

/** 在 Canvas 上绘制简约线性扁平图标（24×24 视口，线性描边） */
function drawLineIcon(ctx: CanvasRenderingContext2D, name: string, x: number, y: number, size: number, color: string): void {
  const s = size / 24
  const X = (n: number) => x + n * s
  const Y = (n: number) => y + n * s
  ctx.save()
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineWidth = Math.max(1.8, 1.9 * s)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const line = (x1: number, y1: number, x2: number, y2: number) => {
    ctx.beginPath()
    ctx.moveTo(X(x1), Y(y1))
    ctx.lineTo(X(x2), Y(y2))
    ctx.stroke()
  }
  if (name === 'steps') {
    ctx.beginPath()
    ctx.moveTo(X(4), Y(19))
    ctx.lineTo(X(8), Y(19))
    ctx.lineTo(X(8), Y(15))
    ctx.lineTo(X(12), Y(15))
    ctx.lineTo(X(12), Y(11))
    ctx.lineTo(X(16), Y(11))
    ctx.lineTo(X(16), Y(7))
    ctx.lineTo(X(20), Y(7))
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(X(17), Y(4))
    ctx.lineTo(X(20), Y(7))
    ctx.lineTo(X(17), Y(10))
    ctx.stroke()
  } else if (name === 'tip') {
    ctx.beginPath()
    ctx.arc(X(12), Y(9.5), 5.2 * s, 0, Math.PI * 2)
    ctx.stroke()
    line(9.2, 13.9, 9.6, 18)
    line(14.8, 13.9, 14.4, 18)
    line(9.5, 18, 14.5, 18)
    line(10.5, 21, 13.5, 21)
  } else if (name === 'alert') {
    ctx.beginPath()
    ctx.moveTo(X(12), Y(4))
    ctx.lineTo(X(21), Y(20))
    ctx.lineTo(X(3), Y(20))
    ctx.closePath()
    ctx.stroke()
    line(12, 10, 12, 14.5)
    ctx.beginPath()
    ctx.arc(X(12), Y(17.2), 1.1 * s, 0, Math.PI * 2)
    ctx.fill()
  } else if (name === 'check') {
    roundRect(ctx, X(4), Y(4), 16 * s, 16 * s, 4 * s)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(X(8.2), Y(12.4))
    ctx.lineTo(X(10.7), Y(14.9))
    ctx.lineTo(X(15.8), Y(9.6))
    ctx.stroke()
  } else if (name === 'book') {
    roundRect(ctx, X(5), Y(4), 14 * s, 17 * s, 2.2 * s)
    ctx.stroke()
    line(9, 4.5, 9, 20.5)
    line(12, 8, 16, 8)
  } else if (name === 'spark') {
    ctx.beginPath()
    ctx.moveTo(X(11), Y(3))
    ctx.lineTo(X(13), Y(8.2))
    ctx.lineTo(X(18.2), Y(10.2))
    ctx.lineTo(X(13), Y(12.2))
    ctx.lineTo(X(11), Y(17.4))
    ctx.lineTo(X(9), Y(12.2))
    ctx.lineTo(X(3.8), Y(10.2))
    ctx.lineTo(X(9), Y(8.2))
    ctx.closePath()
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(X(18.5), Y(15.5))
    ctx.lineTo(X(19.4), Y(17.8))
    ctx.lineTo(X(21.7), Y(18.7))
    ctx.lineTo(X(19.4), Y(19.6))
    ctx.lineTo(X(18.5), Y(21.9))
    ctx.lineTo(X(17.6), Y(19.6))
    ctx.lineTo(X(15.3), Y(18.7))
    ctx.lineTo(X(17.6), Y(17.8))
    ctx.closePath()
    ctx.stroke()
  } else {
    // list
    line(9, 6, 20, 6)
    line(9, 12, 20, 12)
    line(9, 18, 20, 18)
    ;[6, 12, 18].forEach((cy) => {
      ctx.beginPath()
      ctx.arc(X(4.4), Y(cy), 1.1 * s, 0, Math.PI * 2)
      ctx.fill()
    })
  }
  ctx.restore()
}

/** 构造逐字符高亮掩码（与 React 版 renderHighlighted 同口径） */
function highlightMask(text: string, highlights: string[]): boolean[] {
  const mask = new Array<boolean>(text.length).fill(false)
  const keys = Array.from(new Set(highlights.filter((h) => h && text.includes(h)))).sort((a, b) => b.length - a.length)
  keys.forEach((k) => {
    let from = 0
    while (from <= text.length - k.length) {
      const at = text.indexOf(k, from)
      if (at < 0) break
      for (let i = at; i < at + k.length; i += 1) mask[i] = true
      from = at + k.length
    }
  })
  return mask
}

/** 带高亮掩码的换行（返回每行文本与原文起始下标） */
function wrapWithMask(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): Array<{ text: string; start: number }> {
  const out: Array<{ text: string; start: number }> = []
  const paragraphs = String(text ?? '').split('\n')
  let offset = 0
  paragraphs.forEach((para) => {
    let line = ''
    let start = offset
    for (let i = 0; i < para.length; i += 1) {
      const ch = para[i]
      if (line && ctx.measureText(line + ch).width > maxWidth) {
        out.push({ text: line, start })
        line = ch
        start = offset + i
      } else {
        line += ch
      }
    }
    if (line) out.push({ text: line, start })
    offset += para.length + 1
  })
  return out
}

/** 绘制一行带重点词高亮的文本（高亮词：浅色底 + 强调色，字号字重不变以保证换行宽度一致） */
function drawRichLine(
  ctx: CanvasRenderingContext2D,
  line: { text: string; start: number },
  mask: boolean[],
  x: number,
  y: number,
  size: number,
  hlColor: string,
  hlBg: string,
  hlRadius = 8,
): void {
  const text = line.text
  const base = ctx.fillStyle
  let cx = x
  let i = 0
  while (i < text.length) {
    const on = Boolean(mask[line.start + i])
    let j = i + 1
    while (j < text.length && Boolean(mask[line.start + j]) === on) j += 1
    const seg = text.slice(i, j)
    const w = ctx.measureText(seg).width
    if (on) {
      if (hlBg) {
        ctx.fillStyle = hlBg
        roundRect(ctx, cx - 2, y - size * 0.9, w + 6, size * 1.14, hlRadius)
        ctx.fill()
      }
      ctx.fillStyle = hlColor
      ctx.fillText(seg, cx, y)
      ctx.fillStyle = base
    } else {
      ctx.fillStyle = base
      ctx.fillText(seg, cx, y)
    }
    cx += w
    i = j
  }
  ctx.fillStyle = base
}

function splitLeadLabel(line: string): { label: string; text: string } | null {
  const m = /^([^：:]{1,5})[：:]\s*(.+)$/.exec(String(line ?? '').trim())
  if (!m) return null
  const label = m[1].trim()
  const text = m[2].trim()
  return label && text ? { label, text } : null
}

function drawWhiteCard(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.save()
  ctx.shadowColor = 'rgba(92,64,36,0.13)'
  ctx.shadowBlur = 30
  ctx.shadowOffsetY = 11
  ctx.fillStyle = '#FFFFFF'
  roundRect(ctx, x, y, w, h, r)
  ctx.fill()
  ctx.restore()
  ctx.strokeStyle = K_HAIR
  ctx.lineWidth = 1.5
  roundRect(ctx, x, y, w, h, r)
  ctx.stroke()
}

function drawImageInBox(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  bg: string,
): void {
  ctx.save()
  ctx.fillStyle = bg
  roundRect(ctx, x, y, w, h, r)
  ctx.fill()
  ctx.save()
  roundRect(ctx, x, y, w, h, r)
  ctx.clip()
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight)
  const iw = img.naturalWidth * scale
  const ih = img.naturalHeight * scale
  ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) * 0.34, iw, ih)
  ctx.restore()
  ctx.restore()
  ctx.strokeStyle = K_HAIR
  ctx.lineWidth = 1.5
  roundRect(ctx, x, y, w, h, r)
  ctx.stroke()
}

/**
 * 知识卡（layout='knowledge'）Canvas 重绘，与 XhsCardView 同口径：
 * 暖米白纸面 + 深红/暖黑大标题 + 浅色标签块 + 白色圆角卡片分区 + 重点词高亮（深红加粗）
 * + 浅色小贴士框 + 简约线性图标 + 封面导读卡 / 模块卡 / 收尾金句卡
 */
function drawKnowledgeCard(
  ctx: CanvasRenderingContext2D,
  card: XhsCardPlan,
  index: number,
  total: number,
  pal: ReturnType<typeof paletteMeta>,
  img: HTMLImageElement | null,
): void {
  const U = PNG_W / 100
  const cover = card.kind === 'cover'
  const closing = card.kind === 'scene'
  const hasImageBox = Boolean(img)
  const accent = pal.accent
  const accentInk = pal.accentInk ?? pal.accent
  const soft = pal.accentSoft
  const ink = pal.ink

  // ---------- 底层：暖米白低饱和纸面（仅极淡渐变 + 一处柔光晕） ----------
  const bg = ctx.createLinearGradient(0, 0, PNG_W * 0.55, PNG_H)
  bg.addColorStop(0, pal.paperFrom)
  bg.addColorStop(1, pal.paperTo)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, PNG_W, PNG_H)
  const glow = ctx.createRadialGradient(PNG_W * 0.96, 40, 10, PNG_W * 0.96, 40, 480)
  glow.addColorStop(0, pal.glow)
  glow.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.save()
  ctx.globalAlpha = 0.5
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, PNG_W, 620)
  ctx.restore()

  const PADX = Math.round(5.6 * U)
  const TOP = Math.round(5.2 * U)
  const contentW = PNG_W - PADX * 2
  const footerLineY = PNG_H - Math.round(8.1 * U)
  const footerBaseline = PNG_H - Math.round(4.3 * U)
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'

  // ---------- 顶栏：栏目标识 + 页码浅色标签块 ----------
  ctx.fillStyle = accent
  roundRect(ctx, PADX, TOP + 2, 19, 19, 6)
  ctx.fill()
  ctx.fillStyle = K_SUB
  ctx.font = `700 24px ${SANS}`
  ctx.fillText(XHS_KICKER, PADX + 30, TOP + 19)
  const pageText = `${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`
  ctx.font = `800 23px ${SANS}`
  const pillW = ctx.measureText(pageText).width + 44
  const pillY = TOP - 4
  ctx.fillStyle = soft
  roundRect(ctx, PNG_W - PADX - pillW, pillY, pillW, 42, 21)
  ctx.fill()
  ctx.fillStyle = accentInk
  ctx.textAlign = 'center'
  ctx.fillText(pageText, PNG_W - PADX - pillW / 2, pillY + 25)
  ctx.textAlign = 'left'
  const topBottom = TOP + 46

  const moduleLabel = card.moduleLabel ?? (cover ? '本期干货' : closing ? '一页总结' : '核心要点')
  const moduleIcon = card.moduleIcon ?? (cover ? 'spark' : closing ? 'book' : 'list')
  const numbered = card.numbered === true && !cover && !closing
  const highlights = (card.highlights ?? []).filter(Boolean)
  const lines = card.lines
    .map((l) => String(l ?? '').trim())
    .filter(Boolean)
    .slice(0, cover ? 2 : 4)
  const titleText = String(card.title ?? '').trim() || '未命名卡片'
  const titleLen = titleText.replace(/\s+/g, '').length
  const kFactor = titleLen > 16 ? 0.6 : titleLen > 12 ? 0.72 : titleLen > 9 ? 0.84 : titleLen > 6 ? 0.94 : 1
  const kBase = cover ? (hasImageBox ? 8.4 : 10.2) : closing ? 6.6 : hasImageBox ? 5.9 : 8.2
  const titlePx = Math.max(46, Math.round(kBase * kFactor * U))
  const titleLineH = Math.round(titlePx * 1.16)
  const titleMask = highlightMask(titleText, highlights)

  /** 浅色标签块（模块图标 + 文案），返回占用尺寸 */
  const drawChip = (x: number, y: number, label: string, icon: string): { w: number; h: number } => {
    ctx.font = `800 26px ${SANS}`
    const tw = ctx.measureText(label).width
    const ic = 29
    const gap = 10
    const padX = 22
    const w = padX * 2 + ic + gap + tw
    const h = 46
    ctx.fillStyle = soft
    roundRect(ctx, x, y, w, h, 13)
    ctx.fill()
    drawLineIcon(ctx, icon, x + padX, y + (h - ic) / 2, ic, accentInk)
    ctx.fillStyle = accentInk
    ctx.textAlign = 'left'
    ctx.fillText(label, x + padX + ic + gap, y + 31)
    return { w, h }
  }

  /** 大标题多行绘制（左侧强调竖条） */
  const drawTitleBlock = (x: number, y: number, linesArr: Array<{ text: string; start: number }>, px: number, lh: number): number => {
    const barH = Math.max(30, linesArr.length * lh - 14)
    ctx.fillStyle = accent
    roundRect(ctx, x, y + 5, 9, barH, 5)
    ctx.fill()
    ctx.fillStyle = ink
    ctx.font = `900 ${px}px ${SANS}`
    linesArr.forEach((tl, i) => {
      drawRichLine(ctx, tl, titleMask, x + 21, y + i * lh + Math.round(lh * 0.8), px, accentInk, '', 0)
    })
    return y + linesArr.length * lh
  }

  // ---------- 小贴士测量（模块卡 / 收尾卡通用） ----------
  const tipText = String(card.tip ?? '').trim()
  const tipPx = Math.round(2.55 * U)
  const tipLineH = Math.round(tipPx * 1.5)
  const tipPadY = 19
  const tipPadX = 24
  const tipIcon = Math.round(3.1 * U)
  let tipLabelW = 0
  let tipLines: string[] = []
  let tipH = 0
  if (tipText) {
    ctx.font = `800 ${tipPx}px ${SANS}`
    tipLabelW = ctx.measureText('小贴士').width + 10
    ctx.font = `500 ${tipPx}px ${SANS}`
    const firstMax = contentW - tipPadX * 2 - tipIcon - 14 - tipLabelW
    const restMax = contentW - tipPadX * 2 - tipIcon - 14
    let line = ''
    let first = true
    for (const ch of Array.from(tipText)) {
      const limit = first ? firstMax : restMax
      if (line && ctx.measureText(line + ch).width > limit) {
        tipLines.push(line)
        line = ch
        first = false
      } else {
        line += ch
      }
    }
    if (line) tipLines.push(line)
    tipH = tipPadY * 2 + Math.max(1, tipLines.length) * tipLineH
  }
  const drawTipBox = (y: number): void => {
    ctx.fillStyle = soft
    roundRect(ctx, PADX, y, contentW, tipH, 24)
    ctx.fill()
    ctx.strokeStyle = withAlpha(accent, 0.16)
    ctx.lineWidth = 1.5
    roundRect(ctx, PADX, y, contentW, tipH, 24)
    ctx.stroke()
    drawLineIcon(ctx, 'tip', PADX + tipPadX, y + tipPadY + 2, tipIcon, accentInk)
    const labelX = PADX + tipPadX + tipIcon + 14
    ctx.font = `800 ${tipPx}px ${SANS}`
    ctx.fillStyle = accentInk
    ctx.fillText('小贴士', labelX, y + tipPadY + tipPx)
    ctx.font = `500 ${tipPx}px ${SANS}`
    ctx.fillStyle = K_TEXT
    tipLines.forEach((tl, i) => {
      ctx.fillText(tl, i === 0 ? labelX + tipLabelW : labelX, y + tipPadY + tipPx + i * tipLineH)
    })
  }

  // ---------- 分模式绘制 ----------
  if (cover) {
    // 封面：大标题 + 右侧配图 + 深红副标题 + 浅色胶囊标签 + 白色导读卡
    const imgW = Math.round(29 * U)
    const imgH = Math.round(26 * U)
    const imgGap = Math.round(2.8 * U)
    const titleMaxW = hasImageBox ? contentW - imgW - imgGap : contentW
    const headerTop = topBottom + Math.round(3.2 * U)
    const chip = drawChip(PADX, headerTop, moduleLabel, moduleIcon)
    const titleTop = headerTop + chip.h + Math.round(1.9 * U)
    ctx.font = `900 ${titlePx}px ${SANS}`
    const titleLines = wrapWithMask(ctx, titleText, titleMaxW - 21).slice(0, 3)
    const titleBottom = drawTitleBlock(PADX, titleTop, titleLines, titlePx, titleLineH)
    if (hasImageBox && img) drawImageInBox(ctx, img, PNG_W - PADX - imgW, headerTop, imgW, imgH, 28, soft)
    let curY = Math.max(titleBottom, hasImageBox ? headerTop + imgH : titleBottom)

    const coverSub = lines[0] ?? ''
    if (coverSub) {
      const subPx = Math.round(3.85 * U)
      const subLineH = Math.round(subPx * 1.42)
      ctx.font = `800 ${subPx}px ${SANS}`
      const subMask = highlightMask(coverSub, highlights)
      const subLines = wrapWithMask(ctx, coverSub, contentW)
      let sy = curY + Math.round(1.6 * U)
      subLines.forEach((sl) => {
        ctx.fillStyle = accentInk
        drawRichLine(ctx, sl, subMask, PADX, sy + subPx, subPx, accentInk, '', 0)
        sy += subLineH
      })
      curY = sy
    }
    const coverMeta = lines[1] ?? ''
    if (coverMeta) {
      ctx.font = `700 27px ${SANS}`
      const tw = ctx.measureText(coverMeta).width
      const mPillH = 52
      const mPillW = Math.min(contentW, 22 + 11 + 10 + tw + 24)
      const py = curY + Math.round(1.6 * U)
      ctx.fillStyle = soft
      roundRect(ctx, PADX, py, mPillW, mPillH, 26)
      ctx.fill()
      ctx.fillStyle = accent
      ctx.beginPath()
      ctx.arc(PADX + 27, py + mPillH / 2, 6, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = accentInk
      ctx.textAlign = 'left'
      ctx.fillText(coverMeta, PADX + 22 + 11 + 10, py + mPillH / 2 + 9)
      curY = py + mPillH
    }

    const guidePadX = Math.round(3.6 * U)
    const guidePadY = Math.round(4.4 * U)
    const innerX = PADX + guidePadX
    const innerW = contentW - guidePadX * 2
    const tipCardPx = Math.round(3.9 * U)
    const tipCardLineH = Math.round(tipCardPx * 1.58)
    let tcLines: Array<{ text: string; start: number }> = []
    if (tipText) {
      ctx.font = `700 ${tipCardPx}px ${SANS}`
      tcLines = wrapWithMask(ctx, tipText, innerW)
    }
    const groupH = tipText ? 46 + 22 + tcLines.length * tipCardLineH : 44
    const cardH = groupH + guidePadY * 2
    const availTop = curY + Math.round(2.8 * U)
    const availBottom = footerLineY - Math.round(2.4 * U)
    const cardTop = availTop + Math.max(0, Math.round((availBottom - availTop - cardH) / 2))
    drawWhiteCard(ctx, PADX, cardTop, contentW, cardH, 36)
    if (tipText) {
      let gy = cardTop + guidePadY
      ctx.font = `800 27px ${SANS}`
      const lbl = '小贴士'
      const lblW = ctx.measureText(lbl).width
      const chipW = 20 + 30 + 9 + lblW + 20
      ctx.fillStyle = soft
      roundRect(ctx, innerX, gy, chipW, 46, 23)
      ctx.fill()
      drawLineIcon(ctx, 'tip', innerX + 20, gy + 8, 30, accentInk)
      ctx.fillStyle = accentInk
      ctx.textAlign = 'left'
      ctx.fillText(lbl, innerX + 20 + 30 + 9, gy + 31)
      gy += 46 + 22
      ctx.font = `700 ${tipCardPx}px ${SANS}`
      ctx.fillStyle = ink
      const tipMask = highlightMask(tipText, highlights)
      tcLines.forEach((tl, i) => {
        drawRichLine(ctx, tl, tipMask, innerX, gy + tipCardPx + i * tipCardLineH, tipCardPx, accentInk, '', 0)
      })
    } else {
      ctx.font = `900 40px ${SANS}`
      ctx.fillStyle = accentInk
      ctx.fillText('划到下一页，查看完整知识模块 →', innerX, cardTop + cardH / 2 + 14)
    }
  } else if (closing) {
    // 收尾金句卡：白色圆角卡片 + 左侧图标/配图块 + 黑色大标题与深红金句（整体垂直居中）
    const cPadX = Math.round(3.8 * U)
    const cPadY = Math.round(4.8 * U)
    const boxSize = Math.round(17 * U)
    const boxX = PADX + cPadX
    const textX = boxX + boxSize + Math.round(3 * U)
    const textW = PNG_W - PADX - cPadX - textX
    ctx.font = `900 ${titlePx}px ${SANS}`
    const titleLines = wrapWithMask(ctx, titleText, textW).slice(0, 3)
    const subPx = Math.round(4.4 * U)
    const subLineH = Math.round(subPx * 1.4)
    const notePx = Math.round(3.5 * U)
    const noteLineH = Math.round(notePx * 1.4)
    const labelPx = 26
    const labelBlock = labelPx + 15
    // 预计算金句高度
    const extra: Array<{ lines: Array<{ text: string; start: number }>; mask: boolean[]; px: number; lh: number; fontWeight: number; topGap: number }> = []
    lines.forEach((raw, i) => {
      const px = i === 0 ? subPx : notePx
      const lh = i === 0 ? subLineH : noteLineH
      ctx.font = `${i === 0 ? 900 : 700} ${px}px ${SANS}`
      const wrapped = wrapWithMask(ctx, raw, textW)
      extra.push({ lines: wrapped, mask: highlightMask(raw, highlights), px, lh, fontWeight: i === 0 ? 900 : 700, topGap: i === 0 ? Math.round(1.6 * U) : Math.round(1.1 * U) })
    })
    const extraH = extra.reduce((n, e) => n + e.topGap + e.lines.length * e.lh, 0)
    const totalH = labelBlock + titleLines.length * titleLineH + extraH
    const cardH = Math.max(boxSize, totalH) + cPadY * 2
    const tipGap = tipText ? Math.round(2 * U) : 0
    const availTop = topBottom + Math.round(2.6 * U)
    const availBottom = footerLineY - Math.round(2.4 * U) - (tipText ? tipH + tipGap : 0)
    const cardTop = availTop + Math.max(0, Math.round((availBottom - availTop - cardH) / 2))
    drawWhiteCard(ctx, PADX, cardTop, contentW, cardH, 36)
    const boxY = cardTop + (cardH - boxSize) / 2
    if (hasImageBox && img) drawImageInBox(ctx, img, boxX, boxY, boxSize, boxSize, 32, soft)
    else {
      ctx.fillStyle = soft
      roundRect(ctx, boxX, boxY, boxSize, boxSize, 32)
      ctx.fill()
      const iconSize = Math.round(8.4 * U)
      drawLineIcon(ctx, moduleIcon, boxX + (boxSize - iconSize) / 2, boxY + (boxSize - iconSize) / 2, iconSize, accentInk)
    }
    let gy = cardTop + Math.round((cardH - totalH) / 2)
    ctx.font = `800 ${labelPx}px ${SANS}`
    ctx.fillStyle = accentInk
    ctx.textAlign = 'left'
    ctx.fillText(moduleLabel, textX, gy + labelPx)
    gy += labelBlock
    ctx.fillStyle = ink
    ctx.font = `900 ${titlePx}px ${SANS}`
    titleLines.forEach((tl, i) => {
      drawRichLine(ctx, tl, titleMask, textX, gy + i * titleLineH + Math.round(titleLineH * 0.8), titlePx, accentInk, '', 0)
    })
    gy += titleLines.length * titleLineH
    extra.forEach((e) => {
      gy += e.topGap
      ctx.font = `${e.fontWeight} ${e.px}px ${SANS}`
      ctx.fillStyle = accentInk
      e.lines.forEach((el, i) => {
        drawRichLine(ctx, el, e.mask, textX, gy + e.px + i * e.lh, e.px, accentInk, '', 0)
      })
      gy += e.lines.length * e.lh
    })
    if (tipText) drawTipBox(cardTop + cardH + tipGap)
  } else {
    // 模块卡：浅色标签块 + 黑色大标题（可带右侧配图）+ 白色圆角卡片分区 + 浅色小贴士框
    const imgW = Math.round(26 * U)
    const imgH = Math.round(22 * U)
    const imgGap = Math.round(2.6 * U)
    const titleMaxW = hasImageBox ? contentW - imgW - imgGap : contentW
    const headerTop = topBottom + Math.round(2.9 * U)
    const chip = drawChip(PADX, headerTop, moduleLabel, moduleIcon)
    const titleTop = headerTop + chip.h + Math.round(1.7 * U)
    ctx.font = `900 ${titlePx}px ${SANS}`
    const titleLines = wrapWithMask(ctx, titleText, titleMaxW - 21).slice(0, 3)
    const titleBottom = drawTitleBlock(PADX, titleTop, titleLines, titlePx, titleLineH)
    if (hasImageBox && img) drawImageInBox(ctx, img, PNG_W - PADX - imgW, headerTop, imgW, imgH, 28, soft)
    const curY = Math.max(titleBottom, hasImageBox ? headerTop + imgH : titleBottom)

    const tipTop = tipText ? footerLineY - Math.round(2.2 * U) - tipH : 0
    const cardPadX = Math.round(3.1 * U)
    const cardPadY = Math.round(3.1 * U)
    const innerX = PADX + cardPadX
    const innerW = contentW - cardPadX * 2
    const badgeGap = Math.round(1.8 * U)
    const rows = lines.map((raw) => {
      const pair = numbered ? null : splitLeadLabel(raw)
      const bodyText = pair ? pair.text : raw
      const badgeType: 'num' | 'pill' | 'check' = numbered ? 'num' : pair ? 'pill' : 'check'
      let badgeW: number
      if (pair) {
        ctx.font = `800 28px ${SANS}`
        badgeW = ctx.measureText(pair.label).width + 32
      } else if (numbered) {
        badgeW = Math.round(4.4 * U)
      } else {
        badgeW = Math.round(3.4 * U)
      }
      const fontPx = lines.length > 3 || Array.from(bodyText).length > 20 ? Math.round(3.12 * U) : Math.round(3.32 * U)
      const lh = Math.round(fontPx * 1.6)
      ctx.font = `500 ${fontPx}px ${SANS}`
      const wrapped = wrapWithMask(ctx, bodyText, innerW - badgeW - badgeGap)
      const mask = highlightMask(bodyText, highlights)
      return { pair, bodyText, badgeType, badgeW, fontPx, lh, wrapped, mask, height: Math.max(badgeW, wrapped.length * lh) }
    })
    const rowGap = Math.round((lines.length > 3 ? 2.2 : 2.7) * U)
    const totalRowsH = rows.reduce((n, r) => n + r.height, 0) + Math.max(0, rows.length - 1) * rowGap
    const availTop = curY + Math.round(2.6 * U)
    const availBottom = tipText ? tipTop - Math.round(2 * U) : footerLineY - Math.round(2.4 * U)
    const cardH = totalRowsH + cardPadY * 2
    const cardTop = availTop + Math.max(0, Math.round((availBottom - availTop - cardH) / 2))
    drawWhiteCard(ctx, PADX, cardTop, contentW, cardH, 36)
    let ry = cardTop + cardPadY
    rows.forEach((r, ri) => {
      const rowTop = ry
      if (r.badgeType === 'num') {
        const d = Math.round(4.4 * U)
        const cy = rowTop + r.lh / 2 + 2
        ctx.fillStyle = soft
        ctx.beginPath()
        ctx.arc(innerX + d / 2, cy, d / 2, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = accentInk
        ctx.font = `800 27px ${SANS}`
        ctx.textAlign = 'center'
        ctx.fillText(String(ri + 1), innerX + d / 2, cy + 10)
        ctx.textAlign = 'left'
      } else if (r.badgeType === 'pill' && r.pair) {
        const ph = 42
        const py = rowTop + Math.round((r.lh - ph) / 2) + 2
        ctx.fillStyle = soft
        roundRect(ctx, innerX, py, r.badgeW, ph, 11)
        ctx.fill()
        ctx.fillStyle = accentInk
        ctx.font = `800 28px ${SANS}`
        ctx.textAlign = 'center'
        ctx.fillText(r.pair.label, innerX + r.badgeW / 2, py + ph / 2 + 10)
        ctx.textAlign = 'left'
      } else {
        const s = Math.round(3.4 * U)
        const iy = rowTop + Math.round((r.lh - s) / 2) + 2
        ctx.fillStyle = soft
        roundRect(ctx, innerX, iy, s, s, 11)
        ctx.fill()
        const ic = 24
        drawLineIcon(ctx, 'check', innerX + (s - ic) / 2, iy + (s - ic) / 2, ic, accentInk)
      }
      const textX = innerX + r.badgeW + badgeGap
      ctx.font = `500 ${r.fontPx}px ${SANS}`
      ctx.fillStyle = K_TEXT
      r.wrapped.forEach((wl, wi) => {
        drawRichLine(ctx, wl, r.mask, textX, rowTop + Math.round(r.fontPx * 1.06) + wi * r.lh, r.fontPx, accentInk, '', 0)
      })
      ry += r.height + rowGap
    })
    if (tipText) drawTipBox(tipTop)
  }

  // ---------- 页脚 ----------
  ctx.strokeStyle = K_HAIR
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(PADX, footerLineY)
  ctx.lineTo(PNG_W - PADX, footerLineY)
  ctx.stroke()
  ctx.font = `500 23px ${SANS}`
  ctx.fillStyle = K_SUB
  ctx.textAlign = 'left'
  ctx.fillText('银行人考证成长', PADX, footerBaseline)
  ctx.textAlign = 'right'
  ctx.fillText(cover ? '滑动查看 →' : '收藏 · 转给需要的同事', PNG_W - PADX, footerBaseline)
  ctx.textAlign = 'left'
}

/** 在 1080×1440 画布上绘制一张完整的 3:4 卡片 */
export async function renderCardCanvas(card: XhsCardPlan, index: number, total: number): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas')
  canvas.width = PNG_W
  canvas.height = PNG_H
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('当前浏览器不支持 Canvas')

  const pal = paletteMeta(card.palette)
  const scene = sceneMeta(card.scene)
  const notebook = card.layout === 'notebook'
  const cover = card.kind === 'cover'
  const img = card.imageUrl ? await loadImage(card.imageUrl) : null
  const hasImage = Boolean(img)

  // 知识卡：独立 Canvas 重绘分支（米白纸面 + 白色圆角分区 + 重点词高亮）
  if (card.layout === 'knowledge') {
    drawKnowledgeCard(ctx, card, index, total, pal, img)
    return canvas
  }

  const ink = notebook ? '#2B1B14' : hasImage ? '#FFFFFF' : pal.ink
  const sub = notebook ? 'rgba(43,27,20,0.62)' : hasImage ? 'rgba(255,255,255,0.84)' : pal.sub
  const accent = pal.accent
  const ruleColor = hasImage ? 'rgba(255,255,255,0.24)' : notebook ? 'rgba(43,27,20,0.24)' : 'rgba(0,0,0,0.16)'

  // ---------- 底层 ----------
  if (hasImage && img) {
    drawCoverImage(ctx, img)
    const g = ctx.createLinearGradient(0, 0, 0, PNG_H)
    g.addColorStop(0, 'rgba(10,18,32,0.12)')
    g.addColorStop(0.46, 'rgba(10,18,32,0.52)')
    g.addColorStop(1, 'rgba(10,18,32,0.93)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, PNG_W, PNG_H)
  } else {
    const g = ctx.createLinearGradient(0, 0, PNG_W * 0.5, PNG_H)
    if (notebook) {
      g.addColorStop(0, '#FDF9F0')
      g.addColorStop(1, '#F7EEDD')
    } else {
      g.addColorStop(0, pal.paperFrom)
      g.addColorStop(1, pal.paperTo)
    }
    ctx.fillStyle = g
    ctx.fillRect(0, 0, PNG_W, PNG_H)
    // 点阵
    ctx.fillStyle = notebook ? 'rgba(43,27,20,0.12)' : pal.ink
    ctx.globalAlpha = notebook ? 0.5 : 0.1
    for (let y = 30; y < PNG_H; y += 36) {
      for (let x = 30; x < PNG_W; x += 36) {
        ctx.beginPath()
        ctx.arc(x, y, 2.4, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    ctx.globalAlpha = 1
    // 光晕
    const glow = ctx.createRadialGradient(PNG_W * 0.92, 90, 10, PNG_W * 0.92, 90, 420)
    glow.addColorStop(0, pal.glow)
    glow.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, PNG_W, 700)
    // 场景水印
    ctx.save()
    ctx.globalAlpha = notebook ? 0.12 : 0.16
    ctx.font = `420px ${SANS}`
    ctx.textAlign = 'right'
    ctx.fillText(scene.glyph, PNG_W - 30, PNG_H - 120)
    ctx.restore()
  }

  if (notebook) {
    ctx.save()
    ctx.strokeStyle = 'rgba(43,27,20,0.26)'
    ctx.lineWidth = 4
    ctx.setLineDash([14, 10])
    roundRect(ctx, 42, 42, PNG_W - 84, PNG_H - 84, 30)
    ctx.stroke()
    ctx.restore()
    ctx.save()
    ctx.translate(PNG_W / 2, 44)
    ctx.rotate(-0.04)
    ctx.fillStyle = 'rgba(214,170,98,0.62)'
    roundRect(ctx, -114, -24, 228, 50, 8)
    ctx.fill()
    ctx.restore()
  }

  const PAD = 76
  const contentW = PNG_W - PAD * 2

  // ---------- 顶栏 ----------
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'
  ctx.fillStyle = sub
  ctx.font = `600 27px ${SANS}`
  if (card.layout === 'minimal') {
    ctx.fillText(`NO.${String(index + 1).padStart(2, '0')} — ${CARD_KIND_LABEL[card.kind]}`, PAD, 108)
  } else {
    if (!notebook) {
      ctx.fillStyle = accent
      roundRect(ctx, PAD, 88, 20, 20, 5)
      ctx.fill()
      ctx.fillStyle = sub
    }
    ctx.fillText(XHS_KICKER, PAD + (notebook ? 0 : 36), 108)
  }
  // 页码胶囊
  const badgeText = `${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`
  ctx.font = `700 25px ${SANS}`
  const badgeW = ctx.measureText(badgeText).width + 42
  ctx.fillStyle = hasImage ? 'rgba(255,255,255,0.16)' : notebook ? 'rgba(43,27,20,0.08)' : pal.accentSoft
  roundRect(ctx, PNG_W - PAD - badgeW, 78, badgeW, 44, 22)
  ctx.fill()
  if (hasImage) {
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'
    ctx.lineWidth = 2
    roundRect(ctx, PNG_W - PAD - badgeW, 78, badgeW, 44, 22)
    ctx.stroke()
  }
  ctx.fillStyle = hasImage ? '#FFFFFF' : notebook ? '#2B1B14' : accent
  ctx.textAlign = 'center'
  ctx.fillText(badgeText, PNG_W - PAD - badgeW / 2, 109)

  // ---------- 字体与尺寸 ----------
  const titleText = card.title.trim() || '未命名卡片'
  const titleLen = titleText.replace(/\s+/g, '').length
  const factor = titleLen > 16 ? 0.6 : titleLen > 12 ? 0.7 : titleLen > 9 ? 0.82 : titleLen > 6 ? 0.92 : 1
  const baseCqw =
    card.layout === 'magazine' ? (cover ? 11.4 : 8.8) : card.layout === 'editorial' ? (cover ? 9.8 : 7.8) : card.layout === 'minimal' ? 8.4 : card.layout === 'notebook' ? 8.6 : 8.2
  const titlePx = Math.max(56, Math.round(baseCqw * factor * 10.8))
  const titleFont = card.layout === 'editorial' || card.layout === 'minimal' ? `700 ${titlePx}px ${SERIF}` : `800 ${titlePx}px ${SANS}`
  const linePx = Math.round((cover ? 3.5 : 3.75) * 10.8)
  const lh = 1.56
  const bodyLines = card.lines.filter((l) => l.trim()).slice(0, cover ? 2 : 4)

  // 标题分行
  ctx.font = titleFont
  const titleLines = wrapLines(ctx, titleText, contentW - 8).slice(0, card.layout === 'editorial' && cover ? 3 : 2)
  const titleLineH = Math.round(titlePx * (card.layout === 'magazine' ? 1.2 : card.layout === 'minimal' ? 1.44 : card.layout === 'notebook' ? 1.42 : 1.28))

  // 正文分行
  ctx.font = `400 ${linePx}px ${SANS}`
  const bodyWrapped: string[] = []
  bodyLines.forEach((l) => {
    wrapLines(ctx, l, contentW - 44).forEach((wl) => bodyWrapped.push(wl))
  })

  const footerY = PNG_H - 62
  const ruleY = footerY - 56

  const drawFooter = (noBorder = false): void => {
    if (!noBorder) {
      ctx.strokeStyle = ruleColor
      ctx.lineWidth = notebook ? 2 : 1.5
      ctx.save()
      if (notebook) ctx.setLineDash([10, 8])
      ctx.beginPath()
      ctx.moveTo(PAD, ruleY)
      ctx.lineTo(PNG_W - PAD, ruleY)
      ctx.stroke()
      ctx.restore()
    }
    ctx.font = `500 25px ${SANS}`
    ctx.fillStyle = sub
    ctx.textAlign = 'left'
    ctx.fillText('银行人考证成长', PAD, footerY)
    ctx.textAlign = 'right'
    ctx.fillText(cover ? '滑动查看 →' : '收藏 · 转给需要的同事', PNG_W - PAD, footerY)
    ctx.textAlign = 'left'
  }

  const drawBody = (startY: number, numbered = false, dotted = false): number => {
    let y = startY
    let itemNo = 0
    bodyWrapped.forEach((t, i) => {
      const isNewItem = bodyLines.includes(t) || i === 0
      const textY = y + linePx
      if (isNewItem) {
        itemNo += 1
        if (numbered) {
          ctx.fillStyle = accent
          roundRect(ctx, PAD, textY - linePx * 0.78, 42, 42, 8)
          ctx.fill()
          ctx.fillStyle = '#FFFFFF'
          ctx.font = `800 26px ${SANS}`
          ctx.textAlign = 'center'
          ctx.fillText(String(itemNo), PAD + 21, textY - linePx * 0.78 + 30)
          ctx.textAlign = 'left'
          ctx.font = `400 ${linePx}px ${SANS}`
        } else if (dotted) {
          ctx.fillStyle = accent
          ctx.beginPath()
          ctx.arc(PAD + 8, textY - linePx * 0.32, 7, 0, Math.PI * 2)
          ctx.fill()
        } else {
          ctx.fillStyle = accent
          ctx.font = `800 ${linePx}px ${SANS}`
          ctx.fillText('·', PAD, textY)
          ctx.font = `400 ${linePx}px ${SANS}`
        }
      }
      ctx.fillStyle = ink
      ctx.globalAlpha = 0.92
      ctx.fillText(t, PAD + 46, textY)
      ctx.globalAlpha = 1
      y += Math.round(linePx * lh)
    })
    return y
  }

  ctx.textAlign = 'left'

  if (card.layout === 'magazine') {
    const chipText = cover ? '本期封面' : `${CARD_KIND_LABEL[card.kind]} · ${String(index + 1).padStart(2, '0')}`
    ctx.font = `800 29px ${SANS}`
    const chipW = ctx.measureText(chipText).width + 56
    const titleBlockH = titleLines.length * titleLineH + 40 + 4 + 34 + bodyWrapped.length * Math.round(linePx * lh)
    const totalH = 54 + 34 + titleBlockH
    let y = Math.max(220, (PNG_H - totalH) / 2)
    ctx.fillStyle = accent
    roundRect(ctx, PAD, y, chipW, 50, 10)
    ctx.fill()
    ctx.fillStyle = '#FFFFFF'
    ctx.fillText(chipText, PAD + 28, y + 35)
    y += 54 + 32
    ctx.fillStyle = ink
    ctx.font = titleFont
    titleLines.forEach((l) => {
      y += titleLineH
      ctx.fillText(l, PAD, y - Math.round(titleLineH * 0.2))
    })
    y += 26
    ctx.fillStyle = hasImage ? 'rgba(255,255,255,0.4)' : pal.accentSoft
    ctx.fillRect(PAD, y, contentW, 4)
    y += 40
    drawBody(y, false, false)
    drawFooter()
  } else if (card.layout === 'minimal') {
    ctx.font = titleFont
    const titleH = titleLines.length * titleLineH
    const blockH = 4 + 48 + titleH + 44 + 8 + 34 + bodyWrapped.length * Math.round(linePx * 1.62)
    let y = Math.max(220, (PNG_H - blockH) / 2 + 30)
    ctx.fillStyle = ruleColor
    ctx.fillRect(PAD, y, contentW, 2)
    y += 48
    ctx.fillStyle = ink
    titleLines.forEach((l) => {
      y += titleLineH
      ctx.fillText(l, PAD, y - Math.round(titleLineH * 0.24))
    })
    y += 30
    ctx.fillStyle = accent
    ctx.fillRect(PAD, y, contentW * 0.34, 4)
    y += 42
    ctx.font = `400 ${linePx}px ${SANS}`
    bodyWrapped.forEach((t) => {
      ctx.fillStyle = ink
      ctx.globalAlpha = 0.84
      ctx.fillText(t, PAD, y + linePx)
      ctx.globalAlpha = 1
      y += Math.round(linePx * 1.62)
    })
    drawFooter(true)
  } else {
    // editorial / notebook / data：底部对齐
    const numbered = card.layout === 'data'
    const dotted = card.layout === 'notebook'
    const gapBeforeTitle = card.layout === 'data' ? 14 : 20
    const bodyH = bodyWrapped.length * Math.round(linePx * lh)
    const accentBlock = card.layout === 'data' ? 44 : card.layout === 'notebook' ? 48 : 56
    const titleH = titleLines.length * titleLineH
    const kickerH = cover && card.layout === 'editorial' ? 44 : 0
    const blockH = kickerH + titleH + accentBlock + bodyH
    let y = ruleY - 46 - blockH

    if (card.layout === 'data') {
      // 右上角大序号
      ctx.save()
      ctx.font = `900 270px ${SANS}`
      ctx.textAlign = 'right'
      ctx.fillStyle = accent
      ctx.globalAlpha = hasImage ? 0.9 : 0.24
      ctx.fillText(String(index + 1).padStart(2, '0'), PNG_W - 46, 300)
      ctx.restore()
    }

    if (kickerH) {
      ctx.font = `700 29px ${SANS}`
      ctx.fillStyle = accent
      ctx.fillText('KNOWLEDGE · 知识笔记', PAD, y + 30)
      y += kickerH
    }
    ctx.font = titleFont
    ctx.fillStyle = ink
    titleLines.forEach((l) => {
      if (card.layout === 'notebook') {
        const w = ctx.measureText(l).width
        ctx.save()
        ctx.fillStyle = `${accent}88`
        ctx.fillRect(PAD - 2, y + Math.round(titleLineH * 0.52), w + 12, Math.round(titlePx * 0.42))
        ctx.restore()
      }
      y += titleLineH
      ctx.fillText(l, PAD, y - Math.round(titleLineH * 0.22))
    })
    y += gapBeforeTitle
    ctx.fillStyle = accent
    if (card.layout === 'data') {
      roundRect(ctx, PAD, y + 6, 100, 12, 6)
      ctx.fill()
      y += accentBlock
    } else if (card.layout === 'notebook') {
      roundRect(ctx, PAD, y + 6, 160, 11, 5)
      ctx.fill()
      y += accentBlock
    } else {
      roundRect(ctx, PAD, y + 6, 136, 14, 7)
      ctx.fill()
      y += accentBlock
    }
    ctx.font = `400 ${linePx}px ${SANS}`
    drawBody(y, numbered, dotted)
    drawFooter()
  }

  return canvas
}

/** 下载单张卡片 PNG（1080×1440） */
/* ------------------------------------------------------------------ *
 * 小红书「总图」信息全览（3:4 · 1080×1440）
 * 自动汇总全部知识模块：封面大标题 + 深红副标题 + 浅色胶囊 + 各模块白色圆角卡片
 * （标签块 + 标题 + 全部要点）+ 收尾金句白卡 + 页脚；与 XhsOverviewView 同口径。
 * ------------------------------------------------------------------ */
function drawOverviewCard(
  ctx: CanvasRenderingContext2D,
  model: OverviewModel,
  pal: ReturnType<typeof paletteMeta>,
  img: HTMLImageElement | null,
): void {
  const U = PNG_W / 100
  const m = computeOverviewMetrics(model)
  const accent = pal.accent
  const accentInk = pal.accentInk ?? pal.accent
  const soft = pal.accentSoft
  const ink = pal.ink
  const hasImageBox = Boolean(img)
  const px = (v: number) => Math.max(1, Math.round(v * U))

  // 底层：暖米白低饱和纸面 + 一处暖色柔光晕
  const bg = ctx.createLinearGradient(0, 0, PNG_W * 0.55, PNG_H)
  bg.addColorStop(0, pal.paperFrom)
  bg.addColorStop(1, pal.paperTo)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, PNG_W, PNG_H)
  const glow = ctx.createRadialGradient(PNG_W * 0.96, 40, 10, PNG_W * 0.96, 40, 480)
  glow.addColorStop(0, pal.glow)
  glow.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.save()
  ctx.globalAlpha = 0.5
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, PNG_W, 620)
  ctx.restore()

  const PADX = Math.round(5.4 * U)
  const TOP = Math.round(4.8 * U)
  const BOTTOM = Math.round(4.2 * U)
  const contentW = PNG_W - PADX * 2
  const footerBaseline = PNG_H - BOTTOM - 2
  const footerTextPx = px(1.9)
  const footerLineY = footerBaseline - footerTextPx - px(1.15)
  const closingBottom = footerLineY - px(1.15)
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'

  // ---------- 头部：大标题 + 深红副标题 + 浅色胶囊 + 右上角配图 ----------
  const imgW = px(27)
  const imgH = px(23)
  const imgGap = px(2.4)
  const leftW = hasImageBox ? contentW - imgW - imgGap : contentW
  const headerTop = TOP
  const titlePx = px(m.titleCqw)
  const titleLineH = Math.round(titlePx * 1.16)
  const titleMask = highlightMask(model.title, [])
  ctx.font = `900 ${titlePx}px ${SANS}`
  const titleLines = wrapWithMask(ctx, model.title, leftW - 19).slice(0, 3)
  const barH = Math.max(22, titleLines.length * titleLineH - 12)
  ctx.fillStyle = accent
  roundRect(ctx, PADX, headerTop + 6, 8, barH, 4)
  ctx.fill()
  ctx.fillStyle = ink
  let ly = headerTop
  titleLines.forEach((tl) => {
    drawRichLine(ctx, tl, titleMask, PADX + 19, ly + Math.round(titleLineH * 0.8), titlePx, accentInk, '', 0)
    ly += titleLineH
  })
  if (model.subtitle) {
    const subPx = px(m.subCqw)
    const subLineH = Math.round(subPx * 1.42)
    ctx.font = `800 ${subPx}px ${SANS}`
    const subMask = highlightMask(model.subtitle, [])
    const subLines = wrapWithMask(ctx, model.subtitle, leftW)
    ly += px(1.05)
    subLines.forEach((sl) => {
      ctx.fillStyle = accentInk
      drawRichLine(ctx, sl, subMask, PADX, ly + Math.round(subPx * 1.05), subPx, accentInk, '', 0)
      ly += subLineH
    })
  }
  if (model.meta) {
    const metaPx = px(m.metaCqw)
    const pillH = Math.round(metaPx * 2)
    const padPillX = px(1.7 * m.scale)
    const dotPx = px(0.8)
    ctx.font = `700 ${metaPx}px ${SANS}`
    const tw = ctx.measureText(model.meta).width
    const pillW = Math.min(leftW, padPillX * 2 + dotPx + 9 + tw)
    ly += px(1.05)
    ctx.fillStyle = soft
    roundRect(ctx, PADX, ly, pillW, pillH, pillH / 2)
    ctx.fill()
    ctx.fillStyle = accent
    ctx.beginPath()
    ctx.arc(PADX + padPillX + dotPx / 2, ly + pillH / 2, dotPx / 2, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = accentInk
    ctx.fillText(model.meta, PADX + padPillX + dotPx + 9, ly + pillH / 2 + Math.round(metaPx * 0.36), leftW - padPillX * 2 - dotPx - 9)
    ly += pillH
  }
  if (hasImageBox && img) drawImageInBox(ctx, img, PNG_W - PADX - imgW, headerTop, imgW, imgH, px(2.4), soft)
  const headerBottom = Math.max(ly, headerTop + (hasImageBox ? imgH : 0))

  // ---------- 全部模块：白色圆角卡片 ----------
  const cardGap = px(m.cardGapCqw)
  const cardPadY = px(m.cardPadYCqw)
  const cardPadX = px(m.cardPadXCqw)
  const innerX = PADX + cardPadX
  const innerW = contentW - cardPadX * 2
  const chipPx = Math.max(18, px(Math.max(1.75, m.chipCqw)))
  const badgePx = Math.max(16, px(Math.max(1.55, m.chipCqw * 0.92)))
  const modTitlePx = px(m.modTitleCqw)
  const bodyPx = px(m.bodyCqw)
  const bodyLineH = Math.round(bodyPx * m.lineHeight)
  const rowGap = Math.max(4, px(m.rowGapCqw))
  const gapInner = Math.max(4, px(Math.max(0.45, 0.78 * m.scale)))
  const badgeGap = 10
  const dotPx = Math.max(5, px(Math.max(0.55, badgePx / U * 0.36)))
  const closeCardPadX = Math.max(px(1.8), cardPadX)
  const closePadY = px(m.closingPadYCqw)
  const closePx = px(m.closingIconCqw)
  const closeTitlePx = px(m.closingTitleCqw)
  const closeL1Px = px(m.closingLine1Cqw)
  const closeL2Px = px(m.closingLine2Cqw)
  const closeGap = 17

  // 预计算收尾卡高度（放到底部）
  let closingH = 0
  const closeTextX = PADX + closeCardPadX + closePx + closeGap
  const closeTextW = PNG_W - PADX - closeCardPadX - closeTextX
  let closeTitleLines: Array<{ text: string; start: number }> = []
  let closeLine1: Array<{ text: string; start: number }> = []
  let closeLine2: Array<{ text: string; start: number }> = []
  const closeTitleLineH = Math.round(closeTitlePx * 1.22)
  const closeL1LineH = Math.round(closeL1Px * 1.32)
  const closeL2LineH = Math.round(closeL2Px * 1.32)
  if (model.closing) {
    ctx.font = `900 ${closeTitlePx}px ${SANS}`
    closeTitleLines = wrapWithMask(ctx, model.closing.title, closeTextW).slice(0, 3)
    if (model.closing.lines[0]) {
      ctx.font = `900 ${closeL1Px}px ${SANS}`
      closeLine1 = wrapWithMask(ctx, model.closing.lines[0], closeTextW)
    }
    if (model.closing.lines[1]) {
      ctx.font = `700 ${closeL2Px}px ${SANS}`
      closeLine2 = wrapWithMask(ctx, model.closing.lines[1], closeTextW)
    }
    const textH =
      closeTitleLines.length * closeTitleLineH +
      (closeLine1.length ? px(0.55) + closeLine1.length * closeL1LineH : 0) +
      (closeLine2.length ? px(0.32) + closeLine2.length * closeL2LineH : 0)
    closingH = Math.max(closePx, textH) + closePadY * 2
  }
  const closingY = model.closing ? closingBottom - closingH : closingBottom

  let cy = headerBottom + px(1.9)
  model.modules.forEach((mod) => {
    // 行数据与换行测量
    const rows = mod.lines.map((raw) => {
      const pair = mod.numbered ? null : splitLeadLabel(raw)
      const bodyText = pair ? pair.text : raw
      let badgeW: number
      if (mod.numbered) {
        badgeW = Math.round(badgePx * 1.28)
      } else if (pair) {
        ctx.font = `800 ${badgePx}px ${SANS}`
        badgeW = Math.round(ctx.measureText(pair.label).width + 2 * px(0.8 * m.scale))
      } else {
        badgeW = dotPx
      }
      ctx.font = `500 ${bodyPx}px ${SANS}`
      const wrapped = wrapWithMask(ctx, bodyText, innerW - badgeW - badgeGap)
      const mask = highlightMask(bodyText, mod.highlights)
      return { pair, bodyText, badgeW, wrapped, mask, height: Math.max(Math.round(badgePx * 1.3), wrapped.length * bodyLineH) }
    })
    const linesH = rows.reduce((n, r) => n + r.height, 0) + Math.max(0, rows.length - 1) * rowGap
    const headRowH = Math.max(Math.round(chipPx * 1.78), Math.round(modTitlePx * 1.24))
    const cardH = cardPadY * 2 + headRowH + (rows.length ? gapInner + linesH : 0)
    drawWhiteCard(ctx, PADX, cy, contentW, cardH, px(2.7))

    // 卡片标题行：浅色标签块 + 红色竖条 + 黑色粗体标题
    const chipH = Math.round(chipPx * 1.78)
    const chipPadX = px(1.05 * m.scale)
    const chipIcon = Math.round(chipPx * 1.02)
    ctx.font = `800 ${chipPx}px ${SANS}`
    const labelW = ctx.measureText(mod.label).width
    const chipW = chipPadX * 2 + chipIcon + 6 + labelW
    const headMidY = cy + cardPadY + headRowH / 2
    ctx.fillStyle = soft
    roundRect(ctx, innerX, headMidY - chipH / 2, chipW, chipH, px(0.85))
    ctx.fill()
    drawLineIcon(ctx, mod.icon, innerX + chipPadX, headMidY - chipIcon / 2, chipIcon, accentInk)
    ctx.fillStyle = accentInk
    ctx.textAlign = 'left'
    ctx.fillText(mod.label, innerX + chipPadX + chipIcon + 6, headMidY + Math.round(chipPx * 0.35))
    const barX = innerX + chipW + 10
    ctx.fillStyle = accent
    roundRect(ctx, barX, headMidY - headRowH * 0.36, 5, headRowH * 0.72, 3)
    ctx.fill()
    const titleX = barX + 5 + 10
    ctx.font = `900 ${modTitlePx}px ${SANS}`
    ctx.fillStyle = ink
    const titleAvail = innerX + innerW - titleX
    const titleText = mod.title
    if (ctx.measureText(titleText).width <= titleAvail) {
      ctx.fillText(titleText, titleX, headMidY + Math.round(modTitlePx * 0.36))
    } else {
      let clipped = ''
      for (const ch of Array.from(titleText)) {
        if (ctx.measureText(`${clipped}${ch}…`).width > titleAvail) break
        clipped += ch
      }
      ctx.fillText(`${clipped}…`, titleX, headMidY + Math.round(modTitlePx * 0.36))
    }

    // 要点行
    let ry = cy + cardPadY + headRowH + gapInner
    rows.forEach((r, ri) => {
      const rowTop = ry
      if (mod.numbered) {
        const d = Math.round(badgePx * 1.28)
        const ccy = rowTop + Math.round(bodyLineH / 2)
        ctx.fillStyle = soft
        ctx.beginPath()
        ctx.arc(innerX + d / 2, ccy, d / 2, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = accentInk
        ctx.font = `800 ${badgePx}px ${SANS}`
        ctx.textAlign = 'center'
        ctx.fillText(String(ri + 1), innerX + d / 2, ccy + Math.round(badgePx * 0.36))
        ctx.textAlign = 'left'
      } else if (r.pair) {
        const ph = Math.round(badgePx * 1.62)
        const pw = r.badgeW
        const pyTop = rowTop + Math.round((bodyLineH - ph) / 2)
        ctx.fillStyle = soft
        roundRect(ctx, innerX, pyTop, pw, ph, px(0.65))
        ctx.fill()
        ctx.fillStyle = accentInk
        ctx.font = `800 ${badgePx}px ${SANS}`
        ctx.textAlign = 'center'
        ctx.fillText(r.pair.label, innerX + pw / 2, pyTop + ph / 2 + Math.round(badgePx * 0.36))
        ctx.textAlign = 'left'
      } else {
        ctx.fillStyle = accent
        ctx.beginPath()
        ctx.arc(innerX + dotPx / 2, rowTop + Math.round(bodyLineH * 0.52), dotPx / 2, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.font = `500 ${bodyPx}px ${SANS}`
      ctx.fillStyle = K_TEXT
      r.wrapped.forEach((wl, wi) => {
        drawRichLine(ctx, wl, r.mask, innerX + r.badgeW + badgeGap, rowTop + wi * bodyLineH + Math.round(bodyLineH * 0.72), bodyPx, accentInk, '', 0)
      })
      ry += r.height + rowGap
    })
    cy += cardH + cardGap
  })

  // ---------- 收尾金句卡 ----------
  if (model.closing) {
    drawWhiteCard(ctx, PADX, closingY, contentW, closingH, px(2.7))
    const boxY = closingY + (closingH - closePx) / 2
    ctx.fillStyle = soft
    roundRect(ctx, PADX + closeCardPadX, boxY, closePx, closePx, px(1.8))
    ctx.fill()
    const iconSize = Math.round(closePx * 0.5)
    drawLineIcon(ctx, model.closing.icon, PADX + closeCardPadX + (closePx - iconSize) / 2, boxY + (closePx - iconSize) / 2, iconSize, accentInk)
    const textH =
      closeTitleLines.length * closeTitleLineH +
      (closeLine1.length ? px(0.55) + closeLine1.length * closeL1LineH : 0) +
      (closeLine2.length ? px(0.32) + closeLine2.length * closeL2LineH : 0)
    let ty = closingY + (closingH - textH) / 2
    ctx.fillStyle = ink
    ctx.font = `900 ${closeTitlePx}px ${SANS}`
    closeTitleLines.forEach((tl, i) => {
      drawRichLine(ctx, tl, highlightMask(model.closing!.title, []), closeTextX, ty + i * closeTitleLineH + Math.round(closeTitleLineH * 0.8), closeTitlePx, accentInk, '', 0)
    })
    ty += closeTitleLines.length * closeTitleLineH
    if (closeLine1.length) {
      ty += px(0.55)
      ctx.fillStyle = accentInk
      ctx.font = `900 ${closeL1Px}px ${SANS}`
      const mk = highlightMask(model.closing.lines[0] ?? '', [])
      closeLine1.forEach((l, i) => {
        drawRichLine(ctx, l, mk, closeTextX, ty + i * closeL1LineH + Math.round(closeL1LineH * 0.78), closeL1Px, accentInk, '', 0)
      })
      ty += closeLine1.length * closeL1LineH
    }
    if (closeLine2.length) {
      ty += px(0.32)
      ctx.fillStyle = accentInk
      ctx.font = `700 ${closeL2Px}px ${SANS}`
      const mk = highlightMask(model.closing.lines[1] ?? '', [])
      closeLine2.forEach((l, i) => {
        drawRichLine(ctx, l, mk, closeTextX, ty + i * closeL2LineH + Math.round(closeL2LineH * 0.78), closeL2Px, accentInk, '', 0)
      })
    }
  }

  // ---------- 页脚 ----------
  ctx.strokeStyle = K_HAIR
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(PADX, footerLineY)
  ctx.lineTo(PNG_W - PADX, footerLineY)
  ctx.stroke()
  ctx.font = `500 ${footerTextPx}px ${SANS}`
  ctx.fillStyle = K_SUB
  ctx.textAlign = 'left'
  ctx.fillText('银行人考证成长', PADX, footerBaseline)
  ctx.textAlign = 'right'
  ctx.fillText(`共 ${model.modules.length} 个知识模块 · 一页看懂全部信息`, PNG_W - PADX, footerBaseline)
  ctx.textAlign = 'left'
}

/** 导出「总图（信息全览）」为 1080×1440 Canvas */
export async function renderOverviewCanvas(model: OverviewModel): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas')
  canvas.width = PNG_W
  canvas.height = PNG_H
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('当前浏览器不支持 Canvas')
  const pal = paletteMeta(model.palette)
  const img = model.imageUrl ? await loadImage(model.imageUrl) : null
  drawOverviewCard(ctx, model, pal, img)
  return canvas
}

/** 下载「总图」PNG */
export async function downloadOverviewPng(model: OverviewModel, fileName = '小红书总图_信息全览.png'): Promise<void> {
  const canvas = await renderOverviewCanvas(model)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('导出 PNG 失败（画布为空）')
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  window.setTimeout(() => URL.revokeObjectURL(url), 3000)
}

export async function downloadCardPng(card: XhsCardPlan, index: number, total: number, fileName?: string): Promise<void> {
  const canvas = await renderCardCanvas(card, index, total)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('导出 PNG 失败（画布为空）')
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName ?? `小红书图集_${String(index + 1).padStart(2, '0')}.png`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  window.setTimeout(() => URL.revokeObjectURL(url), 3000)
}

/** 组装发布文案包（标题 / 封面 / 正文 / 话题 / 图集脚本 / 事实来源） */
export function buildXhsPackText(article: Article, cards: XhsCardPlan[]): string {
  const lines: string[] = []
  lines.push('================ 小红书发布文案包 ================')
  lines.push(`【标题】${article.title}（${Array.from(article.title).length}/20 字）`)
  lines.push(`【封面标题】${(article.xhs?.coverTitle ?? article.title).replace(/\n/g, ' / ')}`)
  lines.push('')
  lines.push('【正文】')
  lines.push(xhsBodyText(article.blocks))
  lines.push('')
  lines.push('【话题】')
  lines.push((article.xhs?.tags ?? []).map((t) => `#${t.replace(/^#/, '')}`).join(' '))
  lines.push('')
  lines.push(`【图集脚本】共 ${cards.length} 张（3:4，1080×1440）`)
  lines.push(cardsPlainText(cards))
  const ov = buildOverviewModel(cards, article.title)
  if (ov) {
    lines.push('')
    lines.push(`【总图】3:4 信息全览（1080×1440，自动汇总全部知识模块）：${ov.title}`)
    if (ov.subtitle) lines.push(ov.subtitle)
    ov.modules.forEach((m, i) => lines.push(`${i + 1}. [${m.label}] ${m.title}：${m.lines.join(' / ')}`))
    if (ov.closing) lines.push(`${ov.closing.title}${ov.closing.lines.length ? `：${ov.closing.lines.join(' ')}` : ''}`)
  }
  if (article.facts.length) {
    lines.push('')
    lines.push('【事实来源】')
    article.facts.forEach((f) => lines.push(`- ${f.claim}（${f.sourceName}）${f.sourceUrl}`))
  }
  lines.push('')
  lines.push('发布提示：小红书不提供创作者自动发布接口，请携带本文案与 PNG 图集到创作中心手动发布；')
  lines.push('请保留 AI 辅助生成标识，不添加站外导流信息，不发布承诺性收益表述。')
  return lines.join('\n')
}

/** 导出文案包 txt */
export function downloadXhsPack(article: Article, cards: XhsCardPlan[]): void {
  const content = buildXhsPackText(article, cards)
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${(article.title || '小红书笔记').replace(/[\\/:*?"<>|]/g, '_').slice(0, 30)}_文案包.txt`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  window.setTimeout(() => URL.revokeObjectURL(url), 3000)
}
