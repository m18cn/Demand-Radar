import { useEffect, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  CONFIDENCE_LABELS,
  CONFIDENCE_UNASSESSED_LABEL,
  EVIDENCE_LEVEL_LABELS,
} from '@/lib/constants'
import { formatDateTime } from '@/lib/format'
import {
  resolveRequirementConfidence,
  summarizeEvidenceQuality,
} from '@/lib/evidenceConfidence'
import { EVIDENCE_LEVELS } from '@/types/evidence'
import { useRequirementStore } from '@/store/requirementStore'
import {
  CONFIDENCE_LEVELS,
  type ConfidenceLevel,
  type Evidence,
} from '@/types/evidence'
import type { Requirement } from '@/types/requirement'

interface EvidenceConfidencePanelProps {
  requirement: Requirement
  linkedEvidences: Evidence[]
}

export function EvidenceConfidencePanel({
  requirement,
  linkedEvidences,
}: EvidenceConfidencePanelProps) {
  const setEvidenceConfidence = useRequirementStore(
    (s) => s.setEvidenceConfidence,
  )
  const resolved = resolveRequirementConfidence(requirement, linkedEvidences)
  const quality = summarizeEvidenceQuality(linkedEvidences)
  const [level, setLevel] = useState<ConfidenceLevel>(resolved.level)
  const [basis, setBasis] = useState(resolved.basis)

  useEffect(() => {
    setLevel(resolved.level)
    setBasis(resolved.basis)
    // 仅在人工确认或证据集合变化时同步表单
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requirement.id, requirement.evidenceConfidence, linkedEvidences.length])

  const displayLabel =
    resolved.status === 'assessed'
      ? CONFIDENCE_LABELS[resolved.level]
      : resolved.status === 'derived'
        ? CONFIDENCE_LABELS.none
        : CONFIDENCE_UNASSESSED_LABEL

  const save = async (nextLevel: ConfidenceLevel, nextBasis: string) => {
    await setEvidenceConfidence(requirement.id, {
      level: nextLevel,
      basis: nextBasis.trim(),
      assessedAt: new Date().toISOString(),
    })
  }

  return (
    <div className="space-y-3 text-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="text-muted-foreground">当前置信度</span>
        <Badge variant="outline">{displayLabel}</Badge>
      </div>

      {linkedEvidences.length > 0 && (
        <div className="space-y-1.5 rounded-md border p-2.5 text-xs">
          <p className="font-medium">证据构成</p>
          <div className="flex flex-wrap gap-1">
            {EVIDENCE_LEVELS.map((level) => (
              <Badge key={level} variant="outline">
                {EVIDENCE_LEVEL_LABELS[level]} × {quality.byLevel[level]}
              </Badge>
            ))}
          </div>
          <p className="text-muted-foreground">
            立场：支持 {quality.byStance.supports} 条 · 反证{' '}
            {quality.byStance.contradicts} 条 · 背景 {quality.byStance.context} 条
          </p>
          <p className="text-muted-foreground">
            独立来源 {quality.independentSources} 个 · L2+ 独立来源{' '}
            {quality.independentUserSources} 个
          </p>
          <p className="text-muted-foreground">
            行为验证（L3+）：
            {quality.behaviorEvidence > 0
              ? `有，${quality.behaviorEvidence} 条`
              : '无'}
            {' · '}
            付费信号（L4）：
            {quality.paymentEvidence > 0
              ? `有，${quality.paymentEvidence} 条`
              : '无'}
          </p>
        </div>
      )}

      <p className="text-xs leading-relaxed text-muted-foreground">
        {resolved.status === 'assessed'
          ? `人工判断依据：${resolved.basis || '未填写'}`
          : resolved.status === 'derived'
            ? resolved.basis
            : `待人工确认。系统建议「${CONFIDENCE_LABELS[resolved.suggestion.level]}」：${resolved.suggestion.basis}`}
      </p>

      {resolved.status === 'suggested' && (
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            void save(resolved.suggestion.level, resolved.suggestion.basis)
          }
        >
          采用建议并确认
        </Button>
      )}

      {resolved.status === 'assessed' && requirement.evidenceConfidence && (
        <p className="text-xs text-muted-foreground">
          确认时间：{formatDateTime(requirement.evidenceConfidence.assessedAt)}
        </p>
      )}

      <div className="space-y-2 border-t pt-3">
        <p className="text-xs text-muted-foreground">
          人工确认（不根据机会评分推算）
        </p>
        <Select
          value={level}
          onValueChange={(v) => setLevel(v as ConfidenceLevel)}
        >
          <SelectTrigger className="h-8" aria-label="选择证据置信度">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CONFIDENCE_LEVELS.map((item) => (
              <SelectItem key={item} value={item}>
                {CONFIDENCE_LABELS[item]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Textarea
          value={basis}
          onChange={(e) => setBasis(e.target.value)}
          placeholder="记录判断依据"
          rows={2}
          aria-label="置信度判断依据"
        />
        <div className="flex gap-2">
          <Button
            size="sm"
            onClick={() => void save(level, basis)}
            disabled={basis.trim() === ''}
          >
            保存判断
          </Button>
          {resolved.status === 'assessed' && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => void setEvidenceConfidence(requirement.id, undefined)}
            >
              清除确认
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
