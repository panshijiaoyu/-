/**
 * 自检脚本（仅开发期使用，不参与构建）：
 * 用 esbuild 打包后用 node 运行，验证种子数据与核心状态机逻辑。
 *   npx esbuild scripts/selfcheck.ts --bundle --platform=node --format=cjs --outfile=.selfcheck.cjs && node .selfcheck.cjs
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { buildSeedData } from '../src/data/seed'
import { factsReady, useAppStore } from '../src/store/useAppStore'
import { canBeReady, checkPlatformLimits, eligibleForReview, runQualityGate } from '../src/lib/guards'
import { runComplianceCheck } from '../src/lib/wordlist'
import { paginateXhsCards } from '../src/lib/xhs'
import {
  buildImagePrompt,
  cardsPlainText,
  createCard,
  defaultPalette,
  planCardsFromBlocks,
  XHS_LAYOUTS,
  XHS_PALETTES,
  XHS_PALETTE_KEYS,
} from '../src/lib/xhsDesign'
import {
  buildKnowledgeDrafts,
  classifyModule,
  extractHighlights,
  XHS_MODULE_ICONS,
  XHS_MODULE_KEYS,
  XHS_MODULES,
} from '../src/lib/xhsKnowledge'
import { buildOverviewModel, computeOverviewMetrics, overviewPlainText } from '../src/lib/xhsOverview'
import { fingerprintArticle } from '../src/lib/hash'
import type { Article, AssetManifestEntry, Block, WorkbenchCard, XhsCardPlan, XhsWorkbench } from '../src/types'
import { evaluate, checkAnchorCoverage, checkStructure, checkWordCount, isQualityGated, isOverrideValid } from '../src/lib/quality'
import { isDuplicateTitle, normalizeTitle, similarity, getRecentTitles, inRetryCooldown, probeDateChange, readPool, hasTodayPool, writePool } from '../src/lib/dailyTopics'
import { DEFAULT_DIRECTION_KEY, DIRECTION_KEYS, TOPIC_DIRECTIONS, directionLabel, isDirectionKey } from '../src/lib/topicDirections'
import { hasTodayDirectionPool, readDirectionPools } from '../src/lib/directionTopics'
import {
  DEDUP_SIMILARITY,
  IMAGE_SPEC,
  PALETTE_KEYS,
  QUALITY_THRESHOLD,
  SCENE_KEYS,
  TOPIC_REFRESH_BACKFILL_ROUNDS,
  XHS_LIMITS,
  TOPIC_FOCUS_ROTATION,
} from '../src/lib/config'
import * as wbService from '../src/lib/xhsWorkbench'
import { checkExportPackage, cardFileName } from '../src/lib/exportCheck'
import { isEntryValid, query, resolve as resolveAssetSync, setManifest, specCheck } from '../src/lib/assetManifest'
import { STORAGE_KEY, getNamespaced, initNamespaces, setNamespaced, namespaceKeyList, NAMESPACES } from '../src/lib/storage'
import { envTemplate, IMAGE_PROVIDERS, LLM_PROVIDERS, matchImageProvider, matchLlmProvider, read as readLlmConfig } from '../src/lib/llmConfig'
import { now, today, dayOffset } from '../src/lib/formatDate'
import {
  buildWechatClipboardHtml,
  buildWechatHtml,
  buildWechatPlainText,
  copyWechatForMp,
} from '../src/lib/exportHtml'
import { __test__ as engineTest } from '../server/engine.mjs'

const results: string[] = []
const assert = (name: string, cond: boolean, extra = ''): void => {
  results.push(`${cond ? 'PASS' : 'FAIL'} | ${name}${extra ? ` | ${extra}` : ''}`)
}

/* ---------- 1. 种子数据 ---------- */
const seed = buildSeedData()
assert('种子：6 套风格可用', useAppStore.getState().styles.length === 6)
assert('种子：选题 >= 6', seed.topics.length >= 6, `实际 ${seed.topics.length}`)
assert('种子：文章 >= 6', seed.articles.length >= 6, `实际 ${seed.articles.length}`)
assert('种子：参考 >= 8', seed.references.length === 8, `实际 ${seed.references.length}`)
assert('种子：指标记录 > 0', seed.metrics.length > 0, `实际 ${seed.metrics.length}`)
assert('种子：合规词库 > 10', seed.complianceWords.length > 10, `实际 ${seed.complianceWords.length}`)
assert('种子：平台规则 8 条', seed.platformRules.length === 8)

const statuses = new Set(seed.articles.map((a) => a.status))
;['DRAFT', 'FACT_CHECKED', 'HUMAN_REVIEWED', 'READY', 'SCHEDULED', 'PUBLISHED'].forEach((s) => {
  assert(`种子：覆盖状态 ${s}`, statuses.has(s as never))
})
assert('种子：含小红书版文章', seed.articles.some((a) => a.platform === 'xhs'))

seed.articles.forEach((a) => {
  const level = a.compliance?.level
  const hits = a.compliance?.hits.length ?? 0
  assert(
    `种子文章合规为 pass（${a.status}）`,
    level === 'pass',
    `${a.title} → ${level}/${hits}${hits ? ` 命中：${a.compliance?.hits.map((h) => h.word).join(',')}` : ''}`,
  )
  assert('种子文章指纹已写入', a.fingerprint === fingerprintArticle(a))
})

// 种子中已进入「可发布 / 已排期 / 已发布」的文章必须真实满足门禁（演示数据不能自带违规）
seed.articles
  .filter((a) => a.status === 'READY' || a.status === 'SCHEDULED' || a.status === 'PUBLISHED')
  .forEach((a) => {
    const gate = canBeReady(a, seed.complianceWords, seed.platformRules)
    assert(`种子 ${a.status} 文章满足可发布门禁（${a.title.slice(0, 12)}）`, gate.ok, gate.reasons.join('；'))
  })

/* ---------- 2. 事实核查门槛 ---------- */
const draft = seed.articles.find((a) => a.status === 'DRAFT')!
const reviewedSeed = seed.articles.find((a) => a.status === 'HUMAN_REVIEWED')!
assert('DRAFT 文章事实未全核实（阻断提交）', factsReady(draft).ok === false, factsReady(draft).message)
assert('HUMAN_REVIEWED 文章事实全部核实', factsReady(reviewedSeed).ok === true)

/* ---------- 3. 状态机 ---------- */
const store = useAppStore.getState()

// 3.1 事实未核实 → 无法提交人工复核
assert('未核实事实时 submitHumanReview 被拒', store.submitHumanReview(draft.id) === false)
assert('被拒后状态仍为 DRAFT', useAppStore.getState().articles.find((a) => a.id === draft.id)!.status === 'DRAFT')

// 3.2 人工复核 → 可发布
const readyFromReview = useAppStore.getState().markReady(reviewedSeed.id)
assert('HUMAN_REVIEWED → READY 成功', readyFromReview === true)
const readyArticle = useAppStore.getState().articles.find((a) => a.id === reviewedSeed.id)!
assert('READY 状态已生效', readyArticle.status === 'READY')

// 3.3 编辑正文触发内容指纹校验 → 回退 DRAFT + returnCount +1
useAppStore.getState().updateArticle(reviewedSeed.id, {
  blocks: [...readyArticle.blocks, { id: 'bk_test', type: 'paragraph', text: '新增一段测试内容' }],
})
const revertedArticle = useAppStore.getState().articles.find((a) => a.id === reviewedSeed.id)!
assert('编辑正文后 READY 回退为 DRAFT', revertedArticle.status === 'DRAFT')
assert('回退后 returnCount +1', revertedArticle.returnCount === 1, `returnCount=${revertedArticle.returnCount}`)

// 3.4 合规阻断
const blockedId = draft.id
useAppStore.getState().updateArticle(blockedId, {
  blocks: [{ id: 'bk_bad', type: 'paragraph', text: '这款产品保本保息，稳赚不赔，零风险。' }],
})
const blockedResult = useAppStore.getState().runCompliance(blockedId)
assert('命中高危词 → block', blockedResult?.level === 'block', JSON.stringify(blockedResult?.hits.map((h) => h.word)))
assert(
  '合规阻断后无法提交人工复核',
  useAppStore.getState().submitHumanReview(blockedId) === false,
)

// 3.5 排期 / 发布
const readyNow = useAppStore.getState().articles.find((a) => a.id === draft.id)
assert('被阻断文章状态为 DRAFT', readyNow!.status === 'DRAFT')

// 3.6 分享 token
const token = useAppStore.getState().generateShare(reviewedSeed.id)
const shared = useAppStore.getState().articles.find((a) => a.shareToken && a.shareToken === token)
assert('生成只读分享 token 可反查文章', Boolean(shared))

// 3.7 选题采纳 → 创建文章
const pendingTopic = useAppStore.getState().topics.find((t) => t.status === 'pending')!
const adopted = await useAppStore.getState().adoptTopic(pendingTopic.id, { autoWrite: false })
assert('采纳选题创建草稿文章', Boolean(adopted) && adopted!.status === 'DRAFT')
assert(
  '采纳后选题状态变为 adopted',
  useAppStore.getState().topics.find((t) => t.id === pendingTopic.id)!.status === 'adopted',
)

// 3.8 新建文章的合规性（无"最"类极限词污染）
const newArticle = useAppStore.getState().articles.find((a) => a.id === adopted!.id)!
const newCompliance = useAppStore.getState().runCompliance(newArticle.id)
assert('新采纳文章合规预检非 block', newCompliance?.level !== 'block', `level=${newCompliance?.level}`)

// 3.9 记录删除 → 回收站
const logCountBefore = useAppStore.getState().recordLogs.length
const firstLogId = useAppStore.getState().recordLogs[0].id
useAppStore.getState().deleteLogs([firstLogId])
assert('删除记录后流水 -1', useAppStore.getState().recordLogs.length === logCountBefore - 1)
assert('删除的记录进入回收站', useAppStore.getState().recycleBin.some((r) => r.payload.id === firstLogId))
useAppStore.getState().restoreFromRecycle([useAppStore.getState().recycleBin[0].id])
assert('回收站可恢复', useAppStore.getState().recordLogs.length === logCountBefore)

// 3.10 角色权限
useAppStore.getState().setRole('VIEWER')
assert('VIEWER 无法创建文章', useAppStore.getState().createArticle({ title: 'x' }) === null)
assert('VIEWER 无法删除记录', (() => {
  const before = useAppStore.getState().recordLogs.length
  useAppStore.getState().deleteLogs([useAppStore.getState().recordLogs[0].id])
  return useAppStore.getState().recordLogs.length === before
})())
useAppStore.getState().setRole('EDITOR')
assert('EDITOR 无法修改平台规则', (() => {
  useAppStore.getState().updatePlatformRule('xhs.title.max', '99')
  return useAppStore.getState().platformRules.find((r) => r.key === 'xhs.title.max')!.value === '20'
})())
useAppStore.getState().setRole('ADMIN')

/* ---------- 4. 小红书卡片分页 ---------- */
const xhsArticle = seed.articles.find((a) => a.platform === 'xhs')!
const cards = paginateXhsCards(xhsArticle.title, xhsArticle.xhs?.coverTitle ?? xhsArticle.title, xhsArticle.blocks)
assert('小红书卡片含封面且 >= 2 张', cards.length >= 2 && cards[0].kind === 'cover', `cards=${cards.length}`)
assert('卡片序号连续', cards.every((c, i) => c.index === i))
assert('小红书正文长度 > 0', xhsArticle.blocks.length > 0)

/* ---------- 5. 风格切换不改内容（结构层验证） ---------- */
// 注意：块 id 是随机生成的，必须从 store 里的同一篇文章取快照
const storeXhs = useAppStore.getState().articles.find((a) => a.id === xhsArticle.id)!
const before = JSON.stringify(storeXhs.blocks)
const styleIds = useAppStore.getState().styles.map((s) => s.id)
styleIds.forEach((id) => useAppStore.getState().setArticleStyle(xhsArticle.id, id))
assert(
  '切换 6 套风格后正文 blocks 零丢失',
  JSON.stringify(useAppStore.getState().articles.find((a) => a.id === xhsArticle.id)!.blocks) === before,
)

/* ---------- 6. 门禁回归（QA 缺陷修复 P0 / P1 / P2） ---------- */
const S = () => useAppStore.getState()
const byId = (id: string) => S().articles.find((a) => a.id === id)!
const wordsNow = () => S().complianceWords
const rulesNow = () => S().platformRules

/** 干净正文：不含任何合规词库命中项 */
const SAFE_TEXT = '银行从业资格考试包含两门科目。'

function makeCheckedArticle(title: string, platform: 'wechat' | 'xhs' = 'wechat'): string {
  const created = S().createArticle({ title, platform, aiLabel: true })
  assert(`回归夹具：创建文章成功（${title}）`, Boolean(created))
  const id = created!.id
  S().updateBlocks(id, [{ id: `${id}_b1`, type: 'paragraph', text: SAFE_TEXT }])
  S().addFact(id)
  const fact = byId(id).facts[0]
  S().updateFact(id, fact.id, {
    claim: '银行从业资格考试包含两门科目',
    sourceName: '中国银行业协会',
    sourceUrl: 'https://www.china-cba.net/',
    status: 'verified',
  })
  return id
}

function toHumanReviewed(title: string, platform: 'wechat' | 'xhs' = 'wechat'): string {
  const id = makeCheckedArticle(title, platform)
  S().runFactCheck(id)
  S().runCompliance(id)
  const submitted = S().submitHumanReview(id)
  assert(
    `回归夹具：提交人工复核成功（${title}）`,
    submitted && byId(id).status === 'HUMAN_REVIEWED',
    `status=${byId(id).status}`,
  )
  return id
}

function toReady(title: string, platform: 'wechat' | 'xhs' = 'wechat'): string {
  const id = toHumanReviewed(title, platform)
  const ready = S().markReady(id)
  assert(
    `回归夹具：设为可发布成功（${title}）`,
    ready && byId(id).status === 'READY',
    `status=${byId(id).status} toast=${S().toast?.text ?? ''}`,
  )
  return id
}

// 6.1 P0-01：已人工复核文章改正文 → 回退 DRAFT + returnCount+1 + 设为可发布被禁
const idA = toHumanReviewed('回归A人工复核回退')
const beforeA = byId(idA)
S().updateArticle(idA, {
  blocks: [...beforeA.blocks, { id: 'bk_a2', type: 'paragraph', text: '复核之后又补了一段正文。' }],
})
const afterA = byId(idA)
assert('P0-01：HUMAN_REVIEWED 后编辑正文 → 回退 DRAFT', afterA.status === 'DRAFT', `status=${afterA.status}`)
assert('P0-01：回退时 returnCount +1', afterA.returnCount === beforeA.returnCount + 1, `${beforeA.returnCount} → ${afterA.returnCount}`)
assert('P0-01：回退后合规结论与指纹缓存被清空', afterA.compliance === undefined && afterA.fingerprint === undefined)
assert('P0-01：回退后设为可发布被拒', S().markReady(idA) === false && byId(idA).status === 'DRAFT')

// 6.2 P0-01：已复核文章注入高危词 → 编辑即回退，且提交/发布出口被实时合规拦截
const idA2 = toHumanReviewed('回归A2高危词注入')
S().updateArticle(idA2, { blocks: [{ id: 'bk_bad2', type: 'paragraph', text: '本产品保本保息，零风险。' }] })
assert('P0-01：复核后写入高危词 → 回退 DRAFT', byId(idA2).status === 'DRAFT', `status=${byId(idA2).status}`)
assert('P0-01：回退后 submitHumanReview 被实时合规拒绝', S().submitHumanReview(idA2) === false)
assert('P0-01：回退后 markReady 被拒', S().markReady(idA2) === false && byId(idA2).status === 'DRAFT')

// 6.3 P0-02：READY 后删除全部事实 → 回退；0 事实不可提交/排期/发布
const idB = toReady('回归B删空事实')
byId(idB)
  .facts.map((f) => f.id)
  .forEach((fid) => S().removeFact(idB, fid))
const afterB = byId(idB)
assert('P0-02：READY 后删除全部事实 → 回退 DRAFT', afterB.status === 'DRAFT' && afterB.facts.length === 0, `status=${afterB.status} facts=${afterB.facts.length}`)
assert('P0-02：0 事实时 submitHumanReview 被拒', S().submitHumanReview(idB) === false)
assert('P0-02：0 事实时 schedulePublish 被拒', S().schedulePublish(idB, '2026-12-26 09:00') === false)
assert('P0-02：0 事实时 markPublished 被拒', S().markPublished(idB) === false)
const zeroGate = canBeReady(afterB, wordsNow(), rulesNow())
assert(
  'P0-02：canBeReady 对 0 事实返回 false',
  zeroGate.ok === false && zeroGate.reasons.some((r) => r.includes('事实核查未通过')),
  zeroGate.reasons.join('；'),
)

// 6.4 P0-02：READY 后新增未核实事实 → 回退 + 不可发布
const idB2 = toReady('回归B2新增事实')
S().addFact(idB2)
assert('P0-02：READY 后新增未核实事实 → 回退 DRAFT', byId(idB2).status === 'DRAFT', `status=${byId(idB2).status}`)
assert('P0-02：存在未核实事实时 markPublished 被拒', S().markPublished(idB2) === false)

// 6.5 P1-01 / P1-02 / P0-01：已排期文章改事实 → 回退 DRAFT + 排期记录作废 + 提交复核被拒
const idC = toReady('回归C已排期改事实')
assert('回归C：排期成功', S().schedulePublish(idC, '2026-12-26 09:00') === true && byId(idC).status === 'SCHEDULED')
assert(
  'P1-02：SCHEDULED 状态不可提交人工复核',
  eligibleForReview('SCHEDULED') === false && S().submitHumanReview(idC) === false && byId(idC).status === 'SCHEDULED',
)
assert('回归C：排期记录已生成', S().publishRecords.some((r) => r.articleId === idC && r.status === 'scheduled'))
S().updateFact(idC, byId(idC).facts[0].id, { claim: '改过的论断', sourceName: '改过的来源' })
const afterC = byId(idC)
assert('P1-01：SCHEDULED 后改事实 → 回退 DRAFT', afterC.status === 'DRAFT', `status=${afterC.status}`)
assert('P1-01：改事实后原核实结论失效（自动降为 unverified）', afterC.facts[0].status === 'unverified', `status=${afterC.facts[0].status}`)
assert('P0-01：回退后关联排期记录作废', !S().publishRecords.some((r) => r.articleId === idC && r.status === 'scheduled'))
assert('P1-02：事实未重新核实前 submitHumanReview 被拒', S().submitHumanReview(idC) === false && byId(idC).status === 'DRAFT')

// 6.6 P0-02：已排期文章删除事实同样回退并作废排期
const idC2 = toReady('回归C2已排期删事实')
assert('回归C2：排期成功', S().schedulePublish(idC2, '2026-12-27 09:00') === true)
S().removeFact(idC2, byId(idC2).facts[0].id)
assert('P0-02：SCHEDULED 后 removeFact → 回退 DRAFT', byId(idC2).status === 'DRAFT', `status=${byId(idC2).status}`)
assert('P0-02：removeFact 回退后排期记录作废', !S().publishRecords.some((r) => r.articleId === idC2 && r.status === 'scheduled'))

// 6.7 P1-03：新增高危词 → 存量文章缓存失效；SCHEDULED 预检 block 即回退且不可发布
const idD = toReady('回归D新增高危词')
assert('回归D：排期成功', S().schedulePublish(idD, '2026-12-28 09:00') === true && byId(idD).status === 'SCHEDULED')
assert('P1-03：词库新增前文章指纹存在', Boolean(byId(idD).fingerprint))
assert('P1-03：新增高危词成功', S().addComplianceWord('两门科目', '回归测试组', 'block') === true)
assert(
  'P1-03：词库变更后存量文章合规结论与指纹被清空',
  S().articles.every((a) => a.compliance === undefined && a.fingerprint === undefined),
)
assert('P1-03：新增高危词后 markPublished 实时复检被拒', S().markPublished(idD) === false && byId(idD).status === 'SCHEDULED')
const dResult = S().runCompliance(idD)
assert('P1-03：合规预检命中新增高危词 → block', dResult?.level === 'block', `level=${dResult?.level}`)
const afterD = byId(idD)
assert('P1-03：block 后 SCHEDULED 回退 DRAFT', afterD.status === 'DRAFT', `status=${afterD.status}`)
assert('P1-03：block 回退后 returnCount +1', afterD.returnCount === 1, `returnCount=${afterD.returnCount}`)
assert('P1-03：block 回退后排期记录作废', !S().publishRecords.some((r) => r.articleId === idD && r.status === 'scheduled'))
assert('P1-03：block 后 submitHumanReview 被拒', S().submitHumanReview(idD) === false)
assert('P1-03：block 后 markReady 被拒', S().markReady(idD) === false)
S().removeComplianceWord('两门科目', '回归测试组')
assert(
  'P1-03：删除词条后存量文章缓存同样失效',
  S().articles.every((a) => a.compliance === undefined && a.fingerprint === undefined),
)

// 6.8 P1-05：READY 后关闭 AI 标识 → 回退；aiLabel 属于结构性字段
const idE = toReady('回归E关闭AI标识')
S().updateArticle(idE, { aiLabel: false })
assert('P1-05：READY 后关闭 AI 标识 → 回退 DRAFT', byId(idE).status === 'DRAFT', `status=${byId(idE).status}`)
const eGate = canBeReady(byId(idE), wordsNow(), rulesNow())
assert(
  'P1-05：AI 标识关闭时 canBeReady 返回 false',
  eGate.ok === false && eGate.reasons.some((r) => r.includes('AI 辅助生成标识')),
  eGate.reasons.join('；'),
)

// 6.9 P1-06：小红书平台限制纳入门禁与导出出口
const idF = toHumanReviewed('这是一个特别特别长的小红书笔记标题超过二十个字', 'xhs')
const fLimits = checkPlatformLimits(byId(idF), rulesNow())
assert(
  'P1-06：checkPlatformLimits 检出小红书标题超限',
  fLimits.ok === false && fLimits.over.some((o) => o.includes('标题')),
  fLimits.over.join(' / '),
)
const fGate = canBeReady(byId(idF), wordsNow(), rulesNow())
assert(
  'P1-06：小红书超限时 canBeReady 返回 false',
  fGate.ok === false && fGate.reasons.some((r) => r.includes('小红书平台限制')),
  fGate.reasons.join('；'),
)
assert('P1-06：小红书超限时 markReady 被拒', S().markReady(idF) === false && byId(idF).status === 'HUMAN_REVIEWED')

// 6.10 P2-02：updateArticle 不接受 status / returnCount；createArticle 只取白名单
type UpdateArticleFn = ReturnType<typeof useAppStore.getState>['updateArticle']
const idG = makeCheckedArticle('回归G白名单')
S().updateArticle(idG, { status: 'PUBLISHED', returnCount: 99 } as unknown as Parameters<UpdateArticleFn>[1])
assert('P2-02：updateArticle 运行时忽略 status/returnCount', byId(idG).status === 'DRAFT' && byId(idG).returnCount === 0)
const forged = S().createArticle({ title: '回归G伪造状态', status: 'PUBLISHED', returnCount: 99 } as never)
assert(
  'P2-02：createArticle 忽略 status/returnCount',
  Boolean(forged) && forged!.status === 'DRAFT' && forged!.returnCount === 0 && forged!.facts.length === 0,
)

// 6.11 P2-10：revertToDraft 专用迁移（清合规缓存、复核之后计次、作废排期）
const idH = toReady('回归H转为草稿')
assert('回归H：排期成功', S().schedulePublish(idH, '2026-12-29 09:00') === true)
S().revertToDraft(idH)
const afterH = byId(idH)
assert('P2-10：SCHEDULED 转为草稿 → DRAFT', afterH.status === 'DRAFT', `status=${afterH.status}`)
assert('P2-10：转为草稿清空合规缓存与指纹', afterH.compliance === undefined && afterH.fingerprint === undefined)
assert('P2-10：已进复核阶段转为草稿计一次退回', afterH.returnCount === 1, `returnCount=${afterH.returnCount}`)
assert('P2-10：转为草稿作废排期记录', !S().publishRecords.some((r) => r.articleId === idH && r.status === 'scheduled'))

// 6.12 P2-05：仅 HUMAN_REVIEWED / READY 可退回修改；REJECTED 需重新提交复核
const idI = toHumanReviewed('回归I退回修改')
S().rejectArticle(idI)
assert('P2-05：HUMAN_REVIEWED 可退回修改 → REJECTED', byId(idI).status === 'REJECTED', `status=${byId(idI).status}`)
const rejectCount = byId(idI).returnCount
S().rejectArticle(idI)
assert(
  'P2-05：REJECTED 不可再次退回（计数不再累加）',
  byId(idI).status === 'REJECTED' && byId(idI).returnCount === rejectCount,
  `returnCount=${byId(idI).returnCount}`,
)
assert('P2-05：REJECTED 可重新提交人工复核', S().submitHumanReview(idI) === true && byId(idI).status === 'HUMAN_REVIEWED')

// 6.13 P2-04：合规匹配归一化（空格 / 分隔符 / 全半角）
const spaced = runComplianceCheck('本产品保本 保息，稳赚 不赔', wordsNow())
assert(
  'P2-04：加空格仍命中「保本保息」',
  spaced.level === 'block' && spaced.hits.some((h) => h.word === '保本保息'),
  spaced.hits.map((h) => h.word).join(','),
)
const spaced2 = runComplianceCheck('保 本 保 息', wordsNow())
assert(
  'P2-04：逐字加分隔符仍命中「保本保息」',
  spaced2.hits.some((h) => h.word === '保本保息'),
  spaced2.hits.map((h) => h.word).join(','),
)
const fullWidth = runComplianceCheck('收益１００％', wordsNow())
assert(
  'P2-04：全角数字仍命中「100%」',
  fullWidth.hits.some((h) => h.word === '100%'),
  fullWidth.hits.map((h) => h.word).join(','),
)
const daily = runComplianceCheck('最近很多同学问考证顺序，最后再讲一遍最初的规划。', wordsNow())
assert('P2-04：「最近/最后/最初」不误伤', daily.level === 'pass', `${daily.level} hits=${daily.hits.map((h) => h.word).join(',')}`)

// 6.14 P1-04：编辑文案模板不会误关开关；setAiLabel 布尔兜底
const templateBefore = S().aiLabelTemplate
S().setAiLabel(S().aiLabelEnabled, '本文由 AI 辅助生成，{state}。')
assert('P1-04：保存文案模板后 AI 标识开关保持原值', S().aiLabelEnabled === true)
assert('P1-04：文案模板已生效', S().aiLabelTemplate === '本文由 AI 辅助生成，{state}。')
S().setAiLabel(undefined as unknown as boolean, S().aiLabelTemplate)
assert('P1-04：setAiLabel 布尔兜底（undefined → false）', S().aiLabelEnabled === false)
S().setAiLabel(true, templateBefore)

// 6.15 源码级守卫断言（UI 禁用与「单一真源」引用关系）
const readSrc = (rel: string): string => readFileSync(resolve(process.cwd(), rel), 'utf8')
const dashboardSrc = readSrc('src/pages/Dashboard.tsx')
const materialsSrc = readSrc('src/pages/Materials.tsx')
const publishSrc = readSrc('src/pages/Publish.tsx')
const composeSrc = readSrc('src/pages/Compose.tsx')
const settingsSrc = readSrc('src/pages/Settings.tsx')
const storeSrc = readSrc('src/store/useAppStore.ts')

assert(
  'P2-03：工作台「采纳并创作 / 忽略」按钮随角色禁用（采纳按钮另受撰写中 busy 约束）',
  dashboardSrc.includes('disabled={!writable}') &&
    dashboardSrc.includes('disabled={!writable || Boolean(adoptingId) || Boolean(busy)}') &&
    dashboardSrc.includes('canWrite(role)'),
)
assert(
  'P2-03：素材中心配图删除按钮随角色禁用',
  materialsSrc.includes('disabled={disabled}') && materialsSrc.includes('disabled={role === \'VIEWER\'}'),
)
assert(
  'P1-06：/publish 导出走 checkPlatformLimits（与 /compose 一致）',
  publishSrc.includes('checkPlatformLimits(article, platformRules)') &&
    composeSrc.includes('checkPlatformLimits(article, platformRules)'),
)
assert(
  'P1-04：Settings 修改文案模板不再写入 e.target.checked',
  !settingsSrc.includes('setAiLabel(e.target.checked, e.target.value)') &&
    settingsSrc.includes('setAiLabel(aiLabelEnabled, e.target.value)'),
)
assert(
  '单一真源：store 的门禁全部来自 lib/guards',
  storeSrc.includes("from '../lib/guards'") &&
    storeSrc.includes('canBeReady(article, state.complianceWords, state.platformRules)') &&
    storeSrc.includes('eligibleForReview(article.status)'),
)
assert(
  'P1-02：Compose 提交复核按钮使用 eligibleForReview 白名单',
  composeSrc.includes('eligibleForReview(article.status)') && composeSrc.includes('canBeReady(article, complianceWords, platformRules)'),
)

/* ---------- 7. AI 内容能力补齐（FR-70 ~ FR-82 / T11 ~ T15） ---------- */
const guardsSrc = readSrc('src/lib/guards.ts')
const qualitySrc = readSrc('src/lib/quality.ts')

// 7.1 每日选题：标题归一化 + 7 天去重（FR-71 / XF-12）
assert('T12：标题归一化忽略空白与标点', normalizeTitle('银行人 考证 书单：先考这本') === normalizeTitle('银行人考证书单，先考这本'))
assert(
  'T12：归一化后相同的标题相似度为 1',
  similarity('银行人 考证 书单：先考这本', '银行人考证书单，先考这本') === 1,
)
assert(
  'T12：近重复标题被判为重复（7 天去重窗口）',
  isDuplicateTitle('银行人 考证 书单：先考这本', ['银行人考证书单，先考这本'], DEDUP_SIMILARITY) === true,
)
assert(
  'T12：无关标题不误判重复',
  similarity('银行人考证书单', '柜员转岗客户经理的证书清单') < DEDUP_SIMILARITY,
)
assert(
  'T12：7 天窗口只取窗口内标题（且不含「今天」，避免换一批被当日标题排空）',
  getRecentTitles(
    [
      { title: '今天的选题', date: today() },
      { title: '很久以前的选题', date: '2025-01-01' },
    ],
    7,
  ).length === 0 &&
    getRecentTitles(
      [
        { title: '今天的选题', date: today() },
        { title: '6 天前的选题', date: dayOffset(-6) },
      ],
      7,
    ).length === 1 &&
    getRecentTitles([{ title: '今天的选题', date: today() }], 7, true).length === 1,
)
assert('T12：DRAFT_QUALITY_FAIL 不进入可提交复核白名单', eligibleForReview('DRAFT_QUALITY_FAIL') === false)

// 7.2 文章质量门禁四口径（FR-72 / H-16）
const filler = '备考建议按周排期，先把大纲过一遍再做真题演练，保持稳定节奏，遇到错题当天回看并整理成自己的笔记。'
function padBody(base: string, target: number): string {
  let text = base
  while (text.length < target) text += filler
  return text.slice(0, target)
}
const goodBody = padBody('银行从业资格考试的备考路径可以拆成三个阶段推进。', 1400)
const qualitySources = [{ title: '银行业专业人员职业资格考试介绍', url: 'https://www.china-cba.net/', site: '中国银行业协会' }]
const goodBlocks: Block[] = [
  { id: 'qb0', type: 'paragraph', text: '引言：本文面向银行新人与转岗同事，系统梳理备考路径与时间安排。' },
  { id: 'qb1', type: 'heading', text: '一、考试科目与难度分布' },
  { id: 'qb2', type: 'paragraph', text: '银行从业资格考试含两个科目 [src:1]。' },
  { id: 'qb3', type: 'paragraph', text: goodBody },
  { id: 'qb4', type: 'heading', text: '二、备考节奏与时间安排' },
  { id: 'qb5', type: 'paragraph', text: '建议按周排期推进，每周固定复盘一次。' },
  { id: 'qb6', type: 'heading', text: '三、常见误区与心态调节' },
  { id: 'qb7', type: 'paragraph', text: '风险提示：本文仅供学习参考，不构成任何投资建议。' },
]
const goodArticle: Article = {
  id: 'ar_quality_ok',
  title: '银行人考证：从准备到通关的备考路径',
  platform: 'wechat',
  blocks: goodBlocks,
  styleId: 'business-classic',
  status: 'DRAFT',
  facts: [
    {
      id: 'qf1',
      claim: '银行从业资格考试含两个科目',
      sourceName: '中国银行业协会',
      sourceUrl: 'https://www.china-cba.net/',
      status: 'verified',
      anchor: '[src:1]',
    },
  ],
  returnCount: 0,
  aiLabel: true,
  generation: { engine: 'rule', generatedAt: now(), searchProvider: 'bing', sources: qualitySources },
  createdAt: now(),
  updatedAt: now(),
}
const goodReport = evaluate(goodArticle, qualitySources, { words: wordsNow() })
assert('T13：合规样例文章四口径全部通过', goodReport.passed === true, goodReport.failures.join(' / '))
assert('T13：质量报告含四口径检查项', goodReport.checks.length === 4)
assert('T13：质量报告绑定内容指纹', goodReport.fingerprint === fingerprintArticle(goodArticle))
assert(
  'T13：门禁适用范围=带生成元数据的公众号稿',
  isQualityGated(goodArticle) === true && isQualityGated(seed.articles[0]) === false,
)

const shortArticle: Article = { ...goodArticle, blocks: [{ id: 's1', type: 'paragraph', text: '内容很短 [src:1]。' }] }
const shortReport = evaluate(shortArticle, qualitySources, { words: wordsNow() })
assert(
  'T13：字数不再设上下限（短稿不因字数不足被判未达标）',
  shortReport.passed === true && checkWordCount(shortArticle).ok === true,
  shortReport.failures.join(' / '),
)
const noAnchorArticle: Article = {
  ...goodArticle,
  blocks: goodBlocks.map((b) => (b.id === 'qb2' ? { ...b, text: '银行从业资格考试含两个科目。' } : b)),
}
assert('T13：正文缺锚点 → 锚点覆盖不达标', checkAnchorCoverage(noAnchorArticle, qualitySources).ok === false)
assert(
  'T13：正文缺锚点 → 质量未达标（仍由锚点口径阻断）',
  evaluate(noAnchorArticle, qualitySources, { words: wordsNow() }).passed === false,
)
const badSourceArticle: Article = {
  ...goodArticle,
  facts: [{ ...goodArticle.facts[0], sourceUrl: 'https://not-registered.example.com/x' }],
}
assert('T13：锚点指向未登记来源 → 不达标', checkAnchorCoverage(badSourceArticle, qualitySources).ok === false)
const noStructureArticle: Article = { ...goodArticle, blocks: goodBlocks.filter((b) => b.type !== 'heading') }
assert(
  'T13：不限定行文结构（缺小标题不再阻断）',
  checkStructure(noStructureArticle).ok === true &&
    evaluate(noStructureArticle, qualitySources, { words: wordsNow() }).passed === true,
  checkStructure(noStructureArticle).detail,
)
assert(
  'T13：真实来源 ≥1 仍保留为口径（无真实来源 → 不达标）',
  checkStructure({ ...goodArticle, facts: [], generation: { engine: 'llm', generatedAt: now(), sources: [] } }).ok === false,
)
const riskyArticle: Article = {
  ...goodArticle,
  blocks: [...goodBlocks, { id: 'qb9', type: 'paragraph', text: '本产品保本保息，稳赚不赔。' }],
}
assert(
  'T13：命中高危词 → 质量不达标',
  evaluate(riskyArticle, qualitySources, { words: wordsNow() }).passed === false,
)
const badGate = canBeReady(noAnchorArticle, wordsNow(), rulesNow())
assert(
  'T13：质量未达标时 canBeReady 返回 false 并列原因',
  badGate.ok === false && badGate.reasons.some((r) => r.includes('质量门禁未通过')),
  badGate.reasons.join('；'),
)
assert('T13：质量门禁并入 canBeReady（唯一出口，无旁路）', guardsSrc.includes('isQualityGated(article)') && guardsSrc.includes('qualityReady(article,'))

// 人工确认留痕：绑定内容指纹，改动即失效
const overrideNow = { at: now(), operator: '管理员', note: '人工逐项核对通过', fingerprint: fingerprintArticle(noAnchorArticle) }
assert('T13：留痕绑定当前指纹时有效', isOverrideValid(overrideNow, noAnchorArticle) === true)
assert(
  'T13：正文改动后留痕自动失效',
  isOverrideValid(overrideNow, {
    ...noAnchorArticle,
    blocks: [...noAnchorArticle.blocks, { id: 's9', type: 'paragraph', text: '又补了一段正文。' }],
  }) === false,
)
assert('T13：空原因留痕无效', isOverrideValid({ ...overrideNow, note: '   ' }, noAnchorArticle) === false)
const waivedGate = canBeReady({ ...noAnchorArticle, qualityOverride: overrideNow }, wordsNow(), rulesNow())
assert(
  'T13：有效留痕可豁免质量门禁并给出留痕说明',
  waivedGate.ok === true && (waivedGate.waived ?? []).some((w) => w.includes('人工确认豁免')),
  waivedGate.reasons.join('；'),
)
// 留痕与报告同一结论：有效留痕写进报告；留痕失效（内容已改）则不写进报告
const waivedReport = evaluate(noAnchorArticle, [], { words: wordsNow(), override: overrideNow })
assert(
  'T13：有效留痕写入质量报告',
  waivedReport.passed === false && waivedReport.humanOverride?.note === overrideNow.note && isOverrideValid(waivedReport.humanOverride, noAnchorArticle),
)
const staleReport = evaluate(
  { ...noAnchorArticle, blocks: [...noAnchorArticle.blocks, { id: 's10', type: 'paragraph', text: '内容又改了。' }] },
  [],
  { words: wordsNow(), override: overrideNow },
)
assert('T13：留痕失效后不再写入质量报告（杜绝绕过）', staleReport.humanOverride === undefined)

/* ---------- 7.2.1 公众号写稿：大模型自由行文（不限定结构、不限制字数、无模板稿兜底） ---------- */
const engineSrc = readSrc('server/engine.mjs')
const wechatPrompt = engineTest.buildWechatSystemPrompt() as string
assert(
  '写稿提示词：不限定结构、不限制字数（移除旧模板结构硬要求）',
  wechatPrompt.includes('不限定结构') &&
    wechatPrompt.includes('不限制字数') &&
    wechatPrompt.includes('content') &&
    wechatPrompt.includes('[src:n]') &&
    !wechatPrompt.includes('1200-1800') &&
    !wechatPrompt.includes('3 个左右小标题') &&
    !wechatPrompt.includes('blocks 为结构化内容块数组'),
)
assert(
  '写稿引擎：公众号写稿不再静默降级、不再返回规则模板稿',
  !engineSrc.includes('已用规则合成') &&
    !engineSrc.includes('整合成 3 个问题') &&
    !engineSrc.includes('一、最近发生了什么') &&
    !engineSrc.includes('三、下一步怎么做') &&
    !engineSrc.includes('buildRuleArticle') &&
    engineSrc.includes('不会生成模板稿') &&
    engineSrc.includes("engine: 'none'"),
)

// 无空行 Markdown 也能正确切块（标题 + 正文 + 列表 + 引用）
const mdContent = [
  '## 小标题一',
  '正文第一段 [src:1]。',
  '继续同一段。',
  '- 列表项一 [src:1]',
  '- 列表项二',
  '> 引用一句',
  '## 小标题二',
  '正文第二段。',
  '- 列表 A',
  '- 列表 B',
  '> 引用二',
].join('\n')
const mdBlocks = engineTest.parseArticleContent(mdContent) as Array<{ type: string; text?: string; items?: string[] }>
assert(
  '写稿解析：无空行 Markdown 解析出正确块类型（≥6 块）',
  mdBlocks.length >= 6 &&
    mdBlocks.filter((b) => b.type === 'heading').length === 2 &&
    mdBlocks.filter((b) => b.type === 'list').length === 2 &&
    mdBlocks.filter((b) => b.type === 'quote').length === 2 &&
    mdBlocks.some((b) => b.type === 'paragraph' && (b.text ?? '').includes('正文第一段')),
  `blocks=${mdBlocks.map((b) => b.type).join(',')}`,
)

// 重试 / 红线分级 / 不因篇幅重试（注入 ask，覆盖写稿核心）
const draftSources = [
  {
    n: 1,
    title: '银行业专业人员职业资格考试介绍',
    url: 'https://www.china-cba.net/',
    site: '中国银行业协会',
    snippet: '银行业专业人员职业资格考试设两个科目',
    date: '2026-01-05',
  },
]
const draftTopic = { title: '银行从业资格考试报名安排' }
let askCallsRetry = 0
const retryDraft = await engineTest.draftWechatArticle({
  topic: draftTopic,
  src: draftSources,
  ask: async () => {
    askCallsRetry += 1
    if (askCallsRetry === 1) throw new Error('大模型返回内容不是合法 JSON')
    return {
      title: '银行从业资格考试报名安排',
      content: '银行从业资格考试含两个科目 [src:1]。\n\n备考建议按周排期推进。',
      facts: [{ claim: '银行从业资格考试含两个科目', sourceIndex: 1 }],
    }
  },
})
assert(
  '写稿重试：首次非 JSON 只重试恰好一次并成功',
  askCallsRetry === 2 &&
    (retryDraft.blocks as unknown[]).length >= 2 &&
    (retryDraft.facts as Array<{ anchor: string }>)[0]?.anchor === '[src:1]',
  `calls=${askCallsRetry}`,
)
let askCallsTwice = 0
let twiceError = ''
try {
  await engineTest.draftWechatArticle({
    topic: draftTopic,
    src: draftSources,
    ask: async () => {
      askCallsTwice += 1
      throw new Error('大模型返回内容不是合法 JSON')
    },
  })
} catch (err) {
  twiceError = (err as Error).message
}
assert(
  '写稿重试：两次都无法解析 → 抛错且共调用 2 次',
  askCallsTwice === 2 && twiceError.includes('已重试 1 次'),
  `calls=${askCallsTwice} ${twiceError}`,
)
let askCallsShort = 0
const shortDraft = await engineTest.draftWechatArticle({
  topic: draftTopic,
  src: draftSources,
  ask: async () => {
    askCallsShort += 1
    return { title: '银行人考证', content: '银行从业资格考试含两个科目 [src:1]。' }
  },
})
assert(
  '写稿重试：短稿 / 单块不重试（不因字数、块数、结构差异重试）',
  askCallsShort === 1 && (shortDraft.blocks as unknown[]).length === 1,
  `calls=${askCallsShort}`,
)
const softDraft = await engineTest.draftWechatArticle({
  topic: draftTopic,
  src: draftSources,
  ask: async () => ({ title: '银行人考证', content: '这是第一手解读，信息以官方公告为准 [src:1]。' }),
})
assert(
  '红线分级：广告法提示词仅 warning，不丢稿',
  (softDraft.blocks as unknown[]).length > 0 && String(softDraft.warning ?? '').includes('广告法提示词'),
  String(softDraft.warning ?? ''),
)
let hardError = ''
try {
  await engineTest.draftWechatArticle({
    topic: draftTopic,
    src: draftSources,
    ask: async () => ({ title: '银行人考证', content: '第一款产品保本保息，收益稳赚 [src:1]。' }),
  })
} catch (err) {
  hardError = (err as Error).message
}
assert(
  '红线分级：硬红线命中整篇丢弃（硬 + 软同现时硬优先抛错）',
  hardError.includes('合规红线'),
  hardError,
)
assert(
  '红线分级：全角变体（１００％）同样识别为硬红线',
  (engineTest.findHardBanned('收益１００％确定') as string[]).includes('100%') &&
    (engineTest.findSoftAdWords('第一手解读') as string[]).includes('第一'),
)

// 7.3 小红书工作台：文案 / 图片分字段 + 卡片级 CRUD（FR-75 ~ FR-77）
const plans: XhsCardPlan[] = [
  {
    id: 'pc1',
    kind: 'cover',
    title: '封面标题',
    lines: ['副标题'],
    layout: 'magazine',
    scene: 'city-finance',
    palette: 'navy-gold',
    imagePrompt: 'p',
    imageStatus: 'idle',
  },
  {
    id: 'pc2',
    kind: 'content',
    title: '卡片二',
    lines: ['要点一', '要点二'],
    layout: 'editorial',
    scene: 'desk-study',
    palette: 'ink-teal',
    imagePrompt: 'p',
    imageStatus: 'idle',
  },
]
const WB_TOPIC = 'tp_wb_selfcheck'
const wb0 = wbService.createWorkbench({
  topicId: WB_TOPIC,
  title: '小红书测试笔记',
  body: '正文内容',
  tags: ['银行人'],
  cards: plans,
})
wbService.save(wb0)
assert(
  'T14：新建卡片带编号与文字层（安全区/对比度来自配置）',
  wb0.cards[0].badge === '01' && wb0.cards[0].textLayer.contrastRatio >= 4.5,
)
const assetA = {
  url: '/generated/city-finance__navy-gold__v1__aaaa1111.png',
  provider: 'imagegen-asset' as const,
  source: 'imagegen' as const,
  fallback: false,
  width: IMAGE_SPEC.width,
  height: IMAGE_SPEC.height,
  model: 'imagegen-test',
}
const assetB = { ...assetA, url: '/generated/city-finance__navy-gold__v1__bbbb2222.png' }
assert('T14：替换配图成功并写入历史', wbService.replaceAsset(WB_TOPIC, 'pc1', assetA).ok === true && wbService.load(WB_TOPIC)!.cards[0].assetHistory.length === 1)
wbService.updateCard(WB_TOPIC, 'pc1', { title: '新封面标题', lines: ['新副标题'] })
const cardAfterText = wbService.load(WB_TOPIC)!.cards[0]
assert(
  'T14：改文案不重置图片（分字段互不覆盖）',
  cardAfterText.imageUrl === assetA.url && cardAfterText.title === '新封面标题' && cardAfterText.renderText.title === '新封面标题',
)
wbService.replaceAsset(WB_TOPIC, 'pc1', assetB)
const cardAfterImage = wbService.load(WB_TOPIC)!.cards[0]
assert(
  'T14：换图片不重置文案',
  cardAfterImage.title === '新封面标题' && cardAfterImage.renderText.lines[0] === '新副标题' && cardAfterImage.imageUrl === assetB.url,
)
const rolled = wbService.rollbackAsset(WB_TOPIC, 'pc1')
assert('T14：素材可一键回退到上一张', rolled.ok === true && wbService.load(WB_TOPIC)!.cards[0].imageUrl === assetA.url)
assert(
  'T14：规格不达标（比例/分辨率）替换被阻断',
  wbService.replaceAsset(WB_TOPIC, 'pc1', { ...assetA, width: 300, height: 400 }).ok === false,
)
wbService.duplicateCard(WB_TOPIC, 'pc1')
assert(
  'T14：复制卡片生效并重排编号',
  wbService.load(WB_TOPIC)!.cards.length === 3 && wbService.load(WB_TOPIC)!.cards[2].badge === '03',
)
for (let i = 0; i < 30; i += 1) wbService.addCard(WB_TOPIC, 'content')
assert('T14：卡片总数不超过上限 18 张', wbService.load(WB_TOPIC)!.cards.length === XHS_LIMITS.cardsMax)
const wbIds = wbService.load(WB_TOPIC)!.cards.map((c) => c.id)
const wbReversed = [...wbIds].reverse()
wbService.reorderCards(WB_TOPIC, wbReversed)
assert(
  'T14：拖拽排序生效并重排编号',
  wbService.load(WB_TOPIC)!.cards[0].id === wbReversed[0] && wbService.load(WB_TOPIC)!.cards[0].badge === '01',
)
wbReversed.slice(1).forEach((id) => wbService.deleteCard(WB_TOPIC, id))
const lastCardId = wbService.load(WB_TOPIC)!.cards[0].id
wbService.deleteCard(WB_TOPIC, lastCardId)
assert('T14：最后一张卡片不可删除（图集不为空）', wbService.load(WB_TOPIC)!.cards.length === 1)

// 7.4 导出包完整性自检（FR-78 / XF-16）
const baseCard = wb0.cards[1]
const completeCards: WorkbenchCard[] = Array.from({ length: XHS_LIMITS.cardsMin }, (_, i) => ({
  ...(i === 0 ? wb0.cards[0] : baseCard),
  id: `cc${i}`,
  badge: String(i + 1).padStart(2, '0'),
  imageUrl: `/generated/export-${i}.png`,
  imageStatus: 'ready' as const,
  specOk: true,
}))
const wbComplete: XhsWorkbench = {
  ...wb0,
  title: '合规小红书标题',
  body: '正文内容',
  tags: ['银行人'],
  aiLabelConfirmed: true,
  complianceStatus: 'pass',
  factStatus: 'consistent',
  cards: completeCards,
}
const exportOk = checkExportPackage(wbComplete)
assert('T14：6 类文件齐全时导出自检通过', exportOk.ok === true, exportOk.reasons.join('；'))
assert(
  'T14：导出文件名自 01-cover.png 起并按序编号',
  exportOk.files[0] === '01-cover.png' && exportOk.files.includes('文案.txt') && exportOk.files.includes('manifest.json'),
)
assert('T14：卡片文件名按编号生成', cardFileName(completeCards[0], 0) === '01-cover.png' && cardFileName(completeCards[1], 1) === '02-card.png')
const missingImg = checkExportPackage({
  ...wbComplete,
  cards: completeCards.map((c, i) => (i === 0 ? { ...c, imageUrl: undefined } : c)),
})
assert(
  'T14：缺配图 → 导出自检不通过并列出缺失项',
  missingImg.ok === false && missingImg.missing.some((m) => m.includes('01-cover.png')),
)
assert(
  'T14：未确认 AI 标识 → 导出被阻断',
  checkExportPackage({ ...wbComplete, aiLabelConfirmed: false }).ok === false,
)
assert(
  'T14：卡片超 18 张 → 导出被阻断',
  checkExportPackage({ ...wbComplete, cards: Array.from({ length: XHS_LIMITS.cardsMax + 1 }, (_, i) => completeCards[i % completeCards.length]) }).ok === false,
)
assert(
  'T14：合规阻断 / 事实不一致 → 导出被阻断',
  checkExportPackage({ ...wbComplete, complianceStatus: 'block' }).ok === false &&
    checkExportPackage({ ...wbComplete, factStatus: 'diff' }).ok === false,
)

// 7.5 场景素材库 manifest 命中优先 + 规格质检（FR-79 ~ FR-82）
const manifestEntry: AssetManifestEntry = {
  id: 'city-finance__navy-gold__v1__aaaa1111',
  url: '/generated/city-finance__navy-gold__v1__aaaa1111.png',
  scene: 'city-finance',
  palette: 'navy-gold',
  kind: 'cover',
  orientation: '3:4',
  width: IMAGE_SPEC.width,
  height: IMAGE_SPEC.height,
  source: 'imagegen',
  model: 'imagegen-test',
  hasText: false,
  prompt: '现代金融城市夜景，no text, no letters, no numbers, no watermark',
  generatedAt: now(),
  enabled: true,
  version: 1,
}
setManifest({ schemaVersion: 1, generatedAt: '', entries: [] })
assert(
  'T15：清单为空时 resolve 优雅回退 design-svg（不抛错不白屏）',
  resolveAssetSync('city-finance', 'navy-gold').fallback === true &&
    resolveAssetSync('city-finance', 'navy-gold').provider === 'design-svg',
)
setManifest({ schemaVersion: 1, generatedAt: now(), entries: [manifestEntry] })
const hitAsset = resolveAssetSync('city-finance', 'navy-gold')
assert(
  'T15：命中优先 AI 素材（/generated/*.png，provider=imagegen-asset）',
  hitAsset.fallback === false && hitAsset.provider === 'imagegen-asset' && hitAsset.url === manifestEntry.url,
)
assert('T15：未入库组合仍回退设计渲染器', resolveAssetSync('bank-hall', 'forest-sand').fallback === true)
setManifest({ schemaVersion: 1, generatedAt: now(), entries: [{ ...manifestEntry, enabled: false }] })
assert(
  'T15：禁用素材不参与命中',
  query('city-finance', 'navy-gold').length === 0 && resolveAssetSync('city-finance', 'navy-gold').fallback === true,
)
assert('T15：规格质检 3:4 且 ≥720×960', specCheck(1080, 1440) === true && specCheck(720, 960) === true)
assert('T15：比例或分辨率不达标判定不合格', specCheck(1000, 1000) === false && specCheck(600, 800) === false)
assert('T15：单图体积超阈值判定不合格（V-05 可配置）', specCheck(1080, 1440, IMAGE_SPEC.maxBytes + 1) === false)
assert(
  'T15：prompt 无「无文字」约束的素材不入库',
  isEntryValid(manifestEntry) === true && isEntryValid({ ...manifestEntry, prompt: 'sunset over the city' }) === false,
)
assert('T15：hasText 非 false 的素材不入库', isEntryValid({ ...manifestEntry, hasText: true }) === false)
assert('T15：矩阵维度与引擎常量一致（6×5=30）', SCENE_KEYS.length === 6 && PALETTE_KEYS.length === 5)

// 7.6 命名空间持久化（T11）
initNamespaces()
const nsKeys = namespaceKeyList()
assert('T11：6 个命名空间独立 key，与 wxops:v1 分离', nsKeys.length === 6 && !nsKeys.includes('wxops:v1'))
assert('T11：wxops:v1 key 未被改动', STORAGE_KEY === 'wxops:v1')
assert('T11：命名空间读写往返', (() => {
  setNamespaced('qualityReports', { probe: 1 })
  return getNamespaced<Record<string, number>>('qualityReports', {}).probe === 1
})())
assert(
  'T11：LLM 配置只存非敏感元数据（key 不入库）',
  (() => {
    const cfg = readLlmConfig()
    const json = JSON.stringify(cfg)
    return !json.includes('sk-') && !('apiKey' in (cfg as unknown as Record<string, unknown>))
  })(),
)
assert(
  'T11：.env.local 模板含三项关键变量',
  envTemplate().includes('LLM_BASE_URL') && envTemplate().includes('LLM_API_KEY') && envTemplate().includes('LLM_MODEL'),
)
assert('T11：命名空间清单与常量一致', NAMESPACES.dailyTopics === 'daily_topics_v1' && NAMESPACES.qualityReports === 'quality_reports_v1')

// 7.7 源码级守卫：质量门禁不读缓存 / 引擎零改动 / 卡片编辑器接线
assert('T11：store 结构性变更同步清空质量报告缓存', storeSrc.includes('withoutKey(state.qualityReports, id)'))
assert('T11：质量门禁实时复算（不读 passed 缓存）', qualitySrc.includes("if (report.passed) return { ok: true, report, waived: false }"))
assert('T11：引擎未引入素材命中逻辑（命中只在 assetManifest.resolve）', !readSrc('server/engine.mjs').includes('assetManifest'))
assert('T13：Compose 挂载质量门禁面板', composeSrc.includes('QualityReportPanel'))
assert('T15：Materials 挂载 6×5 素材矩阵', materialsSrc.includes('AssetMatrix'))
assert(
  'T14：XhsStudio 已移除废弃的精细化管理工作台区块（卡片编辑收敛到笔记工作台）',
  !readSrc('src/pages/XhsStudio.tsx').includes('精细化管理工作台') && !readSrc('src/pages/XhsStudio.tsx').includes('CardEditor'),
)

// 7.8 单一真源与来源闸门补充守卫
const partializeBlock = (() => {
  const at = storeSrc.indexOf('partialize: (state) => ({')
  const end = storeSrc.indexOf('}),', at)
  return at >= 0 && end > at ? storeSrc.slice(at, end) : ''
})()
assert(
  'T11：5 个命名空间不进入 wxops:v1 partialize（只作内存镜像）',
  partializeBlock.length > 0 &&
    ['dailyPool', 'qualityReports', 'xhsWorkbench', 'assetManifest', 'llmConfig'].every((k) => !partializeBlock.includes(k)),
)
assert('T12：无来源选题在 store 层亦被拦截（FR-71②）', storeSrc.includes('无来源选题禁用写稿'))
assert('T14：本地上传需人工确认素材授权（Q-33）', readSrc('src/components/CardEditor.tsx').includes('rightsAck'))
assert(
  'T12：小红书「一键出笔记」对无来源选题禁用',
  readSrc('src/pages/XhsStudio.tsx').includes('来源待补 · 禁写稿'),
)
assert(
  'T11：清空全部数据会清理 5 个命名空间（不触碰 wxops:v1）',
  storeSrc.includes('NAMESPACE_RESET_LIST') && storeSrc.includes('removeNamespaced(name)'),
)
assert('T13：工作台/质量留痕接线保持单一出口', storeSrc.includes('waived = isOverrideValid(article.qualityOverride, article)'))

/* ---------- 8. QA Round 3 回归（QA-R3-01 ~ QA-R3-04） ---------- */

const origFetch = globalThis.fetch
interface StubResult {
  json?: unknown
  status?: number
  /** 直接抛 TypeError 模拟断网 / 引擎不可达 */
  networkError?: boolean
}
type EngineStub = (body: Record<string, unknown>) => StubResult
/** 安装 fetch 桩（拦截 /api/engine/*），返回调用记录 */
function installEngineStub(handler: EngineStub): Array<Record<string, unknown>> {
  const calls: Array<Record<string, unknown>> = []
  globalThis.fetch = (async (_input: unknown, init?: { body?: string }) => {
    const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {}
    calls.push(body)
    const reply = handler(body)
    if (reply.networkError) throw new TypeError('fetch failed')
    return new Response(JSON.stringify(reply.json ?? { ok: true }), {
      status: reply.status ?? 200,
      headers: { 'content-type': 'application/json' },
    })
  }) as unknown as typeof fetch
  return calls
}
function restoreFetch(): void {
  globalThis.fetch = origFetch
}
/** 构造引擎 /topics 响应 */
function topicsReply(titles: string[]): StubResult {
  return {
    json: {
      ok: true,
      engine: 'rule',
      provider: 'bing',
      queries: ['银行从业'],
      failures: [],
      tookMs: 12,
      topics: titles.map((title, i) => ({
        title,
        angle: `围绕「${title}」的实操角度`,
        category: '考证规划',
        platformFit: ['wechat', 'xhs'],
        score: 88 - i,
        reasons: ['原因一', '原因二'],
        sourceLabel: '联网检索 · 测试源',
        sourceUrl: `https://example.com/qa-r3/${i}`,
        basisTitle: `依据 ${i}`,
        snippet: '摘要',
        engine: 'rule',
      })),
    },
  }
}

// 8.1 换一批：7 天窗口不含今日 + 候选轮换 + 已采纳保留 + 不置 degraded（QA-R3-01）
useAppStore.setState({ role: 'ADMIN', busy: null })
useAppStore.getState().resetAllData()
useAppStore.setState({ role: 'ADMIN', busy: null })
assert('QA-R3-01：重置后当日池为空', readPool().items.length === 0)

// 主触发：联网生成当日 3 条
const callsFirst = installEngineStub(() => topicsReply(['首发选题 A', '首发选题 B', '首发选题 C']))
await useAppStore.getState().ensureDailyTopicsOnEnter({ platform: 'all' })
restoreFetch()
const poolAfterFirst = readPool()
assert(
  'QA-R3-01 前置：主触发生成 3 条并落索引',
  poolAfterFirst.items.length === 3 && poolAfterFirst.degraded === false && hasTodayPool() === true,
  `items=${poolAfterFirst.items.length} degraded=${poolAfterFirst.degraded}`,
)
assert('QA-R3-01 前置：首次生成不轮换主题（focus 为空）', callsFirst.length === 1 && !callsFirst[0].focus)

// 采纳其中一条（带来源 → 允许采纳），验证「换一批不覆盖已采纳」
const adoptedTopicId = poolAfterFirst.items[0].topicId
const adoptedR3 = await useAppStore.getState().adoptTopic(adoptedTopicId, { autoWrite: false })
assert('QA-R3-01 前置：带来源选题可采纳', Boolean(adoptedR3))

// 第一次换一批
const callsRefresh1 = installEngineStub(() => topicsReply(['换批选题 D', '换批选题 E', '换批选题 F']))
await useAppStore.getState().refreshDailyBatch({ platform: 'all' })
restoreFetch()
const poolAfterRefresh1 = readPool()
assert(
  'QA-R3-01：换一批后新增 ≥1 条且当日池未降级',
  poolAfterRefresh1.items.length >= 1 && poolAfterRefresh1.degraded === false && hasTodayPool() === true,
  `items=${poolAfterRefresh1.items.length} degraded=${poolAfterRefresh1.degraded}`,
)
assert(
  'QA-R3-01：换一批保留已采纳项（不被覆盖）',
  poolAfterRefresh1.items.some((it) => it.topicId === adoptedTopicId),
  poolAfterRefresh1.items.map((i) => i.title).join(' / '),
)
assert(
  'QA-R3-01：换一批的 exclude 不含今日已生成的标题（根因 ②）',
  callsRefresh1.length === 1 &&
    Array.isArray(callsRefresh1[0].exclude) &&
    !(callsRefresh1[0].exclude as string[]).includes('首发选题 A') &&
    !(callsRefresh1[0].exclude as string[]).includes('首发选题 B'),
  JSON.stringify(callsRefresh1[0].exclude ?? []),
)
assert(
  'QA-R3-01：换一批按候选轮换传 focus（不依赖引擎补位）',
  callsRefresh1.length === 1 && String(callsRefresh1[0].focus ?? '') === TOPIC_FOCUS_ROTATION[0],
  `focus=${String(callsRefresh1[0].focus)}`,
)
assert('QA-R3-01：换一批成功时的 toast 不含「联网不可用」', !(useAppStore.getState().toast?.text ?? '').includes('联网不可用'))

// 第二次换一批：轮换游标 +1 → focus 与上次不同
const callsRefresh2 = installEngineStub(() => topicsReply(['换批选题 G', '换批选题 H', '换批选题 I']))
await useAppStore.getState().refreshDailyBatch({ platform: 'all' })
restoreFetch()
assert(
  'QA-R3-01：连续两次换一批均不降级且 focus 轮换推进',
  callsRefresh2.length === 1 &&
    readPool().degraded === false &&
    String(callsRefresh2[0].focus ?? '') === TOPIC_FOCUS_ROTATION[1] &&
    String(callsRefresh2[0].focus) !== String(callsRefresh1[0].focus),
  `focus1=${String(callsRefresh1[0].focus)} focus2=${String(callsRefresh2[0].focus)}`,
)

// 8.2 换一批「无新结果」不污染当日池（QA-R3-01 ③）
const poolBeforeEmpty = readPool()
installEngineStub(() => topicsReply([]))
await useAppStore.getState().refreshDailyBatch({ platform: 'all' })
restoreFetch()
const poolAfterEmpty = readPool()
assert(
  'QA-R3-01：无新结果时不置 degraded、原池 items 不被清空',
  poolAfterEmpty.degraded === false &&
    poolAfterEmpty.items.length === poolBeforeEmpty.items.length &&
    poolAfterEmpty.items.every((it, i) => it.topicId === poolBeforeEmpty.items[i].topicId),
  `items=${poolAfterEmpty.items.length} degraded=${poolAfterEmpty.degraded}`,
)
assert(
  'QA-R3-01：无新结果的提示与「联网不可用」区分开',
  (useAppStore.getState().toast?.text ?? '').includes('未找到新选题') && !(useAppStore.getState().toast?.text ?? '').includes('联网不可用'),
  useAppStore.getState().toast?.text ?? '',
)

// 8.3 真网络异常才置 degraded，且冷却窗口内不重复打网络（QA-R3-01 ④）
installEngineStub(() => ({ networkError: true }))
await useAppStore.getState().refreshDailyBatch({ platform: 'all' })
restoreFetch()
const poolDegraded = readPool()
assert(
  'QA-R3-01：仅联网异常才置 degraded 并写空池',
  poolDegraded.degraded === true && poolDegraded.items.length === 0,
  `degraded=${poolDegraded.degraded} items=${poolDegraded.items.length}`,
)
assert('QA-R3-01：降级后进入重试冷却', inRetryCooldown(poolDegraded) === true)
assert('QA-R3-01：冷却窗口内 probeDateChange 不再触发重试', probeDateChange() === false)
const callsDuringCooldown = installEngineStub(() => topicsReply(['冷却期不应被调用']))
await useAppStore.getState().ensureDailyTopicsOnEnter({ platform: 'all' })
restoreFetch()
assert('QA-R3-01：冷却窗口内进页不再打网络', callsDuringCooldown.length === 0, `calls=${callsDuringCooldown.length}`)

// 8.4 工作台：装载补齐 ≥5 张 / 重新装载 / 已有工作台不自动覆盖（QA-R3-02 / QA-R3-03）
const wbLoaded = useAppStore.getState().loadXhsWorkbench('tp_teller_to_rm')
assert(
  'QA-R3-03：无图集笔记装载后补齐到 ≥5 张卡片（FR-75 ②）',
  Boolean(wbLoaded) && wbLoaded!.cards.length >= XHS_LIMITS.cardsMin,
  `cards=${wbLoaded?.cards.length ?? 0}`,
)
const wbExportR3 = checkExportPackage(wbLoaded!)
assert(
  'QA-R3-03：补齐后导出不再因张数被阻断',
  !wbExportR3.reasons.some((r) => r.includes('图集')),
  wbExportR3.reasons.join('；'),
)
assert(
  'QA-R3-03：口径统一文案为「至少需 N 张」（不是「建议」）',
  readSrc('src/lib/exportCheck.ts').includes('至少需 ${minCards} 张（FR-75 ②）') &&
    readSrc('src/lib/xhsWorkbench.ts').includes('至少需 ${XHS_LIMITS.cardsMin} 张（FR-75 ②）'),
)

// 模拟「一键出笔记」后笔记有了 6 张图集卡片
const fakePlan = (i: number): XhsCardPlan => ({
  id: `r3c${i}`,
  kind: i === 0 ? 'cover' : 'content',
  title: `R3 卡片 ${i + 1}`,
  lines: [`要点 ${i + 1}`],
  layout: 'editorial',
  scene: 'city-finance',
  palette: 'navy-gold',
  imagePrompt: 'p',
  imageStatus: 'idle',
})
useAppStore.setState((s) => ({
  articles: s.articles.map((a) =>
    a.id === 'ar_teller_to_rm'
      ? { ...a, xhs: { ...(a.xhs ?? { tags: [], coverTitle: a.title, layout: 'editorial' as const }), cards: [0, 1, 2, 3, 4, 5].map(fakePlan) } }
      : a,
  ),
}))
const wbStale = useAppStore.getState().loadXhsWorkbench('tp_teller_to_rm')
assert(
  'QA-R3-02：已有工作台默认不被覆盖（不丢用户编辑）',
  Boolean(wbStale) && wbStale!.cards.length === wbLoaded!.cards.length,
  `cards=${wbStale?.cards.length ?? 0}`,
)
const wbReloaded = useAppStore.getState().reloadXhsWorkbench('tp_teller_to_rm')
assert(
  'QA-R3-02：「重新装载」按最新笔记卡片重建（2 张占位 → 6 张真实卡片）',
  Boolean(wbReloaded) && wbReloaded!.cards.length === 6 && wbReloaded!.cards[0].id === 'r3c0',
  `cards=${wbReloaded?.cards.length ?? 0}`,
)
const wbForced = useAppStore.getState().loadXhsWorkbench('tp_teller_to_rm', { force: true })
assert('QA-R3-02：loadXhsWorkbench(force) 等价于重新装载', Boolean(wbForced) && wbForced!.cards.length === 6)
assert(
  'QA-R3-02：重新装载保留左栏文案（title/body/tags 不被覆盖）',
  wbReloaded!.title === wbLoaded!.title && wbReloaded!.body === wbLoaded!.body,
)

// 8.5 无来源（联网）选题 store 层拦截，与 UI 文案一致（QA 观察项 3）
useAppStore.setState((s) => ({
  topics: [
    {
      id: 'tp_r3_nosource',
      title: 'R3 无来源联网选题',
      angle: '角度',
      score: 80,
      reasons: ['重复标题补位'],
      platformFit: ['wechat', 'xhs'] as Array<'wechat' | 'xhs'>,
      status: 'pending' as const,
      date: today(),
      source: '联网检索 · 测试源',
      category: '考证规划',
      engine: 'rule' as const,
    },
    ...s.topics,
  ],
}))
const blockedAdopt = await useAppStore.getState().adoptTopic('tp_r3_nosource')
assert('QA 观察项 3：联网选题无 sourceUrl 时 store 层拒绝建稿', blockedAdopt === null)
assert(
  'QA 观察项 3：拦截同时给出明确原因',
  (useAppStore.getState().toast?.text ?? '').includes('无来源选题禁用写稿'),
  useAppStore.getState().toast?.text ?? '',
)

// 8.6 源码守卫：三处修复点接线正确
assert(
  'QA-R3-01：store 的选题历史只取「早于今天」的标题',
  (storeSrc.match(/date !== today\(\)/g) ?? []).length >= 2 && storeSrc.includes('inRetryCooldown(poolNow)'),
)
assert(
  'QA-R3-01：无新结果分支不写 degraded（与 catch 分支分离）',
  readSrc('src/lib/dailyTopics.ts').includes('无新结果 ≠ 联网不可用') &&
    readSrc('src/lib/dailyTopics.ts').includes('focusCursor: rotation'),
)
assert(
  'QA-R3-02：XhsStudio 一键出笔记后切到新笔记编辑区（废弃工作台已移除）',
  readSrc('src/pages/XhsStudio.tsx').includes('await generateXhsFromTopic(topicId)') &&
    readSrc('src/pages/XhsStudio.tsx').includes('setSelectedId(article.id)') &&
    !readSrc('src/pages/XhsStudio.tsx').includes('reloadXhsWorkbench'),
)
assert(
  'QA-R3-04：/xhs 挂载即幂等确保当日选题池，并给空态引导',
  readSrc('src/pages/XhsStudio.tsx').includes("ensureDailyTopicsOnEnter({ platform: 'xhs' })") &&
    readSrc('src/pages/XhsStudio.tsx').includes('去智能选题生成今日选题'),
)
assert(
  'QA-R3-01 ⑤：降级空池不回退展示旧 3 条',
  readSrc('src/pages/Topics.tsx').includes('degradedEmpty') && readSrc('src/pages/Topics.tsx').includes('今日暂无可用选题（联网降级）'),
)

/* ---------- 8.7 QA-R3-06 换一批：当日已出现标题去重 + 候选不足补位轮换 ---------- */
useAppStore.setState({ role: 'ADMIN', busy: null })
useAppStore.getState().resetAllData()
useAppStore.setState({ role: 'ADMIN', busy: null })
assert('QA-R3-06 前置：重置后当日池为空', readPool().items.length === 0)

// 当日首发 3 条（标题两两相似度 < 0.8，互不重复）
const callsDup0 = installEngineStub(() => topicsReply(['杜撰选题 甲', '杜撰选题 乙', '杜撰选题 丙']))
await useAppStore.getState().ensureDailyTopicsOnEnter({ platform: 'all' })
restoreFetch()
assert(
  'QA-R3-06 前置：主触发生成当日 3 条并落索引',
  callsDup0.length === 1 && readPool().items.length === 3 && readPool().focusCursor === 0,
  `calls=${callsDup0.length} items=${readPool().items.length} cursor=${readPool().focusCursor}`,
)
// 采纳其中 1 条：已采纳项占 1 个当日池名额 → 本轮新增名额 = 3 - 1 = 2
const dupAdoptedId = readPool().items[0].topicId
const dupAdopted = await useAppStore.getState().adoptTopic(dupAdoptedId, { autoWrite: false })
assert('QA-R3-06 前置：带来源选题可采纳（已采纳占 1 个池名额 → 本轮最多新增 2 条）', Boolean(dupAdopted))

// ① 候选全部为当日已出现标题（含仅差空白的近似标题）→ 一条都不重复写入，走空结果分支
const titlesTodayNow = useAppStore.getState().topics.filter((t) => t.date === today()).map((t) => t.title)
const callsDupA = installEngineStub((body) => {
  if (String(body.focus ?? '') === TOPIC_FOCUS_ROTATION[1]) {
    // 近似标题（仅多一个尾随空格）：归一化后相同 → 仍应判为重复
    return topicsReply([titlesTodayNow[0] ?? '杜撰选题 甲', `${titlesTodayNow[0] ?? '杜撰选题 甲'} `, titlesTodayNow[1] ?? '杜撰选题 乙'])
  }
  return topicsReply([titlesTodayNow[0] ?? '杜撰选题 甲', titlesTodayNow[1] ?? '杜撰选题 乙', titlesTodayNow[2] ?? '杜撰选题 丙'])
})
const poolBeforeA = readPool()
const topicsCountBeforeA = useAppStore.getState().topics.length
await useAppStore.getState().refreshDailyBatch({ platform: 'all' })
restoreFetch()
const poolAfterA = readPool()
const toastA = useAppStore.getState().toast?.text ?? ''
assert(
  'QA-R3-06 ①：候选全为当日已出现标题 → 不写入任何重复选题',
  useAppStore.getState().topics.length === topicsCountBeforeA,
  `topics ${topicsCountBeforeA} → ${useAppStore.getState().topics.length}`,
)
assert(
  'QA-R3-06：去重后 0 条走空结果分支（原池不动、不置 degraded）',
  poolAfterA.degraded === false &&
    poolAfterA.items.length === poolBeforeA.items.length &&
    poolAfterA.items.every((it, i) => it.topicId === poolBeforeA.items[i].topicId),
  `items=${poolAfterA.items.length} degraded=${poolAfterA.degraded}`,
)
assert(
  'QA-R3-06：空结果提示仍为「未找到新选题」（不误报联网不可用）',
  toastA.includes('未找到新选题') && !toastA.includes('联网不可用'),
  toastA,
)
assert(
  'QA-R3-06 ②：候选不足时按轮换游标补位重试（1 主轮 + 2 补位 = 3 次检索）',
  callsDupA.length === 1 + TOPIC_REFRESH_BACKFILL_ROUNDS,
  `calls=${callsDupA.length}`,
)
assert(
  'QA-R3-06 ②：补位轮换换检索主题（focus 依游标递增轮换，platform 不变）',
  String(callsDupA[0].focus ?? '') === TOPIC_FOCUS_ROTATION[0] &&
    String(callsDupA[1].focus ?? '') === TOPIC_FOCUS_ROTATION[1] &&
    String(callsDupA[2].focus ?? '') === TOPIC_FOCUS_ROTATION[2] &&
    callsDupA.every((c) => c.platform === 'all'),
  callsDupA.map((c) => String(c.focus)).join(' → '),
)

// ② 主轮只拿到 1 条（其余为当日已出现）→ 补位轮换补满本轮名额（2 条）
const idsBeforeB = new Set(useAppStore.getState().topics.map((t) => t.id))
const callsDupB = installEngineStub((body) => {
  if (String(body.focus ?? '') === TOPIC_FOCUS_ROTATION[0]) {
    return topicsReply([titlesTodayNow[0] ?? '杜撰选题 甲', '基金定投止盈的三个纪律', titlesTodayNow[2] ?? '杜撰选题 丙'])
  }
  return topicsReply(['银行从业资格证考试时间安排', 'AFP 认证报名流程全解析', '经济师职称评审材料清单'])
})
await useAppStore.getState().refreshDailyBatch({ platform: 'all' })
restoreFetch()
const poolAfterB = readPool()
const toastB = useAppStore.getState().toast?.text ?? ''
const newOnesB = useAppStore.getState().topics.filter((t) => !idsBeforeB.has(t.id))
assert(
  'QA-R3-06 ②：主轮不足（去掉重复后仅 1 条）→ 补位轮换再拉并补满名额',
  callsDupB.length === 2 &&
    String(callsDupB[0].focus ?? '') === TOPIC_FOCUS_ROTATION[0] &&
    String(callsDupB[1].focus ?? '') === TOPIC_FOCUS_ROTATION[1],
  `calls=${callsDupB.length} focus=${callsDupB.map((c) => String(c.focus)).join(' → ')}`,
)
assert(
  'QA-R3-06 ②：补满后当日池 = 已采纳 1 + 新增 2（≤3 且新增全部进索引，无孤儿）',
  poolAfterB.degraded === false &&
    newOnesB.length === 2 &&
    poolAfterB.items.length === 3 &&
    poolAfterB.items.some((it) => it.topicId === dupAdoptedId) &&
    poolAfterB.focusCursor === 1 &&
    newOnesB.every((t) => poolAfterB.items.some((it) => it.topicId === t.id)),
  `items=${poolAfterB.items.length} 新增=${newOnesB.length} cursor=${poolAfterB.focusCursor} degraded=${poolAfterB.degraded}`,
)
assert(
  'QA-R3-06 ②：名额补满时走常规成功文案（不误报「候选有限」）',
  toastB.includes('已换一批') && !toastB.includes('候选有限'),
  toastB,
)

// ③ 补位轮换后仍不足名额 → 接受已有新增 + 明确「候选有限」文案，且不置 degraded
const callsDupC = installEngineStub((body) => {
  if (String(body.focus ?? '') === TOPIC_FOCUS_ROTATION[2]) {
    return topicsReply([titlesTodayNow[1] ?? '杜撰选题 乙', 'AFP 继续教育学分怎么修', titlesTodayNow[2] ?? '杜撰选题 丙'])
  }
  return topicsReply([titlesTodayNow[0] ?? '杜撰选题 甲', titlesTodayNow[1] ?? '杜撰选题 乙', titlesTodayNow[2] ?? '杜撰选题 丙'])
})
await useAppStore.getState().refreshDailyBatch({ platform: 'all' })
restoreFetch()
const poolAfterC = readPool()
const toastC = useAppStore.getState().toast?.text ?? ''
assert(
  'QA-R3-06 ②：候选有限时 1 主 + 2 补位后停止（不死循环）',
  callsDupC.length === 1 + TOPIC_REFRESH_BACKFILL_ROUNDS,
  `calls=${callsDupC.length}`,
)
assert(
  'QA-R3-06 ②：候选有限文案明确（本次新增 1 条新选题（候选有限，已保留当前选题））且不置 degraded',
  toastC.includes('本次新增 1 条新选题（候选有限，已保留当前选题）') &&
    poolAfterC.degraded === false &&
    poolAfterC.items.length === 2 &&
    poolAfterC.focusCursor === 2,
  `toast=${toastC} items=${poolAfterC.items.length} cursor=${poolAfterC.focusCursor} degraded=${poolAfterC.degraded}`,
)

// ④ 连续换一批后：今日 pending 标题两两归一化相似度 < 0.8（无重复）
const todaysPendingTitles = useAppStore
  .getState()
  .topics.filter((t) => t.status === 'pending' && t.date === today())
  .map((t) => t.title)
let dupPairs = 0
let worstPair = ''
let worstSim = 0
for (let i = 0; i < todaysPendingTitles.length; i += 1) {
  for (let j = i + 1; j < todaysPendingTitles.length; j += 1) {
    const s = similarity(todaysPendingTitles[i], todaysPendingTitles[j])
    if (s > worstSim) {
      worstSim = s
      worstPair = `${todaysPendingTitles[i]} ↔ ${todaysPendingTitles[j]}`
    }
    if (s >= DEDUP_SIMILARITY) dupPairs += 1
  }
}
assert(
  'QA-R3-06 ①：连续换一批后今日 pending 标题两两相似度 < 0.8（无重复）',
  todaysPendingTitles.length >= 2 && dupPairs === 0,
  `titles=${todaysPendingTitles.length} dupPairs=${dupPairs} worst=${worstSim.toFixed(2)}（${worstPair}）`,
)
assert(
  'QA-R3-06 ①：当日池索引内无重复标题（每条 title 唯一且与 topics 一致）',
  new Set(poolAfterC.items.map((it) => normalizeTitle(it.title))).size === poolAfterC.items.length &&
    poolAfterC.items.every((it) => useAppStore.getState().topics.some((t) => t.id === it.topicId && t.title === it.title)),
  poolAfterC.items.map((it) => it.title).join(' / '),
)

// ⑤ 源码守卫：合并去重与补位轮换接线在正确位置
assert(
  'QA-R3-06：store 换一批合并前按「当日已出现标题」去重并传名额',
  storeSrc.includes('existingToday') &&
    storeSrc.includes('filterFreshTopics(res.topics, existingToday, DEDUP_SIMILARITY)') &&
    storeSrc.includes('maxNew'),
)
assert(
  'QA-R3-06：dailyTopics 补位轮换用配置化轮数并复用同一去重函数',
  readSrc('src/lib/dailyTopics.ts').includes('TOPIC_REFRESH_BACKFILL_ROUNDS') &&
    readSrc('src/lib/dailyTopics.ts').includes('filterFreshTopics(fetched.topics, seenTitles, DEDUP_SIMILARITY)') &&
    readSrc('src/lib/dailyTopics.ts').includes('候选有限，已保留当前选题') &&
    readSrc('src/lib/config.ts').includes('TOPIC_REFRESH_BACKFILL_ROUNDS'),
)

// ⑥ 降级自愈：冷却到期后联网恢复 → 复用当日既有实体重建池索引（不重复建条目 / 不产生重复标题）
const todayEntitiesForHeal = useAppStore.getState().topics.filter((t) => t.date === today())
const healTitles = todayEntitiesForHeal.slice(0, 3).map((t) => t.title)
writePool({
  ...readPool(),
  degraded: true,
  items: [],
  generatedAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
})
const topicsCountBeforeHeal = useAppStore.getState().topics.length
const callsHeal = installEngineStub(() => topicsReply(healTitles))
await useAppStore.getState().ensureDailyTopicsOnEnter({ platform: 'all' })
restoreFetch()
const poolHealed = readPool()
assert(
  'QA-R3-06 ⑥：冷却到期后自愈（池恢复 3 条、degraded=false）',
  poolHealed.degraded === false && poolHealed.items.length === 3 && callsHeal.length === 1,
  `items=${poolHealed.items.length} degraded=${poolHealed.degraded} calls=${callsHeal.length}`,
)
assert(
  'QA-R3-06 ⑥：自愈复用当日既有实体（不新建同标题条目、不产生重复标题）',
  useAppStore.getState().topics.length === topicsCountBeforeHeal &&
    poolHealed.items.every((it) => todayEntitiesForHeal.some((t) => t.id === it.topicId)),
  `topics ${topicsCountBeforeHeal} → ${useAppStore.getState().topics.length}`,
)

/* ---------- 9. 采纳选题即由大模型直接撰写（不再生成占位稿） ---------- */
const adoptSrc = readSrc('src/store/useAppStore.ts')
assert(
  '采纳选题不再写入占位正文 / 角度占位段 / 「正文待补充」',
  !adoptSrc.includes('正文待补充') && !adoptSrc.includes('${topic.angle}。'),
)
assert(
  '采纳选题默认由大模型直接撰写（adoptTopic 内 await autoWriteArticle）',
  /adoptTopic: async[\s\S]*?autoWriteArticle\(article\.id\)/.test(adoptSrc) && adoptSrc.includes('autoWrite = opts?.autoWrite !== false'),
)
assert(
  '写稿失败回滚：adoptTopic 撤销草稿并恢复选题状态',
  adoptSrc.includes('选题写稿失败，已撤销草稿') && adoptSrc.includes('articles.filter((a) => a.id !== article.id)'),
)

function articleReply(ok: boolean): StubResult {
  if (!ok) {
    return { json: { ok: false, engine: 'none', error: '大模型写稿失败：模拟失败（不会生成模板稿）', provider: 'bing', tookMs: 5, sources: [] } }
  }
  return {
    json: {
      ok: true,
      engine: 'llm',
      model: 'deepseek-v4-pro',
      provider: 'bing',
      tookMs: 20,
      sources: [{ n: 1, title: '来源A', url: 'https://example.com/a', site: '示例', snippet: '摘要' }],
      article: {
        title: '大模型写的专业文章',
        blocks: [
          { type: 'paragraph', text: '这是大模型围绕选题自由行文写出的第一段。' },
          { type: 'paragraph', text: '第二段继续展开论述，并引用来源[src:1]。' },
        ],
        facts: [{ claim: '论断', sourceName: '示例', sourceUrl: 'https://example.com/a', anchor: '[src:1]' }],
      },
    },
  }
}

useAppStore.setState((s) => ({
  topics: [
    {
      id: 'tp_llm_adopt_1',
      title: '大模型撰写测试选题',
      angle: '测试角度占位句不该出现在正文里',
      score: 80,
      reasons: ['测试'],
      platformFit: ['wechat'] as Array<'wechat' | 'xhs'>,
      status: 'pending' as const,
      date: today(),
      source: '联网检索 · 示例',
      category: '考证规划',
      sourceUrl: 'https://example.com/a',
      snippet: '摘要',
      engine: 'rule' as const,
    },
    {
      id: 'tp_llm_adopt_2',
      title: '大模型撰写失败测试选题',
      angle: '失败也绝不生成占位稿',
      score: 70,
      reasons: ['测试'],
      platformFit: ['wechat'] as Array<'wechat' | 'xhs'>,
      status: 'pending' as const,
      date: today(),
      source: '联网检索 · 示例',
      category: '考证规划',
      sourceUrl: 'https://example.com/b',
      snippet: '摘要',
      engine: 'rule' as const,
    },
    ...s.topics,
  ],
}))

// 9.1 成功：采纳即大模型撰写，正文为模型产物且无占位段
installEngineStub(() => articleReply(true))
const llmArticle = await useAppStore.getState().adoptTopic('tp_llm_adopt_1')
restoreFetch()
assert(
  '采纳即由大模型撰写：返回文章正文为模型产物（≥2 段且标题取自模型）',
  Boolean(llmArticle) && llmArticle!.blocks.length === 2 && llmArticle!.title === '大模型写的专业文章',
  `blocks=${llmArticle?.blocks.length ?? 0} title=${llmArticle?.title ?? 'null'}`,
)
assert(
  '采纳即由大模型撰写：正文不含占位句 / 角度占位段',
  Boolean(llmArticle) && llmArticle!.blocks.every((b) => !(b.text ?? '').includes('测试角度占位句') && !(b.text ?? '').includes('正文待补充')),
)
assert(
  '采纳即由大模型撰写：成功后选题状态为 adopted',
  useAppStore.getState().topics.find((t) => t.id === 'tp_llm_adopt_1')!.status === 'adopted',
)

// 9.2 失败：回滚草稿，不留下空壳 / 占位稿，选题保持 pending
const articlesBeforeFail = useAppStore.getState().articles.length
installEngineStub(() => articleReply(false))
const failAdopt = await useAppStore.getState().adoptTopic('tp_llm_adopt_2')
restoreFetch()
assert(
  '大模型撰写失败：adoptTopic 返回 null 并撤销草稿（文章数不变）',
  failAdopt === null && useAppStore.getState().articles.length === articlesBeforeFail,
  `articles ${articlesBeforeFail} → ${useAppStore.getState().articles.length}`,
)
assert(
  '大模型撰写失败：选题状态恢复 pending（不产生已采纳脏状态）',
  useAppStore.getState().topics.find((t) => t.id === 'tp_llm_adopt_2')!.status === 'pending',
)
assert(
  '大模型撰写失败：给出明确报错（含「不会生成模板稿」）',
  (useAppStore.getState().toast?.text ?? '').includes('不会生成模板稿'),
  useAppStore.getState().toast?.text ?? '',
)

/* ---------- 10. 推荐选题「近期」约束 + 内容创作「重置」 ---------- */
const ageD = engineTest.itemAgeDays('2 天前')
const ageH = engineTest.itemAgeDays('5 小时前')
const ageToday = engineTest.itemAgeDays(`${today().slice(0, 4)}年${Number(today().slice(5, 7))}月${Number(today().slice(8, 10))}日`)
const ageOld = engineTest.itemAgeDays('2023年5月1日')
assert(
  '近期性：日期解析（X 天前 / X 小时前 / 当年日期 / 旧年份）',
  ageD === 2 && Math.abs((ageH ?? 0) - 5 / 24) < 1e-6 && ageToday !== null && ageToday <= 1 && ageOld !== null && ageOld > 365,
  `ageD=${ageD} ageH=${ageH} ageToday=${ageToday} ageOld=${ageOld}`,
)
assert(
  '近期性：未标注 / 无法解析日期返回 null，不误判',
  engineTest.itemAgeDays('') === null && engineTest.itemAgeDays(undefined) === null && engineTest.itemAgeDays('近日') === null,
)
const recentPicked = engineTest.filterRecentItems([
  { title: 'old', date: '2023年5月1日' },
  { title: 'unknown' },
  { title: 'recent', date: '2 天前' },
])
assert(
  '近期性：过期旧文被舍弃，近期结果优先、未知日期排后但不判死刑',
  recentPicked.length === 2 && recentPicked[0].title === 'recent' && recentPicked[1].title === 'unknown',
  recentPicked.map((x) => x.title).join(','),
)
assert('近期性：全部过期时返回空数组（不推荐旧文）', engineTest.filterRecentItems([{ title: 'old', date: '2020年1月1日' }]).length === 0)
assert('近期性：默认窗口为近 30 天', engineTest.TOPIC_RECENCY_DAYS === 30)
const engineSrcRecency = readSrc('server/engine.mjs')
assert(
  '近期性：选题生成接入过滤 + 提示词时效要求 + 模型选旧源兜底丢弃',
  engineSrcRecency.includes('const recent = filterRecentItems(rel)') &&
    engineSrcRecency.includes('时效优先') &&
    engineSrcRecency.includes('srcAge > TOPIC_RECENCY_DAYS'),
)
assert(
  '大模型推理预算兜底：finish_reason=length 且 content 为空时放宽预算重试一次（≤8192）',
  engineSrcRecency.includes('reasoningTruncated') &&
    engineSrcRecency.includes('Math.min(8192, body.max_tokens * 2)') &&
    engineSrcRecency.includes('大模型推理预算耗尽，未产出正文'),
)

const resetTarget =
  useAppStore.getState().articles.find((a) => a.facts.length > 0 && a.blocks.some((b) => (b.text ?? '').length > 0)) ??
  useAppStore.getState().articles[0]
const resetOk = useAppStore.getState().resetArticle(resetTarget.id)
const afterReset = useAppStore.getState().articles.find((a) => a.id === resetTarget.id)!
assert(
  '重置：正文清空为空白草稿、事实清空、状态回 DRAFT',
  resetOk === true && afterReset.blocks.length === 1 && afterReset.blocks[0].type === 'paragraph' && (afterReset.blocks[0].text ?? '') === '' && afterReset.facts.length === 0 && afterReset.status === 'DRAFT',
  `blocks=${afterReset.blocks.length} facts=${afterReset.facts.length} status=${afterReset.status}`,
)
assert(
  '重置：合规 / 质量人工留痕 / 生成信息一并清空',
  afterReset.compliance === undefined && afterReset.qualityOverride === undefined && afterReset.generation === undefined,
)
assert(
  '重置：保留标题与平台，并写入流水',
  afterReset.title === resetTarget.title && afterReset.platform === resetTarget.platform && (useAppStore.getState().recordLogs[0]?.title ?? '').includes('重置文章'),
  useAppStore.getState().recordLogs[0]?.title ?? '',
)
const prevRoleForReset = useAppStore.getState().role
useAppStore.setState({ role: 'VIEWER' })
const viewerReset = useAppStore.getState().resetArticle(resetTarget.id)
useAppStore.setState({ role: prevRoleForReset })
assert('重置：只读角色被拒绝', viewerReset === false)
const composeSrcReset = readSrc('src/pages/Compose.tsx')
assert(
  '内容创作页提供「重置」按钮（二次确认，确认后才执行）',
  composeSrcReset.includes('<RotateCcw size={14} /> 重置') &&
    composeSrcReset.includes('title="重置本文"') &&
    composeSrcReset.includes('resetArticle(article.id)') &&
    composeSrcReset.includes('<ConfirmDialog'),
)

/* ---------- 11. 内容创作列表页：清空 / 删除 / 清空全部文章 ---------- */
const roleBeforeSection11 = S().role
useAppStore.setState({ role: 'EDITOR' })

// 11.1 造两篇文章，并直接注入「待排期 / 已发布」记录（绕开门禁，只验证清理行为）
const clearSeedA = S().createArticle({ title: '列表清空断言稿 A', platform: 'wechat' })!
const clearSeedB = S().createArticle({ title: '列表清空断言稿 B', platform: 'xhs' })!
useAppStore.setState({
  publishRecords: [
    {
      id: 'pr_s11_scheduled_a',
      articleId: clearSeedA.id,
      platform: 'wechat',
      title: clearSeedA.title,
      scheduledAt: '2027-01-01 09:00',
      status: 'scheduled',
    },
    {
      id: 'pr_s11_published_b',
      articleId: clearSeedB.id,
      platform: 'xhs',
      title: clearSeedB.title,
      publishedAt: '2026-12-01 09:00',
      status: 'published',
    },
    ...S().publishRecords,
  ],
})

// 11.2 只读角色：clearAllArticles / deleteArticle 一律被拒（状态不变）
useAppStore.setState({ role: 'VIEWER' })
const viewerArticlesBefore = S().articles.length
const viewerCleared = S().clearAllArticles()
S().deleteArticle(clearSeedA.id)
assert(
  '清空列表：只读角色 clearAllArticles 返回 0、deleteArticle 被拒，文章数不变',
  viewerCleared === 0 && S().articles.length === viewerArticlesBefore && byId(clearSeedA.id) !== undefined,
  `cleared=${viewerCleared} articles=${S().articles.length}/${viewerArticlesBefore}`,
)
useAppStore.setState({ role: 'EDITOR' })

// 11.3 删除单篇：只移走该篇，且只作废它的待排期记录
const beforeDeleteOne = S().articles.length
S().deleteArticle(clearSeedA.id)
assert(
  '删除单篇：文章移除、其它文章不受影响、写入回收站流水',
  S().articles.length === beforeDeleteOne - 1 &&
    !S().articles.some((a) => a.id === clearSeedA.id) &&
    S().articles.some((a) => a.id === clearSeedB.id) &&
    (S().recycleBin[0]?.payload.title ?? '').includes('删除文章') &&
    (S().recycleBin[0]?.payload.title ?? '').includes(clearSeedA.title) &&
    S().recycleBin[0]?.payload.status === '已删除',
  S().recycleBin[0]?.payload.title ?? '',
)
assert(
  '删除单篇：该文章的待排期记录一并作废（已发布记录与其它文章记录保留）',
  !S().publishRecords.some((r) => r.id === 'pr_s11_scheduled_a') &&
    S().publishRecords.some((r) => r.id === 'pr_s11_published_b'),
  `records=${S().publishRecords.length}`,
)

// 11.4 清空全部文章
const clearSeedC = S().createArticle({ title: '列表清空断言稿 C', platform: 'wechat' })!
useAppStore.setState({
  publishRecords: [
    {
      id: 'pr_s11_scheduled_c',
      articleId: clearSeedC.id,
      platform: 'wechat',
      title: clearSeedC.title,
      scheduledAt: '2027-01-02 09:00',
      status: 'scheduled',
    },
    ...S().publishRecords,
  ],
})
const beforeClearAll = S().articles.length
const clearedCount = S().clearAllArticles()
const clearAllTitle = S().recycleBin[0]?.payload.title ?? ''
assert(
  '清空全部：返回被清空篇数、文章列表清空、toast 提示篇数',
  clearedCount === beforeClearAll && beforeClearAll >= 3 && S().articles.length === 0 && (S().toast?.text ?? '') === `已清空全部 ${beforeClearAll} 篇文章`,
  `count=${clearedCount} before=${beforeClearAll} toast=${S().toast?.text ?? ''}`,
)
assert(
  '清空全部：写入回收站流水（篇数 + 最多 3 个标题摘要 + 已清空状态）',
  clearAllTitle.includes('清空全部文章') &&
    clearAllTitle.includes(`${beforeClearAll} 篇`) &&
    clearAllTitle.includes(clearSeedC.title) &&
    S().recycleBin[0]?.payload.status === '已清空' &&
    S().recycleBin[0]?.payload.type === '文章',
  clearAllTitle,
)
assert(
  '清空全部：所有待排期发布记录一并取消，已发布记录保留',
  !S().publishRecords.some((r) => r.status === 'scheduled') && S().publishRecords.some((r) => r.id === 'pr_s11_published_b'),
  `records=${S().publishRecords.length}`,
)
assert(
  '清空全部：质量报告缓存同步清理（不留悬挂 key）',
  Object.keys(S().qualityReports).length === 0,
  `keys=${Object.keys(S().qualityReports).join(',')}`,
)
const recycleLenAfterClearAll = S().recycleBin.length
assert(
  '清空全部：已无文章时幂等返回 0（不写流水、不报错）',
  S().clearAllArticles() === 0 && S().recycleBin.length === recycleLenAfterClearAll,
)

// 11.5 源码级守卫：列表卡片按钮在 Link 之外 + 二次确认
const composeListSrc = readSrc('src/pages/Compose.tsx')
const listLinkIdx = composeListSrc.indexOf('to={`/compose/${a.id}`}')
const listLinkCloseIdx = composeListSrc.indexOf('</Link>', listLinkIdx)
const clearBtnIdx = composeListSrc.indexOf('aria-label="清空正文"')
const deleteBtnIdx = composeListSrc.indexOf('aria-label="删除文章"')
assert(
  '内容创作列表页：清空 / 删除按钮位于卡片 Link 之外（不嵌套可点击元素）',
  listLinkIdx >= 0 && listLinkCloseIdx > listLinkIdx && clearBtnIdx > listLinkCloseIdx && deleteBtnIdx > listLinkCloseIdx,
  `link=${listLinkIdx} close=${listLinkCloseIdx} clear=${clearBtnIdx} delete=${deleteBtnIdx}`,
)
assert(
  '内容创作列表页：清空 / 删除 / 清空全部均经 ConfirmDialog 二次确认，只读角色禁用',
  composeListSrc.includes('resetArticle(a.id)') &&
    composeListSrc.includes('deleteArticle(a.id)') &&
    composeListSrc.includes('clearAllArticles()') &&
    composeListSrc.includes('清空全部文章') &&
    composeListSrc.includes('disabled={!writable}') &&
    composeListSrc.includes('aria-label="清空全部文章"') &&
    composeListSrc.includes('<ConfirmDialog'),
)
assert(
  'Store：clearAllArticles 已声明并接入（界面调用 + 接口签名 + 待排期批量作废）',
  readSrc('src/store/useAppStore.ts').includes('clearAllArticles: () => number') &&
    readSrc('src/store/useAppStore.ts').includes('cancelScheduledMany(state.publishRecords, removedIds)'),
)
useAppStore.setState({ role: roleBeforeSection11 })

/* ---------- 12. 内容创作详情页：预览栏不再被网格拉伸出空白 ---------- */
assert(
  '内容创作详情页：主体两栏网格使用 items-start（不拉伸右侧预览栏）',
  composeListSrc.includes('<div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[1fr_460px]">'),
)
assert(
  '内容创作详情页：右侧预览 section 具备 sticky 跟随（xl 及以上）',
  composeListSrc.includes(
    '<section className="card overflow-hidden xl:sticky xl:top-0 xl:self-start">',
  ) &&
    composeListSrc.includes('max-h-[780px] overflow-y-auto bg-[#F1F3F6] p-4'),
)

/* ---------- 13. 复制到公众号（正文片段进剪贴板） ---------- */
const mpTheme = S().styles[0]
const mpArt: Article = {
  ...(seed.articles.find((a) => a.platform === 'wechat') as Article),
  title: '复制到公众号自检标题',
  aiLabel: true,
  blocks: [
    { id: 'mp-b1', type: 'paragraph', text: '这是一段用于验证复制到公众号的正文。' },
    { id: 'mp-b2', type: 'list', items: ['要点一', '要点二'] },
  ],
}
const mpLabel = '本文由 AI 辅助生成，尚未完成人工复核。'
const mpClip = buildWechatClipboardHtml(mpArt, mpTheme, mpLabel)
const mpFull = buildWechatHtml(mpArt, mpTheme, mpLabel)
const mpClipOpenEnd = mpClip.indexOf('">\n')
const mpClipOpenTag = mpClipOpenEnd >= 0 ? mpClip.slice(0, mpClipOpenEnd + 2) : ''
const mpClipInner = mpClip.slice(mpClipOpenTag.length + 1, mpClip.length - '\n</section>'.length)
assert(
  '复制到公众号：片段以 <section 开头 / </section> 结尾，且不含 doctype·html·head·h1（纯正文）',
  mpClip.startsWith('<section style="') &&
    mpClip.endsWith('</section>') &&
    !mpClip.includes('<!doctype') &&
    !mpClip.includes('<html') &&
    !mpClip.includes('<head') &&
    !mpClip.includes('<body') &&
    !mpClip.includes('<h1'),
  `len=${mpClip.length}`,
)
assert(
  '复制到公众号：与导出 HTML 共用同一份 section 样式串与正文（单一真源，max-width:677px）',
  mpClipOpenTag.includes('max-width:677px') &&
    mpFull.includes(mpClipOpenTag) &&
    mpFull.includes(mpClipInner) &&
    mpClipInner.includes('这是一段用于验证复制到公众号的正文。'),
)
assert(
  '复制到公众号：片段含正文文本与（启用时）AI 标识，且不重复标题',
  mpClip.includes('这是一段用于验证复制到公众号的正文。') &&
    mpClip.includes('要点一') &&
    mpClip.includes(mpLabel) &&
    !mpClip.includes(mpArt.title) &&
    mpClip.includes('max-width:677px'),
)
const mpPlain = buildWechatPlainText(mpArt)
assert(
  '复制到公众号：纯文本兜底含段落与列表项（text/plain 用）',
  mpPlain.includes('这是一段用于验证复制到公众号的正文。') && mpPlain.includes('• 要点一') && !mpPlain.includes('<'),
  `plain=${mpPlain.length}`,
)
const exportSrcForMp = readSrc('src/lib/exportHtml.ts')
assert(
  '复制到公众号：copyWechatForMp 走 ClipboardItem(text/html) → execCommand(copy) → writeText 三级兜底',
  exportSrcForMp.includes('export async function copyWechatForMp') &&
    exportSrcForMp.includes('ClipboardItem') &&
    exportSrcForMp.includes("'text/html'") &&
    exportSrcForMp.includes("document.execCommand('copy')") &&
    exportSrcForMp.includes('writeText(') &&
    exportSrcForMp.includes('export function buildWechatClipboardHtml'),
)
const mpSsrCopied = await copyWechatForMp(mpArt, mpTheme, mpLabel)
assert(
  '复制到公众号：SSR / 无 document 环境返回 false 且不抛错',
  typeof document === 'undefined' && mpSsrCopied === false,
  `ssr=${String(mpSsrCopied)}`,
)
assert(
  '内容创作详情页：工具栏有「复制到公众号」按钮，接 copyWechatForMp 并有成功/失败提示',
  composeSrc.includes('复制到公众号') &&
    composeSrc.includes('copyWechatForMp(') &&
    composeSrc.includes('已复制到公众号') &&
    composeSrc.includes('复制失败：当前浏览器不支持写入剪贴板') &&
    composeSrc.includes('<ClipboardCopy size={14} /> 复制到公众号') &&
    composeSrc.includes('onClick={handleCopyMp}'),
)

/* ---------- 14. 智能选题分方向（5 方向 × 3 条 + 菜单切换） ---------- */
const DIRECTION_STUB_TITLES: Record<string, string[]> = {
  news: ['央行发布存款利率调整新规', '金融监管总局通报银行业新动态', '多家银行公告下调理财产品费率'],
  daily: ['银行柜员一天的真实工作流程', '客户经理走访网点的日常记录', '大堂经理处理客户投诉的现场经历'],
  cert: ['银行从业资格考试报名时间公布', '基金从业预约考试报名条件解读', 'AFP金融理财师报考流程全攻略'],
  growth: ['银行员工晋升答辩准备清单', '一线柜员轮岗晋升的能力要求', '银行竞聘支行主管述职要点'],
  campus: ['六大行校园招聘公告汇总', '银行秋招网申笔试时间安排', '银行校招面试常见问题复盘'],
}
const DIRECTION_LABEL_MAP: Record<string, string> = Object.fromEntries(TOPIC_DIRECTIONS.map((d) => [d.key, d.label]))
function directionTopicsReply(direction: string, titles?: string[]): StubResult {
  const label = DIRECTION_LABEL_MAP[direction] ?? direction
  const list = titles ?? DIRECTION_STUB_TITLES[direction] ?? []
  return {
    json: {
      ok: true,
      engine: 'rule',
      provider: 'bing',
      queries: [`${label} 检索`],
      failures: [],
      tookMs: 11,
      direction,
      topics: list.map((title, i) => ({
        title,
        angle: `围绕「${label}」第 ${i + 1} 条的可执行角度与步骤`,
        category: label,
        direction,
        platformFit: ['wechat', 'xhs'],
        score: 92 - i,
        reasons: ['来源与时效：近期公开信息', '适配目标读者：校招与在职银行人', '平台适配：公众号 / 小红书'],
        sourceLabel: '联网检索 · 测试源',
        sourceUrl: `https://example.com/dir/${direction}/${i + 1}`,
        basisTitle: `${label} 依据 ${i + 1}`,
        snippet: `${label} 摘要 ${i + 1}`,
        engine: 'rule',
      })),
    },
  }
}

// 14.1 静态源码守卫
assert(
  '分方向（静态）：前端 5 个方向 key/label/顺序与规格一致，helper 可用',
  TOPIC_DIRECTIONS.length === 5 &&
    TOPIC_DIRECTIONS.map((d) => d.key).join(',') === 'news,daily,cert,growth,campus' &&
    TOPIC_DIRECTIONS.map((d) => d.label).join('/') === '银行资讯/银行人职场日常/银行考证/银行职场提升/银行校招求职' &&
    DEFAULT_DIRECTION_KEY === 'news' &&
    DIRECTION_KEYS.length === 5 &&
    isDirectionKey('news') === true &&
    isDirectionKey('unknown') === false &&
    directionLabel('campus') === '银行校招求职' &&
    directionLabel('unknown-key') === 'unknown-key',
  TOPIC_DIRECTIONS.map((d) => `${d.key}:${d.label}`).join(' '),
)
const engineSrc14 = readSrc('server/engine.mjs')
assert(
  '分方向（静态）：引擎 TOPIC_DIRECTIONS 与前端 key/label 一致，含 generateDirectionTopics / direction 分支 / 未知方向 400',
  DIRECTION_KEYS.every((k) => engineSrc14.includes(`key: '${k}'`)) &&
    TOPIC_DIRECTIONS.every((d) => engineSrc14.includes(`label: '${d.label}'`)) &&
    engineSrc14.includes('async function generateDirectionTopics') &&
    engineSrc14.includes('if (direction)') &&
    engineSrc14.includes('throw new EngineError(`未知的选题方向：${direction}`, 400)') &&
    engineSrc14.includes('direction: dirDef.key') &&
    (engineSrc14.match(/const recencyCutoff = new Date\(Date\.now\(\) - (?:TOPIC_RECENCY_DAYS|recencyDays) \* 86400000\)/g) ?? []).length >= 2 &&
    (engineSrc14.match(/srcAge > (?:TOPIC_RECENCY_DAYS|recencyDays)/g) ?? []).length >= 2 &&
    /TOPIC_DIRECTIONS,\s*generateDirectionTopics,/.test(engineSrc14),
)
const engineClientSrc14 = readSrc('src/lib/engine.ts')
const typesSrc14 = readSrc('src/types/index.ts')
const storageSrc14 = readSrc('src/lib/storage.ts')
assert(
  '分方向（静态）：客户端 direction 透传 + 类型 DirectionTopicPool + 存储命名空间 daily_directions_v1',
  engineClientSrc14.includes('direction?: string') &&
    engineClientSrc14.includes('topics(input:') &&
    typesSrc14.includes('direction?: string') &&
    typesSrc14.includes('export interface DirectionTopicPool') &&
    typesSrc14.includes('export type DirectionTopicPools') &&
    storageSrc14.includes("dailyDirections: 'daily_directions_v1'") &&
    storageSrc14.includes('dailyDirections: [(raw)') &&
    readSrc('src/lib/directionTopics.ts').includes('dailyDirections') &&
    readSrc('src/lib/directionTopics.ts').includes('export async function ensureDirection'),
)
const topicsPageSrc14 = readSrc('src/pages/Topics.tsx')
assert(
  '分方向（静态）：选题页用 tab 菜单切换（tablist/tab/aria-selected/data-direction），已移除模板池轮换，store 三个 action 已接线',
  topicsPageSrc14.includes('role="tablist"') &&
    topicsPageSrc14.includes('role="tab"') &&
    topicsPageSrc14.includes('aria-selected={active}') &&
    topicsPageSrc14.includes('data-direction={d.key}') &&
    topicsPageSrc14.includes('TOPIC_DIRECTIONS.map') &&
    topicsPageSrc14.includes('setActiveDir(d.key)') &&
    topicsPageSrc14.includes('生成全部方向') &&
    topicsPageSrc14.includes('refreshDirectionBatch(activeDir)') &&
    !topicsPageSrc14.includes('模板池轮换') &&
    !topicsPageSrc14.includes('pickTodayTopics') &&
    storeSrc.includes('ensureDirectionTopicsOnEnter') &&
    storeSrc.includes('refreshDirectionBatch') &&
    storeSrc.includes('generateAllDirections') &&
    storeSrc.includes('directionPools: readDirectionPools()') &&
    partializeBlock.length > 0 &&
    !partializeBlock.includes('directionPools'),
)

// 14.2 功能：按方向生成 / 复用 / 换一批 / 全部方向 / 联网异常 / 未知方向
useAppStore.setState({ role: 'ADMIN', busy: null })
useAppStore.getState().resetAllData()
useAppStore.setState({ role: 'ADMIN', busy: null })

const callsDirNews = installEngineStub((body) => directionTopicsReply(String(body.direction ?? '')))
await useAppStore.getState().ensureDirectionTopicsOnEnter('news')
restoreFetch()
const stateNews = useAppStore.getState()
const poolNews = stateNews.directionPools.news
assert(
  '分方向：生成「银行资讯」3 条（body.direction=news、direction/category/source 字段正确、cert 池不被动到）',
  callsDirNews.length === 1 &&
    callsDirNews[0].direction === 'news' &&
    poolNews?.date === today() &&
    poolNews?.items.length === 3 &&
    poolNews?.engine === 'rule' &&
    stateNews.topics.filter((t) => t.direction === 'news' && t.date === today()).length === 3 &&
    stateNews.topics.filter((t) => t.direction === 'news').every((t) => t.category === '银行资讯' && Boolean(t.sourceUrl) && t.engine === 'rule') &&
    stateNews.directionPools.cert === undefined,
  `calls=${callsDirNews.length} dir=${String(callsDirNews[0]?.direction)} items=${poolNews?.items.length ?? 0}`,
)
const storedNewsPool = readDirectionPools().news
assert(
  '分方向：当日池落盘 daily_directions_v1，ref 字段（sourceUrl / 可信度 / 平台 / 未采纳）齐全',
  hasTodayDirectionPool('news') === true &&
    storedNewsPool?.items.length === 3 &&
    storedNewsPool.items.every(
      (it) => Boolean(it.topicId) && Boolean(it.sourceUrl) && it.sourceTrust === 'general' && it.platformFit === 'BOTH' && it.adopted === false,
    ) &&
    poolNews?.provider === 'bing',
  `stored=${storedNewsPool?.items.length ?? 0} provider=${poolNews?.provider ?? ''}`,
)

const callsDirNewsAgain = installEngineStub((body) => directionTopicsReply(String(body.direction ?? '')))
await useAppStore.getState().ensureDirectionTopicsOnEnter('news')
restoreFetch()
assert(
  '分方向：同日再次进入「银行资讯」复用当日池（不重复打网络）',
  callsDirNewsAgain.length === 0 &&
    useAppStore.getState().directionPools.news?.items.length === 3 &&
    useAppStore.getState().topics.filter((t) => t.direction === 'news').length === 3,
  `calls=${callsDirNewsAgain.length}`,
)

const callsDirCert = installEngineStub((body) => directionTopicsReply(String(body.direction ?? '')))
await useAppStore.getState().ensureDirectionTopicsOnEnter('cert')
restoreFetch()
const stateCert = useAppStore.getState()
assert(
  '分方向：切换「银行考证」独立生成 3 条，不影响「银行资讯」池（今日分方向共 6 条）',
  callsDirCert.length === 1 &&
    callsDirCert[0].direction === 'cert' &&
    stateCert.directionPools.cert?.items.length === 3 &&
    stateCert.directionPools.news?.items.length === 3 &&
    stateCert.topics.filter((t) => t.date === today() && t.direction).length === 6 &&
    stateCert.directionPools.cert?.items.every((it) => stateCert.topics.some((t) => t.id === it.topicId && t.direction === 'cert')),
  `cert=${stateCert.directionPools.cert?.items.length ?? 0} news=${stateCert.directionPools.news?.items.length ?? 0}`,
)

const certPoolBefore = useAppStore.getState().directionPools.cert
const certAdoptId = certPoolBefore?.items[0]?.topicId ?? ''
const certAdopted = await useAppStore.getState().adoptTopic(certAdoptId, { autoWrite: false })
const topicsBeforeRefreshCert = useAppStore.getState().topics.length
const callsRefreshCert = installEngineStub((body) =>
  directionTopicsReply(String(body.direction ?? ''), ['银行考证机考系统升级说明', '证券从业专场考试报名提醒', '经济师中级职称评审新政']),
)
await useAppStore.getState().refreshDirectionBatch('cert')
restoreFetch()
const stateAfterRefreshCert = useAppStore.getState()
const poolCertAfter = stateAfterRefreshCert.directionPools.cert
assert(
  '分方向：换一批「银行考证」只替换未采纳位（已采纳 1 条保留 + 新增 2 条，池仍 3 条、count=2）',
  Boolean(certAdopted) &&
    callsRefreshCert.length === 1 &&
    callsRefreshCert[0].direction === 'cert' &&
    callsRefreshCert[0].count === 2 &&
    poolCertAfter?.items.length === 3 &&
    poolCertAfter.items[0].topicId === certAdoptId &&
    stateAfterRefreshCert.topics.length === topicsBeforeRefreshCert + 2 &&
    poolCertAfter.items.every((it) => stateAfterRefreshCert.topics.some((t) => t.id === it.topicId)),
  `count=${String(callsRefreshCert[0]?.count)} items=${poolCertAfter?.items.length ?? 0} topics ${topicsBeforeRefreshCert}→${stateAfterRefreshCert.topics.length}`,
)

useAppStore.setState({ role: 'ADMIN', busy: null })
useAppStore.getState().resetAllData()
useAppStore.setState({ role: 'ADMIN', busy: null })
const callsAll = installEngineStub((body) => directionTopicsReply(String(body.direction ?? '')))
const topicsBeforeAll = useAppStore.getState().topics.length
await useAppStore.getState().generateAllDirections()
restoreFetch()
const stateAll = useAppStore.getState()
assert(
  '分方向：「生成全部方向」依次生成 5 个方向各 3 条（共 15 条、各池 3 条、busy 释放）',
  callsAll.length === 5 &&
    callsAll.map((c) => c.direction).join(',') === 'news,daily,cert,growth,campus' &&
    TOPIC_DIRECTIONS.every((d) => stateAll.directionPools[d.key]?.items.length === 3 && hasTodayDirectionPool(d.key, stateAll.directionPools)) &&
    stateAll.topics.length === topicsBeforeAll + 15 &&
    stateAll.busy === null,
  `calls=${callsAll.length} dirs=${callsAll.map((c) => String(c.direction)).join(',')} topics +${stateAll.topics.length - topicsBeforeAll}`,
)

const callsAllAgain = installEngineStub((body) => directionTopicsReply(String(body.direction ?? '')))
await useAppStore.getState().generateAllDirections()
restoreFetch()
assert(
  '分方向：5 个方向均已生成后再次「生成全部方向」跳过（0 次联网请求 + 明确提示）',
  callsAllAgain.length === 0 && (useAppStore.getState().toast?.text ?? '').includes('均已生成'),
  `calls=${callsAllAgain.length} toast=${useAppStore.getState().toast?.text ?? ''}`,
)

useAppStore.setState({ role: 'ADMIN', busy: null })
useAppStore.getState().resetAllData()
useAppStore.setState({ role: 'ADMIN', busy: null })
installEngineStub((body) => directionTopicsReply(String(body.direction ?? '')))
await useAppStore.getState().ensureDirectionTopicsOnEnter('news')
restoreFetch()
const newsPoolBeforeErr = useAppStore.getState().directionPools.news
const newsTopicIdsBeforeErr = useAppStore
  .getState()
  .topics.filter((t) => t.direction === 'news')
  .map((t) => t.id)
  .join(',')
const callsNetErr = installEngineStub(() => ({ networkError: true }))
let netThrew = false
try {
  await useAppStore.getState().ensureDirectionTopicsOnEnter('growth')
} catch {
  netThrew = true
}
restoreFetch()
const stateNetErr = useAppStore.getState()
assert(
  '分方向：联网异常不抛错，仅将该方向置降级空池，已生成的「银行资讯」池不被污染',
  netThrew === false &&
    callsNetErr.length === 1 &&
    callsNetErr[0].direction === 'growth' &&
    stateNetErr.directionPools.growth?.degraded === true &&
    stateNetErr.directionPools.growth?.items.length === 0 &&
    stateNetErr.directionPools.news?.items.length === 3 &&
    (stateNetErr.directionPools.news?.items ?? []).every((it, i) => it.topicId === newsPoolBeforeErr?.items[i]?.topicId) &&
    stateNetErr.topics.filter((t) => t.direction === 'news').map((t) => t.id).join(',') === newsTopicIdsBeforeErr &&
    stateNetErr.busy === null &&
    (stateNetErr.toast?.text ?? '').includes('联网不可用'),
  `degraded=${String(stateNetErr.directionPools.growth?.degraded)} news=${stateNetErr.directionPools.news?.items.length ?? 0} toast=${stateNetErr.toast?.text ?? ''}`,
)

const callsUnknownDir = installEngineStub((body) => directionTopicsReply(String(body.direction ?? '')))
await useAppStore.getState().ensureDirectionTopicsOnEnter('not-a-direction')
restoreFetch()
const stateUnknownDir = useAppStore.getState()
assert(
  '分方向：未知方向被拒绝（不发起联网请求、不写入池、给出明确提示）',
  callsUnknownDir.length === 0 &&
    stateUnknownDir.busy === null &&
    !('not-a-direction' in stateUnknownDir.directionPools) &&
    (stateUnknownDir.toast?.text ?? '').includes('未知的选题方向'),
  `calls=${callsUnknownDir.length} toast=${stateUnknownDir.toast?.text ?? ''}`,
)

/* ---------- 14.3 QA-DIR-01：生成中切 tab 排队自愈 ---------- */
assert(
  'QA-DIR-01（静态）：Topics 区分「当前方向生成 / 已排队」文案，store 含队列状态与收尾函数且不入持久化',
  topicsPageSrc14.includes('busyDirection') &&
    topicsPageSrc14.includes('已排队：') &&
    storeSrc.includes('busyDirection') &&
    storeSrc.includes('queuedDirection') &&
    storeSrc.includes('function drainQueuedDirection') &&
    storeSrc.includes('drainQueuedDirection(get, set)') &&
    !partializeBlock.includes('busyDirection') &&
    !partializeBlock.includes('queuedDirection'),
)
useAppStore.setState({ role: 'ADMIN', busy: null, busyDirection: null, queuedDirection: null })
useAppStore.getState().resetAllData()
useAppStore.setState({ role: 'ADMIN', busy: null, busyDirection: null, queuedDirection: null })
const queueCalls: Array<Record<string, unknown>> = []
let releaseNewsGate: (() => void) | null = null
const newsGate = new Promise<void>((resolve) => {
  releaseNewsGate = resolve
})
const prevFetchForQueue = globalThis.fetch
globalThis.fetch = (async (_input: unknown, init?: { body?: string }) => {
  const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {}
  queueCalls.push(body)
  if (body.direction === 'news') await newsGate
  const reply = directionTopicsReply(String(body.direction ?? ''))
  return new Response(JSON.stringify(reply.json ?? { ok: true }), {
    status: reply.status ?? 200,
    headers: { 'content-type': 'application/json' },
  })
}) as unknown as typeof fetch

const newsPending = useAppStore.getState().ensureDirectionTopicsOnEnter('news')
await new Promise((r) => setTimeout(r, 0))
const busyWhileNews = useAppStore.getState().busy
const busyDirWhileNews = useAppStore.getState().busyDirection
const callsAfterNewsStart = queueCalls.length
await useAppStore.getState().ensureDirectionTopicsOnEnter('cert')
const queuedAfterCert = useAppStore.getState().queuedDirection
const callsWhileBusy = queueCalls.length
releaseNewsGate?.()
await newsPending
const waitQueueStart = Date.now()
while (Date.now() - waitQueueStart < 3000) {
  const s = useAppStore.getState()
  if (
    queueCalls.length >= 2 &&
    s.busy === null &&
    s.busyDirection === null &&
    s.queuedDirection === null &&
    s.directionPools.cert?.items.length === 3
  ) {
    break
  }
  await new Promise((r) => setTimeout(r, 5))
}
globalThis.fetch = prevFetchForQueue
const queueState = useAppStore.getState()
assert(
  'QA-DIR-01：生成中切 tab 入队（不丢请求），当前方向完成后自动续跑排队方向',
  busyWhileNews === 'topics' &&
    busyDirWhileNews === 'news' &&
    callsAfterNewsStart === 1 &&
    queuedAfterCert === 'cert' &&
    callsWhileBusy === 1 &&
    queueCalls.length === 2 &&
    queueCalls[1].direction === 'cert' &&
    queueState.directionPools.news?.items.length === 3 &&
    queueState.directionPools.cert?.items.length === 3 &&
    queueState.busy === null &&
    queueState.busyDirection === null &&
    queueState.queuedDirection === null,
  `busy=${String(busyWhileNews)} busyDir=${String(busyDirWhileNews)} queued=${String(queuedAfterCert)} calls=${queueCalls
    .map((c) => String(c.direction))
    .join(',')} news=${queueState.directionPools.news?.items.length ?? 0} cert=${queueState.directionPools.cert?.items.length ?? 0} busyEnd=${String(queueState.busy)}`,
)

/* ---------- 15. 小红书联网：主要借鉴 小红书 + 抖音 ---------- */
const xhsPageSrc15 = readSrc('src/pages/XhsStudio.tsx')
const engineSrc15 = readSrc('server/engine.mjs')
const CAT_KEYS_15 = ['考证规划', '校招求职', '职业发展', '银行面试', '岗位认知', '学习方法', '在职提升']
assert(
  '小红书借鉴（静态）：7 个板块都有小红书/抖音口吻检索词（经验/真实/避雷/上岸/备考），不再只走招聘站式关键词',
  CAT_KEYS_15.every((k) => {
    const qs = engineTest.XHS_UGC_QUERIES[k]?.(2026) ?? []
    return qs.length >= 3 && qs.every((q: string) => /经验|真实|避雷|上岸|备考|日常|分享/.test(q))
  }) && Object.keys(engineTest.XHS_HOOKS).length === 7,
)
assert(
  '小红书借鉴（排序）：小红书/抖音/抖音热榜来源优先于经验社区，银行官网/招聘站/百科显著降权',
  engineTest.xhsSourceRank('https://www.xiaohongshu.com/explore/abc', '小红书') === 8 &&
    engineTest.xhsSourceRank('https://www.douyin.com/video/123', '抖音') === 8 &&
    engineTest.xhsSourceRank('https://www.douyin.com/search/x', '抖音热榜') === 9 &&
    engineTest.xhsSourceRank('https://www.zhihu.com/question/1', '知乎') === 4 &&
    engineTest.xhsSourceRank('https://www.icbc.com.cn/', '中国工商银行') === -3 &&
    engineTest.xhsSourceRank('https://www.jobui.com/gangwei/x/', '职友集') === -4,
)
const bestXhs15 = engineTest.pickBestItem(
  [
    { title: '中国工商银行中国网站', url: 'https://www.icbc.com.cn/', snippet: '中国工商银行官方门户', site: '中国工商银行' },
    { title: '银行面试被问缺点怎么答？真实经验', url: 'https://www.xiaohongshu.com/explore/1', snippet: '银行面试真实经验分享', site: '小红书' },
  ],
  'xhs',
)
assert(
  '小红书借鉴（选源）：同候选中优先选小红书/抖音经验内容而非银行官网',
  bestXhs15?.url === 'https://www.xiaohongshu.com/explore/1',
)
assert(
  '小红书借鉴（抖音热榜）：只保留银行/财经/求职/考证相关在榜话题，娱乐类丢弃并映射板块',
  engineTest.filterDouyinHotWords([
    { word: '存款利率下调', hot_value: 100 },
    { word: '银行秋招 面试 经验', hot_value: 50 },
    { word: '某明星演唱会', hot_value: 999 },
  ]).length === 2 &&
    engineTest.matchDouyinCategory('存款利率下调') === '岗位认知' &&
    engineTest.matchDouyinCategory('银行秋招 面试 经验') === '校招求职' &&
    engineTest.matchDouyinCategory('某明星演唱会') === '',
)
assert(
  '小红书借鉴（提示词）：xhs 选题提示词要求借鉴小红书笔记 + 抖音短视频爆款表达与爆款结构，并标注借鉴来源',
  engineSrc15.includes('小红书笔记 + 抖音短视频') &&
    engineSrc15.includes('标题借鉴小红书爆款笔记标题 + 抖音口播钩子') &&
    engineSrc15.includes('小红书/抖音借鉴点') &&
    engineSrc15.includes('fetchDouyinHotCandidates') &&
    engineSrc15.includes('XHS_UGC_QUERIES') &&
    engineSrc15.includes('借鉴来源 ·'),
)
assert(
  '小红书借鉴（页面）：/xhs 联网推荐标明借鉴小红书 + 抖音，卡片展示来源标签',
  xhsPageSrc15.includes('借鉴：小红书 + 抖音') &&
    xhsPageSrc15.includes('小红书笔记 + 抖音短视频') &&
    xhsPageSrc15.includes('topic.source'),
)
assert(
  '小红书借鉴（时效与兜底）：xhs 经验类内容放宽到近 180 天，并接入头条搜索作为必应泛化时的第二顺位来源',
  engineSrc15.includes('const recencyDays = plat === \'xhs\' ? Math.max(TOPIC_RECENCY_DAYS, 180) : TOPIC_RECENCY_DAYS') &&
    engineSrc15.includes('filterRecentItems(rel, recencyDays)') &&
    engineSrc15.includes('async function searchToutiao') &&
    engineSrc15.includes("{ id: 'toutiao', label: '头条搜索（免密钥）'") &&
    engineTest.xhsSourceRank('https://www.nowcoder.com/discuss/1', '牛客网') === 4,
)


/* ---------- 16. 小红书知识卡（自动提取文章精华模块 + 米白低饱和知识卡排版） ---------- */
const lum16 = (hex: string): number => {
  const h = hex.replace('#', '')
  const rgb = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
  const lin = rgb.map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)))
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]
}
const K_BLOCKS_16: Block[] = [
  { id: 'k1', type: 'heading', text: '① 2026 年考试时间与报名条件' },
  { id: 'k2', type: 'list', items: ['报名时间：3 月 18 日 - 4 月 10 日，逾期不补报', '考试时间：6 月 13 日 - 14 日，机考两科连考', '报考条件：高中及以上学历即可，不限专业'] },
  { id: 'k3', type: 'heading', text: '② 3 步备考流程照着做' },
  { id: 'k4', type: 'list', items: ['第一步：先过一遍考试大纲，标出不熟悉的章节', '第二步：每天刷 30 道真题，错题当天整理到本子', '第三步：考前一周做两套模考，固定答题节奏'] },
  { id: 'k5', type: 'heading', text: '③ 避坑提醒' },
  { id: 'k6', type: 'list', items: ['别只看网课不刷题，法规科目最容易眼高手低', '报名照片要提前准备，审核不通过会错过缴费', '不要相信“保过”“内部题库”，以官方大纲为准'] },
  { id: 'k7', type: 'heading', text: '④ 马上能做的行动清单' },
  { id: 'k8', type: 'list', items: ['把报名截止日写进手机日历，提前 3 天提醒', '今晚先做一套真题，测一测自己的基础', '把这篇收藏起来，备考每周对照一次'] },
]
const K_DRAFTS_16 = buildKnowledgeDrafts({ title: '银行从业｜3 个要点一次讲清', coverTitle: '银行从业\n一次过', blocks: K_BLOCKS_16, maxCards: 8 })
const K_CARDS_16 = planCardsFromBlocks('银行从业｜3 个要点一次讲清', '银行从业\n一次过', K_BLOCKS_16, 'knowledge')

assert(
  '知识卡（版式）：新增 knowledge 版式并置顶为默认（知识卡 · 米白底 + 白色圆角分区 + 重点词高亮）',
  XHS_LAYOUTS[0]?.key === 'knowledge' &&
    XHS_LAYOUTS[0]?.label === '知识卡' &&
    XHS_LAYOUTS.some((l) => l.key === 'editorial') &&
    XHS_LAYOUTS.some((l) => l.key === 'data') &&
    createCard('content').layout === 'knowledge' &&
    createCard('content').module === 'points' &&
    createCard('content').moduleIcon === 'list' &&
    createCard('content').moduleLabel === '核心要点',
)

assert(
  '知识卡（配色）：5 套配色全部为米白低饱和浅色底 + 近黑大标题 + 独立深强调色（accentInk）',
  XHS_PALETTE_KEYS.length === 5 &&
    XHS_PALETTE_KEYS.every((k) => {
      const p = XHS_PALETTES[k]
      return lum16(p.paperFrom) > 0.85 && lum16(p.paperTo) > 0.78 && lum16(p.ink) < 0.08 && typeof p.accentInk === 'string' && lum16(p.accentInk) < lum16(p.accent) && p.label.includes('米白')
    }) &&
    defaultPalette(0) === 'crimson-cream' &&
    XHS_PALETTES['crimson-cream'].label === '米白朱砂',
)

assert(
  '知识卡（精华模块）：从文章自动提取封面 + 要点 / 步骤 / 避坑 / 行动清单等模块（≥5 张，封面在首）',
  K_CARDS_16.length >= 5 &&
    K_CARDS_16[0].kind === 'cover' &&
    K_CARDS_16[0].module === 'cover' &&
    K_CARDS_16[0].title.includes('\n') &&
    K_DRAFTS_16[0].highlights.length <= 1 &&
    ['steps', 'avoid', 'checklist'].every((m) => K_CARDS_16.some((c) => c.module === m)) &&
    K_CARDS_16.some((c) => c.module === 'steps' && c.numbered === true),
)

assert(
  '知识卡（模块字段完整）：每张卡都有浅色标签块 / 线性图标 / 浅色小贴士框 / 重点词高亮，且高亮词原样命中标题或正文行',
  K_CARDS_16.every((c) => {
    const iconOk = c.moduleIcon ? XHS_MODULE_ICONS.some((i) => i.key === c.moduleIcon) : false
    const hlOk = (c.highlights ?? []).every((h) => c.title.includes(h) || c.lines.some((l) => l.includes(h)))
    return (
      Boolean(c.moduleLabel && c.moduleLabel.length <= 10) &&
      iconOk &&
      Boolean(c.tip && c.tip.length >= 6) &&
      hlOk &&
      c.lines.length >= 1 &&
      c.lines.length <= 4 &&
      c.lines.every((l) => Array.from(l).length <= 22) &&
      c.layout === 'knowledge' &&
      Boolean(c.imagePrompt && c.imagePrompt.includes('不要出现任何文字'))
    )
  }) &&
    K_DRAFTS_16.some((c) => (c.highlights ?? []).length >= 1),
)

assert(
  '知识卡（长文不丢要点）：无小标题长文按 3 条/张自动分页，条目全部保留且不超 4 行/张',
  (() => {
    const lines = Array.from({ length: 8 }, (_, i) => `第 ${i + 1} 条备考要点：先把官方大纲看一遍再安排计划`)
    const ds = buildKnowledgeDrafts({ title: '银行从业备考要点', coverTitle: '银行从业\n备考要点', lines, maxCards: 8 })
    const content = ds.filter((d) => d.kind === 'content')
    const all = content.flatMap((d) => d.lines)
    return content.length >= 3 && content.every((d) => d.lines.length <= 4) && all.length >= 8
  })(),
)

assert(
  '知识卡（模块识别）：避坑 / 步骤 / 贴士 / 清单 / 总结 / 要点六类按关键词正确归类',
  classifyModule('避坑提醒') === 'avoid' &&
    classifyModule('3步备考流程照着做') === 'steps' &&
    classifyModule('实用小贴士') === 'tips' &&
    classifyModule('行动清单') === 'checklist' &&
    classifyModule('一页总结') === 'summary' &&
    classifyModule('最新动态') === 'points' &&
    XHS_MODULE_KEYS.length === 7 &&
    XHS_MODULES.cover.icon === 'spark' &&
    XHS_MODULES.avoid.icon === 'alert' &&
    XHS_MODULES.steps.numbered === true,
)

assert(
  '知识卡（重点词）：显式 **标记** 优先，否则命中行业词典与数字要点，高亮词不超过 3 个',
  (() => {
    const hs = extractHighlights('银行从业**报名**提醒', ['报名截止 4 月 10 日，记得缴费'])
    return hs[0] === '报名' && hs.includes('银行从业') && hs.length <= 3
  })(),
)

assert(
  '知识卡（提示词）：配图提示词要求 3:4 知识卡、简约扁平线性插画、低饱和、无复杂装饰，且画面禁止出现任何文字',
  (() => {
    const p = buildImagePrompt({ scene: 'desk-study', palette: 'sage' in XHS_PALETTES ? ('crimson-cream' as const) : 'crimson-cream', title: '银行从业', kind: 'content', layout: 'knowledge' })
    return (
      p.includes('3:4') &&
      p.includes('1080×1440') &&
      p.includes('知识卡') &&
      p.includes('简约扁平线性插画') &&
      p.includes('低饱和') &&
      p.includes('无复杂装饰') &&
      p.includes('画面中不要出现任何文字')
    )
  })(),
)

assert(
  '知识卡（导出文本）：cardsPlainText 带模块标签与小贴士，便于导出 TXT 文案包',
  cardsPlainText(K_CARDS_16).includes('小贴士：') && cardsPlainText(K_CARDS_16).includes('· 本期干货'),
)

// 引擎侧：规则兜底同样提取精华模块 + 提示词要求
const engineSrc16 = readSrc('server/engine.mjs')
const ruleCards16 = engineTest.buildRuleCards({
  title: '银行从业｜3 个要点一次讲清',
  coverTitle: '银行从业\n一次过',
  bodyLines: [
    '① 最新动态',
    '2026年银行从业考试报名时间公布',
    '· 报名时间：3月18日-4月10日，逾期不补报',
    '· 考试时间：6月13日-14日，机考两科连考',
    '② 3步备考流程',
    '· 第一步：先过一遍考试大纲，标出不熟悉的章节',
    '· 第二步：每天刷30道真题，错题当天整理到本子',
    '③ 避坑提醒',
    '· 别只看网课不刷题，法规科目最容易眼高手低',
    '· 报名照片要提前准备，审核不通过会错过缴费',
  ],
  layout: 'knowledge',
})
assert(
  '知识卡（引擎规则兜底）：buildRuleCards 产出模块化知识卡（含 module / 标签 / 图标 / 编号 / 小贴士 / 高亮）',
  ruleCards16.length >= 5 &&
    ruleCards16[0].kind === 'cover' &&
    ruleCards16.every((c: XhsCardPlan) => c.layout === 'knowledge' && Boolean(c.moduleLabel) && Boolean(c.tip) && Array.isArray(c.highlights)) &&
    ruleCards16.some((c: XhsCardPlan) => c.module === 'steps' && c.numbered === true) &&
    ruleCards16.some((c: XhsCardPlan) => c.module === 'avoid') &&
    ruleCards16.every((c: XhsCardPlan) => (c.highlights ?? []).every((h: string) => c.title.includes(h) || c.lines.some((l: string) => l.includes(h)))),
)
assert(
  '知识卡（引擎模块词典与前端一致）：7 类模块键、图标、关键词分类口径一致',
  engineTest.SERVER_MODULE_KEYS.length === XHS_MODULE_KEYS.length &&
    XHS_MODULE_KEYS.every((k) => engineTest.SERVER_MODULE_KEYS.includes(k)) &&
    engineTest.classifyServerModule('避坑提醒') === 'avoid' &&
    engineTest.classifyServerModule('3步备考流程') === 'steps' &&
    engineTest.serverKnowledgeDrafts({ title: '银行从业', coverTitle: '银行从业\n一次过', lines: ['① 核心要点', '· 先看大纲'], maxCards: 8 })[0].kind === 'cover',
)
assert(
  '知识卡（引擎提示词与默认值）：AI 拆解提示词要求自动提取精华模块并输出 knowledge 字段，默认版式 knowledge',
  engineSrc16.includes('自动提取「精华模块」') &&
    engineSrc16.includes('重点词高亮') &&
    engineSrc16.includes('浅色小贴士框') &&
    engineSrc16.includes('moduleLabel') &&
    engineSrc16.includes('highlights（2-3 个重点词') &&
    engineSrc16.includes('numbered（步骤/流程类为 true') &&
    engineSrc16.includes("layout = 'knowledge'") &&
    engineSrc16.includes('serverKnowledgeDrafts') &&
    engineSrc16.includes('简约扁平线性插画') &&
    readSrc('src/store/useAppStore.ts').includes("layout: 'knowledge'") &&
    readSrc('src/lib/engine.ts').includes("'knowledge' | 'editorial'"),
)

// 渲染 / 导出 / 页面源码守卫
const cardViewSrc16 = readSrc('src/components/XhsCardView.tsx')
const exportSrc16 = readSrc('src/lib/xhsExport.ts')
const pageSrc16 = readSrc('src/pages/XhsStudio.tsx')
assert(
  '知识卡（渲染层）：XhsCardView 实现暖米白杂志式知识卡排版（白色圆角卡片分区、浅色标签块、浅色小贴士框、黑色大标题 + 深红重点词高亮、线性图标）',
  cardViewSrc16.includes("card.layout === 'knowledge'") &&
    cardViewSrc16.includes('暖米白') &&
    cardViewSrc16.includes('白色圆角卡片分区') &&
    cardViewSrc16.includes('浅色小贴士框') &&
    cardViewSrc16.includes('黑色大标题 + 重点词高亮') &&
    cardViewSrc16.includes('LineIcon') &&
    cardViewSrc16.includes('<svg') &&
    cardViewSrc16.includes('renderHighlighted') &&
    cardViewSrc16.includes("background: '#FFFFFF'") &&
    cardViewSrc16.includes("const kInk = pal.ink") &&
    cardViewSrc16.includes('splitLeadLabel') &&
    cardViewSrc16.includes('kClosingCard'),
)
assert(
  '知识卡（导出层）：Canvas 导出同步知识卡排版（白色圆角卡片分区、重点词高亮、线性图标、小贴士框、封面导读卡与收尾金句卡）',
  exportSrc16.includes('drawKnowledgeCard') &&
    exportSrc16.includes('drawWhiteCard') &&
    exportSrc16.includes('drawLineIcon') &&
    exportSrc16.includes('drawRichLine') &&
    exportSrc16.includes('highlightMask') &&
    exportSrc16.includes("if (card.layout === 'knowledge')") &&
    exportSrc16.includes('知识卡') &&
    exportSrc16.includes('小贴士'),
)
assert(
  '知识卡（页面）：/xhs 图集管理标明知识卡排版，并支持编辑精华模块 / 标签块 / 线性图标 / 编号 / 重点词 / 小贴士',
  pageSrc16.includes('3:4 竖版知识卡') &&
    pageSrc16.includes('米白底') &&
    pageSrc16.includes('白色圆角卡片分区') &&
    pageSrc16.includes('精华模块') &&
    pageSrc16.includes('重点词高亮') &&
    pageSrc16.includes('XHS_MODULE_ICONS') &&
    pageSrc16.includes('numbered') &&
    pageSrc16.includes('moduleLabel') &&
    pageSrc16.includes("?? 'knowledge'"),
)
assert(
  '小红书选题「一键出笔记」按选题各自独立：每张卡只看自己的任务状态，逐条排队生成各自笔记，不再共用全局 busy 转圈',
  pageSrc16.includes('topicJobs') &&
    pageSrc16.includes("topicJobs[topic.id] === 'running'") &&
    pageSrc16.includes("topicJobs[topic.id] === 'queued'") &&
    pageSrc16.includes('runTopicQueue') &&
    pageSrc16.includes('topicQueueRef') &&
    !pageSrc16.includes('{busy ? <Loader2 size={13} className="animate-spin" /> : <Wand2 size={13} />}'),
)

// 第 17 节：小红书「总图」（信息全览 3:4 · 1080×1440）
const K_OVERVIEW_CARDS_17 = planCardsFromBlocks('银行从业｜3 个要点一次讲清', '银行从业\n一次过', K_BLOCKS_16, 'knowledge')
const ovModel17 = buildOverviewModel(K_OVERVIEW_CARDS_17, '银行从业')
const ovMetrics17 = ovModel17 ? computeOverviewMetrics(ovModel17) : null
const K_STRESS_BLOCKS_17: Block[] = [
  ...K_BLOCKS_16,
  { id: 's9', type: 'heading', text: '⑤ 在职备考时间安排' },
  { id: 's10', type: 'list', items: ['早班前 20 分钟背法规高频考点', '午休刷 10 道真题并标记错题', '晚上整理错题本并回顾当天内容'] },
]
const ovStressCards17 = planCardsFromBlocks('银行从业｜3 个要点一次讲清', '银行从业\n一次过', K_STRESS_BLOCKS_17, 'knowledge')
const ovStressModel17 = buildOverviewModel(ovStressCards17, '银行从业')
const ovStressMetrics17 = ovStressModel17 ? computeOverviewMetrics(ovStressModel17) : null
assert(
  '总图（数据汇总）：自动汇总封面标题 / 深红副标题 / 浅色胶囊 + 全部模块 + 每条要点 + 收尾金句，信息不丢',
  Boolean(
    ovModel17 &&
      ovModel17.title === '银行从业 · 一次过' &&
      !ovModel17.title.includes('\n') &&
      ovModel17.subtitle.length > 0 &&
      ovModel17.meta.includes(`共 ${ovModel17.modules.length} 个知识模块`) &&
      ovModel17.modules.length >= 3 &&
      ovModel17.modules.every((m) => m.title && m.lines.length >= 1 && m.lines.length <= 4) &&
      ovModel17.modules.reduce((n, m) => n + m.lines.length, 0) ===
        K_OVERVIEW_CARDS_17.filter((c) => c.kind === 'content').reduce((n, c) => n + c.lines.filter((l) => l.trim()).length, 0) &&
      overviewPlainText(ovModel17).includes('【总图】') &&
      overviewPlainText(ovModel17).includes(ovModel17.modules[0].lines[0]) &&
      ovModel17.palette === 'crimson-cream',
  ),
)
assert(
  '总图（自适应一页全览）：3:4 字号随内容量自动缩放，5 模块压力场景会整体收小以装下全部要点',
  Boolean(
    ovMetrics17 &&
      ovStressMetrics17 &&
      ovMetrics17.scale <= 1 &&
      ovMetrics17.scale >= 0.8 &&
      ovMetrics17.bodyCqw >= 2 &&
      ovMetrics17.closingTitleCqw > 0 &&
      ovStressMetrics17.scale < ovMetrics17.scale &&
      ovStressMetrics17.bodyCqw >= 1.4,
  ),
  `scale=${ovMetrics17?.scale}/${ovStressMetrics17?.scale} body=${ovMetrics17?.bodyCqw}/${ovStressMetrics17?.bodyCqw}`,
)
assert(
  '总图（页面接入）：/xhs 图集管理内嵌总图预览（自动随卡片更新），可单独下载 PNG，且「下载全部配图 PNG」自动包含总图',
  pageSrc16.includes('XhsOverviewView') &&
    pageSrc16.includes('buildOverviewModel') &&
    pageSrc16.includes('总图 · 信息全览') &&
    pageSrc16.includes('下载总图 PNG') &&
    pageSrc16.includes('handleDownloadOverview') &&
    pageSrc16.includes('downloadOverviewPng') &&
    pageSrc16.includes('总图 + ${cards.length} 张') &&
    pageSrc16.includes('overviewOk'),
)
const overviewViewSrc17 = readSrc('src/components/XhsOverviewView.tsx')
assert(
  '总图（渲染层与导出层）：React 总图组件与 Canvas 总图导出同口径（暖米白纸面、白色圆角模块卡、浅色标签块、深红重点词、收尾金句、1080×1440）',
  overviewViewSrc17.includes('computeOverviewMetrics') &&
    overviewViewSrc17.includes('全部模块') &&
    overviewViewSrc17.includes('一页看懂全部信息') &&
    overviewViewSrc17.includes('buildOverviewModel') === false &&
    exportSrc16.includes('drawOverviewCard') &&
    exportSrc16.includes('renderOverviewCanvas') &&
    exportSrc16.includes('downloadOverviewPng') &&
    exportSrc16.includes('一页看懂全部信息') &&
    exportSrc16.includes('computeOverviewMetrics') &&
    exportSrc16.includes('buildOverviewModel') &&
    readSrc('src/lib/xhsOverview.ts').includes('overviewPlainText') &&
    buildXhsPackTextGuard17(),
)
function buildXhsPackTextGuard17(): boolean {
  return exportSrc16.includes('【总图】3:4 信息全览') && exportSrc16.includes('buildOverviewModel(cards, article.title)')
}

/* ---------- 18. 切换大模型（设置页直接切换，写入 app/.env.local 并热生效） ---------- */

const engineSrc18 = readSrc('server/engine.mjs')
const engineStatusFn18 = (() => {
  const at = engineSrc18.indexOf('function engineStatus()')
  const end = engineSrc18.indexOf('\nconst MIME', at)
  return at >= 0 && end > at ? engineSrc18.slice(at, end) : ''
})()
assert(
  '切换大模型（服务端）：提供 POST /api/engine/llm，写回 app/.env.local 并热更新 process.env，响应与状态不含 API Key',
  engineSrc18.includes("pathname === '/api/engine/llm'") &&
    engineSrc18.includes('function saveLlmConfig(body)') &&
    engineSrc18.includes('function upsertEnvLocal(updates)') &&
    engineSrc18.includes('upsertEnvLocal({ LLM_BASE_URL: baseUrl, LLM_API_KEY: nextKey, LLM_MODEL: model })') &&
    engineSrc18.includes('process.env.LLM_BASE_URL = baseUrl') &&
    engineSrc18.includes('process.env.LLM_API_KEY = nextKey') &&
    engineSrc18.includes('process.env.LLM_MODEL = model') &&
    engineStatusFn18.length > 0 &&
    !engineStatusFn18.includes('apiKey') &&
    !engineStatusFn18.includes('LLM_API_KEY') &&
    engineSrc18.includes('return { ok: true, status: engineStatus() }'),
)
assert(
  '切换大模型（校验与安全）：换接口地址必填新 Key、拒绝非本机 Origin、保留 .env.local 其余行',
  engineSrc18.includes('更换服务商 / 接口地址需要填写新的 API Key') &&
    engineSrc18.includes('仅允许本机或同源页面修改大模型配置') &&
    engineSrc18.includes('按 key 原地替换、保留其余注释与配置行') &&
    engineSrc18.includes('const idx = lines.findIndex((line) => re.test(line))') &&
    engineSrc18.includes('else lines.push(next)'),
)
assert(
  '切换大模型（前端预设与接口）：常见 OpenAI 兼容服务商可选 + matchLlmProvider 识别当前服务商 + contentEngine.setLlm',
  LLM_PROVIDERS.length === 7 &&
    ['deepseek', 'qwen', 'doubao', 'kimi', 'zhipu', 'openai', 'custom'].every((id) => LLM_PROVIDERS.some((p) => p.id === id)) &&
    matchLlmProvider('https://api.deepseek.com/v1').id === 'deepseek' &&
    matchLlmProvider('https://api.moonshot.cn/v1/').id === 'kimi' &&
    matchLlmProvider('https://my-proxy.example.com/v1').id === 'custom' &&
    matchLlmProvider('').id === 'custom' &&
    readSrc('src/lib/engine.ts').includes("setLlm(input: { baseUrl: string; apiKey?: string; model: string })") &&
    readSrc('src/lib/engine.ts').includes("post<{ ok: true; status: Omit<EngineStatus, 'available'> }>('/llm'"),
)
const llmHintSrc18 = readSrc('src/components/LlmConfigHint.tsx')
assert(
  '切换大模型（设置页表单）：服务商 chips + 模型 / 接口地址 / 密码框 Key + 保存并切换，Key 不落前端存储',
  llmHintSrc18.includes('切换大模型') &&
    llmHintSrc18.includes('保存并切换') &&
    llmHintSrc18.includes('contentEngine.setLlm(') &&
    llmHintSrc18.includes('type="password"') &&
    llmHintSrc18.includes('LLM_PROVIDERS.map') &&
    llmHintSrc18.includes('去 {activeProvider.label} 申请 Key') &&
    llmHintSrc18.includes('autoComplete="new-password"') &&
    !llmHintSrc18.includes('localStorage.setItem') &&
    !llmHintSrc18.includes('setNamespaced'),
)
assert(
  '切换大模型（状态联动）：保存后派发事件，EnginePanel 与 XhsStudio 顶部引擎 chips 自动刷新',
  readSrc('src/lib/engine.ts').includes("ENGINE_CHANGED_EVENT = 'wxops:engine-changed'") &&
    readSrc('src/components/LlmConfigHint.tsx').includes('window.dispatchEvent(new Event(ENGINE_CHANGED_EVENT))') &&
    readSrc('src/components/EnginePanel.tsx').includes('window.addEventListener(ENGINE_CHANGED_EVENT') &&
    readSrc('src/pages/XhsStudio.tsx').includes('window.addEventListener(ENGINE_CHANGED_EVENT, refreshEngine)') &&
    readSrc('src/pages/Settings.tsx').includes('setLlmMeta(next)'),
)

/* ---------- 19. 图像生成模型设置（设置页直接设置，写入 app/.env.local 并热生效；可恢复设计渲染器） ---------- */

const engineSrc19 = readSrc('server/engine.mjs')
assert(
  '图像模型（服务端）：提供 POST /api/engine/image-model，写入 / 清除 IMAGE_* 并热更新 process.env，返回脱敏状态（不含 Key）',
  engineSrc19.includes("pathname === '/api/engine/image-model'") &&
    engineSrc19.includes('function saveImageConfig(body)') &&
    engineSrc19.includes('upsertEnvLocal({ IMAGE_BASE_URL: baseUrl, IMAGE_API_KEY: nextKey, IMAGE_MODEL: model, IMAGE_SIZE: size })') &&
    engineSrc19.includes('process.env.IMAGE_BASE_URL = baseUrl') &&
    engineSrc19.includes('process.env.IMAGE_API_KEY = nextKey') &&
    engineSrc19.includes('process.env.IMAGE_MODEL = model') &&
    engineSrc19.includes('process.env.IMAGE_SIZE = size') &&
    engineSrc19.includes("removeEnvLocal(['IMAGE_BASE_URL', 'IMAGE_API_KEY', 'IMAGE_MODEL', 'IMAGE_SIZE'])") &&
    engineSrc19.includes('delete process.env.IMAGE_API_KEY') &&
    engineSrc19.includes("throw new EngineError('仅允许本机或同源页面修改图像模型配置', 403)") &&
    engineSrc19.includes("throw new EngineError('更换服务商 / 接口地址需要填写新的 API Key')"),
)
assert(
  '图像模型（状态与生图兼容）：status.image 增加脱敏 baseUrl / size 且不含 Key；gpt-image 不带 response_format，400 指向 response_format / size 时降级重试一次',
  engineStatusFn18.includes('baseUrl: imageReady() ? env.IMAGE_BASE_URL') &&
    engineStatusFn18.includes('size: imageReady() ? env.IMAGE_SIZE') &&
    !engineStatusFn18.includes('IMAGE_API_KEY') &&
    engineStatusFn18.includes('apiKey') === false &&
    engineSrc19.includes('if (/^gpt-image/i.test(env.IMAGE_MODEL)) delete payload.response_format') &&
    engineSrc19.includes('兼容降级：仅当 400 明确指向 response_format / size 时去掉对应字段重试一次') &&
    engineSrc19.includes("if ('response_format' in retry && /response_format/i.test(text))"),
)
assert(
  '图像模型（前端预设与接口）：豆包 Seedream / 智谱 CogView / OpenAI / 自定义可选 + matchImageProvider 识别 + contentEngine.setImageModel',
  IMAGE_PROVIDERS.length === 4 &&
    ['doubao', 'zhipu', 'openai', 'custom'].every((id) => IMAGE_PROVIDERS.some((p) => p.id === id)) &&
    IMAGE_PROVIDERS.every((p) => p.id === 'custom' || (p.baseUrl.startsWith('https://') && p.sizes.length > 0)) &&
    matchImageProvider('https://ark.cn-beijing.volces.com/api/v3').id === 'doubao' &&
    matchImageProvider('https://open.bigmodel.cn/api/paas/v4/').id === 'zhipu' &&
    matchImageProvider('https://api.openai.com/v1').id === 'openai' &&
    matchImageProvider('https://my-image-proxy.example.com/v1').id === 'custom' &&
    matchImageProvider('').id === 'custom' &&
    readSrc('src/lib/engine.ts').includes('setImageModel(input: { baseUrl?: string; apiKey?: string; model?: string; size?: string; clear?: boolean })') &&
    readSrc('src/lib/engine.ts').includes("post<{ ok: true; status: Omit<EngineStatus, 'available'> }>('/image-model'"),
)
const imagePanelSrc19 = readSrc('src/components/ImageModelPanel.tsx')
assert(
  '图像模型（设置页面板）：服务商 chips + 模型 / 接口地址 / 尺寸 / 密码框 Key + 保存并启用 + 恢复设计渲染器，Key 不落前端存储',
  imagePanelSrc19.includes('设置图像生成模型') &&
    imagePanelSrc19.includes('保存并启用') &&
    imagePanelSrc19.includes('恢复设计渲染器（移除图像模型）') &&
    imagePanelSrc19.includes('contentEngine.setImageModel(') &&
    imagePanelSrc19.includes("type=\"password\"") &&
    imagePanelSrc19.includes('IMAGE_PROVIDERS.map') &&
    imagePanelSrc19.includes('去 {activeProvider.label} 申请 Key') &&
    imagePanelSrc19.includes('window.dispatchEvent(new Event(ENGINE_CHANGED_EVENT))') &&
    imagePanelSrc19.includes('setImageModel({ clear: true })') &&
    !imagePanelSrc19.includes('localStorage.setItem') &&
    !imagePanelSrc19.includes('setNamespaced') &&
    readSrc('src/pages/Settings.tsx').includes('<ImageModelPanel />'),
)

/* ---------- 20. 云端部署就绪（Docker / Render Blueprint）+ 同源配置保存 ---------- */

const dockerfileSrc20 = readSrc('../Dockerfile')
const dockerignoreSrc20 = readSrc('../.dockerignore')
const renderYamlSrc20 = readSrc('../render.yaml')
const readmeSrc20 = readSrc('../README.md')
const engineSrc20 = readSrc('server/engine.mjs')
assert(
  '云端部署（Docker 镜像）：多阶段构建 dist + 仅拷贝运行所需；运行阶段零依赖 node server/serve.mjs，带健康检查',
  dockerfileSrc20.includes('FROM node:22-bookworm-slim AS builder') &&
    dockerfileSrc20.includes('RUN npm ci --no-audit --no-fund') &&
    dockerfileSrc20.includes('RUN npm run build') &&
    dockerfileSrc20.includes('COPY --from=builder /repo/app/dist ./dist') &&
    dockerfileSrc20.includes('COPY --from=builder /repo/app/public/generated ./public/generated') &&
    dockerfileSrc20.includes('COPY --from=builder /repo/app/server ./server') &&
    dockerfileSrc20.includes('ENV PORT=3000') &&
    dockerfileSrc20.includes('HEALTHCHECK') &&
    dockerfileSrc20.includes('/api/engine/health') &&
    dockerfileSrc20.includes('CMD ["node", "server/serve.mjs"]') &&
    dockerfileSrc20.includes('COPY app/package.json app/package-lock.json ./'),
)
assert(
  '云端部署（安全与产物）：.dockerignore 排除 .env* / *.local / node_modules / dist / .git；serve.mjs 监听 PORT 与 0.0.0.0 并带健康检查',
  dockerignoreSrc20.includes('**/.env*') &&
    dockerignoreSrc20.includes('**/*.local') &&
    dockerignoreSrc20.includes('**/node_modules') &&
    dockerignoreSrc20.includes('**/dist') &&
    dockerignoreSrc20.includes('.git') &&
    !dockerignoreSrc20.includes('app/package-lock.json') &&
    readSrc('server/serve.mjs').includes('process.env.PORT') &&
    readSrc('server/serve.mjs').includes("HOST = '0.0.0.0'") &&
    readSrc('server/serve.mjs').includes('/api/engine/health'),
)
assert(
  '云端部署（Render Blueprint）：Docker 运行、健康检查 /api/engine/health、免费实例、LLM 三环境变量（Key 为 sync:false 不落库）',
  renderYamlSrc20.includes('runtime: docker') &&
    renderYamlSrc20.includes('plan: free') &&
    renderYamlSrc20.includes('dockerfilePath: ./Dockerfile') &&
    renderYamlSrc20.includes('healthCheckPath: /api/engine/health') &&
    renderYamlSrc20.includes('key: LLM_BASE_URL') &&
    renderYamlSrc20.includes('key: LLM_API_KEY') &&
    renderYamlSrc20.includes('key: LLM_MODEL') &&
    renderYamlSrc20.includes('sync: false') &&
    !renderYamlSrc20.includes('sk-') &&
    renderYamlSrc20.includes('autoDeploy: true'),
)
assert(
  '云端部署（文档）：README 含云端部署章节、三种方式、环境变量、数据本地与公网无鉴权风险说明',
  readmeSrc20.includes('## 部署到云端') &&
    readmeSrc20.includes('Dockerfile') &&
    readmeSrc20.includes('render.yaml') &&
    readmeSrc20.includes('render.com/deploy?repo=') &&
    readmeSrc20.includes('LLM_API_KEY') &&
    readmeSrc20.includes('localStorage') &&
    readmeSrc20.includes('公网接口无鉴权'),
)
assert(
  '同源配置保存：大模型 / 图像模型配置接口允许本机或同源页面（云端域名）修改，拒绝外站 Origin',
  engineSrc20.includes('function isTrustedConfigOrigin(req)') &&
    engineSrc20.includes("const host = String(req.headers.host ?? '')") &&
    engineSrc20.includes('u.host === host') &&
    engineSrc20.includes("if (!isTrustedConfigOrigin(req)) throw new EngineError('仅允许本机或同源页面修改大模型配置', 403)") &&
    engineSrc20.includes("if (!isTrustedConfigOrigin(req)) throw new EngineError('仅允许本机或同源页面修改图像模型配置', 403)") &&
    !engineSrc20.includes('仅允许本机页面修改'),
)

// ===== 12. 走查优化补充（2026-12-20）：数据收敛 / 防丢稿 / 危险操作 / 素材 / 发布 / 设置 =====
useAppStore.setState({ role: 'ADMIN' })

// 12.1 批量删除文章进回收站并可整批还原
const walkA = S().createArticle({ title: '走查断言稿 A', platform: 'wechat' })!
const walkB = S().createArticle({ title: '走查断言稿 B', platform: 'xhs' })!
const walkDeleted = S().deleteArticles([walkA.id, walkB.id])
assert(
  '走查·批量删除文章：返回篇数、移出列表、回收站带文章快照',
  walkDeleted === 2 &&
    !byId(walkA.id) &&
    !byId(walkB.id) &&
    S().recycleBin.slice(0, 2).every((r) => (r.articles?.length ?? 0) === 1) &&
    (S().recycleBin[0].payload.title ?? '').includes('删除文章'),
)
const batchRecycleIds = S().recycleBin.slice(0, 2).map((r) => r.id)
S().restoreFromRecycle(batchRecycleIds)
assert('走查·回收站还原：批量删除的两篇文章恢复回列表', Boolean(byId(walkA.id) && byId(walkB.id)))

// 12.2 退回原因留痕
const rejectTarget = S().articles.find((a) => a.status === 'HUMAN_REVIEWED' || a.status === 'READY')
if (rejectTarget) {
  S().rejectArticle(rejectTarget.id, '自检退回原因：数据未标来源')
  assert(
    '走查·退回原因留痕：写入 lastReturnReason 与操作流水',
    byId(rejectTarget.id)?.lastReturnReason === '自检退回原因：数据未标来源' &&
      (S().recordLogs[0]?.title ?? '').includes('原因：自检退回原因'),
  )
} else {
  assert(
    '走查·退回原因留痕：源码守卫（rejectArticle 写入 lastReturnReason 与流水原因）',
    readSrc('src/store/useAppStore.ts').includes('lastReturnReason: trimmedReason') &&
      readSrc('src/store/useAppStore.ts').includes('原因：${trimmedReason}') &&
      readSrc('src/components/PublishSettingsPanel.tsx').includes('最近退回原因'),
  )
}
assert(
  '走查·发布页：批量排期 / 批量导出 / 退回原因展示',
  readSrc('src/pages/Publish.tsx').includes('批量排期（') &&
    readSrc('src/pages/Publish.tsx').includes('批量导出（') &&
    readSrc('src/pages/Publish.tsx').includes('最近退回原因') &&
    readSrc('src/pages/Publish.tsx').includes('schedulePublishMany'),
)

// 12.3 合规词库批量导入（去重 + 单条流水）
const walkWordsBefore = S().complianceWords.length
const walkImport1 = S().importComplianceWords([
  { word: '走查断言词', group: '广告法极限词', level: 'block' },
  { word: '走查断言词', group: '广告法极限词', level: 'block' },
  { word: '', group: '广告法极限词', level: 'warn' },
])
assert(
  '走查·词库批量导入：新增 1 条、跳过 2 条，并写入单条系统流水',
  walkImport1.added === 1 &&
    walkImport1.skipped === 2 &&
    S().complianceWords.length === walkWordsBefore + 1 &&
    (S().recordLogs[0]?.title ?? '').includes('批量导入合规词条') &&
    S().recordLogs[0]?.type === '系统',
)
const walkImport2 = S().importComplianceWords([{ word: '走查断言词', group: '广告法极限词', level: 'block' }])
assert('走查·词库批量导入：重复词条不再写入', walkImport2.added === 0 && walkImport2.skipped === 1)

// 12.4 配图本地上传（dataURL + 标签 + 尺寸记录）
const imgOk = S().addImage('data:image/png;base64,AAAA', '走查上传图', {
  tags: ['封面', '自检'],
  width: 1080,
  height: 1440,
  source: 'upload',
})
const latestImg = S().images[0]
assert(
  '走查·配图本地上传：接受 dataURL 并记录标签 / 尺寸 / 来源',
  imgOk &&
    latestImg.source === 'upload' &&
    latestImg.width === 1080 &&
    latestImg.height === 1440 &&
    (latestImg.tags ?? []).includes('封面'),
)
assert('走查·配图地址校验：拒绝非法协议地址', S().addImage('javascript:alert(1)', '非法图') === false)

// 12.5 小红书图集：设为封面 + 拖拽重排
const xhsTarget = S().articles.find((a) => (a.xhs?.cards?.length ?? 0) >= 2)
if (xhsTarget) {
  const originalIds = (xhsTarget.xhs!.cards ?? []).map((c) => c.id)
  S().setXhsCardCover(xhsTarget.id, originalIds[1])
  const coverMoved = (byId(xhsTarget.id)?.xhs?.cards ?? []).map((c) => c.id)
  assert('走查·小红书设为封面：第 2 张移到首位且顺序不乱', coverMoved[0] === originalIds[1] && coverMoved.length === originalIds.length)
  S().reorderXhsCards(xhsTarget.id, originalIds)
  const restored = (byId(xhsTarget.id)?.xhs?.cards ?? []).map((c) => c.id)
  assert('走查·小红书拖拽重排：按传入顺序恢复原排列', restored.join(',') === originalIds.join(','))
}
assert(
  '走查·小红书工坊：卡片拖拽手柄 / 设为封面 / 二次确认',
  readSrc('src/pages/XhsStudio.tsx').includes('handleDropOnCard') &&
    readSrc('src/pages/XhsStudio.tsx').includes('GripVertical') &&
    readSrc('src/pages/XhsStudio.tsx').includes('设为封面') &&
    readSrc('src/pages/XhsStudio.tsx').includes('onDrop='),
)

// 12.6 页面源码守卫：事实核查 / 编辑器 / 素材 / 设置 / 数据中心 / 首页
assert(
  '走查·事实核查：未核实论断高亮 + 来源可信度 + 正文锚点核对',
  readSrc('src/components/FactCheckPanel.tsx').includes('pendingFacts') &&
    readSrc('src/components/FactCheckPanel.tsx').includes('sourceTrust') &&
    readSrc('src/components/FactCheckPanel.tsx').includes('anchorIssues') &&
    readSrc('src/components/FactCheckPanel.tsx').includes('官方 / 权威来源'),
)
assert(
  '走查·编辑器：图片块支持本地上传与压缩校验',
  readSrc('src/components/BlockEditor.tsx').includes('readImageAsDataUrl') &&
    readSrc('src/components/BlockEditor.tsx').includes('上传图片') &&
    readSrc('src/components/BlockEditor.tsx').includes('handleBlockImage'),
)
assert(
  '走查·素材中心：本地上传 / 标签 / 引用文章 / 矩阵筛选',
  readSrc('src/pages/Materials.tsx').includes('压缩') &&
    readSrc('src/pages/Materials.tsx').includes('上传本地图片') &&
    readSrc('src/pages/Materials.tsx').includes('篇文章引用') &&
    readSrc('src/pages/Materials.tsx').includes('AssetMatrix') &&
    readSrc('src/components/AssetMatrix.tsx').includes('已禁用'),
)
assert(
  '走查·系统设置：权限矩阵 / 词库搜索 / 批量导入导出 / 连通性结果醒目',
  readSrc('src/pages/Settings.tsx').includes('PERMISSION_ROWS') &&
    readSrc('src/pages/Settings.tsx').includes('handleImportWords') &&
    readSrc('src/pages/Settings.tsx').includes('handleExportWords') &&
    readSrc('src/pages/Settings.tsx').includes('wordKeyword') &&
    readSrc('src/components/EnginePanel.tsx').includes('连通性测试'),
)
assert(
  '走查·数据中心：录入与修改历史 + 批量导入 + 互动率',
  readSrc('src/pages/DataCenter.tsx').includes('录入与修改历史') &&
    readSrc('src/pages/DataCenter.tsx').includes('批量粘贴导入') &&
    readSrc('src/pages/DataCenter.tsx').includes('互动率'),
)
assert(
  '走查·首页：统计卡下钻 / 待办阻塞原因 / 最近文章搜索筛选与批量删除',
  readSrc('src/pages/Dashboard.tsx').includes('blockerOf') &&
    readSrc('src/pages/Dashboard.tsx').includes('deleteArticles') &&
    readSrc('src/pages/Dashboard.tsx').includes('批量删除（') &&
    readSrc('src/pages/Dashboard.tsx').includes('recentSelected'),
)

const failed = results.filter((r) => r.startsWith('FAIL'))
console.log(results.join('\n'))
console.log(`==== 合计 ${results.length} 项，通过 ${results.length - failed.length} 项，失败 ${failed.length} 项 ====`)
if (failed.length > 0) {
  console.log(failed.join('\n'))
  process.exit(1)
}
