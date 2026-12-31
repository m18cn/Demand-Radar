import {
  RESEARCH_STAGES,
  type DecisionOutcome,
  type ResearchDecision,
  type ResearchProgress,
  type ResearchStage,
  type ResearchStageState,
  type ResearchStageStatus,
} from '@/types/research'

export const DEFAULT_STAGE_STATE: ResearchStageState = {
  status: 'todo',
  notes: '',
}

export function getStageState(
  research: ResearchProgress | undefined,
  stage: ResearchStage,
): ResearchStageState {
  return research?.stages?.[stage] ?? DEFAULT_STAGE_STATE
}

/** 不可变更新某个阶段的状态/笔记 */
export function setStageState(
  research: ResearchProgress | undefined,
  stage: ResearchStage,
  patch: Partial<ResearchStageState>,
): ResearchProgress {
  const current = getStageState(research, stage)
  return {
    ...research,
    stages: {
      ...research?.stages,
      [stage]: { ...current, ...patch },
    },
    updatedAt: new Date().toISOString(),
  }
}

export function setDecision(
  research: ResearchProgress | undefined,
  outcome: DecisionOutcome,
  rationale: string,
  decidedAt: string = new Date().toISOString(),
): ResearchProgress {
  const decision: ResearchDecision = {
    outcome,
    rationale: rationale.trim(),
    decidedAt,
  }
  return {
    ...research,
    decision,
    updatedAt: new Date().toISOString(),
  }
}

export function clearDecision(
  research: ResearchProgress | undefined,
): ResearchProgress {
  const { decision: _decision, ...rest } = research ?? {}
  return { ...rest, updatedAt: new Date().toISOString() }
}

export interface ResearchProgressStats {
  total: number
  done: number
  inProgress: number
  percent: number
}

export function researchProgressStats(
  research: ResearchProgress | undefined,
): ResearchProgressStats {
  const total = RESEARCH_STAGES.length
  let done = 0
  let inProgress = 0
  for (const stage of RESEARCH_STAGES) {
    const status: ResearchStageStatus = getStageState(research, stage).status
    if (status === 'done') done += 1
    else if (status === 'in_progress') inProgress += 1
  }
  return {
    total,
    done,
    inProgress,
    percent: Math.round((done / total) * 100),
  }
}

/** 各研究阶段对应的、已关联到该需求的证据数量 */
export function evidenceCountByStage(
  requirementId: string,
  evidences: { requirementId: string | null; researchStage?: ResearchStage }[],
): Record<ResearchStage, number> {
  const counts = {
    discovery: 0,
    users: 0,
    alternatives: 0,
    intensity: 0,
    commercial: 0,
  } as Record<ResearchStage, number>
  for (const evidence of evidences) {
    if (evidence.requirementId !== requirementId) continue
    if (evidence.researchStage) counts[evidence.researchStage] += 1
  }
  return counts
}
