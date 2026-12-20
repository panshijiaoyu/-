# AI 内容能力补齐（FR-70~82 / T11~T15）· QA 最终收口复验报告（QA-R3-06 hotfix · Final）

- 项目：`F:/WorkBuddy/2026-12-20-00-39-33/app/`
- 验证人：QA 工程师 严过关（Edward）
- 轮次：Round 3（QA-R3-06 hotfix 收口；SOP 内追加收口复验，非新增测试轮）
- 前置报告：`mvp-qa-round3-ai-report.md`（Round 1，NO-GO）→ `mvp-qa-round3-ai-round2-report.md`（Round 2，GO + 1 项 P2 Known Issue）
- 日期：2026-12-20

---

## 0. 结论摘要（先看这里）

| 项 | 结论 |
|---|---|
| **最终判定** | ✅ **放行（GO）· 全量关闭** |
| **QA-R3-06（P2，上轮唯一遗留）** | ✅ **关闭**（hotfix 复验通过，含独立浏览器复现脚本由「pendingDup 0→1→3」变为「0→0→0」） |
| **本轮新缺陷** | **P0 0 / P1 0 / P2 0**（无新增缺陷） |
| **首轮 2×P1 + 3×P2** | 全部关闭 / 转观察（QA-R3-05 为产品范围项，属 Q-29 P0，非本轮缺陷） |
| **构建自检** | `tsc` 0 错误；`build` 通过（2240 modules）；`check:logic` **268/268**；`check:render` **13 路由 0 失败**（17 PASS） |
| **白盒** | `store_audit_r3.ts` **128/128**；`regress_r3.ts` 4/4；`e2e_xhs_r2.ts` 14/14；`maxnew_check.ts` 8/8（本轮新增） |
| **真实 Chrome 浏览器** | `qa_r3_final_heal.py` 21/21（本轮新增）、`qa_r3_dup.py` pendingDup=0、`qa_r3_topics` 20/20、`qa_r3_flows` 29/29、`qa_r3_wb` 13/13、`qa_r3_sync` 5/5、`qa_r3_regress` 7/7、`qa_r3_degraded_b` 7/7、`qa_r3_reload_btn` 5/5、`qa_r3_smoke13` 12/13（1 条为脚本阈值误报，见 §7） |
| **智能路由判定** | **NoOne**（无阻断项、无新增缺陷；流程可收口交付） |
| **环境** | preview 已停（4173 不可达）；未改任何业务源码；`server/engine.mjs`、`src/lib/engine.ts` mtime 仍 `00:43`；`public/generated/manifest.json` 仍 `08:26`，`public/generated/` 19 条目未变 |

**一句话**：工程师的 hotfix 修到了根因（去重判定从「7 天历史」扩展到「7 天历史 + 当日已出现标题」，并在候选不足时按配置化轮数换 focus 补位、降级自愈复用当日实体），我独立复跑全部构建/自检/白盒/浏览器用例，**无回退、无新增缺陷、QA-R3-06 关闭** → 可以放行交付。

---

## 1. 复验环境

| 项 | 值 |
|---|---|
| Node / npm | 本机 Node（Vite 5.4.10 / TS 5.6.3） |
| 构建 | `npm run build`（`tsc --noEmit && vite build`） |
| 服务 | `npm run preview`（`vite preview --port 4173`，同源挂 `server/engine.mjs` 中间件） |
| 浏览器 | 本机 Chrome 158（headless）+ Playwright Python |
| 数据 | 每个脚本独立浏览器上下文（全新 localStorage），互不干扰 |
| 网络 | 真实联网检索（必应，provider=`bing`）；降级/冷却/自愈用 `page.route` 或 fetch 注入确定性桩 |

---

## 2. 构建与自检（独立重跑）

| 检查 | 命令 | 结果 |
|---|---|---|
| 类型检查 | `npx tsc --noEmit` | **exit 0** |
| 生产构建 | `npm run build` | **通过**：`✓ 2240 modules transformed`、`✓ built in 5.18s`；`dist/assets/index-D2zfRF45.js 911.08 kB / gzip 276.62 kB`、`index-D3E9AHZe.css 43.45 kB / gzip 8.16 kB`（较 Round 2 的 908.92 kB 增 2.16 kB，与 hotfix 体量相符） |
| 逻辑自检 | `npm run check:logic` | **合计 268 项，通过 268 项，失败 0 项**（脚本改 ESM 后 3 次复跑一致；原 249 项 + 新增 8.7 段 **19 项** = 268，已核对：`grep "QA-R3-06"` 计 19 条且全部 PASS） |
| 渲染自检 | `npm run check:render` | **渲染检查 13 个路由，失败 0 个**；PASS 行 17（13 路由 + 4 条 ADMIN 断言） |

**对工程师「自测口径」的核对**：`268/268`、`13/0`、`128/128`、`pendingDup=0` 四项声明均复现一致，**无虚报**。

---

## 3. hotfix 代码独立复核（不采信回报，逐段读码）

| 文件 | 改动 | 我的判断 |
|---|---|---|
| `src/lib/config.ts` | 新增 `TOPIC_REFRESH_BACKFILL_ROUNDS = 2`（行 50）；`QUALITY_THRESHOLD` / `DEDUP_*` / `DAILY_TOPIC_COUNT` 未改 | ✅ 仅新增常量，阈值默认值未动（QA-R3-05 范围未被顺手改动） |
| `src/lib/dailyTopics.ts` | ① 新增 `filterFreshTopics(candidates, existingTitles, threshold)`（行 86~96）：先拷贝 `existingTitles` 为 `seen`，逐条 `isDuplicateTitle` 判重后入 `fresh` 并追加 `seen`（批内亦去重），判据沿用 `similarity ≥ DEDUP_SIMILARITY`；② `refreshBatch` → `refreshBatchWithBackfill`：`seenTitles = [...recent, ...opts.existingToday]`，主轮 + 最多 `TOPIC_REFRESH_BACKFILL_ROUNDS` 轮按 `rotation + attempt` 换 focus 补位，`collected.length === 0` 走空结果分支（原池一字不动），`networkError` 才 `writeDegradedPool`；③ `generate` 判定顺序改为 ①7 天历史 → ②批内 → ③命中当日既有实体则**复用实体**入池索引（不进 `topics`）→ ④与当日已出现标题重复且无可复用实体则丢弃 | ✅ 逻辑自洽：复用优先于丢弃，才能既「自愈重建索引」又「不新建重复实体」；`resolveMaxNew` 夹到 `[1, DAILY_TOPIC_COUNT]`，非法值回退 3，不会因外部传参产生孤儿 |
| `src/store/useAppStore.ts` | ① `refreshDailyBatch`：`maxNew = max(0, 3 - adoptedRefs.length)`，`maxNew===0` 早退并提示「当日 3 条选题均已采纳…」；`existingToday = 当日 state.topics 标题 + 当日池索引标题`；合并前 `filterFreshTopics(res.topics, existingToday)` 兜底；② `ensureDailyTopicsOnEnter`：传 `existingToday` + `existingTodayTopics: todaysTopics`；`added === 0` 时提示「已恢复当日选题池（复用今日已有 N 条选题，未重复生成）」 | ✅ 名额与「已采纳保留 + 池 ≤3 + 无孤儿」自洽（见 §4.4 实测：0/1/3 采纳三种情形均符合） |

**两处工程师决策的独立判断**：
1. **`maxNew = 3 - 已采纳数`** —— 合理。池上限 3，已采纳项必须留在池内索引，若新增名额不扣减会产生「入池但被 `slice(0,3)` 截断」的孤儿选题（旧代码潜在的孤儿路径）。实现上 `merged = [...adoptedRefs, ...freshRefs].slice(0, 3)`，且实测 `orphan = 0`。
2. **降级自愈复用当日既有实体** —— 合理且必要。若不提供 `existingTodayTopics`，自愈后同标题会以新 `uid` 再插一条实体，`state.topics` 出现同标题重复（恰好是 QA-R3-06 的另一半）。实测自愈前后 `topics` 数量不变、池索引 ID 全部落在既有实体集合内。

---

## 4. 三点特别验证（team-lead 指定）

### 4.1 换一批后 pending 无重复（连续 2 次）+ 不再写 degraded

**真实浏览器 `qa_r3_dup.py`（真实联网，非桩）**：

| 时点 | 池标题数 | 池标题 | focusCursor | 今日 pending 重复数 |
|---|---|---|---|---|
| 初始 | 3 | 从柜员到行长… / 校招速看｜中国工商银行… / AFP金融理财师… | 0 | **0** |
| 换一批 #1 | 2 | 2026中级会计师报名条件… / 在职提升观察：AFP最新信息与行动清单 | 1 | **0** |
| 换一批 #2 | 2 | 经济专业技术资格考试（初级、中级）- / 2026年度中级会计专业技术资格 考试大纲 | 2 | **0** |

- 脚本末尾：`今日区出现重复标题：False`、`选题池重复标题数（今日 pending）：0`
- 对比 Round 2 同脚本（缺陷期）：`pendingDup 0 → 1 → 3`、第 1/2 次 `poolTitles` 完全相同 → **已修复**

**白盒 `store_audit_r3.ts`（重打包后 128/128）关键明细**：

```
PASS | 「换一批」保留已采纳选题（不覆盖已采纳 / 已写稿） | pool=tp_v6axk,tp_v6ay6,tp_v6az2
PASS | 「换一批」产生了新选题 | 新增 2 条：2026中级会计师报名条件、报名 / 在职提升观察：AFP最新信息与行
PASS | 「换一批」新选题不与已有标题重复（7 天去重生效）
PASS | 换一批后当日池仍 ≤3 条 | items=3
PASS | 新增选题全部进入当日池索引（无孤儿选题）
PASS | 换一批后当日池未被置为 degraded（QA-R3-01 修复） | degraded=false focusCursor=1
PASS | 第 2 次「换一批」仍能拿到新候选（不恒 0） | 新增 2 条：经济专业技术资格考试… / 2026年度中级会计…
PASS | 第 2 次换一批不与既有标题重复（7 天去重仍生效）
PASS | 第 2 次换一批池仍可用且游标推进到 2（focus=银行校招）
```

> 说明：`pool=tp_v6axk,tp_v6ay6,tp_v6az2` 与第二次换批的重复前缀是 `uid()` 同毫秒生成导致的前 8 位相同，非重复 ID（`uid = 前缀_时间戳36_计数36_随机6`，计数器递增保证唯一）；池索引唯一性有断言覆盖（`QA-R3-06 ①：当日池索引内无重复标题`、`of each title 唯一且与 topics 一致`）。

### 4.2 候选不足时的文案与 `degraded=false`

**本轮新增独立浏览器脚本 `qa_r3_final_heal.py`（用 `page.route` 注入确定性候选，21/21 PASS）**：

| 场景 | 注入候选 | 实测结果 |
|---|---|---|
| 1 · 候选全为当日已出现标题 | 当日 3 条标题（含仅差尾随空格的近似标题） | 0 新选题、`topics 9 → 9`、池 `items=3`、`degraded=false`、提示「未找到新选题」（`kind` 非 warn）、检索 **3 次**（`focus: 基金从业 → 银行校招 → AFP`，platform 均为 `all`） |
| 2 · 候选有限（仅 2 条新） | `[当日已出现标题, 新A, 新B]` | 池 = 2 条（均为新标题且已进索引）、`degraded=false`、`cursor=1`、实体 `topics 9 → 11`、提示「**本次新增 2 条新选题（候选有限，已保留当前选题）**」、pending 重复 0 |
| 3 · 冷却到期自愈复用实体 | 当日既有 3 条标题 | 仅 **1 次**联网、池 `items=3` 且 `degraded=false`、`topics 11 → 11`（无新建）、池索引 ID 全部 ∈ 当日既有实体 ID、pending 重复 0 |

白盒同口径断言（`check:logic` 8.7 段，19 项全部 PASS）：

```
PASS | QA-R3-06：空结果提示仍为「未找到新选题」（不误报联网不可用）
PASS | QA-R3-06 ②：候选不足时按轮换游标补位重试（1 主轮 + 2 补位 = 3 次检索）
PASS | QA-R3-06 ②：候选有限时 1 主 + 2 补位后停止（不死循环）
PASS | QA-R3-06 ②：候选有限文案明确（本次新增 1 条新选题（候选有限，已保留当前选题））且不置 degraded
```

### 4.3 降级自愈复用实体后 `state.topics` 无重复标题

见 §4.2 场景 3（浏览器层）+ `check:logic` 8.7 段 ⑥：

```
PASS | QA-R3-06 ⑥：冷却到期后自愈（池恢复 3 条、degraded=false） | items=3 degraded=false calls=1
PASS | QA-R3-06 ⑥：自愈复用当日既有实体（不新建同标题条目、不产生重复标题） | topics 12 → 12
```

同时回归「降级/冷却」本体未被打回（`qa_r3_degraded_b.py` 7/7）：

```
PASS | 断网（真网络异常）→ degraded 空池 | degraded=True items=0
PASS | UI 明示「联网不可用…已标记降级」横幅
PASS | degraded + 空池时显示降级空态（不回退旧 3 条）
PASS | 冷却期内刷新页面不重复请求 /api/engine/topics | 请求数 1 → 1
PASS | 冷却到期 + 联网恢复 → 自动重新生成并自愈 | degraded=False items=3
```

### 4.4 `maxNew = 3 - 已采纳数` 一致性（本轮新增白盒 `maxnew_check.ts`，8/8 PASS）

| 情形 | 期望 | 实测 |
|---|---|---|
| 已采纳 3/3 后点「换一批」 | 早退、不联网、不新增、池仍原 3 条（均 adopted）、提示名额已满 | `fetch 1 → 1`（未发请求）、`topics 9 → 9`、池 3 条同 ID、`degraded=false`、提示「当日 3 条选题均已采纳，暂无可替换的未采纳位（请先写稿或重置当日数据）」 |
| 已采纳 1 条后换一批 | 新增 ≤2 条、池 = 已采纳 1 + 新增 ≤3、无孤儿 | `added=2`、`items=3`、`orphan=0`、`degraded=false` |
| 已采纳 0 条后换一批（真实联网，`store_audit_r3`） | 新增 ≤3 条且全部进索引 | 新增 2（候选有限）、`items=3`、无孤儿、未降级 |

→ 三种情形均自洽，**无回归**。

---

## 5. 回归总表（本轮全部用例复跑）

| 层 | 脚本 | 结果 | 覆盖重点 |
|---|---|---|---|
| 构建 | `tsc --noEmit` / `npm run build` | ✅ 0 错误 / 2240 modules | 类型 + 产物 |
| 自检 | `check:logic` | ✅ **268/268** | 含 8.7 段 19 项（QA-R3-06） |
| 自检 | `check:render` | ✅ 13 路由 0 失败（17 PASS） | SSR 渲染 + ADMIN 断言 |
| 白盒 | `store_audit_r3.ts`（重打包） | ✅ **128/128** | FR-70/71/72/73/79~82 + 冷却/自愈 + 观察项 3 |
| 白盒 | `maxnew_check.ts`（新增） | ✅ 8/8 | 名额一致性（0/1/3 采纳） |
| 白盒 | `regress_r3.ts` | ✅ 4/4 | 既有稿件不被质量门禁回退 |
| 白盒 | `e2e_xhs_r2.ts` | ✅ 14/14 | 一键出笔记→重载→替换素材→导出自检→回退阻断 |
| 浏览器 | `qa_r3_dup.py` | ✅ pendingDup=0（0→0→0） | **QA-R3-06 主复现** |
| 浏览器 | `qa_r3_final_heal.py`（新增） | ✅ 21/21 | 去重 / 候选有限 / 自愈复用 |
| 浏览器 | `qa_r3_topics.py` | ✅ 20/20 | FR-71 生成/来源/同日不重复/换一批/无 console error/9 路由 |
| 浏览器 | `qa_r3_degraded_b.py` | ✅ 7/7 | 断网降级、冷却、自愈 |
| 浏览器 | `qa_r3_sync.py` | ✅ 5/5 | P1-2 一键出笔记 → 工作台 6=6 |
| 浏览器 | `qa_r3_wb.py` | ✅ 13/13 | 新会话 /xhs 选题、装载 ≥5 卡、卡片编辑、改文案不改图 |
| 浏览器 | `qa_r3_regress.py` | ✅ 7/7 | XF-19 分享只读 / 失效 token / VIEWER 全禁用 |
| 浏览器 | `qa_r3_reload_btn.py` | ✅ 5/5 | 「重新装载」按钮 6 张、VIEWER 禁用 |
| 浏览器 | `qa_r3_flows.py` | ✅ 29/29 | FR-72 质量门禁+人工确认留痕、FR-73 key 不入库、FR-79 素材矩阵 12/12 真图 1080×1440、FR-75~77 工作台/卡片编辑/三来源 |
| 浏览器 | `qa_r3_smoke13.py` | ⚠️ 12/13 | 唯一 FAIL 为 `/share/invalid-token-xyz` text=70（脚本 `>150` 阈值误报，见 §7） |

---

## 6. 缺陷总账（全周期）

| 编号 | 级别 | 描述 | 状态 |
|---|---|---|---|
| QA-R3-01 | P1 | 换一批恒空 + 写 degraded 污染当日池 | ✅ 关闭（Round 2） |
| QA-R3-02 | P1 | 一键出笔记后工作台仍 2 张占位、导出永久阻断 | ✅ 关闭（Round 2） |
| QA-R3-03 | P2 | 占位卡 <5 张、导出阻断文案不一致 | ✅ 关闭（Round 2） |
| QA-R3-04 | P2 | 首次直进 `/xhs` 无可写选题无引导 | ✅ 关闭（Round 2） |
| QA-R3-05 | P2（产品范围） | 素材覆盖 12/30 | ➖ 转观察（Q-29 P0 范围） |
| QA-R3-06 | P2 | 换一批可重复当日已出现标题 / 单批仅 2 条 | ✅ **关闭（本轮）** |
| 观察项 3 | 观察 | 无来源联网选题可写入 | ✅ 已修（Round 2） |
| **本轮新增** | — | **无（P0 0 / P1 0 / P2 0）** | — |

---

## 7. 遗留观察（均不阻断交付、不构成缺陷）

1. **`/share/invalid-token-xyz` 文本长度 70** —— 失效页为短提示设计，`qa_r3_smoke13.py` 的 `>150` 阈值对此误报；脚本未改（保持原基线），不影响产品结论。
2. **候选有限时当日池可为 2 条** —— 引擎在 `基金从业` / `银行校招` focus 下只回 2 条候选（二者候选集相同），属引擎侧数据规模；产品侧已有明确文案「候选有限，已保留当前选题」，不置 degraded、不冒充联网不可用。若要恒定 3 条需扩候选源（产品范围，非本轮缺陷）。
3. **当日未采纳的旧条目仍留在 `state.topics`（pending）** —— 「已采纳保留 + 新批替换」的必然结果：今日区 pending 会累积（本次实测 6→8 条）。若产品希望「今日区只展示当前 3 条」，可考虑旧未采纳项归档/隐藏（可选优化，非缺陷）。
4. **「重新装载」会覆盖卡片级手工编辑**（Round 2 观察，仍在）—— 按钮语义为「按最新笔记卡片重建」，建议后续加二次确认或文案说明。
5. **无 key 时规则稿字数 647 < 1200 恒落 `DRAFT_QUALITY_FAIL`** —— 与 Q-31 口径一致，但首日体验差；建议按 Q-31 调阈值或前置说明。
6. **质保阈值默认值**（0.8 / 7 / 3；`QUALITY_THRESHOLD`）—— 属 Q-29 P0 范围，本轮未被 hotfix 触碰。

---

## 8. 智能路由判定

**判定：NoOne**（无缺陷需回流 Engineer，无需 QA 自查修复）

| 判据 | 结论 |
|---|---|
| hotfix 是否修到根因 | 是（去重集合扩展为「7 天历史 + 当日已出现标题」；候选不足按配置轮数换 focus 补位；自愈复用实体） |
| 是否引入回退 | 无（首轮 5 项修复全部复验通过，XF-19 基线、FR-72/73/79~82 全通过） |
| 是否有新缺陷 | 无（P0/P1/P2 = 0） |
| 是否有阻断项 | 无 |
| 遗留 | 6 项观察（§7），均已记录、均不阻断 |

---

## 9. 放行结论

✅ **最终放行（GO）**：FR-70~82 / T11~T15「AI 内容能力补齐」增量通过独立验证，**缺陷全部关闭**（QA-R3-05 为产品范围项转观察），遗留 6 项观察不阻断本次交付。

**放行基线（本轮复验值）**：`tsc` 0 / `build` 2240 modules / `check:logic` 268/268 / `check:render` 13 路由 0 失败 / 白盒 `store_audit_r3` 128/128 + `regress_r3` 4/4 + `e2e_xhs_r2` 14/14 + `maxnew_check` 8/8 / 浏览器 9 个断言型脚本 **113 项断言仅 1 项为脚本阈值误报**（`qa_r3_topics` 20、`qa_r3_flows` 29、`qa_r3_final_heal` 21、`qa_r3_wb` 13、`qa_r3_smoke13` 12/13、`qa_r3_degraded_b` 7、`qa_r3_regress` 7、`qa_r3_sync` 5、`qa_r3_reload_btn` 5；另 `qa_r3_dup.py` 为统计型脚本，pendingDup 0→0→0）。

**环境复原**：preview 已停止（`curl 127.0.0.1:4173` 不可达）；未改任何业务源码；引擎与素材未动（`server/engine.mjs` / `src/lib/engine.ts` mtime `00:43`，`public/generated/manifest.json` mtime `08:26`，`public/generated/` 19 条目一致）；临时脚本与产物集中在 `app/.qa/`、`app/.tmp-check/`。

---

## 附：本轮新增/更新的 QA 资产

| 文件 | 说明 |
|---|---|
| `.qa/qa_r3_final_heal.py` | 新增：`page.route` 注入确定性候选，验证去重/候选有限文案/自愈复用（21 项） |
| `.qa/maxnew_check.ts`（+ `.cjs`） | 新增：名额一致性白盒补测（8 项） |
| `.qa/store_audit_r3.ts`（重打包 `.cjs`） | 复跑 128/128，输出 `.qa/audit_r3_final_out.txt` |
| `.qa/qa_r3_dup.py` | 复跑：pendingDup 0→0→0（原缺陷证据脚本转回归脚本） |
| `.qa/shot-r3c-final-heal.png` | 浏览器证据截图 |
| `.qa/preview-r3c.log` | preview 启动日志 |

**复跑命令（需先 `npm run preview`）**

```bash
cd app
npx tsc --noEmit && npm run build
npm run check:logic      # 268/268
npm run check:render     # 13 路由 / 0 失败
npx esbuild .qa/store_audit_r3.ts --bundle --platform=node --format=cjs --loader:.ts=ts --outfile=.qa/store_audit_r3.cjs && node .qa/store_audit_r3.cjs
npx esbuild .qa/maxnew_check.ts   --bundle --platform=node --format=cjs --loader:.ts=ts --outfile=.qa/maxnew_check.cjs   && node .qa/maxnew_check.cjs
python .qa/qa_r3_dup.py
python .qa/qa_r3_final_heal.py
python .qa/qa_r3_topics.py
python .qa/qa_r3_degraded_b.py
python .qa/qa_r3_sync.py
python .qa/qa_r3_wb.py
python .qa/qa_r3_regress.py
python .qa/qa_r3_reload_btn.py
python .qa/qa_r3_flows.py
```
