'use client'
import { BackupPanel } from '@/components/ui/BackupPanel'
import { Database } from 'lucide-react'
import { useT } from '@/lib/i18n'

export default function BackupPage() {
  const t = useT('backup')
  return (
    <div className="space-y-6 fade-in max-w-2xl">
      <div className="pt-8 lg:pt-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[var(--brand-glow)] border border-[rgba(20,184,166,0.3)] flex items-center justify-center text-[var(--brand)]">
            <Database size={18} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">{t('title')}</h1>
            <p className="text-sm text-[var(--text-muted)] mt-0.5">{t('subtitle')}</p>
          </div>
        </div>
      </div>
      <BackupPanel />
    </div>
  )
}
