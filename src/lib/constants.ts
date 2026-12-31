import type { RequirementStatus, ScoreKey, SourceType } from '@/types/requirement'
import type {
  ConfidenceLevel,
  EvidenceSourceType,
  EvidenceType,
} from '@/types/evidence'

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

/** 未人工确认时的展示文案 */
export const CONFIDENCE_UNASSESSED_LABEL = '待评估'
