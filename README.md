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

## 功能速览

- **智能选题**：5 个方向（银行资讯、银行人职场日常、银行考证、银行职场提升、银行校招求职）各 3 条今日选题，方向菜单点击切换；支持换一批（保留已采纳）、生成全部方向；生成中切方向自动排队续跑。
- **内容创作**：采纳选题由大模型直接撰写专业公众号文章（自由行文，不限定结构/字数；失败回滚不留占位稿）；支持重置、清空、删除、复制到公众号（内联样式正文）、导出 HTML。
- **小红书工作台**：选题 → 卡片 → 笔记拆解与导出。
- **素材中心 / 发布管理 / 数据看板 / 记录管理 / 系统设置**。
