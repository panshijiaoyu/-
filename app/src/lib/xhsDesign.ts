import type {
  Block,
  XhsCardKind,
  XhsCardLayout,
  XhsCardPlan,
  XhsPaletteKey,
  XhsSceneKey,
} from '../types'
import { uid } from './id'
import { paginateXhsCards } from './xhs'

/** 卡片左上角固定栏目标识 */
export const XHS_KICKER = '银行人考证成长 · 知识卡片'

export interface LayoutMeta {
  key: XhsCardLayout
  label: string
  desc: string
}

export const XHS_LAYOUTS: LayoutMeta[] = [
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
  /** 无配图时纸张渐变 */
  paperFrom: string
  paperTo: string
  /** 纸张上的主文字色 */
  ink: string
  /** 纸张上的次文字色 */
  sub: string
  accent: string
  accentSoft: string
  /** 有配图时压在图片上的文字色 */
  onImage: string
  /** 有配图时图片底部渐变压暗 */
  scrim: string
  /** 装饰圆点 / 光晕 */
  glow: string
}

export const XHS_PALETTES: Record<XhsPaletteKey, PaletteMeta> = {
  'navy-gold': {
    key: 'navy-gold',
    label: '藏蓝鎏金',
    paperFrom: '#12233D',
    paperTo: '#1F3A5F',
    ink: '#F5F0E6',
    sub: 'rgba(245,240,230,0.72)',
    accent: '#D8AE6A',
    accentSoft: 'rgba(216,174,106,0.18)',
    onImage: '#FFFFFF',
    scrim: 'linear-gradient(180deg, rgba(10,18,32,0.10) 0%, rgba(10,18,32,0.55) 48%, rgba(10,18,32,0.92) 100%)',
    glow: 'rgba(216,174,106,0.35)',
  },
  'ink-teal': {
    key: 'ink-teal',
    label: '墨青薄荷',
    paperFrom: '#0E2A2B',
    paperTo: '#12484A',
    ink: '#F2FBF7',
    sub: 'rgba(242,251,247,0.72)',
    accent: '#6FD3B8',
    accentSoft: 'rgba(111,211,184,0.18)',
    onImage: '#FFFFFF',
    scrim: 'linear-gradient(180deg, rgba(6,24,26,0.10) 0%, rgba(6,24,26,0.55) 48%, rgba(6,24,26,0.92) 100%)',
    glow: 'rgba(111,211,184,0.30)',
  },
  'crimson-cream': {
    key: 'crimson-cream',
    label: '朱砂米白',
    paperFrom: '#FBF4E9',
    paperTo: '#F3E6D3',
    ink: '#2B1B14',
    sub: 'rgba(43,27,20,0.66)',
    accent: '#C0392B',
    accentSoft: 'rgba(192,57,43,0.12)',
    onImage: '#FFFFFF',
    scrim: 'linear-gradient(180deg, rgba(30,12,8,0.10) 0%, rgba(30,12,8,0.55) 48%, rgba(30,12,8,0.92) 100%)',
    glow: 'rgba(192,57,43,0.22)',
  },
  'violet-mist': {
    key: 'violet-mist',
    label: '暮紫薄雾',
    paperFrom: '#241B45',
    paperTo: '#3B2A6B',
    ink: '#F6F1FF',
    sub: 'rgba(246,241,255,0.72)',
    accent: '#F0B86E',
    accentSoft: 'rgba(240,184,110,0.18)',
    onImage: '#FFFFFF',
    scrim: 'linear-gradient(180deg, rgba(16,10,34,0.10) 0%, rgba(16,10,34,0.55) 48%, rgba(16,10,34,0.92) 100%)',
    glow: 'rgba(240,184,110,0.30)',
  },
  'forest-sand': {
    key: 'forest-sand',
    label: '松绿沙金',
    paperFrom: '#1C2B22',
    paperTo: '#27443A',
    ink: '#F4F1E6',
    sub: 'rgba(244,241,230,0.70)',
    accent: '#E2C275',
    accentSoft: 'rgba(226,194,117,0.18)',
    onImage: '#FFFFFF',
    scrim: 'linear-gradient(180deg, rgba(10,20,15,0.10) 0%, rgba(10,20,15,0.55) 48%, rgba(10,20,15,0.92) 100%)',
    glow: 'rgba(226,194,117,0.28)',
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
 * 构建场景化科普竖版配图提示词。
 * 关键约定：AI 只负责"场景画面"，不生成任何文字——文字由排版层统一叠加，
 * 避免模型写错汉字，也保证多张图集视觉与信息一致。
 */
export function buildImagePrompt(input: {
  scene: XhsSceneKey
  palette: XhsPaletteKey
  title: string
  kind: XhsCardKind
}): string {
  const scene = sceneMeta(input.scene)
  const palette = paletteMeta(input.palette)
  const shot =
    input.kind === 'cover'
      ? '作为图集封面主视觉，主体居中偏上，画面有呼吸感'
      : '作为知识卡片的背景主视觉，画面重心偏上或偏侧，下方预留大面积干净区域'
  return [
    '场景化科普竖版配图，3:4 竖构图，1080×1440 比例，为银行从业者知识科普内容创作。',
    `主题：${input.title || '银行人考证与职业成长'}。`,
    `场景：${scene.prompt}。`,
    `配色：${palette.label}（主色 ${palette.paperFrom} / 点缀 ${palette.accent}）。`,
    `构图要求：${shot}；现代商务插画质感，柔和体积光，层次分明，专业、可信、有设计感，适合小红书知识类图集。`,
    '重要：画面中不要出现任何文字、字母、数字、水印或 logo；下方区域保持干净、低对比度，留给后期排版叠加标题。',
  ].join('\n')
}

/** 新建一张图集卡片（带默认值） */
export function createCard(
  kind: XhsCardKind,
  partial: Partial<XhsCardPlan> = {},
  defaultLayout: XhsCardLayout = 'editorial',
  fallbackIndex = 0,
): XhsCardPlan {
  const scene = partial.scene ?? defaultSceneFor(kind, fallbackIndex)
  const palette = partial.palette ?? defaultPalette(fallbackIndex)
  const title = partial.title ?? (kind === 'cover' ? '这里写封面大标题' : '这里写卡片标题')
  const lines = partial.lines ?? []
  return {
    id: partial.id ?? uid('xc'),
    kind,
    title,
    lines,
    layout: partial.layout ?? defaultLayout,
    scene,
    palette,
    imagePrompt: partial.imagePrompt ?? buildImagePrompt({ scene, palette, title, kind }),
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

export function defaultPalette(index: number): XhsPaletteKey {
  const ring: XhsPaletteKey[] = ['navy-gold', 'ink-teal', 'crimson-cream', 'violet-mist', 'forest-sand']
  return ring[Math.abs(index) % ring.length]
}

/**
 * 把正文 blocks 拆成"图集卡片计划"（未接大模型时的确定性方案）：
 * 第 1 张封面 + 其余按字数/行数预算分页为内容卡，每张分配场景、配色、版式与默认提示词。
 */
export function planCardsFromBlocks(
  title: string,
  coverTitle: string,
  blocks: Block[],
  layout: XhsCardLayout = 'editorial',
): XhsCardPlan[] {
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
        imagePrompt: buildImagePrompt({ scene, palette, title: cardTitle || title, kind }),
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
    .map((c, i) => `【图 ${i + 1} · ${CARD_KIND_LABEL[c.kind]}】\n${c.title}${c.lines.length ? `\n${c.lines.join('\n')}` : ''}`)
    .join('\n\n')
}
