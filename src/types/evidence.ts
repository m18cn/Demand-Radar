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
  collectedAt: string
  notes: string
  createdAt: string
  updatedAt: string
}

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
