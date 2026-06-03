import { CATEGORIES } from '@/types'

const KEY = 'design_estimate_pro_custom_categories'

export function loadCategories(): string[] {
  if (typeof window === 'undefined') return [...CATEGORIES]
  try {
    const custom = JSON.parse(localStorage.getItem(KEY) || '[]') as string[]
    // 合併預設 + 自訂，去重
    const merged = [...CATEGORIES]
    custom.forEach(c => { if (!merged.includes(c)) merged.push(c) })
    return merged
  } catch { return [...CATEGORIES] }
}

export function addCustomCategory(name: string): string[] {
  if (typeof window === 'undefined') return [...CATEGORIES]
  try {
    const custom = JSON.parse(localStorage.getItem(KEY) || '[]') as string[]
    if (!custom.includes(name) && !CATEGORIES.includes(name)) {
      custom.push(name)
      localStorage.setItem(KEY, JSON.stringify(custom))
    }
    return loadCategories()
  } catch { return [...CATEGORIES] }
}

export function removeCustomCategory(name: string): string[] {
  if (typeof window === 'undefined') return [...CATEGORIES]
  try {
    const custom = JSON.parse(localStorage.getItem(KEY) || '[]') as string[]
    const updated = custom.filter(c => c !== name)
    localStorage.setItem(KEY, JSON.stringify(updated))
    return loadCategories()
  } catch { return [...CATEGORIES] }
}
