import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { useRequirementStore } from '@/store/requirementStore'
import type { Evidence } from '@/types/evidence'

interface DeleteEvidenceDialogProps {
  evidence: Evidence | null
  onOpenChange: (open: boolean) => void
}

export function DeleteEvidenceDialog({
  evidence,
  onOpenChange,
}: DeleteEvidenceDialogProps) {
  const deleteEvidence = useRequirementStore((s) => s.deleteEvidence)

  const handleDelete = async () => {
    if (!evidence) return
    await deleteEvidence(evidence.id)
    onOpenChange(false)
  }

  return (
    <AlertDialog open={evidence !== null} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>删除证据</AlertDialogTitle>
          <AlertDialogDescription>
            确定要删除「{evidence?.title}」吗？原始内容将一并删除，此操作无法撤销。
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>取消</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            onClick={() => void handleDelete()}
          >
            删除
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
