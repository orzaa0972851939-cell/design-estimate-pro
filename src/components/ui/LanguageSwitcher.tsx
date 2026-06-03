'use client'
import { useState, useRef, useEffect } from 'react'
import { Globe, Check, Loader2, AlertCircle } from 'lucide-react'
import { useI18n, Locale } from '@/lib/i18n'
import { useTranslation } from '@/lib/translationContext'

const LANGUAGES = [
  { code: 'zh-TW' as Locale, flag: '🇹🇼', native: '繁體中文', label: 'Traditional Chinese' },
  { code: 'zh-CN' as Locale, flag: '🇨🇳', native: '简体中文', label: 'Simplified Chinese' },
  { code: 'ja' as Locale, flag: '🇯🇵', native: '日本語', label: 'Japanese' },
  { code: 'en' as Locale, flag: '🇺🇸', native: 'English', label: 'English' },
]

export function LanguageSwitcher() {
  const { locale, setLocale } = useI18n()
  const { state, invalidate } = useTranslation()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const current = LANGUAGES.find(l => l.code === locale) ?? LANGUAGES[0]

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleSwitch = (code: Locale) => {
    setOpen(false)
    // ④ 修正：切換回繁體不清除 cache
    if (code !== 'zh-TW') invalidate()
    setLocale(code)
  }

  return (
    <div ref={ref} className="relative px-3 py-2">
      <button
        onClick={() => setOpen(!open)}
        disabled={state.loading}
        className={`flex items-center gap-2 w-full px-3 py-2.5 rounded-lg text-sm font-medium transition-all
          ${open
            ? 'bg-[var(--brand-glow)] text-[var(--brand)] border border-[rgba(20,184,166,0.2)]'
            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)]'
          } ${state.loading ? 'opacity-70 cursor-wait' : ''}`}
      >
        <Globe size={17} />
        <span className="flex-1 text-left">{current.flag} {current.native}</span>
        {state.loading
          ? <Loader2 size={13} className="animate-spin text-[var(--brand)]" />
          : <span className={`text-[10px] transition-transform duration-200 ${open ? 'rotate-180' : ''}`}>▲</span>
        }
      </button>

      {/* ② 翻譯進度條（完成後自動消失）*/}
      {(state.loading || state.progress === 100) && (
        <div className="mt-1.5 px-1 fade-in">
          <div className="h-1 bg-[var(--bg-input)] rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${state.progress === 100 ? 'bg-green-400' : 'bg-[var(--brand)]'}`}
              style={{ width: `${state.progress}%` }}
            />
          </div>
          <div className={`text-[10px] mt-0.5 text-center ${state.progress === 100 ? 'text-green-400' : 'text-[var(--text-muted)]'}`}>
            {state.progress === 100 ? '✓' : `${state.progress}%`}
          </div>
        </div>
      )}

      {/* ① 翻譯錯誤提示（3 秒後自動消失）*/}
      {state.error && (
        <div className="mt-1.5 px-2 py-1.5 bg-red-500/10 border border-red-500/20 rounded-lg fade-in flex items-center gap-1.5">
          <AlertCircle size={12} className="text-red-400 shrink-0" />
          <span className="text-[10px] text-red-400">Translation failed. Showing original.</span>
        </div>
      )}

      {open && !state.loading && (
        <div className="absolute bottom-full left-0 right-0 mb-2 bg-[var(--bg-card)] border border-[var(--border-bright)] rounded-xl shadow-2xl overflow-hidden fade-in z-50">
          <div className="px-4 py-2 border-b border-[var(--border)]">
            <div className="text-[10px] text-[var(--text-muted)] font-medium uppercase tracking-wider">
              選擇語言 / Language / 言語選択
            </div>
          </div>
          {LANGUAGES.map(lang => (
            <button
              key={lang.code}
              onClick={() => handleSwitch(lang.code)}
              className={`w-full flex items-center gap-3 px-4 py-3 text-sm transition-all hover:bg-[var(--bg-card-hover)]
                ${locale === lang.code ? 'text-[var(--brand)]' : 'text-[var(--text-secondary)]'}`}
            >
              <span className="text-xl">{lang.flag}</span>
              <div className="flex-1 text-left">
                <div className="font-medium">{lang.native}</div>
                <div className="text-[10px] text-[var(--text-muted)]">{lang.label}</div>
              </div>
              {locale === lang.code && <Check size={14} className="text-[var(--brand)]" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
