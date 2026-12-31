import {
  EVIDENCE_LEVELS,
  type ConfidenceLevel,
  type Evidence,
  type EvidenceLevel,
  type EvidenceStance,
  type EvidenceType,
} from '@/types/evidence'
import type { Requirement } from '@/types/requirement'

/** 宣传/报告类来源默认为 L1 市场观察，即使填写了其他证据类型也不直接采信 */
const NON_USER_SOURCE_TYPES: ReadonlySet<Evidence['sourceType']> = new Set([
  'product',
  'report',
])

const L4_TYPES: ReadonlySet<EvidenceType> = new Set(['paid', 'purchased'])
const L3_TYPES: ReadonlySet<EvidenceType> = new Set(['workaround', 'hiring'])
const L2_TYPES: ReadonlySet<EvidenceType> = new Set([
  'complaint',
  'help_seeking',
  'seeking_alternative',
])

/**
 * 根据来源与证据类型推导层级：
 * L4 付费证据 / L3 行为证据 / L2 用户表达 / L1 市场观察
 */
export function deriveEvidenceLevel(
  evidence: Pick<Evidence, 'sourceType' | 'evidenceType'>,
): EvidenceLevel {
  if (NON_USER_SOURCE_TYPES.has(evidence.sourceType)) return 'L1'
  if (L4_TYPES.has(evidence.evidenceType)) return 'L4'
  if (L3_TYPES.has(evidence.evidenceType)) return 'L3'
  if (L2_TYPES.has(evidence.evidenceType)) return 'L2'
  return 'L1'
}

/** 生效层级：人工指定优先，否则自动推导 */
export function effectiveEvidenceLevel(evidence: Evidence): EvidenceLevel {
  return evidence.evidenceLevel ?? deriveEvidenceLevel(evidence)
}

/** 生效立场：缺失时默认背景；立场只用于展示，不影响置信度建议 */
export function effectiveEvidenceStance(
  evidence: Pick<Evidence, 'stance'>,
): EvidenceStance {
  return evidence.stance ?? 'context'
}

export function evidenceLevelRank(level: EvidenceLevel): number {
  return EVIDENCE_LEVELS.indexOf(level) + 1
}

/** 是否可直接视为真实用户需求证据（L2 及以上） */
export function isDirectUserEvidence(evidence: Evidence): boolean {
  return evidenceLevelRank(effectiveEvidenceLevel(evidence)) >= 2
}

export interface ConfidenceSuggestion {
  level: ConfidenceLevel
  basis: string
}

/** 独立性判断：优先按来源域名，其次来源名称，最后按单条证据 */
export function evidenceSourceKey(evidence: Evidence): string {
  const url = evidence.sourceUrl.trim()
  if (url) {
    try {
      return `host:${new URL(url).hostname.toLowerCase()}`
    } catch {
      return `url:${url.toLowerCase()}`
    }
  }
  const name = evidence.sourceName.trim().toLowerCase()
  return name ? `name:${name}` : `id:${evidence.id}`
}

export function countIndependentSources(evidences: Evidence[]): number {
  return new Set(evidences.map(evidenceSourceKey)).size
}

export interface EvidenceQualitySummary {
  total: number
  independentSources: number
  byLevel: Record<EvidenceLevel, number>
  byStance: Record<EvidenceStance, number>
  /** L2 及以上证据数 */
  userEvidence: number
  /** L2 及以上证据的独立来源数 */
  independentUserSources: number
  /** L3 及以上证据数 */
  behaviorEvidence: number
  /** L3 及以上证据的独立来源数 */
  independentBehaviorSources: number
  /** L4 付费证据数 */
  paymentEvidence: number
}

export function summarizeEvidenceQuality(
  evidences: Evidence[],
): EvidenceQualitySummary {
  const byLevel: Record<EvidenceLevel, number> = {
    L1: 0,
    L2: 0,
    L3: 0,
    L4: 0,
  }
  const byStance: Record<EvidenceStance, number> = {
    supports: 0,
    contradicts: 0,
    context: 0,
  }
  const userEvidenceList: Evidence[] = []
  const behaviorEvidenceList: Evidence[] = []
  let paymentEvidence = 0
  for (const evidence of evidences) {
    const level = effectiveEvidenceLevel(evidence)
    byLevel[level] += 1
    byStance[effectiveEvidenceStance(evidence)] += 1
    if (evidenceLevelRank(level) >= 2) userEvidenceList.push(evidence)
    if (evidenceLevelRank(level) >= 3) behaviorEvidenceList.push(evidence)
    if (level === 'L4') paymentEvidence += 1
  }
  return {
    total: evidences.length,
    independentSources: countIndependentSources(evidences),
    byLevel,
    byStance,
    userEvidence: userEvidenceList.length,
    independentUserSources: countIndependentSources(userEvidenceList),
    behaviorEvidence: behaviorEvidenceList.length,
    independentBehaviorSources: countIndependentSources(behaviorEvidenceList),
    paymentEvidence,
  }
}

/**
 * 根据证据层级、数量、独立来源给出置信度建议，不读取机会评分。
 * 规则：
 * - 无证据 → 无证据
 * - 仅 1 条、仅有 L1、或 L2+ 独立来源不足 2 个 → 证据不足
 * - 至少 2 个独立来源的 L2+ 证据，且满足以下之一 → 证据较充分：
 *   a) 有 L4 付费证据
 *   b) 至少 2 条 L3+ 证据且来自至少 2 个独立来源
 *   c) 至少 3 条 L2+ 证据且来自至少 3 个独立来源
 * - 其余（2 个独立来源的 L2+ 证据）→ 有一定证据
 * 证据多但同源或全是 L1 市场观察时不会升级。
 */
export function suggestEvidenceConfidence(
  evidences: Evidence[],
): ConfidenceSuggestion {
  const summary = summarizeEvidenceQuality(evidences)
  const { total, byLevel } = summary
  if (total === 0) {
    return { level: 'none', basis: '暂无关联证据。' }
  }

  const levelText = `L1 ${byLevel.L1} 条、L2 ${byLevel.L2} 条、L3 ${byLevel.L3} 条、L4 ${byLevel.L4} 条`
  const summaryText = `共 ${total} 条证据（${levelText}），独立来源 ${summary.independentSources} 个；L2+ 独立来源 ${summary.independentUserSources} 个。`

  if (total === 1) {
    return {
      level: 'insufficient',
      basis: `${summaryText}仅单一证据，需补充独立来源交叉验证。`,
    }
  }
  if (summary.userEvidence === 0) {
    return {
      level: 'insufficient',
      basis: `${summaryText}仅有 L1 市场观察证据，行业报告、媒体报道、公司宣传不能直接视为真实用户需求证据。`,
    }
  }
  if (summary.independentUserSources < 2) {
    return {
      level: 'insufficient',
      basis: `${summaryText}L2+ 证据仅来自 ${summary.independentUserSources} 个独立来源，缺少独立性。`,
    }
  }

  const hasPayment = summary.paymentEvidence >= 1
  const hasTwoBehaviorSources =
    summary.behaviorEvidence >= 2 && summary.independentBehaviorSources >= 2
  const hasThreeUserSources =
    summary.userEvidence >= 3 && summary.independentUserSources >= 3

  if (hasPayment || hasTwoBehaviorSources || hasThreeUserSources) {
    const reason = hasPayment
      ? '且包含 L4 付费证据'
      : hasTwoBehaviorSources
        ? '且至少 2 条 L3+ 行为证据来自不同来源'
        : '且至少 3 条 L2+ 证据来自不同来源'
    return {
      level: 'sufficient',
      basis: `${summaryText}${reason}。`,
    }
  }
  return {
    level: 'some',
    basis: `${summaryText}有 2 个以上独立来源的 L2+ 证据，但缺少 L3/L4 行为与付费验证或更多独立来源。`,
  }
}

export interface ResolvedConfidence {
  /** 最终展示的等级；未人工确认时 level 为建议值，需结合 status 判断展示 */
  level: ConfidenceLevel
  basis: string
  /** assessed = 人工确认；suggested = 待评估（已给出建议）；derived = 无证据直接判定 */
  status: 'assessed' | 'suggested' | 'derived'
  suggestion: ConfidenceSuggestion
}

/**
 * 需求当前证据置信度。
 * - 无证据：直接为「无证据」
 * - 有人工确认：使用人工确认结果与依据
 * - 否则：待评估，附带系统建议
 */
export function resolveRequirementConfidence(
  requirement: Requirement,
  linkedEvidences: Evidence[],
): ResolvedConfidence {
  const suggestion = suggestEvidenceConfidence(linkedEvidences)
  if (linkedEvidences.length === 0) {
    return {
      level: requirement.evidenceConfidence?.level ?? 'none',
      basis: requirement.evidenceConfidence?.basis ?? suggestion.basis,
      status: 'derived',
      suggestion,
    }
  }
  if (requirement.evidenceConfidence) {
    return {
      level: requirement.evidenceConfidence.level,
      basis: requirement.evidenceConfidence.basis,
      status: 'assessed',
      suggestion,
    }
  }
  return {
    level: suggestion.level,
    basis: suggestion.basis,
    status: 'suggested',
    suggestion,
  }
}
