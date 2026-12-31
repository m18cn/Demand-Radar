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
  const reqs = [
    requirement('no-evidence'),
    requirement('one-evidence'),
    requirement('three-evidence'),
    requirement('assessed-sufficient', {
      evidenceConfidence: {
        level: 'sufficient',
        basis: '人工确认',
        assessedAt: '2026-12-31T00:00:00.000Z',
      },
    }),
  ]
  const evs = [
    evidence('e1', 'one-evidence'),
    evidence('e2', null),
    evidence('e3', 'three-evidence'),
    evidence('e4', 'three-evidence'),
    evidence('e5', 'three-evidence'),
    evidence('e6', 'assessed-sufficient'),
  ]

  it('统计总数、未归类、缺少证据与待补充证据', () => {
    const metrics = countEvidenceMetrics(reqs, evs)
    expect(metrics.totalEvidence).toBe(6)
    expect(metrics.unclassifiedEvidence).toBe(1)
    expect(metrics.missingEvidenceRequirements).toBe(1)
    // 只有 one-evidence（证据不足）；three-evidence 的 3 条独立直接证据建议为「证据较充分」
    expect(metrics.needsMoreEvidenceRequirements).toBe(1)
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
    // low 仍因缺少行为信息入列，但不应带 no_evidence_high_opportunity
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

  it('证据中的目标用户与行为可补足需求缺失信息，不再成为待研究任务', () => {
    const req = requirement('r1', { targetUser: '' })
    const evs = [
      evidence('e1', 'r1', { observedBehavior: '已经付费购买替代品' }),
      evidence('e2', 'r1'),
    ]
    expect(buildResearchTasks([req], evs)).toEqual([])
    // 补足之前的对照：去掉第二条独立来源证据时仍会因单一来源入列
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
