import type { Article, XhsCardPlan } from '../types'
import { CARD_KIND_LABEL, cardsPlainText, paletteMeta, sceneMeta, XHS_KICKER } from './xhsDesign'
import { xhsBodyText } from './xhs'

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
 * 米白低饱和纸面 + 浅色标签块 + 黑色大标题 + 重点词高亮 + 白色圆角卡片分区
 * + 浅色小贴士框 + 简约线性扁平图标 + 模块化排版（与 XhsCardView 视觉口径一致）
 * ------------------------------------------------------------------ */
const K_INK = '#1D2129'
const K_TEXT = '#2C313A'
const K_SUB = 'rgba(29,33,41,0.56)'
const K_HAIR = 'rgba(29,33,41,0.07)'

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
      ctx.fillStyle = hlBg
      roundRect(ctx, cx - 2, y - size * 0.9, w + 6, size * 1.14, hlRadius)
      ctx.fill()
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

function drawKnowledgeCard(
  ctx: CanvasRenderingContext2D,
  card: XhsCardPlan,
  index: number,
  total: number,
  pal: ReturnType<typeof paletteMeta>,
  img: HTMLImageElement | null,
): void {
  const cover = card.kind === 'cover'
  const hasImage = Boolean(img)
  const accent = pal.accent
  const accentInk = pal.accentInk ?? pal.accent
  const soft = pal.accentSoft

  // ---------- 底层：米白低饱和纸面（无复杂装饰） ----------
  const bg = ctx.createLinearGradient(0, 0, PNG_W * 0.55, PNG_H)
  bg.addColorStop(0, pal.paperFrom)
  bg.addColorStop(1, pal.paperTo)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, PNG_W, PNG_H)
  const glow = ctx.createRadialGradient(PNG_W * 0.96, 40, 10, PNG_W * 0.96, 40, 460)
  glow.addColorStop(0, pal.glow)
  glow.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.save()
  ctx.globalAlpha = 0.5
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, PNG_W, 560)
  ctx.restore()

  const PAD = 67
  const contentW = PNG_W - PAD * 2
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'

  // ---------- 顶栏：栏目标识 + 页码浅色标签块 ----------
  ctx.fillStyle = accent
  roundRect(ctx, PAD, 88, 19, 19, 6)
  ctx.fill()
  ctx.fillStyle = K_SUB
  ctx.font = `700 25px ${SANS}`
  ctx.fillText(XHS_KICKER, PAD + 32, 106)
  const pageText = `${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`
  ctx.font = `800 23px ${SANS}`
  const pillW = ctx.measureText(pageText).width + 46
  ctx.fillStyle = soft
  roundRect(ctx, PNG_W - PAD - pillW, 78, pillW, 44, 22)
  ctx.fill()
  ctx.fillStyle = accentInk
  ctx.textAlign = 'center'
  ctx.fillText(pageText, PNG_W - PAD - pillW / 2, 106)
  ctx.textAlign = 'left'

  let y = 134
  // ---------- 配图（如有）：顶部圆角图框 ----------
  if (hasImage && img) {
    const panelH = cover ? 280 : 248
    ctx.save()
    roundRect(ctx, PAD, y, contentW, panelH, 32)
    ctx.clip()
    ctx.fillStyle = soft
    ctx.fillRect(PAD, y, contentW, panelH)
    const scale = Math.max(contentW / img.naturalWidth, panelH / img.naturalHeight)
    const iw = img.naturalWidth * scale
    const ih = img.naturalHeight * scale
    ctx.drawImage(img, PAD + (contentW - iw) / 2, y + (panelH - ih) * 0.34, iw, ih)
    ctx.restore()
    ctx.strokeStyle = K_HAIR
    ctx.lineWidth = 1.5
    roundRect(ctx, PAD, y, contentW, panelH, 32)
    ctx.stroke()
    y += panelH + 26
  }

  const moduleLabel = card.moduleLabel ?? (cover ? '本期干货' : '核心要点')
  const moduleIcon = card.moduleIcon ?? (cover ? 'spark' : 'list')
  const numbered = card.numbered === true
  const highlights = (card.highlights ?? []).filter(Boolean)
  const lines = card.lines
    .map((l) => String(l ?? '').trim())
    .filter(Boolean)
    .slice(0, cover ? 2 : hasImage ? 3 : 4)

  // ---------- 尺寸计算 ----------
  const titleText = String(card.title ?? '').trim() || '未命名卡片'
  const titleLen = titleText.replace(/\s+/g, '').length
  const kFactor = titleLen > 16 ? 0.62 : titleLen > 12 ? 0.74 : titleLen > 9 ? 0.84 : titleLen > 6 ? 0.93 : 1
  const kBase = cover ? (hasImage ? 8.8 : 10.2) : hasImage ? 7.4 : 8.6
  const titlePx = Math.max(56, Math.round(kBase * kFactor * 10.8))
  const titleLineH = Math.round(titlePx * 1.24)
  ctx.font = `900 ${titlePx}px ${SANS}`
  const titleLines = wrapWithMask(ctx, titleText, contentW - 6).slice(0, 2)
  const titleMask = highlightMask(titleText, highlights)

  const bodyPx = Math.round(3.1 * 10.8)
  const bodyLineH = Math.round(bodyPx * 1.5)
  const rowGap = lines.length > 3 ? 18 : 22
  ctx.font = `500 ${bodyPx}px ${SANS}`
  let textMaxW = contentW - 56 - 42
  const wrappedRows = lines.map((l) => wrapWithMask(ctx, l, textMaxW))
  const cardPadY = 27
  const rowGapSum = Math.max(0, lines.length - 1) * rowGap
  const cardH = lines.length
    ? cardPadY * 2 +
      wrappedRows.reduce((n, r) => n + r.length * bodyLineH, 0) +
      rowGapSum +
      (lines.length - 1) * 6
    : 0

  const tipText = String(card.tip ?? '').trim()
  const tipPx = Math.round(2.5 * 10.8)
  const tipLineH = Math.round(tipPx * 1.46)
  const tipLabel = '小贴士'
  let tipLines: string[] = []
  let tipLabelW = 0
  const tipInnerW = contentW - 52 - 36 - 16
  if (tipText) {
    ctx.font = `800 ${tipPx}px ${SANS}`
    tipLabelW = ctx.measureText(tipLabel).width + 10
    ctx.font = `500 ${tipPx}px ${SANS}`
    // 首行让出「小贴士」标签宽度
    const firstMax = tipInnerW - tipLabelW
    let line = ''
    let first = true
    for (const ch of Array.from(tipText)) {
      const limit = first ? firstMax : tipInnerW
      if (line && ctx.measureText(line + ch).width > limit) {
        tipLines.push(line)
        line = ch
        first = false
      } else {
        line += ch
      }
    }
    if (line) tipLines.push(line)
  }
  const tipH = tipText ? 40 + Math.max(1, tipLines.length) * tipLineH : 0

  // ---------- 垂直居中 ----------
  const blockH =
    46 +
    (cover ? 16 : 18) +
    titleLines.length * titleLineH +
    (cardH ? 24 + cardH : 0) +
    (tipH ? 22 + tipH : 0)
  const footerLineY = PNG_H - 100
  const availTop = y
  const availBottom = footerLineY - 18
  let cy = availTop + Math.max(6, Math.round((availBottom - availTop - blockH) / 2))

  // ---------- 浅色标签块（模块图标 + 文案） ----------
  ctx.font = `800 24px ${SANS}`
  const labelW = ctx.measureText(moduleLabel).width
  const pillHeight = 46
  const labelPillW = labelW + 30 * 1 + 12 + 44
  ctx.fillStyle = soft
  roundRect(ctx, PAD, cy, labelPillW, pillHeight, 23)
  ctx.fill()
  drawLineIcon(ctx, moduleIcon, PAD + 20, cy + 8, 30, accentInk)
  ctx.fillStyle = accentInk
  ctx.textAlign = 'left'
  ctx.fillText(moduleLabel, PAD + 20 + 30 + 12, cy + 31)
  cy += pillHeight + (cover ? 16 : 18)

  // ---------- 黑色大标题 + 重点词高亮 ----------
  ctx.font = `900 ${titlePx}px ${SANS}`
  ctx.fillStyle = K_INK
  titleLines.forEach((tl) => {
    drawRichLine(ctx, tl, titleMask, PAD, cy + Math.round(titleLineH * 0.78), titlePx, accentInk, soft, 10)
    cy += titleLineH
  })

  // ---------- 白色圆角卡片分区（模块要点） ----------
  if (lines.length) {
    cy += 24
    const cardX = PAD
    const cardTop = cy
    ctx.save()
    ctx.shadowColor = 'rgba(29,33,41,0.06)'
    ctx.shadowBlur = 18
    ctx.shadowOffsetY = 8
    ctx.fillStyle = '#FFFFFF'
    roundRect(ctx, cardX, cardTop, contentW, cardH, 30)
    ctx.fill()
    ctx.restore()
    ctx.strokeStyle = K_HAIR
    ctx.lineWidth = 1.5
    roundRect(ctx, cardX, cardTop, contentW, cardH, 30)
    ctx.stroke()

    let ry = cardTop + cardPadY
    lines.forEach((rawLine, rowIndex) => {
      const rowMask = highlightMask(rawLine, highlights)
      const rowTop = ry
      wrappedRows[rowIndex].forEach((wl, wi) => {
        if (wi === 0) {
          // 左侧标记：步骤编号圆点 / 勾选浅色方块
          if (numbered) {
            ctx.fillStyle = soft
            ctx.beginPath()
            ctx.arc(cardX + 28 + 21, rowTop + 24, 21, 0, Math.PI * 2)
            ctx.fill()
            ctx.fillStyle = accentInk
            ctx.font = `800 24px ${SANS}`
            ctx.textAlign = 'center'
            ctx.fillText(String(rowIndex + 1), cardX + 28 + 21, rowTop + 33)
            ctx.textAlign = 'left'
          } else {
            ctx.fillStyle = soft
            roundRect(ctx, cardX + 28, rowTop + 5, 32, 32, 10)
            ctx.fill()
            drawLineIcon(ctx, 'check', cardX + 34, rowTop + 11, 20, accentInk)
          }
        }
        ctx.font = `500 ${bodyPx}px ${SANS}`
        ctx.fillStyle = K_TEXT
        drawRichLine(ctx, { text: wl.text, start: wi === 0 ? 0 : wl.start }, rowMask, cardX + 28 + 42, ry + Math.round(bodyPx * 1.12), bodyPx, accentInk, soft, 8)
        ry += bodyLineH
      })
      ry += rowGap + (rowIndex < lines.length - 1 ? 6 : 0)
    })
    cy += cardH
  }

  // ---------- 浅色小贴士框 ----------
  if (tipText) {
    cy += 22
    ctx.fillStyle = soft
    roundRect(ctx, PAD, cy, contentW, tipH, 26)
    ctx.fill()
    ctx.strokeStyle = withAlpha(accent, 0.16)
    ctx.lineWidth = 1.5
    roundRect(ctx, PAD, cy, contentW, tipH, 26)
    ctx.stroke()
    drawLineIcon(ctx, 'tip', PAD + 26, cy + 22, 36, accentInk)
    ctx.font = `800 ${tipPx}px ${SANS}`
    ctx.fillStyle = accentInk
    ctx.fillText(tipLabel, PAD + 26 + 36 + 14, cy + 20 + tipPx)
    ctx.font = `500 ${tipPx}px ${SANS}`
    ctx.fillStyle = K_TEXT
    tipLines.forEach((tl, i) => {
      const tx = i === 0 ? PAD + 26 + 36 + 14 + tipLabelW : PAD + 26 + 36 + 14
      ctx.fillText(tl, tx, cy + 20 + tipPx + i * tipLineH)
    })
    cy += tipH
  }

  // ---------- 页脚 ----------
  ctx.strokeStyle = K_HAIR
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(PAD, footerLineY)
  ctx.lineTo(PNG_W - PAD, footerLineY)
  ctx.stroke()
  ctx.font = `500 23px ${SANS}`
  ctx.fillStyle = K_SUB
  ctx.textAlign = 'left'
  ctx.fillText('银行人考证成长', PAD, PNG_H - 56)
  ctx.textAlign = 'right'
  ctx.fillText(cover ? '滑动查看 →' : '收藏 · 转给需要的同事', PNG_W - PAD, PNG_H - 56)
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
