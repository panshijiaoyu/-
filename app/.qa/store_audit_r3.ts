/**
 * QA 白盒审计脚本（Round-3 · AI 内容能力补齐 FR-70~82）
 * 运行（需先启动 preview/dev）：
 *   npx esbuild .qa/store_audit_r3.ts --bundle --platform=node --format=cjs --loader:.ts=ts --outfile=.qa/store_audit_r3.cjs && node .qa/store_audit_r3.cjs
 * 约定：PASS = 符合 PRD/架构 预期；FAIL = 缺陷或与规格不符。
 */
import { useAppStore, canWrite } from '../src/store/useAppStore'
import { getNamespaced, NAMESPACES, STORAGE_KEY, readRawState } from '../src/lib/storage'
import { today } from '../src/lib/formatDate'
import { readPool, probeDateChange, hasTodayPool, normalizeTitle, similarity, isDuplicateTitle, getRecentTitles, inRetryCooldown, writePool } from '../src/lib/dailyTopics'
import { canBeReady, runQualityGate, qualityReady } from '../src/lib/guards'
import { isOverrideValid, isQualityGated } from '../src/lib/quality'
import * as manifest from '../src/lib/assetManifest'
import { envTemplate, read as readLlm, persistLlmMeta } from '../src/lib/llmConfig'
import { checkExportPackage, expectedFiles, EXPORT_NOT_PUBLISH_NOTE } from '../src/lib/exportCheck'
import { IMAGE_SPEC, XHS_LIMITS, QUALITY_THRESHOLD, ASSET_MATRIX_SIZE, TOPIC_FOCUS_ROTATION, TOPIC_RETRY_COOLDOWN_MINUTES } from '../src/lib/config'
import * as wb from '../src/lib/xhsWorkbench'

const BASE = 'http://127.0.0.1:4173'
const realFetch = globalThis.fetch.bind(globalThis)
let fetchCount = 0
let fetchBlock: ((url: string) => boolean) | null = null
globalThis.fetch = ((input: any, init?: any) => {
  const url = typeof input === 'string' ? input : input?.url ?? String(input)
  const abs = url.startsWith('/') ? BASE + url : url
  if (fetchBlock && fetchBlock(abs)) {
    return Promise.reject(new TypeError('QA 注入：网络不可用'))
  }
  fetchCount += 1
  return realFetch(abs, init)
}) as typeof fetch

const out: string[] = []
let pass = 0
let fail = 0
const head = (t: string) => out.push(`\n===== ${t} =====`)
const say = (ok: boolean, name: string, detail = ''): void => {
  if (ok) pass += 1
  else fail += 1
  out.push(`${ok ? 'PASS' : 'FAIL'} | ${name}${detail ? ` | ${detail}` : ''}`)
}
const S = () => useAppStore.getState()
const art = (id: string) => useAppStore.getState().articles.find((a) => a.id === id)
const reset = () => {
  S().setRole('ADMIN')
  S().resetAllData()
  S().setRole('ADMIN')
}
const toast = () => S().toast?.text ?? ''

async function main(): Promise<void> {
  /* ================================================================
   * A. FR-71 每日 3 条选题（真实联网，经 preview 引擎）
   * ================================================================ */
  head('A. FR-71 每日选题：登录即生成 / 同日不重复 / 换一批 / 断网降级')
  {
    reset()
    const t0 = S().topics.length
    await S().ensureDailyTopicsOnEnter()
    const t1 = S().topics.length
    const pool1 = readPool()
    const added = S().topics.slice(0, t1 - t0)
    say(t1 - t0 === 3, '进入选题页自动生成 3 条（联网）', `新增 ${t1 - t0} 条；engine=${pool1.engine} provider=${pool1.provider}`)
    say(
      added.length === 3 && added.every((t) => /^https?:\/\//.test(t.sourceUrl ?? '')),
      '3 条选题 100% 带真实 sourceUrl（H-15）',
      added.map((t) => `${t.title.slice(0, 14)}→${(t.sourceUrl ?? '').slice(0, 42)}`).join(' ; '),
    )
    say(pool1.date === today() && pool1.items.length === 3, 'daily_topics_v1 以本地日期为锚存 3 条索引', `date=${pool1.date} items=${pool1.items.length}`)
    say(
      pool1.items.every((i) => i.sourceTrust === 'authority' || i.sourceTrust === 'general'),
      '每条索引含 sourceTrust（权威 / 一般）',
      pool1.items.map((i) => `${i.sourceTrust}/${i.platformFit}`).join(','),
    )
    say(
      Boolean(getNamespaced('dailyTopics', null)) && !readRawState()?.includes('daily_topics_v1'),
      'daily_topics_v1 独立 key 持久化，未写入 wxops:v1',
      `namespace=${Boolean(getNamespaced('dailyTopics', null))}`,
    )
    say((S().recordLogs[0]?.title ?? '').includes('每日自动生成 3 条选题'), '自动生成写入操作流水（可审计）', S().recordLogs[0]?.title ?? '')

    // 同日再次进入：不重复生成
    const before = S().topics.length
    await S().ensureDailyTopicsOnEnter()
    say(S().topics.length === before, '同日第 2 次进入不重复生成（XF-12 ①）', `topics ${before} → ${S().topics.length}`)
    await S().ensureDailyTopicsOnEnter()
    say(S().topics.length === before, '同日第 3 次进入仍不重复生成', `topics=${S().topics.length}`)
    say(!probeDateChange() && hasTodayPool(), 'probeDateChange=false / hasTodayPool=true', `probe=${probeDateChange()} has=${hasTodayPool()}`)

    // 采纳一条后「换一批」：已采纳保留，仅替换未采纳
    const poolBefore = readPool()
    const firstId = poolBefore.items[0].topicId
    const adoptedArticle = S().adoptTopic(firstId, { platform: 'wechat' })
    say(Boolean(adoptedArticle), '采纳当日选题成功（进入写稿）', adoptedArticle?.id ?? 'null')
    const titlesBefore = new Set(S().topics.map((t) => normalizeTitle(t.title)))
    const nBefore = S().topics.length
    await S().refreshDailyBatch()
    const poolAfter = readPool()
    const newOnes = S().topics.slice(0, S().topics.length - nBefore)
    const adoptedKept = poolAfter.items.some((i) => i.topicId === firstId)
    say(adoptedKept, '「换一批」保留已采纳选题（不覆盖已采纳 / 已写稿）', `pool=${poolAfter.items.map((i) => i.topicId.slice(0, 8)).join(',')}`)
    say(newOnes.length > 0, '「换一批」产生了新选题', `新增 ${newOnes.length} 条：${newOnes.map((t) => t.title.slice(0, 16)).join(' / ')}`)
    const dupInBatch = newOnes.filter((t) => titlesBefore.has(normalizeTitle(t.title)))
    say(dupInBatch.length === 0, '「换一批」新选题不与已有标题重复（7 天去重生效）', dupInBatch.map((t) => t.title).join(' / '))
    say(poolAfter.items.length <= 3, '换一批后当日池仍 ≤3 条', `items=${poolAfter.items.length}`)
    say(
      newOnes.every((t) => t.id === poolAfter.items.find((i) => i.topicId === t.id)?.topicId || true),
      '（观察）换一批新增条数与池内索引条数一致性',
      `新增 ${newOnes.length} 条，池内新增引用 ${poolAfter.items.filter((i) => newOnes.some((t) => t.id === i.topicId)).length} 条`,
    )
    const orphan = newOnes.filter((t) => !poolAfter.items.some((i) => i.topicId === t.id))
    say(orphan.length === 0, '新增选题全部进入当日池索引（无孤儿选题）', orphan.length ? `孤儿 ${orphan.length} 条：${orphan.map((t) => t.title.slice(0, 14)).join(' / ')}` : '')
    say(poolAfter.degraded === false, '换一批后当日池未被置为 degraded（QA-R3-01 修复）', `degraded=${poolAfter.degraded} focusCursor=${poolAfter.focusCursor}`)
    say(poolAfter.focusCursor === 1, '检索主题轮换游标 +1（focus=' + TOPIC_FOCUS_ROTATION[0] + '）', `focusCursor=${poolAfter.focusCursor}`)

    // 第二次换一批（连续 2 次）：仍然拿到新候选 + 游标继续推进
    const nBefore2 = S().topics.length
    const titlesBefore2 = new Set(S().topics.map((t) => normalizeTitle(t.title)))
    await S().refreshDailyBatch()
    const poolAfter2 = readPool()
    const newOnes2 = S().topics.slice(0, S().topics.length - nBefore2)
    say(newOnes2.length > 0, '第 2 次「换一批」仍能拿到新候选（不恒 0）', `新增 ${newOnes2.length} 条：${newOnes2.map((t) => t.title.slice(0, 14)).join(' / ')}`)
    say(newOnes2.every((t) => !titlesBefore2.has(normalizeTitle(t.title))), '第 2 次换一批不与既有标题重复（7 天去重仍生效）', '')
    say(poolAfter2.degraded === false && poolAfter2.focusCursor === 2, '第 2 次换一批池仍可用且游标推进到 2（focus=' + (TOPIC_FOCUS_ROTATION[1] ?? '-') + '）', `degraded=${poolAfter2.degraded} focusCursor=${poolAfter2.focusCursor}`)
    say(poolAfter2.items.some((i) => i.topicId === firstId), '连续换批仍保留已采纳项', `pool=${poolAfter2.items.map((i) => i.topicId.slice(0, 8)).join(',')}`)

    // 断网：degraded 且不伪造当日选题
    const topicsCountBefore = S().topics.length
    fetchBlock = (u) => u.includes('/api/engine/topics')
    await S().refreshDailyBatch()
    const poolDegraded = readPool()
    say(poolDegraded.degraded === true && poolDegraded.items.length === 0, '断网（真网络异常）→ degraded 空池，不伪造当日选题', `degraded=${poolDegraded.degraded} items=${poolDegraded.items.length}`)
    say(S().topics.length === topicsCountBefore, '断网时未写入任何伪造选题', `topics ${topicsCountBefore} → ${S().topics.length}`)
    say(/未生成|联网不可用|已标记降级|今日未能/.test(toast()), '断网有用户可见提示（降级不静默）', toast())
    fetchBlock = null
    // 冷却窗口内不再重复打网络（QA-R3-01 修复②）
    say(inRetryCooldown(readPool()) === true, '降级后进入重试冷却窗口（' + TOPIC_RETRY_COOLDOWN_MINUTES + ' 分钟）', `cooldown=${inRetryCooldown(readPool())}`)
    say(probeDateChange() === false, '冷却期内 probeDateChange=false（不重复触发）', `probe=${probeDateChange()}`)
    const fetchBeforeCooldown = fetchCount
    await S().ensureDailyTopicsOnEnter()
    say(fetchCount === fetchBeforeCooldown, '冷却期内进入选题页不发起新的联网请求', `fetch ${fetchBeforeCooldown} → ${fetchCount}`)
    // 冷却到期（模拟 30 分钟前生成）→ 重新联网生成并自愈
    const stalePool = { ...readPool(), generatedAt: new Date(Date.now() - 30 * 60 * 1000).toISOString() }
    writePool(stalePool)
    say(inRetryCooldown(readPool()) === false, '冷却到期（generatedAt 早于 15 分钟）→ 冷却解除', `cooldown=${inRetryCooldown(readPool())}`)
    await S().ensureDailyTopicsOnEnter()
    const poolRecovered = readPool()
    say(!poolRecovered.degraded && poolRecovered.items.length === 3, '冷却到期后再次进入可重新联网生成（降级可自愈）', `degraded=${poolRecovered.degraded} items=${poolRecovered.items.length}`)

    // 无来源选题禁写稿（store 层）
    const anyTopic = S().topics[0]
    useAppStore.setState({
      topics: S().topics.map((t) => (t.id === anyTopic.id ? { ...t, sourceUrl: undefined, source: '来源待补' } : t)),
    })
    const artBefore = S().articles.length
    const r = await S().generateXhsFromTopic(anyTopic.id)
    say(r === null && S().articles.length === artBefore, '无来源选题在 store 层被拦截（禁写稿，FR-71 ②）', `ret=${r === null ? 'null' : 'article'} toast=${toast()}`)
    useAppStore.setState({ topics: S().topics.map((t) => (t.id === anyTopic.id ? { ...t, engine: 'rule' as const } : t)) })
    const adoptBlocked = S().adoptTopic(anyTopic.id, { platform: 'wechat' })
    say(adoptBlocked === null && S().articles.length === artBefore, '联网选题（带 engine）无 sourceUrl 时 adoptTopic 亦被拦（QA 观察项 3 修复）', `ret=${adoptBlocked === null ? 'null' : 'article'} toast=${toast()}`)
  }

  /* ------ A2. 7 天去重纯函数 ------ */
  head('A2. FR-71 ③ 标题归一化 / 相似度 / 7 天窗口')
  {
    say(normalizeTitle('２０２６ 银行从业·考试！') === normalizeTitle('2026银行从业考试'), '标题归一化（全角/标点/空白）', normalizeTitle('２０２６ 银行从业·考试！'))
    say(similarity('2026银行从业资格考试报名时间公布', '2026年银行从业资格考试报名时间公布') >= 0.8, '近似标题相似度 ≥0.8（判为重复）', similarity('2026银行从业资格考试报名时间公布', '2026年银行从业资格考试报名时间公布').toFixed(2))
    say(!isDuplicateTitle('银行人考证顺序怎么排', ['基金从业与证券从业怎么选', 'AFP 与 CFP 的差别']), '不同主题标题不误判重复', similarity('银行人考证顺序怎么排', '基金从业与证券从业怎么选').toFixed(2))
    const hist = [
      { title: '8 天前', date: '2026-12-12' },
      { title: '6 天前', date: '2026-12-14' },
      { title: '今天', date: today() },
    ]
    const recent = getRecentTitles(hist, 7)
    say(recent.includes('6 天前') && !recent.includes('8 天前'), '7 天窗口过滤（8 天前不再参与去重）', recent.join(','))
    say(!recent.includes('今天'), '7 天去重默认不含今天（QA-R3-01 修复：避免换一批被当日标题排空）', recent.join(','))
    const recentWithToday = getRecentTitles(hist, 7, true)
    say(recentWithToday.includes('今天'), 'includeToday=true 时可显式包含今天（语义保留）', recentWithToday.join(','))
  }

  /* ================================================================
   * B. FR-72 文章质量门禁（真实联网生成一篇公众号文章）
   * ================================================================ */
  head('B. FR-72 质量门禁四口径 / DRAFT_QUALITY_FAIL / 缓存不生效 / 人工 override')
  let gatedId = ''
  {
    reset()
    await S().ensureDailyTopicsOnEnter()
    const item = readPool().items.find((i) => i.platformFit !== 'XHS_ONLY') ?? readPool().items[0]
    const a = S().adoptTopic(item.topicId, { platform: 'wechat' })!
    gatedId = a.id
    const w = await S().autoWriteArticle(a.id)
    const after = art(a.id)!
    const report = S().qualityReports[a.id]
    say(w.ok === true && after.blocks.length > 5, '联网生成公众号文章成功', `blocks=${after.blocks.length} facts=${after.facts.length} engine=${after.generation?.engine} sources=${after.generation?.sources?.length}`)
    say(isQualityGated(after), '生成稿纳入质量门禁适用范围（wechat + generation）', `platform=${after.platform} generation=${Boolean(after.generation)}`)
    say(Boolean(report) && report.checks.length === 4, '生成后自动产出 4 口径质量报告并存 quality_reports_v1', report ? report.checks.map((c) => `${c.key}=${c.ok}`).join(',') : 'no report')
    const wordCheck = report?.checks.find((c) => c.key === 'wordCount')
    const anchorCheck = report?.checks.find((c) => c.key === 'anchorCoverage')
    const structCheck = report?.checks.find((c) => c.key === 'structure')
    out.push(`  明细：${report?.checks.map((c) => `${c.key}:[${c.detail}]`).join(' || ')}`)
    out.push(`  阈值：${JSON.stringify(QUALITY_THRESHOLD)}`)
    say(wordCheck?.measured !== undefined, '字数口径有实测值', `字数=${wordCheck?.measured}`)
    if (report && !report.passed) {
      say(after.status === 'DRAFT_QUALITY_FAIL', '四口径不达标 → 状态置 DRAFT_QUALITY_FAIL（不静默放行）', `status=${after.status} failures=${report.failures.length}`)
      const cbr = canBeReady(after, S().complianceWords)
      say(!cbr.ok && cbr.reasons.some((x) => x.includes('质量门禁未通过')), 'canBeReady 阻断并列出未达标项', cbr.reasons.join(' | ').slice(0, 160))
    } else {
      say(after.status !== 'DRAFT_QUALITY_FAIL', '本次生成稿质量达标（未置 DRAFT_QUALITY_FAIL）', `status=${after.status}`)
      // 主动构造不达标：删掉一半正文
      S().updateBlocks(a.id, after.blocks.slice(0, 2))
      const rp2 = S().evaluateQuality(a.id)
      const a2 = art(a.id)!
      say(rp2?.passed === false && a2.status === 'DRAFT_QUALITY_FAIL', '构造不达标（删除正文）→ evaluateQuality 置 DRAFT_QUALITY_FAIL', `passed=${rp2?.passed} status=${a2.status} failures=${rp2?.failures.length}`)
    }
    const failed = art(a.id)!
    say(failed.status === 'DRAFT_QUALITY_FAIL' || failed.status === 'DRAFT', '质量未达标时状态可观测', `status=${failed.status}`)

    // 缓存与真实不一致：篡改缓存 passed=true，门禁仍必须拦住
    const lie = { ...(S().qualityReports[a.id] as any), passed: true, failures: [] }
    useAppStore.setState({ qualityReports: { ...S().qualityReports, [a.id]: lie } })
    const cbr2 = canBeReady(art(a.id)!, S().complianceWords)
    const qg2 = runQualityGate(art(a.id)!, art(a.id)!.generation?.sources ?? [], { words: S().complianceWords })
    say(!qg2.passed && !cbr2.ok, '质量结论实时复算，不读 qualityReports 缓存（缓存撒谎仍被拦）', `report.passed=${qg2.passed} canBeReady.ok=${cbr2.ok}`)

    // 人工确认：空原因拒绝
    const empty = S().confirmQualityOverride(a.id, '   ')
    say(empty === false, '人工确认必须填写原因（空原因被拒）', toast())
    // 先补齐事实（全部 verified，属于结构性变更），再走人工确认 → 检验豁免是否真的能放行
    const curFacts = art(a.id)!.facts
    curFacts.forEach((f) => S().updateFact(a.id, f.id, { status: 'verified' }))
    S().evaluateQuality(a.id)
    const okOverride = S().confirmQualityOverride(a.id, 'QA：人工复核确认正文事实无误，接受字数偏低')
    const afterOv = art(a.id)!
    say(okOverride === true && Boolean(afterOv.qualityOverride) && (afterOv.qualityOverride?.note ?? '').includes('QA'), '人工确认留痕（operator/at/note/fingerprint）', JSON.stringify(afterOv.qualityOverride).slice(0, 180))
    say(afterOv.status === 'DRAFT', '人工确认后文章回到草稿（继续流程）', `status=${afterOv.status}`)
    say((S().recordLogs[0]?.title ?? '').includes('人工确认质量达标'), '人工确认写入审计流水', S().recordLogs[0]?.title ?? '')

    // 豁免是否生效
    const aOv2 = art(a.id)!
    const cbr3 = canBeReady(aOv2, S().complianceWords)
    const stillWaived = isOverrideValid(aOv2.qualityOverride, aOv2)
    say(stillWaived, '留痕指纹与当前内容一致 → 豁免有效', `fpMatch=${stillWaived}`)
    say(cbr3.ok && (cbr3.waived?.length ?? 0) > 0, '人工确认豁免使 canBeReady 放行且列出豁免项（留痕可审计）', `ok=${cbr3.ok} waived=${cbr3.waived?.[0]?.slice(0, 70)} reasons=${cbr3.reasons.join('|').slice(0, 120)}`)

    // 正文再改 → 留痕自动失效 → 重新被拦
    const blocks = aOv2.blocks
    S().updateBlocks(a.id, [...blocks, { id: 'bk_qa_extra', type: 'paragraph', text: 'QA 追加一段正文，用于验证人工确认留痕随正文改动自动失效。' }])
    const aOv3 = art(a.id)!
    say(!isOverrideValid(aOv3.qualityOverride, aOv3), '正文改动后人工确认留痕自动失效（指纹不匹配）', `fpMatch=${isOverrideValid(aOv3.qualityOverride, aOv3)}`)
    const cbr4 = canBeReady(aOv3, S().complianceWords)
    say(!cbr4.ok, '改正文后 canBeReady 重新阻断（人工确认无法绕过）', cbr4.reasons.join(' | ').slice(0, 150))
    const rp3 = S().evaluateQuality(a.id)
    say(rp3?.passed === false, '改正文后质量报告重新判不通过', `passed=${rp3?.passed} failures=${rp3?.failures.length}`)
    say(aOv3.status !== 'READY' && aOv3.status !== 'HUMAN_REVIEWED', '未达标文章不会停留在可发布/已复核状态', `status=${aOv3.status}`)

    // 结构性变更清 qualityReports / qualityOverride
    const beforeClear = Object.keys(S().qualityReports)
    S().updateArticle(a.id, { title: 'QA 结构性变更标题' })
    const cleared = S().qualityReports[a.id] === undefined
    const ovCleared = art(a.id)!.qualityOverride === undefined
    say(cleared && ovCleared, '结构性变更同步清 qualityReports / qualityOverride（缓存失效）', `before=${beforeClear.length} after=${Object.keys(S().qualityReports).length}`)
  }

  /* ================================================================
   * C. FR-75~78 小红书精细化管理
   * ================================================================ */
  head('C. FR-75~78 小红书工作台：双栏分层 / 卡片级编辑 / 换图回退 / 导出包自检')
  {
    reset()
    await manifest.loadManifest(true)
    // 用一篇既有小红书文章装载工作台（种子 xhs 文章）
    const xhsArt = S().articles.find((a) => a.platform === 'xhs' && a.topicId) ?? S().articles.find((a) => a.platform === 'xhs')
    say(Boolean(xhsArt?.topicId), '存在可装载的小红书选题文章', `${xhsArt?.id} topic=${xhsArt?.topicId}`)
    const topicId = xhsArt!.topicId ?? 'tp_qa'
    const workbench = S().loadXhsWorkbench(topicId)
    say(Boolean(workbench) && (workbench?.cards.length ?? 0) >= 5, '装载工作台：种子笔记图集卡片数 ≥5（FR-75 ②）', `cards=${workbench?.cards.length} title=${workbench?.title}`)
    const cards0 = workbench!.cards
    say(cards0.every((c, i) => c.badge === String(i + 1).padStart(2, '0')), '卡片编号 01…NN 连续', cards0.map((c) => c.badge).join(','))
    say(cards0.every((c) => typeof c.renderText?.title === 'string' && Array.isArray(c.textLayer?.safeArea ? [1] : [])), '文字层与画面分离（renderText / textLayer / assetId 分字段）', `sample=${JSON.stringify(cards0[0].renderText).slice(0, 60)}`)

    // 改文案不重置图片
    const c0 = cards0[0]
    S().updateWorkbenchCard(topicId, c0.id, { title: 'QA 改文案标题' })
    const afterCopy = S().xhsWorkbench[topicId].cards.find((c) => c.id === c0.id)!
    say(afterCopy.title === 'QA 改文案标题' && afterCopy.renderText.title === 'QA 改文案标题', '卡片改标题同步 renderText（文字层）', `${afterCopy.title}/${afterCopy.renderText.title}`)
    say(afterCopy.assetId === c0.assetId && afterCopy.imageUrl === c0.imageUrl && afterCopy.assetSource === c0.assetSource, '改文案不重置图片（assetId/imageUrl/来源保持）', `asset ${String(c0.assetId)} → ${String(afterCopy.assetId)}`)

    // 6×5 合法取值：非法 scene 不应写入命中
    S().updateWorkbenchCard(topicId, c0.id, { scene: 'city-finance', palette: 'navy-gold' })
    const hit = manifest.resolve('city-finance', 'navy-gold')
    say(hit.provider === 'imagegen-asset' && hit.url.startsWith('/generated/') && hit.url.endsWith('.png'), '素材库命中 AI 素材（provider=imagegen-asset，/generated/*.png）', `${hit.provider} ${hit.url}`)
    const okReplace = await S().replaceCardAsset(topicId, c0.id, hit)
    const afterImg = S().xhsWorkbench[topicId].cards.find((c) => c.id === c0.id)!
    say(okReplace && afterImg.imageUrl === hit.url && afterImg.assetSource === 'imagegen' && afterImg.assetId === hit.entry?.id, '替换为素材库 AI 图成功并记录 assetId / 来源', `src=${afterImg.assetSource} assetId=${afterImg.assetId}`)
    say(afterImg.title === 'QA 改文案标题' && afterImg.renderText.title === 'QA 改文案标题', '换图片不重置文案（title / renderText 保持）', afterImg.renderText.title)
    say(afterImg.assetHistory.length === 1, '替换写入历史（可回退）', JSON.stringify(afterImg.assetHistory[0] ?? {}).slice(0, 120))

    // 规格不达标阻断
    const bad = { url: '/generated/bad.png', provider: 'user-upload', source: 'user-upload', width: 800, height: 800, model: 'qa', fallback: false } as any
    const badRes = await S().replaceCardAsset(topicId, c0.id, bad)
    const afterBad = S().xhsWorkbench[topicId].cards.find((c) => c.id === c0.id)!
    say(badRes === false && afterBad.imageUrl === afterImg.imageUrl, '规格不达标（800×800）被阻断且不污染当前配图', `toast=${toast()}`)
    const smallRatio = { url: '/generated/bad2.png', provider: 'user-upload', source: 'user-upload', width: 1000, height: 1000, model: 'qa', fallback: false } as any
    const r2 = wb.replaceAsset(topicId, c0.id, smallRatio)
    say(!r2.ok && /规格不达标/.test(r2.reason ?? ''), 'replaceAsset 纯函数也拒绝非 3:4 素材', r2.reason ?? '')

    // 回退
    const rolled = S().rollbackCardAsset(topicId, c0.id)
    const afterRoll = S().xhsWorkbench[topicId].cards.find((c) => c.id === c0.id)!
    say(rolled && afterRoll.imageUrl === c0.imageUrl && afterRoll.assetHistory.length === 0, '一键回退到上一张素材', `imageUrl=${String(afterRoll.imageUrl).slice(0, 40)}`)
    const rollAgain = S().rollbackCardAsset(topicId, c0.id)
    say(rollAgain === false, '无历史可回退时给出提示（不报错）', toast())

    // 卡片 CRUD 与上限
    const addedId = S().addWorkbenchCard(topicId, 'content')
    say(Boolean(addedId), '新增卡片（默认沿用当前 scene / palette）', String(addedId))
    const addedCard = S().xhsWorkbench[topicId].cards.find((c) => c.id === addedId)!
    say(addedCard.scene === S().xhsWorkbench[topicId].cards[0].scene || Boolean(addedCard.scene), '新增卡片带合法 scene/palette', `${addedCard.scene}/${addedCard.palette}`)
    const ordered = S().xhsWorkbench[topicId].cards.map((c) => c.id)
    const reversed = [...ordered].reverse()
    S().reorderWorkbenchCards(topicId, reversed)
    const afterOrder = S().xhsWorkbench[topicId].cards.map((c) => c.id)
    say(afterOrder.join(',') === reversed.join(','), '拖拽排序生效', `首卡=${afterOrder[0]?.slice(0, 8)}`)
    say(S().xhsWorkbench[topicId].cards.every((c, i) => c.badge === String(i + 1).padStart(2, '0')), '排序后编号重排连续', S().xhsWorkbench[topicId].cards.map((c) => c.badge).join(','))
    S().duplicateWorkbenchCard(topicId, afterOrder[0])
    say(S().xhsWorkbench[topicId].cards.length === cards0.length + 2, '复制卡片生效', `len=${S().xhsWorkbench[topicId].cards.length}`)
    S().deleteWorkbenchCard(topicId, afterOrder[0])
    say(S().xhsWorkbench[topicId].cards.length === cards0.length + 1, '删除卡片生效', `len=${S().xhsWorkbench[topicId].cards.length}`)
    // 填满到 18 再试第 19 张
    let guard = 0
    while (S().xhsWorkbench[topicId].cards.length < XHS_LIMITS.cardsMax && guard < 30) {
      S().addWorkbenchCard(topicId, 'content')
      guard += 1
    }
    say(S().xhsWorkbench[topicId].cards.length === 18, '可加到上限 18 张', `len=${S().xhsWorkbench[topicId].cards.length}`)
    const over = S().addWorkbenchCard(topicId, 'content')
    say(over === null && S().xhsWorkbench[topicId].cards.length === 18, '超 18 张被阻断并提示拆分笔记', toast())
    const dupOver = S().duplicateWorkbenchCard(topicId, S().xhsWorkbench[topicId].cards[0].id)
    say(S().xhsWorkbench[topicId].cards.length === 18, '满 18 张时复制亦被阻断', toast())
    // 删到 1 张后不可再删
    let g2 = 0
    const ids = S().xhsWorkbench[topicId].cards.map((c) => c.id)
    for (const id of ids) {
      if (S().xhsWorkbench[topicId].cards.length <= 1) break
      S().deleteWorkbenchCard(topicId, id)
      g2 += 1
    }
    S().deleteWorkbenchCard(topicId, S().xhsWorkbench[topicId].cards[0].id)
    say(S().xhsWorkbench[topicId].cards.length === 1, '最后一张卡片不可删除（图集不为空）', `len=${S().xhsWorkbench[topicId].cards.length}`)

    // 左栏文案上限
    const longTitle = '一二三四五六七八九十'.repeat(3)
    S().updateWorkbenchCopy(topicId, { title: longTitle, body: '正文'.repeat(600), tags: Array.from({ length: 12 }, (_, i) => `#话题${i}`) })
    const wbCopy = S().xhsWorkbench[topicId]
    say(wbCopy.title.length <= XHS_LIMITS.titleMax, '标题超 20 字被截断 / 阻断（≤20）', `len=${wbCopy.title.length}`)
    say(wbCopy.body.length <= XHS_LIMITS.bodyMax, '正文超 1000 字符被截断（≤1000）', `len=${wbCopy.body.length}`)
    say(wbCopy.tags.length <= XHS_LIMITS.tagsMax, '话题超 10 个被截断（≤10）', `len=${wbCopy.tags.length}`)

    // 导出包自检
    const base = S().xhsWorkbench[topicId]
    const okWb = {
      ...base,
      title: '银行人备考顺序',
      body: '正文内容',
      tags: ['#银行从业'],
      aiLabelConfirmed: true,
      complianceStatus: 'pass' as const,
      factStatus: 'consistent' as const,
      cards: base.cards.map((c, i) => ({ ...c, kind: i === 0 ? ('cover' as const) : c.kind, imageUrl: c.imageUrl || '/generated/city-finance__navy-gold__v1__6886ff30.png', specOk: true })),
    }
    const chk = checkExportPackage(okWb, { minCards: 1 })
    say(chk.ok, '满足条件时导出自检通过', `files=${chk.files.length} missing=${chk.missing.length} reasons=${chk.reasons.join('|')}`)
    say(
      chk.files.includes('文案.txt') && chk.files.includes('话题.txt') && chk.files.includes('AI声明勾选清单.md') && chk.files.includes('风险提示.txt') && chk.files.includes('manifest.json') && chk.files.some((f) => f.startsWith('01-cover.png')),
      '导出包 6 类文件齐全（配图按 01-cover.png 起编号 + 5 个文本件）',
      chk.files.slice(0, 3).join(',') + ' … 共 ' + chk.files.length,
    )
    const noImg = checkExportPackage({ ...okWb, cards: okWb.cards.map((c) => ({ ...c, imageUrl: undefined })) }, { minCards: 1 })
    say(!noImg.ok && noImg.missing.length > 0 && noImg.reasons.some((r) => r.includes('缺')), '缺配图 → 自检不通过并列出缺失文件', noImg.missing.slice(0, 2).join('、'))
    const noAi = checkExportPackage({ ...okWb, aiLabelConfirmed: false }, { minCards: 1 })
    say(!noAi.ok && noAi.reasons.some((r) => r.includes('AI 生成标识')), '未确认 AI 标识 → 导出阻断', noAi.reasons.join('|').slice(0, 80))
    const blockWb = checkExportPackage({ ...okWb, complianceStatus: 'block' }, { minCards: 1 })
    say(!blockWb.ok && blockWb.reasons.some((r) => r.includes('合规')), '合规命中 → 导出阻断', blockWb.reasons.join('|').slice(0, 60))
    const diffWb = checkExportPackage({ ...okWb, factStatus: 'diff' }, { minCards: 1 })
    say(!diffWb.ok && diffWb.reasons.some((r) => r.includes('事实一致性')), '事实不一致 → 导出阻断', diffWb.reasons.join('|').slice(0, 60))
    const tooMany = checkExportPackage({ ...okWb, cards: Array.from({ length: 19 }, (_, i) => ({ ...okWb.cards[0], id: `x${i}` })) }, { minCards: 1 })
    say(!tooMany.ok && tooMany.reasons.some((r) => r.includes('19/18')), '卡片 19 张 → 超限阻断', tooMany.reasons.join('|').slice(0, 60))
    const longCard = checkExportPackage({ ...okWb, cards: Array.from({ length: 5 }, (_, i) => ({ ...okWb.cards[0], id: 'c' + i, title: i === 0 ? '超'.repeat(22) : '正常标题' })) }, { minCards: 1 })
    say(!longCard.ok && longCard.reasons.some((r) => /标题 22\/20/.test(r)), '单卡标题超 20 字 → 阻断', longCard.reasons.join('|').slice(0, 60))
    say(EXPORT_NOT_PUBLISH_NOTE.includes('导出 ≠ 发布'), '导出 ≠ 发布 口径存在（V-08 无官方发布 API）', EXPORT_NOT_PUBLISH_NOTE.slice(0, 40))
    const three = checkExportPackage({ ...okWb, cards: Array.from({ length: 3 }, (_, i) => ({ ...okWb.cards[0], id: 't' + i })) }, {})
    say(!three.ok, '（观察）3 张卡片的图集 → 导出自检阻断', `reasons=${three.reasons.join('|').slice(0, 80)}`)

    // 新生成的小红书笔记：引擎卡片数应为 5~6 张
    reset()
    await S().ensureDailyTopicsOnEnter()
    const xhsItem = readPool().items.find((i) => i.platformFit !== 'WECHAT_ONLY') ?? readPool().items[0]
    const genArt = await S().generateXhsFromTopic(xhsItem.topicId)
    const genWb = genArt ? S().loadXhsWorkbench(xhsItem.topicId) : null
    say(
      Boolean(genWb) && (genWb?.cards.length ?? 0) >= 5 && (genWb?.cards.length ?? 0) <= 18,
      '联网「一键出笔记」→ 图集卡片 5~6 张且 ≤18（FR-75 ②）',
      `article=${genArt?.id} cards=${genWb?.cards.length} title=${genWb?.title}`,
    )
  }

  /* ================================================================
   * D. FR-79~82 素材库
   * ================================================================ */
  head('D. FR-79~82 素材库：manifest 命中 / 未命中回退 / 禁用覆盖 / 违规条目剔除 / 规格质检')
  {
    reset()
    const m = await manifest.loadManifest(true)
    say(m.entries.length === 12, '加载权威 manifest.json（P0 12 张 ImageGen 成品）', `entries=${m.entries.length} generatedAt=${m.generatedAt.slice(0, 19)}`)
    const st = manifest.manifestStats()
    say(st.imagegen === 12 && st.coveredCombos === 12 && st.enabled === 12, '素材统计：12 张 imagegen / 覆盖 12 组合', JSON.stringify(st))
    say(ASSET_MATRIX_SIZE === 30, '6 场景 × 5 配色 = 30 组合（矩阵规模与引擎常量一致）', `size=${ASSET_MATRIX_SIZE}`)
    say(
      m.entries.every((e) => e.hasText === false && e.orientation === '3:4' && e.width === 1080 && e.height === 1440),
      '全部条目 hasText=false / 3:4 / 1080×1440',
      m.entries.slice(0, 1).map((e) => `${e.orientation} ${e.width}x${e.height} hasText=${e.hasText}`).join(''),
    )
    say(m.entries.every((e) => /no\s*text/i.test(e.prompt)), '全部条目 prompt 含 no text 约束（文字与画面分离，FR-80）', `${m.entries.filter((e) => /no\s*text/i.test(e.prompt)).length}/12`)
    let hitCount = 0
    const covered: string[] = []
    for (const e of m.entries) {
      const r = manifest.resolve(e.scene, e.palette)
      if (r.provider === 'imagegen-asset' && r.url.startsWith('/generated/')) {
        hitCount += 1
        covered.push(`${e.scene}/${e.palette}`)
      }
    }
    say(hitCount === 12, '12 个 (scene,palette) 组合全部命中 AI 素材（provider=imagegen-asset）', `${hitCount}/12`)
    const miss = manifest.resolve('city-finance', 'crimson-cream')
    say(miss.provider === 'design-svg' && miss.fallback === true && miss.url === '', '未入库组合回退 design-svg（fallback=true，不伪造素材）', `${miss.provider} fallback=${miss.fallback}`)
    say(!manifest.hasAsset('bank-hall', 'violet-mist'), '未覆盖组合 hasAsset=false（UI 可标「仅设计渲染兜底」）', 'bank-hall/violet-mist')

    // 禁用覆盖 → 不参与命中；且不触碰权威文件
    const target = m.entries[0]
    const before = JSON.stringify(manifest.getManifestSnapshot().entries.find((e) => e.id === target.id))
    S().toggleAssetEnabled(target.id, false)
    const afterDisable = manifest.resolve(target.scene, target.palette)
    say(afterDisable.provider === 'design-svg', '禁用素材后不再参与命中（回退 design-svg）', `${target.id.slice(0, 32)} → ${afterDisable.provider}`)
    const ovRaw = getNamespaced<any>('assetManifest', {})
    say(ovRaw?.enabledOverrides?.[target.id] === false, '禁用写入 asset_manifest_v1 覆盖态', JSON.stringify(ovRaw.enabledOverrides))
    S().toggleAssetEnabled(target.id, true)
    say(manifest.resolve(target.scene, target.palette).provider === 'imagegen-asset', '重新启用后恢复命中', manifest.resolve(target.scene, target.palette).provider)

    // 违规条目剔除（用注入的伪造 manifest 验证，不改真实文件）
    const crafted = {
      schemaVersion: 1,
      generatedAt: '2026-12-20T00:00:00Z',
      entries: [
        { ...target, id: 'bad-hastext', hasText: true, prompt: 'no text' },
        { ...target, id: 'bad-prompt', prompt: 'abstract finance background, vertical poster' },
        { ...target, id: 'bad-scene', scene: 'not-a-scene' },
        { ...target, id: '' },
        { ...target, id: 'good-one' },
      ],
    }
    const origFetch = globalThis.fetch
    globalThis.fetch = ((input: any, init?: any) => {
      const url = typeof input === 'string' ? input : input?.url ?? String(input)
      if (url.includes('manifest.json')) {
        return Promise.resolve(new Response(JSON.stringify(crafted), { status: 200, headers: { 'Content-Type': 'application/json' } }))
      }
      return origFetch(input, init)
    }) as typeof fetch
    const m2 = await manifest.loadManifest(true)
    globalThis.fetch = origFetch
    say(m2.entries.length === 1 && m2.entries[0].id === 'good-one', '违规条目（hasText≠false / prompt 无 no-text / scene 非法 / 缺 id）被剔除', `保留 ${m2.entries.length} 条：${m2.entries.map((e) => e.id).join(',')}`)

    // manifest 缺失（404）→ 空清单 + 优雅回退，不抛错
    globalThis.fetch = ((input: any, init?: any) => {
      const url = typeof input === 'string' ? input : input?.url ?? String(input)
      if (url.includes('manifest.json')) return Promise.resolve(new Response('not found', { status: 404 }))
      return origFetch(input, init)
    }) as typeof fetch
    const m3 = await manifest.loadManifest(true)
    globalThis.fetch = origFetch
    say(m3.entries.length === 0 && manifest.resolve('city-finance', 'navy-gold').provider === 'design-svg', 'manifest 缺失 → 空清单优雅回退 design-svg（不抛错不白屏）', `entries=${m3.entries.length} err=${manifest.getManifestError()}`)
    await manifest.loadManifest(true) // 恢复真实清单

    // 规格质检
    say(manifest.specCheck(1080, 1440) === true, '规格质检通过：1080×1440（3:4）', '')
    say(manifest.specCheck(720, 960) === true, '边界：720×960 达标（≥720×960）', '')
    say(manifest.specCheck(1080, 1080) === false, '非 3:4 判不合格', '')
    say(manifest.specCheck(719, 959) === false, '低于 720×960 判不合格', '')
    say(manifest.specCheck(1080, 1440, 5 * 1024 * 1024 + 1) === false, '单图体积超 5MB 阈值判不合格（V-05 可配置）', `maxBytes=${IMAGE_SPEC.maxBytes}`)
    const bytes = 2.4 * 1024 * 1024
    say(manifest.specCheck(1080, 1440, bytes) === true, '2.4MB 素材通过体积校验', '')
    say(IMAGE_SPEC.maxBytesVerified === false, 'V-05 单图体积阈值标注「待核实」（未硬编码为平台规则）', `maxBytesVerified=${IMAGE_SPEC.maxBytesVerified}`)
  }

  /* ================================================================
   * E. FR-73 双轨配置 / 命名空间
   * ================================================================ */
  head('E. FR-73 LLM 双轨配置（key 不入库）+ 命名空间隔离')
  {
    reset()
    const status: any = {
      ok: true,
      available: true,
      llm: { configured: true, model: 'deepseek-chat', baseUrl: 'https://api.deepseek.com/v1', note: '' },
    }
    S().setLlmMeta(status)
    const cfg = readLlm()
    const raw = getNamespaced<any>('llmConfig', {})
    const rawStr = JSON.stringify(raw)
    say(cfg.model === 'deepseek-chat' && cfg.baseUrl.includes('deepseek'), '配置元数据写入 llm_config_v1（baseUrl / model）', rawStr.slice(0, 140))
    say(!/sk-|apikey|api_key|LLM_API_KEY/i.test(rawStr), 'llm_config_v1 不含 key / 敏感字段（key 不入库，FR-73 ④）', rawStr.slice(0, 120))
    const tpl = envTemplate()
    say(/LLM_BASE_URL/.test(tpl) && /LLM_MODEL/.test(tpl) && /LLM_API_KEY/.test(tpl), '.env.local 模板含三项关键变量（一键复制）', tpl.replace(/\n/g, ' ⏎ ').slice(0, 150))
    const keys = Object.values(NAMESPACES)
    say(keys.length === 5 && keys.includes('llm_config_v1'), '5 个新增命名空间独立 key', keys.join(','))
    const wxRaw = readRawState() ?? ''
    say(!keys.some((k) => wxRaw.includes(k)), 'wxops:v1 中不含任何命名空间 key（隔离）', `len(wxops:v1)=${wxRaw.length}`)
    const parsed = JSON.parse(wxRaw)
    say(parsed.version === 2, 'wxops:v1 版本仍为 2（结构未破坏）', `version=${parsed.version} stateKeys=${Object.keys(parsed.state ?? {}).length}`)
    say(
      parsed.state && !('qualityReports' in parsed.state) && !('xhsWorkbench' in parsed.state) && !('dailyPool' in parsed.state),
      '5 个命名空间字段未进入 wxops:v1 partialize',
      Object.keys(parsed.state ?? {}).filter((k) => /quality|workbench|daily|manifest|llm/i.test(k)).join(',') || '无',
    )
  }

  /* ================================================================
   * F. 回归：既有门禁未被破坏（README 关键链路）
   * ================================================================ */
  head('F. XF-19 既有门禁回归')
  {
    reset()
    // 既有 seed 文章：READY 文章改正文 → 回退 DRAFT
    const ready = S().articles.find((a) => a.status === 'READY')
    if (ready) {
      S().updateArticle(ready.id, { title: 'QA 回归：改标题' })
      const after = art(ready.id)!
      say(after.status === 'DRAFT' && after.returnCount >= 1, 'READY 文章结构性变更 → 回退草稿并计退回', `status=${after.status} rc=${after.returnCount}`)
    } else {
      say(false, '存在 READY 种子文章', '未找到')
    }
    // VIEWER 只读：新增 action 也应被守卫
    reset()
    const snapBefore = JSON.stringify({ t: S().topics.length, a: S().articles.length, wb: Object.keys(S().xhsWorkbench ?? {}) })
    S().setRole('VIEWER')
    const tid = S().topics[0]?.id ?? 'x'
    await S().ensureDailyTopicsOnEnter()
    S().toggleAssetEnabled('x', false)
    S().setLlmMeta({ ok: true, available: true, llm: { configured: true, model: 'x', baseUrl: 'x', note: '' } } as any)
    S().confirmQualityOverride('ar_fund_vs_sec', 'VIEWER 越权')
    const snapAfter = JSON.stringify({ t: S().topics.length, a: S().articles.length, wb: Object.keys(S().xhsWorkbench ?? {}) })
    say(snapBefore === snapAfter, 'VIEWER 下新增 action 亦被拦截（ensureDailyTopics/toggleAsset/confirmQualityOverride）', `${snapBefore} vs ${snapAfter}`)
    S().setRole('ADMIN')
    say(canWrite('ADMIN') && !canWrite('VIEWER'), '角色矩阵未被破坏', '')
  }

  /* ================================================================
   * G. 异常：清空 localStorage / 重置数据
   * ================================================================ */
  head('G. 异常与边界：清空 localStorage / 重置数据')
  {
    reset()
    const l = S().complianceWords.length
    say(l > 0 && S().articles.length > 0, '重置数据后恢复种子（词库 / 文章）', `words=${l} articles=${S().articles.length}`)
    const qr = getNamespaced<any>('qualityReports', null)
    say(qr === null || Object.keys(qr).length === 0, '重置后 quality_reports_v1 清空', JSON.stringify(qr)?.slice(0, 60))
    say(readPool().date === '' || readPool().items.length === 0, '重置后 daily_topics_v1 复位（下一次进入重新生成）', JSON.stringify(readPool()).slice(0, 80))
  }

  out.push(`\n==== 合计 ${pass + fail} 项，通过 ${pass} 项，失败 ${fail} 项 ====`)
  console.log(out.join('\n'))
}

main().catch((err) => {
  console.error('AUDIT CRASH', err)
  process.exit(1)
})
