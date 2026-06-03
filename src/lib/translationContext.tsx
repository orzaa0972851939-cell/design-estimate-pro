'use client'
import { createContext, useContext, useState, useCallback, useRef, ReactNode } from 'react'
import { WorkItem } from '@/types'
import { Locale } from './i18n'
import { translateWorkItems, clearTranslationCache, TranslatedItem } from './translate'

interface TranslationState {
  cache: Record<string, TranslatedItem[]>
  loading: boolean
  progress: number
  error: string | null
}

interface TranslationContextType {
  state: TranslationState
  translateItems: (projectId: string, items: WorkItem[], locale: Locale) => Promise<TranslatedItem[]>
  getTranslated: (projectId: string) => TranslatedItem[] | null
  invalidate: (projectId?: string) => void
}

const TranslationContext = createContext<TranslationContextType>({
  state: { cache: {}, loading: false, progress: 0, error: null },
  translateItems: async () => [],
  getTranslated: () => null,
  invalidate: () => {},
})

export function TranslationProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<TranslationState>({
    cache: {}, loading: false, progress: 0, error: null,
  })

  // ⑨ 修正：cache key 只用翻譯相關欄位，不包含數量金額
  const makeCacheKey = (projectId: string, items: WorkItem[], locale: Locale) => {
    const content = items.map(i =>
      `${i.id}|${i.category}|${i.itemName}|${i.spec}|${i.note}`
    ).join(';;')
    return `${locale}::${projectId}::${content}`
  }

  // ③ 修正：用 ref 存 translate function，避免 useEffect 重複觸發
  const translateRef = useRef(translateWorkItems)
  translateRef.current = translateWorkItems

  const translateItems = useCallback(async (
    projectId: string,
    items: WorkItem[],
    locale: Locale
  ): Promise<TranslatedItem[]> => {
    // 繁體中文直接回傳原始，不呼叫 API
    if (locale === 'zh-TW' || items.length === 0) {
      const original = items.map(i => ({
        id: i.id, category: i.category,
        itemName: i.itemName, spec: i.spec, note: i.note,
      }))
      return original
    }

    // 檢查 cache
    const cacheKey = makeCacheKey(projectId, items, locale)
    setState(s => {
      if (s.cache[cacheKey]) return s
      return s
    })

    // 直接讀 state 的 cache（用 functional update 方式）
    let cached: TranslatedItem[] | null = null
    setState(s => {
      cached = s.cache[cacheKey] ?? null
      return s
    })
    if (cached) return cached

    setState(s => ({ ...s, loading: true, progress: 0, error: null }))

    try {
      const translated = await translateRef.current(items, locale, (done, total) => {
        setState(s => ({ ...s, progress: Math.round((done / total) * 100) }))
      })

      // ② 修正：翻譯完成後 1.5 秒後自動隱藏進度條
      setState(s => ({
        ...s,
        loading: false,
        progress: 100,
        cache: { ...s.cache, [cacheKey]: translated },
      }))
      setTimeout(() => {
        setState(s => ({ ...s, progress: 0 }))
      }, 1500)

      return translated
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Translation failed'
      // ① 修正：錯誤訊息顯示，3 秒後自動清除
      setState(s => ({ ...s, loading: false, error: msg }))
      setTimeout(() => {
        setState(s => ({ ...s, error: null }))
      }, 3000)
      // 失敗時回傳原始
      return items.map(i => ({
        id: i.id, category: i.category,
        itemName: i.itemName, spec: i.spec, note: i.note,
      }))
    }
  }, []) // ③ 修正：空依賴，translateRef 不會觸發重新執行

  const getTranslated = useCallback((projectId: string) => {
    return state.cache[projectId] ?? null
  }, [state.cache])

  // ④ 修正：切換回繁體中文不清除 cache
  const invalidate = useCallback((projectId?: string) => {
    if (projectId) {
      setState(s => {
        const newCache = { ...s.cache }
        // 只清除該專案的非繁體快取
        Object.keys(newCache).forEach(key => {
          if (key.includes(`::${projectId}::`)) delete newCache[key]
        })
        return { ...s, cache: newCache }
      })
    } else {
      setState(s => ({ ...s, cache: {} }))
    }
    clearTranslationCache()
  }, [])

  return (
    <TranslationContext.Provider value={{ state, translateItems, getTranslated, invalidate }}>
      {children}
    </TranslationContext.Provider>
  )
}

export function useTranslation() {
  return useContext(TranslationContext)
}
