/**
 * QA 白盒审计脚本（Round-2）：验证 store action 层守卫 / 状态机门禁 / 词库归一化 / 缓存失效
 * 运行：npx esbuild .qa/store_audit.ts --bundle --platform=node --format=cjs --outfile=.qa/store_audit.cjs && node .qa/store_audit.cjs
 * 约定：PASS = 符合预期（缺陷已修复 / 守卫生效）
 */
import { canWrite, useAppStore } from '../src/store/useAppStore'

const out: string[] = []
const say = (ok: boolean, name: string, detail = ''): void => {
  out.push(`${ok ? 'PASS' : 'FAIL'} | ${name}${detail ? ` | ${detail}` : ''}`)
}
const S = () => useAppStore.getState()
const art = (id: string) => useAppStore.getState().articles.find((a) => a.id === id)!
const st = (id: string) => art(id).status
const reset = () => {
  S().setRole('ADMIN')
  S().resetAllData()
  S().setRole('ADMIN')
}
const toastTxt = () => S().toast?.text ?? ''
const snap = () =>
  JSON.stringify({
    a: S().articles,
    t: S().topics,
    r: S().publishRecords,
    l: S().recordLogs,
    w: S().complianceWords,
    im: S().images,
    pr: S().platformRules,
    b: S().brand,
    br: S().recycleBin,
    ai: S().aiLabelEnabled,
    tpl: S().aiLabelTemplate,
    ds: S().defaultStyleId,
    m: S().metrics,
    refs: S().references,
  })

/* 0. canWrite / 角色矩阵 */
{
  say(
    canWrite('ADMIN') && canWrite('EDITOR') && !canWrite('VIEWER'),
    'canWrite 角色矩阵（ADMIN/EDITOR 可写，VIEWER 只读）',
    `ADMIN=${canWrite('ADMIN')} EDITOR=${canWrite('EDITOR')} VIEWER=${canWrite('VIEWER')}`,
  )
}

/* 1. VIEWER 下全量写 action 均应被拒绝（状态完全不变） */
{
  reset()
  const before = snap()
  S().setRole('VIEWER')
  const monthly = art('ar_monthly_plan')
  const fid = monthly.facts[0]?.id ?? 'x'
  S().updateArticle('ar_fund_vs_sec', { title: 'VIEWER 越权标题' })
  S().updateBlocks('ar_fund_vs_sec', [{ id: 'bx', type: 'paragraph', text: '越权' }])
  S().deleteArticle('ar_fund_vs_sec')
  S().setArticleStyle('ar_fund_vs_sec', 'business-classic')
  S().updateXhs('ar_fund_vs_sec', { tags: ['x'] })
  S().revertToDraft('ar_campus_first_year')
  S().addFact('ar_fund_vs_sec')
  S().updateFact('ar_monthly_plan', fid, { claim: '越权修改论断' })
  S().removeFact('ar_monthly_plan', fid)
  S().runFactCheck('ar_fund_vs_sec')
  S().runCompliance('ar_monthly_plan')
  S().submitHumanReview('ar_campus_first_year')
  S().markReady('ar_campus_first_year')
  S().rejectArticle('ar_campus_first_year')
  S().schedulePublish('ar_monthly_plan', '2026-12-31 09:00')
  S().markPublished('ar_monthly_plan')
  S().generateShare('ar_campus_first_year')
  S().revokeShare('ar_campus_first_year')
  S().addMetric({ articleId: 'ar_monthly_plan', title: 'x', platform: 'wechat', date: '2026-12-19', fields: { reads: 1 } })
  S().addLog('系统', 'VIEWER 越权流水')
  S().deleteLogs(['x'])
  S().cleanLogsOlderThan(30)
  S().cleanIgnoredTopics()
  S().restoreFromRecycle(['x'])
  S().purgeFromRecycle(['x'])
  S().emptyRecycle()
  S().clearAllLogs()
  S().adoptTopic(art('ar_monthly_plan').topicId ?? 'x')
  S().ignoreTopic(art('ar_monthly_plan').topicId ?? 'x')
  S().deleteTopic(art('ar_monthly_plan').topicId ?? 'x')
  S().addComplianceWord('越权词', '测试', 'block')
  S().removeComplianceWord('保本保息', '高危词')
  S().setAiLabel(false)
  S().setBrand({ name: '越权品牌' })
  S().updatePlatformRule('x', '1')
  S().setDefaultStyle('business-classic')
  S().addImage('https://example.com/x.png')
  S().resetAllData()
  const after = snap()
  say(after === before, 'VIEWER 下所有写 action 均被守卫拦截（文章/词库/设置/流水等零变化）', `状态一致=${after === before}`)
  S().setRole('ADMIN')
}

/* 2. updateArticle 只接受内容白名单字段：status / returnCount / facts 注入无效 */
{
  reset()
  const target = art('ar_monthly_plan')
  const facts0 = target.facts.length
  S().updateArticle(target.id, { status: 'PUBLISHED', returnCount: 99, facts: [] } as never)
  const after = art(target.id)
  say(
    after.status === 'READY' && after.returnCount === 0 && after.facts.length === facts0,
    'updateArticle 不能改 status/returnCount/facts（白名单过滤）',
    `status=${after.status} returnCount=${after.returnCount} facts=${after.facts.length}(原 ${facts0})`,
  )
}

/* 3. updateArticle 合法内容字段改 READY 文章 → 回退 DRAFT + rc1 */
{
  const target = art('ar_monthly_plan')
  S().updateArticle(target.id, { title: '银行人的月度学习计划（QA 改标题）' })
  const after = art(target.id)
  say(
    after.status === 'DRAFT' && after.returnCount === 1 && after.compliance === undefined && after.fingerprint === undefined,
    'READY 文章 updateArticle 改标题 → DRAFT + returnCount1 + 清 compliance/fingerprint',
    `status=${after.status} rc=${after.returnCount} compliance=${after.compliance} fingerprint=${after.fingerprint}`,
  )
}

/* 4. createArticle 白名单：注入 status / returnCount / facts / compliance 均被忽略 */
{
  reset()
  const a = S().createArticle({
    title: 'QA-直接创建已发布文章',
    platform: 'wechat',
    status: 'PUBLISHED',
    returnCount: 99,
    compliance: { level: 'pass', hits: [] },
    fingerprint: 'abc',
    shareToken: 'evil-token',
  } as never)!
  say(
    a.status === 'DRAFT' && a.returnCount === 0 && a.facts.length === 0 && a.compliance === undefined && a.id.startsWith('ar_'),
    'createArticle 白名单：新文章必为 DRAFT / rc0 / 0 事实 / 无合规缓存',
    `status=${a.status} rc=${a.returnCount} facts=${a.facts.length} compliance=${a.compliance} id=${a.id}`,
  )
}

/* 5. submitHumanReview 状态白名单：PUBLISHED / SCHEDULED 不可被打回 HUMAN_REVIEWED */
{
  reset()
  const r1 = S().submitHumanReview('ar_branch_to_hq')
  const s1 = st('ar_branch_to_hq')
  const r2 = S().submitHumanReview('ar_afp_cfp')
  const s2 = st('ar_afp_cfp')
  say(
    r1 === false && s1 === 'PUBLISHED' && r2 === false && s2 === 'SCHEDULED',
    'submitHumanReview 拒绝 PUBLISHED/SCHEDULED（状态不被篡改）',
    `PUBLISHED 返回=${r1} 状态=${s1}；SCHEDULED 返回=${r2} 状态=${s2}；toast=${toastTxt()}`,
  )
}

/* 6. updateFact：改 claim/source 未传 status → 自动降级 unverified；显式 status 才可 verified */
{
  reset()
  const a = S().createArticle({ title: 'QA-事实降级测试', platform: 'wechat' })!
  S().addFact(a.id)
  const fid = art(a.id).facts[0].id
  const defaultStatus = art(a.id).facts[0].status
  S().updateFact(a.id, fid, { claim: '论断A', sourceName: '来源A', sourceUrl: 'https://example.com', status: 'verified' })
  const sAfterVerify = art(a.id).facts[0].status
  S().updateFact(a.id, fid, { claim: '论断A-被修改' })
  const sAfterEdit = art(a.id).facts[0].status
  S().updateFact(a.id, fid, { status: 'verified' })
  const sAfterRecheck = art(a.id).facts[0].status
  say(
    defaultStatus === 'unverified' && sAfterVerify === 'verified' && sAfterEdit === 'unverified' && sAfterRecheck === 'verified',
    'updateFact：新增默认 unverified；改 claim 自动降级；显式 status 可再核实',
    `默认=${defaultStatus} 显式核实=${sAfterVerify} 改claim后=${sAfterEdit} 再核实=${sAfterRecheck}`,
  )
}

/* 7. 词库归一化：空格/分隔符绕过已修复，「最近/最后」不再误伤 */
{
  reset()
  const wordsHasSingleZui = S().complianceWords.some((w) => w.word === '最')
  const a = S().createArticle({
    title: 'QA-词库归一化测试',
    platform: 'wechat',
    blocks: [
      { id: 'b1', type: 'paragraph', text: '本产品保本 保息，稳赚不赔。' },
      { id: 'b2', type: 'paragraph', text: '本产品保 本 保 息。' },
    ],
  })!
  const r1 = S().runCompliance(a.id)
  const hits1 = (r1?.hits ?? []).map((h) => h.word)
  const hitBaoben = hits1.filter((w) => w === '保本保息').length >= 1 || hits1.includes('保本保息')
  const hitZhuan = hits1.includes('稳赚不赔')
  // 正常词「最近 / 最后」不误伤
  S().updateBlocks(a.id, [{ id: 'b3', type: 'paragraph', text: '最近很多同学问考证顺序怎么排，最后再决定是否报名。' }])
  const r2 = S().runCompliance(a.id)
  const hits2 = (r2?.hits ?? []).map((h) => h.word)
  say(
    !wordsHasSingleZui && r1?.level === 'block' && hitBaoben && hitZhuan && r2?.level !== 'block' && hits2.length === 0,
    '词库归一化：保本 保息 / 保 本 保 息 命中 block；最近/最后 0 命中；词库无单字「最」',
    `单字最存在=${wordsHasSingleZui}；空格文本 level=${r1?.level} hits=${JSON.stringify(hits1)}；「最近/最后」level=${r2?.level} hits=${JSON.stringify(hits2)}`,
  )
}

/* 8. 词库变更 → 全站 compliance/fingerprint 缓存清空；重复词 / 非管理员被拒 */
{
  reset()
  S().runCompliance('ar_monthly_plan') // 产生 compliance 缓存
  const cachedBefore = art('ar_monthly_plan').compliance !== undefined
  const adminDup = S().addComplianceWord('银行', '测试组', 'block')
  const clearedAfterAdd = S().articles.every((a) => a.compliance === undefined && a.fingerprint === undefined)
  S().removeComplianceWord('银行', '测试组')
  const clearedAfterRemove = S().articles.every((a) => a.compliance === undefined && a.fingerprint === undefined)
  // 重复词（种子词条）
  const first = S().complianceWords[0]
  const lenBefore = S().complianceWords.length
  const dup = S().addComplianceWord(first.word, first.group, first.level)
  const wordsAfterDup = S().complianceWords.length
  S().setRole('EDITOR')
  const nonAdmin = S().addComplianceWord('非管理员词', '测试组', 'warn')
  const wordsAfterNonAdmin = S().complianceWords.length
  S().setRole('ADMIN')
  say(
    cachedBefore && adminDup && clearedAfterAdd && clearedAfterRemove && dup === false && wordsAfterDup === lenBefore
      && nonAdmin === false && wordsAfterNonAdmin === lenBefore,
    '词库增删使全站 compliance/fingerprint 失效；重复词/EDITOR 添加被拒',
    `加词前有缓存=${cachedBefore} add=${adminDup} 加后全清=${clearedAfterAdd} 删后全清=${clearedAfterRemove} 重复词=${dup} 非管理员=${nonAdmin}`,
  )
}

/* 9. 正常全链路：DRAFT→FACT_CHECKED→COMPLIANCE_PASSED→HUMAN_REVIEWED→READY→SCHEDULED→PUBLISHED */
{
  reset()
  const a = S().createArticle({
    title: 'QA-全链路门禁测试',
    platform: 'wechat',
    blocks: [{ id: 'b1', type: 'paragraph', text: '这是一段合规的测试正文。' }],
  })!
  S().addFact(a.id)
  const fid = art(a.id).facts[0].id
  S().updateFact(a.id, fid, { claim: '测试论断', sourceName: '权威来源', sourceUrl: 'https://example.com', status: 'verified' })
  const rfc = S().runFactCheck(a.id)
  const s1 = st(a.id)
  S().runCompliance(a.id)
  const s2 = st(a.id)
  const sub = S().submitHumanReview(a.id)
  const s3 = st(a.id)
  const ready = S().markReady(a.id)
  const s4 = st(a.id)
  const sched = S().schedulePublish(a.id, '2026-12-31 09:00')
  const s5 = st(a.id)
  const pub = S().markPublished(a.id)
  const s6 = st(a.id)
  const records = S().publishRecords.filter((r) => r.articleId === a.id)
  const pubRec = records.filter((r) => r.status === 'published').map((r) => r.platform)
  say(
    rfc.ok && s1 === 'FACT_CHECKED' && s2 === 'COMPLIANCE_PASSED' && sub && s3 === 'HUMAN_REVIEWED'
      && ready && s4 === 'READY' && sched && s5 === 'SCHEDULED' && pub && s6 === 'PUBLISHED' && pubRec.includes('wechat'),
    '正常全链路状态机完整迁移且无悬挂记录',
    `状态链 DRAFT→${s1}→${s2}→${s3}→${s4}→${s5}→${s6}；records=${JSON.stringify(records.map((r) => r.status))}`,
  )
  // 已发布文章不可被退回 / 不可再次提交复核
  const rs = S().submitHumanReview(a.id)
  S().rejectArticle(a.id)
  say(rs === false && st(a.id) === 'PUBLISHED', '已发布文章：提交人工复核/退回修改均被拒绝', `返回=${rs} 状态=${st(a.id)} toast=${toastTxt()}`)
}

/* 10. 出口门禁：词库新增高危词后 READY 文章排期/标记发布被实时复检拦截 */
{
  reset()
  S().addComplianceWord('银行', '测试组', 'block')
  const id = 'ar_monthly_plan'
  const st0 = st(id)
  const sched = S().schedulePublish(id, '2026-12-31 09:00')
  const tSched = toastTxt()
  const pub = S().markPublished(id)
  const tPub = toastTxt()
  say(
    st0 === 'READY' && sched === false && tSched.includes('命中高危词') && pub === false && tPub.includes('命中高危词') && st(id) === 'READY',
    'READY 文章在词库加「银行」后：排期与标记发布均被实时复检拦截（不读缓存）',
    `状态=${st(id)} schedule=${sched} toast=${tSched}；publish=${pub} toast=${tPub}`,
  )
}

/* 11. AI 标识关闭的新文章：markReady 被门禁拒绝（需开启 AI 标识） */
{
  reset()
  S().setAiLabel(false)
  const a = S().createArticle({ title: 'QA-AI标识门禁测试', platform: 'wechat' })!
  const ai = art(a.id).aiLabel
  S().addFact(a.id)
  const fid = art(a.id).facts[0].id
  S().updateFact(a.id, fid, { claim: '论断', sourceName: '来源', sourceUrl: 'https://example.com', status: 'verified' })
  S().runFactCheck(a.id)
  S().runCompliance(a.id)
  const sub = S().submitHumanReview(a.id)
  const s1 = st(a.id)
  const ready = S().markReady(a.id)
  const tReady = toastTxt()
  say(
    ai === false && sub && s1 === 'HUMAN_REVIEWED' && ready === false && tReady.includes('AI') && st(a.id) === 'HUMAN_REVIEWED',
    'aiLabel=关的文章：可提交复核但 markReady 被拒（需开启 AI 辅助生成标识）',
    `aiLabel=${ai} submit=${sub} 状态=${s1} markReady=${ready} toast=${tReady} 终态=${st(a.id)}`,
  )
  S().setAiLabel(true)
}

/* 12. 无事实：submitHumanReview 被拒；0 事实文章不可排期 */
{
  reset()
  const a = S().createArticle({ title: 'QA-零事实测试', platform: 'wechat' })!
  const sub = S().submitHumanReview(a.id)
  const t1 = toastTxt()
  const sched = S().schedulePublish(a.id, '2026-12-31 09:00')
  say(
    sub === false && t1.includes('尚未添加事实论断') && st(a.id) === 'DRAFT' && sched === false,
    '0 事实文章：提交人工复核与排期均被拒（factsReady 门禁）',
    `submit=${sub} toast=${t1} schedule=${sched} 状态=${st(a.id)}`,
  )
}

/* 13. rejectArticle：仅 HUMAN_REVIEWED/READY 可退回；REJECTED 连点不递增；上限 3 */
{
  reset()
  const a = S().createArticle({ title: 'QA-退回次数测试', platform: 'wechat' })!
  S().addFact(a.id)
  const fid = art(a.id).facts[0].id
  S().updateFact(a.id, fid, { claim: '论断', sourceName: '来源', sourceUrl: 'https://example.com', status: 'verified' })
  S().runFactCheck(a.id)
  S().runCompliance(a.id)
  S().submitHumanReview(a.id)
  S().rejectArticle(a.id)
  const c1 = art(a.id).returnCount
  const s1 = st(a.id)
  S().rejectArticle(a.id) // REJECTED 下连点 → 应无效
  const c1b = art(a.id).returnCount
  const s1b = st(a.id)
  S().submitHumanReview(a.id)
  const s2 = st(a.id)
  S().rejectArticle(a.id)
  const c2 = art(a.id).returnCount
  S().submitHumanReview(a.id)
  S().rejectArticle(a.id)
  const c3 = art(a.id).returnCount
  const t3 = toastTxt()
  say(
    s1 === 'REJECTED' && c1 === 1 && s1b === 'REJECTED' && c1b === 1 && s2 === 'HUMAN_REVIEWED' && c2 === 2 && c3 === 3
      && t3.includes('已终止') && t3.includes('3 次'),
    'rejectArticle：REJECTED 连点无效；重新提交复核后计数递增；第 3 次提示已终止',
    `第1次 rc=${c1} 连点后 rc=${c1b}；第2次=${c2}；第3次=${c3} toast=${t3}`,
  )
}

/* 14. revertToDraft：SCHEDULED 文章 → DRAFT + rc1 + 排期记录作废 */
{
  reset()
  const id = 'ar_afp_cfp'
  const st0 = st(id)
  const rec0 = S().publishRecords.filter((r) => r.articleId === id && r.status === 'scheduled').length
  S().revertToDraft(id)
  const rec1 = S().publishRecords.filter((r) => r.articleId === id && r.status === 'scheduled').length
  say(
    st0 === 'SCHEDULED' && st(id) === 'DRAFT' && art(id).returnCount === 1 && rec0 === 1 && rec1 === 0,
    'revertToDraft：SCHEDULED → DRAFT + rc1 + 排期记录作废',
    `状态 ${st0}→${st(id)} rc=${art(id).returnCount} 排期记录 ${rec0}→${rec1}`,
  )
}

/* 15. setAiLabel 布尔兜底：非 true 一律视为关闭 */
{
  reset()
  S().setAiLabel(undefined as unknown as boolean)
  const a1 = S().aiLabelEnabled
  S().setAiLabel('yes' as unknown as boolean)
  const a2 = S().aiLabelEnabled
  S().setAiLabel(true)
  const a3 = S().aiLabelEnabled
  say(a1 === false && a2 === false && a3 === true, 'setAiLabel 布尔兜底（undefined/"yes" 不把开关写坏）', `undefined→${a1} "yes"→${a2} true→${a3}`)
}

const failed = out.filter((l) => l.startsWith('FAIL'))
console.log(out.join('\n'))
console.log(`\n==== Round-2 白盒审计 ${out.length} 项，FAIL（缺陷/守卫失效）${failed.length} 项 ====`)
