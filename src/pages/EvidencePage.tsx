import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { EvidenceCard } from '@/components/evidence/EvidenceCard'
import { EvidenceDetailDialog } from '@/components/evidence/EvidenceDetailDialog'
import { EvidenceFormDialog } from '@/components/evidence/EvidenceFormDialog'
import { DeleteEvidenceDialog } from '@/components/evidence/DeleteEvidenceDialog'
import { QuickAddEvidence } from '@/components/evidence/QuickAddEvidence'
import { useRequirementStore } from '@/store/requirementStore'
import { cn } from '@/lib/utils'
import type { Evidence } from '@/types/evidence'

type Scope = 'all' | 'unclassified' | 'linked'

export function EvidencePage() {
  const evidences = useRequirementStore((s) => s.evidences)
  const requirements = useRequirementStore((s) => s.requirements)
  const [searchParams] = useSearchParams()
  const initialScope = searchParams.get('scope')
  const [scope, setScope] = useState<Scope>(
    initialScope === 'unclassified' || initialScope === 'linked'
      ? initialScope
      : 'all',
  )
  const [viewing, setViewing] = useState<Evidence | null>(null)
  const [editing, setEditing] = useState<Evidence | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [deleting, setDeleting] = useState<Evidence | null>(null)

  const requirementTitle = useMemo(() => {
    const map = new Map(requirements.map((r) => [r.id, r.title]))
    return (id: string | null) => (id ? map.get(id) : undefined)
  }, [requirements])

  const visible = useMemo(() => {
    const list =
      scope === 'all'
        ? evidences
        : scope === 'unclassified'
          ? evidences.filter((e) => e.requirementId === null)
          : evidences.filter((e) => e.requirementId !== null)
    return [...list].sort((a, b) => b.collectedAt.localeCompare(a.collectedAt))
  }, [evidences, scope])

  const unclassifiedCount = evidences.filter((e) => e.requirementId === null).length

  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const openEdit = (evidence: Evidence) => {
    setEditing(evidence)
    setFormOpen(true)
  }

  const tabs: { value: Scope; label: string }[] = [
    { value: 'all', label: `全部 (${evidences.length})` },
    { value: 'unclassified', label: `未归类 (${unclassifiedCount})` },
    { value: 'linked', label: `已关联 (${evidences.length - unclassifiedCount})` },
  ]

  return (
    <div>
      <PageHeader
        title="证据库"
        description="所有原始证据；未归类证据可在此关联到需求。"
        actions={<QuickAddEvidence />}
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {tabs.map((tab) => (
          <Button
            key={tab.value}
            size="sm"
            variant={scope === tab.value ? 'default' : 'outline'}
            className={cn(scope === tab.value && 'pointer-events-none')}
            onClick={() => setScope(tab.value)}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {evidences.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed py-20 text-center">
          <p className="text-sm font-medium">还没有证据记录</p>
          <p className="text-sm text-muted-foreground">
            记录一条你看到的原始证据，之后再关联到需求。
          </p>
          <div className="flex gap-2">
            <Button onClick={openCreate}>新增证据</Button>
          </div>
        </div>
      ) : visible.length === 0 ? (
        <p className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
          该分类下暂无证据。
        </p>
      ) : (
        <div className="grid gap-3">
          {visible.map((evidence) => (
            <EvidenceCard
              key={evidence.id}
              evidence={evidence}
              showRequirement
              requirementTitle={requirementTitle(evidence.requirementId)}
              onView={setViewing}
              onEdit={openEdit}
              onDelete={setDeleting}
            />
          ))}
        </div>
      )}

      <EvidenceFormDialog
        key={editing?.id ?? `new-${formOpen}`}
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open)
          if (!open) setEditing(null)
        }}
        evidence={editing}
      />
      <EvidenceDetailDialog
        evidence={viewing}
        requirementTitle={
          viewing ? requirementTitle(viewing.requirementId) : undefined
        }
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
    </div>
  )
}
