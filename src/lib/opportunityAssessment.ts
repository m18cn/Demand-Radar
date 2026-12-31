import type { Evidence } from '@/types/evidence'
import type { Requirement } from '@/types/requirement'
import {
  resolveRequirementConfidence,
  summarizeEvidenceQuality,
} from '@/lib/evidenceConfidence'
import { scoreTone } from '@/lib/scoreTone'

/** 机会吸引力：仅归纳现有评分字段，不改变机会分公式 */
export type AttractivenessLevel = 'high' | 'mid' | 'low'

export const ATTRACTIVENESS_LABELS: Record<AttractivenessLevel, string> = {
  high: '高吸引力',
  mid: '中等吸引力',
  low: '低吸引力',
}

export interface AttractivenessAssessment {
  level: AttractivenessLevel
  label: string
  /** 现有机会分（0-100） */
  score: number
}

export function assessAttractiveness(
  requirement: Requirement,
): AttractivenessAssessment {
  const level = scoreTone(requirement.opportunityScore)
  return {
    level,
    label: ATTRACTIVENESS_LABELS[level],
    score: requirement.opportunityScore,
  }
}

/** 验证可信度：完全由证据质量与人工确认决定，不读取机会评分 */
export type CredibilityLevel =
  | 'unverified'
  | 'insufficient'
  | 'pending'
  | 'partial'
  | 'verified'

export const CREDIBILITY_LABELS: Record<CredibilityLevel, string> = {
  unverified: '未验证',
  insufficient: '证据不足',
  pending: '待评估',
  partial: '部分验证',
  verified: '已验证',
}

export interface CredibilityAssessment {
  level: CredibilityLevel
  label: string
  basis: string
  independentSources: number
  hasBehavior: boolean
  hasPayment: boolean
}

export function assessCredibility(
  requirement: Requirement,
  linkedEvidences: Evidence[],
): CredibilityAssessment {
  const resolved = resolveRequirementConfidence(requirement, linkedEvidences)
  const quality = summarizeEvidenceQuality(linkedEvidences)

  let level: CredibilityLevel
  if (linkedEvidences.length === 0 || resolved.level === 'none') {
    level = 'unverified'
  } else if (resolved.level === 'insufficient') {
    level = 'insufficient'
  } else if (resolved.status === 'suggested') {
    level = 'pending'
  } else if (resolved.level === 'some') {
    level = 'partial'
  } else {
    level = 'verified'
  }

  return {
    level,
    label: CREDIBILITY_LABELS[level],
    basis: resolved.basis,
    independentSources: quality.independentSources,
    hasBehavior: quality.behaviorEvidence > 0,
    hasPayment: quality.paymentEvidence > 0,
  }
}

export type VerdictCategory =
  | 'strong_candidate'
  | 'validate_first'
  | 'cautious'
  | 'low_priority'

export const VERDICT_LABELS: Record<VerdictCategory, string> = {
  strong_candidate: '值得进入 MVP 评估',
  validate_first: '先补证据再决定',
  cautious: '谨慎评估',
  low_priority: '低优先级',
}

export interface OpportunityAssessment {
  attractiveness: AttractivenessAssessment
  credibility: CredibilityAssessment
  verdict: {
    category: VerdictCategory
    label: string
    advice: string
  }
}

/** 区分「看起来是好机会」和「已有足够证据证明是好机会」 */
export function buildOpportunityAssessment(
  requirement: Requirement,
  linkedEvidences: Evidence[],
): OpportunityAssessment {
  const attractiveness = assessAttractiveness(requirement)
  const credibility = assessCredibility(requirement, linkedEvidences)

  let category: VerdictCategory
  let advice: string
  const verified =
    credibility.level === 'verified' || credibility.level === 'partial'

  if (attractiveness.level === 'high') {
    if (credibility.level === 'verified') {
      category = 'strong_candidate'
      advice = '看起来是好机会，且已有较充分证据验证，可考虑进入 MVP 评估。'
    } else {
      category = 'validate_first'
      advice =
        '看起来是好机会，但尚未被证据充分验证（' +
        CREDIBILITY_LABELS[credibility.level] +
        '），先补充证据再决定是否投入。'
    }
  } else if (attractiveness.level === 'mid') {
    if (verified) {
      category = 'cautious'
      advice = '证据有一定支撑，但机会吸引力中等，建议谨慎投入。'
    } else {
      category = 'low_priority'
      advice = '吸引力中等且证据不足，优先级靠后，先验证再考虑。'
    }
  } else {
    if (credibility.level === 'verified') {
      category = 'cautious'
      advice = '需求已被证据验证，但机会吸引力低，可能不值得投入开发。'
    } else {
      category = 'low_priority'
      advice = '吸引力低且证据不足，暂不投入。'
    }
  }

  return {
    attractiveness,
    credibility,
    verdict: { category, label: VERDICT_LABELS[category], advice },
  }
}
