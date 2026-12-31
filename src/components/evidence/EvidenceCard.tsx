import { ExternalLink, Eye, Pencil, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  EVIDENCE_LEVEL_LABELS,
  EVIDENCE_SOURCE_LABELS,
  EVIDENCE_STANCE_LABELS,
  EVIDENCE_TYPE_LABELS,
  RESEARCH_STAGE_LABELS,
} from '@/lib/constants'
import {
  effectiveEvidenceLevel,
  effectiveEvidenceStance,
} from '@/lib/evidenceConfidence'
import { formatDateTime } from '@/lib/format'
import type { Evidence } from '@/types/evidence'

interface EvidenceCardProps {
  evidence: Evidence
  requirementTitle?: string
  showRequirement?: boolean
  onView: (evidence: Evidence) => void
  onEdit: (evidence: Evidence) => void
  onDelete: (evidence: Evidence) => void
}

export function EvidenceCard({
  evidence,
  requirementTitle,
  showRequirement = false,
  onView,
  onEdit,
  onDelete,
}: EvidenceCardProps) {
  const body = evidence.excerpt || evidence.originalContent
  const stance = effectiveEvidenceStance(evidence)
  return (
    <Card>
      <CardContent className="space-y-2 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-medium leading-snug">{evidence.title}</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
              <Badge variant={stance === 'contradicts' ? 'destructive' : 'outline'}>
                {EVIDENCE_STANCE_LABELS[stance]}
              </Badge>
              <Badge>
                {EVIDENCE_LEVEL_LABELS[effectiveEvidenceLevel(evidence)]}
                {evidence.evidenceLevel ? '（人工）' : ''}
              </Badge>
              <Badge variant="secondary">
                {EVIDENCE_TYPE_LABELS[evidence.evidenceType]}
              </Badge>
              <Badge variant="outline">
                {EVIDENCE_SOURCE_LABELS[evidence.sourceType]}
              </Badge>
              <span>{evidence.sourceName || '未填写来源'}</span>
              <span>· {formatDateTime(evidence.collectedAt)}</span>
              {evidence.researchStage && (
                <Badge variant="outline">
                  {RESEARCH_STAGE_LABELS[evidence.researchStage]}
                </Badge>
              )}
              {showRequirement && (
                <span>
                  · 关联：
                  {evidence.requirementId
                    ? requirementTitle ?? '未知需求'
                    : '未归类'}
                </span>
              )}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              aria-label="查看证据详情"
              onClick={() => onView(evidence)}
            >
              <Eye className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="编辑证据"
              onClick={() => onEdit(evidence)}
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="删除证据"
              className="text-destructive hover:text-destructive"
              onClick={() => onDelete(evidence)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {body ? (
          <p className="line-clamp-3 whitespace-pre-wrap text-sm text-muted-foreground">
            {body}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">暂无原始内容</p>
        )}

        {evidence.sourceUrl && (
          <a
            href={evidence.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex max-w-full items-center gap-1 truncate text-xs text-foreground hover:underline"
          >
            <span className="truncate">{evidence.sourceUrl}</span>
            <ExternalLink className="h-3 w-3 shrink-0" />
          </a>
        )}
      </CardContent>
    </Card>
  )
}
