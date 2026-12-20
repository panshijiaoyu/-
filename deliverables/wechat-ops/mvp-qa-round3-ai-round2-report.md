# AI 内容能力补齐（FR-70~82 / T11~T15）· QA 回归验证报告（Round 2 · 最后一轮）

- 验证人：QA 工程师 严过关（Yan）
- 验证日期：2026-12-20
- 被测版本：`F:/WorkBuddy/2026-12-20-00-39-33/app`（工程师已完成第 1 轮缺陷修复，IS_PASS: YES）
- 对应首轮报告：`mvp-qa-round3-ai-report.md`（2×P1 + 3×P2）
- 验证性质：**独立回归验证**（重新构建 + 真实联网 + 真实 Chrome 点击 + 白盒 store 审计），未修改任何业务源码
- 约定：**PASS = 预期行为成立 / 首轮缺陷不再复现**

---

## 0. 结论摘要（先看这里）

| 项 | 结论 |
|---|---|
| 构建 / 类型 / 自检 | ✅ `tsc --noEmit` 0 error；`npm run build` 通过（2240 modules，`js 908.92 kB / gzip 275.84 kB`）；`check:logic` **249/249**；`check:render` **13 路由 + 4 断言 0 失败** |
| 首轮 2×P1 | ✅ **全部关闭**（QA-R3-01、QA-R3-02 均不再复现，含真实浏览器证据） |
| 首轮 3×P2 | ✅ **全部关闭**（QA-R3-03 / 04 / 05 中 03、04 已修；05 为产品范围项，保持为观察） |
| 首轮观察项 3（adoptTopic 守卫） | ✅ 已修（仅拦联网选题，种子选题链路不回归） |
| 白盒审计（128 项） | **126 PASS / 2 FAIL** → 2 个 FAIL 均为同一条**新发现 P2 遗留**（QA-R3-06） |
| 白盒 XHS 端到端（14 项） | **14/14 PASS** |
| 真实浏览器（7 个脚本 87 项） | **87 PASS / 0 FAIL** |
| 新发现缺陷 | **P0 × 0 / P1 × 0 / P2 × 1**（QA-R3-06） |
| 智能路由判定 | **NoOne（本轮无需返工）** + 1 条 P2 记为 **Known Issue**，并请产品确认 H-15 口径 |
| 放行结论 | ✅ **放行（GO，附 1 项已知遗留 P2）** |

---

## 1. 验证环境

| 项 | 值 |
|---|---|
| Node / Shell | v22.23.4 / Git Bash（Windows） |
| 服务 | `npm run preview -- --port 4173`（生产 `dist` + `enginePlugin`），`GET /→200`、`GET /api/engine/status→ok:true` |
| 引擎状态 | `search.active=bing`；`llm.configured=false`；`image.fallback=design-svg`（无 key，与 PRD §1.4 边界一致） |
| 浏览器 | Chrome 158.0.8127.108（headless）+ Playwright Python 1.66.1 |
| 数据隔离 | 每脚本独立 browser context / 每段白盒 `resetAllData()` |
| 引擎零改动核实 | `server/engine.mjs` / `src/lib/engine.ts` mtime 仍为基线 `00:43`（本轮未变） |
| 新增/更新脚本 | `.qa/store_audit_r3.ts`（按新语义更新）、`.qa/e2e_xhs_r2.ts`、`.qa/qa_r3_degraded_b.py`、`.qa/qa_r3_dup.py`、`.qa/qa_r3_reload_btn.py`、`.qa/qa_r3_smoke13.py`；沿用 `.qa/qa_r3_{topics,flows,wb,sync,regress}.py`、`.qa/regress_r3.ts` |

---

## 2. 构建与自检（独立重跑）

| 项 | 命令 | 实测 |
|---|---|---|
| 类型检查 | `npx tsc --noEmit` | 退出码 0 |
| 生产构建 | `npm run build` | 退出码 0：`2240 modules`；`css 43.45 kB(gzip 8.16)`；`js 908.92 kB(gzip 275.84)`（较首轮 +3.6 kB，仅 Vite chunk 提示） |
| 逻辑自检 | `npm run check:logic` | **`==== 合计 249 项，通过 249 项，失败 0 项 ====`**（首轮 219 → +30 项） |
| 渲染自检 | `npm run check:render` | **13 路由 0 失败** + 4 条 ADMIN 断言 PASS（SSR `useLayoutEffect` 警告为既有噪声） |

### 2.1 关于 `package.json:12` 脚本改动（工程师请求核实）

| 核实点 | 结论 |
|---|---|
| 改动内容 | `esbuild scripts/selfcheck.ts --format=cjs --outfile=.tmp-check/selfcheck.cjs` → `--format=esm --outfile=.tmp-check/selfcheck.mjs` |
| 改动是否必要 | ✅ 合理：新增的 store 级用例使用**顶层 `await`**（`scripts/selfcheck.ts:888,905,935,949,967`），CJS 不支持 TLA；`package.json` 已声明 `"type":"module"`，输出 `.mjs` 可被 node 直接以 ESM 运行 |
| 是否影响断言覆盖 | ✅ 无遗漏：219 → **249**（+30 条），且我抽检首轮报告记录的 **35 个既有断言标签全部仍在**（如 `T11：5 个命名空间独立 key，与 wxops:v1 分离`、`T14：卡片总数不超过上限 18 张`、`T15：命中优先 AI 素材（/generated/*.png，provider=imagegen-asset）` 等）。唯一需注意：ESM 输出默认 ASCII 转义（esbuild `charset`），不影响运行 |
| 是否有残留引用 | ✅ 全仓（`app/`、`deliverables/`）无 `selfcheck.cjs` 的文档/脚本引用；`.tmp-check/selfcheck.cjs` 为构建产物残留，无副作用 |
| 是否引入联网依赖 | ✅ 否：新增用例通过 `installEngineStub()` 注入 mock fetch（`scripts/selfcheck.ts:860-915`），自检仍可离线确定性复跑（本轮 3 次运行均 249/249） |

---

## 3. 首轮缺陷回归结论（逐条）

### 3.1 QA-R3-01（P1）「换一批」恒返回 0 条 + 当日池被污染为 degraded → **已修复（关闭）**

| 验收点 | 结果 | 证据 |
|---|---|---|
| 换一批产出新选题 | **PASS** | 浏览器：首屏 3 条 → 点「换一批」→ `daily_topics_v1.items=2`、`degraded=false`、`focusCursor=1`；白盒：新增 2 条且标题与既有不重复或按下述 P2 说明 |
| 连续 2 次换一批 | **PASS（可达）** | 白盒第 2 次仍 `新增>0`、`focusCursor=2`、`degraded=false`；连续换批均保留已采纳项（`items` 含已采纳 id） |
| degraded 不再被误置 | **PASS** | 「无新结果」分支返回原池（`dailyTopics.ts:288-297`），store 仅在 `res.pool.degraded` 时镜像降级（`useAppStore.ts:2186-2198`） |
| 真断网才降级 + 空态不回退旧选题 | **PASS** | 浏览器拦截 `**/api/engine/topics`：`degraded=true, items=0`；横幅「联网不可用，未生成当日新选题（已标记降级…）」；**同时出现「今日暂无可用选题（联网降级）」空态，页面 http 来源链接数 = 0**（旧 3 条不再冒充） |
| 冷却期内不重复打网络 | **PASS** | `inRetryCooldown=true`；拦截计数在刷新后保持 `1 → 1`（无新请求）；`probeDateChange()=false` |
| 冷却到期可自愈 | **PASS** | 将 `generatedAt` 回拨 30 分钟后刷新 → `degraded=false, items=3`（真实联网重新生成成功） |
| 7 天去重默认不含今日 | **PASS** | `getRecentTitles(hist,7)` 不含今天、仍剔除 8 天前；`includeToday=true` 时包含今天（语义保留）；`getRecentTitles` 单测 3 例全通过 |
| 轮换游标 | **PASS** | `refreshBatch` 取 `pool.focusCursor+1`；`focusForRotation(1)='基金从业'`、`(2)='银行校招'`；落盘 `focusCursor` 随换批递增；操作流水记录「检索主题轮换至「N」」 |
| 无来源联网选题拦截 | **PASS** | `generateXhsFromTopic` 仍拦截；新增 `adoptTopic` 对**带 engine 的联网选题**无 `sourceUrl` 时返回 null 并提示；种子模板选题（无 engine）链路不变（UAT：`/topics` 种子「采纳并创作」仍可用） |

> ⚠️ **残留问题见 §4 QA-R3-06（P2）**：换一批可拿到新候选，但会与当日已出现标题重复 / 单批只有 2 条 / 第 2 次轮换候选与第 1 次相同。

### 3.2 QA-R3-02（P1）「一键出笔记」6 张图集不进工作台 → **已修复（关闭）**

| 验收点 | 结果 | 证据 |
|---|---|---|
| 一键出笔记后工作台同步 6 张 | **PASS** | 浏览器 `.qa/qa_r3_sync.py`：点击前 `cards=5`（占位补齐）→ 点击后 `工作台 cards=6 == 生成稿 cards=6`；右栏缩略图 6 个 |
| 手动「重新装载」可用 | **PASS** | 浏览器：按钮存在（count=1），点击后 toast 成功且 `cards=6`；白盒 `reloadXhsWorkbench` 在 2 张占位 → 6 张真实卡片 |
| 重新装载保留左栏文案 | **PASS** | 白盒：改 `title/body/tags` 后重新装载 → `title='QA 手工标题'`、`body='QA 手工正文'`、`tags='基金从业,银行'` 全部保留；合规/一致性/AI 标识状态保留 |
| 不一致提示 | **PASS（代码+自检）** | `XhsStudio.tsx:447-449` 当 `wb.cards.length !== wbArticleCardCount` 显示 chip「工作台卡片 N 张 ≠ 当前笔记 M 张，请点「重新装载」」 |
| 导出不再因「图集仅 2 张」被阻断 | **PASS** | 导出 button `title` 已变为真实业务原因：「尚未确认 AI 生成标识（FR-35 / FR-67）；导出包缺少 7 项：01-cover.png（缺配图）…」 |
| VIEWER 只读 | **PASS** | VIEWER 下「重新装载」disabled |
| 端到端可导出 | **PASS** | `.qa/e2e_xhs_r2.ts`：6 张卡逐张切到已覆盖组合 → `replaceCardAsset(resolve())` 全部命中 `imagegen-asset`（`/generated/*.png`）→ 确认 AI 标识/合规/一致性 → `checkExportPackage` **ok=true，files=11**（6 张 `01-cover.png`… + 5 个文本件）；回退一张后立即转为阻断并指出 `01-cover.png（缺配图）` |

### 3.3 QA-R3-03（P2）卡片数/门禁口径不一致 → **已修复（关闭）**

| 验收点 | 结果 | 证据 |
|---|---|---|
| 占位补齐 ≥5 | **PASS** | 浏览器：种子文章 `ar_teller_to_rm` 装载后 `cards=5`；从当日选题装载 `cards=5`（`kinds=['cover','content','content','content','content']`）；`padPlaceholderCards` 仅在不足时补，不覆盖真实卡片 |
| 口径统一 | **PASS** | `workbenchReadyCheck` 下限改为 `cardsMin`；`exportCheck` 文案改「图集 N 张，至少需 5 张（FR-75 ②）」；全仓 grep 无「建议 ≥5」残留 |

### 3.4 QA-R3-04（P2）首次直进 `/xhs` 无可选题 → **已修复（关闭）**

| 验收点 | 结果 | 证据 |
|---|---|---|
| 挂载即确保当日池 | **PASS** | 全新会话直进 `/xhs`：下拉 4 项可选（3 条当日网选题 + 占位项），均带来源；此前为 3 项全 disabled |
| 空态引导 | **PASS（代码+自检）** | `XhsStudio.tsx:512` 「去智能选题生成今日选题」跳 `/topics`（`T14`/`QA-R3-04` 自检 11 条相关断言通过） |

### 3.5 QA-R3-05（P2，产品范围项）素材覆盖 12/30 → **维持（非缺陷，转观察）**

- manifest 仍为 12 条（6 场景 × navy-gold/ink-teal），1080×1440、2.34~2.99MB、`hasText=false`、prompt 含 `no text`；`/materials` 12 张 PNG 实际加载成功（`naturalWidth=1080`）。
- 12/12 覆盖组合命中 `imagegen-asset`；未覆盖组合回退 design-svg（`fallback=true`）。覆盖率问题与 Q-29 的 P0 范围一致，归入 P1 阶段补齐，**不阻断本期**。

### 3.6 首轮观察项

| 观察项 | 结论 | 证据 |
|---|---|---|
| 观察 3：`adoptTopic` 不拦无来源题 | ✅ 已修（联网选题拦、种子链路保留） | 白盒：给联网选题抹掉 `sourceUrl` → `adoptTopic` 返回 null + 提示「该选题来源待补…请先换一批带来源的选题」；未抹除的种子题仍可采纳 |
| 观察 1/2/4（降级文案、无 key 必失败、历史保留项 P2-08/P2-09/QA-R2-01） | 状态不变 | 降级文案已随 QA-R3-01 修正（见 §3.1）；其余为既有口径/保留项，不阻断 |

---

## 4. 新发现缺陷（Round 2）

### P2 · QA-R3-06 「换一批」可重复推送当日已出现的标题 / 单批仅 2 条 / 第 2 次轮换候选与第 1 次相同

| 项 | 内容 |
|---|---|
| 级别 | **P2（Known Issue，不阻断放行；但与 FR-71 ③ / H-15「7 天重复率 = 0」字面口径存在偏差，需产品确认口径）** |
| 复现 | 全新会话 → `/topics`（自动 3 条）→ 连续点击「换一批」2 次，观察 `daily_topics_v1` 与选题池 |
| 实际 | ① 第 1 次换一批：`focusCursor=1`（基金从业），引擎只返回 **2** 条，其中 `AFP金融理财师…` 与首屏第 3 条**标题完全相同**；② 第 2 次换一批：`focusCursor=2`（银行校招），引擎返回的 2 条与第 1 次**完全相同** → 同日 pending 选题中重复标题累计 **3 条**（`total` 9→11→13）；③ 今日 3 条区（池）本身不出现重复（旧批次已被替换），重复只沉淀在「选题池 · 全部」列表里 |
| 期望 | FR-71 ③：7 天窗口内相似度 ≥0.8 的标题不再出现（换一批同样生效）；H-15：7 天重复率 = 0；每次换一批应给出 3 条候选 |
| 实测数据（引擎侧） | 同一 query 集下：默认 focus→3 条；`基金从业`→2 条（`AFP…`、`2026中级会计师…`）；`银行校招`→**与基金从业相同的 2 条**；`AFP`→2 条（`在职提升观察…`、`2026中级会计师…`）；`经济师`→2 条；`银行从业`→3 条（`校招速看｜各校园招聘…`、`AFP…`、`校招速看｜银行校园招聘网…`）。即：**轮换能换到新候选，但候选池与当日首屏重叠，且部分 focus 之间候选完全相同** |
| 根因 | 修复方案把「当天已出现的标题」整体移出了 7 天去重窗口（`dailyTopics.ts:166-181` `includeToday=false`）→ 换一批不会被排空，但也不再拦截当日重复；`refreshBatch` 合并时只按 `keptIds`（已采纳）去重，未按「当日已出现标题」去重（`useAppStore.ts:2200-2208`）；引擎侧 exclude 仍为硬过滤、focus 维度区分度不足（`engine.mjs:826,891`，本期不可改） |
| 影响面 | 选题池同一天出现重复标题条目（同来源、同 URL），运营可手动删除；不影响「每日 3 条」主触发、不影响来源真实性/合规/质量门禁/导出；换一批会少给（2 条而非 3 条） |
| 证据 | `.qa/qa_r3_dup.py` 输出（`pendingDup` 0 → **1** → **3**；`poolTitles` 第 1/2 次相同）；`.qa/audit_r3_r2_out.txt` 2 条 FAIL：`「换一批」新选题不与已有标题重复（7 天去重生效）`、`第 2 次换一批不与既有标题重复（7 天去重仍生效）`；截图 `.qa/shot-r3b-topics-after-refresh.png` |
| 修复建议（小改动，编排层即可） | 1. 合并阶段按「当日已出现标题」去重：`freshRefs` 过滤掉 `normalizeTitle` 命中当日已有（含已替换掉的旧条目）的条目，仍允许少于 3 条；<br>2. `refreshDailyBatchTopics` 增加 `excludeToday: true` 语义：先按「不含当日」求候选，若不足 3 条，再把「当日已出现标题」作为 exclude 追加请求一次（引擎侧补位靠换 focus）；<br>3. `TOPIC_FOCUS_ROTATION` 去重合并等效 focus（`基金从业`/`银行校招` 候选重叠），或改为「按已用 focus 记录」跳过重复候选；<br>4. 换一批结果 <3 条时，在 toast 明示「本次仅找到 N 条新选题（其余候选 7 天内已推送）」 |
| 路由 | 非本轮阻断项 → 记录为 **Known Issue**；若产品认定 H-15 必须 0 重复，则此项升级为 P1 并需一轮 hotfix（改动约 20 行，仅 `dailyTopics.ts` / `useAppStore.refreshDailyBatch`） |

### 观察（非缺陷）

1. **重新装载会覆盖卡片级修改**：点「重新装载」后 `card.title` 等卡片级编辑被笔记卡片重建（左栏文案 / 合规状态 / AI 标识保留）。属按钮明确语义，但建议加二次确认或在按钮 title 注明「会覆盖卡片级修改」（若用户在「一键出笔记」之后再次生成，卡组会再次被重建）。
2. **换一批每次只 2 条**（见 QA-R3-06 ③）：`FR-71` 要求 3 条，当前候选充足度受引擎候选池限制。
3. `/share/invalid-token-xyz` 页面文本仅 70 字（失效页设计如此，非渲染异常）。

---

## 5. 回归总表（本轮全部用例）

| 脚本 / 审计 | 覆盖 | 结果 |
|---|---|---|
| `npx tsc --noEmit` | 类型 | 0 error |
| `npm run build` | 生产构建 | PASS（2240 modules） |
| `npm run check:logic` | 引擎/编排自检 | **249/249** |
| `npm run check:render` | 13 路由 SSR + 4 断言 | **0 失败** |
| `.qa/store_audit_r3.ts`（白盒，真实联网） | FR-70~82 全量（含本轮新语义：冷却/轮换/占位/重载/adopt 拦截） | **128 项：126 PASS / 2 FAIL**（=QA-R3-06） |
| `.qa/e2e_xhs_r2.ts`（白盒端到端） | 一键出笔记→工作台 6 张→素材库替换→导出自检→回退 | **14/14 PASS** |
| `.qa/regress_r3.ts` | 既有稿件不受质量门禁影响 | **4/4 PASS** |
| `.qa/qa_r3_topics.py` | FR-71 主触发/同日不重复/换一批/9 路由 | **20 PASS / 0 FAIL** |
| `.qa/qa_r3_sync.py` | 一键出笔记 → 工作台同步 | **5 PASS / 0 FAIL** |
| `.qa/qa_r3_wb.py` | 新会话 /xhs 可选题 / 装载 5 张 / 卡片编辑 / 改文案不改图 | **13 PASS / 0 FAIL** |
| `.qa/qa_r3_flows.py` | 质量门禁 UI + 人工确认 + 设置页 + 素材矩阵 + 卡片编辑面板 | **29 PASS / 0 FAIL** |
| `.qa/qa_r3_regress.py` | 分享只读 / 失效 token / VIEWER 只读（换一批、采纳、素材禁用、一键出笔记） | **7 PASS / 0 FAIL** |
| `.qa/qa_r3_degraded_b.py` | 断网降级空态 / 不回退旧 3 条 / 冷却不重试 / 到期自愈 | **8 PASS / 0 FAIL** |
| `.qa/qa_r3_reload_btn.py` | 重新装载按钮 / 卡数 6 / VIEWER 禁用 | **5 PASS / 0 FAIL** |
| `.qa/qa_r3_smoke13.py` | 13 路由 console/pageerror | **13/13 无 console error、无 pageerror**（失效页文本短属设计） |
| `.qa/qa_r3_editor_fields.py` | CardEditor 字段清单（FR-76 覆盖证据） | 13 个字段标签 + 9 个操作按钮齐全 |

**首轮缺陷复验汇总**

| 编号 | 级别 | 状态 | 复验方式 |
|---|---|---|---|
| QA-R3-01 | P1 | ✅ 已关闭 | 白盒 6 项 + 浏览器 8 项（真实联网 + 断网拦截 + 冷却/自愈） |
| QA-R3-02 | P1 | ✅ 已关闭 | 浏览器 5 项 + 白盒 5 项 + 端到端 14 项 |
| QA-R3-03 | P2 | ✅ 已关闭 | 浏览器（5 张占位）+ 文案 grep |
| QA-R3-04 | P2 | ✅ 已关闭 | 浏览器（新会话 `/xhs` 4 项可选） |
| QA-R3-05 | P2（范围项） | ➖ 维持观察 | manifest 复核 + 覆盖率统计 |
| 观察 3 | — | ✅ 已修 | 白盒 adoptTopic 拦截 2 项 + 种子链路不回归 |

---

## 6. 智能路由判定

| 项 | 判定 |
|---|---|
| 首轮 2×P1 / 3×P2 | **已验证修复，无需再派 Engineer** |
| 新发现 QA-R3-06（P2） | 记为 **Known Issue**（不阻断）；**归属：可选 Engineer 小改动（hotfix）**，且需 **产品（Alice）先确认 H-15 口径**（「7 天重复率 = 0」是否含当日；换一批产出少于 3 条是否可接受） |
| 脚本侧问题 | 本轮自行修正 3 处（`getRecentTitles` 新语义、冷却后自愈需回拨 `generatedAt`、无效 token 页文本长度阈值），不计入缺陷 |

**判定：Send To NoOne（本轮无阻断项，放行）**；QA-R3-06 以 Known Issue 形式流转至产品确认，若确认必须修则走 hotfix 而非本轮阻断。

---

## 7. 放行结论

> ### ✅ **放行（GO）** —— 首轮 2×P1 + 3×P2 全部关闭；附 1 项 P2 已知遗留（QA-R3-06）

**放行依据**
- 构建/类型/自检全部通过（`249/249`、13 路由 0 失败、`tsc` 0 error）。
- **QA-R3-01 关闭**：换一批可拿到新候选、已采纳项保留、`degraded` 不再误置；真断网才降级、显示「今日暂无可用选题（联网降级）」且不回退旧 3 条；冷却期不重复打网络、到期可自愈。
- **QA-R3-02 关闭**：一键出笔记 → 工作台 6 张（= 生成稿）→ 6 缩略图 → 逐卡替换 AI 素材 → 导出自检 `ok=true`（11 个文件）→ 回退即转阻断；手动重新装载可用并保留左栏文案。
- **QA-R3-03 / 04 关闭**：占位补齐 5 张、口径与文案统一（无「建议 ≥5」残留）；新会话直进 `/xhs` 即可选题。
- **XF-19 无回退**：13 路由 0 console error / 0 pageerror；分享页只读；VIEWER 只读（含「换一批」「重新装载」「禁用素材」「一键出笔记」）；既有稿件不受质量门禁误伤；`wxops:v1` 仍 version 2、5 个命名空间独立；引擎零改动。

**已知遗留（不阻断）**
1. **QA-R3-06（P2）**：换一批可重复当日已出现标题 / 单批仅 2 条 / 第 2 次轮换候选与第 1 次相同 → 选题池同日出现重复条目（今日 3 条池不受影响）。建议下轮以 ~20 行 hotfix 收口（见 §4 修复建议），并请产品确认 H-15 是否含当日重复。
2. **QA-R3-05（范围项）**：素材覆盖 12/30，实际命中 AI 素材约 40%（Q-29 P0 范围，P1 阶段补齐）。
3. **历史保留项不变**：P2-08（分享页依赖本机 localStorage）、P2-09（READY 可直接立即发布）、QA-R2-01（记录流水排序）。

**剩余风险**
- 全链路仅在 Chrome 158（headless，1440×900 / 1500×1000）验证；未覆盖 Firefox / Safari / 移动端窄屏 / 多标签页并发。
- 无 key 环境：`engine=rule` 生成稿在默认阈值下（实测 647 字 < 1200）恒落 `DRAFT_QUALITY_FAIL`，属口径一致性但影响首日体验；`engine=llm` 路径与 ImageGen 在线路径仍未验证（FR-73 ⑥ 未覆盖）。
- 换一批的效果依赖必应中国候选集（同一 query 集高度稳定），属外部依赖波动。
- 素材 H-18「抽检 ≥30 张逐字比对」本轮仍只做了机器校验（12/12 无文字 prompt、`hasText=false`）+ 目视抽检 2 张。
- 主包 `js 908.92 kB (gzip 275.84 kB)` 仍有 chunk 体积提示，建议后续 `manualChunks`。

---

## 附：复现方式

```bash
cd F:/WorkBuddy/2026-12-20-00-39-33/app
npx tsc --noEmit && npm run build && npm run check:logic && npm run check:render
npm run preview -- --port 4173

# 白盒
./node_modules/@esbuild/win32-x64/esbuild.exe .qa/store_audit_r3.ts --bundle --platform=node --format=cjs --outfile=.qa/store_audit_r3.cjs && node .qa/store_audit_r3.cjs   # 126/128
./node_modules/@esbuild/win32-x64/esbuild.exe .qa/e2e_xhs_r2.ts --bundle --platform=node --format=cjs --outfile=.qa/e2e_xhs_r2.cjs && node .qa/e2e_xhs_r2.cjs               # 14/14
./node_modules/@esbuild/win32-x64/esbuild.exe .qa/regress_r3.ts --bundle --platform=node --format=cjs --outfile=.qa/regress_r3.cjs && node .qa/regress_r3.cjs               # 4/4

# 真实浏览器（Chrome 158 headless + Playwright Python）
python .qa/qa_r3_topics.py        # FR-71（含换一批）
python .qa/qa_r3_degraded_b.py    # 断网降级空态 + 冷却/自愈
python .qa/qa_r3_sync.py          # 一键出笔记 → 工作台同步
python .qa/qa_r3_wb.py            # 工作台装载 / 卡片编辑 / 改文案不改图
python .qa/qa_r3_reload_btn.py    # 重新装载按钮 / VIEWER 只读
python .qa/qa_r3_flows.py         # 质量门禁 UI / 设置 / 素材矩阵 / 卡片编辑面板
python .qa/qa_r3_regress.py       # 分享只读 / VIEWER 只读
python .qa/qa_r3_smoke13.py       # 13 路由 console/pageerror
python .qa/qa_r3_dup.py           # QA-R3-06 复现（换一批重复标题统计）
python .qa/qa_r3_editor_fields.py # CardEditor 字段清单
```

> 本轮验证未修改任何业务源码；`public/generated/` 仍为 6×`card-*.svg` + 12×PNG + `manifest.json`（manifest 时间戳未变）；`server/engine.mjs`、`src/lib/engine.ts` 未改动；preview 服务已停止。
