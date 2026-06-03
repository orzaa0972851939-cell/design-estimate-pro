'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { PlusCircle, Search, Pencil, Trash2, ExternalLink, MapPin, Maximize2, Copy } from 'lucide-react'
import { loadProjects, deleteProject, upsertProject, computeProjectSummary, fmt, fmtPct } from '@/lib/utils'
import { Project } from '@/types'
import { StatusBadge, ProfitBadge } from '@/components/ui/Badge'
import { v4 as uuidv4 } from 'uuid'
import { useT, useI18n } from '@/lib/i18n'

export default function ProjectsPage() {
  const t = useT('projects')
  const tDash = useT('dashboard')
  const { t: tRaw } = useI18n()
  const [projects, setProjects] = useState<Project[]>([])
  const [search, setSearch] = useState('')

  const load = () => setProjects(loadProjects())
  useEffect(load, [])

  const filtered = projects.filter(p =>
    p.projectName.includes(search) || p.clientName.includes(search) || p.address.includes(search)
  )

  const handleDelete = (id: string, name: string) => {
    if (confirm(t('deleteConfirm').replace('{name}', name))) {
      deleteProject(id)
      load()
    }
  }

  const handleCopy = (p: Project) => {
    const now = new Date().toISOString()
    const copied: Project = {
      ...p,
      projectId: uuidv4(),
      projectName: `${p.projectName}（複製）`,
      status: '草稿',
      createdAt: now,
      updatedAt: now,
      workItems: p.workItems.map(item => ({ ...item, id: uuidv4() })),
    }
    upsertProject(copied)
    load()
  }

  return (
    <div className="space-y-6 fade-in">
      <div className="flex items-center justify-between pt-8 lg:pt-0">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">{t('title')}</h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">{t('totalCount').replace('{count}', String(projects.length))}</p>
        </div>
        <Link href="/projects/new" className="btn-primary">
          <PlusCircle size={16} /> {t('addProject')}
        </Link>
      </div>

      <div className="relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
        <input type="text" placeholder={t('searchPlaceholder')} value={search}
          onChange={e => setSearch(e.target.value)} className="input-base pl-9" />
      </div>

      {filtered.length === 0 ? (
        <div className="card p-16 text-center">
          <div className="text-[var(--text-muted)] text-sm">
            {search ? t('noResults') : (
              <>{t('noProjectsYet')}<Link href="/projects/new" className="text-[var(--brand)] hover:underline">{tDash('addNow')}</Link></>
            )}
          </div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map(p => {
            const s = computeProjectSummary(p.workItems, p.taxSettings)
            return (
              <div key={p.projectId} className="card p-5 flex flex-col gap-3 hover:border-[var(--border-bright)] transition-all">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <Link href={`/projects/${p.projectId}`}
                      className="text-base font-semibold text-[var(--text-primary)] hover:text-[var(--brand)] transition-colors truncate block">
                      {p.projectName}
                    </Link>
                    <div className="text-sm text-[var(--text-muted)] mt-0.5">{p.clientName}</div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <ProfitBadge netMargin={s.netMargin} />
                    <StatusBadge status={p.status} />
                  </div>
                </div>

                {p.address && (
                  <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                    <MapPin size={12} />{p.address}
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-[var(--bg-input)] rounded-lg p-2">
                    <div className="text-[10px] text-[var(--text-muted)]">{t('quote')}</div>
                    <div className="text-xs font-mono font-semibold text-[var(--text-primary)] mt-0.5">${fmt(s.quoteSubtotal)}</div>
                  </div>
                  <div className="bg-[var(--bg-input)] rounded-lg p-2">
                    <div className="text-[10px] text-[var(--text-muted)]">{t('grossMargin')}</div>
                    <div className="text-xs font-mono font-semibold text-teal-400 mt-0.5">{fmtPct(s.grossMargin)}</div>
                  </div>
                  <div className="bg-[var(--bg-input)] rounded-lg p-2">
                    <div className="text-[10px] text-[var(--text-muted)]">{t('netMargin')}</div>
                    <div className={`text-xs font-mono font-semibold mt-0.5 ${s.netMargin < 0 ? 'text-red-400' : s.netMargin < 15 ? 'text-orange-400' : 'text-green-400'}`}>
                      {fmtPct(s.netMargin)}
                    </div>
                  </div>
                </div>

                {p.areaPing > 0 && (
                  <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                    <Maximize2 size={11} /> {p.areaPing} {tRaw('format','areaUnit')}
                  </div>
                )}

                <div className="flex gap-2 mt-auto pt-1 border-t border-[var(--border)]">
                  <Link href={`/projects/${p.projectId}`} className="btn-ghost flex-1 justify-center text-xs py-1.5">
                    <ExternalLink size={13} /> {t('viewProject')}
                  </Link>
                  <Link href={`/projects/${p.projectId}/edit`} className="btn-ghost flex-1 justify-center text-xs py-1.5">
                    <Pencil size={13} /> {t('editProject')}
                  </Link>
                  <button onClick={() => handleCopy(p)} className="btn-ghost text-xs py-1.5 px-2" title={t('copyProject')}>
                    <Copy size={13} />
                  </button>
                  <button onClick={() => handleDelete(p.projectId, p.projectName)} className="btn-danger text-xs py-1.5">
                    <Trash2 size={13} />
                  </button>
                </div>

                <div className="text-[10px] text-[var(--text-muted)]">
                  {t('updatedAt')} {new Date(p.updatedAt).toLocaleDateString()}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

