'use client'
import { useState, useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { HistoryField, loadHistory, deleteHistory } from '@/lib/history'
import { useT } from '@/lib/i18n'

interface Props {
  field: HistoryField
  value: string
  onChange: (v: string) => void
  placeholder?: string
  className?: string
}

export function HistoryInput({ field, value, onChange, placeholder, className }: Props) {
  const tc = useT('common')
  const [history, setHistory] = useState<string[]>([])
  const [open, setOpen] = useState(false)
  const [filtered, setFiltered] = useState<string[]>([])
  const ref = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // 載入歷史
  useEffect(() => {
    setHistory(loadHistory(field))
  }, [field, open])

  // 根據輸入過濾
  useEffect(() => {
    const q = value.trim().toLowerCase()
    if (q === '') {
      setFiltered(history)
    } else {
      setFiltered(history.filter(h => h.toLowerCase().includes(q) && h !== value))
    }
  }, [value, history])

  // 點外面關閉
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleDelete = (e: React.MouseEvent, item: string) => {
    e.stopPropagation()
    deleteHistory(field, item)
    setHistory(loadHistory(field))
  }

  const showDropdown = open && filtered.length > 0

  return (
    <div ref={ref} className="relative">
      <input
        ref={inputRef}
        className={className ?? 'input-base'}
        value={value}
        onChange={e => onChange(e.target.value)}
        onFocus={() => setOpen(true)}
        placeholder={placeholder}
        autoComplete="off"
      />

      {showDropdown && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-[var(--bg-card)] border border-[var(--border-bright)] rounded-xl shadow-2xl z-50 max-h-48 overflow-y-auto fade-in">
          {filtered.map(item => (
            <div
              key={item}
              className="flex items-center justify-between px-3 py-2 hover:bg-[var(--bg-card-hover)] cursor-pointer group"
              onClick={() => { onChange(item); setOpen(false) }}
            >
              <span className="text-sm text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] truncate flex-1">
                {item}
              </span>
              <button
                onClick={e => handleDelete(e, item)}
                className="opacity-0 group-hover:opacity-100 ml-2 p-0.5 rounded text-[var(--text-muted)] hover:text-red-400 transition-all shrink-0"
                title={tc('delete')}
              >
                <X size={11} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
