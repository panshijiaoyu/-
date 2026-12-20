/**
 * 场景化科普竖版配图 · 设计渲染器（1080×1440，3:4）
 * 用途：未配置图像模型 API 时的确定性兜底；也用于卡片无图时的设计底图。
 * 设计语言：深色渐变纸面 + 点阵纹理 + 场景矢量插画面板 + 大标题排版 + 栏目标识 + 页码。
 */

const W = 1080
const H = 1440

export const DESIGN_PALETTES = {
  'navy-gold': {
    label: '藏蓝鎏金',
    from: '#12233D',
    to: '#234570',
    ink: '#F5F0E6',
    accent: '#D8AE6A',
    panelA: '#274B78',
    panelB: '#16304F',
    glow: '#D8AE6A',
    ground: '#0E1C30',
  },
  'ink-teal': {
    label: '墨青薄荷',
    from: '#0D2A2B',
    to: '#155456',
    ink: '#F2FBF7',
    accent: '#6FD3B8',
    panelA: '#1B5A5C',
    panelB: '#0F3637',
    glow: '#6FD3B8',
    ground: '#08201F',
  },
  'crimson-cream': {
    label: '朱砂米白',
    from: '#FBF4E9',
    to: '#F1E1CB',
    ink: '#2B1B14',
    accent: '#C0392B',
    panelA: '#FFF9F0',
    panelB: '#F3E3CE',
    glow: '#E7A18F',
    ground: '#E4CFB4',
  },
  'violet-mist': {
    label: '暮紫薄雾',
    from: '#241B45',
    to: '#43307A',
    ink: '#F6F1FF',
    accent: '#F0B86E',
    panelA: '#4A3585',
    panelB: '#2A2052',
    glow: '#F0B86E',
    ground: '#180F33',
  },
  'forest-sand': {
    label: '松绿沙金',
    from: '#1B2A21',
    to: '#2C4C40',
    ink: '#F4F1E6',
    accent: '#E2C275',
    panelA: '#33584B',
    panelB: '#1E3329',
    glow: '#E2C275',
    ground: '#121E17',
  },
}

export const DESIGN_SCENES = ['city-finance', 'desk-study', 'exam-room', 'growth-stairs', 'data-chart', 'bank-hall']

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** 按"视觉宽度"换行：CJK 记 1，ASCII 记 0.55 */
function wrapText(text, maxUnits) {
  const lines = []
  String(text ?? '')
    .split('\n')
    .forEach((paragraph) => {
      const raw = paragraph.trim()
      if (!raw) return
      let line = ''
      let units = 0
      for (const ch of raw) {
        const w = /[\u0000-\u00ff]/.test(ch) ? 0.56 : 1
        if (units + w > maxUnits && line.length > 0) {
          lines.push(line)
          line = ch
          units = w
        } else {
          line += ch
          units += w
        }
      }
      if (line) lines.push(line)
    })
  return lines
}

/* ------------------------------------------------------------------ *
 * 场景插画（在 0..860 × 0..560 的局部坐标系内绘制，整体平移到面板内）
 * ------------------------------------------------------------------ */
function sceneCity(p) {
  const a = p.accent
  const win = p.ink
  const b = (x, y, w, h, o, r = 6) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${p.ground}" opacity="${o}"/>`
  const wins = (x, y, cols, rows) => {
    let s = ''
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        if ((r * 3 + c * 5 + x) % 4 === 0) continue
        s += `<rect x="${x + c * 22}" y="${y + r * 26}" width="10" height="14" rx="2" fill="${win}" opacity="${0.32 + ((r + c) % 3) * 0.16}"/>`
      }
    }
    return s
  }
  return `
    <circle cx="660" cy="150" r="84" fill="${a}" opacity="0.28"/>
    <circle cx="660" cy="150" r="56" fill="${a}" opacity="0.55"/>
    ${b(70, 300, 96, 220, 0.55)}${wins(82, 318, 3, 6)}
    ${b(180, 210, 120, 310, 0.72)}${wins(194, 230, 4, 9)}
    ${b(316, 330, 86, 190, 0.5)}${wins(328, 346, 3, 5)}
    ${b(420, 170, 132, 350, 0.82)}${wins(436, 192, 4, 10)}
    ${b(568, 290, 100, 230, 0.6)}${wins(580, 308, 3, 6)}
    ${b(684, 240, 104, 280, 0.7)}${wins(698, 260, 3, 8)}
    <rect x="0" y="500" width="860" height="60" fill="${p.ground}" opacity="0.85"/>
    <path d="M70 250 C 210 240, 300 200, 410 160 S 640 110, 790 70" fill="none" stroke="${a}" stroke-width="10" stroke-linecap="round" opacity="0.9"/>
    <path d="M754 58 L 806 64 L 776 104 Z" fill="${a}"/>
    <circle cx="410" cy="160" r="12" fill="${a}"/><circle cx="590" cy="108" r="10" fill="${a}" opacity="0.8"/>
  `
}

function sceneDesk(p) {
  const a = p.accent
  return `
    <polygon points="128,96 330,196 330,330 128,330" fill="${a}" opacity="0.16"/>
    <rect x="110" y="80" width="46" height="40" rx="14" fill="${a}"/>
    <path d="M133 120 L133 168" stroke="${a}" stroke-width="12" stroke-linecap="round"/>
    <rect x="150" y="400" width="580" height="24" rx="10" fill="${p.ground}"/>
    <rect x="186" y="424" width="26" height="110" fill="${p.ground}" opacity="0.8"/>
    <rect x="668" y="424" width="26" height="110" fill="${p.ground}" opacity="0.8"/>
    <rect x="360" y="250" width="250" height="150" rx="14" fill="${p.ground}"/>
    <rect x="378" y="268" width="214" height="104" rx="8" fill="${a}" opacity="0.35"/>
    <rect x="336" y="394" width="298" height="16" rx="8" fill="${p.ground}"/>
    <rect x="236" y="356" width="122" height="22" rx="6" fill="${p.ground}" opacity="0.75"/>
    <rect x="252" y="330" width="108" height="26" rx="6" fill="${p.ink}" opacity="0.28"/>
    <rect x="242" y="304" width="116" height="26" rx="6" fill="${a}" opacity="0.7"/>
    <rect x="614" y="360" width="58" height="40" rx="10" fill="${p.ink}" opacity="0.25"/>
    <path d="M672 372 q 26 4 0 20" fill="none" stroke="${p.ink}" stroke-width="8" opacity="0.25"/>
    <rect x="700" y="300" width="86" height="100" rx="10" fill="${a}" opacity="0.2"/>
    <path d="M722 326 h42 M722 348 h42 M722 370 h28" stroke="${a}" stroke-width="7" stroke-linecap="round"/>
    <circle cx="300" cy="250" r="12" fill="${a}" opacity="0.6"/>
  `
}

function sceneExam(p) {
  const a = p.accent
  return `
    <rect x="0" y="430" width="860" height="130" fill="${p.ground}" opacity="0.85"/>
    <circle cx="660" cy="140" r="78" fill="${p.ink}" opacity="0.16"/>
    <circle cx="660" cy="140" r="62" fill="none" stroke="${a}" stroke-width="10"/>
    <path d="M660 100 L660 142 L692 158" stroke="${a}" stroke-width="10" stroke-linecap="round" fill="none"/>
    <rect x="200" y="392" width="300" height="18" rx="9" fill="${p.ink}" opacity="0.3"/>
    <rect x="210" y="230" width="250" height="160" rx="16" fill="${p.ground}"/>
    <rect x="232" y="252" width="206" height="14" rx="7" fill="${p.ink}" opacity="0.4"/>
    <circle cx="262" cy="300" r="15" fill="none" stroke="${a}" stroke-width="7"/>
    <circle cx="316" cy="300" r="15" fill="none" stroke="${p.ink}" stroke-width="7" opacity="0.4"/>
    <circle cx="370" cy="300" r="15" fill="none" stroke="${p.ink}" stroke-width="7" opacity="0.4"/>
    <circle cx="262" cy="352" r="15" fill="none" stroke="${p.ink}" stroke-width="7" opacity="0.4"/>
    <circle cx="316" cy="352" r="15" fill="none" stroke="${a}" stroke-width="7"/>
    <circle cx="370" cy="352" r="15" fill="none" stroke="${p.ink}" stroke-width="7" opacity="0.4"/>
    <rect x="540" y="300" width="190" height="122" rx="14" fill="${p.ground}" opacity="0.9"/>
    <rect x="566" y="328" width="90" height="12" rx="6" fill="${a}" opacity="0.85"/>
    <rect x="566" y="356" width="138" height="10" rx="5" fill="${p.ink}" opacity="0.3"/>
    <rect x="566" y="380" width="110" height="10" rx="5" fill="${p.ink}" opacity="0.22"/>
    <circle cx="280" cy="208" r="34" fill="${a}"/>
    <path d="M264 208 l12 12 l22 -24" fill="none" stroke="${p.ground}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
    <g transform="rotate(38 740 330)">
      <rect x="716" y="250" width="44" height="170" rx="10" fill="${a}"/>
      <polygon points="716,420 760,420 738,470" fill="${p.ink}" opacity="0.75"/>
    </g>
  `
}

function sceneStairs(p) {
  const a = p.accent
  const step = (x, y, w, h, o) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${p.ground}" opacity="${o}"/>`
  return `
    <circle cx="716" cy="120" r="82" fill="${a}" opacity="0.3"/>
    ${step(60, 430, 150, 130, 0.45)}
    ${step(190, 360, 150, 200, 0.55)}
    ${step(320, 290, 150, 270, 0.65)}
    ${step(450, 220, 150, 340, 0.75)}
    ${step(580, 150, 190, 410, 0.85)}
    <path d="M600 150 L600 56" stroke="${a}" stroke-width="10" stroke-linecap="round"/>
    <path d="M600 64 L690 92 L600 118 Z" fill="${a}"/>
    <circle cx="404" cy="238" r="26" fill="${p.ink}"/>
    <rect x="384" y="268" width="40" height="62" rx="16" fill="${a}"/>
    <path d="M392 330 l-8 44 M416 330 l10 42" stroke="${p.ink}" stroke-width="12" stroke-linecap="round"/>
    <path d="M92 380 C 200 320, 300 270, 392 236" fill="none" stroke="${a}" stroke-width="8" stroke-dasharray="4 22" stroke-linecap="round" opacity="0.8"/>
  `
}

function sceneChart(p) {
  const a = p.accent
  const bars = [
    [140, 360, 70, 130, 0.4],
    [250, 320, 70, 170, 0.52],
    [360, 270, 70, 220, 0.66],
    [470, 210, 70, 280, 0.8],
    [580, 150, 70, 340, 0.95],
  ]
  return `
    <rect x="80" y="90" width="620" height="420" rx="28" fill="${p.ground}" opacity="0.45"/>
    ${bars.map(([x, y, w, h, o]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${a}" opacity="${o}"/>`).join('')}
    <path d="M150 320 L270 270 L380 222 L490 160 L620 104" fill="none" stroke="${p.ink}" stroke-width="10" stroke-linecap="round" opacity="0.85"/>
    <circle cx="270" cy="270" r="11" fill="${p.ink}"/><circle cx="380" cy="222" r="11" fill="${p.ink}"/>
    <circle cx="490" cy="160" r="11" fill="${p.ink}"/><circle cx="620" cy="104" r="14" fill="${a}"/>
    <circle cx="712" cy="380" r="66" fill="none" stroke="${a}" stroke-width="14"/>
    <path d="M760 428 L808 478" stroke="${a}" stroke-width="20" stroke-linecap="round"/>
    <circle cx="712" cy="380" r="42" fill="${a}" opacity="0.25"/>
    <circle cx="740" cy="140" r="34" fill="${a}" opacity="0.85"/>
    <circle cx="794" cy="186" r="28" fill="${a}" opacity="0.6"/>
  `
}

function sceneBank(p) {
  const a = p.accent
  const col = (x) => `<rect x="${x}" y="250" width="46" height="190" rx="8" fill="${p.ink}" opacity="0.3"/><rect x="${x - 10}" y="238" width="66" height="18" rx="6" fill="${a}" opacity="0.8"/><rect x="${x - 10}" y="440" width="66" height="16" rx="6" fill="${a}" opacity="0.8"/>`
  return `
    <polygon points="430,90 690,220 170,220" fill="${a}" opacity="0.85"/>
    <rect x="150" y="220" width="560" height="22" rx="8" fill="${p.ground}" opacity="0.8"/>
    ${col(196)}${col(310)}${col(424)}${col(538)}${col(644)}
    <rect x="130" y="456" width="600" height="26" rx="10" fill="${p.ground}" opacity="0.9"/>
    <rect x="170" y="482" width="520" height="20" rx="10" fill="${p.ground}" opacity="0.6"/>
    <circle cx="430" cy="164" r="34" fill="${p.ground}" opacity="0.85"/>
    <path d="M414 164 l12 12 l22 -24" fill="none" stroke="${a}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M760 300 l52 20 v50 c0 44 -22 74 -52 90 c-30 -16 -52 -46 -52 -90 v-50 z" fill="${p.ground}" opacity="0.85"/>
    <path d="M742 358 l14 14 l26 -28" fill="none" stroke="${a}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
  `
}

const SCENE_DRAWERS = {
  'city-finance': sceneCity,
  'desk-study': sceneDesk,
  'exam-room': sceneExam,
  'growth-stairs': sceneStairs,
  'data-chart': sceneChart,
  'bank-hall': sceneBank,
}

/**
 * 渲染一张完整的 3:4 设计卡片 SVG。
 * @param {{scene?:string, palette?:string, kind?:'cover'|'content'|'scene', title?:string, lines?:string[], badge?:string, footer?:string}} opts
 */
export function renderCardSvg(opts = {}) {
  const p = DESIGN_PALETTES[opts.palette] ?? DESIGN_PALETTES['navy-gold']
  const scene = SCENE_DRAWERS[opts.scene] ?? SCENE_DRAWERS['city-finance']
  const kind = opts.kind ?? 'content'
  const title = String(opts.title ?? '').trim() || '银行人考证与职业成长'
  const lines = (opts.lines ?? []).filter((l) => String(l).trim())
  const badge = opts.badge ?? '01'
  const footer = opts.footer ?? '银行人考证成长 · 知识卡片'
  const uid = 'g' + Math.abs(hashCode(title + opts.scene + opts.palette + kind))

  // 标题排版（基线按字号动态计算，保证大字号不会压到插画面板）
  const panel = kind === 'cover' ? { x: 96, y: 168, w: 888, h: 548, r: 48 } : { x: 96, y: 168, w: 888, h: 568, r: 48 }
  const panelBottom = panel.y + panel.h
  const titleUnits = title.split('\n').reduce((m, l) => Math.max(m, l.length), 0)
  const titleSize = kind === 'cover' ? (titleUnits <= 7 ? 116 : titleUnits <= 10 ? 98 : 84) : titleUnits <= 8 ? 92 : titleUnits <= 12 ? 80 : 70
  const titleMaxUnits = Math.floor((W - 192) / (titleSize * 1.0))
  const titleLines = wrapText(title, Math.max(5, titleMaxUnits)).slice(0, kind === 'cover' ? 3 : 2)
  const titleTop = panelBottom + 42 + Math.round(titleSize * 0.92)
  const titleLineH = Math.round(titleSize * 1.22)
  const titleBottom = titleTop + (titleLines.length - 1) * titleLineH + titleSize * 0.45
  const accentY = titleBottom + 46

  // 正文行（左侧圆点 + 悬挂缩进，避免换行后圆点错位）
  const bodyTop = accentY + 78
  const bodySize = kind === 'cover' ? 38 : 42
  const bodyMaxLines = Math.min(kind === 'cover' ? 2 : 4, kind === 'cover' && titleLines.length >= 3 ? 1 : 4)
  const bodyLines = []
  lines.forEach((l) => {
    wrapText(String(l), kind === 'cover' ? 21 : 20).forEach((wl, wi) => {
      if (bodyLines.length < bodyMaxLines) bodyLines.push({ first: wi === 0, text: wl })
    })
  })
  const bodySvg = bodyLines
    .map((l, i) => {
      const y = bodyTop + i * Math.round(bodySize * 1.62)
      const dot = l.first ? `<circle cx="106" cy="${y - 14}" r="6" fill="${p.accent}"/>` : ''
      return `${dot}<text x="${l.first ? 130 : 130}" y="${y}" font-size="${bodySize}" fill="${p.ink}" opacity="0.88" font-family="'Noto Sans SC','PingFang SC','Microsoft YaHei',sans-serif">${esc(l.text)}</text>`
    })
    .join('')

  const titleSvg = titleLines
    .map(
      (l, i) =>
        `<text x="96" y="${titleTop + i * titleLineH}" font-size="${titleSize}" font-weight="900" fill="${p.ink}" font-family="'Noto Serif SC','Songti SC','SimSun',serif" letter-spacing="2">${esc(l)}</text>`,
    )
    .join('')

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="${uid}bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${p.from}"/><stop offset="1" stop-color="${p.to}"/>
    </linearGradient>
    <linearGradient id="${uid}panel" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${p.panelA}"/><stop offset="1" stop-color="${p.panelB}"/>
    </linearGradient>
    <radialGradient id="${uid}glow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="${p.glow}" stop-opacity="0.5"/><stop offset="1" stop-color="${p.glow}" stop-opacity="0"/>
    </radialGradient>
    <pattern id="${uid}dots" width="36" height="36" patternUnits="userSpaceOnUse">
      <circle cx="4" cy="4" r="2.4" fill="${p.ink}" opacity="0.14"/>
    </pattern>
    <linearGradient id="${uid}fade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${p.from}" stop-opacity="0"/><stop offset="1" stop-color="${p.from}" stop-opacity="0.9"/>
    </linearGradient>
    <clipPath id="${uid}clip"><rect x="${panel.x}" y="${panel.y}" width="${panel.w}" height="${panel.h}" rx="${panel.r}"/></clipPath>
  </defs>

  <rect width="${W}" height="${H}" fill="url(#${uid}bg)"/>
  <rect width="${W}" height="${H}" fill="url(#${uid}dots)"/>
  <circle cx="930" cy="90" r="360" fill="url(#${uid}glow)"/>
  <circle cx="60" cy="1380" r="300" fill="url(#${uid}glow)" opacity="0.55"/>

  <!-- 顶部栏 -->
  <rect x="96" y="92" width="18" height="18" rx="5" fill="${p.accent}"/>
  <text x="132" y="110" font-size="28" fill="${p.ink}" opacity="0.82" letter-spacing="4" font-family="'Noto Sans SC','PingFang SC','Microsoft YaHei',sans-serif">${esc(footer)}</text>
  <rect x="${W - 196}" y="80" width="100" height="46" rx="23" fill="${p.accent}" opacity="0.95"/>
  <text x="${W - 146}" y="112" font-size="26" font-weight="700" fill="${p.from}" text-anchor="middle" font-family="'Noto Sans SC','PingFang SC','Microsoft YaHei',sans-serif">${esc(badge)}</text>

  <!-- 场景插画面板 -->
  <rect x="${panel.x}" y="${panel.y}" width="${panel.w}" height="${panel.h}" rx="${panel.r}" fill="url(#${uid}panel)" stroke="${p.accent}" stroke-opacity="0.35" stroke-width="3"/>
  <g clip-path="url(#${uid}clip)">
    <g transform="translate(${panel.x + 14} ${panel.y + 14})">${scene(p)}</g>
  </g>

  <!-- 标题与正文 -->
  ${titleSvg}
  <rect x="96" y="${accentY}" width="132" height="12" rx="6" fill="${p.accent}"/>
  ${bodySvg}

  <!-- 底部 -->
  <line x1="96" y1="1326" x2="${W - 96}" y2="1326" stroke="${p.ink}" stroke-opacity="0.22" stroke-width="2"/>
  <text x="96" y="1378" font-size="26" fill="${p.ink}" opacity="0.62" letter-spacing="2" font-family="'Noto Sans SC','PingFang SC','Microsoft YaHei',sans-serif">银行人考证成长</text>
  <text x="${W - 96}" y="1378" font-size="26" fill="${p.ink}" opacity="0.62" letter-spacing="2" text-anchor="end" font-family="'Noto Sans SC','PingFang SC','Microsoft YaHei',sans-serif">${kind === 'cover' ? '滑动查看 →' : '收藏 · 转给需要的同事'}</text>
</svg>`
}

function hashCode(str) {
  let h = 0
  for (let i = 0; i < str.length; i += 1) h = (Math.imul(31, h) + str.charCodeAt(i)) | 0 | 0
  return h
}
