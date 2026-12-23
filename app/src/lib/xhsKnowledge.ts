/**
 * 小红书知识卡 · 文章精华模块自动提取（确定性规则，供「按正文重建图集」与引擎规则兜底使用）。
 *
 * 设计目标：
 * - 从正文里自动拆出「精华模块」：核心要点 / 实操步骤 / 实用贴士 / 避坑提醒 / 行动清单 / 一页总结；
 * - 每个模块产出：浅色标签块文案 + 黑色大标题 + 2~4 行要点 + 小贴士框文案 + 重点词高亮；
 * - 纯函数、零依赖，客户端与服务端规则兜底各自调用同一套口径（见 server/engine.mjs）。
 */
import type { Block, XhsCardKind, XhsModuleIcon, XhsModuleKey } from '../types'

export interface ModuleMeta {
  key: XhsModuleKey
  /** 默认浅色标签块文案 */
  label: string
  icon: XhsModuleIcon
  /** 是否按步骤/流程编号展示 */
  numbered: boolean
}

/** 7 类精华模块元数据（顺序：封面 → 要点 → 步骤 → 贴士 → 避坑 → 行动 → 总结） */
export const XHS_MODULES: Record<XhsModuleKey, ModuleMeta> = {
  cover: { key: 'cover', label: '本期干货', icon: 'spark', numbered: false },
  points: { key: 'points', label: '核心要点', icon: 'list', numbered: false },
  steps: { key: 'steps', label: '实操步骤', icon: 'steps', numbered: true },
  tips: { key: 'tips', label: '实用贴士', icon: 'tip', numbered: false },
  avoid: { key: 'avoid', label: '避坑提醒', icon: 'alert', numbered: false },
  checklist: { key: 'checklist', label: '行动清单', icon: 'check', numbered: false },
  summary: { key: 'summary', label: '一页总结', icon: 'book', numbered: false },
}

export const XHS_MODULE_KEYS: XhsModuleKey[] = ['cover', 'points', 'steps', 'tips', 'avoid', 'checklist', 'summary']

export const XHS_MODULE_ICONS: Array<{ key: XhsModuleIcon; label: string }> = [
  { key: 'spark', label: '星标 · 干货' },
  { key: 'list', label: '清单 · 要点' },
  { key: 'steps', label: '步骤 · 流程' },
  { key: 'tip', label: '贴士 · 灯泡' },
  { key: 'alert', label: '提醒 · 警示' },
  { key: 'check', label: '勾选 · 行动' },
  { key: 'book', label: '笔记 · 书本' },
]

/** 标题/正文关键词分类规则（顺序即优先级） */
const MODULE_RULES: Array<{ key: XhsModuleKey; re: RegExp }> = [
  { key: 'avoid', re: /避坑|避雷|误区|雷区|踩坑|别踩|风险|警示|慎入|劝退|千万别|不要踩|别被/ },
  { key: 'steps', re: /步骤|流程|怎么做|如何|操作|方法|攻略|路径|上手|执行|照着做|三步|四步|两步|第[一二三]步/ },
  { key: 'tips', re: /贴士|技巧|妙招|建议|经验|心得|注意|提醒|忠告|窍门|记得/ },
  { key: 'checklist', re: /清单|行动|马上|立刻|打卡|待办|计划|时间表|倒排|准备|安排|先做/ },
  { key: 'summary', re: /总结|回顾|一页|划重点|结论|核心|要点|重点|精华|全览/ },
]

/** 根据小标题/正文内容判断精华模块类型 */
export function classifyModule(text: string): XhsModuleKey {
  const s = String(text ?? '')
  for (const r of MODULE_RULES) if (r.re.test(s)) return r.key
  return 'points'
}

/** 高亮词典（行业/考证/求职/职场高频词；长词在前，避免「银行从业」被「银行」截断） */
const HIGHLIGHT_DICT: string[] = [
  '银行从业', '基金从业', '证券从业', '初级会计', '中级经济师', '经济师', '继续教育', '无领导小组', '结构化面试',
  'AFP', 'CFP', 'FRM', 'CPA', '法考', '考研', '考公', '秋招', '春招', '校招', '社招', '网申', '笔试', '面试', '群面', '简历', 'offer', 'Offer',
  '柜员', '客户经理', '大堂经理', '理财经理', '管培生', '晋升', '转岗', '跳槽', '编制', '学历', '本科', '大专',
  '报名', '缴费', '准考证', '考试', '备考', '复习', '刷题', '真题', '模考', '大纲', '教材', '科目', '成绩', '合格', '证书', '资格', '年检',
  '利率', '存款', '贷款', '理财', '基金', '保险', '信用卡', '房贷', '绩效', '合规', '反洗钱', '风控',
  '时间', '条件', '流程', '步骤', '要点', '技巧', '误区', '清单', '计划', '打卡', '资料', '重点',
]

const HEADING_PREFIX = /^[\s#]*(?:[①②③④⑤⑥⑦⑧⑨⑩⑪⑫]|[一二三四五六七八九十]+[、.．]|第[一二三四五六七八九十\d]+[部分章节篇][、.．:：]?|【[^】]{1,16}】)\s*/
// 列表项前缀：· • ● ▪ ◦ / - * 或「1.」「2、」「(1)」
const BULLET_PREFIX = /^\s*(?:[·•●▪◦]\s*|[-*–—]\s+|\d{1,2}\s*[.、)）](?!\d)\s*|[（(]\s*\d{1,2}\s*[)）]\s*)/

/** 去掉 **重点** 标记（标记词在提取阶段会进入 highlights） */
export function stripMarkers(text: string): string {
  return String(text ?? '').replace(/\*\*([^*]{1,12})\*\*/g, '$1')
}

/** 收紧中文/数字/标点/连字符两端的空格（「3 月 18 日 - 4 月 10 日」→「3月18日-4月10日」），避免卡片行被空格挤断 */
export function tidySpaces(text: string): string {
  return String(text ?? '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([\u4e00-\u9fa5])\s*/g, '$1')
    .replace(/\s*([，。；：！？、（）])\s*/g, '$1')
    .replace(/\s*([-–—~～])\s*/g, '$1')
    .trim()
}

/** 去掉标题序号前缀，保留可读标题 */
export function stripHeadingPrefix(raw: string): string {
  return tidySpaces(
    stripMarkers(String(raw ?? '').trim())
      .replace(/^#{1,6}\s+/, '')
      .replace(/^【([^】]{1,16})】.*$/, '$1')
      .replace(HEADING_PREFIX, '')
      .replace(/[：:]\s*$/, ''),
  )
}

/** 去掉列表前缀并收紧空格 */
export function cleanItem(raw: string): string {
  return tidySpaces(stripMarkers(String(raw ?? '')).replace(BULLET_PREFIX, ''))
}

/** 是否是小标题行 */
export function isHeadingLine(raw: string): boolean {
  const t = String(raw ?? '').trim()
  if (!t) return false
  if (/^#{1,6}\s+/.test(t)) return true
  if (/^[①②③④⑤⑥⑦⑧⑨⑩⑪⑫]/.test(t)) return true
  if (/^[一二三四五六七八九十]+[、.．]/.test(t) && t.length <= 24) return true
  if (/^【[^】]{1,16}】/.test(t) && t.length <= 26) return true
  // 「第X部分 / 章节 / 篇 / 节」可作小标题；「第一步 / 第2步」是步骤条目，不当作小标题
  if (/^第[一二三四五六七八九十\d]+[部分章节篇]/.test(t) && t.length <= 24) return true
  return false
}

function clip(text: string, max: number): string {
  const chars = Array.from(String(text ?? '').replace(/\s+/g, ' ').trim())
  return chars.length <= max ? chars.join('') : `${chars.slice(0, Math.max(1, max - 1)).join('')}…`
}

/** 按句读把长句拆成 ≤ max 字的短句（用于知识卡正文行） */
function splitToItems(text: string, max = 22): string[] {
  const clean = cleanItem(text)
  if (!clean) return []
  if (Array.from(clean).length <= max) return [clean]
  const sentences = (clean.match(/[^。；！？!?;]+[。；！？!?;]?/g) ?? [clean]).map((s) => s.trim()).filter(Boolean)
  const out: string[] = []
  let buf = ''
  const flush = () => {
    if (buf.trim()) out.push(clip(buf.trim(), max))
    buf = ''
  }
  sentences.forEach((s) => {
    if (Array.from(s).length > max) {
      flush()
      // 长句按逗号再切
      ;(s.match(/[^，,、]+[，,、]?/g) ?? [s]).forEach((part) => {
        if (Array.from(part).length > max) {
          let cur = ''
          Array.from(part).forEach((ch) => {
            if (Array.from(cur + ch).length > max) {
              out.push(cur.trim())
              cur = ch
            } else cur += ch
          })
          if (cur.trim()) out.push(cur.trim())
        } else {
          if (Array.from(buf + part).length > max) flush()
          buf += part
        }
      })
      flush()
      return
    }
    if (Array.from(buf + s).length > max) flush()
    buf += s
  })
  flush()
  return out.filter(Boolean).map((s) => clip(s, max))
}

export interface KnowledgeSection {
  heading: string
  items: string[]
}

/** 把 Block[] 摊平成纯文本行（列表项保留前缀，便于后续识别为条目） */
export function blocksToLines(blocks: Block[]): string[] {
  const lines: string[] = []
  ;(Array.isArray(blocks) ? blocks : []).forEach((b) => {
    if (!b) return
    if (b.type === 'heading' || b.type === 'paragraph' || b.type === 'quote' || b.type === 'callout') {
      String(b.text ?? '')
        .split('\n')
        .forEach((l) => {
          if (l.trim()) lines.push(l)
        })
    } else if (b.type === 'list') {
      ;(b.items ?? []).forEach((it) => {
        if (String(it ?? '').trim()) lines.push(`· ${String(it).trim()}`)
      })
    }
  })
  return lines
}

/** 把正文行解析为「小标题 + 条目」分段 */
export function sectionsFromLines(lines: string[]): KnowledgeSection[] {
  const sections: KnowledgeSection[] = []
  let cur: KnowledgeSection = { heading: '', items: [] }
  const push = () => {
    if (cur.heading || cur.items.length) sections.push(cur)
    cur = { heading: '', items: [] }
  }
  const addLine = (raw: string) => {
    const t = String(raw ?? '').trim()
    if (!t) return
    if (isHeadingLine(t)) {
      push()
      cur.heading = stripHeadingPrefix(t)
      return
    }
    if (BULLET_PREFIX.test(t)) {
      const item = cleanItem(t)
      if (item) cur.items.push(item)
      return
    }
    // 无标点的短行且已有条目 → 视为小标题
    if (t.length <= 14 && !/[，。；！？,.!?;：:]/.test(t) && cur.items.length > 0) {
      push()
      cur.heading = stripHeadingPrefix(t)
      return
    }
    splitToItems(t, 22).forEach((item) => cur.items.push(item))
  }
  ;(Array.isArray(lines) ? lines : []).forEach(addLine)
  push()
  return sections.filter((s) => s.heading || s.items.length > 0)
}

/** 从标题/正文中提取重点词（显式 **标记** 优先，其次行业词典，再次数字要点与英文缩写） */
export function extractHighlights(title: string, lines: string[] = [], max = 3): string[] {
  const out: string[] = []
  const add = (raw: string) => {
    const w = stripMarkers(raw).trim()
    if (!w || w.length < 2 || Array.from(w).length > 10 || out.length >= max) return
    if (out.some((x) => x.includes(w) || w.includes(x))) return
    out.push(w)
  }
  const texts = [String(title ?? ''), ...(lines ?? []).map((l) => String(l ?? ''))]
  texts.forEach((t) => {
    ;(t.match(/\*\*([^*]{1,10})\*\*/g) ?? []).forEach((m) => add(m.replace(/\*\*/g, '')))
  })
  const scan = (text: string) => {
    HIGHLIGHT_DICT.forEach((w) => {
      if (text.includes(w)) add(w)
    })
    const numRe = /(\d+\s*(?:个|步|条|件|项|天|周|个月|月|年|小时))|([A-Za-z]{2,6})/g
    let m: RegExpExecArray | null
    while ((m = numRe.exec(text))) add((m[1] ?? m[2]).replace(/\s+/g, ''))
  }
  scan(texts[0])
  texts.slice(1).forEach(scan)
  return out.slice(0, max)
}

/** 从标题里取主题词（用于模板标题，如「银行从业的 3 个要点」） */
function pickTopicKeyword(title: string): string {
  for (const w of HIGHLIGHT_DICT) if (title.includes(w)) return w
  const first = title
    .split(/[｜|：:，,。！!？?\s]/)
    .map((s) => s.trim())
    .find((s) => Array.from(s).length >= 2)
  return clip(first || '银行人', 4)
}

/** 默认小贴士框文案（每个模块都有，保证每张知识卡都有浅色小贴士框） */
const DEFAULT_TIPS: Record<XhsModuleKey, string> = {
  cover: '全文拆成多个知识模块，建议先收藏再慢慢看',
  points: '先记关键词，具体条件回官方原文核对',
  steps: '按顺序做，完成一步再推进下一步',
  tips: '挑 1-2 条今天就能用上的先试起来',
  avoid: '不确定的信息先查官方公告再决定',
  checklist: '把要做的事写进日历，按周倒排更稳',
  summary: '截图存下来，转给同样在准备的人',
}

function defaultTip(module: XhsModuleKey, moduleCount: number): string {
  if (module === 'cover') return `全文拆成 ${moduleCount} 个知识模块，建议先收藏再慢慢看`
  return DEFAULT_TIPS[module]
}

/** 从条目里找一条像「提醒/贴士」的句子作为小贴士框文案 */
function pickTip(items: string[], module: XhsModuleKey, moduleCount: number): string {
  const hit = items.find((it) =>
    /^(?:小?贴士|tips?|提醒|注意|建议|记得|务必|划重点|收藏)|以官方|为准|不承诺|先看官方/i.test(it),
  )
  if (hit) {
    const cleaned = cleanItem(hit).replace(/^(?:小?贴士|tips?|提醒|注意|建议)[：:、\s]*/i, '')
    if (Array.from(cleaned).length >= 6) return clip(cleaned, 36)
  }
  return defaultTip(module, moduleCount)
}

export interface KnowledgeDraft {
  kind: XhsCardKind
  module: XhsModuleKey
  moduleLabel: string
  moduleIcon: XhsModuleIcon
  numbered: boolean
  title: string
  lines: string[]
  tip: string
  highlights: string[]
}

function cardTitleFor(module: XhsModuleKey, count: number, topicKw: string): string {
  switch (module) {
    case 'steps':
      return count >= 2 ? `${count}步照着做` : '按步骤来更稳'
    case 'tips':
      return `${count}个实用小贴士`
    case 'avoid':
      return `${count}个坑先避开`
    case 'checklist':
      return `马上能做的${count}件事`
    case 'summary':
      return `一页看懂${topicKw}`
    case 'points':
    default:
      return `${topicKw}的${count}个要点`
  }
}

/**
 * 自动提取文章精华模块 → 3:4 竖版小红书知识卡草稿（封面 + 按模块分组的要点卡 + 总结收尾）。
 * 返回顺序即图集顺序；封面卡固定第一张。
 */
export function buildKnowledgeDrafts(input: {
  title: string
  coverTitle?: string
  lines?: string[]
  blocks?: Block[]
  maxCards?: number
}): KnowledgeDraft[] {
  const title = tidySpaces(stripMarkers(input.title ?? '')) || '银行人考证与职业成长'
  const coverLinesRaw = String(input.coverTitle ?? '')
    .split('\n')
    .map((l) => tidySpaces(stripMarkers(l)))
    .filter(Boolean)
  const coverTitle = (coverLinesRaw.length ? coverLinesRaw : [title])
    .map((l) => clip(l, 12))
    .slice(0, 2)
    .join('\n')
  const rawLines = Array.isArray(input.blocks) ? blocksToLines(input.blocks) : (input.lines ?? [])
  const sections = sectionsFromLines(rawLines)
  const maxCards = Math.max(4, Math.min(8, input.maxCards ?? 7))
  const topicKw = pickTopicKeyword(title)

  interface ModEntry {
    heading: string
    module: XhsModuleKey
    items: string[]
  }
  const mods: ModEntry[] = []
  sections.forEach((sec) => {
    const heading = stripHeadingPrefix(sec.heading)
    const items = sec.items.map(cleanItem).filter(Boolean)
    if (!heading && items.length === 0) return
    const module = heading ? classifyModule(heading) : classifyModule(items.slice(0, 3).join(' '))
    mods.push({ heading, module, items })
  })

  const moduleCount = Math.max(mods.length, 1)
  const firstItem = mods.find((m) => m.items.length > 0)?.items[0] ?? ''

  // ---------- 封面卡 ----------
  const coverLines: string[] = []
  if (firstItem) coverLines.push(clip(firstItem, 22))
  coverLines.push(`共${moduleCount}个知识模块 · 建议收藏`)
  const drafts: KnowledgeDraft[] = [
    {
      kind: 'cover',
      module: 'cover',
      moduleLabel: XHS_MODULES.cover.label,
      moduleIcon: XHS_MODULES.cover.icon,
      numbered: false,
      title: coverTitle,
      lines: coverLines.slice(0, 2),
      tip: defaultTip('cover', moduleCount),
      highlights: extractHighlights(coverTitle, coverLines, 1),
    },
  ]

  // ---------- 模块内容卡（条目较多时按 3~4 条/张分页，避免丢干货） ----------
  const chunkSize = mods.length <= 1 ? 3 : 4
  mods.forEach((m) => {
    const meta = XHS_MODULES[m.module]
    const pool = m.items.length ? m.items : [m.heading || meta.label]
    const chunks: string[][] = []
    for (let start = 0; start < pool.length; start += chunkSize) chunks.push(pool.slice(start, start + chunkSize))
    chunks.forEach((chunk, ci) => {
      let items = chunk.slice(0, 4).map((it) => clip(it, 22))
      if (items.length === 0) items = [clip(m.heading || meta.label, 22)]
      const count = Math.max(1, chunk.length)
      const headingShort = ci === 0 && Boolean(m.heading) && Array.from(m.heading).length <= 10
      const moduleLabel = headingShort ? m.heading : meta.label
      // 标题：优先用不超过 16 字的小标题；否则套模块句式（带主题词与条数）
      const useHeadingAsTitle =
        ci === 0 && Boolean(m.heading) && !headingShort && Array.from(m.heading).length <= 16 && m.module !== 'steps'
      const baseTitle = useHeadingAsTitle ? m.heading! : cardTitleFor(m.module, count, topicKw)
      const cardTitle = clip(ci === 0 ? baseTitle : `补充要点 ${ci + 1}`, 14)
      drafts.push({
        kind: 'content',
        module: m.module,
        moduleLabel,
        moduleIcon: meta.icon,
        numbered: meta.numbered && items.length >= 2,
        title: cardTitle,
        lines: items,
        tip: pickTip(chunk, m.module, moduleCount),
        highlights: extractHighlights(cardTitle, items, 3),
      })
    })
  })

  // ---------- 收尾卡（模块不足时补齐到 5 张，保持图集节奏） ----------
  if (drafts.length < Math.min(maxCards, 5)) {
    const closingLines = [
      '先把官方原文看一遍，再排自己的时间表',
      '不承诺结果，只做靠谱的信息整理',
    ]
    drafts.push({
      kind: 'scene',
      module: 'summary',
      moduleLabel: XHS_MODULES.summary.label,
      moduleIcon: XHS_MODULES.summary.icon,
      numbered: false,
      title: '收藏这张，按节奏来',
      lines: closingLines,
      tip: '有新的官方通知，以最新公告为准',
      highlights: extractHighlights('收藏这张，按节奏来', closingLines, 2),
    })
  }

  return drafts.slice(0, maxCards)
}
