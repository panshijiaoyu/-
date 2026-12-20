/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * QA 独立复验：智能选题「按方向分组（5 方向 × 3 条 + 菜单切换）」。
 *
 * 原则：
 *  - 不引用 scripts/selfcheck.ts 的任何断言结论，用例全部自建；
 *  - 只读 src/** 与 server/**，不修改产品源码；
 *  - fetch 桩 / 标题夹具 / 池夹具全部独立构造；不依赖 selfcheck 的 DIRECTION_STUB_TITLES；
 *  - 存储走 lib/storage 的真实内存适配器（node 无 window → memory adapter），断言落盘内容而非只断言内存。
 *
 * 运行：node .qa/build_qa_indep_directions.mjs && node .tmp-check/qa_indep_directions.mjs
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { useAppStore } from '../src/store/useAppStore'
import Topics from '../src/pages/Topics'
import {
  DEFAULT_DIRECTION_KEY,
  DIRECTION_KEYS,
  TOPIC_DIRECTIONS,
  directionLabel,
  isDirectionKey,
} from '../src/lib/topicDirections'
import {
  ensureDirection,
  hasTodayDirectionPool,
  readDirectionPool,
  readDirectionPools,
  writeDirectionPool,
} from '../src/lib/directionTopics'
import {
  NAMESPACES,
  getNamespaced,
  getStorageAdapter,
  namespaceDefaults,
  namespaceKeyList,
  readRawState,
  removeNamespaced,
  setNamespaced,
} from '../src/lib/storage'
import { TOPIC_FOCUS_ROTATION } from '../src/lib/config'
import { dayOffset, today } from '../src/lib/formatDate'
import { __test__ as engineTest } from '../server/engine.mjs'
import type { DirectionTopicPool, Topic } from '../src/types'

/* ============================================================
 * 断言框架
 * ============================================================ */
let pass = 0
let fail = 0
const failures: string[] = []
function check(name: string, ok: boolean, ev = ''): void {
  if (ok) {
    pass += 1
    console.log(`PASS | ${name}${ev ? ' | ' + ev : ''}`)
  } else {
    fail += 1
    failures.push(`${name}${ev ? ' | ' + ev : ''}`)
    console.log(`FAIL | ${name}${ev ? ' | ' + ev : ''}`)
  }
}
const S = () => useAppStore.getState()

/* ============================================================
 * 独立 fetch 桩（只拦 /api/engine/*，记录请求体）
 * ============================================================ */
const origFetch = globalThis.fetch
interface Reply {
  json?: unknown
  status?: number
  networkError?: boolean
}
interface Call {
  url: string
  body: Record<string, any>
}
function stubEngine(handler: (body: Record<string, any>) => Reply): Call[] {
  const calls: Call[] = []
  globalThis.fetch = (async (input: any, init?: any) => {
    const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, any>) : {}
    calls.push({ url: String(input), body })
    const r = handler(body)
    if (r.networkError) throw new TypeError('qa-stub: fetch failed')
    return new Response(JSON.stringify(r.json ?? { ok: true }), {
      status: r.status ?? 200,
      headers: { 'content-type': 'application/json' },
    })
  }) as unknown as typeof fetch
  return calls
}
function unstub(): void {
  globalThis.fetch = origFetch
}
/** 可挂起的 fetch 桩（用于「生成进行中切 tab」的排队用例）：handler 可返回 Promise */
function stubEngineAsync(handler: (body: Record<string, any>) => Reply | Promise<Reply>): Call[] {
  const calls: Call[] = []
  globalThis.fetch = (async (input: any, init?: any) => {
    const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, any>) : {}
    calls.push({ url: String(input), body })
    const r = await handler(body)
    if (r.networkError) throw new TypeError('qa-stub: fetch failed')
    return new Response(JSON.stringify(r.json ?? { ok: true }), {
      status: r.status ?? 200,
      headers: { 'content-type': 'application/json' },
    })
  }) as unknown as typeof fetch
  return calls
}
const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 0))
async function waitUntil(cond: () => boolean, timeoutMs = 4000): Promise<boolean> {
  const t0 = Date.now()
  while (Date.now() - t0 < timeoutMs) {
    if (cond()) return true
    await new Promise((r) => setTimeout(r, 5))
  }
  return cond()
}

/* ============================================================
 * 独立夹具：5 个方向各 3 条互不相似的中文标题（Dice 相似度远低于 0.8）
 * ============================================================ */
const T: Record<string, string[]> = {
  news: ['监管窗口指导落地：银行代销费率调整要点全拆解', '六大行同步下调存款挂牌利率对储户的影响', '理财子公司净值化整改新规逐条说明'],
  daily: ['柜台交接班那半小时：一线柜员真实流程实录', '客户经理跑商圈的一天：从晨会到夕会', '大堂高峰时段的投诉处理现场复盘'],
  cert: ['银行从业资格上半年报名入口与时间安排', '基金从业预约式考试科目搭配建议', 'AFP认证培训费用与考试流程清单'],
  growth: ['支行主管竞聘述职材料准备要点', '柜员转岗客户经理的能力缺口自测', '网点副职晋升路径的三个关键节点'],
  campus: ['国有大行秋季校园招聘公告与报名截止提醒', '银行校招网申简历关键词填写规范', '校招笔试行测题型分布与时间分配'],
}
/** 换一批用的第二批标题（与第一批不相似） */
const T2: Record<string, string[]> = {
  cert: ['银行业专业人员职业资格考试机考须知', '证券从业专场考试报名与缴费提醒', '中级经济师金融专业备考节奏安排'],
  news: ['跨境理财通额度调整对湾区客户的影响', '商业银行资本管理办法落地过渡期安排', '支付机构备付金存管新规解读'],
}

function labelOf(direction: string): string {
  return TOPIC_DIRECTIONS.find((d) => d.key === direction)?.label ?? direction
}

/** 构造 /api/engine/topics 的方向化响应 */
function dirReply(direction: string, titles?: string[]): Reply {
  const label = labelOf(direction)
  const list = titles ?? T[direction] ?? []
  return {
    json: {
      ok: true,
      engine: 'rule',
      provider: 'bing',
      queries: [`${label} 检索式`],
      failures: [],
      tookMs: 9,
      direction,
      topics: list.map((title, i) => ({
        title,
        angle: `切入角度：${direction}-${i + 1}`,
        category: label,
        direction,
        platformFit: ['wechat', 'xhs'],
        score: 91 - i,
        reasons: ['来源与时效：公开信息', '适配读者：银行人', '平台适配：双端'],
        sourceLabel: '联网检索 · QA 桩源',
        sourceUrl: `https://qa-stub.example/${direction}/${i + 1}`,
        basisTitle: `依据：${direction}-${i + 1}`,
        snippet: `摘要：${direction}-${i + 1}`,
        engine: 'rule',
      })),
    },
  }
}

/** 旧链路（不传 direction）的 /api/engine/topics 响应 */
function legacyReply(titles: string[]): Reply {
  return {
    json: {
      ok: true,
      engine: 'rule',
      provider: 'bing',
      queries: ['旧链路'],
      failures: [],
      tookMs: 8,
      topics: titles.map((title, i) => ({
        title,
        angle: `旧链路角度 ${i + 1}`,
        category: '考证规划',
        platformFit: ['wechat', 'xhs'],
        score: 86 - i,
        reasons: ['旧链路理由一', '旧链路理由二'],
        sourceLabel: '联网检索 · QA 旧桩源',
        sourceUrl: `https://qa-legacy.example/${i}`,
        basisTitle: `旧依据 ${i}`,
        snippet: '旧摘要',
        engine: 'rule',
      })),
    },
  }
}

/* ============================================================
 * 状态复位
 * ============================================================ */
function hardReset(): void {
  useAppStore.setState({ role: 'ADMIN', busy: null })
  S().resetAllData()
  useAppStore.setState({ role: 'ADMIN', busy: null, toast: null })
}
const ids = (arr: Array<{ topicId: string }> | undefined): string => (arr ?? []).map((i) => i.topicId).join(',')
const titlesOfPool = (key: string): string =>
  (readDirectionPools()[key]?.items ?? []).map((i) => i.title).join(' / ')

/* 源码文本（只读） */
const readSrc = (p: string): string => readFileSync(resolve(process.cwd(), p), 'utf8')

/* ============================================================
 * 1. 契约：5 方向 key/label/helper + 与引擎源码一致
 * ============================================================ */
console.log('\n===== 1. 方向契约（前后端 key/label） =====')
{
  const keys = TOPIC_DIRECTIONS.map((d) => d.key)
  const labels = TOPIC_DIRECTIONS.map((d) => d.label)
  check('契约：TOPIC_DIRECTIONS 恰为 5 项，key 顺序 news,daily,cert,growth,campus', keys.join(',') === 'news,daily,cert,growth,campus', keys.join(','))
  check(
    '契约：5 个 label 与用户原话方向一致（银行资讯/银行人职场日常/银行考证/银行职场提升/银行校招求职）',
    labels.join('|') === '银行资讯|银行人职场日常|银行考证|银行职场提升|银行校招求职',
    labels.join('|'),
  )
  check(
    '契约：key 与 label 均唯一，desc 均非空',
    new Set(keys).size === 5 && new Set(labels).size === 5 && TOPIC_DIRECTIONS.every((d) => d.desc.trim().length >= 4),
    TOPIC_DIRECTIONS.map((d) => `${d.key}:${d.desc.length}`).join(' '),
  )
  check(
    '契约：DEFAULT_DIRECTION_KEY=news，DIRECTION_KEYS 与 TOPIC_DIRECTIONS 同序等长',
    DEFAULT_DIRECTION_KEY === 'news' && DIRECTION_KEYS.length === 5 && DIRECTION_KEYS.join(',') === keys.join(','),
    DIRECTION_KEYS.join(','),
  )
  check(
    '契约：isDirectionKey 对 5 个 key 为真，对未知/空/大小写变体为假',
    keys.every((k) => isDirectionKey(k)) && !isDirectionKey('unknown') && !isDirectionKey('') && !isDirectionKey('NEWS') && !isDirectionKey('news '),
    keys.map((k) => `${k}:${isDirectionKey(k)}`).join(' '),
  )
  check(
    '契约：directionLabel 命中 5 个 key；未知 key 原样返回；空值返回空串',
    keys.every((k) => directionLabel(k) === labelOf(k)) &&
      directionLabel('__nope__') === '__nope__' &&
      directionLabel('') === '' &&
      directionLabel(undefined) === '',
    `campus=${directionLabel('campus')} bogus=${directionLabel('__nope__')}`,
  )

  const engineSrc = readSrc('server/engine.mjs')
  const block = engineSrc.match(/const TOPIC_DIRECTIONS = \[([\s\S]*?)\n\]/)
  const pairs = block ? [...block[1].matchAll(/key: '([a-z]+)',\s*\n\s*label: '([^']+)'/g)].map((m) => `${m[1]}:${m[2]}`) : []
  check(
    '契约：server/engine.mjs 源码 TOPIC_DIRECTIONS 块解析出的 key/label 与前端逐项一致（顺序亦一致）',
    pairs.join('|') === keys.map((k, i) => `${k}:${labels[i]}`).join('|'),
    pairs.join('|'),
  )
  check(
    '契约：引擎 growth（3 条）/campus（2 条）检索式与规格一致',
    engineSrc.includes("queries: () => ['银行 晋升机制', '银行 晋升路径', '银行 晋升通道']") &&
      engineSrc.includes("queries: () => ['银行校园招聘', '银行 校招 2026']"),
    'growth/campus queries',
  )
  const engDirs = engineTest.TOPIC_DIRECTIONS as Array<{ key: string; label: string; desc: string; queries: () => string[] }>
  check(
    '契约：引擎运行时 __test__.TOPIC_DIRECTIONS 与前端 key/label 逐项一致（5 项、同序）',
    engDirs.length === 5 && engDirs.every((d, i) => d.key === keys[i] && d.label === labels[i]),
    engDirs.map((d) => `${d.key}:${d.label}`).join(' '),
  )
  check(
    '契约：引擎运行时每个方向都自带 queries() 且返回 ≥2 条检索式（growth=3 / campus=2）',
    engDirs.every((d) => Array.isArray(d.queries()) && d.queries().length >= 2) &&
      engDirs.find((d) => d.key === 'growth')!.queries().length === 3 &&
      engDirs.find((d) => d.key === 'campus')!.queries().length === 2,
    engDirs.map((d) => `${d.key}:${d.queries().length}`).join(' '),
  )
  check(
    '契约：__test__.generateDirectionTopics 已导出且为函数；未知方向 400 分支存在',
    typeof engineTest.generateDirectionTopics === 'function' &&
      engineSrc.includes('if (direction)') &&
      engineSrc.includes('throw new EngineError(`未知的选题方向：${direction}`, 400)'),
    typeof engineTest.generateDirectionTopics,
  )
}

/* ============================================================
 * 2. 存储命名空间 / 防御性读取
 * ============================================================ */
console.log('\n===== 2. 存储（daily_directions_v1）与防御性读取 =====')
{
  check(
    '存储：NAMESPACES.dailyDirections === daily_directions_v1，且已登记进 namespaceKeyList（6 个 key）',
    NAMESPACES.dailyDirections === 'daily_directions_v1' &&
      namespaceKeyList().length === 6 &&
      namespaceKeyList().includes('daily_directions_v1'),
    namespaceKeyList().join(','),
  )
  check('存储：namespaceDefaults().dailyDirections 为空对象 {}', JSON.stringify(namespaceDefaults().dailyDirections) === '{}', JSON.stringify(namespaceDefaults().dailyDirections))

  hardReset()
  check(
    '存储：resetAllData 后内存镜像 directionPools 为 {}、落盘 daily_directions_v1 重建为空对象',
    JSON.stringify(S().directionPools) === '{}' &&
      JSON.stringify(readDirectionPools()) === '{}' &&
      JSON.stringify(getNamespaced('dailyDirections', null)) === '{}',
    `store=${JSON.stringify(S().directionPools)}`,
  )

  removeNamespaced('dailyDirections')
  check(
    '存储：老用户没有 daily_directions_v1 key 时读取安全（空对象 / null / hasToday=false，不抛错）',
    JSON.stringify(readDirectionPools()) === '{}' && readDirectionPool('news') === null && hasTodayDirectionPool('news') === false,
    JSON.stringify(readDirectionPools()),
  )

  getStorageAdapter().setItem('daily_directions_v1', '{oops-not-json')
  check('存储：daily_directions_v1 内容损坏（非 JSON）时回退空对象，不抛错', JSON.stringify(readDirectionPools()) === '{}', JSON.stringify(readDirectionPools()))

  setNamespaced('dailyDirections', ['not-an-object'] as unknown)
  check('存储：信封 data 为数组（非对象）时 readDirectionPools 视为空（不把数组当池集合）', JSON.stringify(readDirectionPools()) === '{}', JSON.stringify(readDirectionPools()))

  setNamespaced('dailyDirections', {
    news: {
      date: 123,
      generatedAt: '',
      provider: 'p',
      engine: 'weird-engine',
      items: [{ topicId: '', title: '坏条目' }, { topicId: 'qa-t1', title: '好条目', sourceTrust: '??', platformFit: '??', adopted: 1 }],
    },
  })
  const p = readDirectionPools().news
  check(
    '存储：池内脏数据被归一化（丢空 topicId、枚举回落、date 字符串化、direction 回落 key、schemaVersion=1）',
    Boolean(p) &&
      p!.schemaVersion === 1 &&
      p!.date === '123' &&
      p!.direction === 'news' &&
      p!.engine === 'rule' &&
      p!.degraded === false &&
      p!.focusCursor === 0 &&
      p!.items.length === 1 &&
      p!.items[0].topicId === 'qa-t1' &&
      p!.items[0].sourceTrust === 'unknown' &&
      p!.items[0].platformFit === 'BOTH' &&
      p!.items[0].adopted === true,
    JSON.stringify(p),
  )
  hardReset()
}

/* ============================================================
 * 3. 单方向生成 / 隔离 / 复用 / 单一真源
 * ============================================================ */
console.log('\n===== 3. 单方向生成、方向隔离、同日复用 =====')
{
  hardReset()
  const callsNews = stubEngine((b) => dirReply(String(b.direction ?? '')))
  await S().ensureDirectionTopicsOnEnter('news')
  unstub()
  const st = S()
  const poolNews = st.directionPools.news
  check(
    '生成：ensureDirectionTopicsOnEnter("news") 恰发 1 次请求，body 为 direction=news / count=3 / platform=all / date=today',
    callsNews.length === 1 &&
      callsNews[0].body.direction === 'news' &&
      callsNews[0].body.count === 3 &&
      callsNews[0].body.platform === 'all' &&
      callsNews[0].body.date === today(),
    JSON.stringify(callsNews[0]?.body),
  )
  check(
    '生成：news 池落盘（3 条、date=today、engine=rule、provider=bing、degraded=false、generatedAt 为 ISO）',
    Boolean(poolNews) &&
      poolNews!.items.length === 3 &&
      poolNews!.date === today() &&
      poolNews!.engine === 'rule' &&
      poolNews!.provider === 'bing' &&
      poolNews!.degraded === false &&
      poolNews!.direction === 'news' &&
      /^\d{4}-\d{2}-\d{2}T/.test(poolNews!.generatedAt) &&
      hasTodayDirectionPool('news') === true,
    `items=${poolNews?.items.length} date=${poolNews?.date} provider=${poolNews?.provider}`,
  )
  const newsEntities = st.topics.filter((t) => t.direction === 'news' && t.date === today())
  check(
    '生成：3 条实体进入 state.topics（direction=news、category=银行资讯、sourceUrl 齐、status=pending、engine=rule）',
    newsEntities.length === 3 &&
      newsEntities.every((t) => t.category === '银行资讯' && Boolean(t.sourceUrl) && t.status === 'pending' && t.engine === 'rule' && Boolean(t.title) && t.reasons.length === 3),
    newsEntities.map((t) => t.category).join(','),
  )
  check(
    '隔离：只生成 news 时 cert/daily/growth/campus 池均不存在，也没有其它方向的实体',
    ['daily', 'cert', 'growth', 'campus'].every((k) => !(k in st.directionPools)) &&
      st.topics.filter((t) => Boolean(t.direction) && t.direction !== 'news').length === 0,
    Object.keys(st.directionPools).join(','),
  )
  check(
    '单一真源：池索引不含实体正文，实体只在 state.topics；wxops:v1 落盘串里不出现 directionPools / daily_directions',
    poolNews!.items.every((i) => Boolean(i.topicId) && Boolean(i.sourceUrl) && typeof i.title === 'string') &&
      poolNews!.items.every((i) => st.topics.some((t) => t.id === i.topicId && t.title === i.title)) &&
      !readRawState()!.includes('directionPools') &&
      !readRawState()!.includes('daily_directions'),
    `raw=${(readRawState() ?? '').length}B`,
  )
  check(
    '提示：生成成功 toast 为 success 且含「已生成「银行资讯」3 条选题」，流水写入一条同样说明',
    (st.toast?.text ?? '').includes('已生成「银行资讯」3 条选题') &&
      st.toast?.kind === 'success' &&
      (st.recordLogs[0]?.title ?? '').includes('生成「银行资讯」今日 3 条选题'),
    `toast=${st.toast?.text} log=${st.recordLogs[0]?.title}`,
  )

  /* 复用：同日再次进入同方向 */
  const idsBefore = ids(poolNews!.items)
  const topicCountBefore = st.topics.length
  useAppStore.setState({ toast: null })
  const callsAgain = stubEngine((b) => dirReply(String(b.direction ?? '')))
  await S().ensureDirectionTopicsOnEnter('news')
  unstub()
  const st2 = S()
  check(
    '复用：同日再次 enter news 发 0 次请求，池 topicId 序列不变、实体数不变、toast 保持静默（不打扰）',
    callsAgain.length === 0 &&
      ids(st2.directionPools.news!.items) === idsBefore &&
      st2.topics.length === topicCountBefore &&
      st2.toast === null &&
      st2.busy === null,
    `calls=${callsAgain.length} toast=${JSON.stringify(st2.toast)}`,
  )

  /* 另一方向独立生成，不影响 news */
  const callsDaily = stubEngine((b) => dirReply(String(b.direction ?? '')))
  await S().ensureDirectionTopicsOnEnter('daily')
  unstub()
  const st3 = S()
  check(
    '隔离：生成 daily 后 news 池 topicId 序列一字不变，daily 池 3 条独立',
    callsDaily.length === 1 &&
      callsDaily[0].body.direction === 'daily' &&
      ids(st3.directionPools.news!.items) === idsBefore &&
      st3.directionPools.daily!.items.length === 3 &&
      st3.directionPools.daily!.items.every((i) => st3.topics.some((t) => t.id === i.topicId && t.direction === 'daily')),
    `daily=${st3.directionPools.daily?.items.length} news=${st3.directionPools.news?.items.length}`,
  )

  /* 其余 3 个方向补齐 → 5×3 */
  const callsRest = stubEngine((b) => dirReply(String(b.direction ?? '')))
  for (const k of ['cert', 'growth', 'campus']) await S().ensureDirectionTopicsOnEnter(k)
  unstub()
  const st4 = S()
  const allPools = readDirectionPools()
  const todayDirTopics = st4.topics.filter((t) => t.date === today() && Boolean(t.direction))
  check(
    '5 方向：依次生成后 5 个池各 3 条、date 均为 today、今日方向实体共 15 条、body.direction 依次 cert/growth/campus',
    callsRest.map((c) => c.body.direction).join(',') === 'cert,growth,campus' &&
      TOPIC_DIRECTIONS.every((d) => allPools[d.key]?.items.length === 3 && allPools[d.key].date === today()) &&
      todayDirTopics.length === 15,
    `dirs=${callsRest.map((c) => c.body.direction).join(',')} entities=${todayDirTopics.length}`,
  )
  check(
    '5 方向：15 条实体 id 全唯一，池索引与实体双向一一对应（无孤儿索引 / 无重复入池）',
    new Set(todayDirTopics.map((t) => t.id)).size === 15 &&
      TOPIC_DIRECTIONS.every((d) =>
        allPools[d.key].items.every((i) => todayDirTopics.some((t) => t.id === i.topicId && t.direction === d.key && t.title === i.title)),
      ),
    `unique=${new Set(todayDirTopics.map((t) => t.id)).size}`,
  )
  check(
    '隔离：分方向生成不写旧命名空间 dailyTopics / dailyPool（旧链路数据面无脏写）',
    JSON.stringify(getNamespaced('dailyTopics', null)) === 'null' && S().dailyPool.items.length === 0,
    JSON.stringify(getNamespaced('dailyTopics', null)).slice(0, 40),
  )
}

/* ============================================================
 * 4. 换一批（当前方向，保留已采纳位）
 * ============================================================ */
console.log('\n===== 4. 换一批（保留已采纳 / 3 条全采纳拒绝） =====')
{
  hardReset()
  stubEngine((b) => dirReply(String(b.direction ?? '')))
  await S().ensureDirectionTopicsOnEnter('cert')
  unstub()
  const pool0 = readDirectionPools().cert!
  const keepId = pool0.items[0].topicId
  const adopted = await S().adoptTopic(keepId, { autoWrite: false })
  const topicsBefore = S().topics.length

  const callsRefresh = stubEngine((b) => dirReply(String(b.direction ?? ''), T2.cert))
  await S().refreshDirectionBatch('cert')
  unstub()
  const st = S()
  const pool1 = readDirectionPools().cert!
  check(
    '换一批：body.direction=cert 且 count=2（已采纳 1 条占位），只发 1 次请求',
    callsRefresh.length === 1 && callsRefresh[0].body.direction === 'cert' && callsRefresh[0].body.count === 2,
    JSON.stringify({ d: callsRefresh[0]?.body.direction, c: callsRefresh[0]?.body.count }),
  )
  check(
    '换一批：池仍 3 条 = 已采纳 1 条（topicId 首位不变）+ 新增 2 条（标题为第二批）',
    Boolean(adopted) &&
      pool1.items.length === 3 &&
      pool1.items[0].topicId === keepId &&
      pool1.items[0].adopted === false &&
      pool1.items.slice(1).map((i) => i.title).join('|') === T2.cert.slice(0, 2).join('|'),
    `pool=${pool1.items.map((i) => i.title.slice(0, 8)).join(' / ')}`,
  )
  check(
    '换一批：已采纳实体状态仍为 adopted 且未丢；新增 2 条为 pending、date=today、direction=cert',
    st.topics.find((t) => t.id === keepId)?.status === 'adopted' &&
      st.topics.length === topicsBefore + 2 &&
      st.topics.filter((t) => t.direction === 'cert' && t.date === today() && t.status === 'pending').length >= 2,
    `topics ${topicsBefore}→${st.topics.length} keepStatus=${st.topics.find((t) => t.id === keepId)?.status}`,
  )
  check(
    '换一批：focus 游标推进（pool.focusCursor=1、body.focus 为轮换主题）',
    pool1.focusCursor === 1 && callsRefresh[0].body.focus === TOPIC_FOCUS_ROTATION[0],
    `cursor=${pool1.focusCursor} focus=${String(callsRefresh[0]?.body.focus)}`,
  )
  check(
    '换一批：toast 与流水都明示保留已采纳 1 条',
    (st.toast?.text ?? '').includes('已换一批「银行考证」') && (st.toast?.text ?? '').includes('保留已采纳 1 条') && (st.recordLogs[0]?.title ?? '').includes('换一批「银行考证」选题'),
    `toast=${st.toast?.text}`,
  )

  /* 3 条全部采纳 → 拒绝换批 */
  const rest = readDirectionPools().cert!.items.filter((i) => i.topicId !== keepId)
  for (const r of rest) await S().adoptTopic(r.topicId, { autoWrite: false })
  const allAdopted = readDirectionPools().cert!.items.every((i) => S().topics.find((t) => t.id === i.topicId)?.status === 'adopted')
  const idsBeforeAllAdopted = ids(readDirectionPools().cert!.items)
  const topicsBeforeBlocked = S().topics.length
  useAppStore.setState({ toast: null })
  const callsBlocked = stubEngine((b) => dirReply(String(b.direction ?? ''), T.cert))
  await S().refreshDirectionBatch('cert')
  unstub()
  const stBlocked = S()
  check(
    '换一批：3 条全采纳时拒绝换批（0 次请求、池不变、toast 含「均已采纳」、不新增实体）',
    allAdopted &&
      callsBlocked.length === 0 &&
      ids(readDirectionPools().cert!.items) === idsBeforeAllAdopted &&
      stBlocked.topics.length === topicsBeforeBlocked &&
      (stBlocked.toast?.text ?? '').includes('均已采纳') &&
      stBlocked.busy === null,
    `calls=${callsBlocked.length} toast=${stBlocked.toast?.text}`,
  )
}

/* ============================================================
 * 5. 生成全部方向（跳过已有池 / 中途失败继续 / busy 释放）
 * ============================================================ */
console.log('\n===== 5. 生成全部方向 =====')
{
  hardReset()
  const topics0 = S().topics.length
  const callsAll = stubEngine((b) => dirReply(String(b.direction ?? '')))
  await S().generateAllDirections()
  unstub()
  const st = S()
  const pools = readDirectionPools()
  check(
    '生成全部：全空时恰 5 次请求，direction 依次 news,daily,cert,growth,campus，各 count=3',
    callsAll.length === 5 &&
      callsAll.map((c) => c.body.direction).join(',') === 'news,daily,cert,growth,campus' &&
      callsAll.every((c) => c.body.count === 3),
    `calls=${callsAll.length} dirs=${callsAll.map((c) => c.body.direction).join(',')}`,
  )
  check(
    '生成全部：5 池各 3 条 + 实体净增 15 + busy 归零',
    TOPIC_DIRECTIONS.every((d) => pools[d.key]?.items.length === 3 && pools[d.key].date === today()) &&
      st.topics.length === topics0 + 15 &&
      st.busy === null &&
      st.topics.filter((t) => t.date === today() && Boolean(t.direction)).length === 15,
    `pools=${Object.keys(pools).length} topics +${st.topics.length - topics0}`,
  )
  check(
    '生成全部：终态 toast 为 success 且含「已生成 5 个方向共 15 条今日选题」',
    st.toast?.kind === 'success' && (st.toast?.text ?? '').includes('已生成 5 个方向共 15 条今日选题'),
    String(st.toast?.text),
  )

  /* 已有今日池的方向跳过 */
  hardReset()
  stubEngine((b) => dirReply(String(b.direction ?? '')))
  await S().ensureDirectionTopicsOnEnter('news')
  unstub()
  const newsIdsBeforeAll = ids(readDirectionPools().news!.items)
  const callsSkip = stubEngine((b) => dirReply(String(b.direction ?? '')))
  await S().generateAllDirections()
  unstub()
  check(
    '生成全部：已有今日池的 news 被跳过（只请求 daily/cert/growth/campus 共 4 次），news 池 topicId 不变',
    callsSkip.length === 4 &&
      callsSkip.map((c) => c.body.direction).join(',') === 'daily,cert,growth,campus' &&
      ids(readDirectionPools().news!.items) === newsIdsBeforeAll &&
      TOPIC_DIRECTIONS.every((d) => readDirectionPools()[d.key]?.items.length === 3),
    `calls=${callsSkip.map((c) => c.body.direction).join(',')}`,
  )
  check('生成全部：跳过已有池后 busy 仍归零', S().busy === null)

  /* 中途某方向联网失败 */
  hardReset()
  const topicsBeforeFail = S().topics.length
  const callsFail = stubEngine((b) => (String(b.direction) === 'growth' ? { networkError: true } : dirReply(String(b.direction ?? ''))))
  await S().generateAllDirections()
  unstub()
  const stFail = S()
  const poolsFail = readDirectionPools()
  check(
    '生成全部：growth 联网异常时继续其余 4 个方向（请求 5 次、4 池各 3 条、growth 为 degraded 空池）',
    callsFail.length === 5 &&
      callsFail.map((c) => c.body.direction).join(',') === 'news,daily,cert,growth,campus' &&
      poolsFail.growth?.degraded === true &&
      poolsFail.growth?.items.length === 0 &&
      ['news', 'daily', 'cert', 'campus'].every((k) => poolsFail[k]?.items.length === 3 && poolsFail[k].degraded === false) &&
      stFail.topics.length === topicsBeforeFail + 12,
    `growth degraded=${String(poolsFail.growth?.degraded)} others=${['news', 'daily', 'cert', 'campus'].map((k) => poolsFail[k]?.items.length).join('/')}`,
  )
  check(
    '生成全部：部分失败时 busy 仍在 finally 中释放，toast 为 warn 且点名「银行职场提升」',
    stFail.busy === null && stFail.toast?.kind === 'warn' && (stFail.toast?.text ?? '').includes('部分方向失败') && (stFail.toast?.text ?? '').includes('银行职场提升'),
    String(stFail.toast?.text),
  )

  /* 5 方向齐全后再次点击 */
  hardReset()
  stubEngine((b) => dirReply(String(b.direction ?? '')))
  await S().generateAllDirections()
  unstub()
  const callsAgainAll = stubEngine((b) => dirReply(String(b.direction ?? '')))
  await S().generateAllDirections()
  unstub()
  check(
    '生成全部：5 方向齐全后再次点击 = 0 次请求 + toast 含「均已生成」',
    callsAgainAll.length === 0 && (S().toast?.text ?? '').includes('均已生成'),
    `calls=${callsAgainAll.length} toast=${S().toast?.text}`,
  )

  /* busy 守卫 */
  hardReset()
  useAppStore.setState({ busy: 'article', toast: null })
  const callsBusyAll = stubEngine((b) => dirReply(String(b.direction ?? '')))
  await S().generateAllDirections()
  unstub()
  const stBusyAll = S()
  check(
    'busy 守卫：busy 非空时「生成全部方向」直接返回（0 次请求、busy 不被改写、给出「已有生成任务进行中」提示）',
    callsBusyAll.length === 0 && stBusyAll.busy === 'article' && (stBusyAll.toast?.text ?? '').includes('已有生成任务进行中'),
    `busy=${stBusyAll.busy} toast=${stBusyAll.toast?.text}`,
  )
  useAppStore.setState({ busy: 'article', toast: null })
  const callsBusyEnsure = stubEngine((b) => dirReply(String(b.direction ?? '')))
  await S().ensureDirectionTopicsOnEnter('news')
  unstub()
  const stBusyEnsure = S()
  check(
    'busy 守卫（新规格 QA-DIR-01）：busy 非空时 ensureDirectionTopicsOnEnter 不联网（0 请求、busy/toast 不被改写），改为把「无今日有效池」的方向记入排队队列',
    callsBusyEnsure.length === 0 &&
      stBusyEnsure.busy === 'article' &&
      stBusyEnsure.toast === null &&
      stBusyEnsure.queuedDirection === 'news' &&
      stBusyEnsure.busyDirection === null,
    `busy=${stBusyEnsure.busy} toast=${JSON.stringify(stBusyEnsure.toast)} queued=${String(stBusyEnsure.queuedDirection)}`,
  )
  useAppStore.setState({ busy: null, queuedDirection: null, busyDirection: null })
}

/* ============================================================
 * 5.5 QA-DIR-01 修复复验：生成中切方向 → 入队 → 自动续跑
 * ============================================================ */
console.log('\n===== 5.5 生成中切方向：入队与自动续跑（QA-DIR-01 修复） =====')
{
  /* 5.5.1 单次切 tab：入队 + 当前方向完成后自动续跑 */
  hardReset()
  let releaseNews: (() => void) | null = null
  const newsGate = new Promise<void>((res) => {
    releaseNews = res
  })
  const callsQ = stubEngineAsync(async (b) => {
    if (b.direction === 'news') await newsGate
    return dirReply(String(b.direction ?? ''))
  })
  const pNews = S().ensureDirectionTopicsOnEnter('news')
  await tick()
  const duringBusy = { busy: S().busy, busyDir: S().busyDirection, queued: S().queuedDirection, calls: callsQ.length }
  await S().ensureDirectionTopicsOnEnter('cert')
  const afterQueue = { queued: S().queuedDirection, calls: callsQ.length, busyDir: S().busyDirection }
  releaseNews?.()
  const drained = await waitUntil(() => Boolean(readDirectionPools().cert?.items.length === 3) && S().busy === null)
  await pNews
  unstub()
  const qState = S()
  check(
    '排队：news 生成期间运行态 busyDirection=news、queuedDirection 先为 null；切到 cert 后只入队不联网（total calls 仍 1）',
    duringBusy.busy === 'topics' &&
      duringBusy.busyDir === 'news' &&
      duringBusy.queued === null &&
      duringBusy.calls === 1 &&
      afterQueue.queued === 'cert' &&
      afterQueue.calls === 1 &&
      afterQueue.busyDir === 'news',
    JSON.stringify({ duringBusy, afterQueue }),
  )
  check(
    '排队：news 结束后自动续跑 cert（总请求 2 次且第 2 次 direction=cert），两方向各 3 条，busy/busyDirection/queuedDirection 全部归零',
    drained &&
      callsQ.length === 2 &&
      callsQ.map((c) => c.body.direction).join(',') === 'news,cert' &&
      readDirectionPools().news?.items.length === 3 &&
      readDirectionPools().cert?.items.length === 3 &&
      qState.busy === null &&
      qState.busyDirection === null &&
      qState.queuedDirection === null &&
      qState.directionPools.cert?.items.length === 3,
    `calls=${callsQ.map((c) => c.body.direction).join(',')} busy=${String(qState.busy)} busyDir=${String(qState.busyDirection)} queued=${String(qState.queuedDirection)}`,
  )

  /* 5.5.2 后切覆盖先切：只补最后一个方向，不产生请求风暴 */
  hardReset()
  let releaseNews2: (() => void) | null = null
  const newsGate2 = new Promise<void>((res) => {
    releaseNews2 = res
  })
  const callsQ2 = stubEngineAsync(async (b) => {
    if (b.direction === 'news') await newsGate2
    return dirReply(String(b.direction ?? ''))
  })
  const pNews2 = S().ensureDirectionTopicsOnEnter('news')
  await tick()
  await S().ensureDirectionTopicsOnEnter('cert')
  await S().ensureDirectionTopicsOnEnter('growth')
  const queuedTwice = { queued: S().queuedDirection, calls: callsQ2.length }
  releaseNews2?.()
  const drained2 = await waitUntil(() => Boolean(readDirectionPools().growth?.items.length === 3) && S().busy === null)
  await pNews2
  await waitUntil(() => S().busy === null, 1500)
  unstub()
  const qState2 = S()
  check(
    '排队：快速连切 cert→growth（后切覆盖先切）只自动补最后一个 growth，cert 保持未生成（无池、0 误触发），总请求 2 次',
    queuedTwice.queued === 'growth' &&
      queuedTwice.calls === 1 &&
      drained2 &&
      callsQ2.length === 2 &&
      callsQ2.map((c) => c.body.direction).join(',') === 'news,growth' &&
      readDirectionPools().growth?.items.length === 3 &&
      readDirectionPools().cert === undefined &&
      !('cert' in qState2.directionPools) &&
      qState2.busy === null &&
      qState2.queuedDirection === null,
    `queued=${String(queuedTwice.queued)} calls=${callsQ2.map((c) => c.body.direction).join(',')} cert=${JSON.stringify(qState2.directionPools.cert)}`,
  )

  /* 5.5.3 已有今日有效池的方向不入队、也不覆盖已有队列 */
  hardReset()
  let releaseNews3: (() => void) | null = null
  const newsGate3 = new Promise<void>((res) => {
    releaseNews3 = res
  })
  const callsQ3 = stubEngineAsync(async (b) => {
    if (b.direction === 'news') await newsGate3
    return dirReply(String(b.direction ?? ''))
  })
  await S().ensureDirectionTopicsOnEnter('daily') // 先有 daily 今日池（立即完成）
  const dailyIdsBefore = ids(readDirectionPools().daily!.items)
  const pNews3 = S().ensureDirectionTopicsOnEnter('news')
  await tick()
  await S().ensureDirectionTopicsOnEnter('daily') // 已有今日有效池 → 不应入队
  const queueAfterSatisfied = S().queuedDirection
  await S().ensureDirectionTopicsOnEnter('cert') // 无池 → 入队 cert
  const queueAfterCert = S().queuedDirection
  await S().ensureDirectionTopicsOnEnter('daily') // 已有池 → 不应覆盖 cert
  const queueAfterSatisfiedAgain = S().queuedDirection
  releaseNews3?.()
  const drained3 = await waitUntil(() => Boolean(readDirectionPools().cert?.items.length === 3) && S().busy === null)
  await pNews3
  await waitUntil(() => S().busy === null, 1500)
  unstub()
  check(
    '排队：切到「已有今日有效池」的方向不入队、也不覆盖已排队方向；最终只补 cert（请求序列 daily,news,cert，daily 池不变）',
    queueAfterSatisfied === null &&
      queueAfterCert === 'cert' &&
      queueAfterSatisfiedAgain === 'cert' &&
      drained3 &&
      callsQ3.map((c) => c.body.direction).join(',') === 'daily,news,cert' &&
      ids(readDirectionPools().daily!.items) === dailyIdsBefore &&
      readDirectionPools().cert?.items.length === 3 &&
      S().busy === null &&
      S().queuedDirection === null,
    `q1=${String(queueAfterSatisfied)} q2=${String(queueAfterCert)} q3=${String(queueAfterSatisfiedAgain)} calls=${callsQ3.map((c) => c.body.direction).join(',')}`,
  )

  /* 5.5.4 队列方向在生成期间已由其它途径生成 → drain 不重复请求 */
  hardReset()
  let releaseNews4: (() => void) | null = null
  const newsGate4 = new Promise<void>((res) => {
    releaseNews4 = res
  })
  const callsQ4 = stubEngineAsync(async (b) => {
    if (b.direction === 'news') await newsGate4
    return dirReply(String(b.direction ?? ''))
  })
  const pNews4 = S().ensureDirectionTopicsOnEnter('news')
  await tick()
  await S().ensureDirectionTopicsOnEnter('campus') // 入队 campus
  // 模拟「队列方向在等待期间已经有了今日有效池」（如另一处生成/其它标签页写入）
  const queuedBefore = S().queuedDirection
  const seedT = S().topics[0]
  writeDirectionPool({
    schemaVersion: 1,
    date: today(),
    direction: 'campus',
    generatedAt: new Date().toISOString(),
    engine: 'rule',
    provider: 'external',
    degraded: false,
    items: [
      {
        topicId: seedT.id,
        title: seedT.title,
        sourceUrl: 'https://qa-stub.example/external',
        sourceTrust: 'general',
        platformFit: 'BOTH',
        adopted: false,
      },
    ],
    focusCursor: 0,
  })
  releaseNews4?.()
  await pNews4
  await waitUntil(() => S().busy === null, 1500)
  await new Promise((r) => setTimeout(r, 120))
  unstub()
  check(
    '排队：drain 只对「仍无今日有效池」的队列方向续跑（campus 等待期间已有有效池 → 不重发请求，队列清空、busy 归零）',
    queuedBefore === 'campus' &&
      callsQ4.map((c) => c.body.direction).join(',') === 'news' &&
      S().queuedDirection === null &&
      S().busy === null &&
      S().busyDirection === null &&
      readDirectionPools().campus?.items[0].title === seedT.title,
    `q=${String(queuedBefore)} calls=${callsQ4.map((c) => c.body.direction).join(',')} queuedEnd=${String(S().queuedDirection)}`,
  )

  /* 5.5.5 队列字段为运行时态：不落盘、resetAllData 清空 */
  hardReset()
  check(
    '运行时态：busyDirection / queuedDirection 初值为 null，且不出现在 wxops:v1 落盘串里（不入 partialize）',
    S().busyDirection === null && S().queuedDirection === null && !readRawState()!.includes('busyDirection') && !readRawState()!.includes('queuedDirection'),
    `raw=${(readRawState() ?? '').length}B`,
  )
  useAppStore.setState({ busyDirection: 'cert', queuedDirection: 'growth' })
  useAppStore.setState({ role: 'ADMIN' })
  S().resetAllData()
  check(
    '运行时态：resetAllData 会把 busyDirection / queuedDirection 复位为 null',
    S().busyDirection === null && S().queuedDirection === null,
    `busyDir=${String(S().busyDirection)} queued=${String(S().queuedDirection)}`,
  )

  /* 5.5.6 换一批期间切 tab 也会入队并在收尾续跑 */
  hardReset()
  stubEngine((b) => dirReply(String(b.direction ?? '')))
  await S().ensureDirectionTopicsOnEnter('news')
  unstub()
  let releaseRefresh: (() => void) | null = null
  const refreshGate = new Promise<void>((res) => {
    releaseRefresh = res
  })
  const callsQ6 = stubEngineAsync(async (b) => {
    if (b.direction === 'news') await refreshGate
    return dirReply(String(b.direction ?? ''), b.direction === 'news' ? T2.news : undefined)
  })
  const pRefresh = S().refreshDirectionBatch('news')
  await tick()
  const busyDirRefresh = S().busyDirection
  await S().ensureDirectionTopicsOnEnter('campus')
  const queuedDuringRefresh = S().queuedDirection
  releaseRefresh?.()
  const drained6 = await waitUntil(() => Boolean(readDirectionPools().campus?.items.length === 3) && S().busy === null)
  await pRefresh
  await waitUntil(() => S().busy === null, 1500)
  unstub()
  check(
    '排队：换一批（refreshDirectionBatch）期间切 tab 同样入队，换批收尾后自动续跑排队方向（busyDirection=news → 完成后补 campus）',
    busyDirRefresh === 'news' &&
      queuedDuringRefresh === 'campus' &&
      drained6 &&
      callsQ6.map((c) => c.body.direction).join(',') === 'news,campus' &&
      readDirectionPools().campus?.items.length === 3 &&
      S().busy === null &&
      S().queuedDirection === null,
    `busyDir=${String(busyDirRefresh)} queued=${String(queuedDuringRefresh)} calls=${callsQ6.map((c) => c.body.direction).join(',')}`,
  )

  /* 5.5.8 记录（观察）：非 topics 类 busy（写稿/出图）期间入队 —— 该任务收尾不 drain，陈旧队列的最终去向 */
  hardReset()
  useAppStore.setState({ busy: 'write:ar_qa', toast: null })
  const callsQ8 = stubEngine((b) => dirReply(String(b.direction ?? '')))
  await S().ensureDirectionTopicsOnEnter('cert')
  const queuedInWrite = S().queuedDirection
  useAppStore.setState({ busy: null }) // 模拟 autoWriteArticle 结束时的 set({busy:null})（不含 drain）
  await new Promise((r) => setTimeout(r, 60))
  check(
    '记录（观察）A：写稿类 busy（write:…）期间切 tab 会入队，但该任务结束时不会自动 drain（0 请求、队列仍在），需下一次方向动作收尾',
    queuedInWrite === 'cert' && callsQ8.length === 0 && S().queuedDirection === 'cert' && S().busy === null,
    `queued=${String(queuedInWrite)} calls=${callsQ8.length} afterWrite=${String(S().queuedDirection)}`,
  )
  await S().ensureDirectionTopicsOnEnter('growth') // 下一次 ensure 启动时会清空陈旧队列
  const grew = await waitUntil(() => Boolean(readDirectionPools().growth?.items.length === 3) && S().busy === null)
  await new Promise((r) => setTimeout(r, 120))
  check(
    '记录（观察）B：陈旧队列不会在「下一次 ensure 启动」时补跑（ensure 起始会清空 queuedDirection）→ 只生成 growth，cert 仍需用户再切一次',
    grew && callsQ8.map((c) => c.body.direction).join(',') === 'growth' && S().queuedDirection === null && readDirectionPools().cert === undefined,
    `calls=${callsQ8.map((c) => c.body.direction).join(',')} queuedEnd=${String(S().queuedDirection)} cert=${JSON.stringify(readDirectionPools().cert)}`,
  )
  /* 若下一次动作是「换一批」，其 finally 会把陈旧队列排掉（即使该次换批无新结果） */
  useAppStore.setState({ busy: 'write:ar_qa', toast: null })
  await S().ensureDirectionTopicsOnEnter('daily') // 无池 → 入队 daily
  useAppStore.setState({ busy: null })
  const callsRefresh8: Call[] = []
  const before = callsQ8.length
  await S().refreshDirectionBatch('growth') // stub 仍返回 T.growth → 与今日池重复 → 「未找到新选题」分支，仍会走 finally drain
  const dailyHealed = await waitUntil(() => Boolean(readDirectionPools().daily?.items.length === 3) && S().busy === null)
  unstub()
  void callsRefresh8
  const dirs8 = callsQ8
    .slice(before)
    .map((c) => c.body.direction)
    .join(',')
  check(
    '记录（观察）C：若下一次动作是「换一批」（无新结果分支同样走 finally drain），陈旧队列会被补跑（growth 换批 → 自动补 daily，共 2 次请求，队列清空）',
    dailyHealed && dirs8 === 'growth,daily' && S().queuedDirection === null && S().busy === null && S().busyDirection === null,
    `calls=${dirs8} queuedEnd=${String(S().queuedDirection)} daily=${readDirectionPools().daily?.items.length}`,
  )

  /* 5.5.9 记录（观察）：开发模式 StrictMode 双跑 effect + 首个方向失败 → 队列再重试一次（有界，不循环） */
  hardReset()
  let release9: (() => void) | null = null
  const gate9 = new Promise<void>((res) => {
    release9 = res
  })
  const callsFail9 = stubEngineAsync(async () => {
    await gate9
    return { networkError: true }
  })
  const pA9 = S().ensureDirectionTopicsOnEnter('news')
  await tick()
  await S().ensureDirectionTopicsOnEnter('news') // 第二次（StrictMode 重放 effect）→ busy 中排队 news
  const queued9 = S().queuedDirection
  release9?.()
  await pA9
  await waitUntil(() => S().busy === null && S().queuedDirection === null, 2500)
  await new Promise((r) => setTimeout(r, 250))
  unstub()
  check(
    '记录（观察）D：StrictMode 重放 effect + 首个方向降级失败 → 队列再自动重试一次（共 2 次请求后终止，不形成循环；生产构建不会重放 effect）',
    queued9 === 'news' && callsFail9.length === 2 && readDirectionPools().news?.degraded === true && S().busy === null && S().queuedDirection === null,
    `queued=${String(queued9)} calls=${callsFail9.length} degraded=${String(readDirectionPools().news?.degraded)} busy=${String(S().busy)}`,
  )

  /* 5.5.7 generateAllDirections 期间 busyDirection 逐方向跟随，结束后无重复请求 */
  hardReset()
  const busyDirsSeen: string[] = []
  const unsubBusy = useAppStore.subscribe((s) => {
    if (s.busyDirection && busyDirsSeen[busyDirsSeen.length - 1] !== s.busyDirection) busyDirsSeen.push(s.busyDirection)
  })
  const callsQ7 = stubEngine((b) => dirReply(String(b.direction ?? '')))
  await S().generateAllDirections()
  unsubBusy()
  unstub()
  check(
    '排队：generateAllDirections 循环内 busyDirection 依次跟随 5 个方向，结束后 5 池齐备、busy/busyDirection/queued 归零、每方向恰 1 次请求',
    busyDirsSeen.join(',') === 'news,daily,cert,growth,campus' &&
      callsQ7.length === 5 &&
      new Set(callsQ7.map((c) => c.body.direction)).size === 5 &&
      TOPIC_DIRECTIONS.every((d) => readDirectionPools()[d.key]?.items.length === 3) &&
      S().busy === null &&
      S().busyDirection === null &&
      S().queuedDirection === null,
    `seen=${busyDirsSeen.join(',')} calls=${callsQ7.length}`,
  )
}

/* ============================================================
 * 6. 去重与异常边界
 * ============================================================ */
console.log('\n===== 6. 去重 / 降级 / 跨天 =====')
{
  /* 6.1 联网异常 + 已有有效池 → 保留旧池 */
  hardReset()
  stubEngine((b) => dirReply(String(b.direction ?? '')))
  await S().ensureDirectionTopicsOnEnter('news')
  unstub()
  const idsBeforeErr = ids(readDirectionPools().news!.items)
  const callsErr = stubEngine(() => ({ networkError: true }))
  await S().refreshDirectionBatch('news')
  unstub()
  const stErr = S()
  check(
    '异常：已有有效池时联网异常保留旧池（topicId 不变、degraded 保持 false、toast 含「联网不可用」）',
    callsErr.length === 1 &&
      ids(readDirectionPools().news!.items) === idsBeforeErr &&
      readDirectionPools().news!.degraded === false &&
      hasTodayDirectionPool('news') === true &&
      stErr.busy === null &&
      (stErr.toast?.text ?? '').includes('联网不可用'),
    `toast=${stErr.toast?.text}`,
  )

  /* 6.2 联网异常 + 无池 → degraded 空池 */
  hardReset()
  const callsErr2 = stubEngine(() => ({ networkError: true }))
  await S().ensureDirectionTopicsOnEnter('campus')
  unstub()
  const poolDeg = readDirectionPools().campus
  const stDeg = S()
  check(
    '异常：无池时联网异常写入 degraded 空池（items=0、degraded=true、provider=offline、不伪造选题）+ busy 释放',
    callsErr2.length === 1 &&
      poolDeg?.degraded === true &&
      poolDeg?.items.length === 0 &&
      poolDeg?.provider === 'offline' &&
      poolDeg?.direction === 'campus' &&
      stDeg.directionPools.campus?.degraded === true &&
      stDeg.busy === null &&
      stDeg.topics.filter((t) => t.direction === 'campus').length === 0 &&
      hasTodayDirectionPool('campus') === false,
    JSON.stringify({ deg: poolDeg?.degraded, items: poolDeg?.items.length, provider: poolDeg?.provider }),
  )
  check('异常：降级提示为 warn 且含「联网不可用，未生成新选题」', stDeg.toast?.kind === 'warn' && (stDeg.toast?.text ?? '').includes('联网不可用，未生成新选题'), String(stDeg.toast?.text))

  /* 6.3 degraded 池不被当作有效池复用（应重试生成） */
  const retryCalls = stubEngine((b) => dirReply(String(b.direction ?? '')))
  const retryRes = await ensureDirection('campus', {})
  unstub()
  check(
    '降级自愈：degraded 池在 ensureDirection(force=false) 下不被复用（会重新联网，返回 generated=true 且新池非降级）',
    retryCalls.length === 1 && retryRes.generated === true && retryRes.pool.degraded === false && retryRes.pool.items.length === 3,
    `calls=${retryCalls.length} generated=${retryRes.generated} items=${retryRes.pool.items.length}`,
  )

  /* 6.4 候选全为重复（今日已存在）且无旧池 → 不写 degraded、不写池、给 message */
  hardReset()
  const dupTitle = '同批去重样本文：银行网点排班新办法落地'
  const seedTopic = S().topics[0]
  const todayCountBefore = S().topics.length
  useAppStore.setState({
    topics: [{ ...seedTopic, id: 'qa-dup-0', title: dupTitle, date: today(), status: 'pending' } as Topic, ...S().topics],
  })
  const callsAllDup = stubEngine((b) => dirReply(String(b.direction ?? ''), [dupTitle, dupTitle, dupTitle]))
  await S().ensureDirectionTopicsOnEnter('news')
  unstub()
  const stAllDup = S()
  check(
    '去重：候选全部与今日已存在标题重复且无旧池 → 0 条入池、不写 degraded、不写池索引、给出「未找到新选题」提示',
    callsAllDup.length === 1 &&
      readDirectionPools().news === undefined &&
      stAllDup.directionPools.news === undefined &&
      stAllDup.topics.length === todayCountBefore + 1 &&
      stAllDup.busy === null &&
      (stAllDup.toast?.text ?? '').includes('未找到新选题') &&
      stAllDup.toast?.kind === 'info',
    `toast=${stAllDup.toast?.text} pools=${Object.keys(readDirectionPools()).join(',')}`,
  )

  /* 6.5 历史（昨日）标题参与 7 天去重 */
  hardReset()
  const histTitle = '昨日已推送样本文：银行间市场利率走廊解析'
  const seedTopic2 = S().topics[0]
  useAppStore.setState({
    topics: [{ ...seedTopic2, id: 'qa-hist-0', title: histTitle, date: dayOffset(-1), status: 'ignored' } as Topic, ...S().topics],
  })
  const callsHist = stubEngine((b) =>
    dirReply(String(b.direction ?? ''), [histTitle, '历史去重样本文甲：托管账户对账流程优化', '历史去重样本文乙：反洗钱名单筛查实务']),
  )
  await S().ensureDirectionTopicsOnEnter('news')
  unstub()
  const poolHist = readDirectionPools().news
  check(
    '去重：与昨日（7 天窗口内）标题重复的候选被 filterFreshTopics 丢弃，只入池 2 条',
    callsHist.length === 1 &&
      poolHist?.items.length === 2 &&
      poolHist.items.every((i) => i.title !== histTitle) &&
      poolHist.items.map((i) => i.title).join('|') === '历史去重样本文甲：托管账户对账流程优化|历史去重样本文乙：反洗钱名单筛查实务',
    `items=${poolHist?.items.length} titles=${poolHist?.items.map((i) => i.title.slice(0, 10)).join(' / ')}`,
  )

  /* 6.6 同批次内重复标题去重 */
  hardReset()
  const dupA = '同批重复样本文A：网点晨会流程再造'
  const dupB = '同批重复样本文B：对公客户开户尽调要点'
  const callsBatch = stubEngine((b) => dirReply(String(b.direction ?? ''), [dupA, dupA, dupB]))
  await S().ensureDirectionTopicsOnEnter('daily')
  unstub()
  const poolBatch = readDirectionPools().daily
  check(
    '去重：同批次返回 3 条中 2 条重复 → 池内只落 2 条（批次内去重生效）',
    callsBatch.length === 1 && poolBatch?.items.length === 2 && poolBatch.items[0].title === dupA && poolBatch.items[1].title === dupB,
    `items=${poolBatch?.items.length}`,
  )

  /* 6.7 换一批候选全是池内旧标题 → 保留旧池、不降级 */
  hardReset()
  stubEngine((b) => dirReply(String(b.direction ?? '')))
  await S().ensureDirectionTopicsOnEnter('news')
  unstub()
  const newsIdsBeforeDup = ids(readDirectionPools().news!.items)
  useAppStore.setState({ toast: null })
  const callsForceDup = stubEngine((b) => dirReply(String(b.direction ?? ''), T.news))
  await S().refreshDirectionBatch('news')
  unstub()
  const stForceDup = S()
  check(
    '去重：换一批时候选与今日池标题全重复 → 保留旧池（topicId 不变、不降级）、只提示不换批',
    callsForceDup.length === 1 &&
      callsForceDup[0].body.direction === 'news' &&
      callsForceDup[0].body.count === 3 &&
      ids(readDirectionPools().news!.items) === newsIdsBeforeDup &&
      readDirectionPools().news!.degraded === false &&
      (stForceDup.toast?.text ?? '').includes('未找到新选题') &&
      stForceDup.busy === null,
    `toast=${stForceDup.toast?.text}`,
  )

  /* 6.8 跨天：昨日池不被复用 */
  hardReset()
  const yesterdayPool: DirectionTopicPool = {
    schemaVersion: 1,
    date: dayOffset(-1),
    direction: 'growth',
    generatedAt: new Date(Date.now() - 86400000).toISOString(),
    engine: 'rule',
    provider: 'bing',
    degraded: false,
    items: [{ topicId: 'stale-1', title: '昨日残留选题', sourceUrl: 'https://qa-stub.example/old', sourceTrust: 'general', platformFit: 'BOTH', adopted: false }],
    focusCursor: 0,
  }
  writeDirectionPool(yesterdayPool)
  check(
    '跨天：昨日池 hasTodayDirectionPool=false（UI 侧 poolOf 亦按 date===today 过滤）',
    hasTodayDirectionPool('growth') === false && readDirectionPools().growth?.date === dayOffset(-1),
    `date=${readDirectionPools().growth?.date}`,
  )
  const callsStale = stubEngine((b) => dirReply(String(b.direction ?? '')))
  await S().ensureDirectionTopicsOnEnter('growth')
  unstub()
  check(
    '跨天：进入页面会为过期方向重新联网生成今日 3 条（旧索引被替换）',
    callsStale.length === 1 &&
      callsStale[0].body.direction === 'growth' &&
      readDirectionPools().growth?.date === today() &&
      readDirectionPools().growth?.items.length === 3 &&
      readDirectionPools().growth?.items.every((i) => i.topicId !== 'stale-1'),
    `calls=${callsStale.length} items=${readDirectionPools().growth?.items.length}`,
  )
}

/* ============================================================
 * 7. lib 直接调用边界
 * ============================================================ */
console.log('\n===== 7. ensureDirection 直接边界 =====')
{
  hardReset()
  let errMsg = ''
  try {
    await ensureDirection('__bogus__', {})
  } catch (e) {
    errMsg = (e as Error).message
  }
  check('边界：未知方向直接调 ensureDirection 抛出，message 含「未知的选题方向：__bogus__」', errMsg.includes('未知的选题方向：__bogus__'), errMsg)

  const callsForceEmpty = stubEngine((b) => dirReply(String(b.direction ?? '')))
  const resForceEmpty = await ensureDirection('news', { force: true, existingToday: [], existingTodayTopics: [] })
  unstub()
  check(
    '边界：无池时 force=true 仍按 count=3 生成（不退化成 0 条）',
    callsForceEmpty.length === 1 && callsForceEmpty[0].body.count === 3 && resForceEmpty.generated === true && resForceEmpty.pool.items.length === 3,
    `count=${String(callsForceEmpty[0]?.body.count)} items=${resForceEmpty.pool.items.length}`,
  )

  /* writeDirectionPool 只改自己那个 key */
  const before = readDirectionPools()
  writeDirectionPool({
    schemaVersion: 1,
    date: today(),
    direction: 'daily',
    generatedAt: new Date().toISOString(),
    engine: 'rule',
    provider: 'qa',
    degraded: false,
    items: [{ topicId: 'qa-daily-1', title: 'QA 手写索引条', sourceTrust: 'unknown', platformFit: 'BOTH', adopted: false }],
    focusCursor: 0,
  })
  const after = readDirectionPools()
  const keysBefore = Object.keys(before).sort()
  const keysAfter = Object.keys(after).sort()
  check(
    '边界：writeDirectionPool 只写自己的 direction key（其它方向 news 索引一字不变，仅新增 daily key）',
    ids(after.news!.items) === ids(before.news!.items) &&
      after.daily?.items.length === 1 &&
      after.daily?.items[0].topicId === 'qa-daily-1' &&
      !keysBefore.includes('daily') &&
      keysAfter.join(',') === [...keysBefore, 'daily'].sort().join(','),
    `keys=${keysBefore.join(',')} → ${keysAfter.join(',')}`,
  )

  /* 复用判定：readDirectionPool / hasTodayDirectionPool 与落盘一致 */
  hardReset()
  stubEngine((b) => dirReply(String(b.direction ?? '')))
  await S().ensureDirectionTopicsOnEnter('cert')
  unstub()
  check(
    '一致性：内存镜像 directionPools.cert 与落盘 readDirectionPool("cert") 的 topicId 序列一致，pool.direction=cert',
    ids(S().directionPools.cert!.items) === ids(readDirectionPool('cert')!.items) && readDirectionPool('cert')!.direction === 'cert',
    ids(readDirectionPool('cert')!.items).slice(0, 40),
  )
}

/* ============================================================
 * 8. 旧链路回归（dailyTopics / XhsStudio / pickTodayTopics）
 * ============================================================ */
console.log('\n===== 8. 旧链路未被破坏 =====')
{
  hardReset()
  const callsLegacy = stubEngine(() => legacyReply(['旧链路甲选题：银行从业报名提醒', '旧链路乙选题：基金从业考试安排', '旧链路丙选题：AFP 培训费用说明']))
  await S().ensureDailyTopicsOnEnter({})
  unstub()
  const stLegacy = S()
  check(
    '旧链路：ensureDailyTopicsOnEnter 仍跑通（dailyPool 3 条、daily_topics_v1 落盘），请求体不含 direction 字段',
    callsLegacy.length === 1 &&
      !('direction' in callsLegacy[0].body) &&
      stLegacy.dailyPool.items.length === 3 &&
      (getNamespaced<any>('dailyTopics', null)?.items ?? []).length === 3,
    `calls=${callsLegacy.length} directionKey=${'direction' in (callsLegacy[0]?.body ?? {})}`,
  )
  check(
    '旧链路：走旧 3 条混合池时不写 directionPools / daily_directions_v1（两条链路数据面隔离）',
    JSON.stringify(stLegacy.directionPools) === '{}' && JSON.stringify(readDirectionPools()) === '{}',
    JSON.stringify(stLegacy.directionPools),
  )
  const callsLegacyRefresh = stubEngine(() =>
    legacyReply(['旧链路换批甲：银行从业机考变化', '旧链路换批乙：证券从业专场安排', '旧链路换批丙：中级经济师报名节点']),
  )
  await S().refreshDailyBatch({})
  unstub()
  check(
    '旧链路：refreshDailyBatch 仍可换一批（dailyPool 3 条更新、不写方向池）',
    callsLegacyRefresh.length === 1 && S().dailyPool.items.length === 3 && JSON.stringify(readDirectionPools()) === '{}',
    `calls=${callsLegacyRefresh.length} items=${S().dailyPool.items.length}`,
  )
  const xhsSrc = readSrc('src/pages/XhsStudio.tsx')
  check(
    '旧链路：XhsStudio 仍接线 ensureDailyTopicsOnEnter / refreshDailyBatch / dailyPool（未改）',
    xhsSrc.includes('ensureDailyTopicsOnEnter({ platform: \'xhs\' })') && xhsSrc.includes('refreshDailyBatch({ platform: \'xhs\' })') && xhsSrc.includes('dailyPool.items'),
    'XhsStudio 接线',
  )
  const dailyLib = await import('../src/lib/dailyTopics')
  check(
    '旧链路：lib/dailyTopics 仍导出 ensureToday / refreshBatch / readPool（函数）',
    typeof (dailyLib as any).ensureToday === 'function' && typeof (dailyLib as any).refreshBatch === 'function' && typeof (dailyLib as any).readPool === 'function',
    'exports ok',
  )
  const pickToday = (await import('../src/store/useAppStore')).pickTodayTopics
  const mk = (id: string, date: string, status: Topic['status']): Topic =>
    ({ id, title: `t-${id}`, angle: '', score: 1, reasons: [], platformFit: ['wechat'], status, date, source: '', category: 'x' } as unknown as Topic)
  const pool = [mk('1', today(), 'pending'), mk('2', today(), 'pending'), mk('3', today(), 'pending'), mk('4', dayOffset(-1), 'pending'), mk('5', today(), 'adopted')]
  const res1 = pickToday(pool)
  const res2 = pickToday([mk('1', today(), 'pending'), mk('4', dayOffset(-1), 'pending'), mk('6', dayOffset(-2), 'pending')])
  check(
    '旧链路：pickTodayTopics 仍可用（今日 pending≥3 取 3 条今日；不足 3 条用旧日期 pending 补齐）',
    res1.length === 3 && res1.every((t) => t.date === today()) && res2.length === 3 && res2[0].id === '1' && res2.map((t) => t.id).join(',') === '1,4,6',
    `${res1.map((t) => t.id).join(',')} / ${res2.map((t) => t.id).join(',')}`,
  )
}

/* ============================================================
 * 8.5 记录项（观察）：删除实体后池索引残留 / 方向分支忽略 count
 * ============================================================ */
console.log('\n===== 8.5 记录项（观察，非阻断） =====')
{
  hardReset()
  stubEngine((b) => dirReply(String(b.direction ?? '')))
  await S().ensureDirectionTopicsOnEnter('news')
  unstub()
  const victim = readDirectionPools().news!.items[0].topicId
  S().deleteTopic(victim)
  const afterDel = readDirectionPools().news!
  const dangling = afterDel.items.filter((i) => !S().topics.some((t) => t.id === i.topicId))
  check(
    '记录（观察）：deleteTopic 删掉池内实体后，池索引仍留 3 条（含 1 条悬空引用）→ 界面 chip 仍 3/3 但只渲染 2 张卡片',
    afterDel.items.length === 3 && dangling.length === 1 && dangling[0].topicId === victim,
    `items=${afterDel.items.length} dangling=${dangling.length}`,
  )
  const callsHeal = stubEngine((b) => dirReply(String(b.direction ?? ''), T2.news))
  await S().refreshDirectionBatch('news')
  unstub()
  const healed = readDirectionPools().news!
  const dangling2 = healed.items.filter((i) => !S().topics.some((t) => t.id === i.topicId))
  check(
    '记录（观察）：上述悬空引用可被「换一批」自愈（换批后 3 条索引全部命中实体，无悬空）',
    callsHeal.length === 1 && healed.items.length === 3 && dangling2.length === 0,
    `calls=${callsHeal.length} items=${healed.items.length} dangling=${dangling2.length}`,
  )

  const dirFnSrc = String(engineTest.generateDirectionTopics)
  check(
    '记录（观察）：引擎方向分支签名不含 count（固定 n=3），/topics direction 请求的 count 被忽略，由客户端 slice(0,maxNew) 兜底',
    !/\bcount\b/.test(dirFnSrc) && dirFnSrc.includes('const n = 3'),
    `hasCount=${/\bcount\b/.test(dirFnSrc)}`,
  )
}

/* ============================================================
 * 9. SSR 渲染（选题页分方向 UI）
 * ============================================================ */
console.log('\n===== 9. 选题页 SSR 渲染 =====')
{
  let html = ''
  let rendered = true
  try {
    html = renderToStaticMarkup(
      createElement(MemoryRouter, { initialEntries: ['/topics'] }, createElement(Routes, null, createElement(Route, { path: '/topics', element: createElement(Topics) }))),
    )
  } catch (e) {
    rendered = false
    console.log('SSR 异常：', (e as Error).message)
  }
  check('SSR：/topics 渲染不抛异常并产出 HTML', rendered && html.length > 2000, `len=${html.length}`)
  check('SSR：包含标题「今日爆款主题推荐 · 分方向」与「选题池」/「选题采纳率」', html.includes('今日爆款主题推荐 · 分方向') && html.includes('选题池') && html.includes('选题采纳率'))
  check(
    'SSR：tablist 内恰 5 个 role="tab"，data-direction 依次 news/daily/cert/growth/campus',
    (html.match(/role="tab"/g) ?? []).length === 5 &&
      [...html.matchAll(/data-direction="([a-z]+)"/g)].map((m) => m[1]).join(',') === 'news,daily,cert,growth,campus',
    `tabs=${(html.match(/role="tab"/g) ?? []).length}`,
  )
  check(
    'SSR：5 个方向 label 全部出现在 tab 文本里',
    TOPIC_DIRECTIONS.every((d) => html.includes(`>${d.label}<`)),
    TOPIC_DIRECTIONS.map((d) => html.includes(`>${d.label}<`)).join(','),
  )
  const newsTabTag = (html.match(/<button[^>]*data-direction="news"[^>]*>/) ?? [''])[0]
  check(
    'SSR：初始 active tab 为「银行资讯」（aria-selected=true 恰 1 处，且落在 data-direction="news" 的 tab 上，其余 4 个为 false）',
    (html.match(/aria-selected="true"/g) ?? []).length === 1 &&
      newsTabTag.includes('aria-selected="true"') &&
      (html.match(/aria-selected="false"/g) ?? []).length === 4,
    `true=${(html.match(/aria-selected="true"/g) ?? []).length} false=${(html.match(/aria-selected="false"/g) ?? []).length}`,
  )
  check(
    'SSR：无池时 5 个 chip 均显示「待生成」，空态提示「银行资讯」方向今日尚未生成',
    (html.match(/>待生成</g) ?? []).length === 5 && html.includes('方向今日尚未生成'),
    `待生成=${(html.match(/>待生成</g) ?? []).length}`,
  )
  check(
    'SSR：旧入口文案已移除（无「模板池轮换」「联网生成今日 3 条」），新按钮「换一批」「生成全部方向（5×3）」存在',
    !html.includes('模板池轮换') && !html.includes('联网生成今日 3 条') && html.includes('换一批') && html.includes('生成全部方向（5×3）'),
    'buttons',
  )
  check(
    'SSR：卡片区以外的统计条与选题池表格仍在（选题总数 / 待采纳 / 已忽略）',
    html.includes('选题总数') && html.includes('待采纳') && html.includes('已忽略') && html.includes('全部主题与处理状态'),
  )
}

/* ============================================================
 * 汇总
 * ============================================================ */
console.log(`\n==== 独立用例合计 ${pass + fail} 项，通过 ${pass} 项，失败 ${fail} 项 ====`)
if (fail > 0) {
  console.log('失败项：\n' + failures.join('\n'))
  process.exit(1)
}
