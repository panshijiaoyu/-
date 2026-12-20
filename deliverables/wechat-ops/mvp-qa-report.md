# 公众号 + 小红书双平台内容运营平台（一期 MVP）· QA 独立验证报告

- 验证人：QA 工程师 严过关（Yan）
- 验证日期：2026-12-19
- 被测版本：`F:/WorkBuddy/2026-12-19-00-59-28/app`（Vite 5 + React 18 + TS + Tailwind 3 + zustand persist `wxops:v1` + recharts）
- 验证性质：**独立验证**（真实浏览器真实点击 + 白盒审计），不是复述工程师自检脚本

---

## 1. 测试环境与方式

### 1.1 构建与自检

| 项 | 命令 | 结果 |
|---|---|---|
| 生产构建 | `npm run build`（`tsc --noEmit && vite build`） | **退出码 0**，2221 modules，`dist/index.html 0.49 kB`、`css 38.08 kB`、`js 756.44 kB`；仅 Vite 的 chunk > 500 kB 提示（非阻断） |
| 工程师自检-逻辑 | `npm run check:logic` | **53 项断言全部 PASS**（失败 0） |
| 工程师自检-渲染 | `npm run check:render` | **12 个路由全部 PASS**（失败 0）；有 `useLayoutEffect does nothing on the server` 的 SSR 警告（仅 SSR 脚本自带，浏览器无此问题） |
| dev 启动 | `npm run dev -- --host 127.0.0.1 --port 5173` | 正常，`GET / → HTTP 200`，验证完毕已关闭进程 |

### 1.2 真实浏览器 / HTTP 验证方式

- **真实浏览器自动化**：Python **Playwright + 本机 Google Chrome（headless，1440×900）**，不是只跑 SSR/HTTP。脚本保存在 `app/.qa/`：
  - `qa_browser_smoke.py`：12 条路由逐页访问，监听 `console.error` / `pageerror`，校验每页关键文案、分享页 DOM 元素统计；
  - `qa_browser_flows.py`：8 条核心交互路径真实点击（含二次确认弹窗、角色切换、分享生成）；
  - `qa_browser_bugs.py`：11 个缺陷复现用例（每例独立 context / 独立 localStorage，互不污染）；
  - `store_audit.ts`（esbuild 打包后 node 运行）：白盒调用 store action，验证 UI 被禁用时 action 层是否有守卫、状态机是否可被通用 setter 绕过；
  - 截图证据：`app/.qa/shot-share.png`、`shot-share-generated.png`、`shot-bypass-block.png`、`shot-xhs-over-limit-publish.png`。
- **HTTP 验证**：`curl` 校验 dev server 200、`/favicon.ico` 404。
- 未修改任何业务源码；仅在 `app/.qa/` 下写测试脚本与截图/打包产物。

---

## 2. 逐页验证结果表

> 说明：全部页面均无白屏、无 React 报错（`pageerror` 计数 0）；首屏加载存在 1 条 `favicon.ico` 404 的 console error（见 P2-07），其余 console error 为 0。`/not-a-route` 正确重定向到 `/`。

| # | 页面 | 路由 | 可访问 | 白屏 / React 报错 | console error | 关键内容断言（设计要点） | 结论 |
|---|---|---|---|---|---|---|---|
| 1 | 工作台 | `/` | ✅ | 无 / 无 | 1（favicon 404） | 今日 3 条爆款选题推荐、待办、最近文章、双平台数据概览 全部存在（body 1509 字） | PASS |
| 2 | 智能选题 | `/topics` | ✅ | 无 / 无 | 0 | 今日 3 条推荐、选题池、选题采纳率 存在 | PASS |
| 3 | 内容创作（入口） | `/compose` | ✅ | 无 / 无 | 0 | 「选择一篇文章开始创作」+ 文章列表 | PASS |
| 4 | 内容创作（详情） | `/compose/:id` | ✅ | 无 / 无 | 0 | 结构化正文、排版风格、事实核查 存在 | PASS |
| 5 | 素材中心 | `/materials` | ✅ | 无 / 无 | 0 | 排版风格库（6 套）、配图库、品牌 VI 存在 | PASS |
| 6 | 参考情报 | `/reference` | ✅ | 无 / 无 | 0 | 参考情报使用说明、二创角度建议 存在 | PASS |
| 7 | 发布管理 | `/publish` | ✅ | 无 / 无 | 0 | 待发布/已排期/已发布 三个 Tab + 发布记录表 | PASS |
| 8 | 数据中心 | `/data` | ✅ | 无 / 无 | 0 | 「两平台指标口径不同，不可相加」、录入数据、文章表现排行 | PASS |
| 9 | 记录管理 | `/records` | ✅ | 无 / 无 | 0 | 操作流水、回收站、按条件清理 均存在 | PASS |
| 10 | 系统设置 | `/settings` | ✅ | 无 / 无 | 0 | 角色切换、平台规则配置、合规词库管理、AI 标识设置、数据管理 | PASS |
| 11 | 只读分享（有效 token） | `/share/s2026banker` | ✅ | 无 / 无 | 0 | 「只读分享」；**DOM 内 `button`=0、`input/textarea/select`=0、`contenteditable`=0**；含 AI 标识「已经过人工复核」 | PASS |
| 12 | 只读分享（无效 token） | `/share/invalid-token-xyz` | ✅ | 无 / 无 | 0 | 「分享链接已失效」失效页 + 返回工作台 | PASS |

补充实测：`/share/:token` 在撤销分享后立即失效（在 `/compose/ar_branch_to_hq` 点「撤销」→ 再开 `/share/s2026banker` 显示「分享链接已失效」）—— PASS。

---

## 3. 核心路径验证表

| # | 路径 | 结果 | 证据 |
|---|---|---|---|
| 1 | 工作台 →「采纳并创作」→ 进入 `/compose/:id` | **PASS** | 点击后跳转 `/compose/ar_ugl8512nqqw9n7`，标题预填「基金从业 vs 证券从业：银行人先考哪本更合适」，正文块 2 个（附 1 条 favicon 404 console 噪声，不影响功能） |
| 2 | 内容创作：切换 6 套风格，预览配色/标题装饰变化、正文文本不变 | **PASS** | 6 套主色分别 `#1F3A5F / #0B5FFF / #1B4D3E / #7C9C8D / #C2410C / #111111`；标题装饰 `underline / gradient / numbered / thin-line / block-tag / none` 6 种各自生效；每套切换后预览 `inner_text` 与初始完全一致；编辑器块数 2 → 2 零丢失 |
| 3 | 事实核查：把某条 fact 改 `unverified` → 提交人工复核禁用并显示原因 | **PASS** | `/compose/ar_campus_first_year`（已人工复核、3/3 已核实）：改为 unverified 后 `提交人工复核` 变 disabled，顶栏出现「「提交人工复核」当前不可用：仍有 1 条论断未核实…」；状态回退为「草稿」；改回 verified 后按钮恢复可用 |
| 4 | 合规：正文写「保本保息」→ 预检阻断、无法提交复核 | **部分通过（暴露 P0-01）** | 命中词 `保本保息 / 稳赚不赔 / 零风险` 全部列出，面板显示「高危阻断」，`提交人工复核` disabled 且原因「合规预检命中高危词，已硬阻断」——**阻断展示正确**；但该用例中文章初始为「已人工复核」，改正文后状态**仍为「已人工复核」**（未回退），`设为可发布` 仍可点 → 违反「变更即作废」，详见 P0-01 |
| 5 | 小红书视图：3:4 卡片分页出现、计数正确 | **PASS** | `/compose/ar_teller_to_rm`：`.xhs-card`=3 张，与「图集 3 / 18 张」一致；「标题 13 / 20」「正文 193 / 1000」「话题 5 / 10」；加话题到 10 后第 11 个被拦（toast「话题已达上限 10 个」）且计数保持 10 / 10；标题填 26 字后出现「已超限」且 Compose 导出被拦（toast「小红书限制未满足…已阻断导出」） |
| 6 | 记录管理：删除一条 → 二次确认 → 回收站可见 → 恢复 | **PASS** | 弹窗「影响条数：1 条（移入回收站，可恢复）」；取消不生效（12→12）；确认后流水 12→11、回收站 1；回收站点「恢复」→ 二次确认弹窗 → 恢复后流水 12、回收站 0。批量删除：勾 2 条 →「影响条数：2 条」→ 流水 12→10、回收站 2；「清空全部记录」弹窗「影响条数：10 条（不可恢复）」；「清空回收站」弹窗「影响条数：2 条（彻底删除）」；「清理已忽略选题」弹窗「影响条数：1 条选题」→ 清理成功；「清理 30 天前记录」→ 无数据时仅 toast 提示（种子流水仅 7 天内，见 P2-06） |
| 7 | 系统设置切 VIEWER → 创作页写操作不可用 | **部分通过（漏禁 P2-03）** | 切 VIEWER 后 TopBar 出现「只读模式」；`/compose/ar_monthly_plan`：标题输入、正文 textarea、6 个风格按钮、提交复核、设为可发布、事实核查、合规预检、抽屉内退回修改/转为草稿/排期/分享/AI 复选框 **全部 disabled**；但工作台「采纳并创作/忽略」、素材中心「删除配图」按钮**未禁用**（点击后被 store 拦截 + toast，无数据变更）→ P2-03 |
| 8 | 分享：生成 token → `/share/:token` 只读；不存在的 token 显示失效 | **PASS** | 在 `/compose/ar_campus_first_year` 面板生成 token（如 `slx0ydlruh6hg`），新页面打开：DOM 0 个 button / 0 个 input / 0 个 editable；显示「只读分享」+ 正文 + AI 标识「已经过人工复核」；`/share/no-such-token-404` 显示「分享链接已失效」 |

附加实测（规格点）：
- **returnCount 终止提示**：`/compose/ar_campus_first_year` 连续 3 次「退回修改」→ toast「已终止，建议放弃该选题（退回已达 3 次）」，顶栏与面板均出现终止提示 —— PASS。
- **AI 标识文案随真实状态变化**：DRAFT 面板「本文由 AI 辅助生成，尚未完成人工复核。」→ HUMAN_REVIEWED「本文由 AI 辅助生成，已经过人工复核。」→ 退回后自动变回「尚未完成人工复核」 —— PASS。
- **READY 后编辑正文回退 + returnCount+1**：`/compose/ar_monthly_plan` 改正文 → 状态「可发布」→「草稿」，面板「退回 1 次」 —— PASS。
- **种子数据/示例数据**：首屏即有 6 篇文章（覆盖 DRAFT / FACT_CHECKED / HUMAN_REVIEWED / READY / SCHEDULED / PUBLISHED）、6 选题、8 参考、指标与流水；各页均有「示例数据」轻量标注 —— PASS。

### 3.1 白盒审计（`app/.qa/store_audit.ts`，8 项，6 项异常=缺陷确认）

| 项 | 结果 | 说明 |
|---|---|---|
| VIEWER 下 `runFactCheck` | ❌ 无守卫 | VIEWER 调用成功：状态 `DRAFT → FACT_CHECKED`、流水 13→14 |
| VIEWER 下 `addLog` | ❌ 无守卫 | VIEWER 写入流水 14→15 |
| `updateArticle` 任意 status | ❌ 可绕过 | `ar_fund_vs_sec` 从 `DRAFT` 直接写成 `PUBLISHED`（未走核查/合规/复核） |
| `submitHumanReview` 状态前置校验 | ❌ 缺失 | 对 `PUBLISHED` 的 `ar_branch_to_hq` 调用返回 true，状态被打回 `HUMAN_REVIEWED` |
| `createArticle` 字段白名单 | ❌ 缺失 | 传入 `status:'PUBLISHED', returnCount:99` → 直接生成 `PUBLISHED`、facts=0、returnCount=99 的文章 |
| `canWrite` 角色矩阵 | ✅ | ADMIN/EDITOR=true，VIEWER=false |
| 词库变体（加空格） | ❌ 漏检 | 「保本 保息」不命中「保本保息」（仅命中「保本」）；「保 本 保 息」完全不命中 |
| 0 事实 READY 文章排期 | ❌ 无门禁 | `removeFact` 清空事实后 `schedulePublish` 仍返回 true 并置 `SCHEDULED` |

---

## 4. 缺陷清单

> 分级：**P0** 阻断使用 / 核心承诺失效；**P1** 功能不正确或体验严重；**P2** 次要 / 建议。
> 所有 P0/P1 均已用真实浏览器复现；P2 中标注「白盒」的为直接调用 store action 复现。

### P0（2 条）

---

#### P0-01　人工复核后修改正文不回退、可携带高危词直接「设为可发布」并发布（合规硬阻断 + 人工复核双失效）

- **级别**：P0
- **复现步骤**（浏览器实测）：
  1. 打开 `/compose/ar_campus_first_year`（种子文章，状态「已人工复核」，3/3 事实已核实）
  2. 在「结构化正文」第 1 段写入：`人工复核之后加一句：本产品保本保息，零风险。`
  3. 观察：顶栏状态仍为**「已人工复核」**；`合规预检`（合规结果被清空）；`设为可发布` 按钮**仍可用**
  4. 点「设为可发布」→ toast「已设为可发布（READY）」→ `/publish` 待发布列表出现该文
  5. 点「立即标记已发布」→ toast「已标记为已发布」
  6. 读 localStorage `wxops:v1`：`{status:'PUBLISHED', returnCount:0, compliance:null, blockText:'人工复核之后加一句：本产品保本保息，零风险。'}`
- **期望**：任何已进入复核阶段（HUMAN_REVIEWED 及之后）的文章，正文/标题/平台/XHS 信息发生实质变更时都必须回退 `DRAFT`（按规格至少 READY 之后必须回退并 `returnCount+1`），且 `设为可发布` 必须要求「事实全部核实 + 合规预检通过（非 block）」。编辑后本应回到草稿并禁止携带高危词出稿。
- **实际**：`updateArticle` 的结构性变更回退逻辑只覆盖 `READY / SCHEDULED / PUBLISHED`（→DRAFT+returnCount+1）与 `FACT_CHECKED / COMPLIANCE_PASSED`（→DRAFT），**漏了 `HUMAN_REVIEWED`**；同时 `markReady` 只校验 `status==='HUMAN_REVIEWED' && aiLabel`，**不复核 facts 与 compliance**。结果：复核后注入「保本保息/零风险」仍可 → READY → SCHEDULED/PUBLISHED，`returnCount` 不增加。
- **涉及文件:行号**：
  - `src/store/useAppStore.ts:463-476`（回退分支缺少 `HUMAN_REVIEWED`）
  - `src/store/useAppStore.ts:704-733`（`markReady` 无 facts/compliance 校验）
  - `src/pages/Compose.tsx:164-169`（`readyDisabled` 只判 status + aiLabel）
  - `src/store/useAppStore.ts:455-460`（结构性字段判定不含 facts/aiLabel，见 P0-02/P1-05）
- **修复建议**：
  1. 在 `updateArticle` 结构性变更分支把 `HUMAN_REVIEWED` 纳入「回退 DRAFT + returnCount+1」（或对所有非 DRAFT 状态统一回退）；
  2. `markReady` 内增加 `factsReady(article).ok` 与 `checkArticleCompliance(article, words).level !== 'block'` 硬校验（同时清空过期 `compliance`）；
  3. `Compose.tsx` 的 `readyDisabled/readyReason` 同步展示「需重新核查/预检」原因。

---

#### P0-02　READY 之后事实增删不校验：清空全部事实（0 条）或新增未核实事实，仍为「可发布」并可排期/发布

- **级别**：P0
- **复现步骤**（浏览器实测，两条路径）：
  - A：`/compose/ar_monthly_plan`（READY，2 条事实已核实）→ 打开「事实核查」→ 逐条点垃圾桶删除 2 条 → 面板显示「还没有事实论断」（0 条），顶栏状态仍为**「可发布」** → `/publish` 待发布列表有该文 → 点「排期」→ toast「已排期：2026-12-20 09:00」，状态「已排期」
  - B：同一文章 → 点「新增事实」（新事实默认 `unverified`）→ 面板「已验证 2 / 3，仍有 1 条论断未核实」→ 顶栏状态仍为**「可发布」** → `/publish` 排期成功
  - 白盒：0 事实的 READY 文章调用 `schedulePublish` 返回 true 并置 `SCHEDULED`
- **期望**：硬约束「facts 必须 ≥1 且全部 `verified`」在状态机任何出口（设为可发布、排期、标记发布）都必须成立；事实增删属于「事实核查结论失效」的写操作，READY/SCHEDULED 及之后应回退 `DRAFT`。
- **实际**：`addFact` / `removeFact` 仅以 `{ facts }` 调用 `updateArticle`，未进入结构性分支、`facts` 也不参与指纹，状态与 `returnCount` 均不变；`schedulePublish` / `markPublished` 只校验 status，不复核 facts 与合规。最终可发布 0 条事实的文章。
- **涉及文件:行号**：`src/store/useAppStore.ts:540-558`（addFact）、`585-594`（removeFact）、`455-460`（结构性字段判定）、`759-794`（schedulePublish 无复检）、`796-841`（markPublished 无复检）、`94-111`（factsReady 未被出口调用）
- **修复建议**：
  1. `addFact / removeFact / updateFact` 凡是导致 `factsReady().ok` 变为 false 的，统一走「回退 DRAFT（`returnCount+1` 视规则）+ 清空 compliance」；
  2. 在 `schedulePublish` / `markPublished` 入口统一做「factsReady + 合规复检（实时计算而非读缓存）+ aiLabel」三重复核，任意不通过返回 false 并给出原因。

---

### P1（6 条）

---

#### P1-01　已排期/已发布文章修改事实核实状态不回退

- **级别**：P1
- **复现步骤**：`/compose/ar_afp_cfp`（种子、状态「已排期」）→ 事实核查面板把唯一 fact 改为「未核实」→ 顶栏状态仍为**「已排期」**（`submitHumanReview` 因 facts 不通过才被禁）；改回「已核实」后仍为「已排期」，且 `/publish` 已排期列表仍含该文。
- **期望**：事实状态由 verified 改为 unverified 时，任何非 DRAFT 状态（含 SCHEDULED/PUBLISHED）都应失效回退。
- **实际**：`updateFact` 的回退名单是 `['FACT_CHECKED','COMPLIANCE_PASSED','HUMAN_REVIEWED','READY']`，缺 `SCHEDULED`、`PUBLISHED`；且此时只清 fingerprint 不处理排期记录。
- **涉及文件:行号**：`src/store/useAppStore.ts:560-583`（名单在 572 行）
- **修复建议**：名单改为「`status !== 'DRAFT'` 即回退 DRAFT（READY 及其后 `returnCount+1`）」，同时把关联的 `publishRecords` 排期记录作废/标记取消。

---

#### P1-02　「提交人工复核」缺当前状态前置校验：已排期文章可被打回 HUMAN_REVIEWED，排期记录悬挂

- **级别**：P1
- **复现步骤**：
  1. `/compose/ar_afp_cfp`（状态「已排期」）→ `提交人工复核` 按钮**可用**（Compose 的 `submitDisabled` 只排除 PUBLISHED）
  2. 点击 → toast「已提交人工复核」，状态变为**「已人工复核」**
  3. `/publish`：已排期 Tab 计数变 0（该文不在列表中），但下方「发布记录」表仍存在该文的「已排期」记录，排期与文章状态不一致（悬挂）
  4. 白盒：对 `PUBLISHED` 的 `ar_branch_to_hq` 调 `submitHumanReview` 同样返回 true，状态被改回 `HUMAN_REVIEWED`
- **期望**：`submitHumanReview` 只允许 DRAFT / FACT_CHECKED / COMPLIANCE_PASSED / REJECTED（待提交复核阶段）；对 READY / SCHEDULED / PUBLISHED 应拒绝并提示「当前状态不可提交复核」；若允许回退须同步清理/作废 `publishRecords`。
- **实际**：`submitHumanReview` 无任何当前状态校验；`Compose.tsx` 的禁用条件只判断了 `PUBLISHED`。
- **涉及文件:行号**：`src/store/useAppStore.ts:671-702`（无状态前置校验）、`src/pages/Compose.tsx:152-162`（`submitDisabled` 只排除 PUBLISHED）
- **修复建议**：action 内加状态白名单；`submitDisabled` 改为白名单判断（`['DRAFT','FACT_CHECKED','COMPLIANCE_PASSED','REJECTED'].includes(status)`）；若状态在 READY 之后回退，需把 `publishRecords` 中 scheduled 记录置为 cancelled 并留痕。

---

#### P1-03　合规预检 block 不会回退 READY/SCHEDULED 等状态；词库更新后存量文章不失效、不复检，可直接「标记已发布」

- **级别**：P1
- **复现步骤**（浏览器实测）：
  1. `/settings` → 合规词库新增高危词 `理财`（广告法极限词 / block）→ toast「词条已添加」
  2. `/compose/ar_afp_cfp`（状态「已排期」，标题含「理财」）→ 点「合规预检」→ 面板显示「高危阻断」（命中 `理财` ×3）→ 但顶栏状态**仍为「已排期」**
  3. `/publish` → 已排期 → 点「立即标记已发布」→ toast「已标记为已发布」→ 状态「已发布」
- **期望**：合规预检结果为 `block` 时，任何状态（含 HUMAN_REVIEWED/READY/SCHEDULED/PUBLISHED）都应硬阻断并回退；排期/发布前应实时复检，不得依赖缓存 `article.compliance`；词库新增/删除高危词时，已通过文章应失效。
- **实际**：`runCompliance` 仅在 `status ∈ {FACT_CHECKED, COMPLIANCE_PASSED}` 时回退 DRAFT，其他状态保持；`schedulePublish` / `markPublished` 完全不复核；`submitHumanReview` 也使用缓存 `article.compliance ?? ...`。
- **涉及文件:行号**：`src/store/useAppStore.ts:626-668`（block 回退分支 636-637）、`684`（用缓存 compliance）、`759-794`、`796-841`、`addComplianceWord/removeComplianceWord:1026-1054`（未使受影响文章失效）
- **修复建议**：block 结果对非 DRAFT 一律回退 DRAFT 并清空缓存；发布/排期入口实时 `checkArticleCompliance`；词库变更可提供「重新预检受影响的已通过文章」或直接置 `compliance=undefined` 强制复检。

---

#### P1-04　系统设置：编辑「AI 标识文案模板」会把「新建文章默认开启 AI 标识」复选框误关

- **级别**：P1
- **复现步骤**：
  1. `/settings` → AI 标识设置：默认复选框「新建文章默认开启 AI 辅助生成标识」= 勾选
  2. 在「文案模板」输入框里敲任意 1 个字符（模板变 `本文由 AI 辅助生成，{state}。X`）
  3. 复选框**自动变成未勾选**（`aiLabelEnabled` 被写为 `undefined`）
  4. 随后 `/topics` → 采纳新选题创建文章 → 发布设置面板里 AI 复选框为未勾选，`设为可发布` 被禁且原因「需开启 AI 辅助生成标识」
- **期望**：编辑模板只更新 `aiLabelTemplate`，不得改动 `aiLabelEnabled`。
- **实际**：模板输入框 `onChange` 写成 `setAiLabel(e.target.checked, e.target.value)`；文本框的 `e.target.checked` 是 `undefined`，于是 `aiLabelEnabled` 被写成 `undefined`（假值）。
- **涉及文件:行号**：`src/pages/Settings.tsx:311-316`（`onChange` 在 314 行）、`src/store/useAppStore.ts:1078-1085`
- **修复建议**：改为 `setAiLabel(aiLabelEnabled, e.target.value)`；`setAiLabel` 增加类型/布尔兜底 `aiLabelEnabled: enabled === true`。

---

#### P1-05　READY 之后关闭 AI 标识不回退，可无 AI 标识发布

- **级别**：P1
- **复现步骤**：`/compose/ar_monthly_plan`（READY，AI 标识已开启）→ 面板「发布设置」取消勾选「AI 辅助生成标识」（面板提示「关闭后文章不显示 AI 标识（将无法设为可发布）」）→ 顶栏状态**仍为「可发布」**，`/publish` 待发布列表仍含该文 → 可继续排期/发布
- **期望**：`markReady` 对 aiLabel 有硬门禁（`useAppStore.ts:716`），但该门禁只在「设为可发布」那一刻校验一次；READY 及之后关闭 AI 标识应回退 `/ 失效`（至少清回 HUMAN_REVIEWED/DRAFT），排期与发布前也要复检 aiLabel。
- **实际**：`updateArticle` 结构性字段为 `title/blocks/platform/xhs`（`455-460`），`aiLabel` 变更属于非结构分支，状态不失效；发布出口也不检查 aiLabel。
- **涉及文件:行号**：`src/store/useAppStore.ts:455-460`、`469-476`、`704-733`、`796-841`；`src/components/PublishSettingsPanel.tsx:156-161`
- **修复建议**：把 `aiLabel` 纳入结构性变更字段；或在 `markReady` 之后的状态里一旦 `aiLabel === false` 即判定门禁不满足（出口复检）。

---

#### P1-06　`/publish` 页导出不校验小红书限制，与 `/compose` 的「超限阻断导出」不一致

- **级别**：P1
- **复现步骤**（正常 UI 流程即可复现）：
  1. `/compose/ar_teller_to_rm`（小红书文章）把标题改为 26 字：`柜员转岗客户经理必备的三张证书与简历写法全解析附模板`（「标题 26 / 20（已超限）」）
  2. 合规预检 → 提交人工复核 → 设为可发布（**全程没有「标题超限」这道路障**）
  3. 去 `/compose` 点「导出」会被拦：「小红书限制未满足（标题 / 正文 / 图集 / 话题超限），已阻断导出」（正确）
  4. 但到 `/publish` 待发布列表里点该文「导出」→ **直接下载** `柜员转岗客户经理必备的三张证书与简历写法全解析附模板_小红书卡片.html`，无任何超限提示
  5. （另：用 localStorage 构造「标题 27 字 + 12 个话题」的已发布文章，`/publish` 同样直接下载）
- **期望**：超限提示与导出行为一致：任何导出入口都必须执行同一套 `titleOver / bodyOver / cardsOver / tagsOver` 校验；或超限时禁止设为可发布。
- **实际**：限制校验只写在 `Compose.tsx:176-189` 的 `handleExport`；`Publish.tsx:47-54` 的 `handleExport` 完全跳过校验；`markReady` 也不校验小红书限制。
- **涉及文件:行号**：`src/pages/Publish.tsx:47-54`、`src/pages/Compose.tsx:176-189`、`src/store/useAppStore.ts:704-733`
- **修复建议**：把「平台限制校验」抽成共享函数（基于 `PLATFORM_LIMITS` 或 `platformRules`），在 `Publish.handleExport`、`Compose.handleExport` 与 `markReady`（小红书）统一调用；不通过时给明确阻断原因。

---

### P2（10 条）

| 编号 | 级别 | 标题 | 复现步骤 | 期望 | 实际 | 涉及文件:行号 | 修复建议 |
|---|---|---|---|---|---|---|---|
| P2-01 | P2 | VIEWER 下 action 层缺守卫：`runFactCheck` / `addLog` 可写 | 白盒：`setRole('VIEWER')` 后对 DRAFT+事实已核文章调 `runFactCheck` → 成功，状态 `DRAFT→FACT_CHECKED`、流水 +1；调 `addLog` → 流水 +1 | action 内统一 `if (!canWrite(role)) return` | UI 已禁用，但直接调用/未来复用入口可越权写状态与流水 | `useAppStore.ts:596-623`（runFactCheck 无守卫）、`903-908`（addLog 无守卫） | 两个 action 首行加 `canWrite` 判定并 notify |
| P2-02 | P2 | 通用 setter 绕过状态机：`updateArticle` 可写任意 `status`；`createArticle` 接受 `status/returnCount` 覆盖 | 白盒：`updateArticle(id,{status:'PUBLISHED'})` 使 DRAFT 直接变 PUBLISHED；`createArticle({title, platform:'wechat', status:'PUBLISHED', returnCount:99})` 生成 facts=0 的已发布文章 | `updateArticle` 不接受 status（或白名单仅允许 DRAFT 降级）；`createArticle` 仅接受白名单业务字段 | 任意 status 可写，`...input` 直接覆盖流程字段 | `useAppStore.ts:445-487`（453 行 `...patch`）、`411-443`（432 行 `...input`）；`PublishSettingsPanel.tsx:70`（「转为草稿」即依赖它写 status，且不加 returnCount） | 拆出专门的状态迁移方法；`updateArticle` 的 `Partial<Article>` 改为只允许内容字段的 `ArticlePatch`；`createArticle` 只取白名单字段，其余丢弃 |
| P2-03 | P2 | VIEWER 全站只读存在 UI 漏禁按钮 | 切 VIEWER 后：`/` 工作台「采纳并创作」「忽略」按钮 `disabled=false`（点击后 toast 拦截、无数据变化）；`/materials` 配图卡片右上「删除配图」按钮 `disabled=false`（点击 toast 拦截）；`/publish` READY/SCHEDULED/PUBLISHED 列表的「排期/立即标记已发布/录入数据」等按钮同样未 disabled | 写操作相关按钮在 VIEWER 下应禁用（与其他页面一致） | 依赖 store 拦截，视觉与规范不一致「只读」预期 | `pages/Dashboard.tsx:219-225`；`components/Materials.tsx:24-31`、`196`；`pages/Publish.tsx:148-163`、`169-176`、`181-195` | 统一使用 `canWrite(role)`/`writable` 给写按钮加 `disabled` 与 title 提示 |
| P2-04 | P2 | 合规词库匹配未归一化：加空格可绕过；单字「最」硬阻断误伤「最近/最后」 | ① 白盒：正文「保本 保息」不命中「保本保息」；「保 本 保 息」全部不命中。② 浏览器：`/compose/ar_fund_vs_sec` 正文改为「最近很多同学问考证顺序怎么排。」→ 合规预检「高危阻断」，命中词「最」（片段「…银行人先考哪本更合适 最近很多同学问考证顺序怎么…」），提交备禁 | 匹配前对文本与词条做归一化（去空白/全半角/标点）；避免单字「最」这类会大量误伤的词条，或改为词边界/语境规则 | `matchCompliance` 用 `toLowerCase().indexOf` 逐字面匹配；种子词库把单字 `最` 设为 block | `lib/wordlist.ts:38-63`（48 行 indexOf）；`data/seed.ts:42` | 增加 normalize（NFKC + 去空白/分隔符）；把「最」改为 warn 或换成多字极限词（最…/史上最…）；补充「最近/最后/最初」白名单提示 |
| P2-05 | P2 | REJECTED 仍可继续「退回修改」累加计数，可 3 连点直接触发终止 | `/compose/ar_campus_first_year` 面板「退回修改」点击 3 次：每次都能点（仅 DRAFT 时禁用），计数 1→2→3，第 3 次直接出现「已终止，建议放弃该选题（退回已达 3 次）」 | 已退回状态应先重新提交复核才能再次退回，或按钮在 REJECTED 时禁用 | 仅以 `status === 'DRAFT'` 作为禁用条件，REJECTED 可反复点 | `components/PublishSettingsPanel.tsx:59-66`；`useAppStore.ts:735-757` | 禁用条件改为「仅待复核/已复核可退回」；重复退回不计入 or 需先重新提交 |
| P2-06 | P2 | 种子流水最早仅 6 天前，「清理 30 天前记录」初始恒为 0 条，无法演示该分支 | `/records` → 按条件清理 → 清理 30 天前记录 → 仅 toast「没有 30 天前的记录可清理」，无二次确认弹窗 | 种子数据应包含若干 30 天前的流水，以便演示「按条件清理」二次确认 + 影响条数 | 种子流水用 `dateTimeOffset(-6 … -1)`，全部在 7 天内 | `data/seed.ts:937-1036`（如 941 行 `dateTimeOffset(-6,-2)`）；`pages/Records.tsx:104-118` | 在种子流水追加 2-3 条 `dateTimeOffset(-40/-60)` 的历史流水 |
| P2-07 | P2 | 首屏加载存在 `favicon.ico` 404 的 console error | 打开任意页面：控制台 `Failed to load resource: the server responded with a status of 404 (Not Found)`；`curl -I /favicon.ico` → 404（`response` 监听未捕获到页面资源，属浏览器自动请求） | 控制台无错误 | `index.html` 未声明 favicon，Vite 返回 404 | `index.html:1-13`（无 `<link rel="icon">`） | 补一个 favicon（`public/favicon.svg` + `<link rel="icon">`） |
| P2-08 | P2 | 只读分享页依赖 localStorage，换设备/清缓存即显示「链接已失效」 | 在 A 浏览器生成 `/share/<token>`，把链接复制到另一个浏览器/隐身窗口打开 → 「分享链接已失效」 | 分享链接可在任意设备打开（对外分享的基本语义） | `Share.tsx` 从本地 zustand（localStorage）按 token 反查文章；数据只在作者本机 | `pages/Share.tsx:9-16`；`lib/storage.ts:1-89` | MVP 已在架构里预留 adapter；报告需向产品标注「当前仅为同浏览器只读快照」，二期接云端存储后才是真正的外部分享 |
| P2-09 | P2 | READY 可直接「立即标记已发布」，跳过 SCHEDULED 且无排期时间 | `/publish` 待发布 Tab 直接点「立即标记已发布」→ 状态 READY→PUBLISHED，`publishRecords` 只有 `publishedAt` 无 `scheduledAt` | 规格状态序列为 `READY → SCHEDULED → PUBLISHED`；若「立即发布」是刻意设计，需在规格/文案中明确 | `markPublished` 允许 `READY` 或 `SCHEDULED`；CLI 规格仅写明序列顺序 | `useAppStore.ts:796-841`（804 行允许 READY）；`pages/Publish.tsx:156-163` | 与产品确认：要么去掉 READY 上的「立即标记已发布」，要么在 PRD/架构补「READY 可直接发布」的说明 |
| P2-10 | P2 | 「转为草稿」不增加 returnCount 也不清理 compliance | `/compose/ar_campus_first_year` 面板点「转为草稿」：状态 DRAFT，`returnCount` 仍 0，`compliance` 仍为 pass（内容未变） | 规格要求「READY 之后编辑正文回退 DRAFT 且 returnCount+1」；手动作废是否计次未定义 | `updateArticle({status:'DRAFT'})` 绕过状态机，不计次、不清缓存 compliance | `components/PublishSettingsPanel.tsx:67-75`；`useAppStore.ts:445-487` | 与产品确认口径；建议拆成专用 `revertToDraft()` action（是否 +1 次、是否清 compliance 明确化） |

---

## 5. 验证覆盖度自评（诚实说明）

**已验证通过（真实浏览器）**
- 10 个产品路由 + 有效/无效分享页 + 未知路由重定向：全部可达、无白屏、无 React 报错
- 6 套排版风格实时切换：配色/标题装饰确实变化，正文与块数零丢失（内容与样式分离成立）
- 小红书 3:4 卡片自动分页、封面 + 内容卡、标题/正文/图集/话题实时计数与超限提示
- 合规词库 5 组词命中 → 阻断展示、命中上下文片段、提交被禁用原因文案
- 事实核查未通过 → 提交禁用 + 具体原因（未核实/存疑条数）
- 记录管理：单条删除（取消/确认）、批量删除、清空回收站、清空全部、清理已忽略选题、回收站恢复，**每一条都走 `ConfirmDialog` 二次确认并显示「影响条数」**（唯一例外是 0 条时的 toast 提示，未确认即无可删）
- READY 后编辑正文 → DRAFT + returnCount+1；连续 3 次退回 → 终止提示
- AI 标识文案随真实复核状态变化（草稿/已复核/被退回后自动切换）
- 分享页 DOM 零交互元素；撤销分享后链接立即失效；无效 token 失效页
- VIEWER 下创作页/抽屉所有写控件禁用（除 P2-03 列出的两处 UI 漏禁）
- 种子数据可用：首屏即内容，各页「示例数据」标注齐全

**未覆盖 / 受环境限制**
- 未做多浏览器（仅 Chrome）；未做移动端窄屏适配检查（仅 1440×900）
- 未做真实云端/跨设备分享（当前架构仅 localStorage，见 P2-08）
- 未做性能/压力（recharts 首屏包体 756 kB，Vite 提示 chunk 偏大，建议后续 `manualChunks`）
- 工程师自检脚本 `check:logic` / `check:render` 已跑通，但它们没有覆盖本报告 P0/P1 中的任何一条（它们只验了「READY 之后改正文回退」，没验 HUMAN_REVIEWED、facts 增删、合规缓存、AI 标识开关、SCHEDULED 复核回退等路径）

---

## 6. 结论

### 结论：**不放行**（存在 2 个 P0 核心硬约束可被绕过）

产品的主流程、页面完整度、样式系统、小红书卡片、记录/回收站二次确认、分享只读页、种子数据等**完成度很高**，53 项逻辑自检 + 12 路由渲染自检全绿；但独立验证发现**产品最核心的两条承诺（「事实核查是硬门槛」「高危词硬阻断」）在真实交互里可被绕过**，且都是普通操作路径而非畸形输入：

1. **P0-01**：人工复核之后改正文不会回退（`updateArticle` 回退名单漏 `HUMAN_REVIEWED`，`markReady` 不校验 facts/compliance），可把「保本保息/零风险」写进已复核文章 → 设为可发布 → 标记已发布（localStorage 实证 `PUBLISHED + compliance:null + blockText 含保本保息`）。
2. **P0-02**：READY 后增删事实不触发任何失效，清空全部事实（0 条）或新增未核实事实仍「可发布」，可直接排期/发布。
3. 此外 P1-01/02/03 构成同一类「状态失效链」缺陷：`updateFact` 漏 SCHEDULED/PUBLISHED、`submitHumanReview` 无状态前置校验（已排期文章可被打回已人工复核、排期记录悬挂）、合规 block 不回退 READY/SCHEDULED 且发布出口使用缓存合规结果（新增高危词后已排期文章仍可标记已发布）。

### 最需优先修复 Top3

1. **P0-01 人工复核后编辑正文不回退 / 可绕过合规硬阻断发布** —— `useAppStore.ts:463-476`、`704-733`、`Compose.tsx:164-169`
   - 修复要点：结构性变更回退条件覆盖 `HUMAN_REVIEWED`（或所有非 DRAFT）；`markReady` 复检 `factsReady + 实时合规 + aiLabel`。
2. **P0-02 READY 之后增删事实不校验（0 事实/未核实事实可发布）** —— `useAppStore.ts:540-558`、`585-594`、`759-794`、`796-841`
   - 修复要点：facts 变更纳入「内容失效」逻辑；`schedulePublish / markPublished` 统一实时复检 facts + 合规 + aiLabel。
3. **P1-03 合规 block 不回退 READY/SCHEDULED、词库更新后存量文章不失效且发布不复检**（与 P1-01/P1-02 同批修） —— `useAppStore.ts:626-668`、`684`、`759-841`
   - 修复要点：block 对非 DRAFT 一律回退；发布出口实时 `checkArticleCompliance` 而非读缓存；词库变更使受影响文章 `compliance` 失效。
   - 顺带 1 行修复（性价比最高）：**P1-04** `Settings.tsx:314` 把 `setAiLabel(e.target.checked, e.target.value)` 改成 `setAiLabel(aiLabelEnabled, e.target.value)`。

> 建议：修复 P0-01 / P0-02 及 P1-01/02/03（同一处状态机与出口复检逻辑）后，回归以下用例即可重新评估放行：
> ① 已人工复核文章改正文 → 状态回退 DRAFT 且 `设为可发布` 被禁；
> ② READY 后删除全部事实/新增未核实事实 → 状态回退且 `排期/立即标记已发布` 被拒；
> ③ 已排期文章改事实 → 回退 DRAFT、排期记录作废、`提交人工复核` 被拒；
> ④ 新增高危词后对 READY/SCHEDULED 文章点合规预检 → block 即回退且不可发布；
> ⑤ `/publish` 导出与 `/compose` 导出对小红书超限行为一致。

---

## 附：测试脚本与证据清单

| 文件 | 用途 |
|---|---|
| `app/.qa/qa_browser_smoke.py` | 12 条路由真实浏览器逐页验证 + 分享页 DOM 统计 |
| `app/.qa/qa_browser_flows.py` | 8 条核心交互路径（真实点击） |
| `app/.qa/qa_browser_bugs.py` | 11 个缺陷复现（A–K） |
| `app/.qa/store_audit.ts` / `.qa/store_audit.cjs` | 白盒 action 守卫 / 状态机绕过审计（8 项） |
| `app/.qa/shot-share.png` | 有效分享页截图（无任何按钮） |
| `app/.qa/shot-share-generated.png` | 新生成 token 的分享页 |
| `app/.qa/shot-bypass-block.png` | P0-01 绕过后页面截图 |
| `app/.qa/shot-xhs-over-limit-publish.png` | P1-06 超限小红书文章出现在 /publish 并导出 |

> 复跑方式（需先启动 `npm run dev` @ 5173）：
> ```bash
> cd F:/WorkBuddy/2026-12-19-00-59-28/app
> python .qa/qa_browser_smoke.py
> python .qa/qa_browser_flows.py
> python .qa/qa_browser_bugs.py
> npx esbuild .qa/store_audit.ts --bundle --platform=node --format=cjs --outfile=.qa/store_audit.cjs && node .qa/store_audit.cjs
> ```
> 脚本使用 Python 环境的 Playwright（`channel="chrome"` 调本机 Chrome，headless）。验证完成后已关闭 dev server，未修改任何业务源码。
