import type {
  ConfidenceLevel,
  Evidence,
  EvidenceType,
} from '@/types/evidence'
import type { Requirement } from '@/types/requirement'

/**
 * 直接反映真实用户需求的证据类型。
 * 行业趋势、产品宣传、公司案例（report / product 来源及 market_signal）不能直接视为真实用户需求证据。
 */
const DIRECT_USER_EVIDENCE_TYPES: ReadonlySet<EvidenceType> = new Set([
  'complaint',
  'help_seeking',
  'seeking_alternative',
  'workaround',
  'paid',
])

/** 企业行为信号：能说明有人为此投入资源，但不是用户直接抱怨 */
const ORG_SIGNAL_TYPES: ReadonlySet<EvidenceType> = new Set([
  'hiring',
  'purchased',
])

/** 宣传/报告类来源不视为直接用户证据 */
const NON_USER_SOURCE_TYPES: ReadonlySet<Evidence['sourceType']> = new Set([
  'product',
  'report',
])

export interface ConfidenceSuggestion {
  level: ConfidenceLevel
  basis: string
}

/** 判断一条证据是否可直接视为真实用户需求证据 */
export function isDirectUserEvidence(evidence: Evidence): boolean {
  return (
    DIRECT_USER_EVIDENCE_TYPES.has(evidence.evidenceType) &&
    !NON_USER_SOURCE_TYPES.has(evidence.sourceType)
  )
}

function isOrgSignal(evidence: Evidence): boolean {
  return (
    ORG_SIGNAL_TYPES.has(evidence.evidenceType) &&
    !NON_USER_SOURCE_TYPES.has(evidence.sourceType)
  )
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

/**
 * 根据关联证据数量、类型、独立性与质量给出置信度建议。
 * 不读取机会评分；数量多但同源或均为宣传/趋势类证据时不会升级。
 */
export function suggestEvidenceConfidence(
  evidences: Evidence[],
): ConfidenceSuggestion {
  const total = evidences.length
  if (total === 0) {
    return { level: 'none', basis: '暂无关联证据。' }
  }

  const direct = evidences.filter(isDirectUserEvidence)
  const org = evidences.filter(isOrgSignal)
  const directOrOrgIds = new Set([...direct, ...org].map((e) => e.id))
  const indirect = evidences.filter((e) => !directOrOrgIds.has(e.id))
  const independent = countIndependentSources(evidences)
  const summary = `共 ${total} 条证据（直接用户证据 ${direct.length} 条、企业行为信号 ${org.length} 条、行业/其他 ${indirect.length} 条），独立来源 ${independent} 个。`

  if (total === 1) {
    return {
      level: 'insufficient',
      basis: `${summary}仅单一证据，需补充独立来源交叉验证。`,
    }
  }
  if (direct.length === 0) {
    return {
      level: 'insufficient',
      basis: `${summary}缺少直接用户需求证据（行业趋势、产品宣传、公司案例不能直接视为真实需求）。`,
    }
  }
  if (independent < 2) {
    return {
      level: 'insufficient',
      basis: `${summary}证据均来自同一来源，缺少独立性。`,
    }
  }
  if (direct.length >= 3) {
    return {
      level: 'sufficient',
      basis: `${summary}至少 3 条直接用户证据且来源独立。`,
    }
  }
  return {
    level: 'some',
    basis: `${summary}有直接用户证据且来源独立，但直接证据不足 3 条。`,
  }
}

export interface ResolvedConfidence {
  /** 最终展示的等级；未人工确认时 level 为建议值，需结合 assessed 判断展示 */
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
