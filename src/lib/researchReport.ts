import {
  CONFIDENCE_LABELS,
  CONFIDENCE_UNASSESSED_LABEL,
  DECISION_OUTCOME_LABELS,
  EVIDENCE_LEVEL_LABELS,
  EVIDENCE_SOURCE_LABELS,
  EVIDENCE_STANCE_LABELS,
  EVIDENCE_TYPE_LABELS,
  RESEARCH_STAGE_LABELS,
  RESEARCH_STAGE_STATUS_LABELS,
  SOURCE_LABELS,
  STATUS_LABELS,
} from '@/lib/constants'
import {
  effectiveEvidenceLevel,
  effectiveEvidenceStance,
  resolveRequirementConfidence,
  summarizeEvidenceQuality,
} from '@/lib/evidenceConfidence'
import { formatDate } from '@/lib/format'
import { buildOpportunityAssessment } from '@/lib/opportunityAssessment'
import {
  evidenceCountByStage,
  getStageState,
  researchProgressStats,
} from '@/lib/researchWorkflow'
import type { Evidence } from '@/types/evidence'
import type { Requirement } from '@/types/requirement'
import { RESEARCH_STAGES } from '@/types/research'

function inline(value: string): string {
  const text = value.trim()
  return text ? text.replace(/\s*\r?\n\s*/g, ' ') : '暂无'
}

function orNone(value: string): string {
  return value.trim() || '暂无'
}

function quote(text: string): string {
  if (!text) return '> （空）'
  return text
    .split(/\r?\n/)
    .map((line) => `> ${line}`)
    .join('\n')
}

/**
 * 用本地数据生成 Markdown 研究报告，不调用 AI，不改写任何已保存数据。
 * 原始内容按记录原样引用（仅在每行前加 Markdown 引用符）。
 */
export function buildResearchReport(
  requirement: Requirement,
  linkedEvidences: Evidence[],
  generatedAt: Date = new Date(),
): string {
  const assessment = buildOpportunityAssessment(requirement, linkedEvidences)
  const resolved = resolveRequirementConfidence(requirement, linkedEvidences)
  const quality = summarizeEvidenceQuality(linkedEvidences)
  const progress = researchProgressStats(requirement.research)
  const stageCounts = evidenceCountByStage(requirement.id, linkedEvidences)

  const confidenceText =
    resolved.status === 'assessed'
      ? CONFIDENCE_LABELS[resolved.level]
      : resolved.status === 'derived'
        ? CONFIDENCE_LABELS.none
        : `${CONFIDENCE_UNASSESSED_LABEL}（系统建议：${CONFIDENCE_LABELS[resolved.suggestion.level]}）`

  const lines: string[] = [
    `# 研究报告：${requirement.title}`,
    '',
    `> 生成时间：${generatedAt.toISOString()} · 由 Demand Radar 本地数据生成，未调用 AI`,
    '',
    '## 一、需求概述',
    '',
    `- 状态：${STATUS_LABELS[requirement.status]}`,
    `- 机会评分：${requirement.opportunityScore}`,
    `- 目标用户：${inline(requirement.targetUser)}`,
    `- 使用场景：${inline(requirement.scenario)}`,
    `- 当前解决方案：${inline(requirement.currentSolution ?? '')}`,
    `- 竞品：${requirement.competitors.length > 0 ? requirement.competitors.join('、') : '暂无'}`,
    `- 来源：${SOURCE_LABELS[requirement.source.type]}${
      requirement.source.url ? ` · ${requirement.source.url}` : ''
    }${requirement.source.note ? ` · ${inline(requirement.source.note)}` : ''}`,
    `- 标签：${requirement.tags.length > 0 ? requirement.tags.join('、') : '暂无'}`,
    '',
    '### 描述',
    '',
    orNone(requirement.description),
    '',
    '### 痛点',
    '',
    ...(requirement.painPoints.length > 0
      ? requirement.painPoints.map((point) => `- ${point}`)
      : ['暂无']),
    '',
    '## 二、机会判断',
    '',
    `- 机会吸引力：${assessment.attractiveness.label} · ${assessment.attractiveness.score}`,
    `- 验证可信度：${assessment.credibility.label}`,
    `- 判断依据：${assessment.credibility.basis}`,
    `- 独立来源 ${assessment.credibility.independentSources} 个 · 行为验证：${
      assessment.credibility.hasBehavior ? '有' : '无'
    } · 付费信号：${assessment.credibility.hasPayment ? '有' : '无'}`,
    `- 当前结论：${assessment.verdict.label}`,
    `- 建议：${assessment.verdict.advice}`,
    '',
    '机会吸引力来自现有评分，验证可信度来自证据与人工确认；高分不代表已被证据验证。',
    '',
    '## 三、证据置信度',
    '',
    `- 当前置信度：${confidenceText}`,
    `- 判断依据：${resolved.basis || '暂无'}`,
  ]

  if (resolved.status === 'suggested') {
    lines.push(`- 系统建议：${CONFIDENCE_LABELS[resolved.suggestion.level]} · ${resolved.suggestion.basis}`)
  }
  lines.push(
    `- 证据构成：L1 ${quality.byLevel.L1} 条、L2 ${quality.byLevel.L2} 条、L3 ${quality.byLevel.L3} 条、L4 ${quality.byLevel.L4} 条`,
    `- 立场构成：支持 ${quality.byStance.supports} 条、反证 ${quality.byStance.contradicts} 条、背景 ${quality.byStance.context} 条`,
    `- 独立来源 ${quality.independentSources} 个 · L2+ 独立来源 ${quality.independentUserSources} 个 · 行为验证（L3+）${quality.behaviorEvidence} 条 · 付费信号（L4）${quality.paymentEvidence} 条`,
    '',
    `## 四、证据清单（${linkedEvidences.length} 条）`,
    '',
  )

  if (linkedEvidences.length === 0) {
    lines.push('暂无关联证据。', '')
  } else {
    linkedEvidences.forEach((evidence, index) => {
      const level = effectiveEvidenceLevel(evidence)
      const stance = effectiveEvidenceStance(evidence)
      lines.push(
        `### ${index + 1}. ${evidence.title}`,
        '',
        `- 层级：${EVIDENCE_LEVEL_LABELS[level]}${evidence.evidenceLevel ? '（人工指定）' : '（自动推导）'}`,
        `- 立场：${EVIDENCE_STANCE_LABELS[stance]}${evidence.stance ? '' : '（默认背景）'}`,
        `- 类型：${EVIDENCE_TYPE_LABELS[evidence.evidenceType]}`,
        `- 研究阶段：${
          evidence.researchStage
            ? RESEARCH_STAGE_LABELS[evidence.researchStage]
            : '未归档'
        }`,
        `- 来源：${EVIDENCE_SOURCE_LABELS[evidence.sourceType]} · ${
          evidence.sourceName || '未填写来源名称'
        } · 采集于 ${formatDate(evidence.collectedAt)}`,
        `- 链接：${evidence.sourceUrl || '暂无'}`,
      )
      if (evidence.targetUser.trim()) lines.push(`- 目标用户：${inline(evidence.targetUser)}`)
      if (evidence.painPoint.trim()) lines.push(`- 痛点：${inline(evidence.painPoint)}`)
      if (evidence.observedBehavior.trim()) {
        lines.push(`- 观察到的行为：${inline(evidence.observedBehavior)}`)
      }
      lines.push('', '原文：', '', quote(evidence.originalContent), '')
      if (evidence.notes.trim()) lines.push(`备注：${evidence.notes.trim()}`, '')
    })
  }

  lines.push(
    '## 五、研究工作流',
    '',
    `- 进度：已完成 ${progress.done}/${progress.total} 阶段${
      progress.inProgress > 0 ? `，进行中 ${progress.inProgress}` : ''
    }（${progress.percent}%）`,
    '',
  )

  RESEARCH_STAGES.forEach((stage, index) => {
    const state = getStageState(requirement.research, stage)
    lines.push(
      `### ${index + 1}. ${RESEARCH_STAGE_LABELS[stage]}`,
      '',
      `- 状态：${RESEARCH_STAGE_STATUS_LABELS[state.status]}`,
      `- 相关证据：${stageCounts[stage]} 条`,
      '',
      state.notes.trim() || '暂无笔记',
      '',
    )
  })

  lines.push('### 6. 形成决策', '')
  if (requirement.research?.decision) {
    const decision = requirement.research.decision
    lines.push(
      `- 结论：${DECISION_OUTCOME_LABELS[decision.outcome]}`,
      `- 决策时间：${decision.decidedAt}`,
      `- 依据：${decision.rationale || '暂无'}`,
    )
  } else {
    lines.push('未决策。')
  }
  lines.push(
    '',
    '---',
    '',
    '说明：本报告由 Demand Radar 本地数据生成，未调用 AI；原文按记录原样引用，置信度不由机会评分推算。',
    '',
  )

  return lines.join('\n')
}
