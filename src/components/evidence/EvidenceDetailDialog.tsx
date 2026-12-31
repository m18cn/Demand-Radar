import type { ReactNode } from 'react'
import { ExternalLink, Pencil, Trash2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  EVIDENCE_LEVEL_DESCRIPTIONS,
  EVIDENCE_LEVEL_LABELS,
  EVIDENCE_SOURCE_LABELS,
  EVIDENCE_STANCE_DESCRIPTIONS,
  EVIDENCE_STANCE_LABELS,
  EVIDENCE_TYPE_LABELS,
  RESEARCH_STAGE_LABELS,
} from '@/lib/constants'
import {
  deriveEvidenceLevel,
  effectiveEvidenceLevel,
  effectiveEvidenceStance,
} from '@/lib/evidenceConfidence'
import { formatDateTime } from '@/lib/format'
import type { Evidence } from '@/types/evidence'

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[110px_1fr] sm:gap-3">
      <dt className="text-xs text-muted-foreground sm:pt-0.5">{label}</dt>
      <dd className="min-w-0 break-words text-sm">{children}</dd>
    </div>
  )
}

function TextOrEmpty({ value }: { value: string }) {
  return value ? (
    <span className="whitespace-pre-wrap">{value}</span>
  ) : (
    <span className="text-muted-foreground">暂无</span>
  )
}

interface EvidenceDetailDialogProps {
  evidence: Evidence | null
  requirementTitle?: string
  onOpenChange: (open: boolean) => void
  onEdit: (evidence: Evidence) => void
  onDelete: (evidence: Evidence) => void
}

export function EvidenceDetailDialog({
  evidence,
  requirementTitle,
  onOpenChange,
  onEdit,
  onDelete,
}: EvidenceDetailDialogProps) {
  return (
    <Dialog open={evidence !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        {evidence && (
          <>
            <DialogHeader>
              <DialogTitle>{evidence.title}</DialogTitle>
              <DialogDescription className="flex flex-wrap items-center gap-1.5 pt-1">
                <Badge
                  variant={
                    effectiveEvidenceStance(evidence) === 'contradicts'
                      ? 'destructive'
                      : 'outline'
                  }
                >
                  {EVIDENCE_STANCE_LABELS[effectiveEvidenceStance(evidence)]}
                </Badge>
                <Badge>
                  {EVIDENCE_LEVEL_LABELS[effectiveEvidenceLevel(evidence)]}
                </Badge>
                <Badge variant="secondary">
                  {EVIDENCE_TYPE_LABELS[evidence.evidenceType]}
                </Badge>
                <Badge variant="outline">
                  {EVIDENCE_SOURCE_LABELS[evidence.sourceType]}
                </Badge>
                <span>{evidence.sourceName || '未填写来源名称'}</span>
                <span>· 采集于 {formatDateTime(evidence.collectedAt)}</span>
              </DialogDescription>
            </DialogHeader>

            <dl className="space-y-3">
              <Row label="证据层级">
                <span>
                  {EVIDENCE_LEVEL_LABELS[effectiveEvidenceLevel(evidence)]}
                  {' · '}
                  {EVIDENCE_LEVEL_DESCRIPTIONS[effectiveEvidenceLevel(evidence)]}
                  {evidence.evidenceLevel
                    ? '（人工指定）'
                    : `（自动推导自：${EVIDENCE_TYPE_LABELS[evidence.evidenceType]} / ${EVIDENCE_SOURCE_LABELS[evidence.sourceType]}，默认 ${EVIDENCE_LEVEL_LABELS[deriveEvidenceLevel(evidence)]}）`}
                </span>
              </Row>
              <Row label="证据立场">
                <span>
                  {EVIDENCE_STANCE_LABELS[effectiveEvidenceStance(evidence)]}
                  {' · '}
                  {EVIDENCE_STANCE_DESCRIPTIONS[effectiveEvidenceStance(evidence)]}
                  {evidence.stance ? '' : '（默认背景）'}
                </span>
              </Row>
              <Row label="对应研究阶段">
                {evidence.researchStage ? (
                  <span>{RESEARCH_STAGE_LABELS[evidence.researchStage]}</span>
                ) : (
                  <span className="text-muted-foreground">未归档</span>
                )}
              </Row>
              <Row label="关联需求">
                {evidence.requirementId ? (
                  <span>{requirementTitle ?? evidence.requirementId}</span>
                ) : (
                  <span className="text-muted-foreground">未归类</span>
                )}
              </Row>
              <Row label="来源链接">
                {evidence.sourceUrl ? (
                  <a
                    href={evidence.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 break-all hover:underline"
                  >
                    <span>{evidence.sourceUrl}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                ) : (
                  <span className="text-muted-foreground">暂无</span>
                )}
              </Row>
              <Row label="原始内容">
                <TextOrEmpty value={evidence.originalContent} />
              </Row>
              <Row label="摘录">
                <TextOrEmpty value={evidence.excerpt} />
              </Row>
              <Row label="目标用户">
                <TextOrEmpty value={evidence.targetUser} />
              </Row>
              <Row label="具体场景">
                <TextOrEmpty value={evidence.scenario} />
              </Row>
              <Row label="痛点">
                <TextOrEmpty value={evidence.painPoint} />
              </Row>
              <Row label="观察到的行为">
                <TextOrEmpty value={evidence.observedBehavior} />
              </Row>
              <Row label="备注">
                <TextOrEmpty value={evidence.notes} />
              </Row>
              <Row label="记录时间">
                <span>{formatDateTime(evidence.createdAt)}</span>
              </Row>
              <Row label="更新时间">
                <span>{formatDateTime(evidence.updatedAt)}</span>
              </Row>
            </dl>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  onOpenChange(false)
                  onDelete(evidence)
                }}
              >
                <Trash2 />
                删除
              </Button>
              <Button
                onClick={() => {
                  onOpenChange(false)
                  onEdit(evidence)
                }}
              >
                <Pencil />
                编辑
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
