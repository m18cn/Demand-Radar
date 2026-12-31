import { useMemo, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  FileSearch,
  FileText,
  FlaskConical,
  Inbox,
  Radar,
  Rocket,
  Zap,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/layout/PageHeader'
import { QuickAddRequirement } from '@/components/requirements/QuickAddRequirement'
import { QuickAddEvidence } from '@/components/evidence/QuickAddEvidence'
import { RequirementListItem } from '@/components/requirements/RequirementListItem'
import { OpportunityScoreBadge } from '@/components/requirements/OpportunityScoreBadge'
import { useRequirementStore } from '@/store/requirementStore'
import {
  countByStatus,
  recentRequirements,
  researchQueue,
  topOpportunities,
} from '@/lib/analytics'
import {
  buildResearchTasks,
  countEvidenceMetrics,
  RESEARCH_TASK_REASON_LABELS,
} from '@/lib/researchTasks'
import type { LucideIcon } from 'lucide-react'

function StatCard({
  label,
  value,
  to,
  icon: Icon,
}: {
  label: string
  value: number
  to: string
  icon: LucideIcon
}) {
  return (
    <Link to={to} className="group">
      <Card className="transition-colors group-hover:border-primary/40 group-hover:shadow-md">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">{label}</span>
            <Icon className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p>
        </CardContent>
      </Card>
    </Link>
  )
}

function SectionCard({
  title,
  action,
  children,
}: {
  title: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle className="text-sm font-semibold">{title}</CardTitle>
        {action}
      </CardHeader>
      <CardContent className="space-y-1">{children}</CardContent>
    </Card>
  )
}

export function DashboardPage() {
  const requirements = useRequirementStore((s) => s.requirements)
  const evidences = useRequirementStore((s) => s.evidences)

  const counts = useMemo(() => countByStatus(requirements), [requirements])
  const recent = useMemo(
    () => recentRequirements(requirements, 5),
    [requirements],
  )
  const top = useMemo(() => topOpportunities(requirements, 5), [requirements])
  const queue = useMemo(
    () => researchQueue(requirements).slice(0, 6),
    [requirements],
  )
  const evidenceMetrics = useMemo(
    () => countEvidenceMetrics(requirements, evidences),
    [requirements, evidences],
  )
  const tasks = useMemo(
    () => buildResearchTasks(requirements, evidences).slice(0, 6),
    [requirements, evidences],
  )

  const stats = [
    { label: '总需求', value: counts.total, to: '/requirements', icon: Radar },
    { label: 'Inbox', value: counts.inbox, to: '/requirements?status=inbox', icon: Inbox },
    { label: 'Researching', value: counts.researching, to: '/requirements?status=researching', icon: FlaskConical },
    { label: 'Validated', value: counts.validated, to: '/requirements?status=validated', icon: CheckCircle2 },
    { label: 'MVP', value: counts.mvp, to: '/requirements?status=mvp', icon: Rocket },
  ]

  const evidenceStats = [
    { label: '总证据数', value: evidenceMetrics.totalEvidence, to: '/evidence', icon: FileText },
    { label: '未归类证据', value: evidenceMetrics.unclassifiedEvidence, to: '/evidence?scope=unclassified', icon: FileSearch },
    { label: '缺少证据的需求', value: evidenceMetrics.missingEvidenceRequirements, to: '/requirements', icon: Radar },
    { label: '证据不足的需求', value: evidenceMetrics.insufficientEvidenceRequirements, to: '/requirements', icon: FlaskConical },
    { label: '待评估的需求', value: evidenceMetrics.unassessedEvidenceRequirements, to: '/requirements', icon: FlaskConical },
    { label: '有一定证据', value: evidenceMetrics.someEvidenceRequirements, to: '/requirements', icon: CheckCircle2 },
    { label: '证据较充分', value: evidenceMetrics.sufficientEvidenceRequirements, to: '/requirements', icon: CheckCircle2 },
  ]

  if (requirements.length === 0 && evidences.length === 0) {
    return (
      <div>
        <PageHeader title="Dashboard" description="你的个人产品需求雷达" />
        <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed py-24 text-center">
          <Radar className="h-10 w-10 text-muted-foreground/50" />
          <div>
            <p className="text-sm font-medium">还没有需求或证据记录</p>
            <p className="mt-1 text-sm text-muted-foreground">
              开始收集你的第一个产品机会，或先记录一条原始证据。
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <QuickAddRequirement label="快速记录需求" />
            <QuickAddEvidence />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="今天应该研究哪些需求？"
        actions={<QuickAddRequirement />}
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {evidenceStats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6">
          <SectionCard
            title="待研究任务"
            action={
              <Link
                to="/requirements"
                className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                需求池
                <ArrowRight className="h-3 w-3" />
              </Link>
            }
          >
            {tasks.length === 0 ? (
              <p className="px-2 py-4 text-sm text-muted-foreground">
                暂无待研究任务。
              </p>
            ) : (
              <div className="space-y-2">
                {tasks.map((task) => (
                  <Link
                    key={task.requirement.id}
                    to={`/requirements/${task.requirement.id}`}
                    className="block rounded-md border p-2.5 transition-colors hover:bg-accent/50"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium leading-snug">
                        {task.requirement.title}
                      </p>
                      <OpportunityScoreBadge
                        score={task.requirement.opportunityScore}
                      />
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {task.reasons.map((reason) => (
                        <Badge key={reason} variant="secondary">
                          {RESEARCH_TASK_REASON_LABELS[reason]}
                        </Badge>
                      ))}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard
            title="接下来研究什么"
            action={
              <Link
                to="/research"
                className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                全部
                <ArrowRight className="h-3 w-3" />
              </Link>
            }
          >
            {queue.length === 0 ? (
              <p className="px-2 py-4 text-sm text-muted-foreground">
                没有待研究的需求。去发现新的信号吧。
              </p>
            ) : (
              queue.map((requirement, index) => (
                <RequirementListItem
                  key={requirement.id}
                  requirement={requirement}
                  rank={index + 1}
                />
              ))
            )}
          </SectionCard>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <SectionCard
            title="高机会需求"
            action={
              <Link
                to="/insights"
                className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                洞察
                <ArrowRight className="h-3 w-3" />
              </Link>
            }
          >
            {top.length === 0 ? (
              <p className="px-2 py-4 text-sm text-muted-foreground">
                暂无需求。
              </p>
            ) : (
              top.map((requirement) => (
                <RequirementListItem key={requirement.id} requirement={requirement} />
              ))
            )}
          </SectionCard>

          <SectionCard title="最近更新">
            {recent.length === 0 ? (
              <p className="px-2 py-4 text-sm text-muted-foreground">
                暂无需求。
              </p>
            ) : (
              recent.map((requirement) => (
                <RequirementListItem key={requirement.id} requirement={requirement} />
              ))
            )}
          </SectionCard>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between rounded-lg border bg-card px-4 py-3">
        <p className="text-sm text-muted-foreground">
          发现新信号？快速记录需求或原始证据，别让灵感流失。
        </p>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link to="/requirements">
              <Zap />
              打开需求池
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/evidence">
              <FileText />
              打开证据库
            </Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
