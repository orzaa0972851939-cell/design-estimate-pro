'use client'
import { useState, useRef } from 'react'
import { Download, Upload, AlertTriangle, CheckCircle } from 'lucide-react'
import { loadProjects, saveProjects } from '@/lib/utils'
import { Project } from '@/types'
import { useT } from '@/lib/i18n'

export function BackupPanel() {
  const t = useT('backup')
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const showMsg = (type: 'ok' | 'err', text: string) => {
    setMsg({ type, text })
    setTimeout(() => setMsg(null), 4000)
  }

  const handleExport = () => {
    const projects = loadProjects()
    const data = { version: '1.0', exportedAt: new Date().toISOString(), projectCount: projects.length, projects }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `設計估價Pro_備份_${new Date().toLocaleDateString('zh-TW').replace(/\//g, '-')}.json`
    a.click()
    URL.revokeObjectURL(url)
    showMsg('ok', t('exportSuccess'))
  }

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target?.result as string)
        if (!data.projects || !Array.isArray(data.projects)) {
          showMsg('err', t('invalidFile'))
          return
        }
        const projects: Project[] = data.projects
        const existing = loadProjects()
        if (existing.length > 0) {
          if (!confirm(t('mergeConfirm'))) {
            if (fileRef.current) fileRef.current.value = ''
            return
          }
        }
        const existingMap = new Map(existing.map(p => [p.projectId, p]))
        projects.forEach(p => existingMap.set(p.projectId, p))
        saveProjects(Array.from(existingMap.values()))
        showMsg('ok', t('importSuccess'))
        setTimeout(() => window.location.reload(), 1500)
      } catch {
        showMsg('err', t('readError'))
      }
      if (fileRef.current) fileRef.current.value = ''
    }
    reader.readAsText(file, 'utf-8')
  }

  return (
    <div className="card p-5 space-y-4">
      <div className="flex items-center gap-2">
        <div className="text-sm font-semibold text-[var(--text-secondary)]">{t('sectionTitle')}</div>
        <span className="badge bg-amber-500/15 text-amber-400 border border-amber-500/25 text-[10px]">{t('recommended')}</span>
      </div>
      <p className="text-xs text-[var(--text-muted)] leading-relaxed">{t('description')}</p>
      <div className="grid md:grid-cols-2 gap-3">
        <div className="bg-[var(--bg-input)] rounded-xl p-4 flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-teal-500/20 flex items-center justify-center"><Download size={14} className="text-teal-400" /></div>
            <div>
              <div className="text-sm font-semibold text-[var(--text-primary)]">{t('exportTitle')}</div>
              <div className="text-xs text-[var(--text-muted)]">{t('exportSubtitle')}</div>
            </div>
          </div>
          <p className="text-xs text-[var(--text-muted)]">{t('exportDesc')}</p>
          <button className="btn-primary w-full justify-center" onClick={handleExport}>
            <Download size={14} /> {t('exportBtn')}
          </button>
        </div>
        <div className="bg-[var(--bg-input)] rounded-xl p-4 flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-blue-500/20 flex items-center justify-center"><Upload size={14} className="text-blue-400" /></div>
            <div>
              <div className="text-sm font-semibold text-[var(--text-primary)]">{t('importTitle')}</div>
              <div className="text-xs text-[var(--text-muted)]">{t('importSubtitle')}</div>
            </div>
          </div>
          <p className="text-xs text-[var(--text-muted)]">{t('importDesc')}</p>
          <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleImport} />
          <button className="btn-ghost w-full justify-center" onClick={() => fileRef.current?.click()}>
            <Upload size={14} /> {t('importBtn')}
          </button>
        </div>
      </div>
      {msg && (
        <div className={`flex items-center gap-2 p-3 rounded-lg text-sm fade-in ${msg.type === 'ok' ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
          {msg.type === 'ok' ? <CheckCircle size={15}/> : <AlertTriangle size={15}/>}
          {msg.text}
        </div>
      )}
    </div>
  )
}
