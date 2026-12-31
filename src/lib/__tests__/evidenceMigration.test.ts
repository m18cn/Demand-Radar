import { describe, expect, it } from 'vitest'
import {
  normalizeData,
  removeRequirementCascade,
} from '@/lib/evidenceMigration'
import type { Evidence } from '@/types/evidence'
import type { Requirement } from '@/types/requirement'

const legacyRequirement = {
  id: 'req-old',
  title: '旧数据需求',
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

function makeEvidence(id: string, requirementId: string | null): Evidence {
  return {
    id,
    requirementId,
    title: id,
    sourceType: 'community',
    sourceName: '',
    sourceUrl: '',
    originalContent: '原文',
    excerpt: '',
    targetUser: '',
    scenario: '',
    painPoint: '',
    observedBehavior: '',
    evidenceType: 'complaint',
    collectedAt: '2026-12-31T00:00:00.000Z',
    notes: '',
    createdAt: '2026-12-31T00:00:00.000Z',
    updatedAt: '2026-12-31T00:00:00.000Z',
  }
}

describe('normalizeData 旧数据兼容', () => {
  it('旧 Requirement 缺少 evidenceConfidence 仍通过校验且不丢字段', () => {
    const result = normalizeData([legacyRequirement], [])
    expect(result.droppedRequirements).toBe(0)
    expect(result.requirements).toHaveLength(1)
    expect(result.requirements[0]).toEqual(legacyRequirement)
    expect(result.evidences).toEqual([])
  })

  it('无效记录逐条丢弃并计数', () => {
    const result = normalizeData(
      [legacyRequirement, { id: 'bad' }],
      [makeEvidence('ok', null), { id: 'bad-evidence' }],
    )
    expect(result.requirements).toHaveLength(1)
    expect(result.droppedRequirements).toBe(1)
    expect(result.evidences).toHaveLength(1)
    expect(result.droppedEvidences).toBe(1)
  })

  it('悬空的 requirementId 自动转为未归类并保留原文', () => {
    const orphan = makeEvidence('orphan', 'missing-req')
    const result = normalizeData([legacyRequirement], [orphan])
    expect(result.evidences[0].requirementId).toBeNull()
    expect(result.evidences[0].originalContent).toBe('原文')
    expect(result.unlinkedEvidences).toBe(1)
  })

  it('旧证据缺少 evidenceLevel 时保留且不丢失，按自动推导处理', () => {
    const result = normalizeData([legacyRequirement], [makeEvidence('old', 'req-old')])
    expect(result.evidences[0].evidenceLevel).toBeUndefined()
    expect(result.droppedEvidences).toBe(0)
  })

  it('旧证据缺少可选文本字段时补空串', () => {
    const { notes: _notes, ...partial } = makeEvidence('partial', 'req-old')
    const result = normalizeData([legacyRequirement], [partial])
    expect(result.evidences[0].notes).toBe('')
    expect(result.droppedEvidences).toBe(0)
  })

  it('证据立场：旧数据缺失保留 undefined（默认背景），合法保留，非法忽略且不丢证据', () => {
    const old = makeEvidence('old', 'req-old')
    const supports = { ...makeEvidence('supports', 'req-old'), stance: 'supports' }
    const invalid = { ...makeEvidence('invalid', 'req-old'), stance: 'neutral' }
    const result = normalizeData([legacyRequirement], [old, supports, invalid])
    expect(result.droppedEvidences).toBe(0)
    expect(result.evidences.find((e) => e.id === 'old')?.stance).toBeUndefined()
    expect(result.evidences.find((e) => e.id === 'supports')?.stance).toBe('supports')
    expect(result.evidences.find((e) => e.id === 'invalid')?.stance).toBeUndefined()
    expect(result.evidences.find((e) => e.id === 'invalid')?.originalContent).toBe('原文')
  })
})

describe('removeRequirementCascade', () => {
  it('删除需求时级联删除其证据，保留其他证据与未归类证据', () => {
    const requirements = [legacyRequirement, { ...legacyRequirement, id: 'req-2' }] as Requirement[]
    const evidences = [
      makeEvidence('e1', 'req-old'),
      makeEvidence('e2', 'req-old'),
      makeEvidence('e3', 'req-2'),
      makeEvidence('e4', null),
    ]
    const result = removeRequirementCascade(requirements, evidences, 'req-old')
    expect(result.requirements.map((r) => r.id)).toEqual(['req-2'])
    expect(result.evidences.map((e) => e.id)).toEqual(['e3', 'e4'])
  })
})
