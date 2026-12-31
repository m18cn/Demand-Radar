import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useRequirementStore } from '@/store/requirementStore'
import type { Evidence } from '@/types/evidence'
import type { EvidenceFormValues } from '@/lib/validation/forms'
import { EvidenceForm, dateToIsoOrNow } from './EvidenceForm'

interface EvidenceFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  evidence?: Evidence | null
  defaultRequirementId?: string | null
}

export function EvidenceFormDialog({
  open,
  onOpenChange,
  evidence,
  defaultRequirementId,
}: EvidenceFormDialogProps) {
  const requirements = useRequirementStore((s) => s.requirements)
  const addEvidence = useRequirementStore((s) => s.addEvidence)
  const updateEvidence = useRequirementStore((s) => s.updateEvidence)

  const handleSubmit = async (values: EvidenceFormValues) => {
    const fields = {
      requirementId: values.requirementId || null,
      title: values.title.trim(),
      sourceType: values.sourceType,
      sourceName: values.sourceName.trim(),
      sourceUrl: values.sourceUrl.trim(),
      originalContent: values.originalContent,
      excerpt: values.excerpt,
      targetUser: values.targetUser,
      scenario: values.scenario,
      painPoint: values.painPoint,
      observedBehavior: values.observedBehavior,
      evidenceType: values.evidenceType,
      evidenceLevel: values.evidenceLevel || undefined,
      researchStage: values.researchStage || undefined,
      stance: values.stance,
      collectedAt: dateToIsoOrNow(values.collectedAt),
      notes: values.notes,
    }
    if (evidence) {
      await updateEvidence(evidence.id, fields)
    } else {
      await addEvidence(fields)
    }
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{evidence ? '编辑证据' : '新增证据'}</DialogTitle>
          <DialogDescription>
            保留原始信息，不要用总结覆盖原文。
          </DialogDescription>
        </DialogHeader>
        <EvidenceForm
          initial={evidence}
          defaultRequirementId={defaultRequirementId}
          requirements={requirements}
          submitLabel={evidence ? '保存修改' : '添加证据'}
          onSubmit={handleSubmit}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
