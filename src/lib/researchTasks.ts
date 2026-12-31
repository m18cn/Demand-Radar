import type { Evidence } from '@/types/evidence'
import type { Requirement } from '@/types/requirement'
import {
  countIndependentSources,
  effectiveEvidenceLevel,
  resolveRequirementConfidence,
  summarizeEvidenceQuality,
} from '@/lib/evidenceConfidence'

export interface EvidenceMetrics {
  totalEvidence: number
  unclassifiedEvidence: number
  /** 关联证据数为 0 的需求 */
  missingEvidenceRequirements: number
  /** 有证据但当前置信度为「证据不足」的需求 */
  insufficientEvidenceRequirements: number
  /** 有证据、系统建议已达「有一定证据 / 证据较充分」但尚未人工确认的需求 */
  unassessedEvidenceRequirements: number
  /** 已人工确认「有一定证据」的需求 */
  someEvidenceRequirements: number
  /** 已人工确认「证据较充分」的需求 */
  sufficientEvidenceRequirements: number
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

/**
 * Dashboard 证据指标（互斥分类，覆盖所有需求）：
 * - 缺少证据：无关联证据
 * - 证据不足：当前置信度为 insufficient（无论自动建议或人工确认）
 * - 待评估：尚未人工确认，系统建议为 some / sufficient
 * - 有一定证据：已人工确认 some
 * - 证据较充分：已人工确认 sufficient
 */
export function countEvidenceMetrics(
  requirements: Requirement[],
  evidences: Evidence[],
): EvidenceMetrics {
  const byRequirement = groupEvidenceByRequirement(evidences)
  let missing = 0
  let insufficient = 0
  let unassessed = 0
  let some = 0
  let sufficient = 0
  for (const requirement of requirements) {
    const linked = byRequirement.get(requirement.id) ?? []
    if (linked.length === 0) {
      missing += 1
      continue
    }
    const resolved = resolveRequirementConfidence(requirement, linked)
    if (resolved.level === 'insufficient') {
      insufficient += 1
    } else if (resolved.status === 'suggested') {
      unassessed += 1
    } else if (resolved.level === 'sufficient') {
      sufficient += 1
    } else {
      some += 1
    }
  }
  return {
    totalEvidence: evidences.length,
    unclassifiedEvidence: evidences.filter((e) => e.requirementId === null).length,
    missingEvidenceRequirements: missing,
    insufficientEvidenceRequirements: insufficient,
    unassessedEvidenceRequirements: unassessed,
    someEvidenceRequirements: some,
    sufficientEvidenceRequirements: sufficient,
  }
}

export type ResearchTaskReason =
  | 'no_evidence_high_opportunity'
  | 'market_only'
  | 'single_source'
  | 'missing_target_user'
  | 'missing_behavior'

export interface ResearchTask {
  requirement: Requirement
  reasons: ResearchTaskReason[]
}

export const RESEARCH_TASK_REASON_LABELS: Record<ResearchTaskReason, string> = {
  no_evidence_high_opportunity: '没有证据的高机会需求',
  market_only: '只有 L1 市场观察证据',
  single_source: '只有单一来源证据',
  missing_target_user: '缺少目标用户信息',
  missing_behavior: '缺少实际行为信息',
}

/** 高机会阈值与 scoreTone 的 high 档一致 */
const HIGH_OPPORTUNITY_SCORE = 72

const REASON_PRIORITY: Record<ResearchTaskReason, number> = {
  no_evidence_high_opportunity: 0,
  market_only: 1,
  single_source: 2,
  missing_target_user: 3,
  missing_behavior: 4,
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
    if (linked.length > 0) {
      const summary = summarizeEvidenceQuality(linked)
      if (summary.userEvidence === 0) reasons.push('market_only')
      if (countIndependentSources(linked) === 1) reasons.push('single_source')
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

/** 证据层级分布（用于展示层） */
export function evidenceLevelOf(evidence: Evidence) {
  return effectiveEvidenceLevel(evidence)
}
