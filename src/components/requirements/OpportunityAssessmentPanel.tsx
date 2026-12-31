import { useMemo } from 'react'
import { Badge } from '@/components/ui/badge'
import { buildOpportunityAssessment } from '@/lib/opportunityAssessment'
import { useRequirementStore } from '@/store/requirementStore'
import type { Requirement } from '@/types/requirement'

interface OpportunityAssessmentPanelProps {
  requirement: Requirement
}

export function OpportunityAssessmentPanel({
  requirement,
}: OpportunityAssessmentPanelProps) {
  const evidences = useRequirementStore((s) => s.evidences)
  const linked = useMemo(
    () => evidences.filter((e) => e.requirementId === requirement.id),
    [evidences, requirement.id],
  )
  const assessment = buildOpportunityAssessment(requirement, linked)
  const { attractiveness, credibility, verdict } = assessment

  return (
    <div className="space-y-3 text-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="text-muted-foreground">机会吸引力（现有评分）</span>
        <Badge variant="outline">
          {attractiveness.label} · {attractiveness.score}
        </Badge>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-muted-foreground">验证可信度（证据）</span>
        <Badge variant="outline">{credibility.label}</Badge>
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        {credibility.basis}
      </p>
      <p className="text-xs text-muted-foreground">
        独立来源 {credibility.independentSources} 个 · 行为验证：
        {credibility.hasBehavior ? '有' : '无'} · 付费信号：
        {credibility.hasPayment ? '有' : '无'}
      </p>
      <div className="rounded-md border bg-muted/30 p-2.5">
        <p className="text-xs font-medium">当前结论：{verdict.label}</p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          {verdict.advice}
        </p>
      </div>
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        机会吸引力与验证可信度相互独立：高分只代表「看起来是好机会」，不代表已被证据验证。
      </p>
    </div>
  )
}
