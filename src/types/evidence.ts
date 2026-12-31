import type { ResearchStage } from './research'

export const EVIDENCE_SOURCE_TYPES = [
  'community',
  'review',
  'social',
  'github',
  'job',
  'report',
  'product',
  'other',
] as const

export type EvidenceSourceType = (typeof EVIDENCE_SOURCE_TYPES)[number]

export const EVIDENCE_TYPES = [
  'complaint',
  'help_seeking',
  'seeking_alternative',
  'workaround',
  'paid',
  'hiring',
  'purchased',
  'market_signal',
  'other',
] as const

export type EvidenceType = (typeof EVIDENCE_TYPES)[number]

export interface Evidence {
  id: string
  /** null 表示未归类证据，可后续再关联需求 */
  requirementId: string | null
  title: string
  sourceType: EvidenceSourceType
  sourceName: string
  sourceUrl: string
  /** 原始内容，任何逻辑都不得覆盖 */
  originalContent: string
  excerpt: string
  targetUser: string
  scenario: string
  painPoint: string
  observedBehavior: string
  evidenceType: EvidenceType
  /** 人工指定的证据层级；缺失时按来源与类型自动推导 */
  evidenceLevel?: EvidenceLevel
  /** 证据用于回答研究工作流的哪个阶段；缺失表示未归档 */
  researchStage?: ResearchStage
  /** 证据对需求判断的立场；缺失视为背景，不参与置信度自动计算 */
  stance?: EvidenceStance
  collectedAt: string
  notes: string
  createdAt: string
  updatedAt: string
}

export const EVIDENCE_LEVELS = ['L1', 'L2', 'L3', 'L4'] as const

export type EvidenceLevel = (typeof EVIDENCE_LEVELS)[number]

export const EVIDENCE_STANCES = ['supports', 'contradicts', 'context'] as const

export type EvidenceStance = (typeof EVIDENCE_STANCES)[number]

export const CONFIDENCE_LEVELS = [
  'none',
  'insufficient',
  'some',
  'sufficient',
] as const

export type ConfidenceLevel = (typeof CONFIDENCE_LEVELS)[number]

export interface EvidenceConfidence {
  level: ConfidenceLevel
  basis: string
  assessedAt: string
}
