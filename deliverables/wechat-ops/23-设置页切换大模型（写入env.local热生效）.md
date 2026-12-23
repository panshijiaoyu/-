# 23 · 设置页「切换大模型」（写入 app/.env.local 并立即生效）

## 一、背景

- 之前更换大模型只能手动编辑 `app/.env.local`（`LLM_BASE_URL / LLM_API_KEY / LLM_MODEL`）并重启 dev 服务。
- 本次在「设置 → 大模型能力配置引导」里新增「切换大模型」面板：选服务商 → 填模型 / 接口地址 / 新 API Key → 保存并切换，**无需手动改文件、无需重启**。
- 原有硬约束保持不变：**API Key 不回显、不入库（localStorage / wxops:v1 / 命名空间）、不随导出包外泄**，只存在服务端 `app/.env.local`。

## 二、怎么切换（操作路径）

1. 打开侧边栏「设置」→ 找到「大模型能力配置引导（双轨：规则兜底 / 自带 key）」卡片里的 **「切换大模型」** 区块（右上角显示「当前生效：DeepSeek · deepseek-v4-pro」）。
2. 点选服务商胶囊：**DeepSeek / 通义千问 / 豆包方舟 / Kimi / 智谱 GLM / OpenAI / 自定义**（接口地址与候选模型自动带出，可手动修改；模型名支持自由输入）。
3. 粘贴该服务商的 **API Key**（同一接口只换模型时可留空，沿用已保存 Key；换服务商/接口地址必填），点 **「保存并切换」**。
4. 成功提示「已切换：xxx（接口地址）。后续写稿 / 选题 / 笔记拆解立即使用新模型，无需重启。」；顶部引擎状态（`/xhs` 的引擎 chips、设置页内容引擎面板）同步刷新为新模型。

> 备选：仍可手动编辑 `app/.env.local` 后重启 dev 服务；表单里保留「复制 .env.local 模板」按钮。

## 三、实现明细

- `app/server/engine.mjs`
  - 新增 `POST /api/engine/llm`（`{ baseUrl, apiKey?, model }`）→ `saveLlmConfig`：
    - 校验 `baseUrl` 必须 `http(s)://`、`model` 非空且无空白（≤120 字符）、API Key 非空且无空白；
    - 遗留 Key 规则：`apiKey` 留空时，仅当接口地址未变且已有 Key 才沿用（只换同厂商模型）；
    - `upsertEnvLocal` 按 key 原地替换 `LLM_BASE_URL / LLM_API_KEY / LLM_MODEL`，**保留 `.env.local` 其余注释与配置行**（如 `IMAGE_*`、`TAVILY_API_KEY`），不存在则追加；
    - 同步写入 `process.env` 立即生效；返回 `{ ok: true, status: engineStatus() }`，响应与 `engineStatus()` 均不含任何 Key；
    - 仅允许本机 Origin（`localhost / 127.0.0.1 / [::1]`）调用，外站 Origin 返回 403。
  - `engine.mjs` 同时被 `vite dev/preview` 插件与生产 `server/serve.mjs` 复用，两处均生效。
- `app/src/lib/engine.ts`：新增 `EngineStatus` 事件常量 `ENGINE_CHANGED_EVENT = 'wxops:engine-changed'`、`contentEngine.setLlm()`（服务端返回的 status 补 `available:true`）。
- `app/src/lib/llmConfig.ts`：新增 `LLM_PROVIDERS`（7 个预设：接口地址、候选模型、申请 Key 链接、说明）与 `matchLlmProvider(baseUrl)`（按当前接口地址识别服务商，未命中归「自定义」）。
- `app/src/components/LlmConfigHint.tsx`：新增「切换大模型」区块（服务商 chips、模型 datalist 输入、接口地址、`type="password"` 的 API Key 输入、保存并切换、去服务商申请 Key 链接、成功/失败提示）；保存成功后清空 Key 输入并派发 `ENGINE_CHANGED_EVENT`；不写入任何前端存储。
- 状态联动：`Settings.tsx` 的 `LlmConfigPanel` 保存后回写 `status` 与 `setLlmMeta`（非敏感元数据）；`EnginePanel.tsx`、`XhsStudio.tsx` 监听 `ENGINE_CHANGED_EVENT` 自动刷新状态 chips。

## 四、验证记录

- 类型检查 `npx tsc --noEmit`：0 错误。
- 逻辑自检 `npm run check:logic`：**367/367 PASS**（新增第 18 节 5 条断言：服务端接口与写入/校验与 Origin 安全/前端预设与接口/设置页表单/状态联动）。
- 渲染自检 `npm run check:render`：13 路由 PASS；`npm run build` 通过。
- 实测 dev 5174（测试前备份 `.env.local`，测试后按字节恢复并核对 `cmp` 一致）：
  - 外站 Origin → 403「仅允许本机页面修改大模型配置」；
  - `ftp://` 接口地址 → 400；换接口不填 Key → 400「更换服务商 / 接口地址需要填写新的 API Key」；空模型 → 400；
  - 同接口仅换模型（不带 Key）→ 200，原 Key 保留（长度 35 一致），仅 `LLM_MODEL` 变更；
  - 换到 Kimi（假 Key）→ 200，`.env.local` 三行更新、其余注释保留，响应文本中旧 Key / 新 Key 均命中 0 次，`GET /api/engine/status` 立即返回 `kimi-latest`；
  - 恢复原配置后状态回到 `deepseek-v4-pro`，页面 `/xhs`、`/settings` 200。
- headless Chrome 截图核对设置页：「切换大模型」区块显示正常（DeepSeek 已选中、当前生效 DeepSeek · deepseek-v4-pro、模型 deepseek-v4-pro、接口 `https://api.deepseek.com/v1`、Key 输入框占位「留空 = 沿用已保存的 Key（仅切换模型时）」）。
