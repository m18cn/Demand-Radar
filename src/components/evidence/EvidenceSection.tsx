import { useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { EVIDENCE_TYPE_LABELS } from '@/lib/constants'
import { useRequirementStore } from '@/store/requirementStore'
import {
  EVIDENCE_TYPES,
  type Evidence,
  type EvidenceType,
} from '@/types/evidence'
import { EvidenceCard } from './EvidenceCard'
import { EvidenceDetailDialog } from './EvidenceDetailDialog'
import { EvidenceFormDialog } from './EvidenceFormDialog'
import { DeleteEvidenceDialog } from './DeleteEvidenceDialog'

const ALL = '__all__'

interface EvidenceSectionProps {
  requirementId: string
}

export function EvidenceSection({ requirementId }: EvidenceSectionProps) {
  const evidences = useRequirementStore((s) => s.evidences)
  const [filter, setFilter] = useState<EvidenceType | typeof ALL>(ALL)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Evidence | null>(null)
  const [viewing, setViewing] = useState<Evidence | null>(null)
  const [deleting, setDeleting] = useState<Evidence | null>(null)

  const linked = useMemo(
    () => evidences.filter((e) => e.requirementId === requirementId),
    [evidences, requirementId],
  )
  const visible = useMemo(
    () => (filter === ALL ? linked : linked.filter((e) => e.evidenceType === filter)),
    [linked, filter],
  )

  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const openEdit = (evidence: Evidence) => {
    setEditing(evidence)
    setFormOpen(true)
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
        <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          研究证据
          <span className="ml-2 normal-case tracking-normal">
            （{linked.length} 条）
          </span>
        </CardTitle>
        <div className="flex items-center gap-2">
          <Select
            value={filter}
            onValueChange={(v) => setFilter(v as EvidenceType | typeof ALL)}
          >
            <SelectTrigger className="h-8 w-36" aria-label="按证据类型筛选">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>全部类型</SelectItem>
              {EVIDENCE_TYPES.map((type) => (
                <SelectItem key={type} value={type}>
                  {EVIDENCE_TYPE_LABELS[type]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button size="sm" onClick={openCreate}>
            <Plus />
            新增证据
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {linked.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            还没有关联证据。记录原始来源、原文与观察到的用户行为，让判断可追溯。
          </p>
        ) : visible.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            当前筛选条件下没有证据。
          </p>
        ) : (
          visible.map((evidence) => (
            <EvidenceCard
              key={evidence.id}
              evidence={evidence}
              onView={setViewing}
              onEdit={openEdit}
              onDelete={setDeleting}
            />
          ))
        )}
      </CardContent>

      <EvidenceFormDialog
        key={editing?.id ?? `new-${formOpen}`}
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open)
          if (!open) setEditing(null)
        }}
        evidence={editing}
        defaultRequirementId={requirementId}
      />
      <EvidenceDetailDialog
        evidence={viewing}
        requirementTitle={undefined}
        onOpenChange={(open) => {
          if (!open) setViewing(null)
        }}
        onEdit={openEdit}
        onDelete={setDeleting}
      />
      <DeleteEvidenceDialog
        evidence={deleting}
        onOpenChange={(open) => {
          if (!open) setDeleting(null)
        }}
      />
    </Card>
  )
}
