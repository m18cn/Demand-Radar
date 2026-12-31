import { z } from 'zod'
import {
  EVIDENCE_LEVELS,
  EVIDENCE_SOURCE_TYPES,
  EVIDENCE_STANCES,
  EVIDENCE_TYPES,
  type Evidence,
} from '@/types/evidence'
import { RESEARCH_STAGES } from '@/types/research'

export const evidenceSchema = z.object({
  id: z.string().min(1),
  requirementId: z.string().min(1).nullable(),
  title: z.string().min(1),
  sourceType: z.enum(EVIDENCE_SOURCE_TYPES),
  sourceName: z.string(),
  sourceUrl: z.string(),
  originalContent: z.string(),
  excerpt: z.string(),
  targetUser: z.string(),
  scenario: z.string(),
  painPoint: z.string(),
  observedBehavior: z.string(),
  evidenceType: z.enum(EVIDENCE_TYPES),
  evidenceLevel: z.enum(EVIDENCE_LEVELS).optional(),
  researchStage: z.enum(RESEARCH_STAGES).optional(),
  stance: z.enum(EVIDENCE_STANCES).optional(),
  collectedAt: z.string(),
  notes: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

/** 校验一条证据；导入时缺失的可选文本字段用空串补齐。 */
export function validateEvidence(value: unknown): Evidence | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const input = value as Record<string, unknown>
  const withDefaults: Record<string, unknown> = { ...input }
  for (const key of [
    'sourceName',
    'sourceUrl',
    'originalContent',
    'excerpt',
    'targetUser',
    'scenario',
    'painPoint',
    'observedBehavior',
    'notes',
  ]) {
    if (withDefaults[key] === undefined || withDefaults[key] === null) {
      withDefaults[key] = ''
    }
  }
  if (withDefaults.requirementId === undefined) withDefaults.requirementId = null
  const optionalEnums: Record<string, readonly string[]> = {
    evidenceLevel: EVIDENCE_LEVELS,
    researchStage: RESEARCH_STAGES,
    stance: EVIDENCE_STANCES,
  }
  for (const [key, allowed] of Object.entries(optionalEnums)) {
    const val = withDefaults[key]
    if (val === undefined || val === null) {
      delete withDefaults[key]
    } else if (typeof val !== 'string' || !allowed.includes(val)) {
      // 无效的可选层级/研究阶段/立场字段忽略，保留证据本身
      delete withDefaults[key]
    }
  }
  const parsed = evidenceSchema.safeParse(withDefaults)
  return parsed.success ? parsed.data : null
}
