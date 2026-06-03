'use client'
import { useState } from 'react'
import { Layout, ChevronDown, ChevronRight } from 'lucide-react'
import { TEMPLATES, instantiateTemplate } from '@/lib/templates'
import { WorkItem } from '@/types'
import { useT } from '@/lib/i18n'

interface Props {
  onImport: (items: WorkItem[]) => void
}

export function TemplatePanel({ onImport }: Props) {
  const tc = useT('common')
  const tw = useT('workItems')
  const [open, setOpen] = useState(false)

  const handleImport = (idx: number) => {
    if (!confirm(`${tc('confirm')} "${TEMPLATES[idx].name}" (${TEMPLATES[idx].items.length} ${tw('itemCount')})`)) return
    onImport(instantiateTemplate(TEMPLATES[idx]))
    setOpen(false)
  }

  return (
    <div>
      <button className="btn-ghost" onClick={() => setOpen(!open)}>
        <Layout size={14} />
        {tc('add')}
        {open ? <ChevronDown size={14}/> : <ChevronRight size={14}/>}
      </button>

      {open && (
        <div className="mt-3 grid md:grid-cols-2 gap-3 fade-in">
          {TEMPLATES.map((t, i) => (
            <div key={t.name} className="card p-4 cursor-pointer hover:border-[var(--brand)] transition-colors" onClick={() => handleImport(i)}>
              <div className="font-medium text-sm text-[var(--text-primary)]">{t.name}</div>
              <div className="text-xs text-[var(--text-muted)] mt-1">{t.items.length} {tw('itemCount')}</div>
              <div className="mt-2 flex flex-wrap gap-1">
                {Array.from(new Set(t.items.map(x => x.category))).slice(0, 4).map(c => (
                  <span key={c} className="badge bg-[var(--bg-input)] text-[var(--text-muted)] text-[10px] py-0.5">{c}</span>
                ))}
                {Array.from(new Set(t.items.map(x => x.category))).length > 4 && (
                  <span className="badge bg-[var(--bg-input)] text-[var(--text-muted)] text-[10px] py-0.5">
                    +{Array.from(new Set(t.items.map(x => x.category))).length - 4}
                  </span>
                )}
              </div>
              <div className="mt-3 text-right">
                <span className="text-xs text-[var(--brand)]">→</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
