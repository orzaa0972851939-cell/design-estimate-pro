'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { v4 as uuidv4 } from 'uuid'
import { Project, ProjectStatus, STATUS_OPTIONS, TaxSettings } from '@/types'
import { upsertProject } from '@/lib/utils'
import { useT } from '@/lib/i18n'

interface Props { project?: Project }

const defaultTax: TaxSettings = { taxMode: '未稅', taxRate: 0.05, discountAmount: 0, managementFee: 0, otherExpense: 0 }

const STATUS_KEYS: Record<ProjectStatus, string> = {
  '草稿': 'draft', '報價中': 'quoting', '已成交': 'confirmed', '施工中': 'construction', '已結案': 'completed'
}

export function ProjectForm({ project }: Props) {
  const router = useRouter()
  const t = useT('projectForm')
  const ts = useT('status')
  const tc = useT('common')

  const [form, setForm] = useState({
    projectName: project?.projectName ?? '',
    clientName: project?.clientName ?? '',
    address: project?.address ?? '',
    areaPing: project?.areaPing ?? 0,
    status: project?.status ?? ('草稿' as ProjectStatus),
    note: project?.note ?? '',
  })
  const [saving, setSaving] = useState(false)

  const set = (k: string, v: unknown) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = () => {
    if (!form.projectName.trim()) { alert(t('nameRequired')); return }
    setSaving(true)
    const now = new Date().toISOString()
    const p: Project = {
      projectId: project?.projectId ?? uuidv4(),
      ...form,
      areaPing: Number(form.areaPing),
      workItems: project?.workItems ?? [],
      taxSettings: project?.taxSettings ?? defaultTax,
      createdAt: project?.createdAt ?? now,
      updatedAt: now,
    }
    upsertProject(p)
    router.push(`/projects/${p.projectId}`)
  }

  return (
    <div className="space-y-6 max-w-2xl fade-in">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)] pt-8 lg:pt-0">
          {project ? t('editTitle') : t('newTitle')}
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">{t('subtitle')}</p>
      </div>

      <div className="card p-6 space-y-4">
        <Field label={t('projectName')}>
          <input className="input-base" value={form.projectName} onChange={e => set('projectName', e.target.value)} placeholder={t('projectNamePlaceholder')} />
        </Field>
        <Field label={t('clientName')}>
          <input className="input-base" value={form.clientName} onChange={e => set('clientName', e.target.value)} placeholder={t('clientNamePlaceholder')} />
        </Field>
        <Field label={t('address')}>
          <input className="input-base" value={form.address} onChange={e => set('address', e.target.value)} placeholder={t('addressPlaceholder')} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label={t('areaPing')}>
            <input type="number" className="input-base" value={form.areaPing || ''} onChange={e => set('areaPing', e.target.value)} placeholder="0" min="0" step="0.5" onFocus={e => e.target.select()} />
          </Field>
          <Field label={t('status')}>
            <select className="input-base" value={form.status} onChange={e => set('status', e.target.value as ProjectStatus)}>
              {STATUS_OPTIONS.map(s => (
                <option key={s} value={s}>{ts(STATUS_KEYS[s])}</option>
              ))}
            </select>
          </Field>
        </div>
        <Field label={t('note')}>
          <textarea className="input-base" rows={3} value={form.note} onChange={e => set('note', e.target.value)} placeholder={t('notePlaceholder')} />
        </Field>
      </div>

      <div className="flex gap-3">
        <button className="btn-primary" onClick={handleSubmit} disabled={saving}>
          {saving ? t('saving') : project ? t('saveChanges') : t('createProject')}
        </button>
        <button className="btn-ghost" onClick={() => router.back()}>{tc('cancel')}</button>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-[var(--text-muted)] mb-1.5">{label}</label>
      {children}
    </div>
  )
}
