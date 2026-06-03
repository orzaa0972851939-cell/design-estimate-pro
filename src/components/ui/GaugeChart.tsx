'use client'
import { getProfitLevel, fmt, fmtPct } from '@/lib/utils'
import { useT } from '@/lib/i18n'

interface GaugeProps {
  netMargin: number
  grossMargin: number
  netProfit: number
  size?: 'sm' | 'lg'
}

export function GaugeChart({ netMargin, grossMargin, netProfit, size = 'lg' }: GaugeProps) {
  const tpd = useT('profitDashboard')
  const tp = useT('profit')
  const level = getProfitLevel(netMargin)

  // 取得對應語言的狀態文字
  const levelLabel = netMargin < 0 ? tp('loss')
    : netMargin < 10 ? tp('low')
    : netMargin < 20 ? tp('acceptable')
    : netMargin < 30 ? tp('good')
    : tp('high')
  const r = size === 'lg' ? 80 : 52
  const cx = size === 'lg' ? 100 : 65
  const cy = size === 'lg' ? 100 : 65
  const viewBox = size === 'lg' ? '0 0 200 200' : '0 0 130 130'
  const strokeW = size === 'lg' ? 14 : 10

  const circ = 2 * Math.PI * r
  const half = circ / 2
  // Clamp to [-100, 100] for display
  const clamped = Math.min(100, Math.max(-100, netMargin))
  // Map -100..100 → 0..half
  const filled = ((clamped + 100) / 200) * half

  const grossClamped = Math.min(100, Math.max(0, grossMargin))
  const grossFilled = (grossClamped / 100) * half

  return (
    <div className={`flex flex-col items-center ${size === 'lg' ? 'gap-4' : 'gap-2'}`}>
      <div className="relative" style={{ width: cx * 2, height: cy + r * 0.15 + (size === 'lg' ? 20 : 12) }}>
        <svg
          viewBox={viewBox}
          width={cx * 2}
          height={cy * 2}
          style={{ position: 'absolute', top: 0, left: 0, overflow: 'visible' }}
        >
          {/* Track */}
          <circle
            cx={cx} cy={cy} r={r}
            fill="none"
            stroke="#1f2937"
            strokeWidth={strokeW}
            strokeDasharray={`${half} ${circ}`}
            strokeLinecap="round"
            style={{ transform: `rotate(-180deg)`, transformOrigin: `${cx}px ${cy}px` }}
          />
          {/* Fill */}
          <circle
            cx={cx} cy={cy} r={r}
            fill="none"
            stroke={level.color}
            strokeWidth={strokeW}
            strokeDasharray={`${filled} ${circ}`}
            strokeLinecap="round"
            style={{
              transform: `rotate(-180deg)`,
              transformOrigin: `${cx}px ${cy}px`,
              filter: `drop-shadow(0 0 6px ${level.color}66)`,
              transition: 'stroke-dasharray 0.8s ease-out'
            }}
          />
          {/* Gross margin inner ring */}
          <circle
            cx={cx} cy={cy} r={r - strokeW - 4}
            fill="none"
            stroke="#1f2937"
            strokeWidth={size === 'lg' ? 6 : 4}
            strokeDasharray={`${half} ${circ}`}
            strokeLinecap="round"
            style={{ transform: `rotate(-180deg)`, transformOrigin: `${cx}px ${cy}px` }}
          />
          <circle
            cx={cx} cy={cy} r={r - strokeW - 4}
            fill="none"
            stroke="#334155"
            strokeWidth={size === 'lg' ? 6 : 4}
            strokeDasharray={`${grossFilled} ${circ}`}
            strokeLinecap="round"
            style={{
              transform: `rotate(-180deg)`,
              transformOrigin: `${cx}px ${cy}px`,
              stroke: '#5eead4',
              transition: 'stroke-dasharray 0.8s ease-out 0.2s'
            }}
          />
        </svg>

        {/* Center text */}
        <div
          className="absolute flex flex-col items-center justify-center"
          style={{
            top: cy * 0.38,
            left: '50%',
            transform: 'translateX(-50%)',
            width: r * 1.1,
          }}
        >
          <div
            className={`font-bold font-mono leading-none ${size === 'lg' ? 'text-3xl' : 'text-xl'}`}
            style={{ color: level.color }}
          >
            {fmtPct(netMargin)}
          </div>
          <div className={`text-[var(--text-muted)] mt-1 ${size === 'lg' ? 'text-xs' : 'text-[10px]'}`}>
            {levelLabel}
          </div>
          {size === 'lg' && (
            <div className="text-[var(--text-secondary)] text-[11px] mt-1 font-mono">
              {tpd('netProfit')} {fmt(netProfit)}
            </div>
          )}
        </div>
      </div>

      {/* Legend */}
      <div className={`flex gap-4 ${size === 'sm' ? 'text-[10px]' : 'text-xs'} text-[var(--text-muted)]`}>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full inline-block" style={{ background: level.color }} />
          {tpd('netMargin')}
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full inline-block bg-teal-300" />
          {tpd('grossMargin')} {fmtPct(grossMargin)}
        </span>
      </div>
    </div>
  )
}
