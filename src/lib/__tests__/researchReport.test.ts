import { describe, expect, it } from 'vitest'
import { buildResearchReport } from '@/lib/researchReport'
import type { Evidence } from '@/types/evidence'
import type { Requirement } from '@/types/requirement'

function makeRequirement(overrides: Partial<Requirement> = {}): Requirement {
  return {
    id: 'req-1',
    title: '测试需求：机加工报价',
    description: '需求描述第一行\n需求描述第二行',
    targetUser: '中小机加工厂',
    scenario: '接到询盘后报价',
    painPoints: ['报价耗时', '依赖老师傅'],
    currentSolution: 'Excel',
    competitors: ['黑湖科技'],
    source: { type: 'other', url: 'https://example.com/source', note: '桌面研究' },
    tags: ['工业AI'],
    status: 'researching',
    scores: {
      frequency: 4,
      pain: 5,
      willingnessToPay: 5,
      marketDemand: 5,
      feasibility: 2,
    },
    opportunityScore: 84,
    discoveredAt: '2026-12-31T00:00:00.000Z',
    createdAt: '2026-12-31T00:00:00.000Z',
    updatedAt: '2026-12-31T00:00:00.000Z',
    ...overrides,
  }
}

function makeEvidence(overrides: Partial<Evidence> = {}): Evidence {
  return {
    id: 'ev-1',
    requirementId: 'req-1',
    title: '用户抱怨报价慢',
    sourceType: 'community',
    sourceName: 'V2EX',
    sourceUrl: 'https://v2ex.com/t/1',
    originalContent: '原文第一行\n原文第二行',
    excerpt: '',
    targetUser: '报价员',
    scenario: '报价',
    painPoint: '耗时',
    observedBehavior: '发帖求助',
    evidenceType: 'complaint',
    collectedAt: '2026-12-31T00:00:00.000Z',
    notes: '匿名自述',
    createdAt: '2026-12-31T00:00:00.000Z',
    updatedAt: '2026-12-31T00:00:00.000Z',
    ...overrides,
  }
}

describe('buildResearchReport', () => {
  it('生成包含需求、双维度判断、置信度、证据原文、工作流与决策的 Markdown 报告', () => {
    const requirement = makeRequirement({
      evidenceConfidence: {
        level: 'some',
        basis: '人工判断：证据主要来自海外市场',
        assessedAt: '2026-12-31T00:00:00.000Z',
      },
      research: {
        stages: {
          discovery: { status: 'done', notes: '已收集市场信号' },
          users: { status: 'in_progress', notes: '正在访谈' },
        },
        decision: {
          outcome: 'pause',
          rationale: '先补充中国样本',
          decidedAt: '2026-12-31T00:00:00.000Z',
        },
      },
    })
    const evidences = [
      makeEvidence({ id: 'ev-1', stance: 'supports' }),
      makeEvidence({
        id: 'ev-2',
        title: '付费后取消',
        sourceType: 'community',
        sourceName: 'Reddit',
        sourceUrl: 'https://reddit.com/r/Machinists/1',
        evidenceType: 'purchased',
        stance: 'contradicts',
        originalContent: 'We cancelled after almost two years.',
      }),
    ]
    const report = buildResearchReport(
      requirement,
      evidences,
      new Date('2026-12-31T12:00:00.000Z'),
    )

    expect(report).toContain('# 研究报告：测试需求：机加工报价')
    expect(report).toContain('生成时间：2026-12-31T12:00:00.000Z')
    expect(report).toContain('未调用 AI')
    expect(report).toContain('状态：Researching')
    expect(report).toContain('机会评分：84')
    expect(report).toContain('机会吸引力：高吸引力 · 84')
    expect(report).toContain('验证可信度：部分验证')
    expect(report).toContain('当前结论：先补证据再决定')
    expect(report).toContain('当前置信度：有一定证据')
    expect(report).toContain('判断依据：人工判断：证据主要来自海外市场')
    expect(report).toContain('L1 0 条、L2 1 条、L3 0 条、L4 1 条')
    expect(report).toContain('支持 1 条、反证 1 条、背景 0 条')
    expect(report).toContain('## 四、证据清单（2 条）')
    expect(report).toContain('### 1. 用户抱怨报价慢')
    expect(report).toContain('- 立场：支持')
    expect(report).toContain('- 层级：L2 用户表达（自动推导）')
    expect(report).toContain('> 原文第一行\n> 原文第二行')
    expect(report).toContain('### 2. 付费后取消')
    expect(report).toContain('- 立场：反证')
    expect(report).toContain('- 层级：L4 付费证据（自动推导）')
    expect(report).toContain('> We cancelled after almost two years.')
    expect(report).toContain('- 进度：已完成 1/5 阶段，进行中 1（20%）')
    expect(report).toContain('### 1. 发现需求')
    expect(report).toContain('已收集市场信号')
    expect(report).toContain('### 2. 寻找真实用户')
    expect(report).toContain('正在访谈')
    expect(report).toContain('- 结论：暂缓')
    expect(report).toContain('- 依据：先补充中国样本')
    expect(report).toContain('置信度不由机会评分推算')
  })

  it('无证据、未开始工作流时也能生成报告并标注默认状态', () => {
    const report = buildResearchReport(
      makeRequirement(),
      [],
      new Date('2026-12-31T12:00:00.000Z'),
    )
    expect(report).toContain('当前置信度：无证据')
    expect(report).toContain('证据清单（0 条）')
    expect(report).toContain('暂无关联证据。')
    expect(report).toContain('- 进度：已完成 0/5 阶段（0%）')
    expect(report).toContain('未决策。')
  })

  it('缺少 stance 的旧证据按背景展示，且不修改传入的证据对象与原始内容', () => {
    const oldEvidence = makeEvidence()
    const originalBefore = oldEvidence.originalContent
    const report = buildResearchReport(
      makeRequirement(),
      [oldEvidence],
      new Date('2026-12-31T12:00:00.000Z'),
    )
    expect(report).toContain('- 立场：背景（默认背景）')
    expect(report).toContain('支持 0 条、反证 0 条、背景 1 条')
    expect(oldEvidence.stance).toBeUndefined()
    expect(oldEvidence.originalContent).toBe(originalBefore)
  })
})
