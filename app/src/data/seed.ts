import type {
  Article,
  Block,
  BlockType,
  ComplianceWord,
  FactItem,
  ImageAsset,
  MetricRecord,
  PlatformRule,
  PublishRecord,
  RecordLog,
  Reference,
  Topic,
  TopicTemplate,
} from '../types'
import { uid } from '../lib/id'
import { dayOffset, dateTimeOffset, today } from '../lib/formatDate'
import { checkArticleCompliance } from '../lib/wordlist'
import { fingerprintArticle } from '../lib/hash'

export interface SeedData {
  articles: Article[]
  topics: Topic[]
  references: Reference[]
  publishRecords: PublishRecord[]
  metrics: MetricRecord[]
  recordLogs: RecordLog[]
  complianceWords: ComplianceWord[]
  platformRules: PlatformRule[]
  images: ImageAsset[]
  brand: { name: string; primary: string; accent: string; slogan: string }
  defaultStyleId: string
  aiLabelEnabled: boolean
  aiLabelTemplate: string
  topicRotation: number
}

/* ------------------------------------------------------------------ *
 * 合规词库种子（广告法极限词 / 金融禁语 / 导流违规 / 转化引导 / 虚假人设）
 * ------------------------------------------------------------------ */
export const COMPLIANCE_WORDS: ComplianceWord[] = [
  // 说明：不使用单字「最」作为词条（会误伤「最近 / 最后 / 最初」等日常表达），
  // 改为多字极限词，单字级极限表述由编辑人工判断。
  { word: '最强', group: '广告法极限词', level: 'warn' },
  { word: '最佳', group: '广告法极限词', level: 'warn' },
  { word: '最低价', group: '广告法极限词', level: 'warn' },
  { word: '最便宜', group: '广告法极限词', level: 'warn' },
  { word: '第一', group: '广告法极限词', level: 'block' },
  { word: '顶级', group: '广告法极限词', level: 'block' },
  { word: '100%', group: '广告法极限词', level: 'block' },
  { word: '绝对', group: '广告法极限词', level: 'block' },
  { word: '唯一', group: '广告法极限词', level: 'block' },
  { word: '史上最', group: '广告法极限词', level: 'warn' },
  { word: '国家级', group: '广告法极限词', level: 'warn' },

  { word: '保本保息', group: '金融禁语', level: 'block' },
  { word: '稳赚不赔', group: '金融禁语', level: 'block' },
  { word: '零风险', group: '金融禁语', level: 'block' },
  { word: '高收益', group: '金融禁语', level: 'block' },
  { word: '保本', group: '金融禁语', level: 'block' },
  { word: '无风险', group: '金融禁语', level: 'warn' },

  { word: '加微信', group: '导流违规', level: 'block' },
  { word: '私信领资料', group: '导流违规', level: 'block' },
  { word: '扫码加群', group: '导流违规', level: 'block' },
  { word: '扫码', group: '导流违规', level: 'warn' },

  { word: '免费领取', group: '转化引导', level: 'block' },
  { word: '限时免费', group: '转化引导', level: 'warn' },
  { word: '点击领取', group: '转化引导', level: 'warn' },

  { word: '包过', group: '虚假人设', level: 'block' },
  { word: '保过', group: '虚假人设', level: 'block' },
  { word: '内部渠道', group: '虚假人设', level: 'block' },
  { word: '官方指定', group: '虚假人设', level: 'warn' },
  { word: '速成', group: '虚假人设', level: 'warn' },
]

/* ------------------------------------------------------------------ *
 * 平台规则种子
 * ------------------------------------------------------------------ */
export const PLATFORM_RULES: PlatformRule[] = [
  {
    key: 'xhs.title.max',
    label: '笔记标题字数上限',
    value: '20',
    unit: '字',
    platform: 'xhs',
    source: '小红书创作服务平台 · 发布页提示',
    verifyStatus: 'verified',
    note: '超出会被截断，建议 16-20 字',
  },
  {
    key: 'xhs.body.max',
    label: '笔记正文字数上限',
    value: '1000',
    unit: '字符',
    platform: 'xhs',
    source: '小红书创作服务平台 · 发布页提示',
    verifyStatus: 'verified',
    note: '含换行与话题',
  },
  {
    key: 'xhs.cards.max',
    label: '图集图片数量上限',
    value: '18',
    unit: '张',
    platform: 'xhs',
    source: '小红书创作服务平台',
    verifyStatus: 'pending',
    note: '以发布页实时提示为准',
  },
  {
    key: 'xhs.ratio',
    label: '推荐封面比例',
    value: '3:4',
    unit: '',
    platform: 'xhs',
    source: '小红书创作服务平台 · 封面裁剪',
    verifyStatus: 'verified',
    note: '竖版 3:4，卡片按此尺寸渲染',
  },
  {
    key: 'xhs.tags.max',
    label: '话题标签数量上限',
    value: '10',
    unit: '个',
    platform: 'xhs',
    source: '小红书运营经验值',
    verifyStatus: 'pending',
    note: '过多会稀释权重，建议 5-8 个',
  },
  {
    key: 'wechat.title.max',
    label: '图文标题字数上限',
    value: '64',
    unit: '字',
    platform: 'wechat',
    source: '微信公众平台 · 图文编辑器',
    verifyStatus: 'verified',
    note: '超过 64 字在转发卡片显示不全',
  },
  {
    key: 'wechat.body.max',
    label: '正文长度上限',
    value: '50000',
    unit: '字',
    platform: 'wechat',
    source: '微信公众平台 · 图文编辑器',
    verifyStatus: 'verified',
    note: '实际建议控制在 3000 字以内',
  },
  {
    key: 'wechat.cover.ratio',
    label: '封面图比例',
    value: '2.35:1',
    unit: '',
    platform: 'wechat',
    source: '微信公众平台 · 封面设置',
    verifyStatus: 'verified',
    note: '首图 2.35:1，转发缩略图 1:1',
  },
]

/* ------------------------------------------------------------------ *
 * 选题生成模板池（本地规则生成选题，不调用任何外部 API）
 * ------------------------------------------------------------------ */
export const TOPIC_TEMPLATES: TopicTemplate[] = [
  {
    title: '2026 年银行从业资格考试日历：报名到拿证的 6 个节点',
    angle: '把全年考试节点做成一张时间表，帮读者一次性排完备考计划',
    category: '考证规划',
    platformFit: ['wechat', 'xhs'],
    baseScore: 93,
    reasons: [
      '搜索意图强：每年 3 月 / 8 月报名期，考证关键词搜索量抬升',
      '可结构化：时间轴 + 清单，公众号长文与小红书卡片都能装下',
      '转化路径清晰：文末自然承接备考计划表，不涉及导流',
    ],
    source: '选题模板池 · 考证日历',
  },
  {
    title: '校招进银行首年：先考哪本证，怎么排期',
    angle: '按岗位条线给校园新员工排序证书优先级，附轮岗期排期建议',
    category: '校招求职',
    platformFit: ['wechat', 'xhs'],
    baseScore: 91,
    reasons: [
      '受众明确：大三、大四与刚入职的新员工，决策焦虑集中',
      '痛点具体：时间碎、不知道该考什么，容易被收藏转发',
      '可沉淀系列：后续可延伸成「首年成长清单」系列',
    ],
    source: '选题模板池 · 校招',
  },
  {
    title: '柜员转岗客户经理：证书组合与简历写法',
    angle: '从柜面到营销岗的能力迁移，讲清证书如何与业绩案例绑定',
    category: '职业发展',
    platformFit: ['wechat', 'xhs'],
    baseScore: 86,
    reasons: [
      '转岗话题在银行内部社群讨论度高，容易引发评论互动',
      '带有方法论：证书 + 案例的双线写法，有实操价值',
      '适配小红书：可拆成 5-6 张卡片的清单体',
    ],
    source: '选题模板池 · 职业发展',
  },
  {
    title: '基金从业 vs 证券从业：银行人先考哪本更合适',
    angle: '对比两本证书的岗位适配度、考试结构、长期价值',
    category: '考证规划',
    platformFit: ['wechat', 'xhs'],
    baseScore: 90,
    reasons: [
      '经典对比题，长期有效，可持续获得搜索流量',
      '结论明确，读者愿意转发给同学比对',
      '两平台适配：长文讲透逻辑，卡片给结论',
    ],
    source: '选题模板池 · 证书对比',
  },
  {
    title: 'AFP 与 CFP：理财岗的投入产出怎么算',
    angle: '把培训费、备考时间、岗位回报放在一张表里算清楚',
    category: '职业发展',
    platformFit: ['wechat'],
    baseScore: 84,
    reasons: [
      '决策成本高的话题，读者需要算账式内容',
      '适合做表格与流程图，公众号阅读体验好',
      '注意合规：只做成本与路径说明，不做收益承诺',
    ],
    source: '选题模板池 · 进阶证书',
  },
  {
    title: '银行人的月度学习计划：每天 40 分钟怎么排',
    angle: '给在职考生一套可执行的轻量学习单元',
    category: '学习方法',
    platformFit: ['wechat', 'xhs'],
    baseScore: 82,
    reasons: [
      '低门槛方法论，收藏率高',
      '可复用系列：按月份做「计划模板」更新',
      '适配合规：不涉及任何承诺性表述',
    ],
    source: '选题模板池 · 学习方法',
  },
  {
    title: '从柜面到总行：3 年晋升路径上的 5 个关键动作',
    angle: '用时间轴拆解晋升节点，每个节点给一个可验证的动作',
    category: '职业发展',
    platformFit: ['wechat', 'xhs'],
    baseScore: 88,
    reasons: [
      '成长叙事天然有情绪价值，评论区容易沉淀真实经验',
      '结构清晰：5 个动作可拆 5 张卡片',
      '可延展为系列：不同条线的晋升路径',
    ],
    source: '选题模板池 · 晋升路径',
  },
  {
    title: '银行校招面试高频问题：从自我介绍到指标压力',
    angle: '给结构化回答框架，不讲空话',
    category: '校招求职',
    platformFit: ['xhs', 'wechat'],
    baseScore: 89,
    reasons: [
      '季节性刚需：秋招 9-11 月、春招 3-4 月',
      '天然清单体，适合小红书图集',
      '可沉淀题库，形成长期更新的栏目',
    ],
    source: '选题模板池 · 面试',
  },
  {
    title: '反洗钱与合规岗：内部转岗的能力与证书清单',
    angle: '合规条线的准入门槛与能力地图，适合想转中后台的读者',
    category: '岗位认知',
    platformFit: ['wechat'],
    baseScore: 80,
    reasons: [
      '细分选题竞争小，精准人群黏性高',
      '需要较多政策引用，适合做事实核查示范',
      '可承接后续的合规专题系列',
    ],
    source: '选题模板池 · 岗位认知',
  },
]

/* ------------------------------------------------------------------ *
 * 工具
 * ------------------------------------------------------------------ */
const bk = (type: BlockType, rest: Partial<Block> = {}): Block => ({ id: uid('bk'), type, ...rest })

const ft = (
  claim: string,
  sourceName: string,
  sourceUrl: string,
  status: FactItem['status'],
  anchor: string,
): FactItem => ({ id: uid('ft'), claim, sourceName, sourceUrl, status, anchor })

/* ------------------------------------------------------------------ *
 * 选题种子
 * ------------------------------------------------------------------ */
function buildTopics(): Topic[] {
  const t = today()
  return [
    {
      id: 'tp_fund_vs_sec',
      title: '基金从业 vs 证券从业：银行人先考哪本更合适',
      angle: '对比两本证书的岗位适配度、考试结构与长期价值，给出分条线的结论',
      score: 92,
      reasons: [
        '经典对比题，长期有搜索需求，每季度都有稳定流量',
        '结论明确可截图转发，评论区容易形成讨论',
        '两平台通用：长文讲逻辑，卡片给结论',
      ],
      platformFit: ['wechat', 'xhs'],
      status: 'pending',
      date: t,
      source: '今日推荐 · 证书对比',
      category: '考证规划',
    },
    {
      id: 'tp_campus_first_year',
      title: '校招进银行首年：先考哪本证，怎么排期',
      angle: '按条线拆分证书优先级，附轮岗期「碎片时间」排期表',
      score: 88,
      reasons: [
        '受众精准：大三到大四 + 入职半年内的新员工',
        '痛点明确：时间碎、信息杂，收藏率高',
        '可延伸成「首年成长清单」系列选题',
      ],
      platformFit: ['wechat', 'xhs'],
      status: 'pending',
      date: t,
      source: '今日推荐 · 校招',
      category: '校招求职',
    },
    {
      id: 'tp_teller_to_rm',
      title: '柜员转岗客户经理：证书组合与简历写法',
      angle: '把证书和真实业绩案例绑在一起讲，解决「只有证没有故事」的问题',
      score: 83,
      reasons: [
        '银行内部社群讨论度高，转岗话题自带互动',
        '方法论属性强：证书 + 案例双线写法',
        '天然适合小红书清单体，可拆 5-6 张卡片',
      ],
      platformFit: ['xhs', 'wechat'],
      status: 'pending',
      date: t,
      source: '今日推荐 · 职业发展',
      category: '职业发展',
    },
    {
      id: 'tp_monthly_plan',
      title: '银行人的月度学习计划：每天 40 分钟怎么排',
      angle: '给在职考生一套可执行的轻量学习单元与月度节奏',
      score: 90,
      reasons: ['低门槛方法论，收藏率高', '可按月复用，形成固定栏目', '不涉及任何承诺性表述，合规安全'],
      platformFit: ['wechat', 'xhs'],
      status: 'adopted',
      date: dayOffset(-1),
      source: '选题模板池 · 学习方法',
      category: '学习方法',
    },
    {
      id: 'tp_afp_cfp',
      title: 'AFP 与 CFP：理财岗的投入产出怎么算',
      angle: '把培训费用、备考时间与岗位回报放在一张表里算清楚',
      score: 86,
      reasons: ['决策成本高，读者需要算账式内容', '适合表格与流程图，长文阅读体验好'],
      platformFit: ['wechat'],
      status: 'adopted',
      date: dayOffset(-2),
      source: '选题模板池 · 进阶证书',
      category: '职业发展',
    },
    {
      id: 'tp_interview_intro',
      title: '银行面试自我介绍：3 分钟模板拆解',
      angle: '把自我介绍拆成四段结构，每段给可替换的句式',
      score: 74,
      reasons: ['竞争激烈，同类内容偏多', '需要差异化样本才能起量'],
      platformFit: ['xhs'],
      status: 'ignored',
      date: dayOffset(-2),
      source: '选题模板池 · 面试',
      category: '校招求职',
    },
  ]
}

/* ------------------------------------------------------------------ *
 * 文章种子（覆盖 6 种状态，含 2 篇小红书版）
 * ------------------------------------------------------------------ */
function buildArticles(): Article[] {
  const created = dateTimeOffset(-4)
  const updated = dateTimeOffset(-1)

  // ---------- A1：公众号 · 草稿（事实未核全，用于演示阻断） ----------
  const a1Blocks: Block[] = [
    bk('paragraph', {
      text: '很多同学问，进银行到底该先考基金从业还是证券从业。两个考试的报名门槛都不高，但在岗位适配度上差别不小 [src:1]。',
    }),
    bk('heading', { text: '两本证书在银行体系里的分量不同' }),
    bk('list', {
      items: [
        '基金从业：银行理财、代销基金、财富管理条线的常见准入要求 [src:1]',
        '证券从业：涉及证券经纪、投顾类业务的岗位更看重 [src:3]',
        '共同点：考试以单选题为主，分科通过，成绩有效期各自独立',
      ],
    }),
    bk('quote', { text: '证书不是通行证。它的作用是在同等条件下，让别人更快相信你懂这块业务。' }),
    bk('callout', {
      text: '提示：报考条件、考试场次与大纲，请以中国证券投资基金业协会、中国证券业协会当年公告为准。',
    }),
    bk('divider'),
    bk('heading', { text: '从岗位出发的排序建议' }),
    bk('paragraph', {
      text: '如果你已经确定去理财条线，基金从业的投入产出更直接；如果目标是券商或对投顾方向感兴趣，证券从业的两科能帮你先搭起业务语言的基础。',
    }),
    bk('paragraph', {
      text: '两类考试的备考周期可以按月估算：按每天 40 分钟计算，单科通常需要 4 到 6 周 [src:2]。',
    }),
    bk(
      'image',
      { caption: '条线 × 证书 的优先级矩阵（示意图，待替换为自制图）' },
    ),
  ]
  const a1Facts: FactItem[] = [
    ft(
      '银行理财、代销条线普遍将基金从业资格作为岗位准入要求',
      '中国证券投资基金业协会',
      'https://www.amac.org.cn/',
      'verified',
      '[src:1]',
    ),
    ft(
      '按每天 40 分钟计算，单科备考通常需要 4 到 6 周',
      '中国银行业协会 · 备考指引（待核对原文）',
      'https://www.china-cba.net/',
      'unverified',
      '[src:2]',
    ),
    ft(
      '证券从业资格考试分科通过，单科成绩长期有效',
      '中国证券业协会',
      'https://www.sac.net.cn/',
      'verified',
      '[src:3]',
    ),
  ]

  // ---------- A2：公众号 · 已人工复核 ----------
  const a2Blocks: Block[] = [
    bk('paragraph', {
      text: '校招进银行之后，培训期和轮岗期会把时间切得很碎。证书要考，但不能瞎考：先看岗位，再排时间。',
    }),
    bk('heading', { text: '先把时间线摊开' }),
    bk('list', {
      items: [
        '前 2 个月：适应轮岗节奏，只做信息收集与规划，不盲目报名',
        '第 3 到 6 个月：拿下与所在条线直接相关的入门证书',
        '半年之后：按定岗结果，再考虑进阶证书与培训项目 [src:3]',
      ],
    }),
    bk('quote', { text: '排期不是把日程填满，而是让每个阶段只做一件确定的事。' }),
    bk('heading', { text: '三档优先级怎么排' }),
    bk('paragraph', {
      text: '按重要程度排下来是这样：岗位准入类优先，业务拓展类其次，加分项类放在还有余力的时候。准入类证书直接关系到你能不能上手做业务，业务拓展类决定你做得顺不顺，加分项类只在竞聘与转岗时起作用 [src:1]。',
    }),
    bk('callout', {
      text: '不要一次报三科。轮岗期临时安排多，报名前先和带教老师确认接下来的排班。',
    }),
    bk('divider'),
    bk('paragraph', {
      text: '如果你已经被分到理财条线，基金从业基本绕不开；如果去对公条线，银行业专业人员职业资格（初级）里的法律法规与综合能力科目更实用 [src:1]。',
    }),
    bk('image', { caption: '轮岗期备考节奏：先摸清排班，再定考试科目' }),
    bk('heading', { text: '几点提醒' }),
    bk('paragraph', {
      text: '考试大纲与场次安排每年会有微调，报名前请到官方渠道核对当年公告 [src:2]。具体到某个分行是否有内部激励政策，以所在单位人力部门的说明为准。',
    }),
  ]
  const a2Facts: FactItem[] = [
    ft(
      '银行业专业人员职业资格考试（初级）设《银行业法律法规与综合能力》等科目',
      '中国银行业协会',
      'https://www.china-cba.net/',
      'verified',
      '[src:1]',
    ),
    ft(
      '考试大纲与场次安排每年调整，以官方当年公告为准',
      '中国银行业协会',
      'https://www.china-cba.net/',
      'verified',
      '[src:2]',
    ),
    ft(
      '银行校招新员工通常有 3 到 6 个月的轮岗与培训期',
      '行业公开招聘简章汇总',
      'https://www.china-cba.net/',
      'verified',
      '[src:3]',
    ),
  ]

  // ---------- A3：小红书 · 事实已核 ----------
  const a3Blocks: Block[] = [
    bk('paragraph', { text: '从柜面转客户经理，考核的东西全变了：不只是会不会办业务，而是能不能带来客户。' }),
    bk('heading', { text: '优先补的三张证' }),
    bk('list', {
      items: [
        '基金从业：代销类业务的基础门槛 [src:1]',
        '银行业专业人员职业资格（初级）：信贷与合规的通用语言',
        'AFP：理财条线进阶的加分项，需先完成授权培训 [src:2]',
      ],
    }),
    bk('quote', { text: '转岗面试里，证书只占一句话，剩下的靠案例。' }),
    bk('paragraph', {
      text: '建议把证书和一件真实的小事绑在一起讲：你帮谁解决过什么问题，结果如何。',
    }),
  ]
  const a3Facts: FactItem[] = [
    ft('基金从业资格是银行代销类业务的基础门槛', '中国证券投资基金业协会', 'https://www.amac.org.cn/', 'verified', '[src:1]'),
    ft('AFP 需先完成授权培训并通过考试', '中国金融理财标准委员会', 'https://www.cfps.org.cn/', 'verified', '[src:2]'),
  ]

  // ---------- A4：公众号 · 可发布 ----------
  const a4Blocks: Block[] = [
    bk('paragraph', {
      text: '工作日能挤出来的整块时间，往往只有晚上那 40 分钟。把它固定下来，比周末突击更有效。',
    }),
    bk('heading', { text: '一个月的节奏' }),
    bk('list', {
      items: [
        '第 1 周：过一遍考纲，标出不熟悉的三章',
        '第 2 到 3 周：按章刷题，错题当天回看',
        '第 4 周：整卷模拟只做两套，把错因写下来',
      ],
    }),
    bk('paragraph', { text: '这套节奏来自在职考生的经验分享，具体进度要按你的基础调整 [src:1]。' }),
    bk('quote', { text: '计划的价值不在完美，而在明天还能继续。' }),
    bk('callout', { text: '如果这周加班超过三天，把当周任务减半，不要整周放弃。' }),
    bk('divider'),
    bk('paragraph', { text: '报名与考试安排请以官方公告为准 [src:2]。' }),
  ]
  const a4Facts: FactItem[] = [
    ft('在职考生普遍采用「工作日 40 分钟 + 周末整卷」的备考节奏', '行业公开经验分享汇总', 'https://www.china-cba.net/', 'verified', '[src:1]'),
    ft('报名与考试安排以官方公告为准', '中国银行业协会', 'https://www.china-cba.net/', 'verified', '[src:2]'),
  ]

  // ---------- A5：公众号 · 已排期 ----------
  const a5Blocks: Block[] = [
    bk('paragraph', {
      text: 'AFP 与 CFP 是理财条线常被提到的两张证书。要不要考，先算清楚三笔账：钱、时间、岗位回报。',
    }),
    bk('heading', { text: '三笔账怎么算' }),
    bk('list', {
      items: [
        '钱的账：授权培训与考试费用属于一次性投入',
        '时间的账：在职备考通常要占用 2 到 4 个月的业余时间',
        '回报的账：更多体现在竞聘资格与客户信任度上，不是即时回报 [src:1]',
      ],
    }),
    bk('quote', { text: '把证书当成能力证明，而不是收入承诺。' }),
    bk('paragraph', { text: '报名条件与培训安排，以中国金融理财标准委员会的官方说明为准。' }),
  ]
  const a5Facts: FactItem[] = [
    ft('AFP / CFP 的培训与考试由中国金融理财标准委员会组织', '中国金融理财标准委员会', 'https://www.cfps.org.cn/', 'verified', '[src:1]'),
  ]

  // ---------- A6：公众号 · 已发布 ----------
  const a6Blocks: Block[] = [
    bk('paragraph', {
      text: '从柜面到总行，三年时间够不够？够，但前提是你在每个节点都拿到了能证明自己的东西。',
    }),
    bk('heading', { text: '这一年该做的动作' }),
    bk('list', {
      items: [
        '先把手上的业务做到不出错，再谈横向发展',
        '主动接一件没人愿意接的活，把它做成可量化的结果',
        '把结果写成一页纸的复盘，发给你的直属上级',
      ],
    }),
    bk('quote', { text: '晋升这件事，评审看的从来不是苦劳，而是可被验证的结果。' }),
    bk('divider'),
    bk('paragraph', { text: '内部竞聘的资格条件由各单位人力部门发布，本文只做通用路径参考 [src:1]。' }),
  ]
  const a6Facts: FactItem[] = [
    ft('银行内部竞聘的资格条件由各单位人力部门发布', '行业公开招聘与竞聘公告汇总', 'https://www.china-cba.net/', 'verified', '[src:1]'),
  ]

  // ---------- A7：小红书 · 已发布 ----------
  const a7Blocks: Block[] = [
    bk('paragraph', { text: '银行校招面试的问题其实很集中，准备好框架比背答案有用。' }),
    bk('heading', { text: '三个高频方向' }),
    bk('list', {
      items: [
        '为什么选银行：讲清你了解这家银行的哪块业务',
        '抗压能力：用一个具体场景讲你怎么扛住指标',
        '团队协作：讲你如何协调一个意见不一致的小组',
      ],
    }),
    bk('paragraph', { text: '面试流程与环节以各分行当年通知为准 [src:1]。' }),
  ]
  const a7Facts: FactItem[] = [
    ft('银行校招面试环节由各分行自行组织，流程以通知为准', '行业公开招聘简章汇总', 'https://www.china-cba.net/', 'verified', '[src:1]'),
  ]

  const drafts: Article[] = [
    {
      id: 'ar_fund_vs_sec',
      title: '基金从业 vs 证券从业：银行人先考哪本更合适',
      platform: 'wechat',
      topicId: 'tp_fund_vs_sec',
      blocks: a1Blocks,
      styleId: 'business-classic',
      status: 'DRAFT',
      facts: a1Facts,
      returnCount: 0,
      aiLabel: true,
      createdAt: created,
      updatedAt: updated,
    },
    {
      id: 'ar_campus_first_year',
      title: '校招进银行首年：先考哪本证，怎么排期',
      platform: 'wechat',
      topicId: 'tp_campus_first_year',
      blocks: a2Blocks,
      styleId: 'academic-rigor',
      status: 'HUMAN_REVIEWED',
      facts: a2Facts,
      returnCount: 0,
      aiLabel: true,
      createdAt: dateTimeOffset(-5),
      updatedAt: dateTimeOffset(-1),
    },
    {
      id: 'ar_teller_to_rm',
      title: '柜员转岗客户经理的证书清单',
      platform: 'xhs',
      topicId: 'tp_teller_to_rm',
      blocks: a3Blocks,
      styleId: 'vibrant-youth',
      status: 'FACT_CHECKED',
      facts: a3Facts,
      returnCount: 0,
      aiLabel: true,
      xhs: {
        tags: ['银行人', '考证规划', '柜员转岗', '职业发展', '金融证书'],
        coverTitle: '柜员转岗客户经理\n先补这 3 张证',
      },
      createdAt: dateTimeOffset(-3),
      updatedAt: dateTimeOffset(-1),
    },
    {
      id: 'ar_monthly_plan',
      title: '银行人的月度学习计划：每天 40 分钟怎么排',
      platform: 'wechat',
      topicId: 'tp_monthly_plan',
      blocks: a4Blocks,
      styleId: 'elegant-reading',
      status: 'READY',
      facts: a4Facts,
      returnCount: 0,
      aiLabel: true,
      createdAt: dateTimeOffset(-2),
      updatedAt: dateTimeOffset(-1),
    },
    {
      id: 'ar_afp_cfp',
      title: 'AFP 与 CFP：理财岗的投入产出怎么算',
      platform: 'wechat',
      topicId: 'tp_afp_cfp',
      blocks: a5Blocks,
      styleId: 'minimal-luxury',
      status: 'SCHEDULED',
      facts: a5Facts,
      returnCount: 0,
      aiLabel: true,
      createdAt: dateTimeOffset(-4),
      updatedAt: dateTimeOffset(-1),
    },
    {
      id: 'ar_branch_to_hq',
      title: '从柜面到总行：3 年晋升路径上的 5 个关键动作',
      platform: 'wechat',
      blocks: a6Blocks,
      styleId: 'business-classic',
      status: 'PUBLISHED',
      facts: a6Facts,
      returnCount: 0,
      aiLabel: true,
      createdAt: dateTimeOffset(-9),
      updatedAt: dateTimeOffset(-3),
      shareToken: 's2026banker',
    },
    {
      id: 'ar_interview_20',
      title: '银行面试高频问题：附回答框架',
      platform: 'xhs',
      blocks: a7Blocks,
      styleId: 'tech-future',
      status: 'PUBLISHED',
      facts: a7Facts,
      returnCount: 0,
      aiLabel: true,
      xhs: {
        tags: ['银行面试', '校招', '银行人', '求职干货'],
        coverTitle: '银行面试\n三个高频方向',
      },
      createdAt: dateTimeOffset(-7),
      updatedAt: dateTimeOffset(-5),
    },
  ]

  return drafts.map((a) => {
    const withCompliance: Article = {
      ...a,
      compliance: checkArticleCompliance(a, COMPLIANCE_WORDS),
    }
    return {
      ...withCompliance,
      fingerprint: fingerprintArticle(withCompliance),
    }
  })
}

/* ------------------------------------------------------------------ *
 * 参考情报种子（公众号 / 小红书 各半）
 * ------------------------------------------------------------------ */
function buildReferences(): Reference[] {
  return [
    {
      id: 'rf_wx_1',
      title: '银行从业资格考试，两个科目这样搭配更省时间',
      platform: 'wechat',
      likes: 1280,
      collects: 2460,
      comments: 96,
      score: 91,
      tags: ['银行从业', '备考', '考证规划'],
      summary: '用「先法规后实务」的搭配逻辑讲清两科的先后顺序，并用三段式小节承接教材目录。',
      credibility: '示例数据',
      angleSuggest: '把「科目搭配」换成「岗位 × 科目」的矩阵，讲清楚不同条线该报哪一科。',
    },
    {
      id: 'rf_wx_2',
      title: '校招进银行后，我在轮岗期做对了三件事',
      platform: 'wechat',
      likes: 860,
      collects: 1420,
      comments: 74,
      score: 84,
      tags: ['校招', '轮岗', '职业成长'],
      summary: '第一人称叙事，按时间顺序串起三个动作，结尾用一句话总结方法论。',
      credibility: '示例数据',
      angleSuggest: '改写成「时间轴清单体」，每段时间只给一个动作，适配小红书卡片。',
    },
    {
      id: 'rf_wx_3',
      title: '银行岗位解析：柜面、对公、零售分别需要什么证',
      platform: 'wechat',
      likes: 2140,
      collects: 3810,
      comments: 152,
      score: 93,
      tags: ['岗位解析', '证书', '银行人'],
      summary: '三条条线平行对比，每段以一句结论开头，表格承接细节，适合长文阅读。',
      credibility: '公开数据',
      angleSuggest: '拆成 3 篇分条线单篇，每篇配一张卡片图集，形成系列化选题。',
    },
    {
      id: 'rf_wx_4',
      title: '在职备考的 90 天节奏表',
      platform: 'wechat',
      likes: 640,
      collects: 1980,
      comments: 43,
      score: 82,
      tags: ['学习方法', '时间管理'],
      summary: '以周为单位拆解任务，配一张节奏表，重点在「完不成时如何缩量」。',
      credibility: '示例数据',
      angleSuggest: '把 90 天改成「月度循环」，更适合持续更新，读者可按月收藏。',
    },
    {
      id: 'rf_xhs_1',
      title: '柜员转客户经理，我先补了这三张证',
      platform: 'xhs',
      likes: 3400,
      collects: 5200,
      comments: 210,
      score: 90,
      tags: ['银行人', '柜员转岗', '证书清单'],
      summary: '封面用「3 张证」做钩子，正文每张卡片讲一张证，结论前置，适合图文滑动。',
      credibility: '公开数据',
      angleSuggest: '同一角度换成「转岗失败的两个原因」，用反例叙事做差异。',
    },
    {
      id: 'rf_xhs_2',
      title: '银行面试被问到指标压力，我是这么答的',
      platform: 'xhs',
      likes: 2100,
      collects: 3100,
      comments: 168,
      score: 86,
      tags: ['银行面试', '校招', '答题框架'],
      summary: '给出「承认—拆解—行动」三段式回答框架，配两段口语化示范。',
      credibility: '示例数据',
      angleSuggest: '扩展成 5 个高频问题的框架合集，用 6 张卡片一条笔记发完。',
    },
    {
      id: 'rf_xhs_3',
      title: '每天 40 分钟，两个月过一门金融证书',
      platform: 'xhs',
      likes: 4200,
      collects: 6400,
      comments: 240,
      score: 94,
      tags: ['备考日常', '金融证书', '时间管理'],
      summary: '时间表 + 截图式记录，真实感强；注意避免承诺性表述与任何「包过」暗示。',
      credibility: '公开数据',
      angleSuggest: '只更换为「考试日历」角度，强调节点而不是承诺。',
    },
    {
      id: 'rf_xhs_4',
      title: '银行新人的第一份工作清单，我打印贴桌前',
      platform: 'xhs',
      likes: 1500,
      collects: 2700,
      comments: 88,
      score: 79,
      tags: ['银行新人', '职场清单'],
      summary: '清单体笔记，10 条以内，每条不超过 20 字，封面统一底色。',
      credibility: '示例数据',
      angleSuggest: '改写为「首年成长清单」，把清单与证书排期绑定，形成连续性内容。',
    },
  ]
}

/* ------------------------------------------------------------------ *
 * 发布记录 / 数据记录 / 记录流水
 * ------------------------------------------------------------------ */
function buildPublishRecords(): PublishRecord[] {
  return [
    {
      id: uid('pb'),
      articleId: 'ar_afp_cfp',
      platform: 'wechat',
      title: 'AFP 与 CFP：理财岗的投入产出怎么算',
      scheduledAt: `${dayOffset(1)} 09:00`,
      status: 'scheduled',
      exportType: 'wechat-html',
    },
    {
      id: uid('pb'),
      articleId: 'ar_branch_to_hq',
      platform: 'wechat',
      title: '从柜面到总行：3 年晋升路径上的 5 个关键动作',
      publishedAt: `${dayOffset(-3)} 08:30`,
      status: 'published',
      exportType: 'wechat-html',
    },
    {
      id: uid('pb'),
      articleId: 'ar_interview_20',
      platform: 'xhs',
      title: '银行面试高频问题：附回答框架',
      publishedAt: `${dayOffset(-5)} 20:10`,
      status: 'published',
      exportType: 'xhs-html',
    },
  ]
}

function buildMetrics(): MetricRecord[] {
  const rows: MetricRecord[] = []
  const push = (
    articleId: string | undefined,
    title: string,
    platform: MetricRecord['platform'],
    offset: number,
    fields: Record<string, number>,
  ) => {
    rows.push({ id: uid('mr'), articleId, title, platform, date: dayOffset(offset), fields })
  }

  // 公众号：已发布文章 + 一篇历史文章
  const wxSeed: Array<[number, number, number, number, number]> = [
    [-6, 1420, 62, 28, 11],
    [-5, 1860, 84, 36, 16],
    [-4, 2240, 96, 44, 19],
    [-3, 2680, 118, 52, 24],
    [-2, 3020, 131, 61, 27],
  ]
  wxSeed.forEach(([offset, reads, likes, shares, followers], i) => {
    push('ar_branch_to_hq', '从柜面到总行：3 年晋升路径上的 5 个关键动作', 'wechat', offset, {
      reads: reads + i * 30,
      likes,
      shares,
      followers,
    })
  })
  push(undefined, '银行从业资格证考什么：两科结构一次讲清', 'wechat', -4, {
    reads: 980,
    likes: 44,
    shares: 19,
    followers: 8,
  })
  push(undefined, '银行从业资格证考什么：两科结构一次讲清', 'wechat', -2, {
    reads: 1190,
    likes: 51,
    shares: 22,
    followers: 10,
  })

  // 小红书：已发布笔记 + 一篇历史笔记
  const xhsSeed: Array<[number, number, number, number, number]> = [
    [-5, 1640, 186, 42, 128],
    [-4, 2180, 232, 55, 164],
    [-3, 2760, 271, 63, 208],
    [-2, 3210, 318, 71, 246],
  ]
  xhsSeed.forEach(([offset, views, likes, comments, collects]) => {
    push('ar_interview_20', '银行面试高频问题：附回答框架', 'xhs', offset, {
      views,
      likes,
      comments,
      collects,
    })
  })
  push(undefined, '柜员转岗要不要考 AFP？', 'xhs', -3, { views: 1260, likes: 142, comments: 26, collects: 98 })
  push(undefined, '柜员转岗要不要考 AFP？', 'xhs', -1, { views: 1680, likes: 180, comments: 31, collects: 132 })

  return rows
}

function buildRecordLogs(): RecordLog[] {
  return [
    {
      id: uid('lg'),
      time: dateTimeOffset(-62, -3),
      type: '系统',
      title: '初始化内容运营平台：导入 6 套排版风格与合规词库',
      status: '已完成',
      operator: '管理员',
    },
    {
      id: uid('lg'),
      time: dateTimeOffset(-55),
      type: '文章',
      title: '创建文章：银行从业资格证考什么：两科结构一次讲清',
      status: '已完成',
      operator: '编辑部',
    },
    {
      id: uid('lg'),
      time: dateTimeOffset(-41, -2),
      type: '发布',
      title: '公众号发布：银行从业资格证考什么：两科结构一次讲清',
      status: '已完成',
      operator: '编辑部',
    },
    {
      id: uid('lg'),
      time: dateTimeOffset(-6, -2),
      type: '选题',
      title: '生成今日 3 条爆款选题推荐（考证规划 / 校招求职 / 职业发展）',
      status: '已完成',
      operator: '系统',
    },
    {
      id: uid('lg'),
      time: dateTimeOffset(-5),
      type: '文章',
      title: '创建设为「校招进银行首年：先考哪本证，怎么排期」',
      status: '已完成',
      operator: '编辑部',
    },
    {
      id: uid('lg'),
      time: dateTimeOffset(-5),
      type: '核查',
      title: '事实核查通过：3 / 3 论断已绑定权威来源',
      status: '已完成',
      operator: '编辑部',
    },
    {
      id: uid('lg'),
      time: dateTimeOffset(-4),
      type: '合规',
      title: '合规预检通过：未命中禁语词库',
      status: '已完成',
      operator: '系统',
    },
    {
      id: uid('lg'),
      time: dateTimeOffset(-4),
      type: '复核',
      title: '人工复核通过：校招进银行首年（已记录复核人）',
      status: '已完成',
      operator: '审核人 A',
    },
    {
      id: uid('lg'),
      time: dateTimeOffset(-3),
      type: '发布',
      title: '公众号发布：从柜面到总行：3 年晋升路径上的 5 个关键动作',
      status: '已完成',
      operator: '编辑部',
    },
    {
      id: uid('lg'),
      time: dateTimeOffset(-3),
      type: '数据',
      title: '录入公众号数据：阅读 / 点赞 / 在看·分享 / 涨粉',
      status: '已完成',
      operator: '数据组',
    },
    {
      id: uid('lg'),
      time: dateTimeOffset(-2),
      type: '发布',
      title: '小红书发布：银行面试高频问题：附回答框架',
      status: '已完成',
      operator: '编辑部',
    },
    {
      id: uid('lg'),
      time: dateTimeOffset(-1),
      type: '选题',
      title: '忽略选题：银行面试自我介绍 3 分钟模板',
      status: '已忽略',
      operator: '编辑部',
    },
    {
      id: uid('lg'),
      time: dateTimeOffset(-1, 1),
      type: '合规',
      title: '合规预检阻断：草稿命中高危词 1 处（已提示修改）',
      status: '已阻断',
      operator: '系统',
    },
    {
      id: uid('lg'),
      time: dateTimeOffset(0, -3),
      type: '核查',
      title: '待处理：基金从业 vs 证券从业 仍有 1 条论断未核实',
      status: '待处理',
      operator: '编辑部',
    },
    {
      id: uid('lg'),
      time: dateTimeOffset(0, -1),
      type: '系统',
      title: '系统设置：合规词库与平台规则已同步',
      status: '已完成',
      operator: '管理员',
    },
  ]
}

function buildImages(): ImageAsset[] {
  return [
    { id: uid('img'), url: 'https://picsum.photos/seed/wxops-cover-01/900/500', name: '封面 · 商务藏蓝', createdAt: dateTimeOffset(-6) },
    { id: uid('img'), url: 'https://picsum.photos/seed/wxops-cert-02/900/500', name: '配图 · 证书与笔记本', createdAt: dateTimeOffset(-4) },
    { id: uid('img'), url: 'https://picsum.photos/seed/wxops-desk-03/900/500', name: '配图 · 备考书桌', createdAt: dateTimeOffset(-2) },
  ]
}

/* ------------------------------------------------------------------ *
 * 组装种子数据
 * ------------------------------------------------------------------ */
export function buildSeedData(): SeedData {
  const articles = buildArticles()
  const images = buildImages()
  const logs = buildRecordLogs()
  // 种子时间统一按当前时间生成，保证「今日推荐」在首次打开时就是今天的
  return {
    articles,
    topics: buildTopics(),
    references: buildReferences(),
    publishRecords: buildPublishRecords(),
    metrics: buildMetrics(),
    recordLogs: logs,
    complianceWords: COMPLIANCE_WORDS,
    platformRules: PLATFORM_RULES,
    images,
    brand: {
      name: '银行人考证与职业成长',
      primary: '#1F3A5F',
      accent: '#C9A063',
      slogan: '让每一本证书都算数',
    },
    defaultStyleId: 'business-classic',
    aiLabelEnabled: true,
    aiLabelTemplate: '本文由 AI 辅助生成，{state}。',
    topicRotation: 3,
  }
}

/** 生成一条"示例数据"统一标注文案（UI 上轻量展示，避免与真实数据混淆） */
export const SAMPLE_TAG = '示例数据'
