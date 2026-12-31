import type { Requirement } from '@/types/requirement'

export interface StorageAdapter<T = Requirement> {
  load(): Promise<T[]>
  save(items: T[]): Promise<void>
}
