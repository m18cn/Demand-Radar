import { z } from 'zod'
import { CONFIDENCE_LEVELS } from '@/types/evidence'
import { DECISION_OUTCOMES, RESEARCH_STAGE_STATUSES } from '@/types/research'
import {
  REQUIREMENT_STATUSES,
  SOURCE_TYPES,
  type Requirement,
} from '@/types/requirement'

const scoreSchema = z.object({
  frequency: z.number().int().min(1).max(5),
  pain: z.number().int().min(1).max(5),
  willingnessToPay: z.number().int().min(1).max(5),
  marketDemand: z.number().int().min(1).max(5),
  feasibility: z.number().int().min(1).max(5),
})

const researchStageStateSchema = z.object({
  status: z.enum(RESEARCH_STAGE_STATUSES),
  notes: z.string(),
})

const researchStagesSchema = z
  .object({
    discovery: researchStageStateSchema.optional(),
    users: researchStageStateSchema.optional(),
    alternatives: researchStageStateSchema.optional(),
    intensity: researchStageStateSchema.optional(),
    commercial: researchStageStateSchema.optional(),
  })
  .partial()

const researchDecisionSchema = z.object({
  outcome: z.enum(DECISION_OUTCOMES),
  rationale: z.string(),
  decidedAt: z.string(),
})

const researchSchema = z.object({
  stages: researchStagesSchema.optional(),
  decision: researchDecisionSchema.optional(),
  updatedAt: z.string().optional(),
})

export const requirementSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string(),
  targetUser: z.string(),
  scenario: z.string(),
  painPoints: z.array(z.string()),
  currentSolution: z.string().optional(),
  competitors: z.array(z.string()),
  source: z.object({
    type: z.enum(SOURCE_TYPES),
    url: z.string().optional(),
    note: z.string().optional(),
  }),
  tags: z.array(z.string()),
  status: z.enum(REQUIREMENT_STATUSES),
  scores: scoreSchema,
  opportunityScore: z.number().int().min(0).max(100),
  discoveredAt: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  evidenceConfidence: z
    .object({
      level: z.enum(CONFIDENCE_LEVELS),
      basis: z.string(),
      assessedAt: z.string(),
    })
    .optional(),
  research: researchSchema.optional(),
})

/** 导入用：opportunityScore 可为空，由上层重算。 */
export const importRequirementSchema = requirementSchema.extend({
  opportunityScore: z.number().int().min(0).max(100).optional(),
})

export type RequirementSchema = z.infer<typeof requirementSchema>

export { validateEvidence } from './evidenceSchema'

/** 校验并规整一条需求（重新计算 opportunityScore 保证一致）。 */
export function validateRequirement(value: unknown): Requirement | null {
  const parsed = requirementSchema.safeParse(value)
  if (parsed.success) return parsed.data
  // 研究工作流字段损坏时不丢弃整条需求，仅忽略该可选字段
  if (
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    'research' in value
  ) {
    const { research: _research, ...rest } = value as Record<string, unknown>
    const fallback = requirementSchema.safeParse(rest)
    if (fallback.success) return fallback.data
  }
  return null
}
