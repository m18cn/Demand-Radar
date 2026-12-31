import { describe, expect, it } from 'vitest'
import {
  assessAttractiveness,
  assessCredibility,
  buildOpportunityAssessment,
} from '@/lib/opportunityAssessment'
import type { Evidence } from '@/types/evidence'
import type { Requirement } from '@/types/requirement'

function requirement(
  id: string,
  opportunityScore: number,
  overrides: Partial<Requirement> = {},
): Requirement {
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
      frequency: 4,
      pain: 4,
      willingnessToPay: 4,
      marketDemand: 4,
      feasibility: 4,
    },
    opportunityScore,
    discoveredAt: '2026-12-31T00:00:00.000Z',
    createdAt: '2026-12-31T00:00:00.000Z',
    updatedAt: '2026-12-31T00:00:00.000Z',
    ...overrides,
  }
}

let seq = 0
function evidence(overrides: Partial<Evidence> = {}): Evidence {
  seq += 1
  return {
    id: `ev-${seq}`,
    requirementId: 'r1',
    title: `证据 ${seq}`,
    sourceType: 'community',
    sourceName: 'V2EX',
    sourceUrl: `https://example${seq}.com/t/${seq}`,
    originalContent: '原文',
    excerpt: '',
    targetUser: '用户',
    scenario: '',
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

const assessed = (level: 'some' | 'sufficient' | 'insufficient') => ({
  evidenceConfidence: {
    level,
    basis: '人工确认',
    assessedAt: '2026-12-31T00:00:00.000Z',
  },
})

describe('assessAttractiveness', () => {
  it('按现有机会分阈值给出高/中/低吸引力', () => {
    expect(assessAttractiveness(requirement('a', 80)).level).toBe('high')
    expect(assessAttractiveness(requirement('b', 72)).level).toBe('high')
    expect(assessAttractiveness(requirement('c', 60)).level).toBe('mid')
    expect(assessAttractiveness(requirement('d', 47)).level).toBe('low')
  })
})

describe('assessCredibility', () => {
  it('与机会评分无关：高分但无证据仍为未验证', () => {
    const result = assessCredibility(requirement('r', 100), [])
    expect(result.level).toBe('unverified')
  })

  it('低分但有充分证据为已验证', () => {
    const req = requirement('r', 20, assessed('sufficient'))
    const result = assessCredibility(req, [
      evidence({ evidenceType: 'paid' }),
      evidence(),
    ])
    expect(result.level).toBe('verified')
    expect(result.hasPayment).toBe(true)
  })

  it('有证据未确认且系统建议达标时为待评估', () => {
    const result = assessCredibility(requirement('r', 90), [
      evidence(),
      evidence(),
    ])
    expect(result.level).toBe('pending')
  })

  it('仅有 L1 证据为证据不足', () => {
    const result = assessCredibility(requirement('r', 90), [
      evidence({ evidenceType: 'market_signal', sourceType: 'report' }),
      evidence({ evidenceType: 'market_signal', sourceType: 'report' }),
    ])
    expect(result.level).toBe('insufficient')
  })

  it('人工确认「有一定证据」为部分验证', () => {
    const req = requirement('r', 90, assessed('some'))
    const result = assessCredibility(req, [evidence()])
    expect(result.level).toBe('partial')
  })
})

describe('buildOpportunityAssessment 双维度结论', () => {
  it('高吸引力 + 已验证 → 值得进入 MVP 评估', () => {
    const req = requirement('r1', 85, assessed('sufficient'))
    const result = buildOpportunityAssessment(req, [evidence()])
    expect(result.verdict.category).toBe('strong_candidate')
  })

  it('高吸引力 + 无证据 → 先补证据再决定，不推荐直接 MVP', () => {
    const result = buildOpportunityAssessment(requirement('r1', 85), [])
    expect(result.verdict.category).toBe('validate_first')
    expect(result.verdict.advice).toContain('先补充证据')
  })

  it('中吸引力 + 已验证 → 谨慎评估', () => {
    const req = requirement('r1', 60, assessed('sufficient'))
    const result = buildOpportunityAssessment(req, [evidence()])
    expect(result.verdict.category).toBe('cautious')
  })

  it('低吸引力 + 未验证 → 低优先级', () => {
    const result = buildOpportunityAssessment(requirement('r1', 30), [])
    expect(result.verdict.category).toBe('low_priority')
  })

  it('低吸引力 + 已验证 → 谨慎评估且提示可能不值得投入', () => {
    const req = requirement('r1', 30, assessed('sufficient'))
    const result = buildOpportunityAssessment(req, [evidence()])
    expect(result.verdict.category).toBe('cautious')
    expect(result.verdict.advice).toContain('不值得投入')
  })
})
