# 公众号 + 小红书双平台内容运营平台（一期 MVP）· QA 第二轮回归验证报告

- 验证人：QA 工程师 严过关（Yan）
- 验证日期：2026-12-19（第二轮，最后一轮）
- 被测版本：`F:/WorkBuddy/2026-12-19-00-59-28/app`（工程师已完成第一轮报告 2×P0 / 6×P1 / 10×P2 的修复）
- 对应第一轮报告：`deliverables/wechat-ops/mvp-qa-report.md`
- 验证性质：**独立回归验证**（重新构建 + 真实 Chrome 真实点击 + 白盒 store 审计），未修改任何业务源码
- 约定：本轮脚本的 **PASS = 预期行为成立 / 原缺陷不再复现**

---

## 1. 构建与自检结果（重跑）

| 项 | 命令 | 结果 |
|---|---|---|
| 生产构建 | `npm run build`（`tsc --noEmit && vite build`） | **退出码 0**：2222 modules，`dist/index.html 0.55 kB`、`css 38.12 kB`、`js 762.25 kB`（gzip 226.44 kB），4.75s；仅 Vite「chunk > 500 kB」提示（非阻断，见剩余风险） |
| 工程师自检-逻辑 | `npm run check:logic` | **151 项全部 PASS，失败 0 项** |
| 工程师自检-渲染 | `npm run check:render` | **12 个路由全部 PASS，失败 0 个**（仍有 SSR 侧 `useLayoutEffect` 警告栈，属 SSR 脚本自带的既有噪声，浏览器无此问题） |
| dev server | `npm run dev -- --host 127.0.0.1 --port 5173` | `GET / → HTTP 200`；验证完毕已关闭（`127.0.0.1:5173` 已不可访问） |

> 说明：自检通过 ≠ 回归通过，本轮以真实浏览器 + 白盒脚本结果为准。

---

## 2. 本轮测试资产与复跑结果汇总

所有脚本在 `app/.qa/`（未提交为业务代码），使用本机 Chrome（headless，1440×900），每个用例独立 browser context / 独立 localStorage（种子数据），互不污染。

| 脚本 | 覆盖内容 | 本轮结果 |
|---|---|---|
| `qa_browser_smoke.py` | 12 条路由逐页访问 + console/pageerror 监听 + 分享页 DOM 统计 + 未知路由 | **12/12 PASS**；所有页面 `console_errors=[]`、`page_errors=[]`（上轮 favicon 404 噪声已消失）；`/not-a-route → /`；有效分享页 `button=0 / input=0 / editable=0` |
| `qa_browser_flows.py` | 8 条核心交互路径（第 6 条已适配「30 天前清理」二次确认，第 7 条增加 VIEWER 漏禁按钮复验） | **9/9 PASS**（含 7b） |
| `qa_browser_bugs.py`（本轮改写为「原缺陷不再复现」语义） | 第一轮 A–K 11 个缺陷复验 | **11/11 PASS（全部不再复现）** |
| `qa_r2_regression.py`（新写） | 第一轮报告第 6 节 5 条回归用例 + 原缺陷复现步骤 + 上轮通过项回归（15 项） | **15/15 PASS**（D5 首次运行因 `/materials` `networkidle` 导航超时误报，用 `qa_r2_d5.py` 单独重跑 **PASS、errs=[]**，判定为无头浏览器导航抖动，非产品缺陷） |
| `store_audit.ts`（重写，esbuild → node） | 白盒：action 守卫 / 状态机门禁 / 词库归一化 / 缓存失效 / 入口白名单（17 项） | **17/17 PASS** |
| `qa_r2_d5.py`（新写） | D5 VIEWER 只读单独重跑 | **PASS** |

---

## 3. 第一轮报告第 6 节 5 条回归用例（逐条）

| # | 回归用例 | 结果 | 证据（真实浏览器 / 白盒） |
|---|---|---|---|
| ① | 已人工复核文章改正文 → 状态回退 DRAFT 且「设为可发布」被禁 | **PASS** | R1：`/compose/ar_campus_first_year` 写入「…本产品保本保息，零风险。」→ 状态 已人工复核→**草稿**，面板「退回 1 次」，`设为可发布`/`提交人工复核` 均 disabled，原因含「高危词」，localStorage `{status:'DRAFT', returnCount:1, compliance:null}`，`/publish` 待发布未列出。B（普通正文）：改正常正文→草稿、`设为可发布` disabled（title「需先完成人工复核」）、rc=1。R1b：正常改正文 → 草稿(rc=1) → 可重新提交人工复核 → 设为可发布 → 可发布（全链路可恢复） |
| ② | READY 后删除全部事实 / 新增未核实事实 → 回退且排期、立即标记已发布被拒 | **PASS** | R2：`ar_monthly_plan` 删光 2 条事实 → 面板「还没有事实论断」→ 状态 **可发布→草稿**，rc=1，`/publish` 待发布未列出，`scheduled=0`。R2b：新增 1 条未核实事实 → 草稿 rc=1 未列出。D/E 同结论（白盒⑫：0 事实 `submitHumanReview=false`、`schedulePublish=false`） |
| ③ | 已排期文章改事实 → 回退 DRAFT、排期记录作废、「提交人工复核」被拒 | **PASS** | R3：`ar_afp_cfp`（已排期）初始 `提交人工复核` disabled、`退回修改` disabled；改论断文本（未传 status）→ 事实自动 `unverified`、状态 **草稿**、rc=1、`scheduled` 记录 1→**0**、`/publish`「已排期（0）」且列表不再含该文。F：SCHEDULED 下 `submitHumanReview` 被拒（白盒⑤：PUBLISHED 也拒绝、状态不被篡改） |
| ④ | 新增高危词后对 READY/SCHEDULED 文章合规预检 → block 即回退且不可发布 | **PASS** | R4：词库加「银行」「理财」→ `/publish` 对 READY 文章「立即标记已发布」toast「无法标记发布：合规实时复检命中高危词：银行」、「排期」toast「无法排期：…」；已排期文章 `ar_afp_cfp` 预检→「高危阻断」→ 草稿 rc=1、排期记录 0；READY 文章预检→草稿 rc=1；`/publish`「已排期（0）」「待发布（0）」。I：预检 block 后状态草稿、rc=1、scheduled 0、已排期列表不含。白盒⑩：READY 文章在加词后 `schedulePublish=false`、`markPublished=false`，toast 均为「…命中高危词：银行」，状态保持 READY 不被发布 |
| ⑤ | `/publish` 导出与 `/compose` 导出一致拦截小红书超限 | **PASS** | R5：26 字标题的小红书文章提交复核后 `设为可发布` disabled（title「小红书平台限制：标题 26/20 字」），compose 导出无下载、toast「平台限制未满足（标题 26/20 字），已阻断导出」。R5b：构造「标题 27 字 + 12 话题」已发布文章 → `/publish` 导出**无下载**、toast「平台限制未满足（标题 27/20 字 / 话题 12/10 个），已阻断导出」；正常小红书已发布文章仍导出成功（`银行面试高频问题：附回答框架_小红书卡片.html`）。K 同结论 |

---

## 4. 原缺陷复验表（第一轮编号 → 复验结论）

### 4.1 P0 / P1

| 原编号 | 标题（摘要） | 状态 | 复验证据 |
|---|---|---|---|
| P0-01 | 人工复核后改正文不回退，可携带高危词「设为可发布」并发布 | **已修复** | R1、B、R1b；白盒③：READY 改标题 → DRAFT + rc1 + compliance/fingerprint 清空 |
| P0-02 | READY 后删光/新增未核实事实仍可排期发布 | **已修复** | R2、R2b、D、E；白盒⑫（0 事实拒绝提交/排期）；白盒⑨（完整链路门禁） |
| P1-01 | 已排期/已发布文章改事实不回退 | **已修复** | R3、F（改未核实→草稿、排期记录作废、改回已核实仍保持草稿） |
| P1-02 | 提交人工复核无状态校验（已排期被打回 HUMAN_REVIEWED、排期悬挂） | **已修复** | F（已排期下提交按钮 disabled）、白盒⑤（PUBLISHED/SCHEDULED 均拒绝、状态不被篡改） |
| P1-03 | 词库更新不失效、合规 block 不回退、发布出口读缓存 | **已修复** | R4、I、白盒⑧（加/删词清全站 compliance+fingerprint、重复词/非 ADMIN 拒绝）、白盒⑩（出口实时复检） |
| P1-04 | 系统设置改 AI 文案模板误关「新建文章默认开启 AI 标识」 | **已修复** | H：默认开关 True→改模板后仍 True，模板值 `…{state}。X`，新采纳文章 AI 标识勾选=True；白盒⑰（`setAiLabel(undefined/"yes")` 布尔兜底为 false、`true` 为 true） |
| P1-05 | READY 后关闭 AI 标识不回退 | **已修复** | G：取消勾选 → 状态 可发布→**草稿**、rc=1、`aiLabel=false`、待发布未列出；白盒⑪（`aiLabel=false` 的文章在 markReady 被拒：「需开启 AI 辅助生成标识」） |
| P1-06 | `/publish` 导出不校验小红书限制 | **已修复** | R5、R5b、K、flows⑤（`/compose` 与 `/publish` 均「平台限制未满足（…），已阻断导出」） |

### 4.2 P2 抽检（含本轮指定抽检项）

| 原编号 | 标题（摘要） | 状态 | 复验证据 |
|---|---|---|---|
| P2-01 | VIEWER 下 action 层无守卫 | **已修复** | 白盒①：VIEWER 下逐一调用 30+ 写 action（updateArticle/updateBlocks/deleteArticle/setArticleStyle/updateXhs/revertToDraft/addFact/updateFact/removeFact/runFactCheck/runCompliance/submitHumanReview/markReady/rejectArticle/schedulePublish/markPublished/generateShare/revokeShare/addMetric/addLog/deleteLogs/cleanLogsOlderThan/cleanIgnoredTopics/restoreFromRecycle/purgeFromRecycle/emptyRecycle/clearAllLogs/adoptTopic/ignoreTopic/deleteTopic/addComplianceWord/removeComplianceWord/setAiLabel/setBrand/updatePlatformRule/setDefaultStyle/addImage/resetAllData…）后状态快照**完全一致** |
| P2-02 | `updateArticle` 可写任意 status；`createArticle` 接受 status 覆盖 | **已修复** | 白盒②：`updateArticle(id,{status:'PUBLISHED',returnCount:99,facts:[]})` → 仍 READY/rc0/facts 2 条；白盒④：`createArticle({status:'PUBLISHED',returnCount:99,compliance,fingerprint,shareToken})` → DRAFT/rc0/无 compliance/无 fingerprint |
| P2-03 | VIEWER 全站只读 UI 漏禁按钮 | **已修复** | D5、flows⑦/⑦b：`/`「采纳并创作」「忽略」、`/materials`「删除配图」、`/publish`「排期」在 VIEWER 下全部 `disabled=True`；compose 页 + 抽屉（退回/转为草稿/排期/分享/AI 复选框）全部 disabled |
| P2-04 | 词库空格绕过；单字「最」误伤「最近/最后」 | **已修复** | J：正文「最近很多同学问考证顺序怎么排，最后再决定…」→ 无高危阻断；「保本 保息…」→ 高危阻断；「保 本 保 息。」→ 高危阻断。白盒⑦：命中 `["保本保息","保本保息","稳赚不赔","保本","保本"]`、level=block；「最近/最后」`level=pass hits=[]`；词库不含单字「最」 |
| P2-05 | REJECTED 可连续点「退回修改」累加计数 | **已修复** | D6：第 1 次退回→按钮 disabled +「当前为「已退回」…」提示；重新提交复核后再退回→计数 2；第 3 次→toast「已终止，建议放弃该选题（退回已达 3 次）」、rc=3、顶栏终止提示。白盒⑬：REJECTED 连点 rc 保持 1，重新提交复核后 1→2→3 |
| P2-06 | 种子无 30 天前流水，清理分支无法演示 | **已修复** | D3：初始流水 15 条/回收站 0；「清理 30 天前记录」→ 二次确认「影响条数：3 条」→ 取消不变(15)；确认→12/3、toast「已清理 3 条 30 天前的记录」；单删取消 12、确认 11/4；回收站恢复→12/3；批量删 2→10/5；清空全部/清空回收站二次确认「不可恢复」「彻底删除」；清理已忽略选题「影响条数：1 条选题」→ toast。flows⑥ 同结论（加 30 天前清理后计数链自洽） |
| P2-07 | 首屏 favicon 404 console error | **已修复** | A：首屏 `4xx=[]`、`errs=[]`；smoke 12 路由全部 `console_errors=[]`（`index.html:7` 已 `<link rel="icon" href="/favicon.svg">`，`public/favicon.svg` 存在） |
| P2-08 | 只读分享页依赖 localStorage，跨设备/清缓存即失效 | **未修复（架构限制，非本轮改动引入）** | `src/pages/Share.tsx:11` 仍从本机 store（localStorage `wxops:v1`）按 `shareToken` 反查。同浏览器场景 D4/flows⑧ 验证通过（0 button/0 input/0 editable、无效 token 失效页）；跨设备仍不可用 → 保留为已知限制，需向产品明确标注「同浏览器只读快照」，二期接云端存储 |
| P2-09 | READY 可直接「立即标记已发布」，跳过 SCHEDULED | **未变更（待产品确认）** | `src/store/useAppStore.ts:983` 仍允许 `READY` 或 `SCHEDULED` 直接标记发布；`/publish` 待发布 Tab 仍提供「立即标记已发布」。若为刻意设计，请在 PRD/架构补充「READY 可直接发布」的规格说明；否则移除入口或改走排期 |
| P2-10 | 「转为草稿」不计次、不清缓存 | **已修复** | 白盒⑭：对 `ar_afp_cfp`（SCHEDULED）调 `revertToDraft` → DRAFT + rc=1 + 排期记录 1→0；代码同时清 `compliance/fingerprint`（`useAppStore.ts:642-661`）；PublishSettingsPanel「转为草稿」已改为调用 `revertToDraft`，REJECTED 下禁用 |

### 4.3 第一轮原缺陷 A–K 浏览器复验（`qa_browser_bugs.py`，本轮 11/11 PASS）

| 原用例 | 复验结果 | 关键证据 |
|---|---|---|
| A（首屏 4xx） | PASS | `4xx=[] errs=[]` |
| B（P0-01） | PASS | 已人工复核→改正文→**草稿**、设为可发布 disabled（「需先完成人工复核」）、持久化 `DRAFT/rc1`、待发布不含 |
| C（READY 改正文） | PASS | 可发布→草稿、rc=1 |
| D（READY 删光事实） | PASS | 删 2 条→空态、「可发布→草稿」、rc=1、scheduled=0、待发布不含 |
| E（READY 新增未核实事实） | PASS | 面板含「未核实」、草稿、rc=1、待发布不含 |
| F（P1-01/02 已排期改事实） | PASS | 已排期态提交复核 disabled；改未核实→草稿 rc=1 scheduled=0；改回已核实仍草稿；`/publish` 已排期（0） |
| G（P1-05 READY 关 AI 标识） | PASS | AI 勾选 True→False、状态 可发布→草稿、aiLabel=false、rc=1、待发布不含 |
| H（P1-04 设置改模板） | PASS | 默认开关 True→True；模板值 `…{state}。X`；新采纳文章 AI 标识 True |
| I（P1-03 词库加词） | PASS | 加「银行」「理财」toast「词条已添加；…实时复检」；预检「高危阻断」；状态 已排期→草稿 rc=1 scheduled=0；已排期列表不含 |
| J（P2-04 词库误伤/绕过） | PASS | 「最近/最后」无阻断；「保本 保息」「保 本 保 息」均 block |
| K（P1-06 发布页导出） | PASS | 下载未发生；toast「平台限制未满足（标题 27/20 字 / 话题 12/10 个），已阻断导出」 |

---

## 5. 上轮通过项回归（确认修复未引入副作用）

| 回归项 | 结果 | 证据 |
|---|---|---|
| 6 套风格切换（配色/标题装饰不同、正文不变、不改状态不计次） | **PASS** | D1：主色 `#0B5FFF/#111111/#1B4D3E/#1F3A5F/#7C9C8D/#C2410C` 6 种、预览文本不变、状态 可发布→可发布、rc=0；flows②：块数 2→2、装饰 `underline/gradient/numbered/thin-line/block-tag/none` |
| 小红书卡片分页 / 计数 / 话题上限 / 超限提示 | **PASS** | flows⑤：`.xhs-card=3` 对应「图集 3 / 18 张」；「标题 13/20」「正文 193/1000」「话题 10/10」；第 11 个话题 toast「话题已达上限 10 个」计数保持 10/10；标题 29 字→「已超限」+ 导出一致拦截 |
| 记录管理：删除→二次确认（影响条数）→回收站→恢复 | **PASS** | D3、flows⑥（见 4.2 P2-06 证据；取消不生效、确认生效、恢复重新写入流水） |
| 分享页只读（0 button / 0 input / 0 editable）+ AI 文案「已经过人工复核」+ 无效 token 失效页 | **PASS** | D4：`token=sl94dh5pmn2ti buttons=0 inputs=0 editable=0`，AI 文案已复核、无效页「分享链接已失效」；flows⑧ 同 |
| VIEWER 只读（创作页 + 抽屉 + 工作台 + 素材 + 发布页） | **PASS** | D5、flows⑦/⑦b |
| 退回修改 3 次终止 | **PASS** | D6、白盒⑬ |
| AI 标识文案随真实复核状态变化 | **PASS** | D7：DRAFT 面板「…尚未完成人工复核。」；HUMAN_REVIEWED「…已经过人工复核。」；D4 分享页同为「已经过人工复核」 |
| 工作台「采纳并创作」跳转 `/compose/:id`（草稿、标题取自选题） | **PASS** | flows①：`/compose/ar_uhrggq2q2q7vor` 标题「基金从业 vs 证券从业：银行人先考哪本更合适」状态草稿 |

补充正向链路（白盒⑨）：新建文章 → 添加事实 → 核实 → 事实核查 `FACT_CHECKED` → 合规预检 `COMPLIANCE_PASSED` → 提交人工复核 `HUMAN_REVIEWED` → 设为可发布 `READY` → 排期 `SCHEDULED` → 标记发布 `PUBLISHED`，状态链完整且发布记录唯一（无悬挂）；已发布文章不可再提交复核/退回。

---

## 6. 新缺陷清单（第二轮）

> 编号续 `QA-R2-01`。本轮未发现新的 P0 / P1。

| 编号 | 级别 | 标题 | 复现步骤 | 期望 | 实际 | 涉及文件:行号 | 修复建议 |
|---|---|---|---|---|---|---|---|
| QA-R2-01 | P2（轻微，非阻断） | 记录管理「操作流水」列表：种子历史流水按时间**升序**排在最前，与运行期新流水「最新在前」的排序不一致 | 1. 全新会话打开 `/records`；2. 观察表格前 3 行：`2026-10-18 19:12`（初始化平台）、`2026-10-25 22:12`、`2026-11-08 20:12`（最旧在顶部，恰为 30 天前的 3 条）；最后一行反而是最新 `2026-12-19 21:12`；3. 任意触发一条新流水（如 `/settings` 添加词条）→ 新流水出现在**第 1 行** | 列表统一按时间倒序（最新在前），或至少与运行期新流水插入方向一致 | `buildRecordLogs()` 按时间升序写死；`Records.tsx` 的 `filtered` 直接沿用 `recordLogs` 顺序不排序；而各 action 新增流水用 `[makeLog(...), ...state.recordLogs]` 前插 | `src/data/seed.ts:942-1038`（`buildRecordLogs`）；`src/pages/Records.tsx:53-68`（`filtered` 未排序）；`src/store/useAppStore.ts`（各 action 的 `[makeLog(...), ...recordLogs]` 前插） | 在 `Records.tsx` 的 `filtered` 返回前按 `parseTime(time)` 倒序排序：`return [...list].sort((a,b) => parseTime(b.time) - parseTime(a.time))`；或把种子流水按倒序生成（不影响 30 天前清理/回收站计数） |

---

## 7. 最终结论

### 结论：**放行（第二轮回归通过）**

- 第一轮 2 个 P0、6 个 P1 **全部确认已修复且不再复现**（真实 Chrome 点击 + 白盒双证）；P2 抽检的 8 项（P2-01/02/03/04/05/06/07/10）也已修复。
- 第一轮报告第 6 节的 5 条回归用例 **5/5 PASS**；上轮通过项（6 套风格、小红书卡片计数、记录二次确认/回收站、分享只读、VIEWER 只读、退回 3 次终止、AI 标识文案随状态）**全部回归通过、无副作用**。
- 门禁已收口为单一真源（`src/lib/guards.ts`：`factsReady` / `liveCompliance` / `canBeReady` / `checkPlatformLimits` / `eligibleForReview` / `isReviewLocked`），`updateArticle` 白名单、`revertToDraft`、`commitArticleMutation` 统一失效路径、出口实时复检、词库归一化与缓存失效均在白盒/浏览器中验证有效。
- 构建、`check:logic`（151/151）、`check:render`（12 路由）全部通过。

### 未修复 / 保留项（不阻断本轮放行）

1. **P2-08（架构限制）**：分享页仍依赖本机 localStorage，跨设备/清缓存不可用 → 需在 PRD/对外文案标注「同浏览器只读快照」，二期接云端存储后再视为真正的外部分享。
2. **P2-09（待产品确认）**：`READY` 仍可「立即标记已发布」跳过 `SCHEDULED`（`useAppStore.ts:983`）；属规格口径问题，请产品确认是保留「立即发布」还是统一走排期。
3. **QA-R2-01（新，P2 轻微）**：记录流水列表排序不一致（种子升序 / 新流水前插），建议顺手修 `Records.tsx` 排序，不阻断发布。

### 剩余风险

- 仅 Chrome（headless 1440×900）：未做 Firefox/Safari、移动端/窄屏回归。
- 无 SSR/首屏性能与压力测试；主包 762.25 kB（gzip 226 kB）仍有 Vite chunk 体积提示，建议后续 `manualChunks`。
- 分享页与数据均为前端本地存储演示架构（无后端/多用户/并发），跨设备、多人协作场景不在本次验证范围。
- 合规词库为字面匹配 + 归一化（NFKC/去空白分隔符）：未覆盖谐音、拼音、拆字、变体等对抗性绕过；运营侧仍需人工复核兜底。
- 本轮白盒为直接调用 store action（Node 环境载入种子），未覆盖浏览器多标签页同时修改同一 localStorage 的冲突场景。

---

## 附：本轮脚本与复跑方式

| 文件 | 用途 |
|---|---|
| `app/.qa/qa_browser_smoke.py` | 12 路由冒烟 + console/pageerror + 分享页 DOM 统计 |
| `app/.qa/qa_browser_flows.py` | 8 条核心交互路径（第 6 条已适配 30 天前清理确认；第 7/7b 覆盖 VIEWER 漏禁按钮） |
| `app/.qa/qa_browser_bugs.py` | 原 A–K 11 项缺陷「不再复现」复验 |
| `app/.qa/qa_r2_regression.py` | 第 6 节 5 条回归用例 + 原缺陷复现 + 上轮通过项（15 项） |
| `app/.qa/qa_r2_d5.py` | D5（VIEWER 只读）单独重跑（规避 `networkidle` 抖动） |
| `app/.qa/store_audit.ts` / `store_audit.cjs` | 白盒 17 项（VIEWER 全 action 守卫、updateArticle/createArticle 白名单、submitHumanReview 状态白名单、updateFact 自动降级、词库归一化/缓存失效、出口实时复检、AI 标识门禁、退回计数、revertToDraft、setAiLabel 兜底） |

```bash
cd F:/WorkBuddy/2026-12-19-00-59-28/app
# 需先启动 dev server: npm run dev -- --host 127.0.0.1 --port 5173
python .qa/qa_browser_smoke.py
python .qa/qa_browser_flows.py
python .qa/qa_browser_bugs.py
python .qa/qa_r2_regression.py
python .qa/qa_r2_d5.py
npx esbuild .qa/store_audit.ts --bundle --platform=node --format=cjs --outfile=.qa/store_audit.cjs && node .qa/store_audit.cjs
```
