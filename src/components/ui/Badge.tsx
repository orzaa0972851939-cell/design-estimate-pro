'use client'
import { ProjectStatus } from '@/types'
import { useT } from '@/lib/i18n'

const STATUS_STYLE: Record<ProjectStatus, string> = {
  '草稿': 'bg-slate-500/20 text-slate-400 border border-slate-500/30',
  '報價中': 'bg-blue-500/20 text-blue-400 border border-blue-500/30',
  '已成交': 'bg-teal-500/20 text-teal-400 border border-teal-500/30',
  '施工中': 'bg-amber-500/20 text-amber-400 border border-amber-500/30',
  '已結案': 'bg-purple-500/20 text-purple-400 border border-purple-500/30',
}

const STATUS_KEY: Record<ProjectStatus, string> = {
  '草稿': 'draft',
  '報價中': 'quoting',
  '已成交': 'confirmed',
  '施工中': 'construction',
  '已結案': 'completed',
}

export function StatusBadge({ status }: { status: ProjectStatus }) {
  const t = useT('status')
  return (
    <span className={`badge ${STATUS_STYLE[status]}`}>{t(STATUS_KEY[status])}</span>
  )
}

export function ProfitBadge({ netMargin }: { netMargin: number }) {
  const t = useT('profit')
  if (netMargin < 0) return <span className="badge bg-red-500/15 text-red-400 border border-red-500/25">{t('loss')}</span>
  if (netMargin < 10) return <span className="badge bg-orange-500/15 text-orange-400 border border-orange-500/25">{t('low')}</span>
  if (netMargin < 20) return <span className="badge bg-yellow-500/15 text-yellow-400 border border-yellow-500/25">{t('acceptable')}</span>
  if (netMargin < 30) return <span className="badge bg-green-500/15 text-green-400 border border-green-500/25">{t('good')}</span>
  return <span className="badge bg-teal-500/15 text-teal-400 border border-teal-500/25">{t('high')}</span>
}
