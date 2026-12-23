/**
 * 内容引擎（Content Engine）—— 零依赖 Node 中间件，同时挂载到 Vite dev 与 preview。
 *
 * 提供能力：
 *   GET  /api/engine/status   引擎状态（联网搜索源 / 大模型 / 图像模型是否就绪）
 *   POST /api/engine/llm      { baseUrl, apiKey?, model }        → 切换大模型（写回 app/.env.local 并立即生效，key 不回传）
 *   POST /api/engine/image-model { baseUrl, apiKey?, model, size?, clear? } → 设置 / 清除图像生成模型（写回 app/.env.local 并生效，key 不回传）
 *   POST /api/engine/search   { query, count? }                  → 联网检索
 *   POST /api/engine/topics   { platform, date?, count?, focus? } → 联网生成 3 条选题
 *   POST /api/engine/article  { topic, platform, sources?, query? } → 大模型自由行文撰写公众号文章 / 小红书笔记
 *   POST /api/engine/xhs      { title, lines, facts?, links? }    → 把文章拆解为小红书笔记（标题/正文/话题/图集卡片）
 *   POST /api/engine/image    { prompt, kind, scene, palette, title, lines } → 生成 3:4 场景科普配图
 *
 * 降级策略（永不"假成功"）：
 *   - 公众号写稿（自由行文 · 专业公众号文章）：必须配置 LLM（LLM_BASE_URL / LLM_API_KEY / LLM_MODEL）。
 *     未配置或调用/校验失败 → 明确返回 ok:false（engine='none'）+ 原因，**不生成任何规则模板稿**；
 *   - 小红书笔记拆解（/xhs 与 platform='xhs'）：未配置或失败时仍可用规则合成（engine='rule'），
 *     小红书笔记有固定图文格式，保留该兜底；
 *   - 未配置 IMAGE_API_KEY → 设计渲染器输出 SVG 场景竖版图（provider='design-svg'）；
 *   - 未配置搜索 key → 使用必应中国公开结果页（provider='bing'，免密钥）；全部失败则明确返回错误。
 */
import { readFileSync, existsSync, mkdirSync, writeFileSync, statSync } from 'node:fs'
import { join, dirname, normalize, extname, basename } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { renderCardSvg, DESIGN_SCENES } from './design.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const APP_ROOT = join(__dirname, '..')
const GENERATED_DIR = join(APP_ROOT, 'public', 'generated')

/* ------------------------------------------------------------------ *
 * 环境变量：读取 app/.env.local 与 app/.env（不覆盖已有 process.env）
 * ------------------------------------------------------------------ */
function loadEnvFiles() {
  for (const name of ['.env.local', '.env']) {
    const file = join(APP_ROOT, name)
    if (!existsSync(file)) continue
    try {
      readFileSync(file, 'utf8')
        .split(/\r?\n/)
        .forEach((line) => {
          const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
          if (!m) return
          let value = m[2].trim()
          if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
            value = value.slice(1, -1)
          }
          if (process.env[m[1]] === undefined && value !== '') process.env[m[1]] = value
        })
    } catch {
      /* 忽略读取失败 */
    }
  }
}
loadEnvFiles()

/** 写回 app/.env.local：按 key 原地替换、保留其余注释与配置行（key 只落盘服务端，绝不出现在响应/前端存储中） */
function upsertEnvLocal(updates) {
  const file = join(APP_ROOT, '.env.local')
  const lines = existsSync(file) ? readFileSync(file, 'utf8').split(/\r?\n/) : []
  Object.entries(updates).forEach(([key, value]) => {
    const re = new RegExp(`^\\s*${key}\\s*=`)
    const idx = lines.findIndex((line) => re.test(line))
    const next = `${key}=${value}`
    if (idx >= 0) lines[idx] = next
    else lines.push(next)
  })
  if (lines.length && lines[lines.length - 1] !== '') lines.push('')
  writeFileSync(file, lines.join('\n'), 'utf8')
}

/** 从 app/.env.local 移除指定 key（保留其余注释与配置行） */
function removeEnvLocal(keys) {
  const file = join(APP_ROOT, '.env.local')
  if (!existsSync(file)) return
  const drop = new Set(keys)
  const kept = readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .filter((line) => {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=/)
      return !(m && drop.has(m[1]))
    })
  writeFileSync(file, `${kept.join('\n').replace(/\n+$/, '')}\n`, 'utf8')
}

/**
 * 设置 / 清除图像生成模型（OpenAI 兼容 Images Generations）：
 * - 写回 app/.env.local 的 IMAGE_BASE_URL / IMAGE_API_KEY / IMAGE_MODEL / IMAGE_SIZE 并热更新 process.env；
 * - clear=true：移除 IMAGE_* 配置，恢复内置设计渲染器（SVG）；
 * - apiKey 留空：仅当接口地址未变且已有 key 时沿用（例如只换同厂商模型或尺寸）；
 * - 返回值只带脱敏后的 status（无 key）。
 */
function saveImageConfig(body) {
  if (body?.clear === true) {
    removeEnvLocal(['IMAGE_BASE_URL', 'IMAGE_API_KEY', 'IMAGE_MODEL', 'IMAGE_SIZE'])
    delete process.env.IMAGE_BASE_URL
    delete process.env.IMAGE_API_KEY
    delete process.env.IMAGE_MODEL
    delete process.env.IMAGE_SIZE
    return { ok: true, status: engineStatus() }
  }
  const baseUrl = String(body?.baseUrl ?? '').trim().replace(/\/+$/, '')
  const model = String(body?.model ?? '').trim()
  const size = String(body?.size ?? '').trim() || '1024x1536'
  const apiKey = String(body?.apiKey ?? '').trim()
  if (!/^https?:\/\/[^\s/]+/i.test(baseUrl)) throw new EngineError('接口地址需以 http:// 或 https:// 开头（如 https://ark.cn-beijing.volces.com/api/v3）')
  if (!model) throw new EngineError('请选择或填写图像模型名称')
  if (/\s/.test(model) || model.length > 120) throw new EngineError('模型名称不能含空格（最长 120 字符）')
  if (!/^\d{2,4}x\d{2,4}$/.test(size) && !/^[124]K$/i.test(size)) throw new EngineError('生成尺寸格式应为 宽x高（如 1024x1536），或服务商支持的分级（如 2K）')
  let nextKey = apiKey
  if (!nextKey) {
    if (baseUrl !== env.IMAGE_BASE_URL || !env.IMAGE_API_KEY) throw new EngineError('更换服务商 / 接口地址需要填写新的 API Key')
    nextKey = env.IMAGE_API_KEY
  }
  if (/\s/.test(nextKey)) throw new EngineError('API Key 不能包含空白字符')
  if (nextKey.length > 400) throw new EngineError('API Key 长度异常')
  upsertEnvLocal({ IMAGE_BASE_URL: baseUrl, IMAGE_API_KEY: nextKey, IMAGE_MODEL: model, IMAGE_SIZE: size })
  process.env.IMAGE_BASE_URL = baseUrl
  process.env.IMAGE_API_KEY = nextKey
  process.env.IMAGE_MODEL = model
  process.env.IMAGE_SIZE = size
  return { ok: true, status: engineStatus() }
}

/**
 * 允许修改模型配置的来源：本机（localhost / 127.0.0.1 / [::1]）或与当前 Host 同源的页面（含云端部署域名），
 * 拒绝外站 Origin；无 Origin（curl 等非浏览器调用）放行。
 */
function isTrustedConfigOrigin(req) {
  const origin = String(req.headers.origin ?? '')
  if (!origin) return true
  if (/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(origin)) return true
  const host = String(req.headers.host ?? '')
  if (!host) return false
  try {
    const u = new URL(origin)
    return (u.protocol === 'http:' || u.protocol === 'https:') && u.host === host
  } catch {
    return false
  }
}

/**
 * 切换大模型：校验 → 写入 app/.env.local → 热更新 process.env（免重启）。
 * - apiKey 留空：仅当接口地址未变且已有 key 时沿用（例如只换同厂商的模型名）；
 * - 更换接口地址必须填新 key；
 * - 返回值只带脱敏后的 status（无 key）。
 */
function saveLlmConfig(body) {
  const baseUrl = String(body.baseUrl ?? '').trim().replace(/\/+$/, '')
  const model = String(body.model ?? '').trim()
  const apiKey = String(body.apiKey ?? '').trim()
  if (!/^https?:\/\/[^\s/]+/i.test(baseUrl)) throw new EngineError('接口地址需以 http:// 或 https:// 开头（如 https://api.deepseek.com/v1）')
  if (!model) throw new EngineError('请选择或填写模型名称')
  if (/\s/.test(model) || model.length > 120) throw new EngineError('模型名称不能含空格（最长 120 字符）')
  let nextKey = apiKey
  if (!nextKey) {
    if (baseUrl !== env.LLM_BASE_URL || !env.LLM_API_KEY) throw new EngineError('更换服务商 / 接口地址需要填写新的 API Key')
    nextKey = env.LLM_API_KEY
  }
  if (/\s/.test(nextKey)) throw new EngineError('API Key 不能包含空白字符')
  if (nextKey.length > 400) throw new EngineError('API Key 长度异常')
  upsertEnvLocal({ LLM_BASE_URL: baseUrl, LLM_API_KEY: nextKey, LLM_MODEL: model })
  process.env.LLM_BASE_URL = baseUrl
  process.env.LLM_API_KEY = nextKey
  process.env.LLM_MODEL = model
  return { ok: true, status: engineStatus() }
}

const env = {
  get SEARCH_PROVIDER() {
    return (process.env.SEARCH_PROVIDER ?? '').trim().toLowerCase()
  },
  get TAVILY_API_KEY() {
    return (process.env.TAVILY_API_KEY ?? '').trim()
  },
  get BOCHA_API_KEY() {
    return (process.env.BOCHA_API_KEY ?? '').trim()
  },
  get BOCHA_BASE_URL() {
    return (process.env.BOCHA_BASE_URL ?? 'https://api.bochaai.com/v1/web-search').trim()
  },
  get LLM_BASE_URL() {
    return (process.env.LLM_BASE_URL ?? '').trim().replace(/\/+$/, '')
  },
  get LLM_API_KEY() {
    return (process.env.LLM_API_KEY ?? '').trim()
  },
  get LLM_MODEL() {
    return (process.env.LLM_MODEL ?? '').trim()
  },
  get IMAGE_BASE_URL() {
    return (process.env.IMAGE_BASE_URL ?? '').trim().replace(/\/+$/, '')
  },
  get IMAGE_API_KEY() {
    return (process.env.IMAGE_API_KEY ?? '').trim()
  },
  get IMAGE_MODEL() {
    return (process.env.IMAGE_MODEL ?? '').trim()
  },
  get IMAGE_SIZE() {
    return (process.env.IMAGE_SIZE ?? '1024x1536').trim()
  },
}

const llmReady = () => Boolean(env.LLM_BASE_URL && env.LLM_API_KEY && env.LLM_MODEL)
const imageReady = () => Boolean(env.IMAGE_BASE_URL && env.IMAGE_API_KEY && env.IMAGE_MODEL)

/* ------------------------------------------------------------------ *
 * 基础工具
 * ------------------------------------------------------------------ */
const nowStr = () => {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}
const todayStr = () => nowStr().slice(0, 10)
const shortHash = (s) => createHash('sha1').update(String(s)).digest('hex').slice(0, 10)
const uid = (prefix) => `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`

class EngineError extends Error {
  constructor(message, status = 400) {
    super(message)
    this.status = status
  }
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 15000) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    return await fetch(url, { ...options, signal: ctrl.signal })
  } finally {
    clearTimeout(timer)
  }
}

const ENTITY_MAP = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ', '&ensp;': ' ', '&#0183;': '·', '&#183;': '·' }

function cleanText(input) {
  return String(input ?? '')
    .replace(/<[^>]+>/g, '')
    .replace(/&(amp|lt|gt|quot|#39|nbsp|ensp|#0183|#183);/g, (m) => ENTITY_MAP[m] ?? ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, ' ')
    .trim()
}

function truncate(s, n) {
  const str = String(s ?? '').trim()
  return str.length <= n ? str : `${str.slice(0, Math.max(1, n - 1))}…`
}

function decodeBingUrl(url) {
  try {
    if (!/bing\.com\/ck\/a/.test(url)) return url
    const u = new URL(url, 'https://cn.bing.com')
    const param = u.searchParams.get('u')
    if (param && param.startsWith('a1')) {
      const b64 = param.slice(2).replace(/-/g, '+').replace(/_/g, '/')
      const decoded = Buffer.from(b64, 'base64').toString('utf8')
      if (/^https?:\/\//.test(decoded)) return decoded
    }
  } catch {
    /* ignore */
  }
  return url
}

/* ------------------------------------------------------------------ *
 * 站点识别（来源可信度展示用）
 * ------------------------------------------------------------------ */
const SITE_RULES = [
  [/gov\.cn$/i, '政府官网'],
  [/pbc\.gov\.cn$/i, '中国人民银行'],
  [/nfra\.gov\.cn$/i, '国家金融监督管理总局'],
  [/mohrss\.gov\.cn$/i, '人力资源和社会保障部'],
  [/chinatax\.gov\.cn$/i, '国家税务总局'],
  [/china-cba\.net$/i, '中国银行业协会'],
  [/amac\.org\.cn$/i, '中国证券投资基金业协会'],
  [/sac\.net\.cn$/i, '中国证券业协会'],
  [/cfps\.org\.cn$/i, '中国金融理财标准委员会'],
  [/fpsbchina\.cn$/i, 'FPSB China（金融理财标准委员会）'],
  [/cpta\.com\.cn$/i, '中国人事考试网'],
  [/ccbp\.org\.cn$/i, '银行业专业人员职业资格考试服务平台'],
  [/chinaclear\.cn$/i, '中国结算'],
  [/csrc\.gov\.cn$/i, '中国证监会'],
  [/icbc\.com\.cn$/i, '中国工商银行'],
  [/ccb\.com$/i, '中国建设银行'],
  [/abchina\.com(\.cn)?$/i, '中国农业银行'],
  [/boc\.cn$/i, '中国银行'],
  [/bankcomm\.com$/i, '交通银行'],
  [/psbc\.com$/i, '中国邮政储蓄银行'],
  [/cmbchina\.com$/i, '招商银行'],
  [/spdb\.com\.cn$/i, '浦发银行'],
  [/cib\.com\.cn$/i, '兴业银行'],
  [/cgbchina\.com\.cn$/i, '广发银行'],
  [/citicbank\.com$/i, '中信银行'],
  [/cebbank\.com$/i, '中国光大银行'],
  [/cmbc\.com\.cn$/i, '中国民生银行'],
  [/hxb\.com\.cn$/i, '华夏银行'],
  [/pingan\.com$/i, '平安银行'],
  [/edu\.cn$/i, '高校官网'],
  [/zhihu\.com$/i, '知乎'],
  [/xhslink\.com$/i, '小红书'],
  [/xiaohongshu\.com$/i, '小红书'],
  [/iesdouyin\.com$/i, '抖音'],
  [/douyin\.com$/i, '抖音'],
  [/mp\.weixin\.qq\.com$/i, '微信公众号'],
  [/eastmoney\.com$/i, '东方财富'],
  [/sina\.com(\.cn)?$/i, '新浪'],
  [/sohu\.com$/i, '搜狐'],
  [/163\.com$/i, '网易'],
  [/jianshu\.com$/i, '简书'],
  [/bilibili\.com$/i, '哔哩哔哩'],
  [/baijiahao\.baidu\.com$/i, '百家号'],
  [/baike\.baidu\.com$/i, '百度百科'],
  [/offcn\.com$/i, '中公教育'],
  [/huatu\.com$/i, '华图教育'],
  [/gaodun\.com$/i, '高顿教育'],
]

function siteOf(url) {
  try {
    const host = new URL(url).hostname.toLowerCase()
    for (const [re, label] of SITE_RULES) {
      if (re.test(host) && !(re.source === 'gov\\.cn$' && /pbc|nfra|mohrss|chinatax|csrc/.test(host))) return label
    }
    return host.replace(/^www\./, '')
  } catch {
    return '未知来源'
  }
}

function isAuthoritative(url) {
  try {
    const host = new URL(url).hostname.toLowerCase()
    if (host.endsWith('.gov.cn')) return true
    return /(china-cba\.net|amac\.org\.cn|sac\.net\.cn|cfps\.org\.cn|fpsbchina\.cn|cpta\.com\.cn|ccbp\.org\.cn|chinaclear\.cn|\.edu\.cn)$/.test(host)
  } catch {
    return false
  }
}

function freshnessBonus(date) {
  if (!date) return 0
  const m = String(date).match(/(\d+)\s*(分钟|小时|天)前/)
  if (m) {
    const n = Number(m[1])
    if (m[2] === '天') return n <= 3 ? 4 : n <= 7 ? 3 : n <= 30 ? 2 : 0
    return 4
  }
  const ym = String(date).match(/(\d{4})[-年/](\d{1,2})/)
  if (ym) {
    const t = new Date(Number(ym[1]), Number(ym[2]) - 1, 15).getTime()
    const days = (Date.now() - t) / 86400000
    if (days >= 0 && days <= 7) return 4
    if (days > 7 && days <= 30) return 3
    if (days > 30 && days <= 120) return 1
    if (days > 120 && days <= 365) return 1
  }
  return 0
}

/* ------------------------------------------------------------------ *
 * 近期性约束：选题推荐只采用「近期」发布的检索结果
 *   - 默认只采纳近 30 天内发布的信息（可用环境变量 TOPIC_RECENCY_DAYS 调整，1–365）
 *   - 明确标注日期且早于窗口的结果一律舍弃，不再作为选题依据
 *   - 检索结果未标注日期时无法判定，排在已知近期结果之后（不直接判死刑）
 * ------------------------------------------------------------------ */
const TOPIC_RECENCY_DAYS = (() => {
  const n = Number(process.env.TOPIC_RECENCY_DAYS)
  return Number.isFinite(n) && n > 0 ? Math.min(Math.floor(n), 365) : 30
})()

/** 把检索结果的日期文案折算成「距今天数」；无法解析返回 null */
function itemAgeDays(date) {
  const s = String(date ?? '').trim()
  if (!s) return null
  let m = s.match(/(\d+)\s*分钟前/)
  if (m) return Number(m[1]) / 1440
  m = s.match(/(\d+)\s*小时前/)
  if (m) return Number(m[1]) / 24
  m = s.match(/(\d+)\s*天前/)
  if (m) return Number(m[1])
  m = s.match(/(\d{4})\s*[-年/.]\s*(\d{1,2})\s*[-月/.]\s*(\d{1,2})/)
  if (m) {
    const t = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime()
    const days = (Date.now() - t) / 86400000
    return days >= 0 ? days : null
  }
  m = s.match(/^(\d{1,2})月(\d{1,2})日$/)
  if (m) {
    const y = new Date().getFullYear()
    let t = new Date(y, Number(m[1]) - 1, Number(m[2])).getTime()
    if (t > Date.now()) t = new Date(y - 1, Number(m[1]) - 1, Number(m[2])).getTime()
    return (Date.now() - t) / 86400000
  }
  return null
}

/** 只保留「近 maxAgeDays 天 / 日期未知」的条目，并按新鲜度升序（日期未知的排最后）；全部过期返回空数组 */
function filterRecentItems(items, maxAgeDays = TOPIC_RECENCY_DAYS) {
  const rows = (items ?? []).map((it, i) => ({ it, i, age: itemAgeDays(it?.date) }))
  const fresh = rows.filter((r) => r.age === null || r.age <= maxAgeDays)
  fresh.sort((a, b) => (a.age ?? maxAgeDays + 1) - (b.age ?? maxAgeDays + 1) || a.i - b.i)
  return fresh.map((r) => r.it)
}

/* ------------------------------------------------------------------ *
 * 联网检索：provider 链
 * ------------------------------------------------------------------ */
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

/** 必应中国公开结果页（零密钥）。只做标题/链接/摘要提取，不执行页面脚本。 */
async function searchBing(query, count = 8) {
  const url = `https://cn.bing.com/search?q=${encodeURIComponent(query)}&count=${Math.max(count, 10)}&setlang=zh-CN&cc=CN&ensearch=0`
  const res = await fetchWithTimeout(
    url,
    { headers: { 'User-Agent': UA, 'Accept-Language': 'zh-CN,zh;q=0.9', Accept: 'text/html,application/xhtml+xml' } },
    12000,
  )
  if (!res.ok) throw new Error(`必应检索返回 ${res.status}`)
  const html = await res.text()
  const blocks = html.split('<li class="b_algo"').slice(1)
  const items = []
  const seen = new Set()
  for (const block of blocks) {
    const seg = block.slice(0, 14000)
    const h2 = seg.match(/<h2[^>]*>[\s\S]*?<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/)
    if (!h2) continue
    const href = decodeBingUrl(cleanText(h2[1]))
    if (!/^https?:\/\//.test(href) || seen.has(href)) continue
    const title = cleanText(h2[2])
    if (!title || title.length < 4) continue
    const p = seg.match(/<p[^>]*class="[^"]*b_lineclamp[^"]*"[^>]*>([\s\S]*?)<\/p>/) || seg.match(/<p[^>]*>([\s\S]*?)<\/p>/)
    const rawSnippet = p ? cleanText(p[1]) : ''
    const dm = rawSnippet.match(/^(\d+\s*(?:分钟|小时|天)前|\d{4}年\d{1,2}月\d{1,2}日)\s*·?\s*/)
    const date = dm ? dm[1].replace(/\s+/g, ' ') : undefined
    const snippet = rawSnippet
      .replace(/^(\d+\s*(?:分钟|小时|天)前|\d{4}年\d{1,2}月\d{1,2}日)\s*·?\s*/, '')
      .replace(/阅读更多$/, '')
      .trim()
    seen.add(href)
    items.push({ title, url: href, snippet: truncate(snippet, 160), date, site: siteOf(href) })
    if (items.length >= count) break
  }
  if (items.length === 0) throw new Error('必应检索未解析到结果（页面结构可能变化）')
  return items
}

async function searchTavily(query, count = 8) {
  const res = await fetchWithTimeout(
    'https://api.tavily.com/search',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: env.TAVILY_API_KEY,
        query,
        max_results: Math.min(count, 10),
        search_depth: 'basic',
        topic: 'general',
      }),
    },
    15000,
  )
  if (!res.ok) throw new Error(`Tavily 返回 ${res.status}`)
  const data = await res.json()
  return (data.results ?? []).slice(0, count).map((r) => ({
    title: cleanText(r.title),
    url: r.url,
    snippet: truncate(cleanText(r.content), 160),
    date: r.published_date ? String(r.published_date).slice(0, 10) : undefined,
    site: siteOf(r.url),
  }))
}

async function searchBocha(query, count = 8) {
  const res = await fetchWithTimeout(
    env.BOCHA_BASE_URL,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.BOCHA_API_KEY}` },
      body: JSON.stringify({ query, summary: true, count: Math.min(count, 10), freshness: 'oneMonth' }),
    },
    15000,
  )
  if (!res.ok) throw new Error(`博查返回 ${res.status}`)
  const data = await res.json()
  const list = data?.data?.webPages?.value ?? data?.webPages?.value ?? []
  return list.slice(0, count).map((r) => ({
    title: cleanText(r.name ?? r.title),
    url: r.url,
    snippet: truncate(cleanText(r.snippet ?? r.summary), 160),
    date: r.datePublished ? String(r.datePublished).slice(0, 10) : undefined,
    site: siteOf(r.url),
  }))
}

/* ------------------------------------------------------------------ *
 * 免密钥兜底源：360 搜索 / 百度移动（易触发访问验证，仅作必应失准时的补充）
 * ------------------------------------------------------------------ */
const MOBILE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'

function hostOf(url) {
  try {
    return new URL(url).hostname.toLowerCase()
  } catch {
    return ''
  }
}

function jsonUnescape(s) {
  try {
    return JSON.parse(`"${s}"`)
  } catch {
    return String(s ?? '')
  }
}

async function searchSo(query, count = 8) {
  const res = await fetchWithTimeout(
    `https://www.so.com/s?q=${encodeURIComponent(query)}`,
    { headers: { 'User-Agent': UA, 'Accept-Language': 'zh-CN,zh;q=0.9', Accept: 'text/html,application/xhtml+xml' } },
    12000,
  )
  if (!res.ok) throw new Error(`360 搜索返回 ${res.status}`)
  const html = await res.text()
  const mainAt = html.indexOf('<div id="main"')
  if (mainAt < 0) throw new Error('360 搜索触发访问验证')
  const chunks = html.slice(mainAt).split(/(?=<h3[\s>])/).slice(1)
  const items = []
  const seen = new Set()
  for (const c of chunks) {
    if (items.length >= count) break
    const seg = c.slice(0, 9000)
    const h3 = seg.match(/<h3[^>]*>([\s\S]*?)<\/h3>/)
    if (!h3) continue
    const title = cleanText(h3[1]).replace(/\s*优\s*$/, '').trim()
    if (title.length < 6 || /360文库|360图片|短视频大全|进一步探索|其他人还搜了|ai\.so\.com/.test(title)) continue
    const reals = [...seg.matchAll(/data-mdurl="([^"]+)"/g)]
      .map((m) => m[1].replace(/&amp;/g, '&'))
      .filter((u) => /^https?:\/\//.test(u) && !/(^|\.)(so\.com|360\.cn|360kan\.com|qhimg\.com|qhmsg\.com)$/i.test(hostOf(u)))
    const real = reals[0]
    if (!real || seen.has(real)) continue
    const full = cleanText(seg.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' '))
    const dm = full.match(/(\d{4}年\d{1,2}月\d{1,2}日|\d+\s*(?:天|小时|分钟)前)/)
    const snippet = truncate(full.replace(title, '').replace(/^\S{0,16}/, '').trim(), 140)
    seen.add(real)
    items.push({ title: truncate(title, 60), url: real, snippet, date: dm ? dm[1].replace(/\s+/g, ' ') : undefined, site: siteOf(real) })
  }
  if (!items.length) throw new Error('360 搜索未解析到结果')
  return items
}

async function searchBaidu(query, count = 8) {
  const res = await fetchWithTimeout(
    `https://m.baidu.com/s?wd=${encodeURIComponent(query)}`,
    { headers: { 'User-Agent': MOBILE_UA, 'Accept-Language': 'zh-CN,zh;q=0.9', Accept: 'text/html,application/xhtml+xml' } },
    12000,
  )
  if (!res.ok) throw new Error(`百度返回 ${res.status}`)
  const html = await res.text()
  if (/百度安全验证/.test(html.slice(0, 5000))) throw new Error('百度触发安全验证')
  // 移动百度页面内嵌引文 JSON（"abstract","title","url"），直接提取真实来源
  const re = /"abstract":"((?:[^"\\]|\\.)*)","title":"((?:[^"\\]|\\.)*)","url":"((?:[^"\\]|\\.)*)"/g
  const items = []
  const seen = new Set()
  let m
  while ((m = re.exec(html)) && items.length < count) {
    const snippet = truncate(cleanText(jsonUnescape(m[1])), 150)
    const title = cleanText(jsonUnescape(m[2])).replace(/_百度文库$/, '')
    const url = jsonUnescape(m[3]).replace(/&amp;/g, '&')
    const host = hostOf(url)
    if (!host || /(^|\.)baidu\.com$/i.test(host) || seen.has(url)) continue
    if (title.length < 6 || snippet.length < 8) continue
    seen.add(url)
    items.push({ title: truncate(title, 60), url, snippet, site: siteOf(url) })
  }
  if (!items.length) throw new Error('百度未返回可用引文结果')
  return items
}

/**
 * 头条搜索（免密钥兜底源）：结果页内嵌 JSON 含经验类内容（牛客/知乎/头条号/招聘与教育站文章），
 * 必应中国把检索词泛化成门户首页时作为第二顺位来源，保障小红书/经验向选题能拿到真实经验资料。
 */
async function searchToutiao(query, count = 8) {
  const res = await fetchWithTimeout(
    `https://so.toutiao.com/search?keyword=${encodeURIComponent(query)}`,
    { headers: { 'User-Agent': MOBILE_UA, 'Accept-Language': 'zh-CN,zh;q=0.9', Accept: 'text/html,application/xhtml+xml' } },
    12000,
  )
  if (!res.ok) throw new Error(`头条搜索返回 ${res.status}`)
  const html = await res.text()
  const items = []
  const seen = new Set()
  const reEm = /"emphasized":\{"title":"((?:[^"\\]|\\.)*)","summary":"((?:[^"\\]|\\.)*)"/g
  let m
  while ((m = reEm.exec(html)) && items.length < count) {
    const title = cleanText(jsonUnescape(m[1]))
    const snippet = truncate(cleanText(jsonUnescape(m[2])), 150)
    if (title.length < 6) continue
    const before = html.slice(Math.max(0, m.index - 14000), m.index)
    const um = [...before.matchAll(/"url":"(https:[^"]+)"/g)].pop()
    const tm = [...before.matchAll(/"time_factor_string":"([^"]*)"/g)].pop()
    if (!um) continue
    let url = jsonUnescape(um[1]).replace(/\\\//g, '/')
    try {
      if (/article\.zlink\.toutiao\.com/.test(url)) {
        const h5 = new URL(url).searchParams.get('h5_url')
        if (h5) url = decodeURIComponent(h5)
      }
    } catch {
      /* 保留原链接 */
    }
    if (!/^https?:\/\//.test(url) || seen.has(url)) continue
    if (/(^|\.)toutiao\.com$/i.test(hostOf(url))) continue
    if (/(byteimg|pstatp|toutiaoimg|toutiaostatic|bytegoofy)\.com$/i.test(hostOf(url))) continue
    seen.add(url)
    const dm = tm ? jsonUnescape(tm[1]).match(/(\d{4})[/-](\d{1,2})[/-](\d{1,2})/) : null
    const date = dm ? `${dm[1]}-${String(dm[2]).padStart(2, '0')}-${String(dm[3]).padStart(2, '0')}` : undefined
    items.push({ title: truncate(title, 60), url, snippet, date, site: siteOf(url) })
  }
  if (!items.length) throw new Error('头条搜索未解析到结果')
  return items
}

/* ------------------------------------------------------------------ *
 * 相关度校验：过滤“答非所问”的泛化结果（如搜银行面试只返回银行门户首页）
 * ------------------------------------------------------------------ */
function cjkBigrams(text) {
  const out = new Set()
  ;(String(text).toLowerCase().match(/[\u4e00-\u9fff]+/g) ?? []).forEach((run) => {
    for (let i = 0; i < run.length - 1; i += 1) out.add(run.slice(i, i + 2))
  })
  return Array.from(out)
}

function termMatched(term, lowText) {
  if (/^[a-z][a-z0-9+.]*$/i.test(term)) {
    const esc = term.toLowerCase().replace(/[.+*?^${}()|[\]\\]/g, '\\$&')
    return new RegExp(`(^|[^a-z])${esc}([^a-z]|$)`).test(lowText)
  }
  const bg = cjkBigrams(term)
  if (bg.length === 0) return lowText.includes(term.toLowerCase())
  let hit = 0
  bg.forEach((g) => {
    if (lowText.includes(g)) hit += 1
  })
  return hit / bg.length >= 0.5
}

/** 检索结果与检索词的相关度（0-1）：按空格拆分检索词，每个词的主要二元组须在标题/摘要中命中 */
function queryRelevance(query, text) {
  const terms = String(query ?? '')
    .replace(/20\d{2}\s*年?/g, ' ')
    .split(/[\s,，、|/]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !/^(最新|今年|当前|如何|怎么|怎样|什么|哪些|多少|吗|呢|的|和|与|及|或)$/.test(t))
  if (terms.length === 0) return 1
  const low = String(text ?? '').toLowerCase()
  return terms.filter((t) => termMatched(t, low)).length / terms.length
}

function providerChain() {
  const all = [
    { id: 'tavily', label: 'Tavily（API Key）', ready: Boolean(env.TAVILY_API_KEY), fn: searchTavily },
    { id: 'bocha', label: '博查（API Key）', ready: Boolean(env.BOCHA_API_KEY), fn: searchBocha },
    { id: 'bing', label: '必应中国（免密钥）', ready: true, fn: searchBing },
    { id: 'toutiao', label: '头条搜索（免密钥）', ready: true, fn: searchToutiao },
    { id: 'so360', label: '360 搜索（免密钥）', ready: true, fn: searchSo },
    { id: 'baidu', label: '百度移动（免密钥）', ready: true, fn: searchBaidu },
  ]
  const forced = env.SEARCH_PROVIDER
  if (forced) {
    const only = all.filter((p) => p.id === forced)
    return only.length ? only : all
  }
  return all.filter((p) => p.ready)
}

/**
 * 执行一次联网检索：按 provider 链降级，并做相关度校验。
 * 优先返回"相关"结果；若某源只返回泛化结果（如银行门户首页），继续尝试下一源；
 * 所有源都不相关时返回 best-effort 并标记 degraded=true（不假装成功）。
 */
async function searchWeb(query, count = 8) {
  const chain = providerChain()
  const errors = []
  let fallback = null
  for (const p of chain) {
    try {
      const raw = await p.fn(query, Math.max(count, 10))
      if (!raw.length) {
        errors.push(`${p.label}：无结果`)
        continue
      }
      const relevant = raw.filter((it) => queryRelevance(query, `${it.title} ${it.snippet ?? ''}`) >= 0.5)
      if (relevant.length > 0) {
        const rest = raw.filter((it) => !relevant.includes(it))
        return { provider: p.id, providerLabel: p.label, items: [...relevant, ...rest].slice(0, count), relevant: relevant.length, degraded: false }
      }
      if (!fallback) fallback = { provider: p.id, providerLabel: p.label, items: raw.slice(0, count), relevant: 0, degraded: true }
      errors.push(`${p.label}：结果与检索词不相关，已跳过`)
    } catch (err) {
      errors.push(`${p.label}：${err?.name === 'AbortError' ? '超时' : err.message}`)
    }
  }
  if (fallback) return fallback
  throw new EngineError(`联网检索失败（${errors.join('；') || '未配置可用搜索源'}）`, 502)
}

async function runPool(tasks, limit = 3) {
  const results = new Array(tasks.length)
  let cursor = 0
  const workers = Array.from({ length: Math.min(limit, tasks.length) }, async () => {
    while (cursor < tasks.length) {
      const i = cursor
      cursor += 1
      try {
        results[i] = { ok: true, value: await tasks[i]() }
      } catch (err) {
        results[i] = { ok: false, error: err?.message ?? String(err) }
      }
    }
  })
  await Promise.all(workers)
  return results
}

/* ------------------------------------------------------------------ *
 * 选题规则引擎：板块定义 + 关键词 + 标题钩子
 * queries：按"必应/通用搜索真实可命中"的原则拟定的检索式；带空格拆词，
 * 便于相关度校验（见 queryRelevance）过滤答非所问的泛化结果。
 * ------------------------------------------------------------------ */
const CATEGORY_DEFS = [
  {
    key: '考证规划',
    pref: 'wechat',
    fallbackKw: '银行从业',
    queries: () => ['银行从业资格考试', '基金从业资格考试报名时间', '证券从业资格考试报名时间'],
    hook: (kw) => `银行人考证｜${kw}要点`,
    takeaway: '考证节奏要跟着岗位走：先确认所在条线的准入类证书，再安排报名与备考，不要一次铺开多门考试。',
  },
  {
    key: '校招求职',
    pref: 'xhs',
    fallbackKw: '银行校招',
    queries: () => ['银行校园招聘', '银行招聘'],
    hook: (kw) => `校招速看｜${kw}`,
    takeaway: '校招信息以各银行官方招聘公告为准：报名截止时间是硬门槛，再按岗位要求准备笔试与面试。',
  },
  {
    key: '职业发展',
    pref: 'wechat',
    fallbackKw: '转岗晋升',
    queries: () => ['银行晋升', '银行柜员'],
    hook: (kw) => `银行人成长｜${kw}`,
    takeaway: '职业发展不是一次选择，而是「岗位结果 + 可验证业绩 + 对应证书」三条线同时积累。',
  },
  {
    key: '银行面试',
    pref: 'xhs',
    fallbackKw: '银行面试',
    queries: () => ['银行面试 常见问题', '银行 校招 面试 经验'],
    hook: (kw) => `面试必存｜${kw}`,
    takeaway: '面试准备的核心是把经历讲成「情境—行动—结果」，每个问题都落到一件你真实做过的事。',
  },
  {
    key: '岗位认知',
    pref: 'xhs',
    fallbackKw: '银行岗位',
    queries: () => ['银行客户经理 工作内容', '银行客户经理'],
    hook: (kw) => `岗位揭秘｜${kw}`,
    takeaway: '理解一个岗位看三件事：日常考核什么、需要哪些证书、三年后往哪里走。',
  },
  {
    key: '学习方法',
    pref: 'xhs',
    fallbackKw: '在职备考',
    queries: () => ['银行从业 备考 经验', '基金从业 备考 计划 在职'],
    hook: (kw) => `备考干货｜${kw}`,
    takeaway: '在职备考拼的是稳定的小块时间：工作日固定 40 分钟，周末用整卷检验，完不成时减量而不是放弃。',
  },
  {
    key: '在职提升',
    pref: 'wechat',
    fallbackKw: '进阶证书',
    queries: () => ['中级经济师报名条件', 'AFP金融理财师报考条件', '反洗钱'],
    hook: (kw) => `在职提升｜${kw}`,
    takeaway: '进阶证书要先算清投入产出：费用、时间、岗位回报三项都明确后再启动。',
  },
]

/* ------------------------------------------------------------------ *
 * 选题方向（新需求：智能选题按方向分组，每个方向每日 3 条带来源选题）
 * key/label 必须与前端 src/lib/topicDirections.ts 完全一致。
 * ------------------------------------------------------------------ */
const TOPIC_DIRECTIONS = [
  {
    key: 'news',
    label: '银行资讯',
    desc: '监管新规、行业动态、银行公告',
    pref: 'wechat',
    fallbackKw: '银行资讯',
    queries: () => ['银行 最新消息 公告', '银行业 新规 监管', '央行 利率 调整 银行'],
    brief: '围绕监管政策、行业新规、银行公告/财报/利率费率调整等最新资讯，写清「发生了什么 + 对银行人或客户有什么影响 + 下一步怎么做」，不要写成宏观空话',
  },
  {
    key: 'daily',
    label: '银行人职场日常',
    desc: '柜员/客户经理/网点的真实工作日常',
    pref: 'wechat',
    fallbackKw: '银行职场日常',
    queries: () => ['银行柜员 日常工作', '银行客户经理 日常 工作', '银行网点 工作 真实经历'],
    brief: '聚焦银行一线真实日常：柜员、客户经理、大堂、网点里的工作场景、考核、客户沟通与情绪，接地气、有共鸣，不标题党',
  },
  {
    key: 'cert',
    label: '银行考证',
    desc: '银行从业/基金/证券/AFP/经济师等报名与备考',
    pref: 'wechat',
    fallbackKw: '银行考证',
    queries: () => ['银行从业资格考试 报名', '基金从业资格考试 报名时间', 'AFP金融理财师 报考条件'],
    brief: '围绕银行人相关证书（银行从业、基金从业、证券从业、AFP、中级经济师等）的报名时间、报考条件、考试变化与备考方法',
  },
  {
    key: 'growth',
    label: '银行职场提升',
    desc: '晋升、竞聘、转岗、能力提升与职业规划',
    pref: 'wechat',
    fallbackKw: '银行职场提升',
    queries: () => ['银行 晋升机制', '银行 晋升路径', '银行 晋升通道'],
    brief: '聚焦银行人的晋升、转岗、竞聘、述职、能力提升与职业路径规划，给可执行的方法与判断标准',
  },
  {
    key: 'campus',
    label: '银行校招求职',
    desc: '校招公告、网申、笔试与面试',
    pref: 'xhs',
    fallbackKw: '银行校招',
    queries: () => ['银行校园招聘', '银行 校招 2026'],
    brief: '面向校招大学生：银行校园招聘公告、报名条件与截止时间、网申、笔试面试准备与岗位选择',
  },
]

const KEYWORDS = [
  '银行业专业人员', '银行从业', '基金从业', '证券从业', '期货从业', 'AFP', 'CFP', 'CPA', '中级经济师', '经济师',
  '银行校招', '校园招聘', '秋季招聘', '春招', '秋招', '网申', '笔试', '面试', '体检', '签约', '实习', '暑期', '寒假',
  '柜员', '客户经理', '理财经理', '管培生', '金融科技', '合规', '反洗钱', '轮岗', '晋升', '竞聘', '证书', '报名', '考试', '准考证', '成绩', '招聘', '公告', '备考', '从业资格', '人民银行', '央行', '六大行', '国有大行', '银行招聘',
]

function extractKeywords(text) {
  const found = []
  KEYWORDS.forEach((kw) => {
    if (text.includes(kw) && !found.some((f) => f.includes(kw) || kw.includes(f))) found.push(kw)
  })
  return found
}

function cleanSearchTitle(title) {
  let t = cleanText(title)
  t = t.replace(/_百度百科$/, '').replace(/_bilibili$/, '').replace(/_知乎$/, '')
  t = t.replace(/(_[^_\s]{1,8}){1,4}\s*$/, '')
  t = t.replace(/\s*[-–—_|]\s*(中国|国家|百度|知乎|新浪|搜狐|网易|腾讯|东方|银行|官网|首页|招聘|教育|培训).*$/, '')
  t = t.replace(/\s*[-–—_|]\s*[^-–—_|]{1,14}$/, (m) => (/[0-9]/.test(m) ? m : ''))
  t = t.replace(/\s*(\.{2,}|…+)\s*$/, '')
  return t.replace(/^【[^】]{1,10}】\s*/, '').trim() || cleanText(title)
}

/** 小红书规则标题：取来源标题里最具体的短主语，加上板块钩子前缀，控制在 20 字内 */
function xhsRuleTitle(catDef, kw, cleaned) {
  const prefix = cleanText(catDef.hook('')).split('｜')[0] || catDef.key
  const segs = String(cleaned ?? '')
    .split(/[｜|：:，,。！!？?\-–—_\s/]+/)
    .map((s) => s.trim())
    .filter(Boolean)
  const cand =
    segs.find((s) => s.length >= 4 && s.length <= 14 && s !== kw && (/20\d{2}/.test(s) || s.includes(kw))) ||
    segs.find((s) => s.length >= 4 && s.length <= 14) ||
    ''
  if (!cand || cand === kw) return fitXhsTitle(catDef.hook(kw))
  return fitXhsTitle(`${prefix}｜${truncate(cand, 14)}`)
}

/* ------------------------------------------------------------------ *
 * 小红书联网选题：主要借鉴「小红书笔记 + 抖音短视频」
 *   - 检索词改成小红书/抖音爆款口吻（真实经历 / 避雷 / 上岸 / 备考打卡），不再用招聘站/公告式关键词
 *   - 候选排序向小红书 / 抖音 / 经验社区倾斜，银行官网、招聘站、百科等资料型来源降权
 *   - 抖音热榜（免登录公开接口）中与银行/财经/求职/考证相关的在榜话题直接作为候选
 * ------------------------------------------------------------------ */
const XHS_UGC_QUERIES = {
  考证规划: (year) => [`${year}银行从业备考经验`, '银行从业 备考经验分享', '基金从业备考经验'],
  校招求职: (year) => [`${year}银行秋招经验`, '银行秋招 经验分享', '银行校招 经验分享'],
  职业发展: () => ['银行 晋升经验', '银行柜员转岗 真实经历', '银行人 职业规划 经验'],
  银行面试: () => ['银行面试经验', '银行面试 避雷', '银行面试经验分享'],
  岗位认知: () => ['银行柜员日常', '银行客户经理日常', '银行柜员 真实'],
  学习方法: () => ['银行从业 在职备考', '银行从业 备考经验', '基金从业 刷题经验'],
  在职提升: () => ['中级经济师备考经验', 'AFP 备考经验', '银行人 证书提升 经验'],
}

/** 板块 → 小红书/抖音爆款结构（借鉴点写进规则 reasons 与 LLM 提示词） */
const XHS_HOOKS = {
  考证规划: '备考打卡 + 一次过清单',
  校招求职: '上岸经验 + 时间线',
  职业发展: '真实经历 + 转岗避坑',
  银行面试: '亲测真题 + 避雷回答',
  岗位认知: '真实日常 + 劝退/真香对比',
  学习方法: '在职备考 + 计划表',
  在职提升: '投入产出账 + 亲测',
}

/**
 * 小红书平台来源偏好打分（纯函数）：
 * 抖音热榜 > 小红书/抖音站内内容 > 经验社区（知乎/B站/头条号/搜狐/简书/豆瓣） > 一般站点
 * > 银行官网/政府/协会 > 招聘站/企业查询/百科。
 */
function xhsSourceRank(url, site) {
  const s = String(site ?? '')
  let host = ''
  try {
    host = new URL(url).hostname.toLowerCase()
  } catch {
    host = ''
  }
  if (s === '抖音热榜') return 9
  if (/xiaohongshu\.com|xhslink\.com|douyin\.com|iesdouyin\.com/.test(host)) return 8
  if (/zhihu\.com|bilibili\.com|nowcoder\.com|toutiao\.com|toutiaoimg|sohu\.com|163\.com|jianshu\.com|douban\.com|mp\.weixin\.qq\.com/.test(host)) return 4
  if (/aiqicha\.baidu\.com|jobui\.com|zhaopin\.com|51job\.com|liepin\.com|offcn\.com|huatu\.com|gaodun\.com|yinhangzhaopin\.com|baike\.baidu\.com/.test(host)) return -4
  if (/icbc\.com\.cn|abchina\.com|boc\.cn|ccb\.com|bankcomm\.com|psbc\.com|cmbchina\.com|spdb\.com\.cn|cib\.com\.cn|cgbchina\.com\.cn|citicbank\.com|cebbank\.com|cmbc\.com\.cn|hxb\.com\.cn|pingan\.com|gov\.cn|china-cba\.net|amac\.org\.cn|sac\.net\.cn/.test(host)) return -3
  return 0
}

/* ---------- 抖音热榜（公开接口，免登录；失败静默跳过，不阻断选题） ---------- */
const DOUYIN_HOT_URL =
  'https://www.douyin.com/aweme/v1/web/hot/search/list/?device_platform=webapp&aid=6383&channel=channel_pc_web&pc_client_type=1&version_code=190500&version_name=19.5.0&cookie_enabled=true&platform=PC&detail_list=1'
const DOUYIN_HOT_RELEVANT = [
  { re: /校招|秋招|春招|社招|招聘|求职|面试|笔试|应届|上岸|考公|考编|考研/, cat: '校招求职' },
  { re: /考证|证书|资格证|经济师|会计|CPA|CFA|AFP|法考|教资/, cat: '考证规划' },
  { re: /银行|存款|利率|贷款|理财|基金|证券|保险|信用卡|房贷/, cat: '岗位认知' },
  { re: /职场|打工人|上班族|就业|跳槽|涨薪|晋升|辞职|裸辞/, cat: '职业发展' },
]

function matchDouyinCategory(word) {
  const w = String(word ?? '')
  for (const r of DOUYIN_HOT_RELEVANT) if (r.re.test(w)) return r.cat
  return ''
}

/** 从抖音热榜词条中筛出与银行/财经/求职/考证相关的在榜话题（纯函数，便于自检） */
function filterDouyinHotWords(words) {
  const out = []
  ;(Array.isArray(words) ? words : []).forEach((it) => {
    const w = String(typeof it === 'string' ? it : it?.word ?? '').trim()
    if (!w) return
    const cat = matchDouyinCategory(w)
    if (cat) out.push({ word: w, category: cat, hot: Number(it?.hot_value) || 0, videoCount: Number(it?.video_count) || 0 })
  })
  return out
}

const douyinHotCache = { at: 0, words: [] }

async function fetchDouyinHotCandidates() {
  if (Date.now() - douyinHotCache.at < 10 * 60 * 1000) return douyinHotCache.words
  try {
    const res = await fetchWithTimeout(
      DOUYIN_HOT_URL,
      { headers: { 'User-Agent': UA, Referer: 'https://www.douyin.com/', Accept: 'application/json' } },
      8000,
    )
    if (!res.ok) throw new Error(`抖音热榜返回 ${res.status}`)
    const data = await res.json()
    const raw = [...(data?.data?.word_list ?? []), ...(data?.data?.trending_list ?? [])]
    const today = new Date().toISOString().slice(0, 10)
    const candidates = filterDouyinHotWords(raw).map((h) => ({
      title: h.word,
      url: `https://www.douyin.com/search/${encodeURIComponent(h.word)}`,
      snippet: truncate(`抖音热榜在榜话题「${h.word}」，可借鉴到小红书同题内容：用小红书笔记口吻拆解「这和银行人/求职者有什么关系」`, 150),
      date: today,
      site: '抖音热榜',
      category: h.category,
    }))
    douyinHotCache.words = candidates
    douyinHotCache.at = Date.now()
    return candidates
  } catch {
    douyinHotCache.words = []
    douyinHotCache.at = Date.now()
    return []
  }
}

/** 门户首页 / 泛化百科词条：信息量低，不作为选题依据（除非没有其它可用来源） */
function isGenericPage(it) {
  try {
    const u = new URL(it.url)
    if (u.pathname === '/' || u.pathname === '') return true
    if (/baike\.baidu\.com$/.test(u.hostname) && /百度百科/.test(it.title ?? '')) return true
  } catch {
    return true
  }
  return false
}

function pickBestItem(items, platform = '') {
  const seen = new Set()
  let best = null
  let bestScore = -Infinity
  ;(items ?? []).forEach((it) => {
    if (!it || !it.url || seen.has(it.url)) return
    seen.add(it.url)
    const generic = isGenericPage(it)
    if (generic && (items ?? []).some((x) => x && x.url && !isGenericPage(x) && x.url !== it.url)) return
    let score = 0
    try {
      const u = new URL(it.url)
      if (u.pathname === '/' || u.pathname === '') score -= 2
    } catch {
      score -= 3
    }
    if (platform === 'xhs') score += xhsSourceRank(it.url, it.site)
    const kwCount = extractKeywords(`${it.title} ${it.snippet ?? ''}`).length
    score += Math.min(kwCount, 4) * 2
    if (isAuthoritative(it.url)) score += 3
    const tlen = (it.title ?? '').length
    if (tlen >= 10 && tlen <= 42) score += 1
    if (/baike\.baidu\.com|bilibili\.com|zhuanlan\.zhihu\.com|zhihu\.com\/question|jianshu\.com|wenku\.baidu/.test(it.url)) score -= 1
    if (generic) score -= 4
    score += freshnessBonus(it.date)
    // 来源标注了年份且明显过时（早于去年）→ 不适合作为"最新信息"选题依据
    const ym = String(it.date ?? '').match(/(\d{4})/)
    if (ym && Number(ym[1]) < new Date().getFullYear() - 1) score -= 2
    if (score > bestScore) {
      bestScore = score
      best = it
    }
  })
  return best
}

function fitXhsTitle(raw) {
  const t = cleanText(raw).replace(/\s+/g, '')
  // 小红书标题硬上限 20 字（含标点，emoji 不计入保守处理）
  const chars = Array.from(t)
  return chars.length <= 20 ? t : chars.slice(0, 20).join('')
}

function pickCategories(platform, dateStr) {
  const y = Number((dateStr || todayStr()).slice(0, 4)) || new Date().getFullYear()
  const dayIndex = Math.floor(new Date(`${dateStr || todayStr()}T00:00:00`).getTime() / 86400000) || 0
  const wechatPref = CATEGORY_DEFS.filter((c) => c.pref === 'wechat')
  const xhsPref = CATEGORY_DEFS.filter((c) => c.pref === 'xhs')
  const i = Math.abs(dayIndex) % 6
  const order =
    platform === 'xhs'
      ? [xhsPref[i % 4], xhsPref[(i + 1) % 4], wechatPref[i % 3]]
      : [wechatPref[i % 3], xhsPref[i % 4], wechatPref[(i + 1) % 3]]
  // 去重（保留顺序）
  return order.filter((c, idx) => order.findIndex((x) => x.key === c.key) === idx).map((c) => ({ def: c, year: y }))
}

function buildRuleTopic(catDef, items, platform, year) {
  const isXhs = platform === 'xhs'
  const best = pickBestItem(items, platform)
  if (!best) return null
  const kws = extractKeywords(`${best.title} ${best.snippet ?? ''}`)
  const kw = kws[0] ?? catDef.fallbackKw
  const cleaned = cleanSearchTitle(best.title)
  let title
  if (isXhs) {
    title = xhsRuleTitle(catDef, kw, cleaned)
  } else {
    title = cleaned.length >= 10 && cleaned.length <= 40 ? truncate(cleaned, 40) : `${catDef.key}观察：${kw}最新信息与行动清单`
    title = truncate(title, 64)
  }
  const snippet = truncate(best.snippet || best.title, 72)
  const hook = XHS_HOOKS[catDef.key] || '真实经历 + 干货清单'
  const sourceTag = best.site === '抖音热榜' ? '抖音热榜' : best.site
  const score = Math.min(
    96,
    80 +
      (isAuthoritative(best.url) ? 6 : 2) +
      freshnessBonus(best.date) +
      (isXhs ? Math.max(0, Math.min(6, xhsSourceRank(best.url, best.site))) : 0),
  )
  const other = isXhs ? 'wechat' : 'xhs'
  return {
    title,
    angle: isXhs
      ? `${catDef.key}方向｜借鉴${sourceTag}：${truncate(best.snippet || best.title, 44)}`
      : `${catDef.key}方向｜结合${best.site}公开信息：${truncate(best.snippet || best.title, 44)}`,
    category: catDef.key,
    platformFit: [platform, other],
    score,
    reasons: isXhs
      ? [
          truncate(`借鉴来源：${sourceTag}${best.date ? ` · ${best.date}` : ''}`, 60),
          truncate(`小红书/抖音借鉴点：${hook}`, 60),
          truncate(`要点：${snippet}`, 60),
        ]
      : [
          truncate(`联网命中：${best.site}${best.date ? ` · ${best.date}` : ''}`, 60),
          truncate(`要点：${snippet}`, 60),
          '来源可溯源：已附原文链接，采纳后可进入事实核查',
        ],
    sourceLabel: isXhs ? `借鉴来源 · ${sourceTag}` : `联网检索 · ${best.site}`,
    sourceUrl: best.url,
    basisTitle: truncate(best.title, 60),
    snippet,
    engine: 'rule',
    year,
  }
}

/* ------------------------------------------------------------------ *
 * 大模型（OpenAI 兼容 Chat Completions）
 * ------------------------------------------------------------------ */
function parseJsonLoose(text) {
  let t = String(text ?? '').trim()
  t = t.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim()
  try {
    return JSON.parse(t)
  } catch {
    const start = t.indexOf('{')
    const end = t.lastIndexOf('}')
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(t.slice(start, end + 1))
      } catch {
        /* fallthrough */
      }
    }
    throw new Error('大模型返回内容不是合法 JSON')
  }
}

/** 调用大模型并解析为 JSON；遇到不支持 response_format 的服务自动去掉重试 */
async function llmJson(system, user, opts = {}) {
  const base = env.LLM_BASE_URL
  const url = /\/chat\/completions$/.test(base) ? base : `${base}/chat/completions`
  const body = {
    model: env.LLM_MODEL,
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: user },
    ],
    temperature: opts.temperature ?? 0.5,
    max_tokens: opts.maxTokens ?? 4096,
  }
  const call = async (withFormat, budget = body.max_tokens) => {
    const payload = withFormat
      ? { ...body, max_tokens: budget, response_format: { type: 'json_object' } }
      : { ...body, max_tokens: budget }
    const res = await fetchWithTimeout(
      url,
      { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.LLM_API_KEY}` }, body: JSON.stringify(payload) },
      90000,
    )
    const text = await res.text()
    if (!res.ok) {
      const err = new Error(`大模型接口返回 ${res.status}：${truncate(text, 160)}`)
      err.status = res.status
      err.body = text
      throw err
    }
    let data
    try {
      data = JSON.parse(text)
    } catch {
      throw new Error('大模型接口返回非 JSON')
    }
    const choice = data?.choices?.[0]
    const content = choice?.message?.content
    if (!content) {
      // 推理型模型（如 DeepSeek V4）先花预算在 reasoning_content 上：预算不足时 content 为空且 finish_reason=length
      const err = new Error(choice?.finish_reason === 'length' ? '大模型推理预算耗尽，未产出正文' : '大模型未返回内容')
      err.reasoningTruncated = choice?.finish_reason === 'length'
      throw err
    }
    return content
  }
  let content
  try {
    content = await call(true)
  } catch (err) {
    if (err.status === 400 || err.status === 422) {
      content = await call(false)
    } else if (err.reasoningTruncated && body.max_tokens < 8192) {
      // 推理预算不足 → 放宽预算重试一次（最多 8192）
      content = await call(true, Math.min(8192, body.max_tokens * 2))
    } else {
      throw err
    }
  }
  return parseJsonLoose(content)
}

/* ------------------------------------------------------------------ *
 * 合规红线（生成后自检）：硬红线整篇丢弃；广告法提示词仅 warning
 * ------------------------------------------------------------------ */
/**
 * 硬红线：金融承诺 / 导流 / 绝对化承诺类，命中即整篇丢弃（不返回稿件）。
 * 与 5173 `src/lib/llmWriter.ts` 的 HARD_BANNED_WORDS 对齐。
 */
const HARD_BANNED_WORDS = [
  '保本', '保息', '稳赚', '零风险', '高收益', '无风险', '100%',
  '加微信', '私信领资料', '扫码加群', '免费领取', '包过', '保过', '内部渠道', '保底', '稳过', '必过', '躺赚', '暴富',
]
/**
 * 广告法极限词 / 提示词：自由行文常见（如「第一步」「唯一渠道」），
 * 命中不丢弃文章，只回传 warning 提示人工按合规预检调整。
 */
const SOFT_AD_WORDS = [
  '第一', '顶级', '绝对', '唯一', '最佳', '最强', '最低价', '最便宜', '史上最', '国家级', '官方指定', '速成', '限时免费', '点击领取', '扫码',
]

/**
 * 扫描归一化：NFKC 折叠全角/半角变体（如「１００％」→「100%」），剔除零宽字符与空白，
 * 避免模型用全角写法绕过红线自检。
 */
function normalizeScanText(text) {
  return String(text ?? '')
    .normalize('NFKC')
    .replace(/[\u200b-\u200f\ufeff]/g, '')
    .replace(/\s+/g, '')
}

function scanWords(text, words) {
  const normalized = normalizeScanText(text)
  const hits = []
  words.forEach((w) => {
    const needle = normalizeScanText(w)
    if (needle && normalized.includes(needle) && !hits.includes(w)) hits.push(w)
  })
  return hits
}

/** 硬红线命中（命中即整篇丢弃） */
function findHardBanned(text) {
  return scanWords(text, HARD_BANNED_WORDS)
}

/** 广告法提示词命中（仅 warning，不丢稿） */
function findSoftAdWords(text) {
  return scanWords(text, SOFT_AD_WORDS)
}

/** 兼容旧引用（小红书笔记拆解沿用原拦截口径）：硬红线 + 广告法提示词全量命中 */
function findBanned(text) {
  return [...findHardBanned(text), ...findSoftAdWords(text)]
}

/* ------------------------------------------------------------------ *
 * 选题生成（联网 → 3 条）
 * ------------------------------------------------------------------ */

/** 方向定义 → 规则引擎板块适配（让 buildRuleTopic / xhsRuleTitle 复用既有口径） */
function directionToCatDef(dirDef) {
  return {
    key: dirDef.label,
    pref: dirDef.pref,
    fallbackKw: dirDef.fallbackKw,
    queries: dirDef.queries,
    hook: (kw) => `${dirDef.label}｜${kw}`,
    takeaway: dirDef.brief,
  }
}

/**
 * 单方向选题生成（联网 → 3 条）：
 * - 3 条检索式全部来自该方向；结果按 queryRelevance + filterRecentItems 双重过滤；
 * - 规则稿按 pickBestItem 轮取，最多 3 条，均绑定真实 sourceUrl；
 * - 配置大模型后由 llmJson 改写（仅可引用给定候选 URL，校验与旧链路同口径）；
 * - 返回结构在 generateTopics 基础上多 `direction` 字段。
 */
async function generateDirectionTopics({ dirDef, platform = 'all', dateStr, focus = '', exclude }) {
  const started = Date.now()
  const plat = platform === 'wechat' || platform === 'xhs' ? platform : 'all'
  const n = 3
  const year = Number(String(dateStr ?? '').slice(0, 4)) || new Date().getFullYear()
  const excludeSet = exclude instanceof Set ? exclude : new Set((exclude ?? []).map((t) => String(t)))

  const queries = dirDef.queries(year).slice(0, 3).map((q) => (focus ? `${q} ${focus}` : q))
  const tasks = queries.map((q) => () => searchWeb(q, 8))
  const results = await runPool(tasks, 3)

  const items = []
  const providersUsed = new Set()
  const failures = []
  let degradedCount = 0
  results.forEach((r, i) => {
    const q = queries[i]
    if (!r.ok) {
      failures.push(r.error)
      return
    }
    providersUsed.add(r.value.provider)
    if (r.value.degraded) {
      degradedCount += 1
      failures.push(`「${q}」检索结果与检索词不相关（${r.value.providerLabel}），未采用`)
      return
    }
    const rel = r.value.items.filter((it) => queryRelevance(q, `${it.title} ${it.snippet ?? ''}`) >= 0.5 && !isGenericPage(it))
    if (!rel.length) {
      failures.push(`「${q}」没有可用的相关结果`)
      return
    }
    const recent = filterRecentItems(rel)
    if (!recent.length) {
      failures.push(`「${q}」相关结果均早于近 ${TOPIC_RECENCY_DAYS} 天，未采用`)
      return
    }
    recent.forEach((it) => {
      if (!items.some((x) => x.url === it.url)) items.push(it)
    })
  })

  if (items.length === 0) {
    throw new EngineError(
      `联网检索没有得到与「${dirDef.label}」相关的有效结果${failures.length ? `（${failures.slice(0, 3).join('；')}）` : ''}；建议在 .env.local 配置 TAVILY_API_KEY 或 BOCHA_API_KEY 提升检索稳定性`,
      502,
    )
  }

  const catDef = directionToCatDef(dirDef)
  const ruleTopics = []
  const usedUrls = new Set()
  while (ruleTopics.length < n) {
    const best = pickBestItem(items.filter((it) => !usedUrls.has(it.url)))
    if (!best) break
    usedUrls.add(best.url)
    const built = buildRuleTopic(catDef, [best], plat, year)
    if (!built) continue
    const topic = { ...built, category: dirDef.label, direction: dirDef.key }
    if (excludeSet.has(topic.title)) continue
    if (ruleTopics.some((x) => x.title === topic.title || x.sourceUrl === topic.sourceUrl)) continue
    ruleTopics.push(topic)
  }

  const candidates = items.slice(0, 16)
  const candidateUrls = new Set(candidates.map((c) => c.url))

  let engineUsed = 'rule'
  let model
  let topics = ruleTopics.slice(0, n)

  if (llmReady()) {
    try {
      const candText = candidates
        .map((c, i) => `${i + 1}. [${c.site}] ${c.title}${c.date ? `（${c.date}）` : ''}\n   URL: ${c.url}\n   摘要: ${truncate(c.snippet ?? '', 90)}`)
        .join('\n')
      const recencyCutoff = new Date(Date.now() - TOPIC_RECENCY_DAYS * 86400000).toISOString().slice(0, 10)
      const sys = [
        '你是「银行人考证与职业成长」内容团队的主编，服务读者为校招大学生与在职银行人。',
        `任务：只根据给定的联网检索候选资料，产出今日「${dirDef.label}」方向的 3 条选题。只输出 JSON，不要任何解释。`,
        '硬性要求：',
        `1) 3 条选题全部属于「${dirDef.label}」方向，角度互不重复、各有信息增量；`,
        '2) 每条必须绑定候选资料中的一个 sourceUrl（只能从候选中选，不得编造链接）；',
        '3) 严禁标题党、承诺性表述（保过/包过/稳赚/保本/高收益等）、课程或资料售卖、导流话术（加微信/私信领取等）；',
        '4) 标题必须具体、有信息增量，能体现「最新信息 + 对银行人的实际影响」；',
        `4.1) 时效优先：选题必须基于近期信息，候选资料标注日期早于 ${recencyCutoff}（近 ${TOPIC_RECENCY_DAYS} 天前）或明显过时的旧文不得选用；`,
        `5) 方向内容侧重：${dirDef.brief}；`,
        plat === 'xhs'
          ? '6) 本次面向小红书：title 不超过 20 个字，口语化、可带一个感叹或数字；'
          : '6) 面向公众号：title 14-30 字；',
        '7) 每条 reasons 给 3 条理由：来源与时效、为什么适合目标读者、平台适配；每条 ≤ 30 字。',
        `输出 JSON 格式：{"topics":[{"title":"","angle":"一句话切入角度≤50字","category":"${dirDef.label}","score":88,"reasons":["","",""],"platformFit":["wechat","xhs"],"sourceTitle":"","sourceUrl":""}]}`,
      ].join('\n')
      const usr = [
        `日期：${dateStr}；方向：${dirDef.label}；目标平台：${plat}；读者：校招大学生 + 在职银行人。`,
        `方向说明：${dirDef.brief}`,
        excludeSet.size ? `避免与下列已有选题重复：${Array.from(excludeSet).slice(0, 12).join('；')}` : '',
        `联网检索候选资料（${candidates[0]?.site ?? '公开网络'}等）：`,
        candText,
      ]
        .filter(Boolean)
        .join('\n')
      const out = await llmJson(sys, usr, { temperature: 0.45, maxTokens: 4096 })
      const raw = Array.isArray(out?.topics) ? out.topics : []
      const valid = []
      raw.forEach((t) => {
        if (!t || typeof t.title !== 'string' || typeof t.sourceUrl !== 'string') return
        if (!candidateUrls.has(t.sourceUrl)) return
        const title = plat === 'xhs' ? fitXhsTitle(t.title) : truncate(cleanText(t.title), 62)
        if (title.length < 6) return
        if (findBanned(`${title} ${t.angle ?? ''} ${(t.reasons ?? []).join(' ')}`).length > 0) return
        const src = candidates.find((c) => c.url === t.sourceUrl)
        if (!src) return
        // 近期性兜底：模型若仍选了标注为过期日期的候选，直接丢弃该条选题
        const srcAge = itemAgeDays(src.date)
        if (srcAge !== null && srcAge > TOPIC_RECENCY_DAYS) return
        const reasons = (Array.isArray(t.reasons) ? t.reasons : []).map((r) => truncate(String(r), 58)).filter(Boolean).slice(0, 3)
        while (reasons.length < 3) reasons.push('来源可溯源：已附原文链接，采纳后可进入事实核查')
        const other = plat === 'xhs' ? 'wechat' : 'xhs'
        valid.push({
          title,
          angle: truncate(cleanText(t.angle ?? ''), 80) || `结合${src.site}公开信息，拆解对银行人的实际影响`,
          category: dirDef.label,
          direction: dirDef.key,
          platformFit: plat === 'all' ? (valid.length >= 2 ? ['xhs', 'wechat'] : ['wechat', 'xhs']) : [plat, other],
          score: Math.min(96, Math.max(78, Number(t.score) || 86)),
          reasons,
          sourceLabel: `联网检索 · ${src.site}`,
          sourceUrl: src.url,
          basisTitle: truncate(src.title, 60),
          snippet: truncate(src.snippet || src.title, 72),
          engine: 'llm',
        })
      })
      if (valid.length >= 2) {
        const merged = valid.slice(0, n)
        for (const rt of ruleTopics) {
          if (merged.length >= n) break
          if (!merged.some((m) => m.title === rt.title)) merged.push({ ...rt, engine: 'rule' })
        }
        topics = merged.slice(0, n)
        engineUsed = 'llm'
        model = env.LLM_MODEL
      }
    } catch (err) {
      failures.push(`大模型选题失败：${err.message}`)
    }
  }

  return {
    ok: true,
    engine: engineUsed,
    model,
    provider: Array.from(providersUsed)[0] || 'bing',
    providersUsed: Array.from(providersUsed),
    queries,
    failures,
    tookMs: Date.now() - started,
    topics: topics.slice(0, n),
    degradedQueries: degradedCount,
    direction: dirDef.key,
  }
}

async function generateTopics({ platform = 'all', date, count = 3, focus = '', exclude = [], direction = '' }) {
  const started = Date.now()
  const plat = platform === 'wechat' || platform === 'xhs' ? platform : 'all'
  // 小红书选题借鉴「小红书笔记 + 抖音短视频」的经验帖/口播内容：经验类内容时效要求低于新闻，放宽到 180 天
  const recencyDays = plat === 'xhs' ? Math.max(TOPIC_RECENCY_DAYS, 180) : TOPIC_RECENCY_DAYS
  const dateStr = /^\d{4}-\d{2}-\d{2}$/.test(String(date ?? '')) ? date : todayStr()
  const n = Math.min(Math.max(Number(count) || 3, 1), 6)
  const excludeSet = new Set((exclude ?? []).map((t) => String(t)))

  if (direction) {
    const dirDef = TOPIC_DIRECTIONS.find((d) => d.key === direction)
    if (!dirDef) throw new EngineError(`未知的选题方向：${direction}`, 400)
    return generateDirectionTopics({ dirDef, platform: plat, date: dateStr, focus, exclude: excludeSet })
  }

  const cats = pickCategories(plat === 'all' ? 'wechat' : plat, dateStr)
  // 平台为 all 时：前两条公众号向 + 第三条小红书向（见 pickCategories）
  const plan = []
  const seed = Math.abs(Math.floor(new Date(`${dateStr}T00:00:00`).getTime() / 86400000)) || 0
  for (let i = 0; i < Math.max(n, 3); i += 1) {
    const c = cats[i % cats.length]
    if (!plan.some((p) => p.def.key === c.def.key)) plan.push(c)
  }
  const extraPref = plat === 'xhs' ? 'xhs' : 'wechat'
  const extras = CATEGORY_DEFS.filter((c) => c.pref === extraPref && !plan.some((p) => p.def.key === c.key))
  let extraCursor = 0
  while (plan.length < Math.max(n, 3) && extraCursor < extras.length) {
    plan.push({ def: extras[(seed + extraCursor) % extras.length], year: cats[0].year })
    extraCursor += 1
  }

  const queries = []
  plan.forEach(({ def, year }) => {
    // 小红书平台：检索词改为小红书/抖音爆款口吻（真实经历 / 避雷 / 上岸 / 备考打卡），不再用招聘站/公告式关键词
    const qs = plat === 'xhs' ? (XHS_UGC_QUERIES[def.key]?.(year) ?? def.queries(year)) : def.queries(year)
    qs.slice(0, 2).forEach((q) => queries.push({ category: def.key, query: focus ? `${q} ${focus}` : q }))
  })
  const tasks = queries.map(({ query }) => () => searchWeb(query, 8))
  const results = await runPool(tasks, 3)

  const perCategory = new Map()
  const providersUsed = new Set()
  const failures = []
  let degradedCount = 0
  results.forEach((r, i) => {
    const cat = queries[i].category
    const q = queries[i].query
    if (!r.ok) {
      failures.push(r.error)
      return
    }
    providersUsed.add(r.value.provider)
    if (r.value.degraded) {
      degradedCount += 1
      failures.push(`「${q}」检索结果与检索词不相关（${r.value.providerLabel}），未采用`)
      return
    }
    const rel = r.value.items.filter((it) => queryRelevance(q, `${it.title} ${it.snippet ?? ''}`) >= 0.5 && !isGenericPage(it))
    if (!rel.length) {
      failures.push(`「${q}」没有可用的相关结果`)
      return
    }
    // 近期性：只保留近 TOPIC_RECENCY_DAYS 天内（或未标注日期）的结果，明确过期的旧文一律不推荐
    const recent = filterRecentItems(rel, recencyDays)
    if (!recent.length) {
      failures.push(`「${q}」相关结果均早于近 ${recencyDays} 天，未采用`)
      return
    }
    const arr = perCategory.get(cat) ?? []
    recent.forEach((it) => {
      if (!arr.some((x) => x.url === it.url)) arr.push(it)
    })
    perCategory.set(cat, arr)
  })
  // 小红书平台：并入抖音热榜中与银行/财经/求职/考证相关的在榜话题（失败静默跳过，不影响联网结果）
  if (plat === 'xhs') {
    const hotCandidates = await fetchDouyinHotCandidates()
    hotCandidates.forEach((it) => {
      const arr = perCategory.get(it.category) ?? []
      if (!arr.some((x) => x.url === it.url)) arr.unshift(it)
      perCategory.set(it.category, arr)
    })
  }
  if (perCategory.size === 0) {
    throw new EngineError(
      `联网检索没有得到与选题相关的有效结果${failures.length ? `（${failures.slice(0, 3).join('；')}）` : ''}；建议在 .env.local 配置 TAVILY_API_KEY 或 BOCHA_API_KEY 提升检索稳定性`,
      502,
    )
  }

  const currentYear = cats[0].year
  const plannedPref = (def) => (plat === 'all' ? def.pref : plat)
  const ruleTopics = []
  const usedUrls = new Set()
  const pushTopic = (t) => {
    if (!t || excludeSet.has(t.title)) return false
    if (ruleTopics.some((x) => x.title === t.title || x.sourceUrl === t.sourceUrl)) return false
    ruleTopics.push(t)
    usedUrls.add(t.sourceUrl)
    return true
  }
  plan.forEach(({ def, year }) => {
    pushTopic(buildRuleTopic(def, (perCategory.get(def.key) ?? []).filter((it) => !usedUrls.has(it.url)), plannedPref(def), year))
  })
  // 某板块没有可用结果时：用其它已检索到相关结果的板块补齐（先补未覆盖板块，再补同板块的次优来源）
  if (ruleTopics.length < n) {
    const order = plat === 'xhs' ? [...CATEGORY_DEFS].sort((a, b) => Number(b.pref === 'xhs') - Number(a.pref === 'xhs')) : CATEGORY_DEFS
    for (const pass of [0, 1]) {
      for (const def of order) {
        if (ruleTopics.length >= n) break
        if (pass === 0 && ruleTopics.some((t) => t.category === def.key)) continue
        const items = (perCategory.get(def.key) ?? []).filter((it) => !usedUrls.has(it.url))
        if (!items.length) continue
        pushTopic(buildRuleTopic(def, items, plannedPref(def), currentYear))
      }
      if (ruleTopics.length >= n) break
    }
  }

  const candidates = []
  perCategory.forEach((arr) => arr.forEach((it) => candidates.push(it)))
  const uniqueCandidates = candidates.filter((it, i) => candidates.findIndex((x) => x.url === it.url) === i).slice(0, 16)
  const candidateUrls = new Set(uniqueCandidates.map((c) => c.url))

  let engineUsed = 'rule'
  let model
  let topics = ruleTopics.slice(0, n)

  if (llmReady()) {
    try {
      const candText = uniqueCandidates
        .map((c, i) => `${i + 1}. [${c.site}] ${c.title}${c.date ? `（${c.date}）` : ''}\n   URL: ${c.url}\n   摘要: ${truncate(c.snippet ?? '', 90)}`)
        .join('\n')
      const recencyCutoff = new Date(Date.now() - recencyDays * 86400000).toISOString().slice(0, 10)
      const sys = [
        '你是「银行人考证与职业成长」内容团队的主编，服务读者为校招大学生与在职银行人。',
        plat === 'xhs'
          ? '任务：只根据给定的联网检索候选资料（含小红书/抖音站内内容与抖音热榜），产出当日 3 条小红书选题。只输出 JSON，不要任何解释。'
          : '任务：只根据给定的联网检索候选资料，产出当日选题。只输出 JSON，不要任何解释。',
        '硬性要求：',
        '1) 3 条选题，角度互不重复，覆盖不同板块；',
        '2) 每条选题必须绑定候选资料中的一个 sourceUrl（只能从候选中选，不得编造链接）；',
        '3) 严禁标题党、承诺性表述（保过/包过/稳赚/保本/高收益等）、课程或资料售卖、导流话术（加微信/私信领取等）；',
        platform === 'xhs'
          ? '4) 选题主要借鉴「小红书笔记 + 抖音短视频」的爆款表达：优先选候选里标注 [小红书]/[抖音]/[抖音热榜] 的站内内容，其次是 [知乎]/[哔哩哔哩]/[搜狐] 等经验社区；银行官网/招聘站/百科等资料型候选要改写成小红书口吻的经验分享（例如「柜员真实日常」「面试被问…这样答」），不得照抄公告或百科标题；'
          : '4) 标题必须具体、有信息增量，能体现「最新信息 + 对银行人的实际影响」；',
        platform === 'xhs'
          ? '4.2) 标题借鉴小红书爆款笔记标题 + 抖音口播钩子：真实经历、避雷、上岸、亲测、数字清单、反常识、保姆级；口语化，不超过 20 个字，可带 1 个 emoji，不要写成新闻通稿；'
          : '',
        `4.1) 时效优先：选题必须基于近期信息，候选资料标注日期早于 ${recencyCutoff}（近 ${recencyDays} 天前）或明显过时的旧文不得选用；`,
        platform === 'xhs' ? '5) 本次面向小红书：title 不超过 20 个字，口语化、可带一个感叹或数字；' : '5) 面向公众号：title 14-30 字；',
        platform === 'xhs'
          ? '6) 每条 reasons 给 3 条理由：借鉴来源与时效、小红书/抖音借鉴点（借鉴了哪种爆款结构：真实经历/避雷/清单/上岸等）、为什么适合目标读者；每条 ≤ 30 字。'
          : '6) 每条 reasons 给 3 条理由：来源与时效、为什么适合目标读者、平台适配；每条 ≤ 30 字。',
        '输出 JSON 格式：{"topics":[{"title":"","angle":"一句话切入角度≤50字","category":"考证规划|校招求职|职业发展|银行面试|岗位认知|学习方法|在职提升","score":88,"reasons":["","",""],"platformFit":["wechat","xhs"],"sourceTitle":"","sourceUrl":""}]}',
      ]
        .filter(Boolean)
        .join('\n')
      const usr = [
        `日期：${dateStr}；目标平台：${plat}；读者：校招大学生 + 在职银行人。`,
        platform === 'xhs'
          ? '借鉴基准：小红书笔记 + 抖音短视频的爆款选题与表达（真实经历 / 避雷 / 上岸经验 / 备考打卡 / 干货清单）；候选中的 [抖音热榜] 为抖音在榜话题，[小红书]/[抖音] 为站内内容，优先采用。'
          : '',
        `需要覆盖的板块参考：${plan.map((p) => p.def.key).join('、')}。`,
        excludeSet.size ? `避免与下列已有选题重复：${Array.from(excludeSet).slice(0, 12).join('；')}` : '',
        `联网检索候选资料（${uniqueCandidates[0]?.site ?? '公开网络'}等）：`,
        candText,
      ]
        .filter(Boolean)
        .join('\n')
      const out = await llmJson(sys, usr, { temperature: 0.45, maxTokens: 4096 })
      const raw = Array.isArray(out?.topics) ? out.topics : []
      const valid = []
      raw.forEach((t) => {
        if (!t || typeof t.title !== 'string' || typeof t.sourceUrl !== 'string') return
        if (!candidateUrls.has(t.sourceUrl)) return
        const title = plat === 'xhs' ? fitXhsTitle(t.title) : truncate(cleanText(t.title), 62)
        if (title.length < 6) return
        if (findBanned(`${title} ${t.angle ?? ''} ${(t.reasons ?? []).join(' ')}`).length > 0) return
        const src = uniqueCandidates.find((c) => c.url === t.sourceUrl)
        if (!src) return
        // 近期性兜底：模型若仍选了标注为过期日期的候选，直接丢弃该条选题
        const srcAge = itemAgeDays(src.date)
        if (srcAge !== null && srcAge > recencyDays) return
        const cat = CATEGORY_DEFS.find((c) => c.key === t.category)?.key ?? plan[0].def.key
        const reasons = (Array.isArray(t.reasons) ? t.reasons : []).map((r) => truncate(String(r), 58)).filter(Boolean).slice(0, 3)
        while (reasons.length < 3) {
          reasons.push(
            plat === 'xhs'
              ? `小红书/抖音借鉴点：${XHS_HOOKS[cat] ?? '真实经历 + 干货清单'}`
              : '来源可溯源：已附原文链接，采纳后可进入事实核查',
          )
        }
        const other = plat === 'xhs' ? 'wechat' : 'xhs'
        valid.push({
          title,
          angle:
            truncate(cleanText(t.angle ?? ''), 80) ||
            (plat === 'xhs'
              ? `借鉴${src.site === '抖音热榜' ? '抖音热榜' : src.site}，用小红书口吻拆解对银行人的实际影响`
              : `结合${src.site}公开信息，拆解对银行人的实际影响`),
          category: cat,
          platformFit: plat === 'all' ? (valid.length >= 2 ? ['xhs', 'wechat'] : ['wechat', 'xhs']) : [plat, other],
          score: Math.min(96, Math.max(78, Number(t.score) || 86)),
          reasons,
          sourceLabel: plat === 'xhs' ? `借鉴来源 · ${src.site}` : `联网检索 · ${src.site}`,
          sourceUrl: src.url,
          basisTitle: truncate(src.title, 60),
          snippet: truncate(src.snippet || src.title, 72),
          engine: 'llm',
        })
      })
      if (valid.length >= Math.min(n, 2)) {
        const merged = valid.slice(0, n)
        for (const rt of ruleTopics) {
          if (merged.length >= n) break
          if (!merged.some((m) => m.title === rt.title)) merged.push({ ...rt, engine: 'rule' })
        }
        topics = merged.slice(0, n)
        engineUsed = 'llm'
        model = env.LLM_MODEL
      }
    } catch (err) {
      failures.push(`大模型选题失败：${err.message}`)
    }
  }

  return {
    ok: true,
    engine: engineUsed,
    model,
    provider: Array.from(providersUsed)[0] || 'bing',
    providersUsed: Array.from(providersUsed),
    queries: queries.map((q) => q.query),
    failures,
    tookMs: Date.now() - started,
    topics,
    degradedQueries: degradedCount,
  }
}

/* ------------------------------------------------------------------ *
 * 规则版文章合成（未配置大模型时使用；仍带真实来源与锚点）
 * ------------------------------------------------------------------ */
function ruleSources(sources, max = 5) {
  return (sources ?? [])
    .filter((s) => s && s.url)
    .slice(0, max)
    .map((s, i) => ({
      n: i + 1,
      title: cleanText(s.title || s.url),
      url: s.url,
      site: s.site || siteOf(s.url),
      snippet: truncate(s.snippet || s.title || '', 110),
      date: s.date,
    }))
}

/**
 * 小红书版规则笔记（仅在 platform==='xhs' 且未配置大模型 / 笔记拆解失败时兜底）。
 * 注意：公众号写稿已彻底取消规则模板兜底 —— 不再有固定结构 / 固定栏目的模板稿，
 * 公众号正文只由大模型自由行文产生；未配置或失败一律明确报错。
 */
function buildRuleXhsArticle(topic, sources) {
  const src = ruleSources(sources, 5)
  const cat = CATEGORY_DEFS.find((c) => c.key === topic.category) ?? CATEGORY_DEFS[0]
  const kws = extractKeywords(`${topic.title} ${topic.angle ?? ''}`)
  const topicKw = kws[0] ?? cat.fallbackKw
  const s1 = src[0]

  const title = fitXhsTitle(cat.hook(topicKw))
  const body = [
    `${topic.angle || `${cat.key}方向，一条一条拆给你`}`,
    '',
    `① 最新动态`,
    s1 ? `${s1.site}${s1.date ? `（${s1.date}）` : ''}提到：${truncate(s1.snippet, 70)}` : '以官方最新公告为准。',
    '',
    `② 和银行人有什么关系`,
    cat.takeaway,
    '',
    `③ 可以马上做的 3 件事`,
    '· 先看官方原文，确认时间节点与报名条件',
    '· 对照自己的条线，判断这本证/这次机会是否相关',
    '· 把时间写进日历，按周倒排 2-3 个准备动作',
    '',
    `④ 提醒`,
    '信息以官方公告为准，本文只做信息整理，不承诺任何结果。',
  ].join('\n')
  const tags = Array.from(new Set([topicKw, cat.key, '银行人', '职业成长', '考证'].filter(Boolean))).slice(0, 10)
  const cards = buildRuleCards({ title, coverTitle: fitXhsTitle(title), bodyLines: body.split('\n').filter((l) => l.trim()), layout: 'knowledge' })
  return {
    title,
    blocks: bodyToBlocks(body),
    xhs: { coverTitle: fitXhsTitle(title), tags, cards, engine: 'rule' },
    facts: [],
  }
}

function bodyToBlocks(body) {
  const blocks = []
  body
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .forEach((line) => {
      if (/^[①②③④⑤⑥⑦⑧⑨⑩]\s*/.test(line)) blocks.push({ type: 'heading', text: line })
      else if (/^[·•]\s*/.test(line)) blocks.push({ type: 'paragraph', text: line })
      else blocks.push({ type: 'paragraph', text: line })
    })
  return blocks.length ? blocks : [{ type: 'paragraph', text: body }]
}

/* ------------------------------------------------------------------ *
 * 图集卡片规划（规则版）+ 卡片提示词
 * ------------------------------------------------------------------ */
const SERVER_SCENES = DESIGN_SCENES
/** 5 套米白低饱和配色（顺序与前端 defaultPalette 轮换无关，仅做引擎侧卡片配色轮换） */
const SERVER_PALETTES = ['crimson-cream', 'navy-gold', 'ink-teal', 'forest-sand', 'violet-mist']
const SCENE_PROMPTS = {
  'city-finance': '黄昏时分的现代金融街天际线，玻璃幕墙写字楼群，远处一条柔和上升的光带曲线，少量窗灯亮起',
  'desk-study': '整洁的学习书桌，暖光台灯、摊开的教材、便签与笔、一杯咖啡，窗外夜色，安静专注的氛围',
  'exam-room': '明亮安静的考场一角，准考证、答题卡与铅笔，墙上的时钟，桌面上一本合上的证书夹',
  'growth-stairs': '极简立体的上升阶梯，一个人物剪影沿阶而上，台阶尽头是一面小旗与晨光，象征职业成长',
  'data-chart': '商务信息图风格的立体柱状图与折线图，几枚硬币与放大镜点缀，蓝金配色，干净背景',
  'bank-hall': '现代银行网点大厅，简洁的立柱与暖色灯光，柜台窗口，一角有盾牌造型的品牌装置，专业可信',
}
const PALETTE_LABEL = {
  'navy-gold': '米白鎏金 #FCFAF5/#9A7845',
  'ink-teal': '米白青岚 #F9FBF9/#4F857B',
  'crimson-cream': '米白朱砂 #FAF4EA/#A63B2B',
  'violet-mist': '米白暮紫 #FAF9FC/#7D6DA0',
  'forest-sand': '米白松绿 #F9FBF7/#6A8A6A',
}

/* ------------------------------------------------------------------ *
 * 小红书知识卡 · 文章精华模块提取（规则版，与前端 lib/xhsKnowledge.ts 同口径）
 * ------------------------------------------------------------------ */
const SERVER_MODULES = {
  cover: { label: '本期干货', icon: 'spark', numbered: false },
  points: { label: '核心要点', icon: 'list', numbered: false },
  steps: { label: '实操步骤', icon: 'steps', numbered: true },
  tips: { label: '实用贴士', icon: 'tip', numbered: false },
  avoid: { label: '避坑提醒', icon: 'alert', numbered: false },
  checklist: { label: '行动清单', icon: 'check', numbered: false },
  summary: { label: '一页总结', icon: 'book', numbered: false },
}
const SERVER_MODULE_KEYS = Object.keys(SERVER_MODULES)
const SERVER_ICONS = ['spark', 'list', 'steps', 'tip', 'alert', 'check', 'book']
const SERVER_MODULE_RULES = [
  { key: 'avoid', re: /避坑|避雷|误区|雷区|踩坑|别踩|风险|警示|慎入|劝退|千万别|不要踩|别被/ },
  { key: 'steps', re: /步骤|流程|怎么做|如何|操作|方法|攻略|路径|上手|执行|照着做|三步|四步|两步|第[一二三]步/ },
  { key: 'tips', re: /贴士|技巧|妙招|建议|经验|心得|注意|提醒|忠告|窍门|记得/ },
  { key: 'checklist', re: /清单|行动|马上|立刻|打卡|待办|计划|时间表|倒排|准备|安排|先做/ },
  { key: 'summary', re: /总结|回顾|一页|划重点|结论|核心|要点|重点|精华|全览/ },
]
const SERVER_HIGHLIGHT_DICT = [
  '银行从业', '基金从业', '证券从业', '初级会计', '中级经济师', '经济师', '继续教育', '无领导小组', '结构化面试',
  'AFP', 'CFP', 'FRM', 'CPA', '法考', '考研', '考公', '秋招', '春招', '校招', '社招', '网申', '笔试', '面试', '群面', '简历', 'offer', 'Offer',
  '柜员', '客户经理', '大堂经理', '理财经理', '管培生', '晋升', '转岗', '跳槽', '编制', '学历', '本科', '大专',
  '报名', '缴费', '准考证', '考试', '备考', '复习', '刷题', '真题', '模考', '大纲', '教材', '科目', '成绩', '合格', '证书', '资格', '年检',
  '利率', '存款', '贷款', '理财', '基金', '保险', '信用卡', '房贷', '绩效', '合规', '反洗钱', '风控',
  '时间', '条件', '流程', '步骤', '要点', '技巧', '误区', '清单', '计划', '打卡', '资料', '重点',
]
const SERVER_HEADING_PREFIX = /^[\s#]*(?:[①②③④⑤⑥⑦⑧⑨⑩⑪⑫]|[一二三四五六七八九十]+[、.．]|第[一二三四五六七八九十\d]+[部分章节篇][、.．:：]?|【[^】]{1,16}】)\s*/
const SERVER_BULLET_PREFIX = /^\s*(?:[·•●▪◦]\s*|[-*–—]\s+|\d{1,2}\s*[.、)）](?!\d)\s*|[（(]\s*\d{1,2}\s*[)）]\s*)/

function stripMarks(text) {
  return String(text ?? '').replace(/\*\*([^*]{1,12})\*\*/g, '$1')
}
function serverIsHeading(raw) {
  const t = String(raw ?? '').trim()
  if (!t) return false
  if (/^#{1,6}\s+/.test(t)) return true
  if (/^[①②③④⑤⑥⑦⑧⑨⑩⑪⑫]/.test(t)) return true
  if (/^[一二三四五六七八九十]+[、.．]/.test(t) && t.length <= 24) return true
  if (/^【[^】]{1,16}】/.test(t) && t.length <= 26) return true
  if (/^第[一二三四五六七八九十\d]+[部分章节篇]/.test(t) && t.length <= 24) return true
  return false
}
function serverTidySpaces(text) {
  return String(text ?? '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([\u4e00-\u9fa5])\s*/g, '$1')
    .replace(/\s*([，。；：！？、（）])\s*/g, '$1')
    .replace(/\s*([-–—~～])\s*/g, '$1')
    .trim()
}
function serverCleanItem(raw) {
  return serverTidySpaces(stripMarks(raw).replace(SERVER_BULLET_PREFIX, ''))
}
function serverStripHeading(raw) {
  return serverTidySpaces(
    stripMarks(raw)
      .replace(/^#{1,6}\s+/, '')
      .replace(/^【([^】]{1,16})】.*$/, '$1')
      .replace(SERVER_HEADING_PREFIX, '')
      .replace(/[：:]\s*$/, ''),
  )
}
function classifyServerModule(text) {
  const s = String(text ?? '')
  for (const r of SERVER_MODULE_RULES) if (r.re.test(s)) return r.key
  return 'points'
}
function serverSplitItems(text, max = 22) {
  const clean = serverCleanItem(text)
  if (!clean) return []
  if (clean.length <= max) return [clean]
  const out = []
  let buf = ''
  const flush = () => {
    if (buf.trim()) out.push(truncate(buf.trim(), max))
    buf = ''
  }
  const sentences = clean.match(/[^。；！？!?;]+[。；！？!?;]?/g) || [clean]
  sentences.forEach((raw) => {
    const sen = raw.trim()
    if (!sen) return
    if (sen.length > max) {
      flush()
      ;(sen.match(/[^，,、]+[，,、]?/g) || [sen]).forEach((p) => {
        if (Array.from(p).length > max) {
          let cur = ''
          Array.from(p).forEach((ch) => {
            if (Array.from(cur + ch).length > max) {
              if (cur.trim()) out.push(cur.trim())
              cur = ch
            } else cur += ch
          })
          if (cur.trim()) out.push(cur.trim())
        } else {
          if (Array.from(buf + p).length > max) flush()
          buf += p
        }
      })
      flush()
      return
    }
    if (Array.from(buf + sen).length > max) flush()
    buf += sen
  })
  flush()
  return out.filter(Boolean).map((x) => truncate(x, max))
}
function serverSectionsFromLines(lines) {
  const sections = []
  let cur = { heading: '', items: [] }
  const push = () => {
    if (cur.heading || cur.items.length) sections.push(cur)
    cur = { heading: '', items: [] }
  }
  const add = (raw) => {
    const t = String(raw ?? '').trim()
    if (!t) return
    if (serverIsHeading(t)) {
      push()
      cur.heading = serverStripHeading(t)
      return
    }
    if (SERVER_BULLET_PREFIX.test(t)) {
      const it = serverCleanItem(t)
      if (it) cur.items.push(it)
      return
    }
    if (t.length <= 14 && !/[，。；！？,.!?;：:]/.test(t) && cur.items.length > 0) {
      push()
      cur.heading = serverStripHeading(t)
      return
    }
    serverSplitItems(t, 22).forEach((it) => cur.items.push(it))
  }
  ;(Array.isArray(lines) ? lines : []).forEach(add)
  push()
  return sections.filter((x) => x.heading || x.items.length)
}
function extractServerHighlights(title, lines = [], max = 3) {
  const out = []
  const add = (raw) => {
    const w = stripMarks(raw).trim()
    if (!w || w.length < 2 || w.length > 10 || out.length >= max) return
    if (out.some((x) => x.includes(w) || w.includes(x))) return
    out.push(w)
  }
  const texts = [String(title ?? ''), ...(lines ?? []).map((l) => String(l ?? ''))]
  texts.forEach((t) => {
    ;(t.match(/\*\*([^*]{1,10})\*\*/g) || []).forEach((m) => add(m.replace(/\*\*/g, '')))
  })
  const scan = (text) => {
    SERVER_HIGHLIGHT_DICT.forEach((w) => {
      if (text.includes(w)) add(w)
    })
    const re = /(\d+\s*(?:个|步|条|件|项|天|周|个月|月|年|小时))|([A-Za-z]{2,6})/g
    let m
    while ((m = re.exec(text))) add((m[1] ?? m[2]).replace(/\s+/g, ''))
  }
  scan(texts[0])
  texts.slice(1).forEach(scan)
  return out.slice(0, max)
}
const SERVER_DEFAULT_TIPS = {
  cover: '全文拆成多个知识模块，建议先收藏再慢慢看',
  points: '先记关键词，具体条件回官方原文核对',
  steps: '按顺序做，完成一步再推进下一步',
  tips: '挑 1-2 条今天就能用上的先试起来',
  avoid: '不确定的信息先查官方公告再决定',
  checklist: '把要做的事写进日历，按周倒排更稳',
  summary: '截图存下来，转给同样在准备的人',
}
function serverCardTitle(module, count, topicKw) {
  if (module === 'steps') return count >= 2 ? `${count}步照着做` : '按步骤来更稳'
  if (module === 'tips') return `${count}个实用小贴士`
  if (module === 'avoid') return `${count}个坑先避开`
  if (module === 'checklist') return `马上能做的${count}件事`
  if (module === 'summary') return `一页看懂${topicKw}`
  return `${topicKw}的${count}个要点`
}
function serverPickTip(items, module, moduleCount) {
  const hit = items.find((it) => /^(?:小?贴士|tips?|提醒|注意|建议|记得|务必|划重点|收藏)|以官方|为准|不承诺|先看官方/i.test(it))
  if (hit) {
    const cleaned = serverCleanItem(hit).replace(/^(?:小?贴士|tips?|提醒|注意|建议)[：:、\s]*/i, '')
    if (cleaned.length >= 6) return truncate(cleaned, 36)
  }
  if (module === 'cover') return `全文拆成 ${moduleCount} 个知识模块，建议先收藏再慢慢看`
  return SERVER_DEFAULT_TIPS[module] ?? SERVER_DEFAULT_TIPS.points
}
/** 自动提取文章精华模块 → 知识卡草稿（封面 + 模块内容卡 + 收尾卡） */
function serverKnowledgeDrafts({ title, coverTitle, lines = [], maxCards = 7 }) {
  const t = serverTidySpaces(stripMarks(String(title ?? ''))) || '银行人考证与职业成长'
  const coverLinesRaw = String(coverTitle ?? '')
    .split('\n')
    .map((l) => serverTidySpaces(stripMarks(l)))
    .filter(Boolean)
  const cover = (coverLinesRaw.length ? coverLinesRaw : [t])
    .map((l) => truncate(l, 12))
    .slice(0, 2)
    .join('\n')
  const sections = serverSectionsFromLines(lines)
  const max = Math.max(4, Math.min(8, maxCards))
  let topicKw = ''
  for (const w of SERVER_HIGHLIGHT_DICT) {
    if (t.includes(w)) {
      topicKw = w
      break
    }
  }
  if (!topicKw) {
    const first = t.split(/[｜|：:，,。！!？?\s]/).map((x) => x.trim()).find((x) => x.length >= 2)
    topicKw = truncate(first || '银行人', 4)
  }
  const mods = []
  sections.forEach((sec) => {
    const heading = serverStripHeading(sec.heading)
    const items = sec.items.map(serverCleanItem).filter(Boolean)
    if (!heading && !items.length) return
    const module = heading ? classifyServerModule(heading) : classifyServerModule(items.slice(0, 3).join(' '))
    mods.push({ heading, module, items })
  })
  const moduleCount = Math.max(mods.length, 1)
  const firstItem = (mods.find((m) => m.items.length) || { items: [] }).items[0] || ''
  const coverLines = []
  if (firstItem) coverLines.push(truncate(firstItem, 22))
  coverLines.push(`共${moduleCount}个知识模块 · 建议收藏`)
  const drafts = [
    {
      kind: 'cover',
      module: 'cover',
      moduleLabel: SERVER_MODULES.cover.label,
      moduleIcon: SERVER_MODULES.cover.icon,
      numbered: false,
      title: cover,
      lines: coverLines.slice(0, 2),
      tip: `全文拆成 ${moduleCount} 个知识模块，建议先收藏再慢慢看`,
      highlights: extractServerHighlights(cover, coverLines, 1),
    },
  ]
  const chunkSize = mods.length <= 1 ? 3 : 4
  mods.forEach((m) => {
    const meta = SERVER_MODULES[m.module] || SERVER_MODULES.points
    const pool = m.items.length ? m.items : [m.heading || meta.label]
    const chunks = []
    for (let start = 0; start < pool.length; start += chunkSize) chunks.push(pool.slice(start, start + chunkSize))
    chunks.forEach((chunk, ci) => {
      let items = chunk.slice(0, 4).map((it) => truncate(it, 22))
      if (!items.length) items = [truncate(m.heading || meta.label, 22)]
      const count = Math.max(1, chunk.length)
      const headingShort = ci === 0 && m.heading && m.heading.length <= 10
      const moduleLabel = headingShort ? m.heading : meta.label
      const useHeading = ci === 0 && m.heading && !headingShort && m.heading.length <= 16 && m.module !== 'steps'
      const baseTitle = useHeading ? m.heading : serverCardTitle(m.module, count, topicKw)
      const cardTitle = truncate(ci === 0 ? baseTitle : `补充要点 ${ci + 1}`, 14)
      drafts.push({
        kind: 'content',
        module: m.module,
        moduleLabel,
        moduleIcon: meta.icon,
        numbered: meta.numbered && items.length >= 2,
        title: cardTitle,
        lines: items,
        tip: serverPickTip(chunk, m.module, moduleCount),
        highlights: extractServerHighlights(cardTitle, items, 3),
      })
    })
  })
  if (drafts.length < Math.min(max, 5)) {
    const closingLines = ['先把官方原文看一遍，再排自己的时间表', '不承诺结果，只做靠谱的信息整理']
    drafts.push({
      kind: 'scene',
      module: 'summary',
      moduleLabel: SERVER_MODULES.summary.label,
      moduleIcon: SERVER_MODULES.summary.icon,
      numbered: false,
      title: '收藏这张，按节奏来',
      lines: closingLines,
      tip: '有新的官方通知，以最新公告为准',
      highlights: extractServerHighlights('收藏这张，按节奏来', closingLines, 2),
    })
  }
  return drafts.slice(0, max)
}

function serverPrompt({ scene, palette, title, kind }) {
  return [
    '场景化知识卡片竖版配图，3:4 竖构图，1080×1440 比例，为银行人考证与职业成长干货内容创作。',
    `主题：${title || '银行人考证与职业成长'}。`,
    `场景：${SCENE_PROMPTS[scene] ?? SCENE_PROMPTS['city-finance']}。`,
    `配色：${PALETTE_LABEL[palette] ?? PALETTE_LABEL['crimson-cream']}。`,
    `构图要求：${kind === 'cover' ? '作为知识卡封面主视觉，主体居中偏上，四周留白充足' : '作为知识卡配图主视觉，主体居中偏上，画面下方与四周保持干净留白'}；简约扁平线性插画，低饱和柔和配色，干净清爽，大面积留白，无复杂装饰，课程干货笔记风。`,
    '重要：画面中不要出现任何文字、字母、数字、水印或 logo；不画复杂装饰；留给后期排版叠加黑色大标题、重点词高亮与知识模块。',
  ].join('\n')
}

function serverCard(kind, index, title, lines, scene, layout = 'knowledge', extra = {}) {
  const s = scene ?? (kind === 'cover' ? 'city-finance' : SERVER_SCENES[1 + (index % 5)])
  const palette = SERVER_PALETTES[index % SERVER_PALETTES.length]
  const moduleKey = extra.module ?? (layout === 'knowledge' ? (kind === 'cover' ? 'cover' : 'points') : undefined)
  const meta = moduleKey ? SERVER_MODULES[moduleKey] ?? SERVER_MODULES.points : null
  const card = {
    kind,
    title,
    lines: lines.filter(Boolean),
    layout,
    scene: s,
    palette,
    imagePrompt: serverPrompt({ scene: s, palette, title, kind }),
    imageStatus: 'idle',
  }
  if (moduleKey && meta) {
    card.module = moduleKey
    card.moduleLabel = extra.moduleLabel ?? meta.label
    card.moduleIcon = SERVER_ICONS.includes(extra.moduleIcon) ? extra.moduleIcon : meta.icon
    card.numbered = extra.numbered ?? meta.numbered
    card.tip = extra.tip
    card.highlights = Array.isArray(extra.highlights) ? extra.highlights.slice(0, 4) : []
  }
  return card
}

/** 按正文自动提取精华模块重建知识卡（规则版，未接大模型 / 大模型失败时兜底） */
function buildRuleCards({ title, coverTitle, bodyLines, layout = 'knowledge' }) {
  const drafts = serverKnowledgeDrafts({ title, coverTitle, lines: bodyLines, maxCards: 8 })
  return drafts.map((d, i) =>
    serverCard(d.kind, i, d.title, d.lines, undefined, layout, {
      module: d.module,
      moduleLabel: d.moduleLabel,
      moduleIcon: d.moduleIcon,
      numbered: d.numbered,
      tip: d.tip,
      highlights: d.highlights,
    }),
  )
}

/* ------------------------------------------------------------------ *
 * 小红书笔记拆解（从文章 → 笔记）
 * ------------------------------------------------------------------ */
function deriveXhsTitle(title, keywords) {
  const kw = keywords[0] ?? '银行人'
  const cands = [`${kw}｜3 个要点一次讲清`, `银行人必看｜${kw}`, `${kw}干货｜建议收藏`]
  for (const c of cands) {
    if (Array.from(c).length <= 20) return c
  }
  return fitXhsTitle(`${kw}｜银行人必看`)
}

async function generateXhsNote({ title, lines = [], facts = [], links = [], layout = 'knowledge' }) {
  const started = Date.now()
  const joined = `${title}\n${lines.join('\n')}`
  const kws = extractKeywords(joined)
  const kw = kws[0] ?? '银行人'
  const blockLines = lines.map((l) => String(l).trim()).filter(Boolean)

  // ---- 规则结果（先算，LLM 失败时兜底） ----
  const ruleTitle = deriveXhsTitle(title, kws)
  const srcList = ruleSources(
    links.length
      ? links
      : facts.map((f) => ({ title: f.claim, url: f.sourceUrl, site: f.sourceName, snippet: f.claim })),
    4,
  )
  let bodyRaw = blockLines.join('\n')
  if (bodyRaw.length < 120) {
    bodyRaw = [
      bodyRaw,
      '',
      '① 核心要点',
      ...blockLines.slice(0, 3).map((l) => `· ${l}`),
      '',
      '② 提醒',
      '信息以官方公告为准，本文只做整理，不承诺任何结果。',
    ].join('\n')
  }
  let body = fitBody(bodyRaw, 960)
  const tagPool = Array.from(new Set([...kws.slice(0, 4), '银行人', '职业成长', '考证', '校招', '职场干货'])).slice(0, 8)
  const ruleCards = buildRuleCards({ title, coverTitle: fitCover(title, ruleTitle), bodyLines: body.split('\n'), layout })
  const rule = {
    title: ruleTitle,
    coverTitle: fitCover(title, ruleTitle),
    body,
    tags: tagPool,
    cards: ruleCards,
    layout,
  }

  if (!llmReady()) {
    return { ok: true, engine: 'rule', tookMs: Date.now() - started, note: rule }
  }

  try {
    const sys = [
      '你是小红书知识类账号「银行人考证与职业成长」的图文编辑，读者是校招大学生与在职银行人。',
      '任务：从给定文章中自动提取「精华模块」，改写成一组 3:4 竖版小红书知识卡（米白底、白色圆角卡片分区、浅色标签块、浅色小贴士框、黑色大标题、重点词高亮、简约线性扁平图标、模块化排版）与配套笔记文案，只输出 JSON。',
      '硬性要求：',
      '1) title 不超过 20 个字（必须逐字计数），口语化、具体、有收藏价值，不用「最」「第一」「绝对」等极限词；',
      '2) body 为纯文本，不超过 900 字，用 ①②③ 分段、短句分行，可少量使用 emoji，不要写任何链接、微信、领取资料、课程推销；',
      '3) tags 为 6-10 个话题词，不带 #，贴合银行人考证/校招/职场；',
      '4) cards 为 5-7 张图集知识卡：第 1 张 kind=cover、module=cover；其余为 content，每张对应一个精华模块（收尾可用 1 张 scene、module=summary）；',
      `5) 每张内容卡的 module 从这些模块中选最贴合原文的：${SERVER_MODULE_KEYS.join(' / ')}（points 核心要点 / steps 实操步骤 / tips 实用贴士 / avoid 避坑提醒 / checklist 行动清单 / summary 一页总结）；`,
      '6) 每张卡片给出：title（黑色大标题，≤13 字，具体有信息点）、lines（2-4 行，每行 ≤22 字，直接提炼原文干货，不写空话套话）、moduleLabel（≤10 字浅色标签块文案，优先用原文小标题）、numbered（步骤/流程类为 true，其余 false）、highlights（2-3 个重点词，必须是 title 或 lines 中原样出现的词，每词 2-8 字）、tip（≤36 字浅色小贴士框：行动建议、提醒或收藏引导）；',
      `7) 每张卡片的 scene 从这些场景中选一个：${SERVER_SCENES.join(' / ')}；`,
      '8) 卡片文字必须提炼原文的核心信息（要点/步骤/避坑/清单/总结），不编造原文没有的数据或承诺，且与 body 不矛盾；',
      '9) 只做知识科普与信息整理，不做收益承诺、不卖课、不导流、不使用「保过/包过/保本/稳赚/高收益/免费领取/加微信/扫码」等词。',
      '输出 JSON 格式：{"title":"","coverTitle":"封面大字，可含\\n换行，每行≤10字","body":"","tags":[""],"cards":[{"kind":"cover|content|scene","module":"cover|points|steps|tips|avoid|checklist|summary","moduleLabel":"","title":"","lines":[""],"numbered":false,"highlights":[""],"tip":"","scene":"city-finance"}]}',
    ].join('\n')
    const usr = [
      `原文标题：${title}`,
      `原文正文：\n${blockLines.join('\n').slice(0, 3200)}`,
      facts.length ? `可引用的事实来源：\n${facts.map((f, i) => `${i + 1}. ${f.claim}（${f.sourceName}）`).join('\n')}` : '',
    ]
      .filter(Boolean)
      .join('\n\n')
    const out = await llmJson(sys, usr, { temperature: 0.6, maxTokens: 4096 })
    const titleOut = fitXhsTitle(cleanText(out?.title ?? ''))
    const bodyOut = fitBody(String(out?.body ?? ''), 1000)
    if (titleOut.length < 4 || bodyOut.length < 60) throw new Error('大模型返回的笔记内容过短')
    if (findBanned(`${titleOut}\n${bodyOut}\n${(out?.tags ?? []).join(' ')}`).length > 0) throw new Error('大模型返回内容命中合规红线词')
    const tagsOut = Array.from(new Set((Array.isArray(out?.tags) ? out.tags : []).map((t) => cleanText(t).replace(/^#/, '')).filter((t) => t && t.length <= 12))).slice(0, 10)
    const rawCards = Array.isArray(out?.cards) ? out.cards : []
    const cards = []
    rawCards.slice(0, 8).forEach((c, i) => {
      const kind = c?.kind === 'cover' || c?.kind === 'scene' || c?.kind === 'content' ? c.kind : i === 0 ? 'cover' : 'content'
      const ct = truncate(cleanText(c?.title ?? ''), 16)
      const cl = (Array.isArray(c?.lines) ? c.lines : []).map((l) => truncate(cleanText(l), 24)).filter(Boolean).slice(0, 4)
      if (!ct) return
      const scene = SERVER_SCENES.includes(c?.scene) ? c.scene : undefined
      const moduleRaw = String(c?.module ?? '').trim()
      const moduleKey = SERVER_MODULE_KEYS.includes(moduleRaw) ? moduleRaw : kind === 'cover' ? 'cover' : 'points'
      const meta = SERVER_MODULES[moduleKey] ?? SERVER_MODULES.points
      const labelRaw = truncate(cleanText(c?.moduleLabel ?? '').replace(/^#/, ''), 10)
      const tipRaw = truncate(cleanText(c?.tip ?? ''), 36)
      const hsRaw = (Array.isArray(c?.highlights) ? c.highlights : [])
        .map((h) => truncate(cleanText(h).replace(/\*\*/g, ''), 8))
        .filter((h) => h && h.length >= 2 && (ct.includes(h) || cl.some((l) => l.includes(h))))
      cards.push(
        serverCard(kind, i, ct, cl, scene, layout, {
          module: moduleKey,
          moduleLabel: labelRaw || (moduleKey === 'cover' ? '本期干货' : meta.label),
          moduleIcon: meta.icon,
          numbered: typeof c?.numbered === 'boolean' ? c.numbered : meta.numbered,
          tip: tipRaw || undefined,
          highlights: hsRaw.slice(0, 4),
        }),
      )
    })
    if (cards.length < 3) throw new Error('大模型返回的图集卡片不足')
    if (cards[0].kind !== 'cover') cards.unshift(serverCard('cover', 0, fitCover(title, titleOut), bodyOut.split('\n').filter(Boolean).slice(0, 1), 'city-finance', layout))
    return {
      ok: true,
      engine: 'llm',
      model: env.LLM_MODEL,
      tookMs: Date.now() - started,
      note: {
        title: titleOut,
        coverTitle: truncate(String(out?.coverTitle ?? '').replace(/\\n/g, '\n'), 30) || fitCover(title, titleOut),
        body: bodyOut,
        tags: tagsOut.length >= 3 ? tagsOut : rule.tags,
        cards: cards.slice(0, 7),
        layout,
      },
    }
  } catch (err) {
    return { ok: true, engine: 'rule', tookMs: Date.now() - started, warning: err.message, note: rule }
  }
}

function fitBody(text, limit) {
  const raw = String(text ?? '').replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim()
  if (raw.length <= limit) return raw
  const cut = raw.slice(0, limit)
  const idx = Math.max(cut.lastIndexOf('。'), cut.lastIndexOf('！'), cut.lastIndexOf('\n'))
  return idx > limit * 0.6 ? cut.slice(0, idx + 1).trim() : cut.trim()
}

function fitCover(rawTitle, fallback) {
  const t = cleanText(rawTitle || fallback)
  if (t.length <= 12) return t
  const parts = t.split(/[：:，,。！!？?｜|]/).map((p) => p.trim()).filter(Boolean)
  const pick = parts[0] && parts[0].length <= 12 ? parts[0] : truncate(t, 12)
  return pick
}

/* ------------------------------------------------------------------ *
 * 公众号文章生成（大模型自由行文，无规则模板兜底）
 *   输出契约：{"title","content":"自然行文正文（Markdown 全可选）","facts":[{"claim","sourceIndex"}]}
 *   兼容旧 blocks 数组输出；不限定结构、不限制字数。
 * ------------------------------------------------------------------ */
const ALLOWED_BLOCK_TYPES = new Set(['heading', 'paragraph', 'quote', 'list', 'callout', 'divider'])

function sanitizeBlocks(raw) {
  const blocks = []
  ;(Array.isArray(raw) ? raw : []).forEach((b) => {
    if (!b || !ALLOWED_BLOCK_TYPES.has(b.type)) return
    if (b.type === 'list') {
      const items = (Array.isArray(b.items) ? b.items : []).map((x) => cleanText(x)).filter(Boolean).slice(0, 8)
      if (items.length) blocks.push({ type: 'list', items })
      return
    }
    if (b.type === 'divider') {
      blocks.push({ type: 'divider' })
      return
    }
    const text = String(b.text ?? '').trim()
    if (text) blocks.push({ type: b.type, text })
  })
  return blocks
}

function articleText(blocks) {
  return blocks.map((b) => b.text ?? (b.items ?? []).join(' ')).join('\n')
}

/**
 * 把模型输出的自然行文 / Markdown 解析为 Block[]（不截断段落数、不设块数或字数门槛）：
 * - 先按空行分块；块内再逐行归类（因此 `## 标题` 紧跟正文、段落行后紧跟列表也能拆开，
 *   即使模型完全不用空行，也能识别 `## ` / `- ` / `> `）；
 * - 连续 `- ` / `* ` / `· ` 行 → list（去前缀）；`1. ` / `2、` 编号行 → list（小数不误判）；
 * - `# ` ~ `###### ` 开头单行 → heading（去前缀）；连续 `> ` 行 → quote（去前缀）；
 * - 其余行并入 paragraph（保留块内单换行 \n）。
 * `**加粗**` 与 `[src:n]` 锚点原样保留，由渲染层处理。
 */
function parseArticleContent(content) {
  const normalized = String(content ?? '').replace(/\r\n?/g, '\n')
  const chunks = normalized.split(/\n[ \t]*\n+/)
  const blocks = []
  const bulletRe = /^\s*[-*·]\s+/
  const orderedRe = /^\s*\d{1,2}[.、)）](?!\d)\s*/
  const headingRe = /^#{1,6}\s+(.+)$/
  const quoteRe = /^\s*>\s?/

  chunks.forEach((raw) => {
    const chunk = raw.replace(/^\s*\n+|\n+\s*$/g, '').trim()
    if (!chunk) return
    const lines = chunk
      .split('\n')
      .map((line) => line.replace(/\s+$/g, ''))
      .filter((line) => line.trim().length > 0)
    if (!lines.length) return

    let para = []
    const flushPara = () => {
      const text = para.join('\n').trim()
      if (text) blocks.push({ type: 'paragraph', text })
      para = []
    }

    let i = 0
    while (i < lines.length) {
      const line = lines[i]
      const trimmed = line.trim()
      // 标题：整行 `#` ~ `######` + 空格 + 标题文字
      const headingMatch = trimmed.match(headingRe)
      if (headingMatch && headingMatch[1].trim()) {
        flushPara()
        blocks.push({ type: 'heading', text: headingMatch[1].trim() })
        i += 1
        continue
      }
      // 无序列表：连续 `- ` / `* ` / `· ` 行
      if (bulletRe.test(line)) {
        flushPara()
        const rawLines = []
        const items = []
        while (i < lines.length && bulletRe.test(lines[i])) {
          rawLines.push(lines[i])
          const item = lines[i].replace(bulletRe, '').trim()
          if (item) items.push(item)
          i += 1
        }
        if (items.length) blocks.push({ type: 'list', items })
        else para.push(...rawLines)
        continue
      }
      // 有序列表：连续 `1. ` / `2、` 这类编号行（`1.5` / `2、3` 不误判）
      if (orderedRe.test(line)) {
        flushPara()
        const rawLines = []
        const items = []
        while (i < lines.length && orderedRe.test(lines[i])) {
          rawLines.push(lines[i])
          const item = lines[i].replace(orderedRe, '').trim()
          if (item) items.push(item)
          i += 1
        }
        if (items.length) blocks.push({ type: 'list', items })
        else para.push(...rawLines)
        continue
      }
      // 引用：连续 `> ` 行
      if (quoteRe.test(line)) {
        flushPara()
        const rawLines = []
        const quoteLines = []
        while (i < lines.length && quoteRe.test(lines[i])) {
          rawLines.push(lines[i])
          const q = lines[i].replace(quoteRe, '').trim()
          if (q) quoteLines.push(q)
          i += 1
        }
        if (quoteLines.length) blocks.push({ type: 'quote', text: quoteLines.join('\n') })
        else para.push(...rawLines)
        continue
      }
      para.push(line)
      i += 1
    }
    flushPara()
  })
  return blocks
}

/** 模型输出 → Block[]：优先解析自然行文 content，兼容旧 blocks 结构；不因块数/字数丢弃 */
function blocksFromOutput(out) {
  const obj = out && typeof out === 'object' && !Array.isArray(out) ? out : {}
  if (typeof obj.content === 'string' && obj.content.trim()) {
    const parsed = parseArticleContent(obj.content)
    if (parsed.length) return parsed
  }
  if (Array.isArray(obj.blocks)) return sanitizeBlocks(obj.blocks)
  return []
}

/**
 * 公众号写稿系统提示词：由大模型自由行文（专业公众号文章）。
 * 只保留三类硬约束：事实必须来自给定来源并带 [src:n]、输出 JSON 契约、合规红线；
 * 结构（是否用小标题 / 列表 / 引用 / 加粗）、段落数、篇幅全部交由模型按选题决定。
 */
function buildWechatSystemPrompt() {
  return [
    '你是「银行人考证与职业成长」公众号的资深主笔，读者是校招大学生与在职银行人。',
    '任务：根据给定选题与联网检索来源，独立完成一篇可发布的专业公众号文章，只输出 JSON。',
    '创作自由度：不限定结构、不限制字数，行文完全由你按选题需要决定。',
    '1) 行文结构、段落数、是否使用小标题 / 列表 / 引用 / 加粗全部由你决定；不套固定模板，不写「一、二、三」式编号栏目，不硬凑清单或金句；',
    '2) 篇幅由内容需要决定，不设字数下限或上限，也不为凑字数注水；',
    '3) content 为自然行文的完整正文（纯文本即可；如确有必要可用 Markdown：`## 小标题`、`- 列表`、`> 引用`、`**重点**`，全部可选）；',
    '4) 从第一句直接写起：不寒暄、不写编者按或写作说明，不向读者交代本文如何取材；',
    '5) title ≤ 60 字，具体、有信息点，不做标题党；',
    '6) 每条事实性论断（政策、时间、条件、数据、机构做法）在句末带锚点 [src:n]，n 必须对应下方来源编号；无法从来源确认的内容不要写，绝不编造数字、日期、机构或政策；',
    '7) facts 给 3-5 条（不超过 5 条）：claim 为文中关键事实论断原文（≤60 字），sourceIndex 为该论断对应的来源编号；不得引用未提供的来源；',
    '8) 正文中不要罗列来源清单，不出现「根据检索结果」「据搜索结果」之类表述；',
    '9) 禁用：保本/保息/稳赚/零风险/高收益/无风险/100%/包过/保过/内部渠道/免费领取/加微信/私信领资料/扫码/速成/官方指定/国家级/顶级/绝对/唯一/第一/最佳/最强/最低价/最便宜/史上最/限时免费/点击领取；',
    '10) 不涉及任何金融产品营销、不推荐具体课程或资料、不留任何联系方式、不诱导转发；',
    '输出 JSON：{"title":"文章标题","content":"完整正文（自然行文，可按需使用 Markdown）","facts":[{"claim":"文中关键事实论断","sourceIndex":1}]}',
  ].join('\n')
}

/** 公众号写稿用户提示词；extra 用于「无法解析为正文」时附带重试原因 */
function buildWechatUserPrompt(topic, src, extra = '') {
  const srcText = src
    .map((s) => `[src:${s.n}] ${s.site}${s.date ? `（${s.date}）` : ''}｜${s.title}\nURL: ${s.url}\n摘要: ${s.snippet}`)
    .join('\n')
  return [
    `选题：${topic.title}`,
    topic.angle ? `切入角度：${topic.angle}` : '',
    topic.category ? `板块：${topic.category}` : '',
    `联网检索来源（只能引用这些，锚点格式 [src:n]）：\n${srcText}`,
    extra,
    '请以专业主笔的水准独立完成这篇文章（结构、篇幅由你决定）。',
  ]
    .filter(Boolean)
    .join('\n\n')
}

/** 事实条目：只保留正文真正引用到的来源；正文引用了但没有对应 fact 的锚点用来源摘要补齐（≤5 条） */
function buildWechatFacts(rawFacts, src, text) {
  const referenced = new Set((String(text).match(/\[src:(\d+)\]/g) ?? []).map((m) => Number(m.replace(/\D/g, ''))))
  const facts = []
  ;(Array.isArray(rawFacts) ? rawFacts : []).forEach((f) => {
    const idx = Number(f?.sourceIndex)
    const s = src.find((x) => x.n === idx)
    if (!s || !referenced.has(idx)) return
    const claim = truncate(cleanText(f?.claim ?? ''), 60)
    if (!claim) return
    if (facts.some((x) => x.anchor === `[src:${idx}]`)) return
    if (facts.length >= 5) return
    facts.push({ claim, sourceName: s.site, sourceUrl: s.url, anchor: `[src:${idx}]` })
  })
  // 正文引用了但没有 fact 的来源 → 用来源摘要补一条，保证「每个锚点都有出处」
  src.forEach((s) => {
    if (!referenced.has(s.n)) return
    if (facts.some((x) => x.anchor === `[src:${s.n}]`)) return
    if (facts.length >= 5) return
    facts.push({ claim: truncate(s.snippet || s.title, 60), sourceName: s.site, sourceUrl: s.url, anchor: `[src:${s.n}]` })
  })
  return facts
}

/** 模型输出是否是「无法解析为 JSON」（仅这类失败触发恰好一次重试） */
const isModelParseError = (err) => /不是合法 JSON/.test(String(err?.message ?? ''))

/** 默认模型调用：temperature 0.7 保留行文自由度，不设 response 结构约束 */
const askWechatModel = (sys, usr) => llmJson(sys, usr, { temperature: 0.7, maxTokens: 4096 })

/**
 * 公众号写稿核心（大模型自由行文；`ask` 可注入以便自检覆盖重试与红线分级）：
 * - 首次输出无法解析为正文（非 JSON / 解析后无有效 content 或 blocks）→ 带原因重试**恰好一次**；
 * - 两次都失败 → 抛错（由调用方明确报错，绝不返回模板稿）；
 * - 字数、段落数、块数、是否偏模板一律不作门槛，不因此重试；
 * - 硬红线命中 → 整篇丢弃（抛错）；广告法提示词命中 → 仅 warning，不丢稿。
 */
async function draftWechatArticle({ topic, src, ask = askWechatModel }) {
  const sys = buildWechatSystemPrompt()
  const usr = buildWechatUserPrompt(topic, src)
  let out = null
  let blocks = []
  let parseFailure = ''
  try {
    out = await ask(sys, usr)
    blocks = blocksFromOutput(out)
  } catch (err) {
    if (!isModelParseError(err)) throw err
    parseFailure = String(err?.message ?? '不是合法 JSON')
  }
  if (!blocks.length) {
    const reason = parseFailure
      ? `上一次输出不是合法 JSON（${parseFailure}），请直接输出完整 JSON，content 为文章正文。`
      : '上一次输出无法解析为正文，请直接输出完整 JSON，content 为文章正文。'
    try {
      out = await ask(sys, buildWechatUserPrompt(topic, src, reason))
      blocks = blocksFromOutput(out)
    } catch (retryErr) {
      if (!isModelParseError(retryErr)) throw retryErr
      throw new Error(`模型输出始终不是合法 JSON（已重试 1 次）：${retryErr.message}`)
    }
    if (!blocks.length) throw new Error('模型返回内容为空或无法解析为正文（已重试 1 次）')
  }
  const text = articleText(blocks)
  const title = truncate(cleanText(out?.title ?? ''), 60) || topic.title
  // 硬红线（金融承诺 / 导流 / 绝对化承诺）→ 整篇丢弃
  const hardBanned = findHardBanned(`${title}\n${text}`)
  if (hardBanned.length) throw new Error(`生成内容命中合规红线词：${hardBanned.slice(0, 5).join('、')}`)
  // 广告法提示词 → 仅 warning，不丢稿
  const softAd = findSoftAdWords(`${title}\n${text}`)
  const warning = softAd.length ? `文中含广告法提示词：${softAd.slice(0, 5).join('、')}，建议按合规预检提示调整` : undefined
  const facts = buildWechatFacts(out?.facts, src, text)
  return { title, blocks, facts, warning }
}

async function generateArticle({ topic, platform = 'wechat', sources, query, layout = 'knowledge' }) {
  const started = Date.now()
  const plat = platform === 'xhs' ? 'xhs' : 'wechat'
  const t = topic && typeof topic === 'object' ? topic : { title: String(topic ?? '银行人考证与职业成长') }
  let srcs = Array.isArray(sources) && sources.length ? sources : null
  let provider = ''
  let searchQuery = query || t.title
  if (!srcs) {
    const s = await searchWeb(searchQuery, 8)
    srcs = s.items
    provider = s.provider
  }
  const src = ruleSources(srcs, 6)

  /* ---------- 小红书版（platform='xhs'）：行为保持不变，规则兜底仅限小红书笔记 ---------- */
  if (plat === 'xhs') {
    if (!llmReady()) {
      return { ok: true, engine: 'rule', provider, tookMs: Date.now() - started, sources: src, article: buildRuleXhsArticle(t, src) }
    }
    try {
      const out = await generateXhsNote({
        title: t.title,
        lines: src.map((s) => `${s.site}${s.date ? `（${s.date}）` : ''}：${s.snippet}`),
        facts: src.map((s) => ({ claim: s.snippet, sourceName: s.site, sourceUrl: s.url })),
        links: src,
        layout,
      })
      const note = out.note
      // 附带 1-2 条待核实事实（来自检索来源），方便后续人工核对
      const facts = src.slice(0, 2).map((s) => ({ claim: truncate(s.snippet, 60), sourceName: s.site, sourceUrl: s.url, anchor: '[src:1]' }))
      return {
        ok: true,
        engine: out.engine,
        model: out.model,
        provider,
        tookMs: Date.now() - started,
        sources: src,
        article: {
          title: note.title,
          blocks: bodyToBlocks(note.body),
          facts,
          xhs: { coverTitle: note.coverTitle, tags: note.tags, cards: note.cards, layout },
        },
      }
    } catch (err) {
      return {
        ok: true,
        engine: 'rule',
        provider,
        tookMs: Date.now() - started,
        warning: `大模型笔记拆解失败，已回退规则笔记：${err.message}`,
        sources: src,
        article: buildRuleXhsArticle(t, src),
      }
    }
  }

  /* ---------- 公众号文章：仅大模型自由行文；无规则模板兜底、不静默降级 ---------- */
  if (!llmReady()) {
    return {
      ok: false,
      engine: 'none',
      provider,
      tookMs: Date.now() - started,
      sources: src,
      error: '未配置大模型：请在「设置」里填写 OPENAI 兼容的 API Key / Base URL 后重试（不会生成模板稿）',
    }
  }
  try {
    const draft = await draftWechatArticle({ topic: t, src })
    return {
      ok: true,
      engine: 'llm',
      model: env.LLM_MODEL,
      provider,
      tookMs: Date.now() - started,
      sources: src,
      ...(draft.warning ? { warning: draft.warning } : {}),
      article: { title: draft.title, blocks: draft.blocks, facts: draft.facts, xhs: undefined },
    }
  } catch (err) {
    return {
      ok: false,
      engine: 'none',
      provider,
      tookMs: Date.now() - started,
      sources: src,
      error: `大模型写稿失败：${err?.message ?? '未知错误'}（不会生成模板稿）`,
    }
  }
}

/* ------------------------------------------------------------------ *
 * 图像生成：API（OpenAI 兼容）+ 设计渲染器兜底
 * ------------------------------------------------------------------ */
async function generateImageApi(prompt) {
  const base = env.IMAGE_BASE_URL
  const url = /\/images\/generations$/.test(base) ? base : `${base}/images/generations`
  const payload = { model: env.IMAGE_MODEL, prompt, n: 1, size: env.IMAGE_SIZE, response_format: 'b64_json' }
  // OpenAI gpt-image 系列固定返回 b64_json、不接受 response_format；部分旧模型也不支持 1024x1536 等尺寸
  if (/^gpt-image/i.test(env.IMAGE_MODEL)) delete payload.response_format
  const call = (p) =>
    fetchWithTimeout(
      url,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.IMAGE_API_KEY}` },
        body: JSON.stringify(p),
      },
      120000,
    )
  let res = await call(payload)
  let text = await res.text()
  if (!res.ok && res.status === 400) {
    // 兼容降级：仅当 400 明确指向 response_format / size 时去掉对应字段重试一次
    const retry = { ...payload }
    let changed = false
    if ('response_format' in retry && /response_format/i.test(text)) {
      delete retry.response_format
      changed = true
    }
    if ('size' in retry && /\bsize\b/i.test(text)) {
      delete retry.size
      changed = true
    }
    if (changed) {
      res = await call(retry)
      text = await res.text()
    }
  }
  if (!res.ok) throw new Error(`图像模型返回 ${res.status}：${truncate(text, 160)}`)
  let data
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('图像模型返回非 JSON')
  }
  const item = data?.data?.[0]
  if (!item) throw new Error('图像模型未返回图片')
  let buf
  if (item.b64_json) {
    buf = Buffer.from(item.b64_json, 'base64')
  } else if (item.url) {
    const r = await fetchWithTimeout(item.url, {}, 60000)
    if (!r.ok) throw new Error(`下载生成图失败 ${r.status}`)
    buf = Buffer.from(await r.arrayBuffer())
  } else {
    throw new Error('图像模型返回格式不支持（缺少 b64_json / url）')
  }
  mkdirSync(GENERATED_DIR, { recursive: true })
  const name = `ai-${shortHash(prompt)}-${Date.now().toString(36)}.png`
  writeFileSync(join(GENERATED_DIR, name), buf)
  return { url: `/generated/${name}`, model: env.IMAGE_MODEL, provider: 'image-api' }
}

async function generateImage({ prompt, kind = 'content', scene = 'city-finance', palette = 'navy-gold', title = '', lines = [], badge = '01' }) {
  const cleanPrompt = String(prompt ?? '').trim()
  if (!cleanPrompt) throw new EngineError('缺少生图提示词 prompt')
  // 配置了图像模型：优先调用真实模型；失败时降级到设计渲染器并带上 warning
  if (imageReady()) {
    try {
      const r = await generateImageApi(cleanPrompt)
      return { ok: true, ...r, fallback: false }
    } catch (err) {
      const svg = renderCardSvg({ scene, palette, kind, title, lines, badge })
      mkdirSync(GENERATED_DIR, { recursive: true })
      const name = `card-${shortHash(svg)}.svg`
      writeFileSync(join(GENERATED_DIR, name), svg, 'utf8')
      return { ok: true, url: `/generated/${name}`, model: 'banker-design-v1', provider: 'design-svg', fallback: true, warning: `图像模型失败，已使用设计渲染器：${err.message}` }
    }
  }
  const svg = renderCardSvg({ scene, palette, kind, title, lines, badge })
  mkdirSync(GENERATED_DIR, { recursive: true })
  const name = `card-${shortHash(svg)}.svg`
  writeFileSync(join(GENERATED_DIR, name), svg, 'utf8')
  return { ok: true, url: `/generated/${name}`, model: 'banker-design-v1', provider: 'design-svg', fallback: false }
}

/* ------------------------------------------------------------------ *
 * HTTP 中间件
 * ------------------------------------------------------------------ */
function sendJson(res, status, data) {
  const body = JSON.stringify(data)
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(body)
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (c) => {
      size += c.length
      if (size > 1024 * 1024) {
        reject(new EngineError('请求体过大', 413))
        req.destroy()
        return
      }
      chunks.push(c)
    })
    req.on('end', () => {
      if (chunks.length === 0) return resolve({})
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')))
      } catch {
        reject(new EngineError('请求体不是合法 JSON', 400))
      }
    })
    req.on('error', (err) => reject(err))
  })
}

function engineStatus() {
  const chain = providerChain()
  return {
    ok: true,
    time: nowStr(),
    search: {
      active: chain[0]?.id ?? null,
      providers: [
        { id: 'bing', label: '必应中国（免密钥）', ready: true, note: '公开结果页解析，零配置可用；少数检索词可能被泛化，已做相关度校验并自动切换兜底源' },
        { id: 'toutiao', label: '头条搜索（免密钥）', ready: true, note: '必应结果被泛化时的第二顺位来源；偏经验/问答/头条号内容，适合小红书选题借鉴' },
        { id: 'tavily', label: 'Tavily', ready: Boolean(env.TAVILY_API_KEY), note: '配置 TAVILY_API_KEY 后优先使用（最稳定，推荐）' },
        { id: 'bocha', label: '博查', ready: Boolean(env.BOCHA_API_KEY), note: '配置 BOCHA_API_KEY 后优先使用（国内中文结果好，推荐）' },
        { id: 'so360', label: '360 搜索（免密钥兜底）', ready: true, note: '必应结果不相关时补充；频繁访问可能触发验证' },
        { id: 'baidu', label: '百度移动（免密钥兜底）', ready: true, note: '必应结果不相关时补充；频繁访问可能触发验证' },
      ],
    },
    llm: {
      configured: llmReady(),
      model: llmReady() ? env.LLM_MODEL : '',
      baseUrl: llmReady() ? env.LLM_BASE_URL : '',
      note: llmReady() ? '选题 / 写稿 / 笔记拆解使用大模型（自由行文，不限定结构/字数）' : '未配置：公众号写稿会明确报错并提示先配置（不会生成模板稿）；小红书笔记拆解仍可由规则引擎兜底',
    },
    image: {
      configured: imageReady(),
      model: imageReady() ? env.IMAGE_MODEL : '',
      baseUrl: imageReady() ? env.IMAGE_BASE_URL : '',
      size: imageReady() ? env.IMAGE_SIZE : '',
      fallback: 'design-svg',
      fallbackModel: 'banker-design-v1',
      note: imageReady() ? '优先调用图像模型，失败降级为设计渲染器' : '未配置：使用内置设计渲染器输出 3:4 场景科普竖版图（SVG）',
    },
  }
}

const MIME = { '.svg': 'image/svg+xml; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' }

/** 尝试处理请求；返回 true 表示已处理 */
export async function handleEngineRequest(req, res) {
  const rawUrl = req.url ?? ''
  const pathname = rawUrl.split('?')[0]

  // 静态生成图（/generated/*）—— dev 与 preview 都可用
  if (req.method === 'GET' && pathname.startsWith('/generated/')) {
    const name = basename(pathname)
    if (!/^[a-zA-Z0-9._-]+$/.test(name)) {
      res.statusCode = 400
      res.end('bad name')
      return true
    }
    const file = normalize(join(GENERATED_DIR, name))
    if (!file.startsWith(GENERATED_DIR) || !existsSync(file)) {
      res.statusCode = 404
      res.end('not found')
      return true
    }
    const stat = statSync(file)
    res.statusCode = 200
    res.setHeader('Content-Type', MIME[extname(name).toLowerCase()] ?? 'application/octet-stream')
    res.setHeader('Content-Length', stat.size)
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
    res.end(readFileSync(file))
    return true
  }

  if (!pathname.startsWith('/api/engine/')) return false

  try {
    if (req.method === 'GET' && (pathname === '/api/engine/status' || pathname === '/api/engine/health')) {
      sendJson(res, 200, engineStatus())
      return true
    }
    if (req.method === 'POST') {
      const body = await readBody(req)
      if (pathname === '/api/engine/llm') {
        // 仅允许本机或同源页面（dev / preview / 云端部署域名）修改大模型配置，拒绝外站 Origin
        if (!isTrustedConfigOrigin(req)) throw new EngineError('仅允许本机或同源页面修改大模型配置', 403)
        sendJson(res, 200, saveLlmConfig(body))
        return true
      }
      if (pathname === '/api/engine/image-model') {
        if (!isTrustedConfigOrigin(req)) throw new EngineError('仅允许本机或同源页面修改图像模型配置', 403)
        sendJson(res, 200, saveImageConfig(body))
        return true
      }
      if (pathname === '/api/engine/search') {
        const query = String(body.query ?? '').trim()
        if (!query) throw new EngineError('缺少检索词 query')
        const started = Date.now()
        const r = await searchWeb(query, Math.min(Number(body.count) || 8, 10))
        sendJson(res, 200, {
          ok: true,
          provider: r.provider,
          providerLabel: r.providerLabel,
          relevant: r.relevant,
          degraded: r.degraded,
          warning: r.degraded ? '检索结果与检索词相关度低（所有可用搜索源均未返回更匹配的内容），请谨慎参考或配置 TAVILY_API_KEY / BOCHA_API_KEY' : undefined,
          query,
          tookMs: Date.now() - started,
          items: r.items,
        })
        return true
      }
      if (pathname === '/api/engine/topics') {
        const r = await generateTopics(body)
        sendJson(res, 200, r)
        return true
      }
      if (pathname === '/api/engine/article') {
        const r = await generateArticle(body)
        sendJson(res, 200, r)
        return true
      }
      if (pathname === '/api/engine/xhs') {
        const r = await generateXhsNote(body)
        sendJson(res, 200, r)
        return true
      }
      if (pathname === '/api/engine/image') {
        const r = await generateImage(body)
        sendJson(res, 200, r)
        return true
      }
    }
    sendJson(res, 404, { ok: false, error: '未知的引擎接口' })
    return true
  } catch (err) {
    const status = err instanceof EngineError ? err.status : 500
    sendJson(res, status, { ok: false, error: err?.message ?? '引擎内部错误' })
    return true
  }
}

/** Vite 插件：把引擎挂到 dev server 与 preview server 的最前面 */
export function enginePlugin() {
  const attach = (middlewares) => {
    middlewares.use((req, res, next) => {
      handleEngineRequest(req, res)
        .then((handled) => {
          if (!handled) next()
        })
        .catch((err) => {
          try {
            sendJson(res, 500, { ok: false, error: err?.message ?? '引擎内部错误' })
          } catch {
            /* ignore */
          }
        })
    })
  }
  return {
    name: 'content-engine',
    configureServer(server) {
      attach(server.middlewares)
    },
    configurePreviewServer(server) {
      attach(server.middlewares)
    },
  }
}

export const __test__ = {
  saveLlmConfig,
  saveImageConfig,
  isTrustedConfigOrigin,
  removeEnvLocal,
  upsertEnvLocal,
  pickBestItem,
  XHS_UGC_QUERIES,
  XHS_HOOKS,
  xhsSourceRank,
  filterDouyinHotWords,
  matchDouyinCategory,
  freshnessBonus,
  itemAgeDays,
  filterRecentItems,
  TOPIC_RECENCY_DAYS,
  TOPIC_DIRECTIONS,
  generateDirectionTopics,
  siteOf,
  isAuthoritative,
  cleanSearchTitle,
  extractKeywords,
  fitXhsTitle,
  fitBody,
  findBanned,
  findHardBanned,
  findSoftAdWords,
  buildWechatSystemPrompt,
  buildWechatUserPrompt,
  parseArticleContent,
  blocksFromOutput,
  draftWechatArticle,
  buildRuleXhsArticle,
  buildRuleCards,
  serverKnowledgeDrafts,
  SERVER_MODULES,
  SERVER_MODULE_KEYS,
  classifyServerModule,
  extractServerHighlights,
  buildRuleTopic,
  bodyToBlocks,
  cleanText,
  queryRelevance,
  isGenericPage,
  cjkBigrams,
}
