# 银行人考证职业成长 · 公众号 + 小红书双平台内容运营平台

面向「银行人考证与职业成长」方向的内容运营工作台：智能选题（按银行资讯 / 银行人职场日常 / 银行考证 / 银行职场提升 / 银行校招求职 5 个方向，每方向每日 3 条）、内容创作（大模型自由行文写稿、排版、复制到公众号 / 导出）、小红书工作台、素材中心、发布管理、数据看板与记录管理。

## 目录结构

```
app/                 前端 + 本地内容引擎（Vite + React 18 + TypeScript + Tailwind + zustand）
  src/               前端源码
  server/engine.mjs  零依赖 Node 内容引擎（联网检索 / 选题 / 大模型写稿 / 配图）
  server/serve.mjs   生产单端口服务（静态托管 dist + 挂 /api/engine/*）
  scripts/           自检脚本（selfcheck / ssrcheck）
  public/            静态资源（含素材清单 public/generated/manifest.json）
Dockerfile           云端单端口镜像（多阶段：构建 dist → 仅运行零依赖 Node 引擎）
.dockerignore        构建上下文排除项（node_modules / dist / .env* 等，密钥绝不进镜像）
render.yaml          Render Blueprint（一键创建 Docker Web Service）
deliverables/        交付文档与 QA 复验报告
```

## 快速开始（本地开发）

前置：Node.js 18+（建议 20/22）。

```bash
cd app
npm install
# 配置大模型（复制 .env.example 为 .env.local 并填写；不配置则写稿会明确报错）
npm run dev -- --port 5174
```

打开 http://127.0.0.1:5174 。数据保存在浏览器 localStorage（各设备各自独立）。

### 环境变量（app/.env.local，不提交进仓库）

| 变量 | 说明 |
|------|------|
| `LLM_BASE_URL` | 兼容 OpenAI Chat Completions 的接口地址，如 `https://api.deepseek.com/v1` |
| `LLM_API_KEY` | 大模型 API Key |
| `LLM_MODEL` | 模型名，如 `deepseek-v4-pro` |
| `TAVILY_API_KEY` / `BOCHA_API_KEY` | 可选，联网检索 API Key（不配则用免密钥必应公开结果） |
| `IMAGE_BASE_URL` / `IMAGE_API_KEY` / `IMAGE_MODEL` | 可选，图像模型（不配则用内置设计渲染器输出 SVG） |

## 自检与构建

```bash
cd app
npx tsc --noEmit        # 类型检查
npm run check:logic     # 逻辑自检（scripts/selfcheck.ts）
npm run check:render    # 渲染自检（13 条路由）
npm run build           # 类型检查 + 构建 dist
```

## 生产运行（单端口）

```bash
cd app
npm install --include=dev
npm run build
PORT=3000 node server/serve.mjs   # 监听 0.0.0.0:$PORT，静态页 + /api/engine/* 同端口
```

Windows PowerShell：`$env:PORT=3000; node server/serve.mjs`。

健康检查：`GET /api/engine/health` 返回 `{"ok":true}`；状态：`GET /api/engine/status`。

## 部署到云端（Docker / Render / Railway / Zeabur / 云服务器）

仓库根已带 `Dockerfile`（多阶段构建：装依赖 → `npm run build` → 运行阶段仅保留 `dist`、`public/generated`、`server/`，零运行依赖）、`.dockerignore`（密钥/依赖/本地产物不进镜像）与 `render.yaml`。
云端通过**平台环境变量**配置密钥（变量名同 `app/.env.local`，优先级高于 `.env.local`）；服务监听平台注入的 `PORT`、绑定 `0.0.0.0`。

### 方式一：Render（Blueprint，最省事）

1. 确认本仓库已推送到 GitHub（`main` 分支）。
2. 打开 <https://render.com/deploy?repo=https%3A%2F%2Fgithub.com%2Fpanshijiaoyu%2F->，用 GitHub 登录并选择该仓库（或 Render 控制台 → New → Blueprint → 选仓库）→ Apply。
   Render 会读取根目录 `render.yaml`，创建一个免费 Docker Web Service（新加坡区、健康检查 `/api/engine/health`、push 自动部署）。
3. 按提示填写 `LLM_API_KEY`（你自己的大模型 Key；模型默认 `DeepSeek · deepseek-v4-pro`）；不填也能打开页面，只是公众号写稿会明确报错「未配置大模型」、选题 / 笔记拆解走规则合成、配图走内置设计渲染器。
   需要图像模型 / 更稳检索时，在该服务的 Environment 里再添加 `IMAGE_BASE_URL` / `IMAGE_API_KEY` / `IMAGE_MODEL` / `IMAGE_SIZE`、`TAVILY_API_KEY` 或 `BOCHA_API_KEY`。
4. 等待构建完成，访问分配的公网域名（如 `https://banker-content-ops.onrender.com`）。免费实例闲置约 15 分钟会休眠，首次访问需等待几秒唤醒。

### 方式二：Railway / Zeabur 等容器平台

- 登录平台 → New Project → 选 GitHub 仓库；平台会自动识别根目录 `Dockerfile` 并以 Docker 方式构建运行（监听 `$PORT`，默认 3000）。
- 在平台「Variables / 环境变量」里填入与上面相同的 `LLM_*`（及可选 `IMAGE_*` 等）。
- 健康检查路径填 `/api/engine/health`；端口会自动注入，不要写死。

### 方式三：自己的云服务器

```bash
git clone git@github.com:panshijiaoyu/-.git && cd ./-
docker build -t banker-content-ops .

docker run -d --name banker-ops --restart unless-stopped -p 3000:3000 \
  -e LLM_BASE_URL=https://api.deepseek.com/v1 \
  -e LLM_API_KEY=你的Key \
  -e LLM_MODEL=deepseek-v4-pro \
  banker-content-ops
# 浏览器访问 http://服务器IP:3000 ；建议前面加 Nginx/Caddy 反代 + HTTPS 并限制访问来源
```

不用 Docker 也行（需 Node 20/22）：`cd app && npm install --include=dev && npm run build && PORT=3000 node server/serve.mjs`（进程守护用 systemd / pm2）。

### 云端注意事项（务必先读）

- **数据在浏览器本地**：业务数据保存在访问者浏览器的 `localStorage`（`wxops:v1`），**云端部署不会自动带上你本机的数据，也不会在不同电脑/浏览器之间同步**。可在「设置 → 数据管理 → 导出全部数据（JSON）」做备份；换设备要看到同一份数据需后续接入云数据库/登录，或先用导出文件迁移。
- **公网接口无鉴权**：`/api/engine/*` 没有登录校验。一旦在云端环境变量配置了大模型 / 图像模型 Key，任何拿到链接或扫到接口的人都能触发生成、消耗你的额度。不要公开扩散带 Key 的链接；仅内部/自己使用时，建议在平台开启访问限制或用 Nginx Basic Auth / 仅放行自己 IP。
- **设置页切换模型在云端同样可用**：同源页面允许保存，密钥写入容器内 `app/.env.local` 并立即生效；但容器重建/重启后会丢失，长期配置请写在平台环境变量里（环境变量优先于 `.env.local`）。
- 免费实例（Render Free 等）会休眠、有构建时长限制；需要长期稳定在线请升级实例或使用自己的云服务器。

## 功能速览

- **智能选题**：5 个方向（银行资讯、银行人职场日常、银行考证、银行职场提升、银行校招求职）各 3 条今日选题，方向菜单点击切换；支持换一批（保留已采纳）、生成全部方向；生成中切方向自动排队续跑。
- **内容创作**：采纳选题由大模型直接撰写专业公众号文章（自由行文，不限定结构/字数；失败回滚不留占位稿）；支持重置、清空、删除、复制到公众号（内联样式正文）、导出 HTML。
- **小红书工作台**：选题 → 卡片 → 笔记拆解与导出。
- **素材中心 / 发布管理 / 数据看板 / 记录管理 / 系统设置**。
