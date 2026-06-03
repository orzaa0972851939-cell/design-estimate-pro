'use client'
import { ProjectSummary } from '@/types'
import { fmt, fmtPct, getProfitLevel } from '@/lib/utils'
import { GaugeChart } from '@/components/ui/GaugeChart'
import { useT } from '@/lib/i18n'

interface Props { summary: ProjectSummary }

export function ProfitDashboard({ summary }: Props) {
  const t = useT('profitDashboard')
  const tp = useT('profit')
  const level = getProfitLevel(summary.netMargin)

  // 取得對應語言的狀態文字
  const levelLabel = summary.netMargin < 0 ? tp('loss')
    : summary.netMargin < 10 ? tp('low')
    : summary.netMargin < 20 ? tp('acceptable')
    : summary.netMargin < 30 ? tp('good')
    : tp('high')

  return (
    <div className="card p-5 space-y-4">
      <div className="text-sm font-semibold text-[var(--text-secondary)]">{t('title')}</div>

      <div className="flex flex-col md:flex-row gap-6 items-center">
        <GaugeChart netMargin={summary.netMargin} grossMargin={summary.grossMargin} netProfit={summary.netProfit} size="lg" />

        <div className="flex-1 w-full grid grid-cols-2 gap-3">
          <MetricCard label={t('quoteSubtotal')} value={`$${fmt(summary.quoteSubtotal)}`} />
          <MetricCard label={t('costSubtotal')} value={`$${fmt(summary.costSubtotal)}`} dim />
          <MetricCard label={t('grossProfit')} value={`$${fmt(summary.grossProfit)}`} accent={summary.grossProfit >= 0 ? 'green' : 'red'} />
          <MetricCard label={t('grossMargin')} value={fmtPct(summary.grossMargin)} accent={summary.grossMargin < 15 ? 'red' : 'teal'} />
          <MetricCard label={t('netProfit')} value={`$${fmt(summary.netProfit)}`} accent={summary.netProfit >= 0 ? 'green' : 'red'} />
          <MetricCard label={t('netMargin')} value={fmtPct(summary.netMargin)} accent={summary.netMargin < 0 ? 'red' : summary.netMargin < 15 ? 'orange' : 'green'} />
          <MetricCard label={t('totalWithTax')} value={`$${fmt(summary.totalWithTax)}`} />
          <MetricCard label={t('taxAmount')} value={`$${fmt(summary.taxAmount)}`} dim />
          <MetricCard label={t('costRatio')} value={fmtPct(summary.costRatio)} dim />
          <MetricCard label={t('otherExpenseRatio')} value={fmtPct(summary.otherExpenseRatio)} dim />
        </div>
      </div>

      {/* Status */}
      <div className={`flex items-center gap-3 p-3 rounded-lg ${level.bg}`}>
        <div className="w-2.5 h-2.5 rounded-full" style={{ background: level.color, boxShadow: `0 0 6px ${level.color}` }} />
        <span className="text-sm font-medium" style={{ color: level.color }}>
          {t('projectStatus')}：{levelLabel}
        </span>
        <span className="ml-auto text-xs text-[var(--text-muted)]">
          {t('netMargin')} {fmtPct(summary.netMargin)} · {t('grossMargin')} {fmtPct(summary.grossMargin)}
        </span>
      </div>

      {/* Progress bars */}
      <div className="space-y-2">
        <BarRow label={t('cost')} ratio={summary.costRatio} color="#ef4444" />
        <BarRow label={t('otherExpense')} ratio={summary.otherExpenseRatio} color="#f97316" />
        <BarRow label={t('netProfit')} ratio={Math.max(0, summary.netMargin)} color={level.color} />
      </div>
    </div>
  )
}

function MetricCard({ label, value, dim, accent }: { label: string; value: string; dim?: boolean; accent?: 'green' | 'red' | 'teal' | 'orange' }) {
  const color = accent === 'green' ? '#22c55e' : accent === 'red' ? '#ef4444' : accent === 'teal' ? '#14b8a6' : accent === 'orange' ? '#f97316' : dim ? 'var(--text-muted)' : 'var(--text-primary)'
  return (
    <div className="bg-[var(--bg-input)] rounded-lg p-3">
      <div className="text-[10px] text-[var(--text-muted)]">{label}</div>
      <div className="text-sm font-bold font-mono mt-0.5" style={{ color }}>{value}</div>
    </div>
  )
}

function BarRow({ label, ratio, color }: { label: string; ratio: number; color: string }) {
  const pct = Math.min(100, Math.max(0, ratio))
  return (
    <div className="flex items-center gap-3">
      <div className="text-xs text-[var(--text-muted)] w-20 shrink-0">{label}</div>
      <div className="flex-1 h-1.5 bg-[var(--bg-input)] rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: color }} />
      </div>
      <div className="text-xs font-mono text-[var(--text-muted)] w-12 text-right">{fmtPct(ratio)}</div>
    </div>
  )
}
