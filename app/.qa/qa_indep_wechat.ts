/**
 * QA 独立复验（5174）：公众号写稿「大模型自由行文」——不引用工程师 selfcheck 断言，
 * 自建用例覆盖 A1 提示词/无模板、A2 解析、A3 重试、A4 红线分级、A5 规则走不通（HTTP）、A6 质量门禁。
 * 仅本文件在 .qa/，不修改任何 src/**、server/**、scripts/**。
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createServer, type Server } from 'node:http'
import { handleEngineRequest, __test__ as E } from '../server/engine.mjs'
import {
  evaluate,
  checkWordCount,
  checkStructure,
  checkAnchorCoverage,
  checkCompliance,
} from '../src/lib/quality'
import { QUALITY_THRESHOLD } from '../src/lib/config'
import { canBeReady } from '../src/lib/guards'
import { useAppStore } from '../src/store/useAppStore'

// 强制「未配置大模型」：清掉可能继承的 LLM 环境变量（仅本测试进程）
delete process.env.LLM_BASE_URL
delete process.env.LLM_API_KEY
delete process.env.LLM_MODEL

let pass = 0
let fail = 0
const failures: string[] = []
function check(name: string, ok: boolean, evidence = ''): void {
  if (ok) {
    pass += 1
    console.log(`PASS | ${name}${evidence ? ' | ' + evidence : ''}`)
  } else {
    fail += 1
    failures.push(`${name}${evidence ? ' | ' + evidence : ''}`)
    console.log(`FAIL | ${name}${evidence ? ' | ' + evidence : ''}`)
  }
}

const engineSrc = readFileSync(resolve('server/engine.mjs'), 'utf8')
const prompt = String(E.buildWechatSystemPrompt())

/* ================= A1 提示词 / 无模板 ================= */
const forbiddenTokens = [
  'buildRuleArticle',
  '整合成 3 个问题',
  '一、最近发生了什么',
  '三、下一步怎么做',
  '已用规则合成',
  '1200-1800',
  '3 个左右小标题',
  'blocks 为结构化内容块数组',
]
const hitTokens = forbiddenTokens.filter((t) => engineSrc.includes(t))
check('A1 源码已彻底移除规则模板与固定结构要求（无命中）', hitTokens.length === 0, `hits=${hitTokens.join(',') || 'none'}`)

const promptAbsent = ['1200', '1800', '3 个左右小标题', 'blocks 为结构化', '固定结构', '三段式'].filter((t) => prompt.includes(t))
check('A1 提示词不含字数上下限 / 固定结构要求', promptAbsent.length === 0, `absent_hits=${promptAbsent.join(',') || 'none'}`)

check(
  'A1 提示词包含自由度声明与输出契约（不限定结构/不限制字数/JSON 三键/只输出 JSON/锚点/禁编造/禁词）',
  prompt.includes('不限定结构') &&
    prompt.includes('不限制字数') &&
    prompt.includes('只输出 JSON') &&
    prompt.includes('"title"') &&
    prompt.includes('"content"') &&
    prompt.includes('"facts"') &&
    prompt.includes('[src:n]') &&
    prompt.includes('绝不编造') &&
    prompt.includes('保本') &&
    prompt.includes('稳赚') &&
    prompt.includes('100%'),
  `len=${prompt.length}`,
)

check(
  'A1 __test__ 导出完整且无悬空引用（无 undefined / 无 buildRuleArticle）',
  Object.entries(E).every(([, v]) => v !== undefined) && !('buildRuleArticle' in E) && typeof E.default === 'undefined',
  `keys=${Object.keys(E).length}`,
)

check(
  'A1 公众号分支无规则稿兜底：!llmReady 与异常分支均 ok:false + engine:none + 不会生成模板稿',
  /if \(!llmReady\(\)\) \{\s*return \{\s*ok: false,\s*engine: 'none'/.test(engineSrc) &&
    engineSrc.includes("error: `大模型写稿失败：${err?.message ?? '未知错误'}（不会生成模板稿）`") &&
    /if \(!llmReady\(\)\) \{\s*return \{ ok: true, engine: 'rule'[^}]*buildRuleXhsArticle/.test(engineSrc),
)

/* ================= A2 parseArticleContent ================= */
type B = { type: string; text?: string; items?: string[] }
const parse = (c: string): B[] => E.parseArticleContent(c) as B[]

const mixed = [
  '## 先看结论',
  '政策原文写得很清楚 [src:1]。',
  '下面三件事值得关注。',
  '- 报名条件 [src:1]',
  '* 考试科目 [src:1]',
  '· 备考节奏',
  '1. 先做大纲',
  '2. 再做真题',
  '> 引用一句提醒',
  '### 再补一句',
  '收尾段落 [src:1]。',
].join('\n')
const mixedBlocks = parse(mixed)
const typeCount = (arr: B[], t: string) => arr.filter((b) => b.type === t).length
check(
  'A2 无空行混合稿：≥6 块且类型正确（heading=2 / paragraph≥2 / list=2 / quote=1）',
  mixedBlocks.length >= 6 &&
    typeCount(mixedBlocks, 'heading') === 2 &&
    typeCount(mixedBlocks, 'paragraph') >= 2 &&
    typeCount(mixedBlocks, 'list') === 2 &&
    typeCount(mixedBlocks, 'quote') === 1,
  `blocks=${mixedBlocks.map((b) => b.type).join(',')}`,
)
const allItems = mixedBlocks.filter((b) => b.type === 'list').flatMap((b) => b.items ?? [])
check(
  'A2 无空行混合稿：列表项 3+2 且已去前缀（`- `/`* `/`· `/`1. `）',
  allItems.length === 5 &&
    allItems.join('|') === '报名条件 [src:1]|考试科目 [src:1]|备考节奏|先做大纲|再做真题',
  JSON.stringify(allItems),
)
check(
  'A2 无空行混合稿：标题去前缀 / 引用去前缀',
  mixedBlocks.filter((b) => b.type === 'heading').map((b) => b.text).join('|') === '先看结论|再补一句' &&
    mixedBlocks.filter((b) => b.type === 'quote')[0]?.text === '引用一句提醒',
)

const single = '第一句不带空行\n第二句继续\n第三句收尾'
const singleBlocks = parse(single)
const nonWs = (s: string) => s.replace(/\s+/g, '')
check(
  'A2 纯单换行（无空行）不丢字：全部行保留在正文块内',
  singleBlocks.length === 1 &&
    nonWs(singleBlocks[0].text ?? '') === nonWs(single) &&
    single.split('\n').every((line) => (singleBlocks[0].text ?? '').includes(line)),
  `blocks=${singleBlocks.length} text=${JSON.stringify(singleBlocks[0]?.text)}`,
)

const decimal = parse('把利率按 1.5 倍折算，2、3 个要点也别误判。')
check(
  'A2 小数 / 顿号编号不误判为列表',
  decimal.length === 1 && decimal[0].type === 'paragraph' && (decimal[0].text ?? '').includes('1.5'),
  JSON.stringify(decimal.map((b) => `${b.type}:${b.text ?? ''}`)),
)

const longPara = Array.from({ length: 300 }, (_, i) => `第 ${i + 1} 段正文 [src:1]。`).join('\n\n')
const longBlocks = parse(longPara)
check('A2 长稿不截断：300 段 → 300 块，末块内容完整', longBlocks.length === 300 && (longBlocks[299].text ?? '').includes('第 300 段'), `blocks=${longBlocks.length}`)

const longList = ['要点如下：', ...Array.from({ length: 120 }, (_, i) => `- 条目 ${i + 1}`)].join('\n')
const listBlocks = parse(longList)
const listItems = listBlocks.filter((b) => b.type === 'list').flatMap((b) => b.items ?? [])
check('A2 长列表不截断：120 条全部保留', listItems.length === 120, `items=${listItems.length}`)

/* ================= A3 重试语义 ================= */
const draftSrc = [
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
const parseErr = () => new Error('大模型返回内容不是合法 JSON')
const okOut = { title: '银行从业资格考试报名安排', content: '考试设两个科目 [src:1]。', facts: [{ claim: '考试设两个科目', sourceIndex: 1 }] }

async function draftAsk(ask: (n: number) => Promise<unknown>) {
  let calls = 0
  let error: Error | null = null
  let result: any = null
  try {
    result = await E.draftWechatArticle({ topic: draftTopic, src: draftSrc, ask: async () => ask(++calls) })
  } catch (e) {
    error = e as Error
  }
  return { calls, error, result }
}

const t1 = await draftAsk(async (n) => {
  if (n === 1) throw parseErr()
  return okOut
})
check(
  'A3 首非 JSON → 重试成功：calls=2 且 blocks/facts 完整',
  t1.calls === 2 && !t1.error && (t1.result?.blocks?.length ?? 0) >= 1 && t1.result?.facts?.[0]?.anchor === '[src:1]',
  `calls=${t1.calls} blocks=${t1.result?.blocks?.length}`,
)

const t2 = await draftAsk(async () => {
  throw parseErr()
})
check(
  'A3 两次非 JSON → 抛错且 calls=2（不做第三次）',
  t2.calls === 2 && !!t2.error && /不是合法 JSON/.test(t2.error.message) && /已重试 1 次/.test(t2.error.message),
  `calls=${t2.calls} err=${t2.error?.message}`,
)

const t3 = await draftAsk(async () => okOut)
check('A3 首合法 → calls=1（不重试）', t3.calls === 1 && !t3.error, `calls=${t3.calls}`)

const t4 = await draftAsk(async () => ({ title: '短稿', content: '短稿一句话 [src:1]' }))
check(
  'A3 短稿 / 单块不触发重试（calls=1，块数=1）',
  t4.calls === 1 && !t4.error && t4.result?.blocks?.length === 1,
  `calls=${t4.calls} blocks=${t4.result?.blocks?.length}`,
)

const t5 = await draftAsk(async () => ({}))
check(
  'A3 两次输出均无有效正文 → 抛错 calls=2（含「已重试 1 次」）',
  t5.calls === 2 && !!t5.error && /已重试 1 次/.test(t5.error.message),
  `calls=${t5.calls} err=${t5.error?.message}`,
)

const t6 = await draftAsk(async () => {
  throw new Error('network boom')
})
check('A3 非「无法解析」异常 → 不重试直接抛（calls=1）', t6.calls === 1 && t6.error?.message === 'network boom', `calls=${t6.calls} err=${t6.error?.message}`)

/* ================= A4 红线分级 ================= */
const HARD19 = ['保本', '保息', '稳赚', '零风险', '高收益', '无风险', '100%', '加微信', '私信领资料', '扫码加群', '免费领取', '包过', '保过', '内部渠道', '保底', '稳过', '必过', '躺赚', '暴富']
const SOFT15 = ['第一', '顶级', '绝对', '唯一', '最佳', '最强', '最低价', '最便宜', '史上最', '国家级', '官方指定', '速成', '限时免费', '点击领取', '扫码']
const missHard = HARD19.filter((w) => !(E.findHardBanned(`正文${w}结束`) as string[]).includes(w))
const missSoft = SOFT15.filter((w) => !(E.findSoftAdWords(`正文${w}结束`) as string[]).includes(w))
check('A4 硬红线 19 词全部命中', missHard.length === 0, `miss=${missHard.join(',') || 'none'}`)
check('A4 广告法提示词 15 词全部命中且不算硬红线', missSoft.length === 0 && SOFT15.every((w) => (E.findHardBanned(`正文${w}结束`) as string[]).length === 0), `miss=${missSoft.join(',') || 'none'}`)
check(
  'A4 全角 / 零宽折叠：１００％ → 100% 硬红线；保\\u200b本 → 保本',
  (E.findHardBanned('收益１００％') as string[]).includes('100%') && (E.findHardBanned('保\u200b本') as string[]).includes('保本'),
  `hw=${JSON.stringify(E.findHardBanned('收益１００％'))}`,
)
check(
  'A4 硬 + 软同现：硬词表与软词表各自识别（硬优先由写稿抛出体现）',
  (E.findHardBanned('唯一稳赚') as string[]).join(',') === '稳赚' && (E.findSoftAdWords('唯一稳赚') as string[]).join(',') === '唯一',
)

const hardInBody = await draftAsk(async () => ({ title: '正常标题', content: '这个路子稳赚不赔 [src:1]' }))
check(
  'A4 硬红线命中正文 → 整篇丢弃（calls=1，错误含「合规红线词：稳赚」）',
  hardInBody.calls === 1 && !!hardInBody.error && /合规红线词：稳赚/.test(hardInBody.error.message),
  `calls=${hardInBody.calls} err=${hardInBody.error?.message}`,
)

const hardFullWidth = await draftAsk(async () => ({ title: '正常标题', content: '收益１００％ [src:1]' }))
check(
  'A4 全角 １００％ 硬红线 → 整篇丢弃且错误归一化为 100%',
  hardFullWidth.calls === 1 && !!hardFullWidth.error && /合规红线词：100%/.test(hardFullWidth.error.message),
  `err=${hardFullWidth.error?.message}`,
)

const hardInTitle = await draftAsk(async () => ({ title: '稳赚攻略来了', content: '正常正文 [src:1]' }))
check('A4 硬红线仅在标题 → 同样整篇丢弃', hardInTitle.calls === 1 && !!hardInTitle.error && /稳赚/.test(hardInTitle.error.message), `err=${hardInTitle.error?.message}`)

const softOnly = await draftAsk(async () => ({ title: '正常标题', content: '这是第一步 [src:1]。唯一要注意的是时间。' }))
check(
  'A4 软词仅 warning 不丢稿：ok、calls=1、warning 含「广告法提示词」并列出命中词',
  softOnly.calls === 1 && !softOnly.error && /广告法提示词/.test(String(softOnly.result?.warning ?? '')) && /第一/.test(String(softOnly.result?.warning ?? '')) && /唯一/.test(String(softOnly.result?.warning ?? '')),
  `warning=${softOnly.result?.warning}`,
)

const hardAndSoft = await draftAsk(async () => ({ title: '第一步就稳赚', content: '唯一选择就是稳赚 [src:1]' }))
check(
  'A4 硬 + 软同现 → 硬优先：抛硬红线错误且不含「广告法」轻判',
  hardAndSoft.calls === 1 && !!hardAndSoft.error && /合规红线词：稳赚/.test(hardAndSoft.error.message) && !/广告法/.test(hardAndSoft.error.message),
  `err=${hardAndSoft.error?.message}`,
)

/* ================= A5 规则走不通（HTTP，随机端口） ================= */
async function withServer<T>(fn: (base: string) => Promise<T>): Promise<T> {
  const srv: Server = createServer((req, res) => {
    Promise.resolve(handleEngineRequest(req, res)).catch((err) => {
      res.statusCode = 500
      res.end(String(err))
    })
  })
  await new Promise<void>((r) => srv.listen(0, '127.0.0.1', r))
  const addr = srv.address()
  const port = typeof addr === 'object' && addr ? addr.port : 0
  try {
    return await fn(`http://127.0.0.1:${port}`)
  } finally {
    await new Promise<void>((r) => srv.close(() => r()))
  }
}

const httpSources = [
  {
    title: '银行业专业人员职业资格考试介绍',
    url: 'https://www.china-cba.net/',
    site: '中国银行业协会',
    snippet: '银行业专业人员职业资格考试设两个科目',
    date: '2026-01-05',
  },
]
await withServer(async (base) => {
  const post = async (path: string, body: unknown) => {
    const res = await fetch(`${base}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    return { status: res.status, json: (await res.json()) as any }
  }
  const wechat = await post('/api/engine/article', { topic: { title: '银行从业资格考试报名安排' }, platform: 'wechat', sources: httpSources })
  check(
    'A5 未配置大模型：POST /api/engine/article（wechat）→ 200 + ok:false + engine:none + 含「不会生成模板稿」+ 无 article',
    wechat.status === 200 &&
      wechat.json?.ok === false &&
      wechat.json?.engine === 'none' &&
      /不会生成模板稿/.test(String(wechat.json?.error ?? '')) &&
      wechat.json?.article === undefined,
    `ok=${wechat.json?.ok} engine=${wechat.json?.engine} err=${wechat.json?.error}`,
  )
  check(
    'A5 未配置大模型：错误文案提示先配置（未配置大模型…不会生成模板稿），不返回任何 blocks/title 模板稿',
    /未配置大模型/.test(String(wechat.json?.error ?? '')) && !Array.isArray(wechat.json?.blocks) && wechat.json?.title === undefined,
  )

  const status = await fetch(`${base}/api/engine/status`).then((r) => r.json() as Promise<any>)
  check(
    'A5 /status：llm.configured=false 且 note 声明公众号写稿报错不生成模板稿',
    status?.llm?.configured === false && /不会生成模板稿/.test(String(status?.llm?.note ?? '')),
    `configured=${status?.llm?.configured}`,
  )

  const xhs = await post('/api/engine/article', { topic: { title: '银行从业考试三科怎么安排' }, platform: 'xhs', sources: httpSources })
  check(
    'A5 xhs 分支保持不变：未配置大模型仍走规则兜底（ok:true / engine:rule / 有 blocks 与 xhs）',
    xhs.status === 200 && xhs.json?.ok === true && xhs.json?.engine === 'rule' && Array.isArray(xhs.json?.article?.blocks) && !!xhs.json?.article?.xhs,
    `ok=${xhs.json?.ok} engine=${xhs.json?.engine}`,
  )
})

/* ================= A6 质量门禁 ================= */
const S = useAppStore.getState() as any
const words = S.complianceWords
const rules = S.platformRules
const qSources = [{ title: '银行业专业人员职业资格考试介绍', url: 'https://www.china-cba.net/', site: '中国银行业协会' }]
const nowIso = '2026-12-20T12:00:00.000Z'
const baseArticle: any = {
  id: 'qa_indep_1',
  title: '银行从业资格考试报名安排',
  platform: 'wechat',
  blocks: [{ id: 'b1', type: 'paragraph', text: '考试设两个科目 [src:1]。' }],
  styleId: 'business-classic',
  status: 'DRAFT',
  facts: [
    {
      id: 'f1',
      claim: '考试设两个科目',
      sourceName: '中国银行业协会',
      sourceUrl: 'https://www.china-cba.net/',
      status: 'verified',
      anchor: '[src:1]',
    },
  ],
  returnCount: 0,
  aiLabel: true,
  generation: { engine: 'llm', generatedAt: nowIso, searchProvider: 'bing', sources: qSources },
  createdAt: nowIso,
  updatedAt: nowIso,
}

check(
  'A6 阈值配置：wordCountMin=1 / wordCountMax=0 / h2Min=0 / anchorCoverageMin=0.9 / sourceMin=1',
  QUALITY_THRESHOLD.wordCountMin === 1 &&
    QUALITY_THRESHOLD.wordCountMax === 0 &&
    QUALITY_THRESHOLD.h2Min === 0 &&
    QUALITY_THRESHOLD.anchorCoverageMin === 0.9 &&
    QUALITY_THRESHOLD.sourceMin === 1,
  JSON.stringify(QUALITY_THRESHOLD),
)

const shortReport = evaluate(baseArticle, qSources, { words })
check(
  'A6 短稿 + 无小标题 + 锚点合规来源齐全 → 四口径全部通过、failures 为空',
  shortReport.passed === true && shortReport.failures.length === 0 && checkWordCount(baseArticle).ok === true && checkStructure(baseArticle).ok === true,
  `failures=${shortReport.failures.join(' / ') || 'none'}`,
)
check(
  'A6 failures 不含字数 / 小标题 / 结构要求；口径 3/4 展示为「不设字数上下限 / 行文结构自由」',
  !shortReport.failures.some((f) => /字数|小标题|结构/.test(f)) &&
    /不设字数上下限/.test(checkWordCount(baseArticle).detail) &&
    /行文结构自由/.test(checkStructure(baseArticle).detail) &&
    /真实来源 1 条/.test(checkStructure(baseArticle).detail),
  `${checkWordCount(baseArticle).detail} || ${checkStructure(baseArticle).detail}`,
)

const noAnchor: any = { ...baseArticle, blocks: [{ id: 'b1', type: 'paragraph', text: '考试设两个科目。' }] }
const noAnchorReport = evaluate(noAnchor, qSources, { words })
check(
  'A6 缺锚点仍阻断：锚点口径不达标且 failures 含「事实锚点覆盖率」',
  checkAnchorCoverage(noAnchor, qSources).ok === false && noAnchorReport.passed === false && noAnchorReport.failures.some((f) => /事实锚点覆盖率/.test(f)),
  `failures=${noAnchorReport.failures.join(' / ')}`,
)

const risky: any = { ...baseArticle, blocks: [...baseArticle.blocks, { id: 'b2', type: 'paragraph', text: '这个产品稳赚不赔。' }] }
const riskyReport = evaluate(risky, qSources, { words })
check(
  'A6 合规命中仍阻断：合规口径不达标且 failures 含「合规零命中」',
  checkCompliance(risky, words).ok === false && riskyReport.passed === false && riskyReport.failures.some((f) => /合规零命中/.test(f)),
  `failures=${riskyReport.failures.join(' / ')}`,
)

const noSource: any = {
  ...baseArticle,
  facts: [{ ...baseArticle.facts[0], sourceUrl: '' }],
  generation: { ...baseArticle.generation, sources: [] },
}
const noSourceReport = evaluate(noSource, [], { words })
check(
  'A6 无真实 sourceUrl 仍阻断：口径 4 不达标（缺少真实来源）且 failures 含「真实来源」',
  checkStructure(noSource).ok === false &&
    /缺少真实来源/.test(checkStructure(noSource).detail) &&
    noSourceReport.passed === false &&
    noSourceReport.failures.some((f) => /真实来源/.test(f)),
  `detail=${checkStructure(noSource).detail}`,
)

// 锚点覆盖率 90% 边界：9/10 通过，8/10 不通过
function anchorArticle(coveredCount: number): any {
  const facts = Array.from({ length: 10 }, (_, i) => ({
    id: `f${i + 1}`,
    claim: `论断 ${i + 1}`,
    sourceName: '中国银行业协会',
    sourceUrl: 'https://www.china-cba.net/',
    status: 'verified',
    anchor: `[src:${i + 1}]`,
  }))
  const text = Array.from({ length: coveredCount }, (_, i) => `论断 ${i + 1} [src:${i + 1}]。`).join('\n')
  return {
    ...baseArticle,
    blocks: [{ id: 'b1', type: 'paragraph', text }],
    facts,
    generation: { ...baseArticle.generation, sources: qSources },
  }
}
const cov90 = checkAnchorCoverage(anchorArticle(9), qSources)
const cov80 = checkAnchorCoverage(anchorArticle(8), qSources)
check(
  'A6 锚点覆盖率阈值 ≥90% 精确：9/10 通过、8/10 不通过',
  cov90.ok === true && cov80.ok === false && /9\/10=90%/.test(cov90.detail) && /8\/10=80%/.test(cov80.detail),
  `${cov90.detail} || ${cov80.detail}`,
)

// canBeReady 实时复算：缓存报告 passed:true 也不能放行已改坏的正文
const stalePassedReport = evaluate(baseArticle, qSources, { words })
const brokenWithStale: any = {
  ...noAnchor,
  qualityReport: { ...stalePassedReport, passed: true },
}
const gateGood = canBeReady(baseArticle, words, rules)
const gateBroken = canBeReady(brokenWithStale, words, rules)
check(
  'A6 canBeReady：合格短稿不含质量门禁原因；正文缺锚点（即使挂 passed:true 缓存报告）仍列「质量门禁未通过」',
  !gateGood.reasons.some((r: string) => r.includes('质量门禁')) &&
    gateBroken.ok === false &&
    gateBroken.reasons.some((r: string) => r.includes('质量门禁未通过')),
  `good=[${gateGood.reasons.join(' / ')}] broken=[${gateBroken.reasons.join(' / ')}]`,
)

// 人工确认留痕绑定指纹：改正文后失效
const overrideNow = { at: nowIso, operator: '管理员', note: '人工逐项核对通过', fingerprint: evaluate(noAnchor, qSources, { words }).fingerprint }
const waived = canBeReady({ ...noAnchor, qualityOverride: overrideNow } as any, words, rules)
const waivedStale = canBeReady(
  { ...noAnchor, qualityOverride: overrideNow, blocks: [{ id: 'bx', type: 'paragraph', text: '又改了一段无锚点正文。' }] } as any,
  words,
  rules,
)
check(
  'A6 人工确认留痕：指纹有效可豁免质量门禁；正文改动后留痕失效仍阻断',
  waived.ok === true && (waived.waived ?? []).some((w: string) => w.includes('人工确认豁免')) && waivedStale.ok === false && waivedStale.reasons.some((r: string) => r.includes('质量门禁未通过')),
  `waived=[${(waived.reasons ?? []).join(' / ')}|${(waived.waived ?? []).join(' / ')}] stale=[${waivedStale.reasons.join(' / ')}]`,
)

console.log(`==== 合计 ${pass + fail} 项，通过 ${pass} 项，失败 ${fail} 项 ====`)
if (failures.length) console.log(`失败项：\n- ${failures.join('\n- ')}`)
process.exit(fail ? 1 : 0)
