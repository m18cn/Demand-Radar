import { create } from 'zustand'
import type {
  Requirement,
  RequirementScores,
  RequirementStatus,
} from '@/types/requirement'
import type { Evidence, EvidenceConfidence } from '@/types/evidence'
import {
  EVIDENCE_STORAGE_KEY,
  LocalStorageAdapter,
} from '@/lib/storage/LocalStorageAdapter'
import type { StorageAdapter } from '@/lib/storage/StorageAdapter'
import { normalizeData, removeRequirementCascade } from '@/lib/evidenceMigration'
import {
  createRequirement,
  createRequirementFromQuickAdd,
  normalizeRequirement,
  withScores,
  type QuickAddInput,
  type RequirementDraft,
} from '@/services/requirementService'
import {
  createEvidence,
  type EvidenceDraft,
} from '@/services/evidenceService'

type StoreStatus = 'idle' | 'loading' | 'ready' | 'error'
type EvidencePatch = Partial<Omit<Evidence, 'id' | 'createdAt' | 'updatedAt'>>

interface RequirementStore {
  requirements: Requirement[]
  evidences: Evidence[]
  status: StoreStatus
  error: string | null

  initialize: () => Promise<void>
  addRequirement: (input: RequirementDraft) => Promise<Requirement>
  addQuickRequirement: (input: QuickAddInput) => Promise<Requirement>
  updateRequirement: (id: string, patch: Partial<Requirement>) => Promise<void>
  deleteRequirement: (id: string) => Promise<void>
  setStatus: (id: string, status: RequirementStatus) => Promise<void>
  updateScores: (id: string, scores: RequirementScores) => Promise<void>
  setEvidenceConfidence: (
    id: string,
    confidence: EvidenceConfidence | undefined,
  ) => Promise<void>
  replaceAll: (requirements: Requirement[], evidences: Evidence[]) => Promise<void>

  addEvidence: (input: EvidenceDraft) => Promise<Evidence>
  updateEvidence: (id: string, patch: EvidencePatch) => Promise<void>
  deleteEvidence: (id: string) => Promise<void>
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

const requirementAdapter: StorageAdapter<Requirement> =
  new LocalStorageAdapter<Requirement>()
const evidenceAdapter: StorageAdapter<Evidence> =
  new LocalStorageAdapter<Evidence>(EVIDENCE_STORAGE_KEY)

export const useRequirementStore = create<RequirementStore>()((set, get) => {
  const saveRequirements = async (next: Requirement[]) => {
    try {
      await requirementAdapter.save(next)
    } catch (error) {
      set({ error: errorMessage(error) })
    }
  }

  const saveEvidences = async (next: Evidence[]) => {
    try {
      await evidenceAdapter.save(next)
    } catch (error) {
      set({ error: errorMessage(error) })
    }
  }

  const commitRequirements = async (next: Requirement[]) => {
    set({ requirements: next })
    await saveRequirements(next)
  }

  const commitEvidences = async (next: Evidence[]) => {
    set({ evidences: next })
    await saveEvidences(next)
  }

  return {
    requirements: [],
    evidences: [],
    status: 'idle',
    error: null,

    initialize: async () => {
      const current = get().status
      if (current === 'loading' || current === 'ready') return
      set({ status: 'loading', error: null })
      try {
        const [rawRequirements, rawEvidences] = await Promise.all([
          requirementAdapter.load(),
          evidenceAdapter.load(),
        ])
        const normalized = normalizeData(rawRequirements, rawEvidences)
        const requirements = normalized.requirements.map(normalizeRequirement)
        set({
          requirements,
          evidences: normalized.evidences,
          status: 'ready',
        })
        // 旧数据/悬空关联规整后写回，避免每次加载重复修复
        if (
          normalized.droppedRequirements > 0 ||
          normalized.unlinkedEvidences > 0
        ) {
          await saveRequirements(requirements)
        }
        if (normalized.droppedEvidences > 0 || normalized.unlinkedEvidences > 0) {
          await saveEvidences(normalized.evidences)
        }
      } catch (error) {
        set({ status: 'error', error: errorMessage(error) })
      }
    },

    addRequirement: async (input) => {
      const requirement = createRequirement(input)
      await commitRequirements([...get().requirements, requirement])
      return requirement
    },

    addQuickRequirement: async (input) => {
      const requirement = createRequirementFromQuickAdd(input)
      await commitRequirements([...get().requirements, requirement])
      return requirement
    },

    updateRequirement: async (id, patch) => {
      const next = get().requirements.map((requirement) => {
        if (requirement.id !== id) return requirement
        const merged: Requirement = {
          ...requirement,
          ...patch,
          updatedAt: new Date().toISOString(),
        }
        // opportunityScore 是派生数据，始终重算保证一致
        merged.opportunityScore = normalizeRequirement(merged).opportunityScore
        return merged
      })
      await commitRequirements(next)
    },

    deleteRequirement: async (id) => {
      const { requirements, evidences } = removeRequirementCascade(
        get().requirements,
        get().evidences,
        id,
      )
      set({ requirements, evidences })
      await Promise.all([
        saveRequirements(requirements),
        saveEvidences(evidences),
      ])
    },

    setStatus: async (id, status) => {
      await get().updateRequirement(id, { status })
    },

    updateScores: async (id, scores) => {
      const next = get().requirements.map((requirement) =>
        requirement.id === id ? withScores(requirement, scores) : requirement,
      )
      await commitRequirements(next)
    },

    setEvidenceConfidence: async (id, confidence) => {
      await get().updateRequirement(id, { evidenceConfidence: confidence })
    },

    replaceAll: async (items, evidenceItems) => {
      const normalized = normalizeData(items, evidenceItems)
      const requirements = normalized.requirements.map(normalizeRequirement)
      set({
        requirements,
        evidences: normalized.evidences,
        error: null,
      })
      await Promise.all([
        saveRequirements(requirements),
        saveEvidences(normalized.evidences),
      ])
    },

    addEvidence: async (input) => {
      const evidence = createEvidence(input)
      await commitEvidences([...get().evidences, evidence])
      return evidence
    },

    updateEvidence: async (id, patch) => {
      const requirementIds = new Set(get().requirements.map((r) => r.id))
      const next = get().evidences.map((evidence) => {
        if (evidence.id !== id) return evidence
        const merged: Evidence = {
          ...evidence,
          ...patch,
          updatedAt: new Date().toISOString(),
        }
        if (
          merged.requirementId !== null &&
          !requirementIds.has(merged.requirementId)
        ) {
          merged.requirementId = null
        }
        return merged
      })
      await commitEvidences(next)
    },

    deleteEvidence: async (id) => {
      await commitEvidences(get().evidences.filter((e) => e.id !== id))
    },
  }
})
