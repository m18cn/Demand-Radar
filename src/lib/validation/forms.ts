import { z } from 'zod'
import { REQUIREMENT_STATUSES, SOURCE_TYPES } from '@/types/requirement'
import {
  EVIDENCE_LEVELS,
  EVIDENCE_SOURCE_TYPES,
  EVIDENCE_STANCES,
  EVIDENCE_TYPES,
} from '@/types/evidence'
import { RESEARCH_STAGES } from '@/types/research'

export const quickAddSchema = z.object({
  title: z.string().trim().min(1, '请输入需求标题'),
  targetUser: z.string().trim(),
  source: z.enum(SOURCE_TYPES),
  url: z.string().trim(),
  note: z.string().trim(),
})

export type QuickAddValues = z.infer<typeof quickAddSchema>

export const requirementFormSchema = z.object({
  title: z.string().trim().min(1, '请输入需求标题'),
  status: z.enum(REQUIREMENT_STATUSES),
  targetUser: z.string().trim(),
  scenario: z.string().trim(),
  description: z.string().trim(),
  painPoints: z.array(z.string().trim().min(1)),
  currentSolution: z.string().trim(),
  competitors: z.array(z.string().trim().min(1)),
  sourceType: z.enum(SOURCE_TYPES),
  sourceUrl: z.string().trim(),
  sourceNote: z.string().trim(),
  tags: z.array(z.string().trim().min(1)),
  discoveredAt: z.string().trim(),
})

export type RequirementFormValues = z.infer<typeof requirementFormSchema>

export const evidenceFormSchema = z.object({
  title: z.string().trim().min(1, '请输入证据标题'),
  requirementId: z.string(),
  sourceType: z.enum(EVIDENCE_SOURCE_TYPES),
  sourceName: z.string().trim(),
  sourceUrl: z.string().trim(),
  originalContent: z.string(),
  excerpt: z.string().trim(),
  targetUser: z.string().trim(),
  scenario: z.string().trim(),
  painPoint: z.string().trim(),
  observedBehavior: z.string().trim(),
  evidenceType: z.enum(EVIDENCE_TYPES),
  /** 空字符串表示按来源与类型自动推导 */
  evidenceLevel: z.union([z.enum(EVIDENCE_LEVELS), z.literal('')]),
  /** 空字符串表示未归档到研究阶段 */
  researchStage: z.union([z.enum(RESEARCH_STAGES), z.literal('')]),
  stance: z.enum(EVIDENCE_STANCES),
  collectedAt: z.string().trim(),
  notes: z.string().trim(),
})

export type EvidenceFormValues = z.infer<typeof evidenceFormSchema>

/** 快速记录证据：只要求原始内容或来源链接，其余可后补 */
export const quickEvidenceSchema = z
  .object({
    title: z.string().trim(),
    sourceUrl: z.string().trim(),
    originalContent: z.string(),
    targetUser: z.string().trim(),
    scenario: z.string().trim(),
    painPoint: z.string().trim(),
    observedBehavior: z.string().trim(),
    evidenceType: z.enum(EVIDENCE_TYPES),
    requirementId: z.string(),
  })
  .refine(
    (v) => v.originalContent.trim() !== '' || v.sourceUrl.trim() !== '' || v.title.trim() !== '',
    { message: '请至少填写原始内容、来源链接或标题之一', path: ['originalContent'] },
  )

export type QuickEvidenceValues = z.infer<typeof quickEvidenceSchema>
