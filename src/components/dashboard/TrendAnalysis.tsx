'use client'
import { Project } from '@/types'
import { computeProjectSummary, fmt, fmtPct } from '@/lib/utils'
import { useT } from '@/lib/i18n'

interface Props { projects: Project[] }

export function TrendAnalysis({ projects }: Props) {
  const t = useT('trend')
  if (projects.length === 0) return null

  const summaries = projects.map(p => ({
    p,
    s: computeProjectSummary(p.workItems, p.taxSettings)
  }))

  // 各工程分類毛利率排名
  const catMap = new Map<string, { totalCost: number; totalQuote: number; count: number }>()
  projects.forEach(p => {
    p.workItems.forEach(item => {
      const existing = catMap.get(item.category) ?? { totalCost: 0, totalQuote: 0, count: 0 }
      catMap.set(item.category, {
        totalCost: existing.totalCost + item.costSubtotal,
        totalQuote: existing.totalQuote + item.quoteSubtotal,
        count: existing.count + 1,
      })
    })
  })

  const catRanking = Array.from(catMap.entries())
    .map(([cat, { totalCost, totalQuote, count }]) => ({
      cat,
      count,
      gm: totalQuote === 0 ? 0 : ((totalQuote - totalCost) / totalQuote) * 100,
      totalQuote,
    }))
    .filter(c => c.totalQuote > 0)
    .sort((a, b) => b.gm - a.gm)
    .slice(0, 8)

  // 最大毛利率（用於進度條比例）
  const maxGM = Math.max(...catRanking.map(c => c.gm), 1)

  // 專案損益分布
  const td = useT('dashboard')
  const dist = [
    { label: td('loss'), color: '#ef4444', count: summaries.filter(s => s.s.netMargin < 0).length },
    { label: `${td('low')}\n0-10%`, color: '#f97316', count: summaries.filter(s => s.s.netMargin >= 0 && s.s.netMargin < 10).length },
    { label: `${td('acceptable')}\n10-20%`, color: '#eab308', count: summaries.filter(s => s.s.netMargin >= 10 && s.s.netMargin < 20).length },
    { label: `${td('good')}\n20-30%`, color: '#22c55e', count: summaries.filter(s => s.s.netMargin >= 20 && s.s.netMargin < 30).length },
    { label: `${td('highProfit')}\n30%+`, color: '#14b8a6', count: summaries.filter(s => s.s.netMargin >= 30).length },
  ]
  const maxDist = Math.max(...dist.map(d => d.count), 1)

  // Top 3 高獲利專案
  const topProjects = [...summaries]
    .sort((a, b) => b.s.netMargin - a.s.netMargin)
    .slice(0, 3)

  // Top 3 需要注意的專案
  const riskProjects = [...summaries]
    .filter(s => s.s.netMargin < 15)
    .sort((a, b) => a.s.netMargin - b.s.netMargin)
    .slice(0, 3)

  return (
    <div className="space-y-4">
      <div className="grid lg:grid-cols-2 gap-4">

        {/* 工程分類毛利率排名 */}
        <div className="card p-5 space-y-4">
          <div className="text-sm font-semibold text-[var(--text-secondary)]">{t('categoryRanking')}</div>
          <div className="space-y-2.5">
            {catRanking.map((c, i) => {
              const gmColor = c.gm < 0 ? '#ef4444' : c.gm < 15 ? '#f97316' : c.gm < 25 ? '#eab308' : '#22c55e'
              return (
                <div key={c.cat} className="flex items-center gap-3">
                  <div className="text-xs text-[var(--text-muted)] w-4 text-right font-mono">{i + 1}</div>
                  <div className="text-xs text-[var(--text-primary)] w-20 shrink-0 truncate">{c.cat}</div>
                  <div className="flex-1 h-2 bg-[var(--bg-input)] rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-700" style={{ width: `${(c.gm / maxGM) * 100}%`, background: gmColor }} />
                  </div>
                  <div className="text-xs font-mono font-bold w-12 text-right" style={{ color: gmColor }}>{fmtPct(c.gm)}</div>
                  <div className="text-[10px] text-[var(--text-muted)] w-10 text-right">{c.count}{t('items')}</div>
                </div>
              )
            })}
            {catRanking.length === 0 && (
              <div className="text-center py-6 text-[var(--text-muted)] text-sm">{t('noItems')}</div>
            )}
          </div>
        </div>

        {/* 專案損益分布長條圖 */}
        <div className="card p-5 space-y-4">
          <div className="text-sm font-semibold text-[var(--text-secondary)]">{t('profitDistribution')}</div>
          <div className="flex items-end gap-3 h-32 px-2">
            {dist.map(({ label, color, count }) => {
              const height = maxDist === 0 ? 0 : (count / maxDist) * 100
              return (
                <div key={label} className="flex-1 flex flex-col items-center gap-1.5">
                  <div className="text-xs font-bold font-mono" style={{ color: count > 0 ? color : 'var(--text-muted)' }}>{count}</div>
                  <div className="w-full rounded-t-md transition-all duration-700 min-h-[4px]"
                    style={{ height: `${Math.max(4, height)}%`, background: count > 0 ? color : 'var(--bg-input)' }} />
                  <div className="text-[10px] text-[var(--text-muted)] text-center whitespace-pre-line leading-tight">{label}</div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        {/* 高獲利 Top 3 */}
        <div className="card p-5 space-y-3">
          <div className="text-sm font-semibold text-[var(--text-secondary)] flex items-center gap-2">{t('top3')}</div>
          {topProjects.length === 0 ? (
            <div className="text-center py-4 text-[var(--text-muted)] text-sm">{t('noProjects')}</div>
          ) : (
            topProjects.map(({ p, s }, i) => (
              <div key={p.projectId} className="flex items-center gap-3 p-3 rounded-lg bg-[var(--bg-input)]">
                <div className="text-lg font-bold text-[var(--text-muted)] w-6">{i + 1}</div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-[var(--text-primary)] truncate">{p.projectName}</div>
                  <div className="text-xs text-[var(--text-muted)]">{p.clientName}　{t('quote')} ${fmt(s.quoteSubtotal)}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold font-mono text-teal-400">{fmtPct(s.netMargin)}</div>
                  <div className="text-[10px] text-[var(--text-muted)]">{t('netMargin')}</div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* 需要注意的專案 */}
        <div className="card p-5 space-y-3">
          <div className="text-sm font-semibold text-[var(--text-secondary)] flex items-center gap-2">{t('riskProjects')}</div>
          {riskProjects.length === 0 ? (
            <div className="text-center py-4 text-green-400 text-sm">{t('allHealthy')}</div>
          ) : (
            riskProjects.map(({ p, s }) => (
              <div key={p.projectId} className="flex items-center gap-3 p-3 rounded-lg bg-red-500/5 border border-red-500/15">
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-[var(--text-primary)] truncate">{p.projectName}</div>
                  <div className="text-xs text-[var(--text-muted)]">{p.clientName}　{t('quote')} ${fmt(s.quoteSubtotal)}</div>
                </div>
                <div className="text-right">
                  <div className={`text-sm font-bold font-mono ${s.netMargin < 0 ? 'text-red-400' : 'text-orange-400'}`}>{fmtPct(s.netMargin)}</div>
                  <div className="text-[10px] text-[var(--text-muted)]">{t('netMargin')}</div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
