/**
 * 全局可配置阈值单一出口（FR-70 ~ FR-82 增量）
 *
 * 设计原则（Q-31 / V-05 / 架构 §7.6）：
 * - 字数区间、锚点覆盖率、去重相似度、检查间隔、图片规格与单图体积阈值全部在此声明，
 *   业务代码禁止硬编码数字；
 * - 场景 / 配色取值直接引用 `lib/xhsDesign` 的既有常量（与引擎 SERVER_SCENES /
 *   SERVER_PALETTES 一致），禁止前端另建一套枚举产生偏差；
 * - 平台规则类数字（如单图体积 V-05「待核实」）标注为"待核实"，并保持可配置。
 */

import type { PaletteKey, QualityThreshold, SceneKey, SourceTrust } from '../types'
import { XHS_PALETTE_KEYS, XHS_SCENE_KEYS, paletteMeta, sceneMeta } from './xhsDesign'

/* ------------------------------------------------------------------ *
 * 每日选题池（FR-71 / FR-74）
 * ------------------------------------------------------------------ */

/** 每日固定产出条数 */
export const DAILY_TOPIC_COUNT = 3

/** 去重窗口（天）：7 天窗口内相似度超阈值的标题不再出现 */
export const DEDUP_WINDOW_DAYS = 7

/** 标题归一化后的相似度阈值（≥ 该值视为重复） */
export const DEDUP_SIMILARITY = 0.8

/** 页面常驻跨天检查间隔（小时） */
export const DATE_CHECK_INTERVAL_HOURS = 6

/**
 * 「换一批」候选轮换主题（QA-R3-01）：
 * 引擎在固定 exclude 下候选集有限且不补位，因此每次换一批轮换检索主题，
 * 让候选集合发生变化（platform 保持不变）。依次推进，循环使用。
 */
export const TOPIC_FOCUS_ROTATION: string[] = ['基金从业', '银行校招', 'AFP', '经济师', '银行从业']

/**
 * 联网降级后的重试冷却（分钟）：
 * degraded 池在冷却窗口内不再自动重试（避免每次进页都打一次必应并再次失败），
 * 冷却到期或用户手动「换一批」时才重新联网。
 */
export const TOPIC_RETRY_COOLDOWN_MINUTES = 15

/**
 * 「换一批」候选不足时的补位轮换轮数（QA-R3-06 ②）：
 * 去重后新增不足本轮名额时，按轮换游标继续换检索主题再拉，最多再试该轮数（避免死循环）。
 * 仍不足则接受已有新增并明确告知，绝不置 degraded。
 */
export const TOPIC_REFRESH_BACKFILL_ROUNDS = 2

/** 来源时效阈值（天）：超过即标「较旧来源」 */
export const SOURCE_STALE_DAYS = 365

/* ------------------------------------------------------------------ *
 * 文章质量门禁（FR-72 / H-16 / Q-31）
 * ------------------------------------------------------------------ */

/**
 * 四口径默认阈值（大模型自由行文）：
 * 锚点 ≥90%、合规零命中、正文非空（不设字数上下限）、≥1 条真实来源（不限定小标题 / 固定结构）
 */
export const QUALITY_THRESHOLD: QualityThreshold = {
  anchorCoverageMin: 0.9,
  // 仅要求正文非空：不设字数下限、不设字数上限（wordCountMax=0 表示不限制）
  wordCountMin: 1,
  wordCountMax: 0,
  // 已废弃：自由行文不限定小标题数量（0 表示不限制，不参与判定）
  h2Min: 0,
  sourceMin: 1,
  staleDays: SOURCE_STALE_DAYS,
}

/* ------------------------------------------------------------------ *
 * 小红书工作台（FR-75 ~ FR-78）
 * ------------------------------------------------------------------ */

export const XHS_LIMITS = {
  /** 标题字数上限（FR-75 ①） */
  titleMax: 20,
  /** 正文字符上限（FR-75 ①） */
  bodyMax: 1000,
  /** 话题个数上限 */
  tagsMax: 10,
  /** 图集张数下限（含封面） */
  cardsMin: 5,
  /** 图集张数上限（含封面） */
  cardsMax: 18,
  /** 单卡标题字数上限（FR-76 ①） */
  cardTitleMax: 20,
  /** 单卡正文行数上限 */
  cardLinesMax: 6,
} as const

/* ------------------------------------------------------------------ *
 * 配图规格与文字层（FR-82 / H-11 / V-04 / V-05）
 * ------------------------------------------------------------------ */

export const IMAGE_SPEC = {
  orientation: '3:4',
  /** 标准画布（V-04） */
  width: 1080,
  height: 1440,
  /** 最低可接受分辨率（V-04） */
  minWidth: 720,
  minHeight: 960,
  /**
   * 单图体积上限（字节）：默认 5MB。
   * V-05「单图压缩阈值」尚未与平台官方文档核实 → 保持可配置，不得当作平台规则硬编码。
   */
  maxBytes: 5 * 1024 * 1024,
  /** V-05 核实状态：未核实前 UI 需标注「待核实」 */
  maxBytesVerified: false,
  /** 允许的扩展名（AI 图为 png，设计渲染兜底为 svg） */
  extensions: ['.png', '.svg', '.jpg', '.jpeg', '.webp'] as string[],
} as const

export const TEXT_LAYER_SPEC = {
  fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif',
  /** 封面 / 内页字号（px，基于 1080×1440 画布） */
  coverFontSize: 92,
  cardFontSize: 64,
  lineFontSize: 40,
  /** 文字颜色（叠在 scrim 之上的浅色字） */
  color: '#FFFFFF',
  /** 四边安全区（px）：越界率必须为 0（H-11） */
  safeArea: { top: 150, right: 90, bottom: 170, left: 90 },
  /** 文字 / 底色最小对比度（H-07 / H-11） */
  minContrastRatio: 4.5,
} as const

/* ------------------------------------------------------------------ *
 * 场景 × 配色矩阵（FR-79）—— 取值与引擎常量完全一致
 * ------------------------------------------------------------------ */

/** 6 个场景（顺序与 design.mjs DESIGN_SCENES 一致） */
export const SCENE_KEYS: SceneKey[] = [...XHS_SCENE_KEYS]

/** 5 套配色（顺序与 engine.mjs SERVER_PALETTES 一致） */
export const PALETTE_KEYS: PaletteKey[] = [...XHS_PALETTE_KEYS]

/** 矩阵规模：6 场景 × 5 配色 = 30 组合 */
export const ASSET_MATRIX_SIZE = SCENE_KEYS.length * PALETTE_KEYS.length

/** 场景中文名（UI 展示用，来自既有 xhsDesign 元数据） */
export function sceneLabel(key: SceneKey): string {
  return sceneMeta(key).label
}

/** 场景适用内容说明（FR-79 ②） */
export function sceneUsage(key: SceneKey): string {
  return sceneMeta(key).desc
}

/** 配色中文名（UI 展示用） */
export function paletteLabel(key: PaletteKey): string {
  return paletteMeta(key).label
}

/** 配色主色（用于预览与降级提示） */
export function paletteSwatch(key: PaletteKey): { from: string; to: string; accent: string } {
  const meta = paletteMeta(key)
  return { from: meta.paperFrom, to: meta.paperTo, accent: meta.accent }
}

/** 素材清单地址（权威源：public/generated/manifest.json） */
export const MANIFEST_URL = '/generated/manifest.json'

/* ------------------------------------------------------------------ *
 * 来源可信度白名单（FR-70 ②）
 * ------------------------------------------------------------------ */

/** 政府 / 央行 / 行业协会 / 权威媒体的域名与站点关键词白名单 */
export const AUTHORITY_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /(^|\.)(gov\.cn|gov)$/i, label: '政府网站' },
  { pattern: /pbc\.gov\.cn/i, label: '中国人民银行' },
  { pattern: /nfra\.gov\.cn/i, label: '国家金融监督管理总局' },
  { pattern: /csrc\.gov\.cn/i, label: '中国证监会' },
  { pattern: /mof\.gov\.cn/i, label: '财政部' },
  { pattern: /mohrss\.gov\.cn/i, label: '人力资源社会保障部' },
  { pattern: /china-cba\.net|cba\.org\.cn/i, label: '中国银行业协会' },
  { pattern: /sac\.net\.cn|amac\.org\.cn/i, label: '行业协会' },
  { pattern: /(xinhuanet\.com|xinhua\.com|people\.com\.cn|cctv\.com|chinadaily\.com\.cn)/i, label: '权威媒体' },
  { pattern: /(jrj\.com\.cn|cnstock\.com|cs\.com\.cn|nbd\.com\.cn|21jingji\.com)/i, label: '财经媒体' },
]

/** 根据来源 URL / 站点名判定可信度等级 */
export function judgeSourceTrust(url?: string, site?: string): SourceTrust {
  const target = `${url ?? ''} ${site ?? ''}`
  if (!target.trim()) return 'unknown'
  if (AUTHORITY_PATTERNS.some((p) => p.pattern.test(target))) return 'authority'
  if (/^https?:\/\//i.test(url ?? '')) return 'general'
  return 'unknown'
}

/** 可信度中文文案（ProvenanceBadge 与列表共用） */
export const SOURCE_TRUST_LABEL: Record<SourceTrust, string> = {
  authority: '权威来源',
  general: '一般来源',
  unknown: '来源未知',
}
