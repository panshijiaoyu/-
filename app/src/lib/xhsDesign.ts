import type {
  Block,
  XhsCardKind,
  XhsCardLayout,
  XhsCardPlan,
  XhsModuleIcon,
  XhsModuleKey,
  XhsPaletteKey,
  XhsSceneKey,
} from '../types'
import { uid } from './id'
import { paginateXhsCards } from './xhs'
import { buildKnowledgeDrafts, XHS_MODULES } from './xhsKnowledge'

/** 卡片左上角固定栏目标识 */
export const XHS_KICKER = '银行人考证成长 · 知识卡片'

export interface LayoutMeta {
  key: XhsCardLayout
  label: string
  desc: string
}

export const XHS_LAYOUTS: LayoutMeta[] = [
  { key: 'knowledge', label: '知识卡', desc: '暖米白纸面 + 白色圆角卡片分区 + 深红重点词高亮，杂志式知识笔记风（默认）' },
  { key: 'editorial', label: '杂志刊头', desc: '刊头 + 衬线大标题，沉稳专业' },
  { key: 'magazine', label: '大字封面', desc: '超大黑体标题 + 角标，点击率高' },
  { key: 'minimal', label: '极简留白', desc: '细线 + 小字，适合观点卡片' },
  { key: 'notebook', label: '手账便签', desc: '米色纸感 + 荧光笔划线，亲切易读' },
  { key: 'data', label: '数据要点', desc: '大序号 + 要点列表，清单体专用' },
]

export interface SceneMeta {
  key: XhsSceneKey
  label: string
  /** 给读者看的场景说明 */
  desc: string
  /** 给图像模型的场景描述 */
  prompt: string
  /** 无配图时卡片上的图形符号 */
  glyph: string
}

export const XHS_SCENES: SceneMeta[] = [
  {
    key: 'city-finance',
    label: '金融街天际线',
    desc: '城市楼宇 + 上升曲线，适合宏观趋势、行业观察',
    prompt: '黄昏时分的现代金融街天际线，玻璃幕墙写字楼群，远处一条柔和上升的光带曲线，少量窗灯亮起',
    glyph: '🏙',
  },
  {
    key: 'desk-study',
    label: '书桌备考',
    desc: '台灯、书堆、咖啡与笔记，适合学习计划、备考方法',
    prompt: '整洁的学习书桌，暖光台灯、摊开的教材、便签与笔、一杯咖啡，窗外夜色，安静专注的氛围',
    glyph: '📚',
  },
  {
    key: 'exam-room',
    label: '考场与证书',
    desc: '准考证、时钟、答题卡与证书徽章，适合考试报名、资格认证',
    prompt: '明亮安静的考场一角，准考证、答题卡与铅笔，墙上的时钟，桌面上一本合上的证书夹',
    glyph: '🎓',
  },
  {
    key: 'growth-stairs',
    label: '阶梯成长',
    desc: '逐级向上的台阶与路标，适合晋升、转岗、职业规划',
    prompt: '极简立体的上升阶梯，一个人物剪影沿阶而上，台阶尽头是一面小旗与晨光，象征职业成长',
    glyph: '🪜',
  },
  {
    key: 'data-chart',
    label: '数据图表',
    desc: '柱状图、折线与放大镜，适合对比、排行、数据解读',
    prompt: '商务信息图风格的立体柱状图与折线图，几枚硬币与放大镜点缀，蓝金配色，干净背景',
    glyph: '📊',
  },
  {
    key: 'bank-hall',
    label: '银行网点',
    desc: '网点立柱门厅、柜台与盾牌，适合岗位认知、银行职场',
    prompt: '现代银行网点大厅，简洁的立柱与暖色灯光，柜台窗口，一角有盾牌造型的品牌装置，专业可信',
    glyph: '🏦',
  },
]

export const XHS_SCENE_KEYS: XhsSceneKey[] = XHS_SCENES.map((s) => s.key)

export interface PaletteMeta {
  key: XhsPaletteKey
  label: string
  /** 无配图时纸张渐变（米白低饱和底色） */
  paperFrom: string
  paperTo: string
  /** 纸张上的主文字色（近黑大标题） */
  ink: string
  /** 纸张上的次文字色 */
  sub: string
  accent: string
  /** 浅色块上的强调文字色（重点词高亮 / 标签块 / 小贴士标题） */
  accentInk: string
  accentSoft: string
  /** 有配图时压在图片上的文字色 */
  onImage: string
  /** 有配图时图片底部渐变压暗 */
  scrim: string
  /** 装饰圆点 / 光晕（低饱和） */
  glow: string
}

/**
 * 5 套「米白底色 + 低饱和强调色」配色（全部浅色知识笔记风，无深色重底）：
 * 米白鎏金 / 米白青岚 / 米白朱砂 / 米白暮紫 / 米白松绿
 * 校验：src/lib/xhsDesign.ts 中 paperFrom/paperTo 亮度均 > 0.8，ink 亮度 < 0.1（见 selfcheck 第 16 节）
 */
export const XHS_PALETTES: Record<XhsPaletteKey, PaletteMeta> = {
  'navy-gold': {
    key: 'navy-gold',
    label: '米白鎏金',
    paperFrom: '#FCFAF5',
    paperTo: '#F4EEE2',
    ink: '#1E2126',
    sub: 'rgba(30,33,38,0.60)',
    accent: '#9A7845',
    accentInk: '#6B5226',
    accentSoft: 'rgba(154,120,69,0.14)',
    onImage: '#FFFFFF',
    scrim: 'linear-gradient(180deg, rgba(10,18,32,0.10) 0%, rgba(10,18,32,0.55) 48%, rgba(10,18,32,0.92) 100%)',
    glow: 'rgba(214,196,160,0.45)',
  },
  'ink-teal': {
    key: 'ink-teal',
    label: '米白青岚',
    paperFrom: '#F9FBF9',
    paperTo: '#ECF3F0',
    ink: '#1D2322',
    sub: 'rgba(29,35,34,0.60)',
    accent: '#4F857B',
    accentInk: '#2F5F56',
    accentSoft: 'rgba(79,133,123,0.14)',
    onImage: '#FFFFFF',
    scrim: 'linear-gradient(180deg, rgba(6,24,26,0.10) 0%, rgba(6,24,26,0.55) 48%, rgba(6,24,26,0.92) 100%)',
    glow: 'rgba(178,214,205,0.45)',
  },
  'crimson-cream': {
    key: 'crimson-cream',
    label: '米白朱砂',
    paperFrom: '#FAF4EA',
    paperTo: '#F0E5D3',
    ink: '#1B1410',
    sub: 'rgba(27,20,16,0.58)',
    accent: '#A63B2B',
    accentInk: '#7A271C',
    accentSoft: 'rgba(176,120,74,0.16)',
    onImage: '#FFFFFF',
    scrim: 'linear-gradient(180deg, rgba(30,12,8,0.10) 0%, rgba(30,12,8,0.55) 48%, rgba(30,12,8,0.92) 100%)',
    glow: 'rgba(232,198,154,0.50)',
  },
  'violet-mist': {
    key: 'violet-mist',
    label: '米白暮紫',
    paperFrom: '#FAF9FC',
    paperTo: '#F0EDF7',
    ink: '#211F26',
    sub: 'rgba(33,31,38,0.60)',
    accent: '#7D6DA0',
    accentInk: '#574A78',
    accentSoft: 'rgba(125,109,160,0.14)',
    onImage: '#FFFFFF',
    scrim: 'linear-gradient(180deg, rgba(16,10,34,0.10) 0%, rgba(16,10,34,0.55) 48%, rgba(16,10,34,0.92) 100%)',
    glow: 'rgba(213,205,232,0.45)',
  },
  'forest-sand': {
    key: 'forest-sand',
    label: '米白松绿',
    paperFrom: '#F9FBF7',
    paperTo: '#ECF2EA',
    ink: '#1E2320',
    sub: 'rgba(30,35,32,0.60)',
    accent: '#6A8A6A',
    accentInk: '#476549',
    accentSoft: 'rgba(106,138,106,0.14)',
    onImage: '#FFFFFF',
    scrim: 'linear-gradient(180deg, rgba(10,20,15,0.10) 0%, rgba(10,20,15,0.55) 48%, rgba(10,20,15,0.92) 100%)',
    glow: 'rgba(196,216,190,0.45)',
  },
}

export const XHS_PALETTE_KEYS: XhsPaletteKey[] = Object.keys(XHS_PALETTES) as XhsPaletteKey[]

export function sceneMeta(key: XhsSceneKey): SceneMeta {
  return XHS_SCENES.find((s) => s.key === key) ?? XHS_SCENES[0]
}

export function paletteMeta(key?: XhsPaletteKey): PaletteMeta {
  return XHS_PALETTES[key ?? 'navy-gold'] ?? XHS_PALETTES['navy-gold']
}

export const CARD_KIND_LABEL: Record<XhsCardKind, string> = {
  cover: '封面卡',
  content: '内容卡',
  scene: '场景卡',
}

/**
 * 构建知识卡竖版配图提示词（3:4，1080×1440）。
 * 关键约定：AI 只负责「简约线性扁平场景画面」，不生成任何文字——文字、重点词高亮、
 * 白色圆角分区与小贴士框由排版层统一叠加，避免模型写错汉字，也保证整组图集风格一致。
 */
export function buildImagePrompt(input: {
  scene: XhsSceneKey
  palette: XhsPaletteKey
  title: string
  kind: XhsCardKind
  layout?: XhsCardLayout
}): string {
  const scene = sceneMeta(input.scene)
  const palette = paletteMeta(input.palette)
  const shot =
    input.kind === 'cover'
      ? '作为知识卡封面主视觉，主体居中偏上，四周留白充足'
      : '作为知识卡配图主视觉，主体居中偏上，画面下方与四周保持干净留白'
  return [
    '场景化知识卡片竖版配图，3:4 竖构图，1080×1440 比例，为银行人考证与职业成长干货内容创作。',
    `主题：${input.title || '银行人考证与职业成长'}。`,
    `场景：${scene.prompt}。`,
    `配色：${palette.label}（米白纸面 ${palette.paperFrom} / 低饱和主色 ${palette.accent}）。`,
    `构图要求：${shot}；简约扁平线性插画，低饱和柔和配色，干净清爽，大面积留白，无复杂装饰，课程干货笔记风。`,
    '重要：画面中不要出现任何文字、字母、数字、水印或 logo；不画复杂装饰；留给后期排版叠加黑色大标题、重点词高亮与知识模块。',
  ].join('\n')
}

/** 模块默认字段（知识卡版式下自动补齐） */
function moduleDefaults(kind: XhsCardKind, layout: XhsCardLayout, partial: Partial<XhsCardPlan>) {
  if (layout !== 'knowledge' && !partial.module) {
    return {
      module: undefined as XhsModuleKey | undefined,
      moduleLabel: partial.moduleLabel,
      moduleIcon: partial.moduleIcon,
      numbered: partial.numbered,
      tip: partial.tip,
      highlights: partial.highlights,
    }
  }
  const key: XhsModuleKey = partial.module ?? (kind === 'cover' ? 'cover' : 'points')
  const meta = XHS_MODULES[key] ?? XHS_MODULES.points
  const icon: XhsModuleIcon = partial.moduleIcon ?? meta.icon
  return {
    module: key,
    moduleLabel: partial.moduleLabel ?? meta.label,
    moduleIcon: icon,
    numbered: partial.numbered ?? meta.numbered,
    tip: partial.tip,
    highlights: partial.highlights ?? [],
  }
}

/** 新建一张图集卡片（带默认值；默认版式为知识卡 knowledge） */
export function createCard(
  kind: XhsCardKind,
  partial: Partial<XhsCardPlan> = {},
  defaultLayout: XhsCardLayout = 'knowledge',
  fallbackIndex = 0,
): XhsCardPlan {
  const scene = partial.scene ?? defaultSceneFor(kind, fallbackIndex)
  const palette = partial.palette ?? defaultPalette(fallbackIndex)
  const title = partial.title ?? (kind === 'cover' ? '这里写封面大标题' : '这里写卡片标题')
  const lines = partial.lines ?? []
  const layout = partial.layout ?? defaultLayout
  const mod = moduleDefaults(kind, layout, partial)
  return {
    id: partial.id ?? uid('xc'),
    kind,
    title,
    lines,
    layout,
    scene,
    palette,
    module: mod.module,
    moduleLabel: mod.moduleLabel,
    moduleIcon: mod.moduleIcon,
    numbered: mod.numbered,
    tip: mod.tip,
    highlights: mod.highlights,
    imagePrompt:
      partial.imagePrompt ?? buildImagePrompt({ scene, palette, title, kind, layout }),
    imageUrl: partial.imageUrl,
    imageModel: partial.imageModel,
    imageProvider: partial.imageProvider,
    imageStatus: partial.imageStatus ?? (partial.imageUrl ? 'ready' : 'idle'),
    imageError: partial.imageError,
    updatedAt: partial.updatedAt,
  }
}

export function defaultSceneFor(kind: XhsCardKind, index: number): XhsSceneKey {
  if (kind === 'cover') return 'city-finance'
  const ring: XhsSceneKey[] = ['desk-study', 'exam-room', 'data-chart', 'growth-stairs', 'bank-hall']
  return ring[Math.abs(index) % ring.length]
}

/** 米白低饱和 5 套配色轮换（知识与旧版式共用，首选米白朱砂） */
export function defaultPalette(index: number): XhsPaletteKey {
  const ring: XhsPaletteKey[] = ['crimson-cream', 'navy-gold', 'ink-teal', 'forest-sand', 'violet-mist']
  return ring[Math.abs(index) % ring.length]
}

/**
 * 把正文 blocks 拆成「图集卡片计划」（未接大模型时的确定性方案）：
 * - 知识卡（默认）：自动提取文章精华模块（封面 + 核心要点 / 实操步骤 / 实用贴士 / 避坑提醒 / 行动清单 / 一页总结），
 *   每张卡带浅色标签块、重点词高亮、步骤编号与小贴士框文案；
 * - 旧版式（editorial / magazine / minimal / notebook / data）：保留按字数/行数分页的兼容方案。
 */
export function planCardsFromBlocks(
  title: string,
  coverTitle: string,
  blocks: Block[],
  layout: XhsCardLayout = 'knowledge',
): XhsCardPlan[] {
  if (layout === 'knowledge') {
    const drafts = buildKnowledgeDrafts({ title, coverTitle, blocks, maxCards: 8 })
    return drafts.map((draft, i) => {
      const kind = draft.kind
      const scene = defaultSceneFor(kind, i)
      const palette = defaultPalette(i)
      return createCard(
        kind,
        {
          title: draft.title,
          lines: draft.lines,
          layout,
          scene,
          palette,
          module: draft.module,
          moduleLabel: draft.moduleLabel,
          moduleIcon: draft.moduleIcon,
          numbered: draft.numbered,
          tip: draft.tip,
          highlights: draft.highlights,
          imagePrompt: buildImagePrompt({ scene, palette, title: draft.title, kind, layout }),
        },
        layout,
        i,
      )
    })
  }
  const paginated = paginateXhsCards(title, coverTitle, blocks)
  return paginated.map((card, i) => {
    const coverLines = card.kind === 'cover' ? card.lines : []
    const kind: XhsCardKind = card.kind === 'cover' ? 'cover' : 'content'
    const cardTitle = card.kind === 'cover' ? card.title : sectionTitleOf(card.lines, i)
    const lines = card.kind === 'cover' ? coverLines : stripHeadingLine(card.lines)
    const scene = defaultSceneFor(kind, i)
    const palette = defaultPalette(i)
    return createCard(
      kind,
      {
        title: cardTitle,
        lines,
        scene,
        palette,
        imagePrompt: buildImagePrompt({ scene, palette, title: cardTitle || title, kind, layout }),
      },
      layout,
      i,
    )
  })
}

function sectionTitleOf(lines: string[], index: number): string {
  const first = lines[0]?.replace(/^·\s*/, '').trim() ?? ''
  if (first && first.length <= 16) return first
  if (first) return `${first.slice(0, 14)}…`
  return `要点 ${index}`
}

function stripHeadingLine(lines: string[]): string[] {
  if (lines.length > 1 && lines[0].length <= 16) return lines.slice(1)
  return lines
}

/** 卡片正文纯文本（用于导出 txt / 字数统计） */
export function cardsPlainText(cards: XhsCardPlan[]): string {
  return cards
    .map((c, i) => {
      const head = `【图 ${i + 1} · ${CARD_KIND_LABEL[c.kind]}${c.moduleLabel ? ` · ${c.moduleLabel}` : ''}】`
      const rows = [c.title, ...c.lines]
      if (c.tip) rows.push(`小贴士：${c.tip}`)
      return `${head}\n${rows.join('\n')}`
    })
    .join('\n\n')
}
