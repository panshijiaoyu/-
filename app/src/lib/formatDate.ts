/** 日期时间格式化工具（全部本地时区，中文习惯） */

function pad(n: number): string {
  return n < 10 ? `0${n}` : `${n}`
}

/** 2026-12-19 */
export function toDateStr(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** 2026-12-19 14:03 */
export function toDateTimeStr(d: Date = new Date()): string {
  return `${toDateStr(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** 今天（Y-M-D） */
export function today(): string {
  return toDateStr()
}

/** 现在（Y-M-D H:mm） */
export function now(): string {
  return toDateTimeStr()
}

/** 相对今天的偏移日期，days 可为负 */
export function dayOffset(days: number, base: Date = new Date()): string {
  const d = new Date(base.getTime())
  d.setDate(d.getDate() + days)
  return toDateStr(d)
}

/** 相对今天的偏移日期时间 */
export function dateTimeOffset(days: number, hours = 0): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  d.setHours(d.getHours() + hours)
  return toDateTimeStr(d)
}

/**
 * 宽松解析 'YYYY-MM-DD' 或 'YYYY-MM-DD HH:mm' 为时间戳（毫秒）
 * 解析失败返回 0
 */
export function parseTime(value?: string): number {
  if (!value) return 0
  const normalized = value.replace(/-/g, '/').replace('T', ' ')
  const t = new Date(normalized).getTime()
  return Number.isNaN(t) ? 0 : t
}

/** 展示用：2026-12-19 14:03 → 12-19 14:03 */
export function shortDateTime(value?: string): string {
  if (!value) return '—'
  return value.length >= 16 ? value.slice(5, 16) : value
}

/** 中文星期 */
export function weekdayCN(d: Date = new Date()): string {
  const names = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
  return names[d.getDay()]
}

/** 距离今天的天数（今天=0） */
export function daysAgo(value?: string): number {
  const t = parseTime(value)
  if (!t) return 0
  const diff = Date.now() - t
  return Math.floor(diff / 86400000)
}

/** 数字千分位 */
export function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return '0'
  return n.toLocaleString('zh-CN')
}
