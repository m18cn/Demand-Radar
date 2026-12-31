import type { Evidence } from '@/types/evidence'
import type { Requirement } from '@/types/requirement'
import { validateRequirement } from '@/lib/validation/requirementSchema'
import { validateEvidence } from '@/lib/validation/evidenceSchema'

export interface NormalizedData {
  requirements: Requirement[]
  evidences: Evidence[]
  /** 被丢弃的非法记录数 */
  droppedRequirements: number
  droppedEvidences: number
  /** requirementId 指向不存在需求的证据数（已自动转为未归类） */
  unlinkedEvidences: number
}

/**
 * 校验并规整需求与证据：
 * - 旧 Requirement 缺少 evidenceConfidence 仍合法
 * - 需求/证据校验失败逐条丢弃，不影响其他记录
 * - 悬空的 evidence.requirementId 置为 null（保留证据原文）
 */
export function normalizeData(
  rawRequirements: unknown[],
  rawEvidences: unknown[],
): NormalizedData {
  const requirements: Requirement[] = []
  let droppedRequirements = 0
  for (const item of rawRequirements) {
    const valid = validateRequirement(item)
    if (valid) requirements.push(valid)
    else droppedRequirements += 1
  }

  const requirementIds = new Set(requirements.map((r) => r.id))
  const evidences: Evidence[] = []
  let droppedEvidences = 0
  let unlinkedEvidences = 0
  for (const item of rawEvidences) {
    const valid = validateEvidence(item)
    if (!valid) {
      droppedEvidences += 1
      continue
    }
    if (valid.requirementId !== null && !requirementIds.has(valid.requirementId)) {
      valid.requirementId = null
      unlinkedEvidences += 1
    }
    evidences.push(valid)
  }

  return {
    requirements,
    evidences,
    droppedRequirements,
    droppedEvidences,
    unlinkedEvidences,
  }
}

/** 删除需求时级联删除其关联证据 */
export function removeRequirementCascade(
  requirements: Requirement[],
  evidences: Evidence[],
  requirementId: string,
): { requirements: Requirement[]; evidences: Evidence[] } {
  return {
    requirements: requirements.filter((r) => r.id !== requirementId),
    evidences: evidences.filter((e) => e.requirementId !== requirementId),
  }
}

export interface LegacyOrCurrentPayload {
  requirements: unknown[]
  evidences: unknown[]
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
