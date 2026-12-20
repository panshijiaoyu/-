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
          ctx.fillStyle = pal.paperFrom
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
    ctx.fillStyle = pal.paperFrom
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
