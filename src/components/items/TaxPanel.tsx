'use client'
import { TaxSettings, TaxMode } from '@/types'
import { useT } from '@/lib/i18n'

interface Props {
  settings: TaxSettings
  onChange: (s: TaxSettings) => void
}

export function TaxPanel({ settings, onChange }: Props) {
  const t = useT('tax')
  const set = (k: keyof TaxSettings, v: unknown) => onChange({ ...settings, [k]: v })

  return (
    <div className="card p-5 space-y-4">
      <div className="text-sm font-semibold text-[var(--text-secondary)]">{t('title')}</div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs text-[var(--text-muted)] mb-1.5">{t('taxMode')}</label>
          <select className="input-base" value={settings.taxMode} onChange={e => set('taxMode', e.target.value as TaxMode)}>
            <option value="未稅">{t('exclusive')}</option>
            <option value="含稅">{t('inclusive')}</option>
          </select>
        </div>
        <Field label={t('taxRate')}>
          <input type="number" className="input-base" value={(settings.taxRate * 100).toFixed(0)}
            onChange={e => set('taxRate', Number(e.target.value) / 100)}
            onFocus={e => e.target.select()} placeholder="5" min="0" max="100" step="1" />
        </Field>
        <Field label={t('discount')}>
          <input type="number" className="input-base" value={settings.discountAmount || ''}
            onChange={e => set('discountAmount', Number(e.target.value))}
            onFocus={e => e.target.select()} placeholder="0" min="0" />
        </Field>
        <Field label={t('managementFee')}>
          <input type="number" className="input-base" value={settings.managementFee || ''}
            onChange={e => set('managementFee', Number(e.target.value))}
            onFocus={e => e.target.select()} placeholder="0" min="0" />
        </Field>
        <Field label={t('otherExpense')}>
          <input type="number" className="input-base" value={settings.otherExpense || ''}
            onChange={e => set('otherExpense', Number(e.target.value))}
            onFocus={e => e.target.select()} placeholder="0" min="0" />
        </Field>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs text-[var(--text-muted)] mb-1.5">{label}</label>
      {children}
    </div>
  )
}
