import { describe, expect, it } from 'vitest'
import {
  buildResearchTasks,
  countEvidenceMetrics,
} from '@/lib/researchTasks'
import type { Evidence } from '@/types/evidence'
import type { Requirement } from '@/types/requirement'

function requirement(
  id: string,
  overrides: Partial<Requirement> = {},
): Requirement {
  return {
    id,
    title: `需求 ${id}`,
    description: '',
    targetUser: '独立开发者',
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
    opportunityScore: 80,
    discoveredAt: '2026-12-31T00:00:00.000Z',
    createdAt: '2026-12-31T00:00:00.000Z',
    updatedAt: '2026-12-31T00:00:00.000Z',
    ...overrides,
  }
}

function evidence(
  id: string,
  requirementId: string | null,
  overrides: Partial<Evidence> = {},
): Evidence {
  return {
    id,
    requirementId,
    title: id,
    sourceType: 'community',
    sourceName: 'V2EX',
    sourceUrl: `https://example${id}.com/x`,
    originalContent: '原文',
    excerpt: '',
    targetUser: '独立开发者',
    scenario: '',
    painPoint: '痛点',
    observedBehavior: '在评论区抱怨',
    evidenceType: 'complaint',
    collectedAt: '2026-12-31T00:00:00.000Z',
    notes: '',
    createdAt: '2026-12-31T00:00:00.000Z',
    updatedAt: '2026-12-31T00:00:00.000Z',
    ...overrides,
  }
}

describe('countEvidenceMetrics', () => {
  const assessed = (level: 'some' | 'sufficient' | 'insufficient') => ({
    evidenceConfidence: {
      level,
      basis: '人工确认',
      assessedAt: '2026-12-31T00:00:00.000Z',
    },
  })
  const reqs = [
    requirement('no-evidence'),
    requirement('one-evidence'),
    requirement('three-evidence'),
    requirement('assessed-sufficient', assessed('sufficient')),
    requirement('assessed-some', assessed('some')),
  ]
  const evs = [
    evidence('e1', 'one-evidence'),
    evidence('e2', null),
    evidence('e3', 'three-evidence'),
    evidence('e4', 'three-evidence'),
    evidence('e5', 'three-evidence'),
    evidence('e6', 'assessed-sufficient'),
    evidence('e7', 'assessed-some'),
  ]

  it('互斥分类：缺少证据 / 证据不足 / 待评估 / 有一定证据 / 证据较充分', () => {
    const metrics = countEvidenceMetrics(reqs, evs)
    expect(metrics.totalEvidence).toBe(7)
    expect(metrics.unclassifiedEvidence).toBe(1)
    expect(metrics.missingEvidenceRequirements).toBe(1)
    // one-evidence：1 条证据 → 证据不足
    expect(metrics.insufficientEvidenceRequirements).toBe(1)
    // three-evidence：3 条独立 L2 证据建议为充分，但尚未人工确认 → 待评估
    expect(metrics.unassessedEvidenceRequirements).toBe(1)
    expect(metrics.someEvidenceRequirements).toBe(1)
    expect(metrics.sufficientEvidenceRequirements).toBe(1)
  })

  it('全部 L1 市场观察证据计为证据不足', () => {
    const metrics = countEvidenceMetrics(
      [requirement('r1')],
      [
        evidence('m1', 'r1', { evidenceType: 'market_signal' }),
        evidence('m2', 'r1', { evidenceType: 'market_signal', evidenceLevel: 'L2' }),
      ],
    )
    // m1 自动 L1，m2 人工指定 L2 且与 m1 同域？id 不同域名不同 → 2 个源，但仅 1 条 L2 → 仍不足
    expect(metrics.insufficientEvidenceRequirements).toBe(1)
    expect(metrics.unassessedEvidenceRequirements).toBe(0)
  })
})

describe('buildResearchTasks', () => {
  it('无证据的高机会需求优先，低机会无证据不因无证据入列', () => {
    const tasks = buildResearchTasks(
      [
        requirement('high', { opportunityScore: 80 }),
        requirement('low', { opportunityScore: 40, targetUser: '有用户' }),
      ],
      [],
    )
    expect(tasks[0].requirement.id).toBe('high')
    expect(tasks[0].reasons).toContain('no_evidence_high_opportunity')
    expect(tasks[0].reasons).toContain('missing_behavior')
    const low = tasks.find((t) => t.requirement.id === 'low')
    expect(low?.reasons).not.toContain('no_evidence_high_opportunity')
  })

  it('单一来源证据与缺失行为/目标用户识别', () => {
    const tasks = buildResearchTasks(
      [requirement('r1', { targetUser: '' })],
      [evidence('e1', 'r1', { targetUser: '', observedBehavior: '' })],
    )
    expect(tasks[0].reasons).toEqual([
      'single_source',
      'missing_target_user',
      'missing_behavior',
    ])
  })

  it('只有 L1 市场观察证据的需求标记 market_only 且不作为单一来源', () => {
    const tasks = buildResearchTasks(
      [requirement('r1')],
      [
        evidence('m1', 'r1', { evidenceType: 'market_signal', sourceType: 'report' }),
        evidence('m2', 'r1', { evidenceType: 'market_signal', sourceType: 'community' }),
        evidence('m3', 'r1', { evidenceType: 'complaint', sourceType: 'product' }),
      ],
    )
    expect(tasks[0].reasons).toContain('market_only')
    expect(tasks[0].reasons).not.toContain('single_source')
  })

  it('证据中的目标用户与行为可补足需求缺失信息，不再成为待研究任务', () => {
    const req = requirement('r1', { targetUser: '' })
    const evs = [
      evidence('e1', 'r1', { observedBehavior: '已经付费购买替代品' }),
      evidence('e2', 'r1'),
    ]
    expect(buildResearchTasks([req], evs)).toEqual([])
    // 补足之前的对照：只有一条证据时仍会因单一来源入列
    expect(buildResearchTasks([req], [evs[0]])[0].reasons).toEqual([
      'single_source',
    ])
  })

  it('已拒绝需求不进入待研究任务', () => {
    const tasks = buildResearchTasks(
      [requirement('r1', { status: 'rejected', targetUser: '' })],
      [],
    )
    expect(tasks).toEqual([])
  })
})
