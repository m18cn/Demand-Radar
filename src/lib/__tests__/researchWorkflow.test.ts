import { describe, expect, it } from 'vitest'
import {
  clearDecision,
  evidenceCountByStage,
  getStageState,
  researchProgressStats,
  setDecision,
  setStageState,
} from '@/lib/researchWorkflow'
import { validateRequirement } from '@/lib/validation/requirementSchema'
import { validateEvidence } from '@/lib/validation/evidenceSchema'
import type { Evidence } from '@/types/evidence'
import type { Requirement } from '@/types/requirement'

function baseRequirement(): Requirement {
  return {
    id: 'req-1',
    title: '测试需求',
    description: '',
    targetUser: '',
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

function baseEvidence(overrides: Partial<Evidence> = {}): Evidence {
  return {
    id: 'ev-1',
    requirementId: 'req-1',
    title: '证据',
    sourceType: 'community',
    sourceName: 'V2EX',
    sourceUrl: 'https://v2ex.com/t/1',
    originalContent: '原文',
    excerpt: '',
    targetUser: '',
    scenario: '',
    painPoint: '',
    observedBehavior: '',
    evidenceType: 'complaint',
    collectedAt: '2026-01-01T00:00:00.000Z',
    notes: '',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

describe('研究工作流状态操作', () => {
  it('未开始时所有阶段默认为 todo 且笔记为空', () => {
    expect(getStageState(undefined, 'users')).toEqual({
      status: 'todo',
      notes: '',
    })
  })

  it('setStageState 不可变更新且保留其他阶段', () => {
    const r1 = setStageState(undefined, 'discovery', {
      status: 'done',
      notes: '已记录初步信号',
    })
    const r2 = setStageState(r1, 'users', { status: 'in_progress' })
    expect(getStageState(r2, 'discovery')).toEqual({
      status: 'done',
      notes: '已记录初步信号',
    })
    expect(getStageState(r2, 'users').status).toBe('in_progress')
    expect(getStageState(r1, 'users').status).toBe('todo')
    expect(r2.updatedAt).toBeTruthy()
  })

  it('setDecision / clearDecision 保留阶段进度', () => {
    const base = setStageState(undefined, 'users', { status: 'done' })
    const decided = setDecision(
      base,
      'pause',
      '  缺少付费证据  ',
      '2026-12-31T00:00:00.000Z',
    )
    expect(decided.decision).toEqual({
      outcome: 'pause',
      rationale: '缺少付费证据',
      decidedAt: '2026-12-31T00:00:00.000Z',
    })
    expect(getStageState(decided, 'users').status).toBe('done')
    const cleared = clearDecision(decided)
    expect(cleared.decision).toBeUndefined()
    expect(getStageState(cleared, 'users').status).toBe('done')
  })

  it('researchProgressStats 只统计已完成阶段', () => {
    let research = setStageState(undefined, 'discovery', { status: 'done' })
    research = setStageState(research, 'users', { status: 'done' })
    research = setStageState(research, 'alternatives', { status: 'in_progress' })
    expect(researchProgressStats(research)).toEqual({
      total: 5,
      done: 2,
      inProgress: 1,
      percent: 40,
    })
    expect(researchProgressStats(undefined)).toEqual({
      total: 5,
      done: 0,
      inProgress: 0,
      percent: 0,
    })
  })

  it('evidenceCountByStage 只统计当前需求且已归档的证据', () => {
    const counts = evidenceCountByStage('req-1', [
      { requirementId: 'req-1', researchStage: 'users' },
      { requirementId: 'req-1', researchStage: 'users' },
      { requirementId: 'req-1' },
      { requirementId: 'req-2', researchStage: 'users' },
      { requirementId: null, researchStage: 'commercial' },
    ])
    expect(counts.users).toBe(2)
    expect(counts.discovery).toBe(0)
    expect(counts.commercial).toBe(0)
  })
})

describe('研究工作流数据兼容', () => {
  it('旧需求没有 research 字段仍通过校验', () => {
    const parsed = validateRequirement(baseRequirement())
    expect(parsed).not.toBeNull()
    expect(parsed?.research).toBeUndefined()
  })

  it('合法 research 字段被完整保留', () => {
    const req = {
      ...baseRequirement(),
      research: {
        stages: {
          discovery: { status: 'done', notes: '已有发现' },
          commercial: { status: 'in_progress', notes: '' },
        },
        decision: {
          outcome: 'continue',
          rationale: '继续验证',
          decidedAt: '2026-12-31T00:00:00.000Z',
        },
      },
    }
    const parsed = validateRequirement(req)
    expect(parsed?.research?.stages?.discovery).toEqual({
      status: 'done',
      notes: '已有发现',
    })
    expect(parsed?.research?.decision?.outcome).toBe('continue')
  })

  it('research 字段损坏时忽略该字段而不丢弃需求', () => {
    const req = {
      ...baseRequirement(),
      research: { stages: { discovery: { status: 'invalid' } } },
    }
    const parsed = validateRequirement(req)
    expect(parsed).not.toBeNull()
    expect(parsed?.id).toBe('req-1')
    expect(parsed?.research).toBeUndefined()
  })

  it('证据的 researchStage 合法保留，非法忽略且不丢证据', () => {
    const ok = validateEvidence({ ...baseEvidence(), researchStage: 'intensity' })
    expect(ok?.researchStage).toBe('intensity')
    const bad = validateEvidence({
      ...baseEvidence(),
      researchStage: 'not-a-stage',
    })
    expect(bad).not.toBeNull()
    expect(bad?.researchStage).toBeUndefined()
    const badLevelAndStage = validateEvidence({
      ...baseEvidence(),
      evidenceLevel: 'L9',
      researchStage: 'x',
    })
    expect(badLevelAndStage?.id).toBe('ev-1')
  })
})
