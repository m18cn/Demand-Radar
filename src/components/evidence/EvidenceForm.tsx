import { useState, type FormEvent, type ReactNode } from 'react'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  EVIDENCE_LEVEL_DESCRIPTIONS,
  EVIDENCE_LEVEL_LABELS,
  EVIDENCE_SOURCE_LABELS,
  EVIDENCE_STANCE_DESCRIPTIONS,
  EVIDENCE_STANCE_LABELS,
  EVIDENCE_TYPE_LABELS,
  RESEARCH_STAGE_LABELS,
  RESEARCH_STAGE_QUESTIONS,
} from '@/lib/constants'
import { RESEARCH_STAGES } from '@/types/research'
import { deriveEvidenceLevel } from '@/lib/evidenceConfidence'
import {
  evidenceFormSchema,
  type EvidenceFormValues,
} from '@/lib/validation/forms'
import {
  EVIDENCE_LEVELS,
  EVIDENCE_SOURCE_TYPES,
  EVIDENCE_STANCES,
  EVIDENCE_TYPES,
  type Evidence,
} from '@/types/evidence'
import type { Requirement } from '@/types/requirement'
import {
  AUTO_LEVEL_VALUE,
  UNCLASSIFIED_VALUE,
} from './EvidenceSelectValue'

function Field({
  label,
  htmlFor,
  required,
  error,
  hint,
  children,
}: {
  label: string
  htmlFor?: string
  required?: boolean
  error?: string
  hint?: string
  children: ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>
        {label}
        {required && <span className="ml-0.5 text-destructive">*</span>}
      </Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  )
}

export function toEvidenceFormValues(
  initial?: Evidence | null,
  defaultRequirementId?: string | null,
): EvidenceFormValues {
  if (!initial) {
    return {
      title: '',
      requirementId: defaultRequirementId ?? '',
      sourceType: 'other',
      sourceName: '',
      sourceUrl: '',
      originalContent: '',
      excerpt: '',
      targetUser: '',
      scenario: '',
      painPoint: '',
      observedBehavior: '',
      evidenceType: 'complaint',
      evidenceLevel: '',
      researchStage: '',
      stance: 'context',
      collectedAt: new Date().toISOString().slice(0, 10),
      notes: '',
    }
  }
  return {
    title: initial.title,
    requirementId: initial.requirementId ?? '',
    sourceType: initial.sourceType,
    sourceName: initial.sourceName,
    sourceUrl: initial.sourceUrl,
    originalContent: initial.originalContent,
    excerpt: initial.excerpt,
    targetUser: initial.targetUser,
    scenario: initial.scenario,
    painPoint: initial.painPoint,
    observedBehavior: initial.observedBehavior,
    evidenceType: initial.evidenceType,
    evidenceLevel: initial.evidenceLevel ?? '',
    researchStage: initial.researchStage ?? '',
    stance: initial.stance ?? 'context',
    collectedAt: initial.collectedAt.slice(0, 10),
    notes: initial.notes,
  }
}

/** 证据类型/来源变化时，自动层级提示 */
function autoLevelHint(
  evidenceType: EvidenceFormValues['evidenceType'],
  sourceType: EvidenceFormValues['sourceType'],
) {
  return deriveEvidenceLevel({ sourceType, evidenceType })
}

export function dateToIsoOrNow(value: string): string {
  if (!value) return new Date().toISOString()
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString()
}

interface EvidenceFormProps {
  initial?: Evidence | null
  defaultRequirementId?: string | null
  requirements: Requirement[]
  submitLabel: string
  onSubmit: (values: EvidenceFormValues) => void | Promise<void>
  onCancel?: () => void
}

export function EvidenceForm({
  initial,
  defaultRequirementId,
  requirements,
  submitLabel,
  onSubmit,
  onCancel,
}: EvidenceFormProps) {
  const [values, setValues] = useState<EvidenceFormValues>(() =>
    toEvidenceFormValues(initial, defaultRequirementId),
  )
  const [error, setError] = useState<string | null>(null)

  const set = <K extends keyof EvidenceFormValues>(
    key: K,
    value: EvidenceFormValues[K],
  ) => {
    setValues((v) => ({ ...v, [key]: value }))
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const parsed = evidenceFormSchema.safeParse(values)
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? '请检查表单')
      return
    }
    setError(null)
    void onSubmit(parsed.data)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <Field label="证据标题" htmlFor="ev-title" required error={error ?? undefined}>
        <Input
          id="ev-title"
          value={values.title}
          onChange={(e) => set('title', e.target.value)}
          placeholder="一句话概括这条证据"
          autoFocus
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="证据类型" htmlFor="ev-type">
          <Select
            value={values.evidenceType}
            onValueChange={(v) =>
              set('evidenceType', v as EvidenceFormValues['evidenceType'])
            }
          >
            <SelectTrigger id="ev-type">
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
        </Field>

        <Field
          label="证据层级"
          htmlFor="ev-level"
          hint={
            values.evidenceLevel === ''
              ? `自动推导：${EVIDENCE_LEVEL_LABELS[autoLevelHint(values.evidenceType, values.sourceType)]}（${EVIDENCE_LEVEL_DESCRIPTIONS[autoLevelHint(values.evidenceType, values.sourceType)]}）`
              : '已人工指定层级'
          }
        >
          <Select
            value={values.evidenceLevel || AUTO_LEVEL_VALUE}
            onValueChange={(v) =>
              set(
                'evidenceLevel',
                v === AUTO_LEVEL_VALUE
                  ? ''
                  : (v as EvidenceFormValues['evidenceLevel']),
              )
            }
          >
            <SelectTrigger id="ev-level">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={AUTO_LEVEL_VALUE}>自动推导</SelectItem>
              {EVIDENCE_LEVELS.map((level) => (
                <SelectItem key={level} value={level}>
                  {EVIDENCE_LEVEL_LABELS[level]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field label="关联需求" htmlFor="ev-requirement">
          <Select
            value={values.requirementId || UNCLASSIFIED_VALUE}
            onValueChange={(v) =>
              set('requirementId', v === UNCLASSIFIED_VALUE ? '' : v)
            }
          >
            <SelectTrigger id="ev-requirement">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={UNCLASSIFIED_VALUE}>未归类</SelectItem>
              {requirements.map((r) => (
                <SelectItem key={r.id} value={r.id}>
                  {r.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="来源类型" htmlFor="ev-source-type">
          <Select
            value={values.sourceType}
            onValueChange={(v) =>
              set('sourceType', v as EvidenceFormValues['sourceType'])
            }
          >
            <SelectTrigger id="ev-source-type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {EVIDENCE_SOURCE_TYPES.map((type) => (
                <SelectItem key={type} value={type}>
                  {EVIDENCE_SOURCE_LABELS[type]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field label="采集时间" htmlFor="ev-collected">
          <Input
            id="ev-collected"
            type="date"
            value={values.collectedAt}
            onChange={(e) => set('collectedAt', e.target.value)}
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="对应研究阶段"
          htmlFor="ev-stage"
          hint={
            values.researchStage
              ? RESEARCH_STAGE_QUESTIONS[
                  values.researchStage as keyof typeof RESEARCH_STAGE_QUESTIONS
                ]
              : '不归档到具体研究阶段也可以保存'
          }
        >
          <Select
            value={values.researchStage || UNCLASSIFIED_VALUE}
            onValueChange={(v) =>
              set(
                'researchStage',
                v === UNCLASSIFIED_VALUE ? '' : (v as EvidenceFormValues['researchStage']),
              )
            }
          >
            <SelectTrigger id="ev-stage">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={UNCLASSIFIED_VALUE}>未归档</SelectItem>
              {RESEARCH_STAGES.map((stage) => (
                <SelectItem key={stage} value={stage}>
                  {RESEARCH_STAGE_LABELS[stage]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field
          label="证据立场"
          htmlFor="ev-stance"
          hint={EVIDENCE_STANCE_DESCRIPTIONS[values.stance]}
        >
          <Select
            value={values.stance}
            onValueChange={(v) =>
              set('stance', v as EvidenceFormValues['stance'])
            }
          >
            <SelectTrigger id="ev-stance">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {EVIDENCE_STANCES.map((stance) => (
                <SelectItem key={stance} value={stance}>
                  {EVIDENCE_STANCE_LABELS[stance]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="来源名称" htmlFor="ev-source-name">
          <Input
            id="ev-source-name"
            value={values.sourceName}
            onChange={(e) => set('sourceName', e.target.value)}
            placeholder="例如：小红书、V2EX、某产品评论区"
          />
        </Field>

        <Field label="来源链接" htmlFor="ev-source-url">
          <Input
            id="ev-source-url"
            value={values.sourceUrl}
            onChange={(e) => set('sourceUrl', e.target.value)}
            placeholder="https://"
          />
        </Field>
      </div>

      <Field
        label="原始内容"
        htmlFor="ev-original"
        hint="原样保存，不会被 AI 或任何逻辑改写。"
      >
        <Textarea
          id="ev-original"
          value={values.originalContent}
          onChange={(e) => set('originalContent', e.target.value)}
          placeholder="粘贴原文、截图文字或完整描述"
          rows={5}
        />
      </Field>

      <Field label="摘录" htmlFor="ev-excerpt">
        <Textarea
          id="ev-excerpt"
          value={values.excerpt}
          onChange={(e) => set('excerpt', e.target.value)}
          placeholder="最关键的原文片段（可选）"
          rows={2}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="目标用户" htmlFor="ev-target">
          <Input
            id="ev-target"
            value={values.targetUser}
            onChange={(e) => set('targetUser', e.target.value)}
            placeholder="这条证据里是谁在说话？"
          />
        </Field>

        <Field label="具体场景" htmlFor="ev-scenario">
          <Input
            id="ev-scenario"
            value={values.scenario}
            onChange={(e) => set('scenario', e.target.value)}
            placeholder="在什么情况下发生？"
          />
        </Field>
      </div>

      <Field label="痛点" htmlFor="ev-pain">
        <Textarea
          id="ev-pain"
          value={values.painPoint}
          onChange={(e) => set('painPoint', e.target.value)}
          placeholder="用户遇到了什么问题？"
          rows={2}
        />
      </Field>

      <Field
        label="观察到的行为"
        htmlFor="ev-behavior"
        hint="用户实际做了什么（抱怨、求助、付费、找替代、用临时方案…）"
      >
        <Textarea
          id="ev-behavior"
          value={values.observedBehavior}
          onChange={(e) => set('observedBehavior', e.target.value)}
          placeholder="描述观察到的具体行为，而不是推测"
          rows={2}
        />
      </Field>

      <Field label="备注" htmlFor="ev-notes">
        <Textarea
          id="ev-notes"
          value={values.notes}
          onChange={(e) => set('notes', e.target.value)}
          placeholder="采集背景、可信度判断等（可选）"
          rows={2}
        />
      </Field>

      <div className="flex justify-end gap-2 border-t pt-4">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            取消
          </Button>
        )}
        <Button type="submit">{submitLabel}</Button>
      </div>
    </form>
  )
}
