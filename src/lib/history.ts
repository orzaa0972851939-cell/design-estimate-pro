const KEY_PREFIX = 'design_estimate_pro_history_'
const MAX_ITEMS = 20

export type HistoryField = 'spec' | 'note'

export function loadHistory(field: HistoryField): string[] {
  if (typeof window === 'undefined') return []
  try {
    return JSON.parse(localStorage.getItem(KEY_PREFIX + field) || '[]')
  } catch { return [] }
}

export function saveHistory(field: HistoryField, value: string) {
  if (!value.trim()) return
  const list = loadHistory(field)
  // 移除重複，把新的放最前面
  const updated = [value.trim(), ...list.filter(v => v !== value.trim())].slice(0, MAX_ITEMS)
  localStorage.setItem(KEY_PREFIX + field, JSON.stringify(updated))
}

export function deleteHistory(field: HistoryField, value: string) {
  const list = loadHistory(field).filter(v => v !== value)
  localStorage.setItem(KEY_PREFIX + field, JSON.stringify(list))
}
