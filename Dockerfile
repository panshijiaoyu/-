# syntax=docker/dockerfile:1
# ---------------------------------------------------------------------------
# 银行人考证职业成长 · 公众号 + 小红书双平台内容运营平台 —— 云端单端口镜像
# 多阶段构建：builder 装依赖并构建前端 dist；runner 仅保留运行所需的零依赖 Node 引擎 + 静态产物
# 运行：docker build -t banker-content-ops . && docker run -p 3000:3000 banker-content-ops
# 配置：通过平台环境变量传入 LLM_BASE_URL / LLM_API_KEY / LLM_MODEL（可选 IMAGE_* / TAVILY_API_KEY 等）
#       也可在应用「设置」页填写（写入容器内 /app/.env.local，容器重建后以平台环境变量为准）
# ---------------------------------------------------------------------------

# ---------- 构建阶段 ----------
FROM node:22-bookworm-slim AS builder
WORKDIR /repo/app

# 依赖层单独缓存（package-lock.json 已入库，npm ci 可复现安装）
COPY app/package.json app/package-lock.json ./
RUN npm ci --no-audit --no-fund

# 拷入前端与引擎源码并构建（.dockerignore 已排除 node_modules / dist / .env.local 等）
COPY app/ ./
RUN npm run build

# ---------- 运行阶段（零外部运行依赖：server/serve.mjs + server/engine.mjs 仅用 Node 内置模块） ----------
FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000

# 静态站点（含 public/generated 预置素材图）、预置生成图目录（引擎运行时也写入这里）、Node 引擎
COPY --from=builder /repo/app/dist ./dist
COPY --from=builder /repo/app/public/generated ./public/generated
COPY --from=builder /repo/app/server ./server

EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/engine/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

# serve.mjs 监听 0.0.0.0:$PORT：静态页面 + /api/engine/* + /generated/* 同端口
CMD ["node", "server/serve.mjs"]
