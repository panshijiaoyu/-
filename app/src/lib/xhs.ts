import type { Block, XhsCard } from '../types'

const CARD_MAX_CHARS = 200
const CARD_MAX_LINES = 6
const COVER_SUBTITLE_LEN = 42

/** 把 blocks 拍平成"视觉行"，用于小红书卡片分页 */
function flattenBlocks(blocks: Block[]): { text: string; weight: number }[] {
  const lines: { text: string; weight: number }[] = []
  blocks.forEach((block) => {
    switch (block.type) {
      case 'heading':
        if (block.text && block.text.trim()) lines.push({ text: block.text.trim(), weight: 1 })
        break
      case 'paragraph':
      case 'quote':
      case 'callout':
        if (block.text && block.text.trim()) lines.push({ text: block.text.trim(), weight: 1 })
        break
      case 'list':
        ;(block.items ?? [])
          .filter((item) => item.trim().length > 0)
          .forEach((item) => lines.push({ text: `· ${item.trim()}`, weight: 1 }))
        break
      case 'image':
        lines.push({ text: `［配图］${block.caption ?? ''}`.trim(), weight: 1 })
        break
      case 'divider':
        break
      default:
        break
    }
  })
  return lines
}

/** 小红书正文纯文本（用于字数统计与文案导出） */
export function xhsBodyText(blocks: Block[]): string {
  return flattenBlocks(blocks)
    .map((l) => l.text)
    .join('\n')
}

/** 正文字符数（含换行） */
export function xhsBodyLength(blocks: Block[]): number {
  return xhsBodyText(blocks).length
}

/**
 * 3:4 卡片自动分页：
 * 第 1 张为封面（标题 + 副标题），其余按字数/行数预算切分。
 */
export function paginateXhsCards(title: string, coverTitle: string, blocks: Block[]): XhsCard[] {
  const lines = flattenBlocks(blocks)
  const cards: XhsCard[] = []

  const coverMain = (coverTitle || title || '未命名笔记').trim()
  const subtitleSource = lines[0]?.text ?? ''
  const cover: XhsCard = {
    index: 0,
    kind: 'cover',
    title: coverMain,
    lines: subtitleSource ? [subtitleSource.slice(0, COVER_SUBTITLE_LEN)] : [],
  }
  cards.push(cover)

  let current: string[] = []
  let chars = 0

  const flush = () => {
    if (current.length === 0) return
    cards.push({ index: cards.length, kind: 'content', title: coverMain, lines: current })
    current = []
    chars = 0
  }

  lines.forEach(({ text }) => {
    const len = text.length
    if (current.length > 0 && (chars + len > CARD_MAX_CHARS || current.length >= CARD_MAX_LINES)) {
      flush()
    }
    current.push(text)
    chars += len
  })
  flush()

  return cards
}

/** 小红书文案导出（标题 + 正文 + 话题） */
export function buildXhsCopy(title: string, blocks: Block[], tags: string[]): string {
  const lines: string[] = []
  lines.push(`【标题】${title}`)
  lines.push('')
  lines.push('【正文】')
  lines.push(xhsBodyText(blocks))
  lines.push('')
  lines.push('【话题】')
  lines.push(tags.map((t) => `#${t.replace(/^#/, '')}`).join(' '))
  return lines.join('\n')
}
