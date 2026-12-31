/** 研究工作流的 5 个证据收集阶段（第 6 步「形成决策」单独记录） */
export const RESEARCH_STAGES = [
  'discovery',
  'users',
  'alternatives',
  'intensity',
  'commercial',
] as const

export type ResearchStage = (typeof RESEARCH_STAGES)[number]

export const RESEARCH_STAGE_STATUSES = ['todo', 'in_progress', 'done'] as const

export type ResearchStageStatus = (typeof RESEARCH_STAGE_STATUSES)[number]

export interface ResearchStageState {
  status: ResearchStageStatus
  notes: string
}

export const DECISION_OUTCOMES = [
  'continue',
  'mvp',
  'pause',
  'abandon',
] as const

export type DecisionOutcome = (typeof DECISION_OUTCOMES)[number]

export interface ResearchDecision {
  outcome: DecisionOutcome
  rationale: string
  decidedAt: string
}

export interface ResearchProgress {
  stages?: Partial<Record<ResearchStage, ResearchStageState>>
  decision?: ResearchDecision
  updatedAt?: string
}
