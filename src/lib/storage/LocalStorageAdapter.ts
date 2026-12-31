import type { Requirement } from '@/types/requirement'
import type { StorageAdapter } from './StorageAdapter'

export const DEFAULT_STORAGE_KEY = 'demand-radar:requirements'
export const EVIDENCE_STORAGE_KEY = 'demand-radar:evidence'

/**
 * 浏览器 localStorage 实现。
 * 页面与 store 永远通过 StorageAdapter 接口访问数据，
 * 不得直接调用 localStorage 读取需求或证据数据。
 */
export class LocalStorageAdapter<T = Requirement> implements StorageAdapter<T> {
  private readonly key: string

  constructor(key: string = DEFAULT_STORAGE_KEY) {
    this.key = key
  }

  async load(): Promise<T[]> {
    const raw = window.localStorage.getItem(this.key)
    if (!raw) return []
    try {
      const parsed: unknown = JSON.parse(raw)
      return Array.isArray(parsed) ? (parsed as T[]) : []
    } catch {
      // 数据损坏时返回空列表，避免页面崩溃
      return []
    }
  }

  async save(items: T[]): Promise<void> {
    window.localStorage.setItem(this.key, JSON.stringify(items))
  }
}
