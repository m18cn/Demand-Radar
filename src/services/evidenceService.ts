import type {
  Evidence,
  EvidenceLevel,
  EvidenceSourceType,
  EvidenceStance,
  EvidenceType,
} from '@/types/evidence'
import type { ResearchStage } from '@/types/research'
import { createId, nowIso } from './requirementService'

export interface EvidenceDraft {
  requirementId?: string | null
  title: string
  sourceType: EvidenceSourceType
  sourceName?: string
  sourceUrl?: string
  originalContent?: string
  excerpt?: string
  targetUser?: string
  scenario?: string
  painPoint?: string
  observedBehavior?: string
  evidenceType: EvidenceType
  evidenceLevel?: EvidenceLevel
  researchStage?: ResearchStage
  stance?: EvidenceStance
  collectedAt?: string
  notes?: string
}

export function createEvidence(input: EvidenceDraft): Evidence {
  const now = nowIso()
  return {
    id: createId(),
    requirementId: input.requirementId ?? null,
    title: input.title.trim(),
    sourceType: input.sourceType,
    sourceName: input.sourceName?.trim() ?? '',
    sourceUrl: input.sourceUrl?.trim() ?? '',
    // 原始内容按用户输入原样保存，不做任何改写或清洗
    originalContent: input.originalContent ?? '',
    excerpt: input.excerpt?.trim() ?? '',
    targetUser: input.targetUser?.trim() ?? '',
    scenario: input.scenario?.trim() ?? '',
    painPoint: input.painPoint?.trim() ?? '',
    observedBehavior: input.observedBehavior?.trim() ?? '',
    evidenceType: input.evidenceType,
    ...(input.evidenceLevel ? { evidenceLevel: input.evidenceLevel } : {}),
    ...(input.researchStage ? { researchStage: input.researchStage } : {}),
    ...(input.stance ? { stance: input.stance } : {}),
    collectedAt: input.collectedAt ?? now,
    notes: input.notes?.trim() ?? '',
    createdAt: now,
    updatedAt: now,
  }
}

/** 从原始内容截取短标题，仅用于快捷录入未填标题时 */
export function deriveEvidenceTitle(originalContent: string): string {
  const firstLine = originalContent.trim().split(/\r?\n/)[0]?.trim() ?? ''
  if (!firstLine) return ''
  return firstLine.length > 40 ? `${firstLine.slice(0, 40)}…` : firstLine
}
