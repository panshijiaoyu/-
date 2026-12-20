/**
 * 智能选题分方向定义（前后端共用的 key/label 契约）。
 * 注意：key / label 必须与 `server/engine.mjs` 的 `TOPIC_DIRECTIONS` 完全一致
 * （自检 scripts/selfcheck.ts 第 14 节会比对两侧源码）。
 */

export interface TopicDirection {
  key: string
  label: string
  desc: string
}

export const TOPIC_DIRECTIONS: TopicDirection[] = [
  { key: 'news', label: '银行资讯', desc: '监管新规、行业动态、银行公告' },
  { key: 'daily', label: '银行人职场日常', desc: '柜员/客户经理/网点的真实工作日常' },
  { key: 'cert', label: '银行考证', desc: '银行从业/基金/证券/AFP 等报名与备考' },
  { key: 'growth', label: '银行职场提升', desc: '晋升、转岗、竞聘与能力提升' },
  { key: 'campus', label: '银行校招求职', desc: '校招公告、网申、笔试与面试' },
]

export const DEFAULT_DIRECTION_KEY = 'news'

export const DIRECTION_KEYS: string[] = TOPIC_DIRECTIONS.map((d) => d.key)

/** 是否为已知方向 key */
export function isDirectionKey(k: string): boolean {
  return TOPIC_DIRECTIONS.some((d) => d.key === k)
}

/** 方向 key → 中文 label；未知 key 原样返回（空值返回空串） */
export function directionLabel(key?: string): string {
  if (!key) return ''
  return TOPIC_DIRECTIONS.find((d) => d.key === key)?.label ?? key
}
