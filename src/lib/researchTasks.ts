import type { Evidence } from '@/types/evidence'
import type { Requirement } from '@/types/requirement'
import {
  countIndependentSources,
  resolveRequirementConfidence,
} from '@/lib/evidenceConfidence'

export interface EvidenceMetrics {
  totalEvidence: number
  unclassifiedEvidence: number
  missingEvidenceRequirements: number
  needsMoreEvidenceRequirements: number
}

export function groupEvidenceByRequirement(
  evidences: Evidence[],
): Map<string, Evidence[]> {
  const map = new Map<string, Evidence[]>()
  for (const evidence of evidences) {
    if (!evidence.requirementId) continue
    const list = map.get(evidence.requirementId)
    if (list) list.push(evidence)
    else map.set(evidence.requirementId, [evidence])
  }
  return map
}

export function linkedEvidence(
  evidences: Evidence[],
  requirementId: string,
): Evidence[] {
  return evidences.filter((e) => e.requirementId === requirementId)
}

/** Dashboard 证据指标；待补充 = 已有证据但置信度未达「证据较充分」 */
export function countEvidenceMetrics(
  requirements: Requirement[],
  evidences: Evidence[],
): EvidenceMetrics {
  const byRequirement = groupEvidenceByRequirement(evidences)
  let missing = 0
  let needsMore = 0
  for (const requirement of requirements) {
    const linked = byRequirement.get(requirement.id) ?? []
    if (linked.length === 0) {
      missing += 1
      continue
    }
    const resolved = resolveRequirementConfidence(requirement, linked)
    if (resolved.level !== 'sufficient') needsMore += 1
  }
  return {
    totalEvidence: evidences.length,
    unclassifiedEvidence: evidences.filter((e) => e.requirementId === null).length,
    missingEvidenceRequirements: missing,
    needsMoreEvidenceRequirements: needsMore,
  }
}

export type ResearchTaskReason =
  | 'no_evidence_high_opportunity'
  | 'single_source'
  | 'missing_target_user'
  | 'missing_behavior'

export interface ResearchTask {
  requirement: Requirement
  reasons: ResearchTaskReason[]
}

export const RESEARCH_TASK_REASON_LABELS: Record<ResearchTaskReason, string> = {
  no_evidence_high_opportunity: '没有证据的高机会需求',
  single_source: '只有单一来源证据',
  missing_target_user: '缺少目标用户信息',
  missing_behavior: '缺少实际行为信息',
}

/** 高机会阈值与 scoreTone 的 high 档一致 */
const HIGH_OPPORTUNITY_SCORE = 72

const REASON_PRIORITY: Record<ResearchTaskReason, number> = {
  no_evidence_high_opportunity: 0,
  single_source: 1,
  missing_target_user: 2,
  missing_behavior: 3,
}

/**
 * 「待研究任务」：按优先级列出需要补充证据/信息的需求。
 * 已拒绝的需求不进入任务列表。
 */
export function buildResearchTasks(
  requirements: Requirement[],
  evidences: Evidence[],
): ResearchTask[] {
  const byRequirement = groupEvidenceByRequirement(evidences)
  const tasks: ResearchTask[] = []

  for (const requirement of requirements) {
    if (requirement.status === 'rejected') continue
    const linked = byRequirement.get(requirement.id) ?? []
    const reasons: ResearchTaskReason[] = []

    if (linked.length === 0 && requirement.opportunityScore >= HIGH_OPPORTUNITY_SCORE) {
      reasons.push('no_evidence_high_opportunity')
    }
    if (linked.length > 0 && countIndependentSources(linked) === 1) {
      reasons.push('single_source')
    }
    const hasTargetUser =
      requirement.targetUser.trim() !== '' ||
      linked.some((e) => e.targetUser.trim() !== '')
    if (!hasTargetUser) reasons.push('missing_target_user')

    const hasBehavior = linked.some((e) => e.observedBehavior.trim() !== '')
    if (!hasBehavior) reasons.push('missing_behavior')

    if (reasons.length > 0) tasks.push({ requirement, reasons })
  }

  return tasks.sort((a, b) => {
    const pa = Math.min(...a.reasons.map((r) => REASON_PRIORITY[r]))
    const pb = Math.min(...b.reasons.map((r) => REASON_PRIORITY[r]))
    if (pa !== pb) return pa - pb
    return b.requirement.opportunityScore - a.requirement.opportunityScore
  })
}
