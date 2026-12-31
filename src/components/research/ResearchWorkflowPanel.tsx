import { useMemo, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  DECISION_OUTCOME_LABELS,
  RESEARCH_STAGE_LABELS,
  RESEARCH_STAGE_QUESTIONS,
  RESEARCH_STAGE_STATUS_LABELS,
} from '@/lib/constants'
import { formatDateTime } from '@/lib/format'
import {
  clearDecision,
  evidenceCountByStage,
  getStageState,
  researchProgressStats,
  setDecision,
  setStageState,
} from '@/lib/researchWorkflow'
import { useRequirementStore } from '@/store/requirementStore'
import {
  DECISION_OUTCOMES,
  RESEARCH_STAGES,
  RESEARCH_STAGE_STATUSES,
  type DecisionOutcome,
  type ResearchProgress,
  type ResearchStage,
  type ResearchStageStatus,
} from '@/types/research'
import type { Requirement } from '@/types/requirement'

const NO_DECISION = '__none__'

interface ResearchWorkflowPanelProps {
  requirement: Requirement
}

export function ResearchWorkflowPanel({
  requirement,
}: ResearchWorkflowPanelProps) {
  const evidences = useRequirementStore((s) => s.evidences)
  const updateRequirement = useRequirementStore((s) => s.updateRequirement)

  const [stages, setStages] = useState<
    Record<ResearchStage, { status: ResearchStageStatus; notes: string }>
  >(() => {
    const result = {} as Record<
      ResearchStage,
      { status: ResearchStageStatus; notes: string }
    >
    for (const stage of RESEARCH_STAGES) {
      result[stage] = { ...getStageState(requirement.research, stage) }
    }
    return result
  })
  const [outcome, setOutcome] = useState<DecisionOutcome | ''>(
    requirement.research?.decision?.outcome ?? '',
  )
  const [rationale, setRationale] = useState(
    requirement.research?.decision?.rationale ?? '',
  )
  const [saved, setSaved] = useState(false)

  const linkedEvidences = useMemo(
    () => evidences.filter((e) => e.requirementId === requirement.id),
    [evidences, requirement.id],
  )
  const stageEvidenceCounts = useMemo(
    () => evidenceCountByStage(requirement.id, linkedEvidences),
    [requirement.id, linkedEvidences],
  )

  const progress = researchProgressStats(requirement.research)

  const updateStage = (
    stage: ResearchStage,
    patch: Partial<{ status: ResearchStageStatus; notes: string }>,
  ) => {
    setStages((prev) => ({ ...prev, [stage]: { ...prev[stage], ...patch } }))
    setSaved(false)
  }

  const handleSave = async () => {
    let next: ResearchProgress | undefined = requirement.research
    for (const stage of RESEARCH_STAGES) {
      const current = getStageState(requirement.research, stage)
      const draft = stages[stage]
      if (current.status !== draft.status || current.notes !== draft.notes) {
        next = setStageState(next, stage, draft)
      }
    }
    if (outcome === '') {
      if (requirement.research?.decision) next = clearDecision(next)
    } else if (
      requirement.research?.decision?.outcome !== outcome ||
      requirement.research?.decision?.rationale !== rationale.trim()
    ) {
      next = setDecision(next, outcome, rationale)
    }
    await updateRequirement(requirement.id, { research: next })
    setSaved(true)
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
        <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          研究工作流
          <span className="ml-2 normal-case tracking-normal">
            （已完成 {progress.done}/{progress.total} 阶段
            {progress.inProgress > 0 ? `，进行中 ${progress.inProgress}` : ''}）
          </span>
        </CardTitle>
        {requirement.research?.decision && (
          <Badge variant="outline">
            决策：{DECISION_OUTCOME_LABELS[requirement.research.decision.outcome]}
          </Badge>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        {RESEARCH_STAGES.map((stage, index) => (
          <div key={stage} className="space-y-2 rounded-md border p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium">
                  {index + 1}. {RESEARCH_STAGE_LABELS[stage]}
                </p>
                <p className="text-xs text-muted-foreground">
                  {RESEARCH_STAGE_QUESTIONS[stage]}
                </p>
              </div>
              <Select
                value={stages[stage].status}
                onValueChange={(v) =>
                  updateStage(stage, { status: v as ResearchStageStatus })
                }
              >
                <SelectTrigger
                  className="h-8 w-28"
                  aria-label={`${RESEARCH_STAGE_LABELS[stage]}状态`}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {RESEARCH_STAGE_STATUSES.map((status) => (
                    <SelectItem key={status} value={status}>
                      {RESEARCH_STAGE_STATUS_LABELS[status]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Textarea
              value={stages[stage].notes}
              onChange={(e) => updateStage(stage, { notes: e.target.value })}
              placeholder="记录该阶段的发现、证据与结论"
              rows={2}
              aria-label={`${RESEARCH_STAGE_LABELS[stage]}笔记`}
            />
            <p className="text-xs text-muted-foreground">
              相关证据：{stageEvidenceCounts[stage]} 条
              {stageEvidenceCounts[stage] === 0
                ? '（可在证据编辑中选择「对应研究阶段」）'
                : ''}
            </p>
          </div>
        ))}

        <div className="space-y-2 rounded-md border p-3">
          <p className="text-sm font-medium">6. 形成决策</p>
          <p className="text-xs text-muted-foreground">
            继续研究、进入 MVP、暂缓或放弃；结论应基于已收集的证据与反证。
          </p>
          <Select
            value={outcome || NO_DECISION}
            onValueChange={(v) => {
              setOutcome(v === NO_DECISION ? '' : (v as DecisionOutcome))
              setSaved(false)
            }}
          >
            <SelectTrigger
              className="h-8 sm:w-48"
              aria-label="研究决策"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_DECISION}>未决策</SelectItem>
              {DECISION_OUTCOMES.map((item) => (
                <SelectItem key={item} value={item}>
                  {DECISION_OUTCOME_LABELS[item]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Textarea
            value={rationale}
            onChange={(e) => {
              setRationale(e.target.value)
              setSaved(false)
            }}
            placeholder="为什么做出这个决定？依据、反证与风险是什么？"
            rows={2}
            aria-label="决策依据"
          />
          {requirement.research?.decision && (
            <p className="text-xs text-muted-foreground">
              上次决策时间：
              {formatDateTime(requirement.research.decision.decidedAt)}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2">
          {saved && (
            <span className="text-xs text-muted-foreground">已保存</span>
          )}
          <Button size="sm" onClick={() => void handleSave()}>
            保存研究工作流
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
