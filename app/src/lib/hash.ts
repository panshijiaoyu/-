import type { Article, Block, FactItem, XhsNote } from '../types'

/**
 * 内容指纹（djb2 变体）：用于判断"正文是否发生实质变更"。
 * 只需碰撞概率足够低即可，不用于安全场景。
 */
export function hashContent(input: string): string {
  let hash = 5381
  for (let i = 0; i < input.length; i += 1) {
    hash = ((hash << 5) + hash + input.charCodeAt(i)) | 0
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}

/** 把 blocks 归一化成稳定的字符串（顺序敏感、忽略 id） */
export function serializeBlocks(blocks: Block[]): string {
  return blocks
    .map((b) => {
      const parts = [
        b.type,
        b.text ?? '',
        (b.items ?? []).join('\u0001'),
        b.caption ?? '',
        b.imageUrl ?? '',
      ]
      return parts.join('\u0002')
    })
    .join('\u0003')
}

/** 把 facts 归一化成稳定字符串（顺序敏感、忽略 id 与时间戳） */
export function serializeFacts(facts: FactItem[]): string {
  return facts
    .map((f) => [f.claim, f.sourceName, f.sourceUrl, f.status, f.anchor].join('\u0002'))
    .join('\u0003')
}

/**
 * 小红书内容的"文本指纹"部分：只覆盖会改变读者看到信息的字段（封面标题 / 话题 / 卡片文案）。
 * 版式、场景、图片地址、生图提示词、生成状态属于视觉与派生素材，不参与指纹——
 * 调整版式或重新生成配图不会导致文章回退草稿、不会消耗退回次数。
 */
export function serializeXhs(xhs?: XhsNote): string {
  if (!xhs) return ''
  const cards = (xhs.cards ?? []).map((c) => [c.kind, c.title, c.lines.join('\u0001')].join('\u0002')).join('\u0003')
  return `${xhs.coverTitle}|${xhs.tags.join(',')}|${cards}`
}

/**
 * 文章内容指纹：覆盖全部"结构性字段"——
 * title / platform / blocks / xhs（文本部分）/ facts / aiLabel。
 * 任一字段变化都会导致指纹变化，从而触发"核查结论失效"。
 */
export function fingerprintArticle(article: {
  title: string
  platform: string
  blocks: Block[]
  xhs?: XhsNote
  facts?: FactItem[]
  aiLabel?: boolean
}): string {
  return hashContent(
    [
      article.title.trim(),
      article.platform,
      serializeBlocks(article.blocks),
      serializeXhs(article.xhs),
      serializeFacts(article.facts ?? []),
      article.aiLabel ? 'ai:1' : 'ai:0',
    ].join('\u0004'),
  )
}

/** 便捷方法：对已有文章求指纹 */
export function articleFingerprint(article: Article): string {
  return fingerprintArticle(article)
}
