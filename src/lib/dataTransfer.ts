import { computeOpportunityScore } from '@/lib/opportunityScore'
import { normalizeData, isRecord } from '@/lib/evidenceMigration'
import type { Evidence } from '@/types/evidence'
import type { Requirement } from '@/types/requirement'

export const EXPORT_VERSION = 2

export interface ExportPayload {
  version: typeof EXPORT_VERSION
  exportedAt: string
  requirements: Requirement[]
  evidences: Evidence[]
}

export type ImportResult =
  | {
      ok: true
      requirements: Requirement[]
      evidences: Evidence[]
      warnings: string[]
    }
  | { ok: false; error: string }

export function buildExportPayload(
  requirements: Requirement[],
  evidences: Evidence[],
): ExportPayload {
  return {
    version: EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    requirements,
    evidences,
  }
}

export function exportDataToJson(
  requirements: Requirement[],
  evidences: Evidence[],
): void {
  const json = JSON.stringify(buildExportPayload(requirements, evidences), null, 2)
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `demand-radar-${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

/**
 * 解析导入文件，兼容：
 * - 旧格式：Requirement[] 纯数组（evidence 为空）
 * - 新格式：{ version, requirements, evidences }
 * 导入时校验需求与证据的关联关系，悬空关联自动转为未归类并给出提示。
 */
export function parseImportedData(text: string): ImportResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return { ok: false, error: '无法解析 JSON 文件' }
  }

  let rawRequirements: unknown[]
  let rawEvidences: unknown[] = []
  if (Array.isArray(parsed)) {
    rawRequirements = parsed
  } else if (isRecord(parsed) && Array.isArray(parsed.requirements)) {
    rawRequirements = parsed.requirements
    if (parsed.evidences !== undefined) {
      if (!Array.isArray(parsed.evidences)) {
        return { ok: false, error: '文件格式错误：evidences 必须是数组' }
      }
      rawEvidences = parsed.evidences
    }
  } else {
    return { ok: false, error: '文件不是有效的需求数据（字段缺失或格式错误）' }
  }

  const normalized = normalizeData(rawRequirements, rawEvidences)
  if (
    normalized.requirements.length === 0 &&
    rawRequirements.length > 0
  ) {
    return { ok: false, error: '文件不是有效的需求数据（字段缺失或格式错误）' }
  }

  const requirements = normalized.requirements.map((item) => ({
    ...item,
    opportunityScore: computeOpportunityScore(item.scores),
  }))

  const warnings: string[] = []
  if (normalized.droppedRequirements > 0) {
    warnings.push(`已忽略 ${normalized.droppedRequirements} 条无效需求`)
  }
  if (normalized.droppedEvidences > 0) {
    warnings.push(`已忽略 ${normalized.droppedEvidences} 条无效证据`)
  }
  if (normalized.unlinkedEvidences > 0) {
    warnings.push(
      `${normalized.unlinkedEvidences} 条证据关联的需求不存在，已转为未归类证据`,
    )
  }

  return {
    ok: true,
    requirements,
    evidences: normalized.evidences,
    warnings,
  }
}
