# 25 · 云端部署就绪（Docker / Render Blueprint + 同源配置保存）

## 一、背景与限制

- 用户要求「部署到云端」。
- 本会话尝试调用内置发布/云服务工具 `workbuddy_sites_deploy`、`workbuddy_cloud_service`，均返回 `not an available deferred tool in this run`（不可用）；本机也没有 vercel / railway / zeabur / gh / cloudflared / docker 等 CLI 与平台凭据，因此**无法在会话内直接生成 WorkBuddy 托管链接**。
- 本次把「一键上云」所需内容全部落到仓库并推送 GitHub，用户用 GitHub 登录 Render / Railway / Zeabur 或自有服务器即可上线（推荐 Render Blueprint，3 步拿到公网域名）。

## 二、改动明细

- `app/server/engine.mjs`：新增 `isTrustedConfigOrigin(req)`：
  - 允许本机 Origin（`localhost / 127.0.0.1 / [::1]`）或**与当前 Host 同源**的页面（云端部署域名，`u.host === req.headers.host`）；
  - 无 Origin（curl 等）放行；外站 Origin 拒绝。
  - `POST /api/engine/llm`、`POST /api/engine/image-model` 改用该函数（错误文案改为「仅允许本机或同源页面修改大模型/图像模型配置」）；解决云端域名下设置页切换模型会 403 的问题。
- 新增根目录 `Dockerfile`（多阶段）：
  - builder：`node:22-bookworm-slim` → `COPY app/package.json app/package-lock.json` → `npm ci` → `COPY app/` → `npm run build`；
  - runner：`node:22-bookworm-slim`，`WORKDIR /app`，`ENV PORT=3000`，仅拷 `dist`、`public/generated`（预置素材与生成图，含运行时写入目录）、`server`（零运行依赖），`EXPOSE 3000`，`HEALTHCHECK` 调 `/api/engine/health`，`CMD ["node","server/serve.mjs"]`（监听 0.0.0.0:$PORT）。
- 新增根目录 `.dockerignore`：排除 `.git`、`.workbuddy`、`deliverables`、`**/node_modules`、`**/dist`、`**/.tmp-check`、`**/.qa`、`**/.raw-generated`、`**/.env*`、`**/*.local` 等——**`.env.local` 与任何密钥不进镜像**；`app/package-lock.json` 保留（已入库，npm ci 可复现）。
- 新增根目录 `render.yaml`（Render Blueprint）：Docker runtime、`plan: free`、`region: singapore`、`healthCheckPath: /api/engine/health`、`autoDeploy: true`；环境变量 `LLM_BASE_URL=https://api.deepseek.com/v1`、`LLM_API_KEY`（`sync: false`，不落库，用户在面板填）、`LLM_MODEL=deepseek-v4-pro`；注释列明可选 `IMAGE_*`、`TAVILY_API_KEY`、`BOCHA_API_KEY`。
- `README.md`：目录结构补充 Dockerfile/.dockerignore/render.yaml；「生产运行」补健康检查；新增「部署到云端」章节：
  - 方式一 Render（Blueprint 一键链接 `https://render.com/deploy?repo=https%3A%2F%2Fgithub.com%2Fpanshijiaoyu%2F-`，3 步说明）；
  - 方式二 Railway / Zeabur（自动识别根 Dockerfile，平台 Variables 填 `LLM_*`）；
  - 方式三 自有云服务器（`docker build/run` 命令或非 Docker 的 Node 直跑）；
  - 注意事项：数据在浏览器 `localStorage` 不随云端迁移/跨设备同步；公网 `/api/engine/*` 无鉴权，配置 Key 后任何访问者都能消耗额度；云端设置页同源可保存但容器重建后以平台环境变量为准；免费实例休眠说明。
- `app/scripts/selfcheck.ts`：更新第 18/19 节 2 处 Origin 文案断言；新增第 20 节 5 条（Docker 镜像、.dockerignore/产物与 serve 监听、Render Blueprint、README 文档、同源配置保存）→ **376/376**。

## 三、验证记录

- `npx tsc --noEmit`：0 错误；`npm run check:logic`：**376/376 PASS**；`npm run check:render`：17 PASS / 0 FAIL；`npm run build` 通过。
- 本地生产冒烟（`PORT=5198 node server/serve.mjs`，与云端同款启动方式）：
  - `GET /api/engine/health` → 200 `{"ok":true}`；`GET /` → 200；`GET /settings`（SPA 回退）→ 200；`GET /generated/manifest.json` → 200；
  - `GET /api/engine/status` → `llm.configured=true, model=deepseek-v4-pro`，`image` 未配置（设计渲染器）；
  - `POST /api/engine/llm`：`Origin: https://evil.example` → 403「仅允许本机或同源页面修改大模型配置」；本机同源 `Origin: http://127.0.0.1:5198` → 通过 Origin 进入参数校验 400；模拟云端同源 `Host: demo.example.com` + `Origin: https://demo.example.com` → 400（通过）；云端跨源 `Host: demo.example.com` + `Origin: https://evil.example` → 403；
  - `POST /api/engine/image-model` 云端跨源 → 403「仅允许本机或同源页面修改图像模型配置」；
  - 测试前后 `.env.local` md5 一致（`52681799aa8307b78ae4a9432796804d`，未改动）。
- 说明：本机未安装 Docker，镜像未在本地实际构建；Dockerfile 的路径/命令已做静态断言（镜像构建依赖 Render/Railway/服务器实际构建）。

## 四、上线步骤（用户操作）

1. GitHub 仓库 `panshijiaoyu/-`（main 已推送本次提交）。
2. 打开 <https://render.com/deploy?repo=https%3A%2F%2Fgithub.com%2Fpanshijiaoyu%2F-> 用 GitHub 登录 → 选仓库 → Apply（自动读 `render.yaml` 建免费 Docker Web Service）。
3. 填 `LLM_API_KEY`（可留空先上线；留空时写稿会报未配置，其余规则合成 / 设计渲染器可用）→ 等构建完成 → 获得 `https://<name>.onrender.com` 链接。
4. 或在 Railway / Zeabur 选仓库自动识别 Dockerfile；或自有服务器按 README `docker build && docker run`。

## 五、遗留 / 后续可做

- **跨设备数据同步**：当前业务数据在浏览器 localStorage，云端部署不会带上本机数据也不会多设备互通；设置页仅支持导出 JSON（无导入）。需要同步需接入云数据库 + 登录（本会话云服务激活工具不可用，可后续接 Supabase 等自建方案）。
- **公网访问保护**：`/api/engine/*` 无鉴权；若配置大模型 Key 且链接外泄会消耗用户额度；可后续加访问口令 / 登录，或平台层访问限制。
