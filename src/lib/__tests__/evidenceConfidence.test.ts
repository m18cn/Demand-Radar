import { describe, expect, it } from 'vitest'
import type { Evidence } from '@/types/evidence'
import type { Requirement } from '@/types/requirement'
import {
  countIndependentSources,
  deriveEvidenceLevel,
  effectiveEvidenceLevel,
  effectiveEvidenceStance,
  isDirectUserEvidence,
  resolveRequirementConfidence,
  suggestEvidenceConfidence,
  summarizeEvidenceQuality,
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

describe('证据层级推导', () => {
  it('按来源与证据类型映射 L1-L4', () => {
    expect(deriveEvidenceLevel(makeEvidence({ evidenceType: 'market_signal' }))).toBe('L1')
    expect(deriveEvidenceLevel(makeEvidence({ evidenceType: 'other' }))).toBe('L1')
    expect(deriveEvidenceLevel(makeEvidence({ evidenceType: 'complaint', sourceType: 'report' }))).toBe('L1')
    expect(deriveEvidenceLevel(makeEvidence({ evidenceType: 'complaint', sourceType: 'product' }))).toBe('L1')
    expect(deriveEvidenceLevel(makeEvidence({ evidenceType: 'help_seeking' }))).toBe('L2')
    expect(deriveEvidenceLevel(makeEvidence({ evidenceType: 'seeking_alternative' }))).toBe('L2')
    expect(deriveEvidenceLevel(makeEvidence({ evidenceType: 'workaround' }))).toBe('L3')
    expect(deriveEvidenceLevel(makeEvidence({ evidenceType: 'hiring' }))).toBe('L3')
    expect(deriveEvidenceLevel(makeEvidence({ evidenceType: 'paid' }))).toBe('L4')
    expect(deriveEvidenceLevel(makeEvidence({ evidenceType: 'purchased' }))).toBe('L4')
  })

  it('人工指定层级优先于自动推导，且不会被来源类型压制', () => {
    const ev = makeEvidence({
      evidenceType: 'paid',
      sourceType: 'report',
      evidenceLevel: 'L4',
    })
    expect(deriveEvidenceLevel(ev)).toBe('L1')
    expect(effectiveEvidenceLevel(ev)).toBe('L4')
  })

  it('宣传/报告来源即使类型是 complaint 也不算直接用户证据', () => {
    expect(isDirectUserEvidence(makeEvidence({ sourceType: 'report' }))).toBe(false)
    expect(isDirectUserEvidence(makeEvidence({ sourceType: 'community' }))).toBe(true)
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

describe('suggestEvidenceConfidence', () => {
  it('无证据时为 none', () => {
    expect(suggestEvidenceConfidence([]).level).toBe('none')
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
    expect(suggestEvidenceConfidence(list).basis).toContain('缺少独立性')
  })

  it('只有行业趋势/产品案例等 L1 证据时为 insufficient，数量再多也不升级', () => {
    const list = [
      makeEvidence({ evidenceType: 'market_signal', sourceType: 'report' }),
      makeEvidence({ evidenceType: 'complaint', sourceType: 'product' }),
      makeEvidence({ evidenceType: 'market_signal', sourceType: 'community' }),
      makeEvidence({ evidenceType: 'complaint', sourceType: 'report' }),
    ]
    expect(suggestEvidenceConfidence(list).level).toBe('insufficient')
    expect(suggestEvidenceConfidence(list).basis).toContain('仅有 L1 市场观察证据')
  })

  it('大量 L1 加 1 条 L2 仍为 insufficient', () => {
    const list = [
      makeEvidence({ evidenceType: 'market_signal' }),
      makeEvidence({ evidenceType: 'market_signal' }),
      makeEvidence({ evidenceType: 'complaint' }),
    ]
    expect(suggestEvidenceConfidence(list).level).toBe('insufficient')
  })

  it('2 条独立来源的 L2 证据为 some', () => {
    const list = [makeEvidence(), makeEvidence()]
    expect(suggestEvidenceConfidence(list).level).toBe('some')
  })

  it('至少 3 条 L2 证据且来自 3 个独立来源为 sufficient', () => {
    const list = [makeEvidence(), makeEvidence(), makeEvidence()]
    expect(suggestEvidenceConfidence(list).level).toBe('sufficient')
  })

  it('2 条 L2 + 1 条 L4 付费证据（2 个独立来源）为 sufficient', () => {
    const list = [
      makeEvidence({ sourceUrl: 'https://a.example.com/1' }),
      makeEvidence({ sourceUrl: 'https://b.example.com/2' }),
      makeEvidence({ evidenceType: 'paid', sourceUrl: 'https://a.example.com/3' }),
    ]
    const result = suggestEvidenceConfidence(list)
    expect(result.level).toBe('sufficient')
    expect(result.basis).toContain('L4 付费证据')
  })

  it('2 条 L3 行为证据来自 2 个独立来源为 sufficient', () => {
    const list = [
      makeEvidence({ evidenceType: 'workaround' }),
      makeEvidence({ evidenceType: 'hiring' }),
    ]
    expect(suggestEvidenceConfidence(list).level).toBe('sufficient')
  })

  it('L2 证据集中在同一域名，即使有其他来源的 L1 也为 insufficient', () => {
    const list = [
      makeEvidence({ sourceUrl: 'https://same.example.com/a' }),
      makeEvidence({ sourceUrl: 'https://same.example.com/b' }),
      makeEvidence({ evidenceType: 'market_signal', sourceUrl: 'https://news.example.com/c' }),
    ]
    expect(suggestEvidenceConfidence(list).level).toBe('insufficient')
  })
})

describe('证据立场', () => {
  it('缺失 stance 时默认背景，显式立场原样生效', () => {
    expect(effectiveEvidenceStance(makeEvidence())).toBe('context')
    expect(effectiveEvidenceStance(makeEvidence({ stance: 'supports' }))).toBe('supports')
    expect(effectiveEvidenceStance(makeEvidence({ stance: 'contradicts' }))).toBe('contradicts')
  })

  it('立场不改变置信度建议：支持/反证数量变化不影响同层级结果', () => {
    const supports = [
      makeEvidence({ stance: 'supports' }),
      makeEvidence({ stance: 'supports' }),
    ]
    const withContradictions = [
      makeEvidence({ stance: 'contradicts' }),
      makeEvidence({ stance: 'contradicts' }),
    ]
    expect(suggestEvidenceConfidence(supports).level).toBe(
      suggestEvidenceConfidence(withContradictions).level,
    )
    expect(suggestEvidenceConfidence(withContradictions).level).toBe('some')
  })
})

describe('summarizeEvidenceQuality', () => {
  it('统计各层级数量、立场构成、独立来源、行为与付费信号', () => {
    const list = [
      makeEvidence({ evidenceType: 'market_signal', sourceUrl: 'https://news.example.com/1' }),
      makeEvidence({ sourceUrl: 'https://a.example.com/1', stance: 'supports' }),
      makeEvidence({ evidenceType: 'workaround', sourceUrl: 'https://a.example.com/2', stance: 'contradicts' }),
      makeEvidence({ evidenceType: 'paid', sourceUrl: 'https://b.example.com/1', stance: 'supports' }),
    ]
    const summary = summarizeEvidenceQuality(list)
    expect(summary.byLevel).toEqual({ L1: 1, L2: 1, L3: 1, L4: 1 })
    expect(summary.byStance).toEqual({ supports: 2, contradicts: 1, context: 1 })
    expect(summary.independentSources).toBe(3)
    expect(summary.userEvidence).toBe(3)
    expect(summary.independentUserSources).toBe(2)
    expect(summary.behaviorEvidence).toBe(2)
    expect(summary.paymentEvidence).toBe(1)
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
