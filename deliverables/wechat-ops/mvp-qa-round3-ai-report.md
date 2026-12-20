# AI 内容能力补齐（FR-70~82 / T11~T15）· QA 独立验证报告（第三轮增量）

- 验证人：QA 工程师 严过关（Yan）
- 验证日期：2026-12-20
- 被测版本：`F:/WorkBuddy/2026-12-20-00-39-33/app`（工程师 IS_PASS: YES 交付）
- 对应文档：`09-增量PRD-AI内容能力补齐.md`、`10-增量架构设计-AI内容能力补齐.md`
- 历史基线：`mvp-qa-report.md`（2×P0 / 6×P1 / 10×P2）、`mvp-qa-round2-report.md`（已放行，保留 P2-08/P2-09/QA-R2-01）
- 验证性质：**独立复跑 + 真实联网 + 真实 Chrome 点击 + 白盒 store 审计**；未修改任何业务源码、未改动 `server/engine.mjs` / `src/lib/engine.ts`、未改动 `public/generated/manifest.json` 与 12 张 PNG（验证前后目录文件数一致：6×`card-*.svg` + 12×PNG + manifest.json）
- 约定：**PASS = 预期行为成立**；**FAIL = 与 PRD/架构不符的源码缺陷**

---

## 0. 结论摘要（先看这里）

| 项 | 结论 |
|---|---|
| 构建 / 类型 / 自检 | ✅ `tsc --noEmit` 0 error；`npm run build` 通过（2240 modules，`js 905.28 kB / gzip 274.19 kB`）；`check:logic` **219/219**；`check:render` **13 路由 + 4 断言 0 失败** |
| 白盒审计（自定义 115 项） | **112 PASS / 3 FAIL**（失败项均指向下述 P1/P2 缺陷） |
| 真实浏览器（6 个脚本 69 项） | **65 PASS / 4 FAIL** |
| 新发现缺陷 | **P0 × 0 / P1 × 2 / P2 × 3** |
| 智能路由判定 | **Engineer（源码 Bug，需派回工程师修复后回归）** |
| 放行结论 | ❌ **本轮不放行（Conditional NO-GO）**：主链路 FR-70/72/73/76/77/79~82 通过，但 **FR-71 辅助档「换一批」恒失败并污染当日池**、**FR-75/76/78「一键出笔记 → 工作台 → 导出包」金路径断裂**两项 P1 需修复后回归（Round 2） |

---

## 1. 验证环境

| 项 | 值 |
|---|---|
| OS / Shell | Windows（Git Bash） |
| Node | v22.23.4 |
| 服务 | `npm run preview -- --port 4173`（`dist` 生产构建 + `enginePlugin` 中间件，`GET / → 200`，`GET /api/engine/status → ok:true`） |
| 引擎状态（实测） | `search.active=bing`（必应中国免密钥，ready）；`llm.configured=false`；`image.configured=false, fallback=design-svg` → **与 PRD §1.4 边界一致（无 key）** |
| 浏览器 | 本机 Chrome **158.0.8127.108**（headless，viewport 1440×900 / 1500×1000），Playwright Python 1.66.1（`channel="chrome"`，本轮临时安装） |
| 白盒 | esbuild 打包 `.qa/store_audit_r3.ts` → node 运行；`fetch('/api/…')` 代理到 `http://127.0.0.1:4173`（走真实联网） |
| 数据隔离 | 浏览器每脚本独立 context / localStorage；白盒每段 `resetAllData()` 复位种子 |
| 新增脚本 | `.qa/store_audit_r3.ts`、`.qa/regress_r3.ts`、`.qa/qa_r3_topics.py`、`.qa/qa_r3_flows.py`、`.qa/qa_r3_wb.py`、`.qa/qa_r3_sync.py`、`.qa/qa_r3_degraded.py`、`.qa/qa_r3_regress.py`、`.qa/qa_r3_editor_fields.py`、`.qa/audit_r3_out.txt`、`.qa/shot-r3-topics-after-refresh.png` |

---

## 2. 构建与自检（独立重跑，非复述）

| 项 | 命令 | 实测结果 |
|---|---|---|
| 类型检查 | `npx tsc --noEmit` | 退出码 0，无输出 |
| 生产构建 | `npm run build` | 退出码 0：`2240 modules transformed`；`dist/index.html 0.55 kB`、`css 43.45 kB (gzip 8.16)`、`js 905.28 kB (gzip 274.19)`；仅 Vite「chunk > 500 kB」提示（非阻断，较第二轮 762 kB 增大 143 kB，见 §7 剩余风险） |
| 逻辑自检 | `npm run check:logic` | `==== 合计 219 项，通过 219 项，失败 0 项 ====`（与工程师声称一致） |
| 渲染自检 | `npm run check:render` | `==== 渲染检查 13 个路由，失败 0 个 ====`（`/`,`/topics`,`/compose`,`/compose/ar_fund_vs_sec`,`/materials`,`/xhs`,`/reference`,`/publish`,`/data`,`/records`,`/settings`,`/share/s2026banker`,`/share/invalid-token`）+ 4 条 ADMIN 断言 PASS；仍存在 SSR `useLayoutEffect` 警告栈（既有噪声） |
| 引擎零改动 | 文件时间戳/行为 | `server/engine.mjs`、`src/lib/engine.ts` mtime 仍为基线 `00:43`（本轮未变）；5 接口实测响应协议不变 |

> **自检通过 ≠ 验收通过**：下列两个 P1 缺陷均**未被 219 项自检覆盖**——自检直接调用 `lib` 纯函数，未覆盖「store 编排 + 真实引擎返回」的复合行为（换一批的空结果处理、工作台装载时机）。

---

## 3. 逐项验收（FR-70~82 / XF-11~19 / H-15~19）

### 3.1 FR-70 联网检索可观测 / FR-71 每日 3 条

| 验收点 | 结果 | 证据（实测） |
|---|---|---|
| 进入选题页自动联网生成 3 条 | **PASS** | 真实引擎：`POST /api/engine/topics → engine=rule, provider=bing, topics=3`；白盒 `ensureDailyTopicsOnEnter()` 新增 3 条；浏览器 `/topics` 首屏出现 3 张卡 + 3 个 `a[href^=http]` |
| 3 条 100% 带真实 `sourceUrl`（H-15） | **PASS** | `https://www.sohu.com/a/710932700_121124003`、`https://job.icbc.com.cn/pc/index.html`、`https://www.licaiedu.com/afp`；索引 `items[].sourceUrl` 全 http |
| 来源可信度 / 时效标注（FR-70 ②④） | **PASS** | 列表显示「联网检索 · 搜狐 · 标题（一般来源）」可点击；`sourceTrust` ∈ {authority, general}；`judgeSourceTrust` 白名单命中（gov.cn/pbc/csrc/银行业协会/新华人民央视…）；`isStaleSource` 超 365 天标「较旧来源」 |
| 同日多次进入不重复生成（XF-12 ①） | **PASS** | 白盒连续 3 次 `ensureDailyTopicsOnEnter` → `topics` 9→9→9；浏览器刷新后 `topics 9 → 9`；`probeDateChange()=false / hasTodayPool()=true` |
| 日期锚 + 本地持久化（§4.4） | **PASS** | `daily_topics_v1 = {schemaVersion:1,date:"2026-12-20",engine:"rule",provider:"bing",degraded:false,items:3}` 独立 key；`wxops:v1` 不含该 key（长度 28460，version 始终 2） |
| 7 天去重（归一化 + 相似度 ≥0.8） | **PASS** | `normalizeTitle('２０２６ 银行从业·考试！')==='2026银行从业考试'`；近似标题相似度 0.91（判重）、无关 0.10（不误判）；`getRecentTitles(7d)` 剔除 8 天前、保留 6 天前与今天 |
| 生成写入审计流水 | **PASS** | `recordLogs[0].title='每日自动生成 3 条选题（联网·规则；检索：bing）'` |
| **辅助档「换一批」只替换未采纳项** | **FAIL（QA-R3-01，P1）** | 已采纳项确实保留（`items=[已采纳]`），但**新选题恒为 0 条**；浏览器 toast：「联网不可用，未生成当日新选题（已标记降级…）」；引擎连测 3 次 `exclude=[当日 3 条]` 恒返回 `topics:[]` |
| 断网降级可观测、不冒充当日选题 | **PASS（含缺陷放大）** | 注入断网：`degraded=true`、`topics 9→9`（无伪造）、toast「联网不可用，未生成新选题（内容引擎未启动或不可达）」；但**降级后当日剩余时间无法自愈**（见 QA-R3-01） |
| 无来源选题禁写稿（FR-71 ②） | **PASS** | `generateXhsFromTopic(无 sourceUrl)` → 返回 `null`、`articles` 数量不变、toast「该选题来源待补：无来源选题禁用写稿（FR-71 ②）」；UI「采纳并创作」在无来源时 disabled + 「来源待补 · 禁写稿」 |
| 可选定时跨天检查（6h） | **PASS**（代码走查） | `src/pages/Topics.tsx:41-46` `setInterval(ensureDailyTopicsOnEnter, DATE_CHECK_INTERVAL_HOURS*3600*1000)`（=6h，来自 `config.ts`，无硬编码）；关闭页面不生成（与 Q-28 一致） |

### 3.2 FR-72 文章质量门禁（真实联网生成一篇公众号文章）

实测样本：`从柜员到行长，银行员工晋升需要通多少关？`（engine=rule，sources=1，blocks=13，facts=1）

| 验收点 | 结果 | 证据 |
|---|---|---|
| 四口径机检（锚点≥90% / 合规零命中 / 字数 1200~2000 / ≥3 H2+来源） | **PASS** | 实测报告：`anchorCoverage` 锚点覆盖 1/1=100% 但「存在 2 个未登记锚点：[src:2]、[src:3]」→ false；`compliance` 命中 0 处 → true；`wordCount` **正文 647 字（要求 1200~2000）** → false；`structure` 「缺少风险提示」→ false |
| 不达标置 `DRAFT_QUALITY_FAIL` 并列出 failures，不静默放行 | **PASS** | `status=DRAFT_QUALITY_FAIL`、`failures=3`；UI 状态徽标「质量未达标」；面板列出四口径明细 |
| `canBeReady()` 阻断并列原因 | **PASS** | `reasons=['事实核查未通过：仍有 1 条论断未核实…','质量门禁未通过：事实锚点覆盖率：… / 字数：正文 647 字（要求 1200~2000 字） / 结构完整：…']` |
| **实时复算、不读缓存**（构造缓存与真实不一致） | **PASS** | 篡改 `qualityReports[id].passed=true, failures=[]` 后：`runQualityGate(...).passed=false`、`canBeReady.ok=false`（门禁无视缓存） |
| 质量报告落盘可回溯（FR-72 ②） | **PASS** | `quality_reports_v1` 含 `articleId/checkedAt/engine/checks[4]/failures/fingerprint`；面板「重新机检」按钮可实时复算 |
| 结构性变更清 `compliance/fingerprint/qualityOverride/qualityReports` | **PASS** | `updateArticle(id,{title})` 后 `qualityReports[id]===undefined`、`qualityOverride===undefined`（计数 before=1 → after=0） |
| 人工确认出口：必须填原因 + 留痕 + 审计 | **PASS** | 空原因 → 拒（toast「人工确认必须填写原因（留痕可审计）」）；UI 按钮在未填原因时 `disabled=True`；确认后 `qualityOverride={at,operator:"管理员",note,fingerprint:"abfc44d4"}`；`recordLogs[0].title='人工确认质量达标：…（原因：…；未达标项：3 项）'`；`quality_reports_v1` 落 `humanOverride` |
| 留痕仅在指纹匹配时生效；改正文自动失效 | **PASS** | 补齐事实（verified）后确认 → `isOverrideValid=true`、`canBeReady.ok=true` 且 `waived=['质量四口径未达标，已由人工确认豁免（管理员 · 2026-12-20 …）：QA…']`；追加一段正文后 → `isOverrideValid=false`、`canBeReady.ok=false`（重新阻断）、`evaluateQuality → passed=false` |
| 质量门禁适用范围不误伤既有稿件（XF-19） | **PASS** | 无 `generation` 的既有 READY 文章 `ar_monthly_plan`：`isQualityGated=false`、`canBeReady.ok=true`、`quality===undefined`（不因新增口径回退旧稿） |
| 生成链路仍受事实核查 / 合规 / AI 标识约束 | **PASS** | 机器事实一律 `unverified`（需人工核实）；`canBeReady` 同时要求 `aiLabel===true` 与实时合规非 block |

> **口径提示（非缺陷，需产品知悉）**：在无 key（`engine=rule`）的现实条件下，本次真实样本四口径中 **3 项不达标**（锚点含未登记锚点、正文 647 字 < 1200、缺风险提示）。即「联网生成的文章」在默认配置下**必然落入 `DRAFT_QUALITY_FAIL`**，需人工改稿至 1200~2000 字或走人工确认。这与 PRD 的降级口径一致（无 key 为兜底），但会显著影响首日体验，建议在 PRD/文案中前置说明（或按 Q-31 调整默认字数阈值）。

### 3.3 FR-73 大模型双轨配置

| 验收点 | 结果 | 证据 |
|---|---|---|
| `llm_config_v1` 只存非敏感元数据 | **PASS** | `setLlmMeta({llm:{configured:true,model:'deepseek-chat',baseUrl:'https://api.deepseek.com/v1'}})` → 落盘仅 `{schemaVersion:1,baseUrl,model,configuredAt}`；无 key 字段 |
| key 不入 localStorage、不明文 | **PASS** | 全量 localStorage 扫描 `/sk-[A-Za-z0-9]{16,}/` → 无命中；`envTemplate()` 含 `LLM_BASE_URL / LLM_API_KEY / LLM_MODEL` 三项 |
| 设置页状态自检「规则 / 大模型」 | **PASS** | `/settings` 实测含「规则 / 大模型」双轨说明 + `.env.local` 模板复制入口；引擎 `status.llm.configured=false` 时显示降级说明 |
| 无 key 时文章页明示降级 | **PASS** | 创作页 `ProvenanceBadge` 显示引擎/来源口径（`engine=rule`）；自检 `T13` 覆盖 |

### 3.4 FR-74~78 小红书精细化管理

| 验收点 | 结果 | 证据 |
|---|---|---|
| 小红书选题复用同一 `daily_topics_v1` + 个人号过滤 | **PASS** | `/xhs` 下拉选项来自当日池（经 `/topics` 生成后 3 项可选，均带来源）；`xhsTopicCandidates` 按 `platformFit ∈ {XHS_ONLY,BOTH}` + 合规词库过滤，页面标注「已按个人号合规过滤 N 条」「纯知识科普 · 不营销 / 不导流 / 不卖课」 |
| **首次直接进 /xhs 的可选题性** | **FAIL（QA-R3-04，P2）** | 全新会话直接 `/xhs`：下拉 3 项全 `disabled`（种子选题 `来源待补 · 禁写稿`），页面无「去生成今日选题」引导，必须先访问 `/topics` |
| 双栏工作台（左文案 / 右图片） | **PASS** | 浏览器实测区块「精细化管理工作台（左文案 / 右图片）」；左栏字段：笔记标题（≤20，实时 `13/20`）、笔记正文（≤1000）、话题（`5/10`）、AI 标识确认；右栏卡片缩略图（编号 badge + 3:4） |
| 卡片级编辑字段齐全（FR-76 ①） | **PASS** | 实测编辑器标签：`卡片类型`(kind)、`卡片标题（≤20 字）`、`正文行（每行一条，最多 6 行）`、`编号（badge）`、`场景（6 选 1…）`、`配色（5 选 1…）`；按钮：上移 / 下移 / 复制卡片 / 删除卡片 |
| 改文案不重置图片；换图不重置文案 | **PASS** | 白盒：`updateWorkbenchCard({title})` → `renderText.title` 同步，`assetId/imageUrl/assetSource` 不变；浏览器：`卡片标题` 输入框改为「QA 浏览器改标题」→ 落盘 `title/renderText.title` 同步、`imageUrl/assetId/assetSource` 未变。反向：`replaceCardAsset(AI 素材)` → `imageUrl/assetId/assetSource` 变、`title/renderText` 保持 |
| 排序 / 复制 / 删除 / 新增 ≤18 / 最后一张不可删 | **PASS** | 反转 id 顺序 → 顺序一致且编号重排 `01..NN`；复制 +1；删除 −1；加到 18 张后再加/复制均被拒（toast「图集已达上限 18 张，请拆分笔记或删除不用的卡片」）；删至 1 张后不可再删 |
| 左栏字数上限（≤20 / ≤1000 / ≤10） | **PASS（截断实现）** | 超长输入后落盘 `title=20 / body=1000 / tags=10`；UI 输入 `maxLength`+实时计数阻断（`input.slice(0, cardTitleMax)`）——「阻断」通过输入层实现，非报错式拦截 |
| 配图三来源替换 + 回退（FR-77） | **PASS** | 命中 `manifest.resolve('city-finance','navy-gold')` → `/generated/city-finance__navy-gold__v1__6886ff30.png`，`provider=imagegen-asset`；替换后 `assetSource=imagegen / assetId=<manifest.id> / assetHistory[1]`；`rollbackCardAsset` 回退到上一张并弹栈；无历史时提示「没有可回退的历史素材」。UI 按钮：`素材库 / AI 命中`、`重新渲染 SVG`、`本地上传`、`回退上一张` |
| 规格不达标阻断（3:4、≥720×960、体积） | **PASS** | 800×800 与 1000×1000 均被拒（toast「配图替换被阻断：素材规格不达标：800×800（需 3:4、≥720×960）」），当前配图未被污染；`replaceAsset` 纯函数同结论 |
| 本地上传需勾选授权（Q-33） | **PASS** | 标签「本地上传前确认：该素材为我方自有或已获得授权（Q-33…）」+ 未勾选时上传按钮 `disabled`（title「请先勾选「素材自有或已获授权」」） |
| 导出包 6 类文件自检 + 阻断 | **PASS** | `checkExportPackage` 通过时 `files=6`（`01-cover.png`+`02-card.png`…+`文案.txt`+`话题.txt`+`AI声明勾选清单.md`+`风险提示.txt`+`manifest.json`）；缺配图 → `missing=['01-cover.png（缺配图）']`；未确认 AI 标识 / 合规 block / 事实 `diff` / 19 张卡 / 单卡标题 22>20 → 全部阻断并给逐条原因 |
| 导出 ≠ 发布（V-08） | **PASS** | 按钮文案「导出包（导出≠发布）」；`EXPORT_NOT_PUBLISH_NOTE` 明示「导出 ≠ 发布：…平台无官方发布 API，小红书侧不提供自动发布 / 自动互动能力」 |
| **「一键出笔记」→ 工作台同步** | **FAIL（QA-R3-02，P1）** | 生成稿 `article.xhs.cards=6`，而 `xhs_workbench_v1` 仍为自动装载的 **2 张**占位卡；右栏仅 2 个缩略图；导出按钮 `disabled`：「图集仅 2 张（建议 ≥5 张）；尚未确认 AI 生成标识；导出包缺少 3 项…」 |
| 工作台装载卡片数 ≥5（FR-75 ②） | **FAIL（QA-R3-03，P2）** | 从选题直接装载（无对应笔记时走 `planCardsFromBlocks`）只产 **2 张**（cover + content）；而 `exportCheck` 以 `cardsMin=5` **硬阻断**，文案却写「建议 ≥5 张」；`workbenchReadyCheck` 又只要求 ≥1 张（三处口径不一致） |
| 导出按钮置灰并给出原因（FR-75 ⑤） | **PASS** | `disabled` + `title='导出被阻断：图集仅 2 张（建议 ≥5 张）；尚未确认 AI 生成标识（FR-35 / FR-67）；导出包缺少 3 项：01-cover.png（缺配图）、02-card.png（缺配图）、AI声明勾选清单.md（未确认 AI 生成标识）'` |

### 3.5 FR-79~82 场景素材库

| 验收点 | 结果 | 证据 |
|---|---|---|
| 6 场景 × 5 配色矩阵（30 组合）全部可选 | **PASS** | `ASSET_MATRIX_SIZE=30`；`/materials` 矩阵区实测「AI 素材」12 处 + 「未入库 AI 素材」18 处；文案「30 个组合全部可选…未命中回退设计渲染器」 |
| P0 ≥12 张 ImageGen 成品 | **PASS** | `manifest.json`：`schemaVersion=1, entries=12`，6 场景 × {navy-gold, ink-teal}，字段齐全（id/url/scene/palette/kind/orientation/width/height/source=imagegen/model=hy-image-3.5/hasText/prompt/generatedAt/enabled/version） |
| 规格：3:4 / 1080×1440 / 体积 | **PASS** | 逐文件读 PNG IHDR：12/12 均 `1080x1440`；体积 2.34~2.99MB（均 < 5MB 阈值）；浏览器 `<img>` 加载 12/12，`naturalWidth/Height=1080/1440` |
| 文字与画面分离（FR-80） | **PASS** | 12/12 `hasText=false` 且 `prompt` 含 `Absolutely no text, no letters, no numbers, no watermark, no logos`；目视抽检 2 张（`city-finance/navy-gold`、`exam-room/ink-teal`）：**画面无任何文字/字母/数字**，中央下方留白可叠字；`isEntryValid` 拒绝 `hasText≠false` 或 prompt 无 no-text 条目 |
| 命中优先 AI 素材 + 未命中回退 design-svg | **PASS** | 12/12 覆盖组合 `resolve()` → `provider=imagegen-asset`，`url=/generated/*.png`（含 `join` 匹配 manifest.id）；未覆盖组合（如 `city-finance/crimson-cream`、`bank-hall/violet-mist`）→ `provider=design-svg, fallback=true, url=''`（不伪造素材） |
| 禁用覆盖生效、文件仍为权威源 | **PASS** | `toggleAssetEnabled(id,false)` → `resolve` 回退 design-svg，`asset_manifest_v1.enabledOverrides[id]=false`；重新启用 → 恢复命中；`manifest.json` 文件内容/时间戳未被改动 |
| 违规条目被拒（不污染真实 manifest） | **PASS** | 通过注入伪造 manifest（内存 Response，不改文件）：`hasText:true` / `prompt` 无 no-text / `scene` 非法 / 缺 `id` 四类全部剔除，仅保留合法条目（1/5） |
| manifest 缺失容错 | **PASS** | 注入 404 → `entries=0`、`lastError='manifest 404'`、`resolve()` 回退 design-svg，无抛错无白屏 |
| 规格质检边界 | **PASS** | `specCheck(1080,1440)=true`；`(720,960)=true`（≥ 下限）；`(1080,1080)=false`；`(719,959)=false`；`bytes>5MB+1 → false`；`2.4MB → true`；`IMAGE_SPEC.maxBytesVerified=false`（V-05 标注「待核实」，未硬编码为平台规则） |
| 素材库 UI 可读 | **PASS** | `/materials` 展示 12 张缩略图（`1080×1440` 实际加载）、「AI 素材 / 已禁用 / 未入库 AI 素材」标注、禁用/启用按钮（VIEWER 下禁用） |
| 素材覆盖率（观察） | **观察项** | 引擎生成的小红书笔记 5 张卡（`city-finance/navy-gold`、`exam-room/ink-teal`、`growth-stairs/crimson-cream`、`data-chart/violet-mist`、`growth-stairs/forest-sand`）仅 **2/5（40%）** 命中 AI 素材，其余回退 design-svg —— 与 Q-29 的 P0 范围（12/30 组合）一致，但用户观感上「AI 素材优先」只覆盖 40%，建议 P1 阶段补齐 30 组合 |

### 3.6 XF-19 既有基线回归

| 回归项 | 结果 | 证据 |
|---|---|---|
| 13 路由渲染 + 控制台洁净 | **PASS** | 浏览器逐路由：`/`、`/compose`、`/compose/:id`、`/materials`、`/xhs`、`/publish`、`/data`、`/records`、`/settings`、`/share/*` 全部 `console_errors=[] / pageerrors=[]` |
| 分享页只读 | **PASS** | `/share/s2026banker` → `button=0 / input+textarea+select=0 / contenteditable=0`；无效 token → 「分享链接已失效」 |
| VIEWER 只读（含本轮新增入口） | **PASS** | `/topics`「换一批」「采纳并创作」disabled；`/materials`「禁用/启用」12 个全 disabled；`/xhs`「一键出笔记」3 个全 disabled；白盒：VIEWER 下 `ensureDailyTopicsOnEnter / toggleAssetEnabled / setLlmMeta / confirmQualityOverride` 均无状态变化；角色矩阵 `canWrite(ADMIN/EDITOR)=true, VIEWER=false` |
| 状态机与门禁不回退 | **PASS** | READY 文章改标题 → `DRAFT` + `returnCount 1`；既有稿件不受质量门禁影响（§3.2 末条）；`openai`/知识类老链路未被改写 |
| `wxops:v1` 结构未破坏 | **PASS** | `version=2`、`state` 17 个字段，无 `dailyPool/qualityReports/xhsWorkbench/assetManifest/llmConfig` 任何一项写入；5 个新命名空间均为独立 key（`daily_topics_v1 / quality_reports_v1 / xhs_workbench_v1 / asset_manifest_v1 / llm_config_v1`） |
| 重置 / 清空数据 | **PASS** | `resetAllData()` → 词库 29 条、文章 7 篇恢复；`quality_reports_v1` 空；`daily_topics_v1` 复位 `{date:"", items:[]}`（下次进入重新生成） |
| 引擎零改动 | **PASS** | `server/engine.mjs`、`src/lib/engine.ts` 未被本轮改动；5 接口（status/search/topics/article/xhs）与 `/generated/*` 行为一致；素材命中逻辑仅存在于 `lib/assetManifest.ts`（引擎内无第二套） |

---

## 4. 缺陷清单

### P1-1 · QA-R3-01 「换一批」恒返回 0 条新选题，并把当日池污染为 degraded（当日不可自愈）

| 项 | 内容 |
|---|---|
| 级别 | **P1**（验收阻断：FR-71 辅助档、XF-12「三档均可用」不通过；不影响主触发「登录即生成 3 条」） |
| 复现步骤 | 1. 全新会话打开 `/topics`（自动生成 3 条，`daily_topics_v1.items=3`）；2. 点击「换一批」；3. 观察 toast 与 `daily_topics_v1`；4. 刷新页面再观察 |
| 期望 | 换一批重新生成 3 条**新**选题（不覆盖已采纳项），当日池保持可用 `degraded=false` |
| 实际 | ① 新增 0 条；② toast「联网不可用，未生成当日新选题（已标记降级，不使用旧选题冒充当日新选题）」；③ `daily_topics_v1 = {degraded:true, items:[]}`；④ 面板仍展示旧 3 条（`pickTodayTopics` 回退）——与横幅「不使用旧选题冒充」自相矛盾；⑤ 每次刷新页面都重试生成并再次失败（每次打一次必应请求），当日无法恢复 |
| 根因（两段叠加） | ① `src/lib/dailyTopics.ts:126-136` `getRecentTitles()` 把**当天**已生成的标题也纳入 7 天去重窗口（`diffDays>= -1`）；② `src/lib/dailyTopics.ts:211-223` 把该列表作为 `exclude` 传给引擎，且 `accepted` 再次按相似度过滤；③ `server/engine.mjs:826,891` 把 `exclude` 当**硬过滤**（`excludeSet.has(t.title)`）且候选集固定为 3 条、**无补位/换 query 逻辑** → 排除当日 3 条后候选恒为空；④ `src/lib/dailyTopics.ts:225-242` `accepted.length===0` 就 `writePool(degraded)`（把「换一批没拿到新料」误判为「联网不可用」）；⑤ `src/store/useAppStore.ts:2116-2127` `refreshDailyBatch` 同样把当日历史当 exclude，且 `pool = {...res.pool, items: merged}` 继承了 `degraded:true`；⑥ `src/lib/dailyTopics.ts:107` `probeDateChange()` 把 `degraded` 视作「需要重新生成」→ 每次进页重试并重复失败 |
| 证据 | 引擎直连（3 次复现）：`POST /api/engine/topics {exclude:[当日3标题]}` → `topics:0`、`queries` 不变、`failures:[]`；同参数 `exclude:[]` → `topics:3`。浏览器：`.qa/qa_r3_topics.py` 2 FAIL、`.qa/qa_r3_degraded.py` 输出（`degraded=True items=0`、横幅文案、刷新后仍 degraded）。白盒：`.qa/audit_r3_out.txt` A 段 2 FAIL（`换一批新增 0 条`、`恢复联网后 degraded=true`）。截图 `.qa/shot-r3-topics-after-refresh.png` |
| 修复建议（建议在编排层修，不动 engine.mjs） | 1. **去重窗口只取「早于今日」的标题**：`refreshBatch` 传 `history: state.topics.filter(t => t.date !== today())`（或在 `getRecentTitles` 增加 `excludeToday` 参数），今日的 3 条不作为 exclude；<br>2. **换一批增加「候选轮换」**：`refreshBatch` 可对 `focus`/`platform` 做轮换（如依次 `'基金从业','银行校招','AFP'`）或追加可选 `rotation` 参数，让引擎返回不同候选；<br>3. **空结果不污染当日池**：`accepted.length===0` 时**保留原池**（`items` 不变、`degraded` 不变）并仅提示「本次未找到新选题，请稍后再试」，只有真正的网络异常（catch 分支）才置 `degraded`；<br>4. **降级与失败分级**：`degraded` 只在「联网异常/无结果」时置位，且 `probeDateChange()` 不要因为 `degraded` 而每次进页重复打网络（改为按 `generatedAt` 冷却，如 15 分钟）；<br>5. **文案与展示一致**：当 `degraded && items.length===0` 时，今日 3 条区应显式显示「今日暂无可用选题（联网降级）」而不是回退展示旧 3 条 |

### P1-2 · QA-R3-02 「一键出笔记」生成的图集卡片不会进入精细化管理工作台（工作台卡在 2 张占位卡）

| 项 | 内容 |
|---|---|
| 级别 | **P1**（金路径阻断：FR-75 ②、FR-76、FR-78；「精细化管理工作台」看不到真实 6 张图集卡，导出永久被阻断，无刷新入口） |
| 复现步骤 | 1. 全新会话 → `/topics` 生成当日 3 条；2. 进 `/xhs`（下拉自动选中第一条，工作台自动装载 2 张占位卡）；3. 点击「一键出笔记」；4. 对比 `article.xhs.cards` 与 `xhs_workbench_v1`，看右栏缩略图数与导出按钮提示 |
| 期望 | 生成笔记后，工作台装载该笔记的 6 张图集卡片（`createWorkbench` 切到新卡组），右栏出现 6 个缩略图，可逐卡编辑与配图 |
| 实际 | `articles[new].xhs.cards = 6`，`xhs_workbench_v1[topicId].cards = 2`（旧自动装载值）；右栏 2 个卡片按钮；导出按钮 `disabled`：「导出被阻断：图集仅 2 张（建议 ≥5 张）；尚未确认 AI 生成标识…」；且**无任何刷新/重新装载入口**（`loadXhsWorkbench` 命中已有数据即返回） |
| 影响面 | 用户在 `/xhs` 的正常顺序（选选题 → 一键出笔记 → 精修 → 导出）会全程操作 2 张占位卡；只能手动「新增卡片」4 次 + 逐张「素材库 / 从素材库选择」补图，才能凑够导出前置条件 |
| 根因 | ① `src/store/useAppStore.ts:2238-2246` `loadXhsWorkbench` 一旦 `xhsWorkbenchService.load(topicId)` 有值就直接返回，**不复算**生成稿的新卡片；② `src/pages/XhsStudio.tsx:248-254` `handleFromTopic` 只 `generateXhsFromTopic` + `setSelectedId`，未触发工作台重建；③ `src/pages/XhsStudio.tsx:128-139` 自动装载只在 `!wb` 时执行，没有「重新装载」按钮；④ `useAppStore.ts:2256-2258` fallback 用 `planCardsFromBlocks(baseBlocks)`（该选题此时只有 2 个占位段落）生成 2 张 |
| 证据 | `.qa/qa_r3_sync.py` 输出：`工作台 [{topicId, cards:2}]` vs `小红书文章 [{..., cards:6}]` → FAIL；`UI 是否出现 6 张卡片缩略图：2 个卡片按钮`；导出按钮 title 全文见 §3.4。白盒 `generateXhsFromTopic` + `loadXhsWorkbench` 在同进程内若能拿到"先无工作台"的状态则为 6 张（`.qa/audit_r3_out.txt` C 段「联网一键出笔记→卡片 5~6 张：cards=6」），证明 6 张数据本身正确，问题在**已有工作台不刷新** |
| 修复建议 | 1. `generateXhsFromTopic`（或 `handleFromTopic`）成功后调用 `reloadXhsWorkbench(topicId)`：以 `article.xhs.cards` 重建 `XhsWorkbench`（保留用户已改的 `title/body/tags` 与已替换的 `assetHistory`，卡组按新 cards 覆盖，可先弹确认）；<br>2. `loadXhsWorkbench(topicId, { force?: boolean })` 增加 force 语义，工作台标题右侧加「重新装载（用最新笔记卡片）」按钮；<br>3. 工作台与笔记不同源时应显式提示「工作台卡片 2 张 ≠ 当前笔记 6 张，点击重新装载」 |

### P2-1 · QA-R3-03 工作台默认装载 2 张卡 vs 导出硬门禁 5 张，且文案写「建议」却阻断

| 项 | 内容 |
|---|---|
| 级别 | **P2**（口径不一致 / 文案误导；与 QA-R3-02 同源，修 02 后大幅缓解） |
| 复现 | `/xhs` 选任一新选题（无既有笔记）→ 右栏 2 张 → 鼠标悬停导出按钮 |
| 实际 | 2 张被硬阻断，`reasons` 文案为「图集仅 2 张（**建议** ≥5 张）」；而 `workbenchReadyCheck` 认为「至少需要 1 张」即满足；`XHS_LIMITS.cardsMin=5`、`cardsMax=18` |
| 相关代码 | `src/lib/exportCheck.ts:66`；`src/lib/xhsWorkbench.ts:375-386`（`<1` 才报错）；`src/lib/xhsDesign.ts:262 planCardsFromBlocks`（对 2 段内容只出 cover+content 两张）；`src/store/useAppStore.ts:2256-2258` |
| 修复建议 | 三者统一口径：优先「自动装载时补齐 5~6 张占位卡（封面 + 要点 + 风险提示 + CTA）」以符合 FR-75 ②；若坚持允许 1~4 张，则把 `exportCheck` 的 `<5` 改为 **WARN 不阻断**，或把文案由「建议 ≥5 张」改为「至少 5 张（FR-75 ②）」 |
| 备注 | 既有种子文章 `ar_teller_to_rm` 的 `xhs.cards` 只有 3 张（历史数据），因此默认装载后同样被阻断 → 建议种子数据一并补齐或迁移补齐 |

### P2-2 · QA-R3-04 首次直接进入 `/xhs` 无可选题（下拉全为「来源待补 · 禁写稿」），无引导

| 项 | 内容 |
|---|---|
| 级别 | **P2**（首次进入体验；不影响已访问 `/topics` 的会话） |
| 复现 | 全新会话（清 localStorage）直接打开 `/xhs` → 展开「选择当日小红书选题」下拉 |
| 实际 | 3 个选项全部 `disabled` 且文案带「（来源待补 · 禁写稿）」；页面无「去智能选题生成今日选题」按钮或说明；用户必须自行想到先去 `/topics` |
| 期望 | 与 PRD FR-71 主触发一致地幂等生成（进入任一消费当日池的页面都应确保当日池就位），或至少给出可点击引导 |
| 相关代码 | `src/pages/XhsStudio.tsx:112-126`（回退到种子选题）、`src/pages/XhsStudio.tsx:431`（`disabled={!t.sourceUrl}`）；`/xhs` 未调用 `ensureDailyTopicsOnEnter` |
| 修复建议 | 在 `XhsStudio` 挂载时调用 `ensureDailyTopicsOnEnter({platform:'xhs'})`（`hasTodayPool()` 幂等，不会重复生成）；或在空态放一个「生成今日 3 条选题」按钮跳 `/topics` |

### P2-3 · QA-R3-05 素材库覆盖 12/30（40%），引擎生成的卡片仅 2/5 命中 AI 素材

| 项 | 内容 |
|---|---|
| 级别 | **P2（产品范围提示，非实现缺陷）** |
| 实测 | manifest 覆盖 6 场景 × {navy-gold, ink-teal} = 12 组合；引擎 `/api/engine/xhs` 生成的 5 张卡配色分布为 `navy-gold / ink-teal / crimson-cream / violet-mist / forest-sand` → 仅 2 张命中 AI 素材，3 张回退 design-svg |
| 说明 | 与 PRD Q-29「P0 先 12 张、P1 补 18 张」一致，实现无误；但「命中优先 AI 素材」的用户感知命中率约 40% |
| 建议 | P1 阶段按 30 组合补齐（尤其 crimson-cream / violet-mist / forest-sand），或在卡片规划阶段把配色收敛到已覆盖的 2 套主配色（`xhsDesign.ts` 的规划随机池），以提升命中率 |

### 观察项（不计缺陷）

1. **降级文案与联网事实不符**（并入 QA-R3-01 修复）：联网正常时，「换一批」也提示「联网不可用」。
2. **无 key 时质量门禁必失败**：默认 `engine=rule` 的生成稿正文 647 字 < 1200 → 恒落 `DRAFT_QUALITY_FAIL`。口径一致但需在 PRD/引导文案前置说明（或按 Q-31 调整默认阈值 / 规则引擎产出字数）。
3. **`adoptTopic` 不拦截无来源选题**（仅 UI 按钮与 `generateXhsFromTopic` 拦截）；`/compose` 的「AI 生成全文」仍可对无来源草稿发起（引擎会真实联网并回报 `sources`，不产生无来源成稿）→ 口径略松，不构成造假风险，可按需补一道 store 层守卫。
4. **历史保留项**：P2-08（分享页依赖本机 localStorage，跨设备不可用）、P2-09（READY 可直接立即发布）、QA-R2-01（记录流水排序）仍为已知保留项，本轮未变更、不阻断。

---

## 5. 智能路由判定

| 缺陷 | 归属 | 依据 |
|---|---|---|
| QA-R3-01（P1） | **Engineer（Alex）** | 断言符合 PRD FR-71 辅助档 / XF-12，代码行为不满足 → 源码缺陷（`dailyTopics.ts` / `useAppStore.refreshDailyBatch` 空结果与 degrade 语义、当日标题被当 exclude） |
| QA-R3-02（P1） | **Engineer（Alex）** | 断言符合 FR-75 ②/76/78，工作台未随生成稿刷新 → 源码缺陷（`loadXhsWorkbench` 无 force / `handleFromTopic` 未重建） |
| QA-R3-03 / 04 / 05（P2） | **Engineer（Alex）** + 产品知悉 | 口径不一致与首次进入引导，随 P1 修复一并处理 |
| 测试脚本自身问题 | **QA（本人）** | 本轮共 5 处脚本断言/选择器错误已自行修正（`recordLogs.title` 字段名、`getNamespaced` 传命名空间名而非物理 key、人工确认顺序应先核实事实、卡片标题输入框需按 label 定位、`sk-` 误匹配 `desk-study`），不计入缺陷 |

**判定：Send To Engineer（源码 Bug）** → 修复 P1-1 / P1-2（建议同时处理 P2-1~P2-3）→ 由 QA 做 Round 2 回归。
**不具备 Send To QA 的情形**（白盒/浏览器失败项均已在脚本侧排除误报后仍成立）。
**不满足 NoOne（全部通过）条件**。

---

## 6. 放行结论

> ### ❌ 本轮不放行（Conditional NO-GO）—— 需修 2 个 P1 后 Round 2 回归

**已确认达标（可作为本期交付基线）**：
- **FR-70 / FR-71 主档**：真实联网 3 条、100% 可点击来源、可信度/时效标注、日期锚、同日不重复、7 天去重、断网明示降级不伪造；
- **FR-72**：四口径 100% 机检、不达标 `DRAFT_QUALITY_FAIL` + failures 列表、`canBeReady` 单一出口实时复算（缓存撒谎也拦）、结构性变更清 4 类缓存、人工确认留痕 + 审计 + 指纹绑定且改正文自动失效、既有稿件不被误伤；
- **FR-73**：key 不入库、模板可复制、双轨状态自检；
- **FR-75/76/77**：双栏工作台、卡片级编辑字段齐全、改文案不重置图片 / 换图不重置文案（UI + 白盒双证）、三来源替换 + 历史回退、规格阻断、18 张上限、授权勾选；*（唯「工作台与生成稿同步」不达标 → QA-R3-02）*
- **FR-78**：导出包 6 类文件齐全、8 项硬校验阻断并给逐条原因、「导出 ≠ 发布」；
- **FR-79~82**：6×5 矩阵、12 张 ImageGen 成品（1080×1440、<5MB、无文字底图）、命中优先 AI / 未命中 design-svg、禁用覆盖、违规条目剔除、manifest 缺失容错、规格质检边界、V-05 待核实标注；
- **XF-19 回归**：13 路由无错、分享只读、VIEWER 只读（含新按钮）、`wxops:v1` v2 未破坏、引擎零改动、重置/清空数据正常；
- **构建与自检**：`tsc` 0 error、`build` 通过、`check:logic` 219/219、`check:render` 13 路由 0 失败。

**必须修复后才能放行（P1）**：
1. **QA-R3-01**：`/topics` 「换一批」→ 0 新选题 + 当日池被置 `degraded` 且当日无法自愈（FR-71 辅助档 / XF-12 不通过）。
2. **QA-R3-02**：`/xhs` 「一键出笔记」（6 张图集）未进入精细化管理工作台（仍 2 张占位卡）→ 卡片级管理看不到真实卡片、导出永久阻断（FR-75 ②/76/78 金路径断裂）。

**建议同批处理（P2）**：QA-R3-03（工作台卡片数 2 vs 导出门禁 5 的口径/文案统一）、QA-R3-04（首进 `/xhs` 无可选题的引导）、QA-R3-05（素材覆盖 40% 命中率的 P1 规划与配色收敛）。

**Round 2 回归范围（收到修复后执行）**：`/topics` 换一批（含连续换 2 次 + 跨天 mock）→ 当日池不 degraded 且不重复；`/xhs` 一键出笔记 → 工作台卡数 = 6 且可编辑 → 从素材库替换 → 导出包 6 类文件落地；再全量复跑 219 自检 + 13 路由 + 本轮 6 个浏览器脚本 + 115 项白盒。

---

## 7. 剩余风险与限制

1. **无 key 环境**：仅验证 `engine=rule`（写稿）与 `design-svg`（配图）兜底路径；`engine=llm` / ImageGen 在线路径未验证（FR-73 ⑥「配置 key 后 `engine='llm'` 比例 > 0」本轮**无法验证**，属环境限制）。
2. **规则稿必然触发质量门禁失败**：默认阈值下 647 字 < 1200（见 §3.2 提示）；若不做阈值/产出调整，用户首次生成即进入 `DRAFT_QUALITY_FAIL`。
3. **联网依赖外部**：必应中国结果页为免密钥公开源，本轮候选集 3 条且**高度稳定**（同一 query 反复返回同一批），是 QA-R3-01 的直接诱因；生产环境搜索结果波动时「换一批」或偶发可得新候选，但不应依赖此假设。
4. **未覆盖**：Firefox / Safari / 移动端窄屏、多标签页并发写同一 localStorage、SSR/hydration 差异（SSR 自检仍有 `useLayoutEffect` 警告噪声）。
5. **主包体积**：`js 905.28 kB (gzip 274.19 kB)`，较第二轮 +143 kB，仍有 Vite chunk 提示；建议 `manualChunks` 拆 `xhsExport`（Canvas 渲染）/`recharts`。
6. **素材抽检样本**：H-18「文字正确率 100%（抽检 ≥30 张）」本轮仅目视抽检 2 张（12 张中）+ 机器校验 12/12 无文字 prompt/`hasText=false`；不足 30 张部分需产品/设计侧补充人工抽检。
7. **合规词库**：仍为字面归一化匹配，未覆盖谐音/拼音/拆字等对抗绕过；人工复核仍是兜底。

---

## 附：复现方式

```bash
cd F:/WorkBuddy/2026-12-20-00-39-33/app
npx tsc --noEmit && npm run build && npm run check:logic && npm run check:render

# 启动被测服务（生产构建 + 引擎中间件）
npm run preview -- --port 4173

# 白盒（115 项，走真实联网）
./node_modules/@esbuild/win32-x64/esbuild.exe .qa/store_audit_r3.ts --bundle --platform=node --format=cjs --outfile=.qa/store_audit_r3.cjs
node .qa/store_audit_r3.cjs            # 结果已存 .qa/audit_r3_out.txt（112 PASS / 3 FAIL）
./node_modules/@esbuild/win32-x64/esbuild.exe .qa/regress_r3.ts --bundle --platform=node --format=cjs --outfile=.qa/regress_r3.cjs
node .qa/regress_r3.cjs                # 既有稿件不受质量门禁影响

# 真实浏览器（Chrome 158 headless，Playwright Python）
python .qa/qa_r3_topics.py             # FR-71 主触发/同日不重复/换一批/路由冒烟
python .qa/qa_r3_flows.py              # FR-72 质量门禁 UI / FR-73 设置 / FR-79 矩阵 / FR-75 工作台
python .qa/qa_r3_wb.py                 # 工作台装载 / 卡片编辑 / 改文案不改图
python .qa/qa_r3_sync.py               # 一键出笔记 → 工作台同步（QA-R3-02 复现）
python .qa/qa_r3_degraded.py           # 换一批失败后的降级状态（QA-R3-01 复现）
python .qa/qa_r3_regress.py            # 分享只读 / VIEWER 只读 / 失效 token
python .qa/qa_r3_editor_fields.py      # 卡片编辑字段清单（FR-76 覆盖证据）
```

> 本轮验证未修改业务源码；`public/generated/` 目录保持 6×`card-*.svg` + 12×PNG + `manifest.json` 原样（未新增/删除文件，`manifest.json` 时间戳未变）。
