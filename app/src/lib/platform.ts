import type { ArticleStatus, Platform, StyleTheme } from '../types'

export const PLATFORM_META: Record<Platform, { label: string; short: string; tone: string; desc: string }> = {
  wechat: {
    label: '公众号',
    short: '公众号',
    tone: 'bg-[#EAF4EC] text-[#1B7A43]',
    desc: '长文 · 深度解读 · 标题 ≤64 字',
  },
  xhs: {
    label: '小红书',
    short: '小红书',
    tone: 'bg-[#FDECEC] text-[#C0392B]',
    desc: '图文卡片 3:4 · 标题 ≤20 字',
  },
}

export const STATUS_META: Record<ArticleStatus, { label: string; tone: string; hint: string }> = {
  DRAFT: {
    label: '草稿',
    tone: 'bg-[#F0F2F5] text-[#6B7280]',
    hint: '尚未完成事实核查',
  },
  FACT_CHECKED: {
    label: '事实已核',
    tone: 'bg-[#E8F1FB] text-[#1F5FAF]',
    hint: '全部事实论断已绑定权威来源并核实',
  },
  COMPLIANCE_PASSED: {
    label: '合规通过',
    tone: 'bg-[#E7F5EF] text-[#1B7A5A]',
    hint: '合规预检通过，可提交人工复核',
  },
  DRAFT_QUALITY_FAIL: {
    label: '质量未达标',
    tone: 'bg-[#FDF3F2] text-[#B42318]',
    hint: '文章质量四口径（锚点 / 合规 / 字数 / 结构）未全部达标，需修改后重新评估或人工确认',
  },
  HUMAN_REVIEWED: {
    label: '已人工复核',
    tone: 'bg-[#EFEAFB] text-[#5B41B5]',
    hint: '人工复核完成，可设为可发布',
  },
  READY: {
    label: '可发布',
    tone: 'bg-[#FBF3E4] text-[#9A6B18]',
    hint: '等待排期或发布',
  },
  SCHEDULED: {
    label: '已排期',
    tone: 'bg-[#EAF0FB] text-[#2C4E7A]',
    hint: '已排期，等待发布',
  },
  PUBLISHED: {
    label: '已发布',
    tone: 'bg-[#1F3A5F] text-white',
    hint: '已发布上线',
  },
  REJECTED: {
    label: '已退回',
    tone: 'bg-[#FBEAEA] text-[#B42318]',
    hint: '人工复核未通过，需修改后重新提交',
  },
}

/** 状态机顺序（用于进度展示） */
export const STATUS_FLOW: ArticleStatus[] = [
  'DRAFT',
  'FACT_CHECKED',
  'HUMAN_REVIEWED',
  'READY',
  'SCHEDULED',
  'PUBLISHED',
]

export interface MetricFieldDef {
  key: string
  label: string
  /** 是否已接入（未接入的字段在 UI 上灰显并标注"待接入（需创作资质）"） */
  active: boolean
  unit?: string
}

/** 公众号指标（已接入） */
export const WECHAT_FIELDS: MetricFieldDef[] = [
  { key: 'reads', label: '阅读', active: true },
  { key: 'likes', label: '点赞', active: true },
  { key: 'shares', label: '在看 / 分享', active: true },
  { key: 'followers', label: '涨粉', active: true },
]

/** 小红书指标（已接入） */
export const XHS_FIELDS: MetricFieldDef[] = [
  { key: 'views', label: '浏览', active: true },
  { key: 'likes', label: '点赞', active: true },
  { key: 'comments', label: '评论', active: true },
  { key: 'collects', label: '收藏', active: true },
]

/** 未接入指标：仅占位，不显示为 0 */
export const INACTIVE_FIELDS: Record<Platform, MetricFieldDef[]> = {
  wechat: [
    { key: 'exposure', label: '曝光', active: false },
    { key: 'coverCtr', label: '封面点击率', active: false, unit: '%' },
    { key: 'avgReadTime', label: '平均阅读时长', active: false, unit: 's' },
  ],
  xhs: [
    { key: 'exposure', label: '曝光', active: false },
    { key: 'coverCtr', label: '封面点击率', active: false, unit: '%' },
    { key: 'avgViewTime', label: '平均观看时长', active: false, unit: 's' },
    { key: 'followers', label: '涨粉', active: false },
    { key: 'shares', label: '分享', active: false },
  ],
}

export const METRIC_FIELDS: Record<Platform, MetricFieldDef[]> = {
  wechat: WECHAT_FIELDS,
  xhs: XHS_FIELDS,
}

/** 指标口径提示（严格分栏，禁止跨平台相加） */
export const METRIC_NOTICE: Record<Platform, string> = {
  wechat: '公众号口径：阅读 / 点赞 / 在看·分享 / 涨粉，来自公众号后台数据导出。',
  xhs: '小红书口径：浏览 / 点赞 / 评论 / 收藏，来自小红书创作中心。两平台口径不同，不可相加。',
}

/** 把风格 token 转换成可注入的内联 CSS 变量对象 */
export function themeToCssVars(
  theme: StyleTheme | undefined,
  overrides?: Record<string, string>,
): Record<string, string> {
  const tokens: Record<string, string> = { ...(theme?.tokens ?? {}), ...(overrides ?? {}) }
  const vars: Record<string, string> = {}
  Object.keys(tokens).forEach((key) => {
    vars[key] = tokens[key]
  })
  return vars
}
