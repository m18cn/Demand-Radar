import { describe, expect, it } from 'vitest'
import { buildExportPayload, parseImportedData } from '@/lib/dataTransfer'
import type { Evidence } from '@/types/evidence'
import type { Requirement } from '@/types/requirement'

function requirement(id: string): Requirement {
  return {
    id,
    title: `需求 ${id}`,
    description: '',
    targetUser: '用户',
    scenario: '',
    painPoints: [],
    competitors: [],
    source: { type: 'other' },
    tags: [],
    status: 'inbox',
    scores: {
      frequency: 3,
      pain: 3,
      willingnessToPay: 3,
      marketDemand: 3,
      feasibility: 3,
    },
    opportunityScore: 60,
    discoveredAt: '2026-01-01T00:00:00.000Z',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

function evidence(id: string, requirementId: string | null): Evidence {
  return {
    id,
    requirementId,
    title: `证据 ${id}`,
    sourceType: 'community',
    sourceName: 'V2EX',
    sourceUrl: 'https://v2ex.com/t/1',
    originalContent: '原始内容\n第二行',
    excerpt: '摘录',
    targetUser: '独立开发者',
    scenario: '场景',
    painPoint: '痛点',
    observedBehavior: '抱怨',
    evidenceType: 'complaint',
    collectedAt: '2026-12-31T00:00:00.000Z',
    notes: '',
    createdAt: '2026-12-31T00:00:00.000Z',
    updatedAt: '2026-12-31T00:00:00.000Z',
  }
}

describe('parseImportedData', () => {
  it('兼容旧格式 Requirement[]，evidences 为空', () => {
    const result = parseImportedData(JSON.stringify([requirement('r1')]))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.requirements.map((r) => r.id)).toEqual(['r1'])
    expect(result.evidences).toEqual([])
    expect(result.warnings).toEqual([])
  })

  it('v2 导出格式完整保留证据、关联关系、证据层级、立场与原始内容', () => {
    const payload = buildExportPayload(
      [requirement('r1'), requirement('r2')],
      [
        evidence('e1', 'r1'),
        {
          ...evidence('e2', null),
          evidenceLevel: 'L4' as const,
          stance: 'contradicts' as const,
        },
      ],
    )
    const result = parseImportedData(JSON.stringify(payload))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.requirements).toHaveLength(2)
    expect(result.evidences).toHaveLength(2)
    expect(result.evidences.find((e) => e.id === 'e1')?.requirementId).toBe('r1')
    expect(result.evidences.find((e) => e.id === 'e2')?.requirementId).toBeNull()
    expect(result.evidences.find((e) => e.id === 'e1')?.originalContent).toBe(
      '原始内容\n第二行',
    )
    expect(result.evidences.find((e) => e.id === 'e2')?.evidenceLevel).toBe('L4')
    expect(result.evidences.find((e) => e.id === 'e2')?.stance).toBe('contradicts')
    expect(result.evidences.find((e) => e.id === 'e1')?.stance).toBeUndefined()
  })

  it('导入时检查 Evidence 关联关系：悬空关联转为未归类并提示', () => {
    const payload = {
      version: 2,
      requirements: [requirement('r1')],
      evidences: [evidence('e1', 'r1'), evidence('e2', 'missing')],
    }
    const result = parseImportedData(JSON.stringify(payload))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.evidences.find((e) => e.id === 'e2')?.requirementId).toBeNull()
    expect(result.warnings.join('')).toContain('已转为未归类')
  })

  it('导入时忽略无效证据并给出提示', () => {
    const payload = {
      version: 2,
      requirements: [requirement('r1')],
      evidences: [evidence('e1', 'r1'), { id: 'broken' }],
    }
    const result = parseImportedData(JSON.stringify(payload))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.evidences).toHaveLength(1)
    expect(result.warnings.join('')).toContain('无效证据')
  })

  it('非法 JSON 与非法结构返回错误', () => {
    expect(parseImportedData('not json').ok).toBe(false)
    expect(parseImportedData(JSON.stringify({ foo: 1 })).ok).toBe(false)
    expect(
      parseImportedData(
        JSON.stringify({ requirements: [requirement('r1')], evidences: 'x' }),
      ).ok,
    ).toBe(false)
    expect(parseImportedData(JSON.stringify([{ id: 'bad' }])).ok).toBe(false)
  })
})
