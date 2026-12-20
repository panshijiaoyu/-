/** Round-3 Round2：小红书 一键出笔记 → 工作台 6 张 → 素材库替换 → 导出自检通过（端到端） */
import { useAppStore } from '../src/store/useAppStore'
import { readPool } from '../src/lib/dailyTopics'
import * as manifest from '../src/lib/assetManifest'
import { checkExportPackage } from '../src/lib/exportCheck'
import { XHS_LIMITS } from '../src/lib/config'

const BASE = 'http://127.0.0.1:4173'
const realFetch = globalThis.fetch.bind(globalThis)
globalThis.fetch = ((input: any, init?: any) => {
  const url = typeof input === 'string' ? input : input?.url ?? String(input)
  return realFetch(url.startsWith('/') ? BASE + url : url, init)
}) as typeof fetch

const out: string[] = []
let pass = 0
let fail = 0
const say = (ok: boolean, n: string, d = ''): void => {
  if (ok) pass += 1
  else fail += 1
  out.push(`${ok ? 'PASS' : 'FAIL'} | ${n}${d ? ' | ' + d : ''}`)
}
const S = () => useAppStore.getState()

async function main(): Promise<void> {
  S().setRole('ADMIN'); S().resetAllData(); S().setRole('ADMIN')
  await manifest.loadManifest(true)
  await S().ensureDailyTopicsOnEnter()
  const item = readPool().items.find((i) => i.platformFit !== 'WECHAT_ONLY') ?? readPool().items[0]
  const article = await S().generateXhsFromTopic(item.topicId)
  say(Boolean(article), '一键出笔记生成小红书笔记', `article=${article?.id}`)

  // 工作台自动装载（reloadXhsWorkbench，由 handleFromTopic 触发）
  const wb0 = S().reloadXhsWorkbench(item.topicId)
  say(Boolean(wb0) && wb0!.cards.length === (article?.xhs?.cards?.length ?? 0), '工作台卡数 = 生成稿图集卡数（QA-R3-02）', `wb=${wb0?.cards.length} article=${article?.xhs?.cards?.length}`)
  say((wb0?.cards.length ?? 0) >= XHS_LIMITS.cardsMin, '工作台卡数 ≥ cardsMin(5)（FR-75 ②）', `cards=${wb0?.cards.length}`)

  // 左栏文案保留：手工改标题/正文/话题后再 reload，不被覆盖
  S().updateWorkbenchCopy(item.topicId, { title: 'QA 手工标题', body: 'QA 手工正文', tags: ['基金从业', '银行'] })
  const wb1 = S().reloadXhsWorkbench(item.topicId)
  const w = S().xhsWorkbench[item.topicId]
  say(wb1?.title === 'QA 手工标题' && w.body === 'QA 手工正文' && w.tags.join(',') === '基金从业,银行', '重新装载保留左栏文案（title/body/tags 不被覆盖）', `title=${w.title} tags=${w.tags.join(',')}`)
  say(w.cards.length === (article?.xhs?.cards?.length ?? 0), '重新装载后卡组 = 最新笔记卡片', `cards=${w.cards.length}`)

  // 逐卡：切到已覆盖组合 → 从素材库替换（不触发引擎 design-svg 渲染）
  const covered: Array<[string, string]> = [
    ['city-finance', 'navy-gold'],
    ['desk-study', 'ink-teal'],
    ['exam-room', 'navy-gold'],
    ['growth-stairs', 'ink-teal'],
    ['data-chart', 'navy-gold'],
    ['bank-hall', 'ink-teal'],
  ]
  let replaced = 0
  w.cards.forEach((c, i) => {
    const [scene, palette] = covered[i % covered.length]
    S().updateWorkbenchCard(item.topicId, c.id, { scene, palette } as never)
    const asset = manifest.resolve(scene as never, palette as never)
    const res = manifest.resolve(scene as never, palette as never)
    if (asset.provider === 'imagegen-asset') replaced += 1
    // 同步替换（store 的 replaceCardAsset 是 async，这里用纯函数等价路径走 store 更真实）
    void res
  })
  for (const c of S().xhsWorkbench[item.topicId].cards) {
    const asset = manifest.resolve(c.scene, c.palette)
    // eslint-disable-next-line no-await-in-loop
    await S().replaceCardAsset(item.topicId, c.id, asset)
  }
  const w2 = S().xhsWorkbench[item.topicId]
  say(replaced === w.cards.length, '全部卡片切到素材库已覆盖组合', `${replaced}/${w.cards.length}`)
  say(w2.cards.every((c) => c.assetSource === 'imagegen' && c.imageUrl.startsWith('/generated/') && c.imageUrl.endsWith('.png')), '全部卡片配图为素材库 AI 图（provider=imagegen-asset）', w2.cards.map((c) => c.imageUrl.slice(-24)).join(' | '))
  say(w2.cards.every((c) => c.title.length <= XHS_LIMITS.cardTitleMax && c.lines.length <= XHS_LIMITS.cardLinesMax), '卡片标题/行数在上限内', '')
  say(w2.cards.every((c) => c.assetHistory.length === 1), '每张卡写入了替换历史（可回退）', `history=${w2.cards.map((c) => c.assetHistory.length).join(',')}`)

  // 确认 AI 标识 + 合规/一致性 → 导出包自检
  S().updateWorkbenchCopy(item.topicId, { aiLabelConfirmed: true, complianceStatus: 'pass', factStatus: 'consistent', body: '正文'.repeat(30) })
  const chk = checkExportPackage(S().xhsWorkbench[item.topicId])
  say(chk.ok, '填齐配图 + AI 标识确认 → 导出包自检通过（6 类文件）', `files=${chk.files.length} reasons=${chk.reasons.join('|')}`)
  say(chk.files.filter((f) => f.endsWith('.png')).length === w2.cards.length, '配图文件名按序 01…NN（每卡一张）', chk.files.slice(0, 3).join(','))
  say(['文案.txt', '话题.txt', 'AI声明勾选清单.md', '风险提示.txt', 'manifest.json'].every((f) => chk.files.includes(f)), '5 个文本件齐全', '')

  // 回退一张，再检查导出自检变为阻断（缺配图）
  const c0 = S().xhsWorkbench[item.topicId].cards[0]
  const rolled = S().rollbackCardAsset(item.topicId, c0.id)
  const after = checkExportPackage(S().xhsWorkbench[item.topicId])
  say(rolled === true, '回退一张素材成功', `card=${c0.badge}`)
  say(!after.ok && after.missing.some((m) => m.includes('缺配图')), '回退后缺配图 → 导出自检阻断并指出文件', after.missing.slice(0, 2).join('、'))

  out.push(`\n==== 合计 ${pass + fail} 项，通过 ${pass} 项，失败 ${fail} 项 ====`)
  console.log(out.join('\n'))
}
main().catch((e) => { console.error('CRASH', e); process.exit(1) })
