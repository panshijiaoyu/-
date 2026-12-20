/**
 * 生产环境单端口服务（零依赖）：
 *   - 静态托管 `dist/`（Vite 构建产物，SPA 回退到 index.html）
 *   - 挂载引擎接口 `/api/engine/*` 与生成图 `/generated/*`（复用 server/engine.mjs 的 handleEngineRequest）
 *
 * 本地预览：npm run build && node server/serve.mjs（默认端口 3000，可用 PORT 覆盖）
 */
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { join, normalize, extname, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { handleEngineRequest } from './engine.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const DIST_DIR = join(__dirname, '..', 'dist')
const PORT = Number(process.env.PORT) || 3000
const HOST = '0.0.0.0'

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.map': 'application/json; charset=utf-8',
}

async function sendFile(res, filePath, status = 200) {
  const data = await readFile(filePath)
  res.statusCode = status
  res.setHeader('Content-Type', MIME[extname(filePath).toLowerCase()] ?? 'application/octet-stream')
  res.setHeader('Content-Length', data.length)
  if (filePath.includes(`${DIST_DIR}`) && /[\\/]assets[\\/]/.test(filePath)) {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
  }
  res.end(data)
}

async function serveStatic(req, res, pathname) {
  // 防止路径穿越：解码后归一化，必须落在 dist 目录内
  let decoded
  try {
    decoded = decodeURIComponent(pathname)
  } catch {
    decoded = pathname
  }
  const rel = normalize(decoded).replace(/^([/\\])+/, '')
  let filePath = normalize(join(DIST_DIR, rel))
  if (!filePath.startsWith(DIST_DIR)) {
    res.statusCode = 403
    res.end('forbidden')
    return
  }
  try {
    const info = await stat(filePath)
    if (info.isFile()) {
      await sendFile(res, filePath)
      return
    }
  } catch {
    /* 文件不存在 → 走 SPA 回退 */
  }
  // 静态资源 404 不伪装成 html
  if (extname(decoded) && !decoded.endsWith('.html')) {
    res.statusCode = 404
    res.end('not found')
    return
  }
  try {
    await sendFile(res, join(DIST_DIR, 'index.html'))
  } catch {
    res.statusCode = 500
    res.end('dist/index.html 不存在：请先执行 npm run build')
  }
}

const server = createServer(async (req, res) => {
  const pathname = (req.url ?? '/').split('?')[0]
  if (pathname === '/api/engine/health' && (req.method === 'GET' || req.method === 'HEAD')) {
    res.statusCode = 200
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.end(JSON.stringify({ ok: true }))
    return
  }
  try {
    if (pathname.startsWith('/api/engine/') || pathname.startsWith('/generated/')) {
      const handled = await handleEngineRequest(req, res)
      if (!handled) {
        res.statusCode = 404
        res.end('not found')
      }
      return
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.statusCode = 405
      res.end('method not allowed')
      return
    }
    await serveStatic(req, res, pathname)
  } catch (err) {
    res.statusCode = 500
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.end(JSON.stringify({ ok: false, error: err?.message ?? 'server error' }))
  }
})

server.listen(PORT, HOST, () => {
  console.log(`[serve] listening on http://${HOST}:${PORT} (dist: ${DIST_DIR})`)
})
