import type { Article, Block, StyleTheme, XhsCard, XhsCardPlan } from '../types'
import { paginateXhsCards } from './xhs'

/* ------------------------------------------------------------------ *
 * 导出：把"结构化正文 + 风格 token"合成为可发布产物
 * 公众号 → 内联 style 的完整 HTML（可直接粘进公众号编辑器）
 * 小红书 → 3:4 卡片 HTML 图集（可整页截图）+ 文案 txt
 * ------------------------------------------------------------------ */

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function tok(tokens: Record<string, string>, name: string, fallback: string): string {
  const value = tokens[name]
  return value && value.trim().length > 0 ? value : fallback
}

interface StyleSet {
  primary: string
  primaryBright: string
  accent: string
  bg: string
  text: string
  muted: string
  titleAlign: string
  titleWeight: string
  titleSize: string
  titleDeco: string
  bodySize: string
  lineHeight: string
  paraIndent: string
  quoteBg: string
  quoteBorder: string
  quoteStyle: string
  quoteText: string
  radius: string
  cardBg: string
  cardBorder: string
  cardText: string
  dividerStyle: string
  dividerColor: string
  fontTitle: string
  letterSpacing: string
}

export function resolveStyleSet(theme?: StyleTheme, overrides?: Record<string, string>): StyleSet {
  const t: Record<string, string> = { ...(theme?.tokens ?? {}), ...(overrides ?? {}) }
  return {
    primary: tok(t, '--lc-primary', '#1F3A5F'),
    primaryBright: tok(t, '--lc-primary-bright', tok(t, '--lc-primary', '#1F3A5F')),
    accent: tok(t, '--lc-accent', '#C9A063'),
    bg: tok(t, '--lc-bg', '#FFFFFF'),
    text: tok(t, '--lc-text', '#1F2933'),
    muted: tok(t, '--lc-muted', '#6B7280'),
    titleAlign: tok(t, '--lc-title-align', 'center'),
    titleWeight: tok(t, '--lc-title-weight', '700'),
    titleSize: tok(t, '--lc-title-size', '24px'),
    titleDeco: tok(t, '--lc-title-deco', 'none'),
    bodySize: tok(t, '--lc-body-size', '16px'),
    lineHeight: tok(t, '--lc-line-height', '1.75'),
    paraIndent: tok(t, '--lc-para-indent', '0'),
    quoteBg: tok(t, '--lc-quote-bg', '#F5F6F8'),
    quoteBorder: tok(t, '--lc-quote-border', '#1F3A5F'),
    quoteStyle: tok(t, '--lc-quote-style', 'left-bar'),
    quoteText: tok(t, '--lc-quote-text', tok(t, '--lc-text', '#1F2933')),
    radius: tok(t, '--lc-radius', '12px'),
    cardBg: tok(t, '--lc-card-bg', '#FFFFFF'),
    cardBorder: tok(t, '--lc-card-border', '#E6E8EC'),
    cardText: tok(t, '--lc-card-text', tok(t, '--lc-text', '#1F2933')),
    dividerStyle: tok(t, '--lc-divider-style', 'solid'),
    dividerColor: tok(t, '--lc-divider-color', '#E6E8EC'),
    fontTitle: tok(t, '--lc-font-title', '"Songti SC", "Noto Serif SC", serif'),
    letterSpacing: tok(t, '--lc-letter-spacing', '0.02em'),
  }
}

/** 标题装饰（对应 CSS 中 [data-deco] 规则的内联等价实现） */
function titleDecoHtml(s: StyleSet, headingNo = '01'): string {
  const center = s.titleAlign === 'center'
  const side = center ? 'margin:14px auto 0;' : 'margin:14px 0 0;'
  switch (s.titleDeco) {
    case 'underline':
      return `<div style="width:64px;height:3px;border-radius:2px;background:${s.accent};${side}"></div>`
    case 'gradient':
      return `<div style="width:104px;height:4px;border-radius:2px;background:linear-gradient(90deg,${s.primary},${s.accent});${side}"></div>`
    case 'thin-line':
      return `<div style="width:42px;height:1px;background:${s.muted};opacity:.65;${side}"></div>`
    case 'block-tag':
      return `<div style="width:58px;height:9px;border-radius:999px;background:${s.primaryBright};${side}"></div>`
    case 'numbered':
      return `<div style="margin-top:10px;color:${s.accent};font-size:12px;letter-spacing:.06em;border-top:1px solid ${s.cardBorder};padding-top:16px">No.${escapeHtml(headingNo)}</div>`
    case 'double':
      return ''
    default:
      return ''
  }
}

function renderBlockInline(block: Block, s: StyleSet): string {
  switch (block.type) {
    case 'heading':
      return `<h2 style="font-family:${s.fontTitle};color:${s.primary};font-size:1.16em;font-weight:700;line-height:1.45;margin:26px 0 12px;padding-left:12px;border-left:4px solid ${s.accent};">${escapeHtml(block.text ?? '')}</h2>`

    case 'paragraph':
      return `<p style="margin:0 0 16px;text-indent:${s.paraIndent};color:${s.text};font-size:${s.bodySize};line-height:${s.lineHeight};">${escapeHtml(block.text ?? '').replace(/\n/g, '<br/>')}</p>`

    case 'quote': {
      const isHairline = s.quoteStyle === 'hairline'
      const border = isHairline
        ? `border-top:1px solid ${s.accent};border-bottom:1px solid ${s.accent};border-left:none;padding:18px 4px;text-align:center;border-radius:0;`
        : `border-left:4px solid ${s.quoteBorder};padding:14px 16px;border-radius:${s.quoteStyle === 'card' ? s.radius : '4px'};`
      return `<blockquote style="margin:18px 0;background:${s.quoteBg};color:${s.quoteText};${border}font-size:.96em;line-height:1.75;">${escapeHtml(block.text ?? '')}</blockquote>`
    }

    case 'list': {
      const items = (block.items ?? [])
        .map(
          (item) =>
            `<li style="margin:0 0 8px;padding-left:14px;text-indent:-14px;color:${s.text};"><span style="color:${s.accent};">•</span> ${escapeHtml(item)}</li>`,
        )
        .join('')
      return `<ul style="list-style:none;margin:0 0 16px;padding-left:4px;">${items}</ul>`
    }

    case 'callout':
      return `<div style="margin:18px 0;background:${s.cardBg};color:${s.cardText};border:1px solid ${s.cardBorder};border-left:3px solid ${s.accent};border-radius:${s.radius};padding:14px 16px;font-size:.95em;line-height:${s.lineHeight};">${escapeHtml(block.text ?? '')}</div>`

    case 'image': {
      const inner = block.imageUrl
        ? `<img src="${escapeHtml(block.imageUrl)}" style="display:block;width:100%;max-height:320px;object-fit:cover;"/>`
        : `<div style="height:132px;display:flex;align-items:center;justify-content:center;color:${s.muted};font-size:13px;letter-spacing:.08em;">配图占位</div>`
      const cap = block.caption
        ? `<div style="padding:8px 12px;font-size:12.5px;color:${s.muted};text-align:center;border-top:1px solid ${s.cardBorder};">${escapeHtml(block.caption)}</div>`
        : ''
      return `<div style="margin:18px 0;border:1px solid ${s.cardBorder};border-radius:${s.radius};background:${s.cardBg};overflow:hidden;">${inner}${cap}</div>`
    }

    case 'divider': {
      const border =
        s.dividerStyle === 'double'
          ? `border-top:3px double ${s.accent};`
          : s.dividerStyle === 'dashed'
            ? `border-top:1px dashed ${s.muted};`
            : s.dividerStyle === 'hairline'
              ? `border-top:1px solid ${s.accent};`
              : `border-top:1px solid ${s.dividerColor};`
      return `<hr style="border:none;${border}margin:24px 0;height:0;"/>`
    }

    default:
      return ''
  }
}

/** AI 辅助生成标识文案（基于真实复核状态生成，调用方传入） */
export function buildAiLabelText(article: Article, template: string): string {
  const reviewed = ['HUMAN_REVIEWED', 'READY', 'SCHEDULED', 'PUBLISHED'].includes(article.status)
  const state = reviewed ? '已经过人工复核' : '尚未完成人工复核'
  const rendered = template
    .replace(/\{state\}/g, state)
    .replace(/\{status\}/g, reviewed ? '已通过人工复核' : '待复核')
  return rendered
}

/**
 * 公众号正文容器（section）的内联样式串。
 * 单一真源：完整导出 HTML 与「复制到公众号」片段共用，避免两份样式串漂移。
 */
function wechatSectionStyle(s: StyleSet): string {
  return `max-width:677px;margin:0 auto;background:${s.bg};color:${s.text};font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;font-size:${s.bodySize};line-height:${s.lineHeight};letter-spacing:${s.letterSpacing};padding:30px 28px 34px;border-radius:${s.radius};`
}

/**
 * 公众号正文内容（渲染后的块 + AI 标识），不含标题与装饰线。
 * 单一真源：完整导出 HTML 与「复制到公众号」片段共用。
 */
function wechatBodyInner(article: Article, s: StyleSet, aiLabelText: string): string {
  const blocksHtml = article.blocks.map((b) => renderBlockInline(b, s)).join('\n')
  const aiLabel = article.aiLabel
    ? `<div style="margin-top:22px;padding-top:12px;border-top:1px dashed ${s.cardBorder};color:${s.muted};font-size:12px;text-align:center;letter-spacing:.02em;">${escapeHtml(aiLabelText)}</div>`
    : ''
  return `${blocksHtml}\n${aiLabel}`
}

/** 公众号：可发布的完整 HTML（内联样式） */
export function buildWechatHtml(article: Article, theme: StyleTheme | undefined, aiLabelText: string): string {
  const s = resolveStyleSet(theme, article.styleOverrides)
  const titleBorder = s.titleDeco === 'double' ? `border-bottom:3px double ${s.accent};padding-bottom:12px;` : ''

  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${escapeHtml(article.title)}</title>
</head>
<body style="margin:0;padding:24px 16px;background:${s.bg};">
<section style="${wechatSectionStyle(s)}">
<h1 style="font-family:${s.fontTitle};color:${s.primary};font-size:${s.titleSize};font-weight:${s.titleWeight};text-align:${s.titleAlign};line-height:1.36;letter-spacing:${s.letterSpacing};margin:0 0 20px;${titleBorder}">${escapeHtml(article.title)}</h1>
${titleDecoHtml(s)}
${wechatBodyInner(article, s, aiLabelText)}
</section>
</body>
</html>`
}

/**
 * 公众号：正文片段（内联样式），用于「复制到公众号」。
 * 只含一个 <section> 容器（与完整导出同一份样式串）+ 渲染后的块 + AI 标识；
 * 不含 doctype/html/head/body，也不含 <h1> 标题与标题装饰线 ——
 * 公众号后台的标题是独立输入框，正文里再出现一遍标题会重复。
 */
export function buildWechatClipboardHtml(article: Article, theme: StyleTheme | undefined, aiLabelText: string): string {
  const s = resolveStyleSet(theme, article.styleOverrides)
  return `<section style="${wechatSectionStyle(s)}">
${wechatBodyInner(article, s, aiLabelText)}
</section>`
}

/** 公众号：正文纯文本（剪贴板的 text/plain 兜底，方便粘到不支持富文本的位置） */
export function buildWechatPlainText(article: Article): string {
  const lines: string[] = []
  for (const b of article.blocks) {
    if (b.type === 'list') {
      for (const item of b.items ?? []) {
        const text = item.trim()
        if (text) lines.push(`• ${text}`)
      }
      continue
    }
    if (b.type === 'divider') continue
    if (b.type === 'image') {
      const caption = (b.caption ?? '').trim()
      if (caption) lines.push(caption)
      continue
    }
    const text = (b.text ?? '').trim()
    if (text) lines.push(text)
  }
  return lines.join('\n\n')
}

/** 兜底方案：用隐藏的可编辑容器 + execCommand('copy') 写入富文本 */
function copyHtmlByExecCommand(html: string): boolean {
  if (typeof document === 'undefined' || typeof document.execCommand !== 'function') return false
  const holder = document.createElement('div')
  holder.setAttribute('contenteditable', 'true')
  holder.style.position = 'fixed'
  holder.style.left = '-9999px'
  holder.style.top = '0'
  holder.style.opacity = '0'
  holder.style.pointerEvents = 'none'
  holder.innerHTML = html
  document.body.appendChild(holder)
  try {
    const selection = document.getSelection()
    if (!selection) return false
    selection.removeAllRanges()
    const range = document.createRange()
    range.selectNodeContents(holder)
    selection.addRange(range)
    return document.execCommand('copy')
  } catch (err) {
    console.error('[export] execCommand copy failed', err)
    return false
  } finally {
    const selection = document.getSelection()
    if (selection) selection.removeAllRanges()
    if (holder.parentNode) holder.parentNode.removeChild(holder)
  }
}

/**
 * 复制到公众号：把排版后的正文（内联样式）写入剪贴板，公众号编辑器里直接粘贴即可保留排版。
 * 纯浏览器 API，无依赖；SSR / 无 document 环境或剪贴板被拒时返回 false（不抛错）。
 */
export async function copyWechatForMp(
  article: Article,
  theme: StyleTheme | undefined,
  aiLabelText: string,
): Promise<boolean> {
  if (typeof document === 'undefined' || typeof navigator === 'undefined') return false
  const html = buildWechatClipboardHtml(article, theme, aiLabelText)
  const plain = buildWechatPlainText(article)

  // 1) 首选：异步剪贴板写入 text/html（+ text/plain 兜底）
  try {
    const clipboard = navigator.clipboard
    if (
      clipboard &&
      typeof clipboard.write === 'function' &&
      typeof ClipboardItem !== 'undefined'
    ) {
      const item = new ClipboardItem({
        'text/html': new Blob([html], { type: 'text/html' }),
        'text/plain': new Blob([plain], { type: 'text/plain' }),
      })
      await clipboard.write([item])
      return true
    }
  } catch (err) {
    console.error('[export] clipboard.write failed, fallback to execCommand', err)
  }

  // 2) 兜底：隐藏 contentEditable 容器 + execCommand('copy')（保留富文本）
  try {
    if (copyHtmlByExecCommand(html)) return true
  } catch (err) {
    console.error('[export] execCommand copy failed', err)
  }

  // 3) 最后兜底：只写纯文本
  try {
    const clipboard = navigator.clipboard
    if (clipboard && typeof clipboard.writeText === 'function') {
      await clipboard.writeText(plain)
      return true
    }
  } catch (err) {
    console.error('[export] clipboard.writeText failed', err)
  }

  return false
}

/** 小红书：3:4 卡片 HTML 图集（单文件，方便整页截图/分批导出） */
export function buildXhsCardsHtml(article: Article, theme: StyleTheme | undefined, cards: XhsCard[]): string {
  const s = resolveStyleSet(theme, article.styleOverrides)
  const brand = '银行人考证与职业成长'

  const cardsHtml = cards
    .map((card) => {
      const lines = card.lines
        .map(
          (line) =>
            `<p style="margin:0 0 10px;font-size:${card.kind === 'cover' ? '14px' : '15px'};line-height:1.7;color:${card.kind === 'cover' ? s.muted : s.text};">${escapeHtml(line)}</p>`,
        )
        .join('')
      const body =
        card.kind === 'cover'
          ? `<h2 style="margin:0 0 18px;font-family:${s.fontTitle};font-size:30px;line-height:1.32;color:${s.primary};font-weight:800;letter-spacing:.02em;">${escapeHtml(card.title)}</h2>${lines}`
          : `<div style="margin:0 0 12px;width:32px;height:3px;background:${s.accent};border-radius:2px;"></div>${lines}`
      return `<div style="width:300px;height:400px;border-radius:18px;overflow:hidden;display:flex;flex-direction:column;background:${s.bg};border:1px solid rgba(16,24,40,.08);box-shadow:0 6px 18px rgba(16,24,40,.08);">
<div style="height:10px;background:linear-gradient(90deg,${s.primary},${s.primaryBright});flex:none;"></div>
<div style="flex:1;padding:26px 24px 0;overflow:hidden;">${body}</div>
<div style="flex:none;padding:12px 24px 18px;display:flex;justify-content:space-between;font-size:11px;color:${s.muted};letter-spacing:.06em;"><span>${escapeHtml(brand)}</span><span>${card.index + 1} / ${cards.length}</span></div>
</div>`
    })
    .join('\n')

  return `<!doctype html>
<html lang="zh-CN">
<head><meta charset="utf-8"/><title>${escapeHtml(article.title)} · 小红书图集</title></head>
<body style="margin:0;padding:32px;background:#F5F6F8;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;">
<h1 style="max-width:980px;margin:0 auto 20px;font-size:18px;color:#1F3A5F;">${escapeHtml(article.title)} · 小红书图集（3:4）</h1>
<div style="max-width:980px;margin:0 auto;display:flex;flex-wrap:wrap;gap:20px;">
${cardsHtml}
</div>
</body>
</html>`
}

/** 触发浏览器下载 */
export function downloadFile(filename: string, content: string, mime = 'text/html;charset=utf-8'): void {
  try {
    const blob = new Blob([content], { type: mime })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.setTimeout(() => URL.revokeObjectURL(url), 2000)
  } catch (err) {
    console.error('[export] download failed', err)
  }
}

export function safeFileName(title: string): string {
  const cleaned = title.replace(/[\\/:*?"<>|]/g, '_').trim()
  return cleaned.length > 0 ? cleaned.slice(0, 40) : 'untitled'
}

/** 公众号导出入口 */
export function exportWechatHtml(article: Article, theme: StyleTheme | undefined, aiLabelText: string): void {
  const html = buildWechatHtml(article, theme, aiLabelText)
  downloadFile(`${safeFileName(article.title)}_公众号.html`, html)
}

/** 小红书：精细化图集（xhs.cards，含 AI 场景配图）导出为单文件 HTML 图集 */
export function buildXhsPlanHtml(article: Article, theme: StyleTheme | undefined, cards: XhsCardPlan[]): string {
  const s = resolveStyleSet(theme, article.styleOverrides)
  const total = cards.length
  const cardsHtml = cards
    .map((card, i) => {
      const lines = card.lines
        .filter((l) => l.trim())
        .slice(0, card.kind === 'cover' ? 2 : 4)
        .map((line) => `<p style="margin:0 0 8px;font-size:14px;line-height:1.6;color:#fff;">${escapeHtml(line)}</p>`)
        .join('')
      const bg = card.imageUrl
        ? `background:#101828 url('${escapeHtml(card.imageUrl)}') center/cover no-repeat;`
        : `background:linear-gradient(160deg,${s.primary},${s.primaryBright});`
      return `<div style="position:relative;width:300px;height:400px;border-radius:18px;overflow:hidden;box-shadow:0 6px 18px rgba(16,24,40,.12);${bg}">
  <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(10,18,32,.06) 0%,rgba(10,18,32,.45) 48%,rgba(10,18,32,.92) 100%);"></div>
  <div style="position:absolute;left:22px;right:22px;top:20px;display:flex;justify-content:space-between;font-size:11px;letter-spacing:.1em;color:rgba(255,255,255,.82);"><span>银行人考证成长 · 知识卡片</span><span>${String(i + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}</span></div>
  <div style="position:absolute;left:22px;right:22px;bottom:54px;">
    <div style="width:38px;height:5px;border-radius:3px;background:${s.accent};margin-bottom:14px;"></div>
    <h3 style="margin:0 0 10px;font-size:${card.kind === 'cover' ? 26 : 20}px;line-height:1.3;font-weight:800;color:#fff;white-space:pre-line;">${escapeHtml(card.title)}</h3>
    ${lines}
  </div>
  <div style="position:absolute;left:22px;right:22px;bottom:18px;display:flex;justify-content:space-between;font-size:11px;color:rgba(255,255,255,.72);border-top:1px solid rgba(255,255,255,.2);padding-top:10px;"><span>银行人考证成长</span><span>${i === 0 ? '滑动查看 →' : '收藏 · 转给需要的同事'}</span></div>
</div>`
    })
    .join('\n')

  return `<!doctype html>
<html lang="zh-CN">
<head><meta charset="utf-8"/><title>${escapeHtml(article.title)} · 小红书图集</title></head>
<body style="margin:0;padding:32px;background:#F5F6F8;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;">
<h1 style="max-width:980px;margin:0 auto 20px;font-size:18px;color:#1F3A5F;">${escapeHtml(article.title)} · 小红书图集（3:4 · 共 ${total} 张）</h1>
<div style="max-width:980px;margin:0 auto;display:flex;flex-wrap:wrap;gap:20px;">
${cardsHtml}
</div>
</body>
</html>`
}

/** 小红书导出入口：图集 HTML（优先使用精细化图集）+ 文案 txt（由调用方写入） */
export function exportXhsBundle(article: Article, theme: StyleTheme | undefined): void {
  const plan = article.xhs?.cards
  const html = plan && plan.length > 0
    ? buildXhsPlanHtml(article, theme, plan)
    : buildXhsCardsHtml(article, theme, paginateXhsCards(article.title, article.xhs?.coverTitle ?? article.title, article.blocks))
  downloadFile(`${safeFileName(article.title)}_小红书卡片.html`, html)
}
