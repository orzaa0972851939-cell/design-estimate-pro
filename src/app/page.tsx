'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useT } from '@/lib/i18n'
import { PlusCircle, TrendingUp, Briefcase, DollarSign, AlertTriangle, Star } from 'lucide-react'
import { loadProjects, computeProjectSummary, fmt, fmtPct, getProfitLevel } from '@/lib/utils'
import { Project } from '@/types'
import { GaugeChart } from '@/components/ui/GaugeChart'
import { StatusBadge, ProfitBadge } from '@/components/ui/Badge'
import { TrendAnalysis } from '@/components/dashboard/TrendAnalysis'

export default function Dashboard() {
  const t = useT('dashboard')
  const tc = useT('common')
  const tProjects = useT('projects')

  const [projects, setProjects] = useState<Project[]>([])
  useEffect(() => { setProjects(loadProjects()) }, [])

  const summaries = projects.map(p => ({ project: p, summary: computeProjectSummary(p.workItems, p.taxSettings) }))
  const totalQuote = summaries.reduce((s, { summary }) => s + summary.quoteSubtotal, 0)
  const totalCost = summaries.reduce((s, { summary }) => s + summary.costSubtotal, 0)
  const totalNetProfit = summaries.reduce((s, { summary }) => s + summary.netProfit, 0)
  const totalGrossProfit = summaries.reduce((s, { summary }) => s + summary.grossProfit, 0)
  const avgNetMargin = totalQuote === 0 ? 0 : (totalNetProfit / totalQuote) * 100
  const avgGrossMargin = totalQuote === 0 ? 0 : (totalGrossProfit / totalQuote) * 100
  const lossCount = summaries.filter(({ summary }) => summary.netMargin < 0).length
  const highCount = summaries.filter(({ summary }) => summary.netMargin >= 30).length
  const recent = [...projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 5)
  const level = getProfitLevel(avgNetMargin)

  const dist = [
    { label: t('loss'), color: '#ef4444', count: summaries.filter(s => s.summary.netMargin < 0).length },
    { label: t('low'), color: '#f97316', count: summaries.filter(s => s.summary.netMargin >= 0 && s.summary.netMargin < 10).length },
    { label: t('acceptable'), color: '#eab308', count: summaries.filter(s => s.summary.netMargin >= 10 && s.summary.netMargin < 20).length },
    { label: t('good'), color: '#22c55e', count: summaries.filter(s => s.summary.netMargin >= 20 && s.summary.netMargin < 30).length },
    { label: t('highProfit'), color: '#14b8a6', count: summaries.filter(s => s.summary.netMargin >= 30).length },
  ]

  return (
    <div className="space-y-6 fade-in">
      <div className="flex items-center justify-between pt-8 lg:pt-0">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">{t('title')}</h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">{t('subtitle')}</p>
        </div>
        <Link href={'/projects/new'} className="btn-primary">
          <PlusCircle size={16} /> {tProjects('addProject')}
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard icon={<Briefcase size={18}/>} label={t('totalProjects')} value={`${projects.length} ${t('items')}`} />
        <StatCard icon={<DollarSign size={18}/>} label={t('totalQuote')} value={`$${fmt(totalQuote)}`} />
        <StatCard icon={<TrendingUp size={18}/>} label={t('estimatedGrossProfit')} value={`$${fmt(totalGrossProfit)}`} />
        <StatCard icon={<TrendingUp size={18}/>} label={t('totalNetProfit')} value={`$${fmt(totalNetProfit)}`} accent={totalNetProfit < 0 ? 'danger' : 'brand'} />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard icon={<DollarSign size={18}/>} label={t('totalCost')} value={`$${fmt(totalCost)}`} />
        <StatCard icon={<TrendingUp size={18}/>} label={t('avgGrossMargin')} value={fmtPct(avgGrossMargin)} />
        <StatCard icon={<AlertTriangle size={18}/>} label={t('lossProjects')} value={`${lossCount} ${t('items')}`} accent={lossCount > 0 ? 'danger' : undefined} />
        <StatCard icon={<Star size={18}/>} label={t('highProfitProjects')} value={`${highCount} ${t('items')}`} accent={highCount > 0 ? 'brand' : undefined} />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="card p-6 flex flex-col items-center gap-4">
          <div className="text-sm font-semibold text-[var(--text-secondary)]">{t('overallNetMargin')}</div>
          <GaugeChart netMargin={avgNetMargin} grossMargin={avgGrossMargin} netProfit={totalNetProfit} size="lg" />
          <div className="w-full grid grid-cols-2 gap-3 mt-2">
            <div className="text-center p-3 rounded-lg bg-[var(--bg-input)]">
              <div className="text-xs text-[var(--text-muted)]">{t('avgNetMargin')}</div>
              <div className="text-lg font-bold font-mono mt-0.5" style={{ color: level.color }}>{fmtPct(avgNetMargin)}</div>
            </div>
            <div className="text-center p-3 rounded-lg bg-[var(--bg-input)]">
              <div className="text-xs text-[var(--text-muted)]">{t('avgGrossMarginLabel')}</div>
              <div className="text-lg font-bold font-mono mt-0.5 text-teal-300">{fmtPct(avgGrossMargin)}</div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-4">
          <div className="card p-5">
            <div className="text-sm font-semibold text-[var(--text-secondary)] mb-4">{t('profitDistribution')}</div>
            <div className="grid grid-cols-5 gap-2 text-center text-xs">
              {dist.map(({ label, color, count }) => (
                <div key={label} className="p-3 rounded-lg bg-[var(--bg-input)]">
                  <div className="text-2xl font-bold font-mono" style={{ color }}>{count}</div>
                  <div className="text-[var(--text-muted)] mt-1">{label}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="text-sm font-semibold text-[var(--text-secondary)]">{t('recentProjects')}</div>
              <Link href={'/projects'} className="text-xs text-[var(--brand)] hover:underline">{t('viewAll')}</Link>
            </div>
            {recent.length === 0 ? (
              <div className="text-center py-8 text-[var(--text-muted)] text-sm">
                {t('noProjects')}
                <Link href={'/projects/new'} className="text-[var(--brand)] hover:underline">{t('addNow')}</Link>
              </div>
            ) : (
              <div className="space-y-2">
                {recent.map(p => {
                  const s = computeProjectSummary(p.workItems, p.taxSettings)
                  return (
                    <Link key={p.projectId} href={`/projects/${p.projectId}`}
                      className="flex items-center justify-between p-3 rounded-lg bg-[var(--bg-input)] hover:bg-[var(--bg-card-hover)] transition-colors group">
                      <div>
                        <div className="text-sm font-medium text-[var(--text-primary)] group-hover:text-[var(--brand)] transition-colors">{p.projectName}</div>
                        <div className="text-xs text-[var(--text-muted)] mt-0.5">{p.clientName}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <ProfitBadge netMargin={s.netMargin} />
                        <StatusBadge status={p.status} />
                      </div>
                    </Link>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {projects.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="text-lg font-bold text-[var(--text-primary)]">{t('dataAnalysis')}</div>
            <div className="flex-1 h-px bg-[var(--border)]" />
          </div>
          <TrendAnalysis projects={projects} />
        </div>
      )}
    </div>
  )
}

function StatCard({ icon, label, value, accent }: { icon: React.ReactNode; label: string; value: string; accent?: 'brand' | 'danger' }) {
  const color = accent === 'danger' ? 'var(--danger)' : accent === 'brand' ? 'var(--brand)' : 'var(--text-primary)'
  return (
    <div className="card stat-card p-4">
      <div className="flex items-center gap-2 text-[var(--text-muted)] mb-2">
        <span style={{ color: accent ? color : undefined }}>{icon}</span>
        <span className="text-xs">{label}</span>
      </div>
      <div className="text-lg font-bold font-mono truncate" style={{ color }}>{value}</div>
    </div>
  )
}
