'use client'
import { Maximize2, TrendingUp, TrendingDown, DollarSign } from 'lucide-react'
import { ProjectSummary } from '@/types'
import { fmt, fmtPct } from '@/lib/utils'
import { useT } from '@/lib/i18n'

interface Props {
  areaPing: number
  summary: ProjectSummary
}

export function PingAnalysis({ areaPing, summary }: Props) {
  const t = useT('pingAnalysis')
  if (areaPing <= 0) return null

  const quotePerPing = summary.quoteSubtotal / areaPing
  const costPerPing = summary.costSubtotal / areaPing
  const profitPerPing = summary.netProfit / areaPing
  const grossPerPing = summary.grossProfit / areaPing

  const level = quotePerPing < 50000 ? { label: t('basic'), color: '#94a3b8' }
    : quotePerPing < 100000 ? { label: t('medium'), color: '#eab308' }
    : quotePerPing < 180000 ? { label: t('quality'), color: '#22c55e' }
    : { label: t('luxury'), color: '#14b8a6' }

  return (
    <div className="card p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-secondary)]">
          <Maximize2 size={15} className="text-[var(--brand)]" />
          {t('title')}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold font-mono text-[var(--text-primary)]">{areaPing} {t('ping')}</span>
          <span className="badge text-xs px-2 py-0.5" style={{ color: level.color, background: level.color + '20', border: `1px solid ${level.color}40` }}>
            {level.label}
          </span>
        </div>
      </div>

      {/* 主要數據 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <PingCard label={t('quotePerPing')} value={`$${fmt(quotePerPing)}`} sub={t('beforeTax')} icon={<DollarSign size={14}/>} color="var(--brand)" />
        <PingCard label={t('costPerPing')} value={`$${fmt(costPerPing)}`} sub={`${fmtPct(summary.costRatio)}`} icon={<TrendingDown size={14}/>} color="var(--text-muted)" />
        <PingCard label={t('grossPerPing')} value={`$${fmt(grossPerPing)}`} sub={`${fmtPct(summary.grossMargin)}`} icon={<TrendingUp size={14}/>} color={summary.grossProfit >= 0 ? '#22c55e' : '#ef4444'} />
        <PingCard label={t('profitPerPing')} value={`$${fmt(profitPerPing)}`} sub={`${fmtPct(summary.netMargin)}`} icon={<TrendingUp size={14}/>} color={summary.netProfit >= 0 ? '#14b8a6' : '#ef4444'} />
      </div>

      {/* 視覺化進度條 */}
      <div className="space-y-2 pt-2 border-t border-[var(--border)]">
        <div className="text-xs text-[var(--text-muted)] mb-3">{t('structure')}</div>
        <BarRow label={t('cost')} amount={costPerPing} total={quotePerPing} color="#ef4444" />
        <BarRow label={t('grossProfit')} amount={grossPerPing} total={quotePerPing} color="#22c55e" />
        <BarRow label={t('otherExpense')} amount={summary.otherExpense / areaPing} total={quotePerPing} color="#f97316" />
        <BarRow label={t('netProfit')} amount={profitPerPing} total={quotePerPing} color="#14b8a6" />
      </div>

      {/* 裝修等級參考 */}
      <div className="pt-2 border-t border-[var(--border)]">
        <div className="text-xs text-[var(--text-muted)] mb-2">{t('marketRef')}</div>
        <div className="grid grid-cols-4 gap-2">
          {[
            { label: t('basic'), range: t('basicRange'), color: '#94a3b8', min: 30000, max: 50000 },
            { label: t('medium'), range: t('mediumRange'), color: '#eab308', min: 50000, max: 100000 },
            { label: t('quality'), range: t('qualityRange'), color: '#22c55e', min: 100000, max: 180000 },
            { label: t('luxury'), range: t('luxuryRange'), color: '#14b8a6', min: 180000, max: Infinity },
          ].map(({ label, range, color, min, max }) => {
            const active = quotePerPing >= min && quotePerPing < max
            return (
              <div key={label} className="text-center p-2 rounded-lg transition-all"
                style={{ background: active ? color + '20' : 'var(--bg-input)', border: `1px solid ${active ? color + '60' : 'transparent'}` }}
              >
                <div className="text-[10px] font-medium" style={{ color: active ? color : 'var(--text-muted)' }}>{label}</div>
                <div className="text-[10px] text-[var(--text-muted)] mt-0.5">{range}</div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function PingCard({ label, value, sub, icon, color }: {
  label: string; value: string; sub: string; icon: React.ReactNode; color: string
}) {
  return (
    <div className="bg-[var(--bg-input)] rounded-xl p-3">
      <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] mb-2">
        <span style={{ color }}>{icon}</span>
        {label}
      </div>
      <div className="text-base font-bold font-mono" style={{ color }}>{value}</div>
      <div className="text-[10px] text-[var(--text-muted)] mt-0.5">{sub}</div>
    </div>
  )
}

function BarRow({ label, amount, total, color }: {
  label: string; amount: number; total: number; color: string
}) {
  const pct = total === 0 ? 0 : Math.min(100, Math.max(0, (amount / total) * 100))
  return (
    <div className="flex items-center gap-3">
      <div className="text-xs text-[var(--text-muted)] w-16 shrink-0">{label}</div>
      <div className="flex-1 h-2 bg-[var(--bg-card)] rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: color }} />
      </div>
      <div className="text-xs font-mono w-20 text-right" style={{ color }}>
        ${fmt(amount)}
      </div>
      <div className="text-[10px] text-[var(--text-muted)] w-10 text-right">{fmtPct(pct)}</div>
    </div>
  )
}
