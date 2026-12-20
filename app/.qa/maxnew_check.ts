/** QA 收口补测：maxNew = 3 - 已采纳数 名额一致性（已采纳 3/3 → 换一批不联网、池不动） */
import { useAppStore } from '../src/store/useAppStore'
import { readPool } from '../src/lib/dailyTopics'

const BASE = 'http://127.0.0.1:4173'
const realFetch = globalThis.fetch.bind(globalThis)
let fetchCount = 0
globalThis.fetch = ((input: any, init?: any) => {
  const url = typeof input === 'string' ? input : input?.url ?? String(input)
  const abs = url.startsWith('/') ? BASE + url : url
  fetchCount += 1
  return realFetch(abs, init)
}) as typeof fetch

const S = () => useAppStore.getState()
const out: string[] = []
let pass = 0
let fail = 0
const say = (ok: boolean, name: string, detail = ''): void => {
  if (ok) pass += 1
  else fail += 1
  out.push(`${ok ? 'PASS' : 'FAIL'} | ${name}${detail ? ` | ${detail}` : ''}`)
}

async function main(): Promise<void> {
  S().setRole('ADMIN')
  S().resetAllData()
  S().setRole('ADMIN')
  await S().ensureDailyTopicsOnEnter({ platform: 'all' })
  const pool0 = readPool()
  say(pool0.items.length === 3, '当日池 3 条（未采纳）', `items=${pool0.items.length}`)

  // 逐条采纳 3 条
  for (const it of pool0.items) {
    S().adoptTopic(it.topicId, { platform: 'wechat' })
  }
  const pool1 = readPool()
  const adoptedCount = S().topics.filter((t) => t.date === pool1.date && t.status === 'adopted').length
  say(adoptedCount === 3, '已采纳 3 条（占满当日池名额）', `adopted=${adoptedCount} pool=${pool1.items.length}`)

  const before = fetchCount
  const topicsBefore = S().topics.length
  await S().refreshDailyBatch({ platform: 'all' })
  const pool2 = readPool()
  const toast = S().toast?.text ?? ''
  say(fetchCount === before, '已采纳 3/3 时换一批不发起联网（maxNew=0 早退）', `fetch ${before} → ${fetchCount}`)
  say(S().topics.length === topicsBefore, '未新增任何选题实体', `topics ${topicsBefore} → ${S().topics.length}`)
  say(
    pool2.items.length === 3 && pool2.items.every((it) => pool0.items.some((p) => p.topicId === it.topicId)) && pool2.degraded === false,
    '当日池仍为原 3 条（已采纳项不被覆盖、未降级）',
    `items=${pool2.items.length} same=${pool2.items.every((it) => pool0.items.some((p) => p.topicId === it.topicId))} degraded=${pool2.degraded}`,
  )
  say(toast.includes('均已采纳') && toast.includes('未采纳位'), '提示明示名额已满（暂无可替换的未采纳位）', toast)

  // 已采纳 1 条 → maxNew=2：池合并后 ≤3 且无孤儿
  S().resetAllData()
  S().setRole('ADMIN')
  await S().ensureDailyTopicsOnEnter({ platform: 'all' })
  const p0 = readPool()
  S().adoptTopic(p0.items[0].topicId, { platform: 'wechat' })
  const before2 = S().topics.length
  await S().refreshDailyBatch({ platform: 'all' })
  const p2 = readPool()
  const added = S().topics.length - before2
  const orphan = S().topics
    .slice(0, added)
    .filter((t) => !p2.items.some((it) => it.topicId === t.id))
  say(
    added >= 1 && added <= 2 && p2.items.length <= 3 && p2.items.length === 1 + added && orphan.length === 0,
    '已采纳 1 条 → 新增 ≤2 条、池 = 已采纳 1 + 新增（≤3，无孤儿）',
    `added=${added} items=${p2.items.length} orphan=${orphan.length}`,
  )
  say(p2.degraded === false, '换一批后未降级', `degraded=${p2.degraded}`)

  console.log(out.join('\n'))
  console.log(`\n==== 合计 ${pass + fail} 项，通过 ${pass} 项，失败 ${fail} 项 ====`)
}

void main()
