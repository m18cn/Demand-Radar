import { describe, expect, it } from 'vitest'
import type { Evidence } from '@/types/evidence'
import type { Requirement } from '@/types/requirement'
import {
  countIndependentSources,
  isDirectUserEvidence,
  resolveRequirementConfidence,
  suggestEvidenceConfidence,
} from '@/lib/evidenceConfidence'

let seq = 0
function makeEvidence(overrides: Partial<Evidence> = {}): Evidence {
  seq += 1
  return {
    id: `ev-${seq}`,
    requirementId: 'req-1',
    title: `evidence ${seq}`,
    sourceType: 'community',
    sourceName: 'V2EX',
    sourceUrl: `https://example${seq}.com/post/${seq}`,
    originalContent: '原文内容',
    excerpt: '',
    targetUser: '独立开发者',
    scenario: '场景',
    painPoint: '痛点',
    observedBehavior: '抱怨',
    evidenceType: 'complaint',
    collectedAt: '2026-12-31T00:00:00.000Z',
    notes: '',
    createdAt: '2026-12-31T00:00:00.000Z',
    updatedAt: '2026-12-31T00:00:00.000Z',
    ...overrides,
  }
}

function makeRequirement(overrides: Partial<Requirement> = {}): Requirement {
  return {
    id: 'req-1',
    title: '测试需求',
    description: '',
    targetUser: '独立开发者',
    scenario: '',
    painPoints: [],
    competitors: [],
    source: { type: 'other' },
    tags: [],
    status: 'inbox',
    scores: {
      frequency: 5,
      pain: 5,
      willingnessToPay: 5,
      marketDemand: 5,
      feasibility: 5,
    },
    opportunityScore: 100,
    discoveredAt: '2026-12-31T00:00:00.000Z',
    createdAt: '2026-12-31T00:00:00.000Z',
    updatedAt: '2026-12-31T00:00:00.000Z',
    ...overrides,
  }
}

describe('suggestEvidenceConfidence', () => {
  it('无证据时为 none', () => {
    const result = suggestEvidenceConfidence([])
    expect(result.level).toBe('none')
  })

  it('只有 1 条证据时为 insufficient', () => {
    const result = suggestEvidenceConfidence([makeEvidence()])
    expect(result.level).toBe('insufficient')
    expect(result.basis).toContain('单一证据')
  })

  it('多条证据来自同一来源仍为 insufficient', () => {
    const list = [
      makeEvidence({ sourceUrl: 'https://same.example.com/a' }),
      makeEvidence({ sourceUrl: 'https://same.example.com/b' }),
      makeEvidence({ sourceUrl: 'https://same.example.com/c' }),
    ]
    expect(suggestEvidenceConfidence(list).level).toBe('insufficient')
    expect(suggestEvidenceConfidence(list).basis).toContain('同一来源')
  })

  it('只有行业趋势/产品案例等非用户证据时为 insufficient', () => {
    const list = [
      makeEvidence({ evidenceType: 'market_signal', sourceType: 'report' }),
      makeEvidence({ evidenceType: 'complaint', sourceType: 'product' }),
    ]
    expect(suggestEvidenceConfidence(list).level).toBe('insufficient')
    expect(suggestEvidenceConfidence(list).basis).toContain('缺少直接用户需求证据')
  })

  it('2 条独立来源的直接用户证据为 some', () => {
    const list = [makeEvidence(), makeEvidence()]
    expect(suggestEvidenceConfidence(list).level).toBe('some')
  })

  it('至少 3 条独立来源的直接用户证据为 sufficient', () => {
    const list = [makeEvidence(), makeEvidence(), makeEvidence()]
    expect(suggestEvidenceConfidence(list).level).toBe('sufficient')
  })

  it('宣传/报告来源即使类型是 complaint 也不算直接用户证据', () => {
    expect(
      isDirectUserEvidence(makeEvidence({ sourceType: 'report' })),
    ).toBe(false)
    expect(
      isDirectUserEvidence(makeEvidence({ sourceType: 'community' })),
    ).toBe(true)
  })

  it('独立来源按域名去重', () => {
    const list = [
      makeEvidence({ sourceUrl: 'https://a.example.com/1' }),
      makeEvidence({ sourceUrl: 'https://a.example.com/2' }),
      makeEvidence({ sourceName: 'V2EX', sourceUrl: '' }),
    ]
    expect(countIndependentSources(list)).toBe(2)
  })
})

describe('resolveRequirementConfidence', () => {
  it('无证据时直接为 derived 且级别 none，与机会评分无关', () => {
    const resolved = resolveRequirementConfidence(makeRequirement({ opportunityScore: 100 }), [])
    expect(resolved.status).toBe('derived')
    expect(resolved.level).toBe('none')
  })

  it('有证据但未人工确认时为 suggested（待评估）', () => {
    const resolved = resolveRequirementConfidence(makeRequirement(), [makeEvidence()])
    expect(resolved.status).toBe('suggested')
    expect(resolved.suggestion.level).toBe('insufficient')
  })

  it('人工确认优先于系统建议', () => {
    const req = makeRequirement({
      evidenceConfidence: {
        level: 'insufficient',
        basis: '人工判断：来源不可靠',
        assessedAt: '2026-12-31T00:00:00.000Z',
      },
    })
    const resolved = resolveRequirementConfidence(req, [
      makeEvidence(),
      makeEvidence(),
      makeEvidence(),
    ])
    expect(resolved.status).toBe('assessed')
    expect(resolved.level).toBe('insufficient')
    expect(resolved.basis).toBe('人工判断：来源不可靠')
  })
})
