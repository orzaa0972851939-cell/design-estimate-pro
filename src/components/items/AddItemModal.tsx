'use client'
import { useState, useEffect } from 'react'
import { X, Check, Calculator, Plus, Trash2 } from 'lucide-react'
import { WorkItem, UNITS, CATEGORIES as DEFAULT_CATS } from '@/types'
import { computeWorkItem, fmt, fmtPct } from '@/lib/utils'
import { loadCategories, addCustomCategory, removeCustomCategory } from '@/lib/categories'
import { loadUnits, addCustomUnit, removeCustomUnit, isCustomUnit } from '@/lib/unitStorage'
import { saveHistory } from '@/lib/history'
import { HistoryInput } from '@/components/ui/HistoryInput'
import { useT, useI18n } from '@/lib/i18n'
import { v4 as uuidv4 } from 'uuid'

interface Props {
  open: boolean
  onClose: () => void
  onSave: (item: WorkItem) => void
  editItem?: WorkItem | null
  defaultCategory?: string
}

const EMPTY = (cat: string, defaultUnit = '式') => ({
  id: uuidv4(),
  category: cat,
  itemName: '',
  spec: '',
  unit: defaultUnit,
  quantity: '',
  costUnitPrice: '',
  quoteUnitPrice: '',
  note: '',
  visibleToClient: true,
})

export function AddItemModal({ open, onClose, onSave, editItem, defaultCategory }: Props) {
  const t = useT('addItemModal')
  const tc = useT('common')
  const { t: tRaw } = useI18n()

  // 分類翻譯：用 key（繁體）查翻譯，找不到就顯示 key
  const getCatDisplay = (cat: string) => tRaw('categories', cat) || cat
  // 單位翻譯
  const getUnitDisplay = (unit: string) => tRaw('units', unit) || unit

  const [categories, setCategories] = useState<string[]>([])
  const [units, setUnits] = useState<string[]>([])
  const [showAddUnit, setShowAddUnit] = useState(false)
  const [newUnitName, setNewUnitName] = useState('')
  const [form, setForm] = useState<ReturnType<typeof EMPTY>>(EMPTY(defaultCategory || '拆除工程'))
  const [showAddCat, setShowAddCat] = useState(false)
  const [newCatName, setNewCatName] = useState('')

  // 載入分類和單位
  useEffect(() => {
    const cats = loadCategories()
    setCategories(cats)
    const us = loadUnits()
    setUnits(us)
  }, [open])

  useEffect(() => {
    if (editItem) {
      setForm({
        ...editItem,
        quantity: String(editItem.quantity),
        costUnitPrice: String(editItem.costUnitPrice),
        quoteUnitPrice: String(editItem.quoteUnitPrice),
      })
    } else {
      const cats = loadCategories()
      const us = loadUnits()
      const defCat = defaultCategory || cats[0]
      // ⑧ 修正：用 loadUnits 取第一個單位，避免寫死
      const defUnit = us[0] || '式'
      setForm(EMPTY(defCat, defUnit))
    }
    setShowAddCat(false)
    setNewCatName('')
    setShowAddUnit(false)
    setNewUnitName('')
  }, [editItem, defaultCategory, open])

  const set = (k: string, v: unknown) => setForm(f => ({ ...f, [k]: v }))

  // 即時計算
  const qty = Number(form.quantity) || 0
  const cost = Number(form.costUnitPrice) || 0
  const quote = Number(form.quoteUnitPrice) || 0
  const costSub = qty * cost
  const quoteSub = qty * quote
  const gp = quoteSub - costSub
  const gm = quoteSub === 0 ? 0 : (gp / quoteSub) * 100

  const handleSave = () => {
    if (!form.itemName.trim()) { alert(t('nameRequired')); return }
    // 自動記憶規格說明和備註
    if (form.spec.trim()) saveHistory('spec', form.spec.trim())
    if (form.note.trim()) saveHistory('note', form.note.trim())
    const item = computeWorkItem({
      id: form.id,
      category: form.category,
      itemName: form.itemName,
      spec: form.spec,
      unit: form.unit,
      quantity: qty,
      costUnitPrice: cost,
      quoteUnitPrice: quote,
      note: form.note,
      visibleToClient: form.visibleToClient,
    })
    onSave(item)
    onClose()
  }

  const handleAddCategory = () => {
    const name = newCatName.trim()
    if (!name) return
    if (categories.includes(name)) {
      alert('此分類名稱已存在')
      return
    }
    const updated = addCustomCategory(name)
    setCategories(updated)
    setForm(f => ({ ...f, category: name }))
    setNewCatName('')
    setShowAddCat(false)
  }

  const handleRemoveCategory = (cat: string) => {
    if (!confirm(`${tc('delete')} "${cat}"?`)) return
    const updated = removeCustomCategory(cat)
    setCategories(updated)
    if (form.category === cat) setForm(f => ({ ...f, category: updated[0] }))
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') onClose()
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleSave()
  }

  // 判斷是否為自訂分類（非預設）
  const isCustom = (cat: string) => !DEFAULT_CATS.includes(cat)

  // 新增自訂單位
  const handleAddUnit = () => {
    const name = newUnitName.trim()
    if (!name) return
    if (units.includes(name)) { alert(t('unitExistsError')); return }
    const updated = addCustomUnit(name)
    setUnits(updated)
    setForm(f => ({ ...f, unit: name }))
    setNewUnitName('')
    setShowAddUnit(false)
  }

  const handleRemoveUnit = (unit: string) => {
    if (!confirm(t('deleteUnitConfirm'))) return
    const updated = removeCustomUnit(unit)
    setUnits(updated)
    if (form.unit === unit) setForm(f => ({ ...f, unit: updated[0] }))
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onKeyDown={handleKeyDown}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-lg bg-[var(--bg-card)] border border-[var(--border-bright)] rounded-2xl shadow-2xl fade-in max-h-[90vh] overflow-y-auto">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)] sticky top-0 bg-[var(--bg-card)] z-10">
          <div className="font-bold text-[var(--text-primary)]">
            {editItem ? t('editTitle') : t('addTitle')}
          </div>
          <button onClick={onClose} className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors">
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-4 space-y-4">

          {/* 工程分類 */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs text-[var(--text-muted)]">{t('category')}</label>
              <button onClick={() => setShowAddCat(!showAddCat)} className="flex items-center gap-1 text-xs text-[var(--brand)] hover:underline">
                <Plus size={11} /> + {tc('add')}
              </button>
            </div>

            {/* 新增分類輸入框 */}
            {showAddCat && (
              <div className="flex gap-2 mb-2 fade-in">
                <input className="input-base flex-1 text-sm py-1.5" value={newCatName} onChange={e => setNewCatName(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleAddCategory()} placeholder="e.g. 系統櫃工程" autoFocus />
                <button className="btn-primary px-3 py-1.5 text-xs" onClick={handleAddCategory}><Check size={13} /> {tc('confirm')}</button>
                <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => { setShowAddCat(false); setNewCatName('') }}>{tc('cancel')}</button>
              </div>
            )}

            {/* 分類選單 */}
            <div className="grid grid-cols-3 gap-1.5 max-h-44 overflow-y-auto p-1 bg-[var(--bg-input)] rounded-lg">
              {categories.map(cat => (
                <div
                  key={cat}
                  className={`relative group flex items-center justify-between px-2.5 py-2 rounded-lg cursor-pointer text-xs font-medium transition-all
                    ${form.category === cat
                      ? 'bg-[var(--brand)] text-[#042f2e]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)]'
                    }`}
                  onClick={() => set('category', cat)}
                >
                  <span className="truncate flex-1">{getCatDisplay(cat)}</span>
                  {isCustom(cat) && form.category !== cat && (
                    <button
                      onClick={e => { e.stopPropagation(); handleRemoveCategory(cat) }}
                      className="opacity-0 group-hover:opacity-100 ml-1 text-red-400 hover:text-red-300 transition-opacity shrink-0"
                      title={tc('delete')}
                    >
                      <Trash2 size={10} />
                    </button>
                  )}
                  {isCustom(cat) && (
                    <span className={`ml-1 text-[9px] shrink-0 ${form.category === cat ? 'text-[#042f2e]/60' : 'text-[var(--brand)]'}`}>✦</span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* 項目名稱 */}
          <div>
            <label className="block text-xs text-[var(--text-muted)] mb-1.5">{t('itemName')}</label>
            <input className="input-base" value={form.itemName} onChange={e => set('itemName', e.target.value)}
              placeholder={t('itemNamePlaceholder')} autoFocus={!editItem} />
          </div>

          {/* 規格 */}
          <div>
            <label className="block text-xs text-[var(--text-muted)] mb-1.5">{t('spec')}</label>
            <HistoryInput field="spec" value={form.spec} onChange={v => set('spec', v)} placeholder={t('specPlaceholder')} />
          </div>

          {/* 單位 + 數量 */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs text-[var(--text-muted)]">{t('unit')}</label>
                <button
                  onClick={() => setShowAddUnit(!showAddUnit)}
                  className="flex items-center gap-0.5 text-xs text-[var(--brand)] hover:underline"
                >
                  <Plus size={10} /> {t('addUnit')}
                </button>
              </div>
              {/* 新增單位輸入 */}
              {showAddUnit && (
                <div className="flex gap-1 mb-2 fade-in">
                  <input
                    className="input-base flex-1 text-sm py-1"
                    value={newUnitName}
                    onChange={e => setNewUnitName(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleAddUnit()}
                    placeholder={t('newUnitPlaceholder')}
                    autoFocus
                  />
                  <button className="btn-primary px-2 py-1 text-xs" onClick={handleAddUnit}><Check size={12}/></button>
                  <button className="btn-ghost px-2 py-1 text-xs" onClick={() => { setShowAddUnit(false); setNewUnitName('') }}><X size={12}/></button>
                </div>
              )}
              <select className="input-base" value={form.unit} onChange={e => set('unit', e.target.value)}>
                {units.map(u => (
                  <option key={u} value={u}>{getUnitDisplay(u)}{isCustomUnit(u) ? ' ✦' : ''}</option>
                ))}
              </select>
              {/* 自訂單位刪除提示 */}
              {isCustomUnit(form.unit) && (
                <button
                  onClick={() => handleRemoveUnit(form.unit)}
                  className="mt-1 text-[10px] text-red-400 hover:text-red-300 flex items-center gap-0.5"
                >
                  <Trash2 size={9}/> {tc('delete')} &quot;{form.unit}&quot;
                </button>
              )}
            </div>
            <div>
              <label className="block text-xs text-[var(--text-muted)] mb-1.5">{t('quantity')}</label>
              <input type="number" className="input-base text-right" value={form.quantity}
                onChange={e => set('quantity', e.target.value)} onFocus={e => e.target.select()} placeholder="0" min="0" />
            </div>
          </div>

          {/* 成本單價 + 報價單價 */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-muted)] mb-1.5">{t('costUnitPrice')}</label>
              <input type="number" className="input-base text-right" value={form.costUnitPrice}
                onChange={e => set('costUnitPrice', e.target.value)} onFocus={e => e.target.select()} placeholder="0" min="0" />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-muted)] mb-1.5">{t('quoteUnitPrice')}</label>
              <input type="number" className="input-base text-right" value={form.quoteUnitPrice}
                onChange={e => set('quoteUnitPrice', e.target.value)} onFocus={e => e.target.select()} placeholder="0" min="0" />
            </div>
          </div>

          {/* 即時計算 */}
          <div className="bg-[var(--bg-input)] rounded-xl p-3 space-y-2">
            <div className="flex items-center gap-2 text-xs text-[var(--brand)] font-medium mb-2">
              <Calculator size={13} /> {t('liveCalc')}
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <CalcBox label={t('costSubtotal')} value={`$${fmt(costSub)}`} />
              <CalcBox label={t('quoteSubtotal')} value={`$${fmt(quoteSub)}`} accent />
              <CalcBox label={t('grossMargin')} value={fmtPct(gm)} color={gm < 0 ? '#ef4444' : gm < 15 ? '#f97316' : gm < 25 ? '#eab308' : '#22c55e'} />
            </div>
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)] pt-1">
              <span>{t('grossProfit')}：<span className={`font-mono font-bold ${gp >= 0 ? 'text-green-400' : 'text-red-400'}`}>${fmt(gp)}</span></span>
              <span className="text-[10px]">{t('formula')}</span>
            </div>
          </div>

          {/* 備註 + 顯示客戶 */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-muted)] mb-1.5">{t('noteLabel')}</label>
              <HistoryInput field="note" value={form.note} onChange={v => set('note', v)} placeholder={t('notePlaceholder')} />
            </div>
            <div className="flex flex-col justify-end pb-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.visibleToClient}
                  onChange={e => set('visibleToClient', e.target.checked)} className="accent-[var(--brand)] w-4 h-4" />
                <span className="text-sm text-[var(--text-secondary)]">{t('visibleToClient')}</span>
              </label>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-[var(--border)] flex items-center justify-between sticky bottom-0 bg-[var(--bg-card)]">
          <div className="text-xs text-[var(--text-muted)]">
            {t('shortcutHint')}
          </div>
          <div className="flex gap-2">
            <button className="btn-ghost" onClick={onClose}>{tc('cancel')}</button>
            <button className="btn-primary" onClick={handleSave}>
              <Check size={15} /> {editItem ? t('saveChanges') : t('addItem')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function CalcBox({ label, value, accent, color }: { label: string; value: string; accent?: boolean; color?: string }) {
  return (
    <div className="bg-[var(--bg-card)] rounded-lg p-2">
      <div className="text-[10px] text-[var(--text-muted)]">{label}</div>
      <div className="text-sm font-bold font-mono mt-0.5" style={{ color: color ?? (accent ? 'var(--brand)' : 'var(--text-primary)') }}>
        {value}
      </div>
    </div>
  )
}
