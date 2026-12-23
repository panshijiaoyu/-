# 24 · 设置页「图像生成模型」配置（写入 app/.env.local 并热生效）

## 一、背景

- 用户问「图像生成模型怎么设置」（截图：设置页只显示了「切换大模型」，图像模型处显示「未配置 → 设计渲染器 SVG」）。
- 原先图像模型同样只能手改 `app/.env.local` 的 `IMAGE_BASE_URL / IMAGE_API_KEY / IMAGE_MODEL / IMAGE_SIZE` 并重启。
- 本次在设置页新增「图像生成模型配置」面板，与大模型一样：选服务商 → 填模型 / 接口地址 / 生成尺寸 / API Key → 保存并启用，**写入 `.env.local` 并立即生效，无需重启**；同时支持一键「恢复设计渲染器（移除图像模型）」。

## 二、怎么设置（操作路径）

1. 打开 5174 的「设置」→ 向下滚到「大模型能力配置引导」下方的 **「图像生成模型配置（生图 API，未配置用内置设计渲染器）」** 面板（当前显示：未配置 · 设计渲染器 SVG / 当前生效：内置设计渲染器 banker-design-v1）。
2. 点选服务商胶囊：
   - **豆包 Seedream**：接口 `https://ark.cn-beijing.volces.com/api/v3`，模型填方舟控制台 Seedream 模型 ID 或推理接入点 ID（`ep-…`），尺寸可填 `1024x1536` 或 `2K`；
   - **智谱 CogView**：接口 `https://open.bigmodel.cn/api/paas/v4`，候选模型 `cogview-4-250304` / `cogview-3-flash`，推荐尺寸 `864x1152`（接近 3:4）；
   - **OpenAI**：接口 `https://api.openai.com/v1`，候选模型 `gpt-image-1`（`1024x1536`）/ `dall-e-3`（`1024x1792`）；
   - **自定义**：任意支持 `POST {接口地址}/images/generations`、返回 `data[0].b64_json` 或 `data[0].url` 的服务（本地模型 Key 可填任意非空值）。
   模型名和尺寸输入框均支持自由输入（datalist 提供候选），服务商旁有「去 xxx 申请 Key」链接。
3. 粘贴该服务商的 **API Key**（同一接口只换模型 / 尺寸时可留空沿用已保存 Key；换服务商 / 接口地址必填），点 **「保存并启用」**。
4. 成功提示「已启用图像模型：xxx（接口 · 尺寸）。生成配图时优先调用该模型，失败会自动降级为设计渲染器。」；设置页内容引擎面板与 `/xhs` 顶部引擎 chips 同步显示新图像模型。
5. 想关闭图像模型时点 **「恢复设计渲染器（移除图像模型）」**：`IMAGE_*` 配置从 `.env.local` 移除，配图恢复为内置设计渲染器 SVG。

生成配图入口：`/xhs` 小红书工坊 → 图集管理 → 「批量生成配图」或卡片上的「生成配图 / 重新生成配图」。

## 三、实现明细

- `app/server/engine.mjs`
  - 新增 `POST /api/engine/image-model`（`{ baseUrl, apiKey?, model, size?, clear? }`）→ `saveImageConfig`：
    - 校验 `baseUrl` 必须 `http(s)://`、`model` 非空无空白（≤120）、`size` 为 `宽x高`（如 `1024x1536`）或 `1K/2K/4K`；Key 非空无空白；
    - `apiKey` 留空时仅当接口地址未变且已有 Key 才沿用（只换同厂商模型 / 尺寸）；换接口必填新 Key；
    - `upsertEnvLocal` 写回 `IMAGE_BASE_URL / IMAGE_API_KEY / IMAGE_MODEL / IMAGE_SIZE`（保留其余行与注释），并同步 `process.env` 立即生效；
    - `clear: true` → `removeEnvLocal([...4 个 IMAGE_* key])` 并 `delete process.env.IMAGE_*`，恢复设计渲染器；
    - 仅允许本机 Origin 调用（外站 403）；响应只返回 `{ ok: true, status: engineStatus() }`（不含任何 Key）。
  - `engineStatus().image` 增加脱敏字段 `baseUrl`、`size`（配置后回填表单用；不含 Key）。
  - `generateImageApi` 兼容增强：
    - `gpt-image*` 模型不发送 `response_format`（该系列固定返回 b64_json，传了会 400）；
    - 若 400 且错误文本明确指向 `response_format` / `size`，去掉对应字段自动重试一次；
    - 仍失败则按原逻辑降级到设计渲染器（带 warning）。
- `app/src/lib/engine.ts`：`EngineStatus.image` 增加可选 `baseUrl`、`size`；新增 `contentEngine.setImageModel()`。
- `app/src/lib/llmConfig.ts`：新增 `IMAGE_PROVIDERS`（4 个预设：baseUrl / 候选模型 / 推荐尺寸 / 申请 Key 链接 / 说明）与 `matchImageProvider(baseUrl)`。
- 新增 `app/src/components/ImageModelPanel.tsx`：设置页图像模型面板（服务商 chips、模型 / 接口地址 / 尺寸 / 密码框 Key、保存并启用、恢复设计渲染器、结果提示）；不写任何前端存储，保存 / 清除后派发 `ENGINE_CHANGED_EVENT`。
- `app/src/pages/Settings.tsx`：在 `LlmConfigPanel` 之后挂载 `<ImageModelPanel />`；`EnginePanel` 已监听 `ENGINE_CHANGED_EVENT` 自动刷新。

## 四、验证记录

- `npx tsc --noEmit`：0 错误。
- `npm run check:logic`：**371/371 PASS**（新增第 19 节 4 条：服务端接口与写回/清除、status 脱敏与生图兼容、前端预设与接口、设置页面板）。
- `npm run check:render`：exit 0（17 条 PASS 无 FAIL）；`npm run build` 通过。
- 实测 dev 5174（测试前备份 `.env.local`，测试后按字节还原并 `cmp` 一致）：
  - 外站 Origin → 403「仅允许本机页面修改图像模型配置」；`ftp://` 接口 → 400；换接口不填 Key → 400；非法尺寸 `1024*1536` → 400；空模型 → 400；
  - 配置 OpenAI 假 Key（`gpt-image-1` / `1024x1536`）→ 200：`.env.local` 追加 4 行 `IMAGE_*`、LLM 三行与注释保留；响应及 status 中旧 Key / 假 Key 命中均为 0；立即返回 `image.configured=true`，`llm` 仍为 `deepseek-v4-pro`；
  - 同接口只换模型 + 尺寸（`dall-e-3` / `1024x1792`，不带 Key）→ 200 且原 Key 长度保留（19）；
  - `{ clear: true }` → 200，`IMAGE_*` 行数归 0、`image.configured=false`，LLM 配置完好；
  - 还原 `.env.local` 后：`llm=deepseek-v4-pro`、`image` 未配置（设计渲染器 SVG），`/settings` 200。
- headless Chrome 截图核对：新面板显示正常（标题 / 「设计渲染器 SVG」chip / 当前生效「内置设计渲染器（banker-design-v1）」/ 4 个服务商胶囊 / 模型、接口地址、生成尺寸、密码框 Key / 「保存并启用」）。
