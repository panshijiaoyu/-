/** 简易唯一 ID 生成（本地运行，无外部依赖） */
let counter = 0

export function uid(prefix = 'id'): string {
  counter += 1
  const random = Math.random().toString(36).slice(2, 8)
  const stamp = Date.now().toString(36).slice(-6)
  return `${prefix}_${stamp}${counter.toString(36)}${random}`
}

/** 生成分享 token（只读分享页使用） */
export function shareToken(): string {
  const random = Math.random().toString(36).slice(2, 10)
  const stamp = Date.now().toString(36).slice(-4)
  return `s${stamp}${random}`
}
