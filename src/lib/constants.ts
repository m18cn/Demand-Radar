import type { RequirementStatus, ScoreKey, SourceType } from '@/types/requirement'
import type {
  ConfidenceLevel,
  EvidenceLevel,
  EvidenceSourceType,
  EvidenceStance,
  EvidenceType,
} from '@/types/evidence'
import type {
  DecisionOutcome,
  ResearchStage,
  ResearchStageStatus,
} from '@/types/research'

export const STATUS_LABELS: Record<RequirementStatus, string> = {
  inbox: 'Inbox',
  researching: 'Researching',
  validated: 'Validated',
  mvp: 'MVP',
  rejected: 'Rejected',
}

export const STATUS_ORDER: RequirementStatus[] = [
  'inbox',
  'researching',
  'validated',
  'mvp',
  'rejected',
]

export const SOURCE_LABELS: Record<SourceType, string> = {
  xiaohongshu: '小红书',
  zhihu: '知乎',
  bilibili: 'B 站',
  github: 'GitHub',
  reddit: 'Reddit',
  job: '工作',
  ecommerce: '电商',
  app: 'App',
  wechat: '微信',
  other: '其他',
}

export const SCORE_LABELS: Record<ScoreKey, string> = {
  frequency: '出现频率',
  pain: '痛点强度',
  willingnessToPay: '付费意愿',
  marketDemand: '市场需求',
  feasibility: '可实现性',
}

export const SCORE_DESCRIPTIONS: Record<ScoreKey, string> = {
  frequency: '这个需求被提及的频率有多高？',
  pain: '用户当前的痛点有多痛？',
  willingnessToPay: '用户愿意为解决方案付多少钱？',
  marketDemand: '潜在市场规模与需求有多大？',
  feasibility: '以你的能力实现起来有多容易？',
}

export const EVIDENCE_SOURCE_LABELS: Record<EvidenceSourceType, string> = {
  community: '社区讨论',
  review: '软件评论',
  social: '社交媒体',
  github: 'GitHub Issue / PR',
  job: '招聘信息',
  report: '行业报告',
  product: '产品官网 / 客户案例',
  other: '其他',
}

export const EVIDENCE_TYPE_LABELS: Record<EvidenceType, string> = {
  complaint: '用户明确抱怨',
  help_seeking: '用户主动求助',
  seeking_alternative: '用户寻找替代方案',
  workaround: '用户正在使用临时方案',
  paid: '用户已经付费解决',
  hiring: '企业正在招聘人员处理',
  purchased: '企业已经采购相关产品',
  market_signal: '市场趋势或行业观察',
  other: '其他',
}

export const CONFIDENCE_LABELS: Record<ConfidenceLevel, string> = {
  none: '无证据',
  insufficient: '证据不足',
  some: '有一定证据',
  sufficient: '证据较充分',
}

export const EVIDENCE_LEVEL_LABELS: Record<EvidenceLevel, string> = {
  L1: 'L1 市场观察',
  L2: 'L2 用户表达',
  L3: 'L3 行为证据',
  L4: 'L4 付费证据',
}

export const EVIDENCE_LEVEL_DESCRIPTIONS: Record<EvidenceLevel, string> = {
  L1: '行业报告、媒体报道、公司宣传',
  L2: '用户抱怨、求助、寻找替代品',
  L3: '用户正在使用 Excel、人工流程或其他替代方案',
  L4: '已经购买软件、外包服务或明确愿意付费',
}

export const EVIDENCE_STANCE_LABELS: Record<EvidenceStance, string> = {
  supports: '支持',
  contradicts: '反证',
  context: '背景',
}

export const EVIDENCE_STANCE_DESCRIPTIONS: Record<EvidenceStance, string> = {
  supports: '支持需求成立或验证结论',
  contradicts: '削弱或反驳需求判断',
  context: '仅补充行业、竞品或背景信息',
}

/** 未人工确认时的展示文案 */
export const CONFIDENCE_UNASSESSED_LABEL = '待评估'

export const RESEARCH_STAGE_LABELS: Record<ResearchStage, string> = {
  discovery: '发现需求',
  users: '寻找真实用户',
  alternatives: '验证现有解决方案',
  intensity: '验证需求强度',
  commercial: '验证商业可能性',
}

export const RESEARCH_STAGE_QUESTIONS: Record<ResearchStage, string> = {
  discovery: '记录用户问题、市场信号和初步想法。',
  users: '谁遇到问题？目标用户是谁、在哪些场景遇到问题？',
  alternatives: '用户目前如何解决？使用什么工具？为什么不满意？',
  intensity: '是否频繁发生？是否造成时间、金钱或效率损失？',
  commercial: '是否愿意付费？现有替代方案是什么？获客成本是否可接受？',
}

export const RESEARCH_STAGE_STATUS_LABELS: Record<ResearchStageStatus, string> = {
  todo: '未开始',
  in_progress: '进行中',
  done: '已完成',
}

export const DECISION_OUTCOME_LABELS: Record<DecisionOutcome, string> = {
  continue: '继续研究',
  mvp: '进入 MVP',
  pause: '暂缓',
  abandon: '放弃',
}
