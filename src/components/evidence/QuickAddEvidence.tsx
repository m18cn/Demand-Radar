import { useState } from 'react'
import { NotebookPen } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { EVIDENCE_TYPE_LABELS } from '@/lib/constants'
import { quickEvidenceSchema } from '@/lib/validation/forms'
import { useRequirementStore } from '@/store/requirementStore'
import { EVIDENCE_TYPES, type EvidenceType } from '@/types/evidence'
import {
  deriveEvidenceTitle,
} from '@/services/evidenceService'
import { UNCLASSIFIED_VALUE } from './EvidenceSelectValue'

interface QuickEvidenceValues {
  title: string
  sourceUrl: string
  originalContent: string
  targetUser: string
  scenario: string
  painPoint: string
  observedBehavior: string
  evidenceType: EvidenceType
  requirementId: string
}

const initialValues: QuickEvidenceValues = {
  title: '',
  sourceUrl: '',
  originalContent: '',
  targetUser: '',
  scenario: '',
  painPoint: '',
  observedBehavior: '',
  evidenceType: 'complaint',
  requirementId: '',
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname
  } catch {
    return ''
  }
}

interface QuickAddEvidenceProps {
  label?: string
}

export function QuickAddEvidence({ label = '记录一条证据' }: QuickAddEvidenceProps) {
  const [open, setOpen] = useState(false)
  const [values, setValues] = useState<QuickEvidenceValues>(initialValues)
  const [error, setError] = useState<string | null>(null)
  const requirements = useRequirementStore((s) => s.requirements)
  const addEvidence = useRequirementStore((s) => s.addEvidence)

  const set = <K extends keyof QuickEvidenceValues>(
    key: K,
    value: QuickEvidenceValues[K],
  ) => setValues((v) => ({ ...v, [key]: value }))

  const reset = () => {
    setValues(initialValues)
    setError(null)
  }

  const handleSubmit = async () => {
    const parsed = quickEvidenceSchema.safeParse(values)
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? '请检查输入')
      return
    }
    const sourceUrl = values.sourceUrl.trim()
    const originalContent = values.originalContent
    const title =
      values.title.trim() ||
      deriveEvidenceTitle(originalContent) ||
      sourceUrl ||
      '未命名证据'
    await addEvidence({
      requirementId: values.requirementId || null,
      title,
      sourceType: 'other',
      sourceName: hostOf(sourceUrl),
      sourceUrl,
      originalContent,
      targetUser: values.targetUser,
      scenario: values.scenario,
      painPoint: values.painPoint,
      observedBehavior: values.observedBehavior,
      evidenceType: values.evidenceType,
    })
    reset()
    setOpen(false)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) reset()
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline">
          <NotebookPen />
          <span className="hidden sm:inline">{label}</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>快速记录证据</DialogTitle>
          <DialogDescription>
            先保存原始信息，不必先创建需求；未归类证据之后可再关联。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="qe-type">证据类型</Label>
              <Select
                value={values.evidenceType}
                onValueChange={(v) => set('evidenceType', v as EvidenceType)}
              >
                <SelectTrigger id="qe-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EVIDENCE_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {EVIDENCE_TYPE_LABELS[type]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="qe-requirement">关联需求（可选）</Label>
              <Select
                value={values.requirementId || UNCLASSIFIED_VALUE}
                onValueChange={(v) =>
                  set('requirementId', v === UNCLASSIFIED_VALUE ? '' : v)
                }
              >
                <SelectTrigger id="qe-requirement">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={UNCLASSIFIED_VALUE}>暂不关联（未归类）</SelectItem>
                  {requirements.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="qe-url">来源链接</Label>
            <Input
              id="qe-url"
              value={values.sourceUrl}
              onChange={(e) => set('sourceUrl', e.target.value)}
              placeholder="https://"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="qe-original">原始内容</Label>
            <Textarea
              id="qe-original"
              value={values.originalContent}
              onChange={(e) => set('originalContent', e.target.value)}
              placeholder="原样粘贴原文，不要总结或改写"
              rows={4}
            />
            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="qe-target">目标用户</Label>
              <Input
                id="qe-target"
                value={values.targetUser}
                onChange={(e) => set('targetUser', e.target.value)}
                placeholder="谁在遇到这个问题？"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="qe-scenario">具体场景</Label>
              <Input
                id="qe-scenario"
                value={values.scenario}
                onChange={(e) => set('scenario', e.target.value)}
                placeholder="在什么情况下发生？"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="qe-pain">痛点</Label>
            <Textarea
              id="qe-pain"
              value={values.painPoint}
              onChange={(e) => set('painPoint', e.target.value)}
              placeholder="遇到的具体问题"
              rows={2}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="qe-behavior">观察到的行为</Label>
            <Textarea
              id="qe-behavior"
              value={values.observedBehavior}
              onChange={(e) => set('observedBehavior', e.target.value)}
              placeholder="用户实际做了什么？"
              rows={2}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="qe-title">标题（可选）</Label>
            <Input
              id="qe-title"
              value={values.title}
              onChange={(e) => set('title', e.target.value)}
              placeholder="不填则自动取原始内容第一行"
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              reset()
              setOpen(false)
            }}
          >
            取消
          </Button>
          <Button onClick={() => void handleSubmit()}>保存证据</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
