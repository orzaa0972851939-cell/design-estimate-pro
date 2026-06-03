'use client'
import { useState, useEffect } from 'react'
import { Building2, Save, CheckCircle } from 'lucide-react'
import { loadCompany, saveCompany, CompanySettings, DEFAULT_COMPANY } from '@/lib/company'
import { useT } from '@/lib/i18n'

export default function SettingsPage() {
  const t = useT('settings')
  const [form, setForm] = useState<CompanySettings>(DEFAULT_COMPANY)
  const [saved, setSaved] = useState(false)

  useEffect(() => { setForm(loadCompany()) }, [])

  const set = (k: keyof CompanySettings, v: string) => setForm(f => ({ ...f, [k]: v }))

  const handleSave = () => {
    saveCompany(form)
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  return (
    <div className="space-y-6 fade-in max-w-2xl">
      <div className="pt-8 lg:pt-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[var(--brand-glow)] border border-[rgba(20,184,166,0.3)] flex items-center justify-center text-[var(--brand)]">
            <Building2 size={18} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">{t('title')}</h1>
            <p className="text-sm text-[var(--text-muted)] mt-0.5">{t('subtitle')}</p>
          </div>
        </div>
      </div>

      <div className="card p-6 space-y-5">
        <div className="text-sm font-semibold text-[var(--text-secondary)] flex items-center gap-2">
          <Building2 size={15} /> {t('basicInfo')}
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <Field label={t('companyName')}>
            <input className="input-base" value={form.companyName} onChange={e => set('companyName', e.target.value)} placeholder={t('companyNamePlaceholder')} />
          </Field>
          <Field label={t('ownerName')}>
            <input className="input-base" value={form.ownerName} onChange={e => set('ownerName', e.target.value)} placeholder={t('ownerNamePlaceholder')} />
          </Field>
          <Field label={t('phone')}>
            <input className="input-base" value={form.phone} onChange={e => set('phone', e.target.value)} placeholder={t('phonePlaceholder')} />
          </Field>
          <Field label={t('email')}>
            <input className="input-base" value={form.email} onChange={e => set('email', e.target.value)} placeholder={t('emailPlaceholder')} />
          </Field>
          <Field label={t('address')} className="md:col-span-2">
            <input className="input-base" value={form.address} onChange={e => set('address', e.target.value)} placeholder={t('addressPlaceholder')} />
          </Field>
          <Field label={t('taxId')}>
            <input className="input-base" value={form.taxId} onChange={e => set('taxId', e.target.value)} placeholder={t('taxIdPlaceholder')} maxLength={20} />
          </Field>
          <Field label={t('bankInfo')}>
            <input className="input-base" value={form.bankInfo} onChange={e => set('bankInfo', e.target.value)} placeholder={t('bankInfoPlaceholder')} />
          </Field>
          <Field label={t('noteLabel')} className="md:col-span-2">
            <textarea className="input-base" rows={3} value={form.note} onChange={e => set('note', e.target.value)} placeholder={t('notePlaceholder')} />
          </Field>
        </div>
      </div>

      {/* 預覽 */}
      {form.companyName && (
        <div className="card p-5 space-y-3 fade-in">
          <div className="text-sm font-semibold text-[var(--text-secondary)]">{t('previewTitle')}</div>
          <div className="bg-white rounded-lg p-4 text-gray-800">
            <div className="text-xl font-bold text-[#0f766e] border-b-2 border-[#0f766e] pb-2 mb-3">{form.companyName}</div>
            <div className="text-xs space-y-0.5 text-gray-500">
              {form.ownerName && <div>{t('owner')}：{form.ownerName}</div>}
              {form.phone && <div>{t('phone2')}：{form.phone}</div>}
              {form.email && <div>Email：{form.email}</div>}
              {form.address && <div>{t('address2')}：{form.address}</div>}
              {form.taxId && <div>{t('taxId2')}：{form.taxId}</div>}
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center gap-3">
        <button className="btn-primary" onClick={handleSave}>
          <Save size={15} /> {t('saveSettings')}
        </button>
        {saved && (
          <span className="flex items-center gap-1.5 text-sm text-green-400 fade-in">
            <CheckCircle size={15} /> {t('savedMessage')}
          </span>
        )}
      </div>
    </div>
  )
}

function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label className="block text-xs font-medium text-[var(--text-muted)] mb-1.5">{label}</label>
      {children}
    </div>
  )
}
