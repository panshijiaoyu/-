/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * QA 独立复验（5174）：内容创作列表页「清空 / 删除 / 清空全部文章」。
 * 不引用 scripts/selfcheck.ts 的任何断言，全部用例自建；只读 src/**，不改动 src/scripts/server。
 * 运行：node .qa/build_qa_indep_listops.mjs && node .tmp-check/qa_indep_listops.mjs
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { useAppStore } from '../src/store/useAppStore'
import { getNamespaced, setNamespaced } from '../src/lib/storage'
import type { Article, PublishRecord, Role } from '../src/types'
import Compose from '../src/pages/Compose'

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

const S = () => useAppStore.getState()
const base = S()

/** 每个用例前重置到干净基线（保留所有 action 函数，清空业务数据） */
function reset(role: Role = 'EDITOR'): void {
  useAppStore.setState(
    {
      ...base,
      role,
      articles: [],
      publishRecords: [],
      recycleBin: [],
      qualityReports: {},
      recordLogs: [],
      toast: null,
    },
    true,
  )
}

function mkArticle(title: string, platform: 'wechat' | 'xhs' = 'wechat'): Article {
  const a = S().createArticle({ title, platform })
  if (!a) throw new Error(`createArticle failed: ${title}`)
  return a
}

function rec(id: string, articleId: string, status: PublishRecord['status'], extra: Partial<PublishRecord> = {}): PublishRecord {
  return {
    id,
    articleId,
    platform: 'wechat',
    title: `rec-${id}`,
    scheduledAt: '2027-01-01 09:00',
    status,
    ...extra,
  } as PublishRecord
}

function qr(articleId: string): any {
  return { articleId, score: 88, passed: true, fingerprint: `fp-${articleId}`, at: '2026-12-20 10:00' }
}

const composeSrc = readFileSync(resolve('src/pages/Compose.tsx'), 'utf8')
const storeSrc = readFileSync(resolve('src/store/useAppStore.ts'), 'utf8')

/* ============================================================
 * 1. deleteArticle：只删本篇 + 取消本篇排期 + 清本篇质量缓存
 * ============================================================ */
reset('EDITOR')
const A = mkArticle('QA独立-甲')
const B = mkArticle('QA独立-乙')
const C = mkArticle('QA独立-丙')
const recs = [
  rec('qa-sched-A', A.id, 'scheduled'),
  rec('qa-pub-A', A.id, 'published', { publishedAt: '2026-12-01 09:00' }),
  rec('qa-sched-B', B.id, 'scheduled'),
  rec('qa-pub-B', B.id, 'published', { publishedAt: '2026-12-02 09:00' }),
  rec('qa-fail-C', C.id, 'failed' as any),
]
const qmap: Record<string, any> = { [A.id]: qr(A.id), [B.id]: qr(B.id), [C.id]: qr(C.id), 'qa-orphan': qr('qa-orphan') }
useAppStore.setState({ publishRecords: recs, qualityReports: qmap })
setNamespaced('qualityReports', qmap)
const recsBefore = S().publishRecords
const qmapBefore = S().qualityReports

S().deleteArticle(A.id)
const s1 = S()
check(
  'D1 deleteArticle：本篇移除、其余 2 篇原样保留（引用不变）',
  s1.articles.length === 2 &&
    s1.articles.some((a) => a.id === B.id) &&
    s1.articles.some((a) => a.id === C.id) &&
    s1.articles.find((a) => a.id === B.id) === B &&
    s1.articles.find((a) => a.id === C.id) === C,
  `ids=${s1.articles.map((a) => a.title).join(',')}`,
)
check(
  'D2 deleteArticle：本篇 scheduled 记录被移除，本篇 published / 其它文章记录均保留',
  !s1.publishRecords.some((r) => r.id === 'qa-sched-A') &&
    s1.publishRecords.some((r) => r.id === 'qa-pub-A') &&
    s1.publishRecords.some((r) => r.id === 'qa-sched-B') &&
    s1.publishRecords.some((r) => r.id === 'qa-pub-B') &&
    s1.publishRecords.some((r) => r.id === 'qa-fail-C') &&
    s1.publishRecords.length === recsBefore.length - 1,
  `records=${s1.publishRecords.map((r) => r.id).join(',')}`,
)
check(
  'D3 deleteArticle：仅在 map 有该 key 时才产生新对象（去掉本篇 key，其它 key 保留）',
  s1.qualityReports !== qmapBefore &&
    !(A.id in s1.qualityReports) &&
    s1.qualityReports[B.id] === qmap[B.id] &&
    s1.qualityReports[C.id] === qmap[C.id] &&
    s1.qualityReports['qa-orphan'] === qmap['qa-orphan'],
  `keys=${Object.keys(s1.qualityReports).join(',')}`,
)
const ns1 = getNamespaced<Record<string, any>>('qualityReports', {})
check(
  'D4 deleteArticle：命名空间 quality_reports_v1 同步落盘（不含被删 key）',
  !(A.id in ns1) && B.id in ns1 && C.id in ns1 && 'qa-orphan' in ns1,
  `ns_keys=${Object.keys(ns1).length}`,
)
check(
  'D5 deleteArticle：回收站头插「删除文章：<标题>」流水（type=文章 / status=已删除 / 操作人=编辑部）',
  s1.recycleBin.length === 1 &&
    s1.recycleBin[0].payload.title === `删除文章：${A.title}` &&
    s1.recycleBin[0].payload.type === '文章' &&
    s1.recycleBin[0].payload.status === '已删除' &&
    (s1.recycleBin[0].payload as any).operator === '编辑部',
  s1.recycleBin[0]?.payload.title ?? '',
)
check(
  'D6 deleteArticle：toast=成功提示「文章已删除（回收站可查看流水）」',
  (s1.toast?.text ?? '') === '文章已删除（回收站可查看流水）' && s1.toast?.kind === 'success',
  s1.toast?.text ?? '',
)

// deleteArticle：本篇无 quality 缓存时不产生新对象、且不无谓回写命名空间
reset('EDITOR')
const D = mkArticle('QA独立-丁')
const D2 = mkArticle('QA独立-戊')
const sentinel = { marker: 'qa-untouched' }
setNamespaced('qualityReports', sentinel as any)
useAppStore.setState({ qualityReports: { [D2.id]: qr(D2.id) }, publishRecords: [] })
const qBefore2 = S().qualityReports
S().deleteArticle(D.id)
check(
  'D7 deleteArticle：本篇无 quality key 时保持同一对象、不擦写命名空间（其它文章 key 不受影响）',
  S().qualityReports === qBefore2 &&
    getNamespaced<Record<string, any>>('qualityReports', {})['marker'] === 'qa-untouched' &&
    D2.id in S().qualityReports,
  `same=${S().qualityReports === qBefore2}`,
)
const rcLenBefore = S().recycleBin.length
S().deleteArticle('ar_not_exist_qa')
check(
  'D8 deleteArticle：不存在的 id 为 no-op（不写流水、不改 toast）',
  S().recycleBin.length === rcLenBefore && S().articles.length === 1,
  `recycle=${S().recycleBin.length}`,
)

/* ============================================================
 * 2. clearAllArticles：混排（scheduled / published / failed）+ 5 篇摘要 + 等
 * ============================================================ */
reset('EDITOR')
const t1 = mkArticle('QA清空-一')
const t2 = mkArticle('QA清空-二')
const t3 = mkArticle('QA清空-三')
const t4 = mkArticle('QA清空-四')
const t5 = mkArticle('QA清空-五')
const all5 = [t1, t2, t3, t4, t5]
const qmap5: Record<string, any> = { 'qa-orphan-2': qr('qa-orphan-2') }
all5.forEach((a) => (qmap5[a.id] = qr(a.id)))
useAppStore.setState({
  publishRecords: [
    rec('qa-c-sched-1', t1.id, 'scheduled'),
    rec('qa-c-pub-1', t1.id, 'published', { publishedAt: '2026-12-03 09:00' }),
    rec('qa-c-sched-2', t4.id, 'scheduled'),
    rec('qa-c-pub-2', t5.id, 'published', { publishedAt: '2026-12-04 09:00' }),
    rec('qa-c-fail-1', t3.id, 'failed' as any),
  ],
  qualityReports: qmap5,
})
setNamespaced('qualityReports', qmap5)
const order5 = S().articles.map((a) => a.title)
const rcBefore5 = S().recycleBin.length
const cleared = S().clearAllArticles()
const s2 = S()
const expectedSummary5 = `${order5.slice(0, 3).join('、')} 等`
check(
  'C1 clearAllArticles：返回被清空篇数（5）、articles 清空',
  cleared === 5 && s2.articles.length === 0,
  `ret=${cleared} left=${s2.articles.length}`,
)
check(
  'C2 clearAllArticles：回收站头插「清空全部文章：5 篇（前 3 篇标题 等）」流水',
  s2.recycleBin.length === rcBefore5 + 1 &&
    s2.recycleBin[0].payload.title === `清空全部文章：5 篇（${expectedSummary5}）` &&
    s2.recycleBin[0].payload.status === '已清空' &&
    s2.recycleBin[0].payload.type === '文章' &&
    (s2.recycleBin[0].payload as any).operator === '编辑部',
  s2.recycleBin[0]?.payload.title ?? '',
)
check(
  'C3 clearAllArticles：摘要只列 3 篇（第 4/5 篇标题不出现），并以「等」收尾',
  expectedSummary5.endsWith(' 等') &&
    !s2.recycleBin[0].payload.title.includes(order5[3]) &&
    !s2.recycleBin[0].payload.title.includes(order5[4]),
  `order=${order5.join(',').slice(0, 60)}`,
)
check(
  'C4 clearAllArticles：全部 scheduled 记录取消；published / failed 记录保留（不误删历史）',
  !s2.publishRecords.some((r) => r.status === 'scheduled') &&
    s2.publishRecords.some((r) => r.id === 'qa-c-pub-1') &&
    s2.publishRecords.some((r) => r.id === 'qa-c-pub-2') &&
    s2.publishRecords.some((r) => r.id === 'qa-c-fail-1') &&
    s2.publishRecords.length === 3,
  `records=${s2.publishRecords.map((r) => `${r.id}:${r.status}`).join(',')}`,
)
check(
  'C5 clearAllArticles：5 篇的 qualityReports key 全部清掉，无关联 key（qa-orphan-2）保留',
  Object.keys(s2.qualityReports).length === 1 && 'qa-orphan-2' in s2.qualityReports,
  `keys=${Object.keys(s2.qualityReports).join(',')}`,
)
const ns5 = getNamespaced<Record<string, any>>('qualityReports', {})
check(
  'C6 clearAllArticles：命名空间落盘同步（仅剩无关联 key）',
  Object.keys(ns5).length === 1 && 'qa-orphan-2' in ns5,
  `ns_keys=${Object.keys(ns5).join(',')}`,
)
check(
  'C7 clearAllArticles：toast=「已清空全部 5 篇文章」',
  (s2.toast?.text ?? '') === '已清空全部 5 篇文章' && s2.toast?.kind === 'success',
  s2.toast?.text ?? '',
)

/* ============================================================
 * 3. clearAllArticles：恰 3 篇（无「等」）/ 空标题回退 / 空库 / 无匹配 key
 * ============================================================ */
reset('EDITOR')
const e1 = mkArticle('QA三篇-1')
const e2 = mkArticle('QA三篇-2')
const e3 = mkArticle('QA三篇-3')
const order3 = S().articles.map((a) => a.title)
const ret3 = S().clearAllArticles()
check(
  'C8 clearAllArticles：恰 3 篇时摘要无「等」、3 个标题齐全',
  ret3 === 3 &&
    S().recycleBin[0].payload.title === `清空全部文章：3 篇（${order3.join('、')}）` &&
    !S().recycleBin[0].payload.title.includes('等'),
  S().recycleBin[0]?.payload.title ?? '',
)
check('C9 clearAllArticles：3 篇时摘要包含全部 3 个标题', [e1, e2, e3].every((a) => S().recycleBin[0].payload.title.includes(a.title)))

// 空标题回退
reset('EDITOR')
const blank = mkArticle('临时标题')
useAppStore.setState({ articles: [{ ...blank, title: '' }] })
S().clearAllArticles()
check(
  'C10 clearAllArticles：空标题回退为「未命名文章」',
  S().recycleBin[0].payload.title === '清空全部文章：1 篇（未命名文章）',
  S().recycleBin[0].payload.title ?? '',
)

// 空库幂等
reset('EDITOR')
S().notify('pre', 'info')
const rcEmpty = S().recycleBin.length
const retEmpty = S().clearAllArticles()
check(
  'C11 clearAllArticles：空库返回 0、不写流水、toast=info「当前没有可清空的文章」',
  retEmpty === 0 &&
    S().recycleBin.length === rcEmpty &&
    S().articles.length === 0 &&
    (S().toast?.text ?? '') === '当前没有可清空的文章' &&
    S().toast?.kind === 'info',
  `ret=${retEmpty} toast=${S().toast?.text ?? ''}/${S().toast?.kind ?? ''}`,
)

// 与 qualityReports 无交集：不产生新对象、不擦写命名空间
reset('EDITOR')
mkArticle('QA无缓存-1')
mkArticle('QA无缓存-2')
useAppStore.setState({ qualityReports: {} })
setNamespaced('qualityReports', { marker: 'qa-keep-ns' } as any)
const qRefBefore = S().qualityReports
const retNoKey = S().clearAllArticles()
check(
  'C12 clearAllArticles：无任何匹配 quality key 时返回原对象（不产生新对象、不擦写命名空间）',
  S().qualityReports === qRefBefore &&
    getNamespaced<Record<string, any>>('qualityReports', {})['marker'] === 'qa-keep-ns' &&
    retNoKey === 2,
  `same=${S().qualityReports === qRefBefore} ret=${retNoKey}`,
)

/* ============================================================
 * 4. 只读角色（VIEWER）：三个入口全部被拒且状态不变
 * ============================================================ */
reset('VIEWER')
// 只读角色无法 createArticle，直接注入数据模拟已有文章
const vArt: Article = {
  ...(base.articles[0] as Article),
  id: 'ar_qa_viewer_1',
  title: 'QA只读-甲',
  blocks: [{ id: 'bk_qa_1', type: 'paragraph', text: '仍应保留的正文' }],
  facts: [],
  status: 'DRAFT',
  compliance: undefined,
  fingerprint: undefined,
} as Article
const viewerRecs = [rec('qa-v-sched', vArt.id, 'scheduled'), rec('qa-v-pub', vArt.id, 'published')]
useAppStore.setState({
  articles: [vArt],
  publishRecords: viewerRecs,
  qualityReports: { [vArt.id]: qr(vArt.id) },
  recycleBin: [],
  recordLogs: [],
  toast: null,
})
const vClear = S().clearAllArticles()
const vToast1 = S().toast
S().deleteArticle(vArt.id)
const vToast2 = S().toast
const vReset = S().resetArticle(vArt.id)
const vToast3 = S().toast
const sv = S()
check(
  'V1 只读：clearAllArticles 返回 0、文章 / 排期 / 质量缓存 / 回收站均不变',
  vClear === 0 &&
    sv.articles.length === 1 &&
    sv.articles[0] === vArt &&
    sv.publishRecords.length === 2 &&
    sv.recycleBin.length === 0 &&
    vArt.id in sv.qualityReports &&
    (vToast1?.text ?? '').includes('查看者') &&
    vToast1?.kind === 'warn',
  `ret=${vClear} toast=${vToast1?.text ?? ''}`,
)
check(
  'V2 只读：deleteArticle 被拒（文章与记录不动、无流水）',
  sv.articles.length === 1 &&
    sv.publishRecords.length === 2 &&
    sv.recycleBin.length === 0 &&
    (vToast2?.text ?? '') === '当前为「查看者」角色，无法删除' &&
    vToast2?.kind === 'warn',
  `toast=${vToast2?.text ?? ''}`,
)
check(
  'V3 只读：resetArticle 返回 false、正文未被清空、无流水',
  vReset === false &&
    sv.articles[0].blocks[0].text === '仍应保留的正文' &&
    sv.recordLogs.length === 0 &&
    (vToast3?.text ?? '').includes('无法重置文章') &&
    vToast3?.kind === 'warn',
  `ret=${vReset} toast=${vToast3?.text ?? ''}`,
)

/* ============================================================
 * 5. resetArticle 回归：清空正文 / 事实 / 合规 / 质量留痕 / 生成信息，回 DRAFT
 * ============================================================ */
reset('EDITOR')
const rArt = mkArticle('QA重置-样本')
useAppStore.setState({
  articles: S().articles.map((a) =>
    a.id === rArt.id
      ? ({
          ...a,
          status: 'FACT_CHECKED',
          blocks: [
            { id: 'bk_a', type: 'paragraph', text: '正文一段' },
            { id: 'bk_b', type: 'heading', text: '小标题' },
          ],
          facts: [{ id: 'f1', claim: '事实一', status: 'verified', source: 'x' }],
          compliance: { level: 'pass', hits: [], checkedAt: '2026-12-20 10:00' },
          fingerprint: 'fp-old',
          generation: { engine: 'llm', generatedAt: '2026-12-20 10:00', sources: [{ title: 's', url: 'https://e.com' }] },
          returnCount: 0,
        } as unknown as Article)
      : a,
  ),
  publishRecords: [rec('qa-r-sched', rArt.id, 'scheduled'), rec('qa-r-pub', rArt.id, 'published')],
  qualityReports: { [rArt.id]: qr(rArt.id) },
})
setNamespaced('qualityReports', { [rArt.id]: qr(rArt.id) })
const rOk = S().resetArticle(rArt.id)
const sr = S()
const after = sr.articles.find((a) => a.id === rArt.id)!
check(
  'R1 resetArticle：返回 true、正文清为 1 个空段落、事实清空、回到 DRAFT',
  rOk === true &&
    after.blocks.length === 1 &&
    after.blocks[0].type === 'paragraph' &&
    after.blocks[0].text === '' &&
    after.facts.length === 0 &&
    after.status === 'DRAFT',
  `blocks=${after.blocks.length} facts=${after.facts.length} status=${after.status}`,
)
check(
  'R2 resetArticle：合规 / 指纹 / 生成信息 / 质量留痕一并清空（含命名空间）',
  after.compliance === undefined &&
    after.fingerprint === undefined &&
    after.generation === undefined &&
    !(rArt.id in sr.qualityReports) &&
    !(rArt.id in getNamespaced<Record<string, any>>('qualityReports', {})) &&
    !sr.publishRecords.some((r) => r.id === 'qa-r-sched') &&
    sr.publishRecords.some((r) => r.id === 'qa-r-pub'),
  `qkeys=${Object.keys(sr.qualityReports).join(',')} records=${sr.publishRecords.map((r) => r.id).join(',')}`,
)
check(
  'R3 resetArticle：保留标题与平台、写「重置文章：」流水、toast 提示',
  after.title === rArt.title &&
    after.platform === rArt.platform &&
    (sr.recordLogs[0]?.title ?? '').startsWith(`重置文章：${rArt.title}`) &&
    (sr.recordLogs[0]?.status ?? '') === '已完成' &&
    (sr.toast?.text ?? '').includes('已重置为空白草稿'),
  sr.recordLogs[0]?.title ?? '',
)
check('R4 resetArticle：不存在的 id 返回 false', S().resetArticle('ar_not_exist_qa') === false)

// 小红书版：重置同时清空图集卡片；人工复核后状态退回 DRAFT 且 returnCount +1
reset('EDITOR')
const xArt = mkArticle('QA重置-小红书', 'xhs')
useAppStore.setState({
  articles: S().articles.map((a) =>
    a.id === xArt.id
      ? ({
          ...a,
          status: 'HUMAN_REVIEWED',
          returnCount: 0,
          blocks: [{ id: 'bk_x', type: 'paragraph', text: '小红书正文' }],
          xhs: {
            coverTitle: '封面标题',
            tags: ['话题一'],
            cards: [{ id: 'card_1', kind: 'cover', title: '封面' }],
          },
        } as unknown as Article)
      : a,
  ),
})
const xOk = S().resetArticle(xArt.id)
const xa = S().articles.find((a) => a.id === xArt.id)!
check(
  'R5 resetArticle（小红书）：图集卡片清空，封面标题 / 话题保留',
  xOk === true &&
    (xa.xhs?.cards?.length ?? 0) === 0 &&
    xa.xhs?.coverTitle === '封面标题' &&
    (xa.xhs?.tags?.length ?? 0) === 1,
  `cards=${xa.xhs?.cards?.length ?? 0} tags=${(xa.xhs?.tags ?? []).join(',')}`,
)
check(
  'R6 resetArticle：人工复核后退回 DRAFT 且 returnCount +1（退回计数仍生效）',
  xa.status === 'DRAFT' && xa.returnCount === 1,
  `status=${xa.status} returnCount=${xa.returnCount}`,
)

/* ============================================================
 * 6. 源码守卫（结构 / 二次确认 / 只读禁用 / Hook 顺序）
 * ============================================================ */
// 6.1 卡片 Link 区间内不得出现 button / 另一层 <a>
const cardLinkKey = composeSrc.indexOf('to={`/compose/${a.id}`}')
const cardLinkOpen = composeSrc.lastIndexOf('<Link', cardLinkKey)
const cardLinkClose = composeSrc.indexOf('</Link>', cardLinkKey)
const cardLinkInner = cardLinkOpen >= 0 && cardLinkClose > cardLinkOpen ? composeSrc.slice(cardLinkOpen, cardLinkClose) : ''
check(
  'S1 Compose.tsx：卡片 <Link> 内部不含 <button> / 嵌套 <a>（按钮不在可点击链接内）',
  cardLinkKey > 0 && cardLinkOpen >= 0 && cardLinkClose > cardLinkOpen && !/<button/i.test(cardLinkInner) && !/<a[\s>]/i.test(cardLinkInner),
  `open=${cardLinkOpen} close=${cardLinkClose} inner_len=${cardLinkInner.length}`,
)
const clearIdx = composeSrc.indexOf('aria-label="清空正文"')
const delIdx = composeSrc.indexOf('aria-label="删除文章"')
const clearAllIdx = composeSrc.indexOf('aria-label="清空全部文章"')
check(
  'S2 Compose.tsx：卡片「清空正文 / 删除文章」按钮源码位置在 </Link> 之后；页头「清空全部文章」在其之前',
  cardLinkClose > 0 && clearIdx > cardLinkClose && delIdx > cardLinkClose && clearAllIdx > 0 && clearAllIdx < cardLinkOpen,
  `clearAll=${clearAllIdx} linkOpen=${cardLinkOpen} linkClose=${cardLinkClose} clear=${clearIdx} del=${delIdx}`,
)
// 6.2 页头清空按钮受 articles.length > 0 保护
const clearAllBtnBlock = composeSrc.slice(Math.max(0, composeSrc.lastIndexOf('<button', clearAllIdx) - 200), clearAllIdx)
check(
  'S3 Compose.tsx：「清空全部文章」按钮仅在 articles.length > 0 时渲染',
  /articles\.length\s*>\s*0\s*\?/.test(clearAllBtnBlock),
  clearAllBtnBlock.replace(/\s+/g, ' ').slice(-80),
)
// 6.3 三个 ConfirmDialog 的 onConfirm / onCancel 接线
const listBranchEnd = composeSrc.indexOf('const platform = article.platform')
const listBranch = composeSrc.slice(composeSrc.indexOf('if (!article) {'), listBranchEnd)
const dialogs = listBranch.split('<ConfirmDialog').slice(1)
const dlgHas = (needle: string, call: string, cancelCall: string): boolean =>
  dialogs.some((d) => d.slice(0, d.indexOf('/>')) .includes(needle) && d.slice(0, d.indexOf('/>')).includes(`onConfirm={() => {`) && d.slice(0, d.indexOf('/>')).includes(call) && d.slice(0, d.indexOf('/>')).includes(`onCancel={() => ${cancelCall}}`))
check(
  'S4 Compose.tsx：列表页共 3 个 ConfirmDialog（单卡清空 / 单卡删除 / 清空全部）',
  dialogs.length >= 3,
  `dialogs=${dialogs.length}`,
)
check(
  'S5 Compose.tsx：清空正文弹窗 onConfirm=resetArticle(a.id) + onCancel 关闭',
  dialogs.some((d) => {
    const blk = d.slice(0, d.indexOf('/>'))
    return blk.includes('resetArticle(a.id)') && blk.includes('onConfirm={() => {') && blk.includes('onCancel={() => setPendingRow(null)}') && blk.includes('确认清空')
  }),
)
check(
  'S6 Compose.tsx：删除弹窗 onConfirm=deleteArticle(a.id) + onCancel 关闭',
  dialogs.some((d) => {
    const blk = d.slice(0, d.indexOf('/>'))
    return blk.includes('deleteArticle(a.id)') && blk.includes('onConfirm={() => {') && blk.includes('onCancel={() => setPendingRow(null)}') && blk.includes('确认删除')
  }),
)
check(
  'S7 Compose.tsx：清空全部弹窗 onConfirm=clearAllArticles() + onCancel 关闭',
  dialogs.some((d) => {
    const blk = d.slice(0, d.indexOf('/>'))
    return blk.includes('clearAllArticles()') && blk.includes('onConfirm={() => {') && blk.includes('onCancel={() => setClearAllOpen(false)}') && blk.includes('确认清空全部')
  }),
)
check(
  'S8 Compose.tsx：列表页三个操作入口全部 disabled={!writable}（只读禁用）',
  (listBranch.match(/disabled=\{!writable\}/g) ?? []).length >= 3,
  `count=${(listBranch.match(/disabled=\{!writable\}/g) ?? []).length}`,
)
check(
  'S9 Compose.tsx：三个按钮 onClick 仅打开确认弹窗（不直接执行破坏性动作）',
  listBranch.includes("onClick={() => setPendingRow({ id: a.id, kind: 'clear' })}") &&
    listBranch.includes("onClick={() => setPendingRow({ id: a.id, kind: 'delete' })}") &&
    listBranch.includes('onClick={() => setClearAllOpen(true)}'),
)
// 6.4 Hook 顺序：所有 hook 调用必须在 `if (!article)` 早返回之前
const earlyReturnIdx = composeSrc.indexOf('if (!article) {')
const hookAfter = composeSrc
  .slice(earlyReturnIdx)
  .match(/use(State|Effect|Memo|Callback|Ref|LayoutEffect|Reducer|Context)\s*\(/g)
check(
  'S10 Compose.tsx：组件内全部 Hook 调用均位于 `if (!article)` 早返回之前（无 ko 条件式 Hook）',
  earlyReturnIdx > 0 && (hookAfter ?? []).length === 0,
  `earlyReturn=${earlyReturnIdx} hooksAfter=${(hookAfter ?? []).join(',') || 'none'}`,
)
// 6.5 Store 声明与批量作废辅助
check(
  'S11 useAppStore.ts：cancelScheduledMany 只过滤 status=scheduled；withoutKeys 无命中返回原对象',
  /function cancelScheduledMany[\s\S]{0,240}status === 'scheduled' && articleIds\.has\(r\.articleId\)/.test(storeSrc) &&
    /function withoutKeys[\s\S]{0,420}return changed \? next : map/.test(storeSrc),
)
check(
  'S12 useAppStore.ts：clearAllArticles 在只读 / 空库分支均提前返回 0（此前不调用 set）',
  /clearAllArticles: \(\) => \{[\s\S]{0,260}if \(!canWrite\(state\.role\)\)[\s\S]{0,220}return 0[\s\S]{0,260}if \(count === 0\)[\s\S]{0,120}return 0/.test(storeSrc),
)

/* ============================================================
 * 7. SSR 结构验证：真实渲染列表页，确认按钮不在 <a> 内且二次确认弹窗初始不渲染
 * ============================================================ */
try {
  // 说明：zustand v4 的 useSyncExternalStoreWithSelector 在 SSR 下固定读 api.getInitialState()，
  // setState 不会影响服务端快照，因此 SSR 用例以「初始种子状态」为基准做结构断言。
  const initial = (useAppStore as any).getInitialState ? (useAppStore as any).getInitialState() : base
  const initArticles: Article[] = initial.articles
  const renderList = (): string =>
    renderToStaticMarkup(
      createElement(
        MemoryRouter,
        { initialEntries: ['/compose'] },
        createElement(Routes, null, createElement(Route, { path: '/compose', element: createElement(Compose) })),
      ),
    )
  const html = renderList()
  const anchors = html.match(/<a\b[\s\S]*?<\/a>/g) ?? []
  const anchorWithButton = anchors.filter((a) => /<button/i.test(a))
  check(
    'SSR1 列表页真实渲染：卡片链接数=文章数，所有 <a> 内均无 <button>（按钮不在链接内）',
    anchors.length === initArticles.length &&
      anchors.length > 0 &&
      anchorWithButton.length === 0 &&
      initArticles.every((a) => html.includes(`href="/compose/${a.id}"`)),
    `initialArticles=${initArticles.length} anchors=${anchors.length} withButton=${anchorWithButton.length}`,
  )
  check(
    'SSR2 列表页真实渲染：每篇一个「清空正文」+「删除文章」，另有 1 个「清空全部文章」与「新建空白文章」',
    (html.match(/aria-label="清空正文"/g) ?? []).length === initArticles.length &&
      (html.match(/aria-label="删除文章"/g) ?? []).length === initArticles.length &&
      (html.match(/aria-label="清空全部文章"/g) ?? []).length === 1 &&
      html.includes('新建空白文章'),
    `clear=${(html.match(/aria-label="清空正文"/g) ?? []).length} del=${(html.match(/aria-label="删除文章"/g) ?? []).length} all=${(html.match(/aria-label="清空全部文章"/g) ?? []).length}`,
  )
  check(
    'SSR3 列表页初始未确认：不渲染 role="dialog"（三处二次确认弹窗默认关闭）',
    !/role="dialog"/.test(html) && !html.includes('确认清空全部') && !html.includes('确认删除'),
  )
} catch (e) {
  check('SSR 渲染用例执行未抛错', false, String((e as Error)?.stack ?? e).split('\n').slice(0, 3).join(' '))
}

console.log(`==== QA 独立复验：合计 ${pass + fail} 项，通过 ${pass} 项，失败 ${fail} 项 ====`)
if (fail > 0) {
  console.log(failures.join('\n'))
  process.exit(1)
}
