import { WorkItem } from '@/types'
import { Locale } from './i18n'

const LOCALE_NAMES: Record<Locale, string> = {
  'zh-TW': '繁體中文',
  'zh-CN': '简体中文',
  'ja': '日本語',
  'en': 'English',
}

// 快取：避免重複翻譯同樣的內容
const cache = new Map<string, TranslatedItem[]>()

export interface TranslatedItem {
  id: string
  category: string
  itemName: string
  spec: string
  note: string
}

function getCacheKey(items: WorkItem[], locale: Locale): string {
  const content = items.map(i => `${i.id}|${i.category}|${i.itemName}|${i.spec}|${i.note}`).join(';;')
  return `${locale}::${content}`
}

export async function translateWorkItems(
  items: WorkItem[],
  targetLocale: Locale,
  onProgress?: (done: number, total: number) => void
): Promise<TranslatedItem[]> {
  // 原始語言不需要翻譯
  if (targetLocale === 'zh-TW') {
    return items.map(i => ({
      id: i.id,
      category: i.category,
      itemName: i.itemName,
      spec: i.spec,
      note: i.note,
    }))
  }

  const cacheKey = getCacheKey(items, targetLocale)
  if (cache.has(cacheKey)) {
    return cache.get(cacheKey)!
  }

  const targetLang = LOCALE_NAMES[targetLocale]

  // 批次翻譯，每批最多 30 項，避免 token 超限
  const BATCH_SIZE = 30
  const results: TranslatedItem[] = []
  const batches = []
  for (let i = 0; i < items.length; i += BATCH_SIZE) {
    batches.push(items.slice(i, i + BATCH_SIZE))
  }

  for (let bi = 0; bi < batches.length; bi++) {
    const batch = batches[bi]
    const payload = batch.map(item => ({
      id: item.id,
      category: item.category,
      itemName: item.itemName,
      spec: item.spec,
      note: item.note,
    }))

    const prompt = `You are a professional construction/interior design translator.
Translate the following work items from Traditional Chinese to ${targetLang}.
Return ONLY a JSON array, no explanation, no markdown.
Rules:
- Translate: category, itemName, spec, note
- Keep id unchanged
- Keep empty strings as empty strings
- Use professional construction terminology
- For Japanese: use appropriate construction terms (工事, 施工, etc.)
- For English: use standard construction English

Input:
${JSON.stringify(payload)}

Output (JSON array only):`

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        messages: [{ role: 'user', content: prompt }],
      }),
    })

    if (!response.ok) throw new Error('Translation API failed')

    const data = await response.json()
    const text = data.content?.map((c: { type: string; text?: string }) => c.text || '').join('') || ''
    const cleaned = text.replace(/```json|```/g, '').trim()

    try {
      const translated: TranslatedItem[] = JSON.parse(cleaned)
      results.push(...translated)
    } catch {
      // 翻譯失敗時回傳原始內容
      results.push(...payload)
    }

    if (onProgress) onProgress(Math.min((bi + 1) * BATCH_SIZE, items.length), items.length)
  }

  cache.set(cacheKey, results)
  return results
}

// 清除特定語言的快取（當資料更新時）
export function clearTranslationCache(locale?: Locale) {
  if (locale) {
    const keys = Array.from(cache.keys())
    for (const key of keys) {
      if (key.startsWith(locale + '::')) cache.delete(key)
    }
  } else {
    cache.clear()
  }
}
