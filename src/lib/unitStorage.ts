import { UNITS } from '@/types'

const KEY = 'design_estimate_pro_custom_units'

export function loadUnits(): string[] {
  if (typeof window === 'undefined') return [...UNITS]
  try {
    const custom = JSON.parse(localStorage.getItem(KEY) || '[]') as string[]
    const merged = [...UNITS]
    custom.forEach(u => { if (!merged.includes(u)) merged.push(u) })
    return merged
  } catch { return [...UNITS] }
}

export function addCustomUnit(name: string): string[] {
  if (typeof window === 'undefined') return [...UNITS]
  try {
    const custom = JSON.parse(localStorage.getItem(KEY) || '[]') as string[]
    if (!custom.includes(name) && !UNITS.includes(name)) {
      custom.push(name)
      localStorage.setItem(KEY, JSON.stringify(custom))
    }
    return loadUnits()
  } catch { return [...UNITS] }
}

export function removeCustomUnit(name: string): string[] {
  if (typeof window === 'undefined') return [...UNITS]
  try {
    const custom = JSON.parse(localStorage.getItem(KEY) || '[]') as string[]
    const updated = custom.filter(u => u !== name)
    localStorage.setItem(KEY, JSON.stringify(updated))
    return loadUnits()
  } catch { return [...UNITS] }
}

export function isCustomUnit(name: string): boolean {
  return !UNITS.includes(name)
}
