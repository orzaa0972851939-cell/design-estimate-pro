'use client'
import { useState } from 'react'
import { v4 as uuidv4 } from 'uuid'
import { Plus, Trash2, Copy, ChevronDown, ChevronRight, Eye, EyeOff, Pencil, Check, X } from 'lucide-react'
import { WorkItem, CATEGORIES, UNITS } from '@/types'
import { computeWorkItem, fmt, fmtPct } from '@/lib/utils'
import { useT, useI18n } from '@/lib/i18n'
import { TranslatedItem } from '@/lib/translate'

interface Props {
  items: WorkItem[]
  onChange: (items: WorkItem[]) => void
  onOpenModal?: (category?: string) => void
  onEditItem?: (item: WorkItem) => void
  translatedItems?: TranslatedItem[] | null  // 翻譯後的顯示文字
}

export function WorkItemsTable({ items, onChange, onOpenModal, onEditItem, translatedItems }: Props) {
  const t = useT('workItems')
  const tpd = useT('profitDashboard')
  const tc = useT('common')
  const { t: tRaw } = useI18n()

  // 單位翻譯
  const getUnitDisplay = (unit: string) => tRaw('units', unit) || unit
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const [editId, setEditId] = useState<string | null>(null)
  const [editForm, setEditForm] = useState<Partial<WorkItem>>({})
  const [addCategory, setAddCategory] = useState(CATEGORIES[0])

  // 建立翻譯 map（id → translated）
  const translationMap = new Map<string, TranslatedItem>()
  if (translatedItems) {
    translatedItems.forEach(ti => translationMap.set(ti.id, ti))
  }

  // 取得顯示用文字（優先翻譯，沒有就用原始）
  const displayText = (item: WorkItem, field: 'category' | 'itemName' | 'spec' | 'note') => {
    const translated = translationMap.get(item.id)
    return translated ? translated[field] || item[field] : item[field]
  }

  // 翻譯後的分類名稱（用第一個屬於該分類的 item 取得）
  const getCatDisplay = (cat: string, rows: WorkItem[]) => {
    if (!translatedItems || rows.length === 0) return cat
    const translated = translationMap.get(rows[0].id)
    return translated?.category || cat
  }

  // 照新增順序取得分類（不用 CATEGORIES 固定順序）
  const orderedCats = Array.from(new Set(items.map(i => i.category)))
  const grouped = orderedCats.map(cat => ({
    cat,
    rows: items.filter(i => i.category === cat)
  }))

  // 每個分類內部編號：找出該 item 在同分類中的順序
  const getCatIndex = (item: WorkItem) => {
    const samecat = items.filter(i => i.category === item.category)
    return samecat.findIndex(i => i.id === item.id) + 1
  }

  const toggleCollapse = (cat: string) => {
    setCollapsed(prev => {
      const n = new Set(prev)
      n.has(cat) ? n.delete(cat) : n.add(cat)
      return n
    })
  }

  const addItem = () => {
    const base: Omit<WorkItem, 'costSubtotal' | 'quoteSubtotal' | 'grossProfit' | 'grossMargin'> = {
      id: uuidv4(),
      category: addCategory,
      itemName: '',
      spec: '',
      unit: '式',
      quantity: 1,
      costUnitPrice: 0,
      quoteUnitPrice: 0,
      note: '',
      visibleToClient: true,
    }
    const item = computeWorkItem(base)
    const newItems = [...items, item]
    onChange(newItems)
    setEditId(item.id)
    setEditForm({ ...item })
  }

  const deleteItem = (id: string) => {
    onChange(items.filter(i => i.id !== id))
    if (editId === id) { setEditId(null); setEditForm({}) }
  }

  const copyItem = (item: WorkItem) => {
    const newItem = computeWorkItem({ ...item, id: uuidv4() })
    const idx = items.findIndex(i => i.id === item.id)
    const next = [...items]
    next.splice(idx + 1, 0, newItem)
    onChange(next)
  }

  const startEdit = (item: WorkItem) => {
    setEditId(item.id)
    setEditForm({ ...item })
  }

  // 即時儲存：每次 editForm 改變就立刻更新 items（不用按確認）
  const updateField = (k: keyof WorkItem, raw: string) => {
    const val = ['quantity', 'costUnitPrice', 'quoteUnitPrice'].includes(k) ? Number(raw) : raw
    const newForm = { ...editForm, [k]: val }
    setEditForm(newForm)
    // 即時反饋到 items
    const updated = computeWorkItem(newForm as WorkItem)
    onChange(items.map(i => i.id === editId ? updated : i))
  }

  const saveEdit = () => {
    if (!editId) return
    const updated = computeWorkItem({ ...editForm } as WorkItem)
    onChange(items.map(i => i.id === editId ? updated : i))
    setEditId(null)
    setEditForm({})
  }

  const cancelEdit = () => { setEditId(null); setEditForm({}) }

  const toggleVisible = (id: string) => {
    onChange(items.map(i => i.id === id ? { ...i, visibleToClient: !i.visibleToClient } : i))
  }

  // 即時計算編輯中的小計
  const liveQty = Number(editForm.quantity ?? 0)
  const liveCost = Number(editForm.costUnitPrice ?? 0)
  const liveQuote = Number(editForm.quoteUnitPrice ?? 0)
  const liveCostSub = liveQty * liveCost
  const liveQuoteSub = liveQty * liveQuote
  const liveGrossProfit = liveQuoteSub - liveCostSub
  const liveGrossMargin = liveQuoteSub === 0 ? 0 : (liveGrossProfit / liveQuoteSub) * 100

  // 全部合計
  const totalCost = items.reduce((s, i) => s + i.costSubtotal, 0)
  const totalQuote = items.reduce((s, i) => s + i.quoteSubtotal, 0)
  const totalGP = totalQuote - totalCost
  const totalGM = totalQuote === 0 ? 0 : (totalGP / totalQuote) * 100

  return (
    <div className="space-y-4">

      {/* ── 即時計算浮動提示列 ── */}
      {editId && (
        <div className="sticky top-2 z-30 card border-[var(--brand)] bg-[#0d1f2d] p-3 flex flex-wrap gap-4 items-center text-sm shadow-lg fade-in">
          <span className="text-[var(--brand)] font-semibold">📊 {t('liveCalc')}</span>
          <span className="text-[var(--text-muted)]">{t('quantity')} <span className="text-white font-mono">{liveQty}</span></span>
          <span className="text-[var(--text-muted)]">{t('costUnitPrice')} <span className="text-white font-mono">{fmt(liveCost)}</span></span>
          <span className="text-[var(--text-muted)]">{t('quoteUnitPrice')} <span className="text-white font-mono">{fmt(liveQuote)}</span></span>
          <span className="text-[var(--text-muted)]">{t('costSubtotal')} <span className="text-white font-mono">{fmt(liveCostSub)}</span></span>
          <span className="text-[var(--text-muted)]">{t('quoteSubtotal')} <span className="font-mono text-[var(--brand)]">{fmt(liveQuoteSub)}</span></span>
          <span className="text-[var(--text-muted)]">{t('grossProfit')} <span className={`font-mono ${liveGrossProfit >= 0 ? 'text-green-400' : 'text-red-400'}`}>{fmt(liveGrossProfit)}</span></span>
          <span className="font-bold">{t('grossMargin')} <span className={`font-mono text-lg ${liveGrossMargin < 15 ? 'text-red-400' : liveGrossMargin < 25 ? 'text-yellow-400' : 'text-teal-400'}`}>{fmtPct(liveGrossMargin)}</span></span>
          <span className="ml-auto text-xs text-[var(--text-muted)]">{t('formula')}</span>
        </div>
      )}

      {/* ── 新增列 ── */}
      <div className="flex gap-2 items-center flex-wrap">
        <button className="btn-primary" onClick={() => onOpenModal ? onOpenModal(undefined) : addItem()}>
          <Plus size={15} /> {t('addItem')}
        </button>
        <span className="text-sm text-[var(--text-muted)]">{t('totalItems').replace('{count}', String(items.length))}</span>
        <span className="text-sm text-[var(--text-muted)]">｜ {t('totalQuote')} <strong className="text-[var(--brand)] font-mono">${fmt(totalQuote)}</strong></span>
        <span className="text-sm text-[var(--text-muted)]">｜ {t('overallGrossMargin')} <strong className={`font-mono ${totalGM < 15 ? 'text-red-400' : 'text-teal-400'}`}>{fmtPct(totalGM)}</strong></span>
      </div>

      {/* ── 表格 ── */}
      <div className="table-scroll rounded-xl border border-[var(--border)] overflow-hidden">
        <table className="data-table min-w-[1120px]">
          <thead>
            <tr>
              <th style={{width:36}}>{t('visible')}</th>
              <th style={{width:36}}>{t('itemNo')}</th>
              <th>{t('itemName')}</th>
              <th>{t('spec')}</th>
              <th style={{width:72}}>{t('unit')}</th>
              <th className="text-right" style={{width:72}}>{t('quantity')}</th>
              <th className="text-right" style={{width:92}}>{t('costUnitPrice')}</th>
              <th className="text-right" style={{width:92}}>{t('quoteUnitPrice')}</th>
              <th className="text-right" style={{width:100}}>{t('costSubtotal')}</th>
              <th className="text-right" style={{width:100}}>{t('quoteSubtotal')}</th>
              <th className="text-right" style={{width:72}}>{t('grossMargin')}</th>
              <th>{t('note')}</th>
              <th style={{width:84}}>{t('actions')}</th>
            </tr>
          </thead>
          <tbody>
            {grouped.length === 0 && (
              <tr>
                <td colSpan={13} className="text-center py-12 text-[var(--text-muted)]">
                  {t('noItems')}
                </td>
              </tr>
            )}

            {grouped.map(({ cat, rows }) => {
              const catCost = rows.reduce((s, r) => s + r.costSubtotal, 0)
              const catQuote = rows.reduce((s, r) => s + r.quoteSubtotal, 0)
              const catGP = catQuote - catCost
              const catGM = catQuote === 0 ? 0 : (catGP / catQuote) * 100
              const isCollapsed = collapsed.has(cat)

              return [
                // ── 分類標題列 ──
                <tr key={`cat-${cat}`}
                  className="bg-[#0f1a26] cursor-pointer select-none"
                  onClick={() => toggleCollapse(cat)}
                >
                  <td colSpan={8} className="py-2 px-3">
                    <div className="flex items-center gap-2 text-[var(--brand)] font-semibold text-sm">
                      {isCollapsed ? <ChevronRight size={14}/> : <ChevronDown size={14}/>}
                      {getCatDisplay(cat, rows)}
                      <span className="text-[var(--text-muted)] font-normal text-xs">({rows.length} {t('itemCount')})</span>
                      <button
                        onClick={e => {
                          e.stopPropagation()
                          if (onOpenModal) onOpenModal(cat)
                        }}
                        className="ml-1 flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-[var(--brand-glow)] text-[var(--brand)] text-xs hover:bg-[rgba(20,184,166,0.25)] transition-colors"
                        title={`${t('addItem')} — ${getCatDisplay(cat, rows)}`}
                      >
                        <Plus size={11} /> {t('addItem').split(' ')[0]}
                      </button>
                    </div>
                  </td>
                  <td className="num text-xs text-[var(--text-muted)]">{fmt(catCost)}</td>
                  <td className="num text-xs text-[var(--brand)]">{fmt(catQuote)}</td>
                  <td className={`num text-xs font-bold ${catGM < 15 ? 'text-red-400' : 'text-teal-400'}`}>{fmtPct(catGM)}</td>
                  <td colSpan={2}/>
                </tr>,

                // ── 細項列 ──
                ...(!isCollapsed ? rows.map(item => {
                  const idx = getCatIndex(item)
                  const isEditing = editId === item.id

                  if (isEditing) {
                    return (
                      <tr key={item.id} className="bg-[#152030]">
                        <td>
                          <input type="checkbox"
                            checked={editForm.visibleToClient ?? true}
                            onChange={e => updateField('visibleToClient', e.target.checked ? 'true' : 'false')}
                            className="accent-[var(--brand)]"
                          />
                        </td>
                        <td className="text-center text-xs text-[var(--text-muted)] font-mono">{idx}</td>
                        <td><input className="input-base text-xs py-1 min-w-[120px]" value={editForm.itemName ?? ''} onChange={e => updateField('itemName', e.target.value)} placeholder="項目名稱" autoFocus /></td>
                        <td><input className="input-base text-xs py-1 min-w-[90px]" value={editForm.spec ?? ''} onChange={e => updateField('spec', e.target.value)} placeholder="規格" /></td>
                        <td>
                          <select className="input-base text-xs py-1" value={editForm.unit ?? '式'} onChange={e => updateField('unit', e.target.value)}>
                            {UNITS.map(u => <option key={u}>{u}</option>)}
                          </select>
                        </td>
                        <td><input type="number" className="input-base text-xs py-1 text-right" value={editForm.quantity || ''} onChange={e => updateField('quantity', e.target.value)} onFocus={e => e.target.select()} placeholder="0" min="0" /></td>
                        <td><input type="number" className="input-base text-xs py-1 text-right" value={editForm.costUnitPrice || ''} onChange={e => updateField('costUnitPrice', e.target.value)} onFocus={e => e.target.select()} placeholder="0" min="0" /></td>
                        <td><input type="number" className="input-base text-xs py-1 text-right" value={editForm.quoteUnitPrice || ''} onChange={e => updateField('quoteUnitPrice', e.target.value)} onFocus={e => e.target.select()} placeholder="0" min="0" /></td>
                        {/* 即時顯示小計 */}
                        <td className="num text-xs text-[var(--text-muted)] font-mono">{fmt(liveCostSub)}</td>
                        <td className="num text-xs text-[var(--brand)] font-mono font-bold">{fmt(liveQuoteSub)}</td>
                        <td className={`num text-xs font-mono font-bold ${liveGrossMargin < 15 ? 'text-red-400' : 'text-teal-400'}`}>
                          {fmtPct(liveGrossMargin)}
                        </td>
                        <td><input className="input-base text-xs py-1" value={editForm.note ?? ''} onChange={e => updateField('note', e.target.value)} placeholder="備註" /></td>
                        <td>
                          <div className="flex gap-1">
                            <button onClick={saveEdit} className="p-1.5 rounded text-green-400 hover:bg-green-400/10" title="確認"><Check size={13}/></button>
                            <button onClick={cancelEdit} className="p-1.5 rounded text-[var(--text-muted)] hover:bg-white/5" title={tc('cancel')}><X size={13}/></button>
                          </div>
                        </td>
                      </tr>
                    )
                  }

                  return (
                    <tr key={item.id} className={`${!item.visibleToClient ? 'opacity-40' : ''}`}>
                      <td>
                        <button onClick={() => toggleVisible(item.id)} className="text-[var(--text-muted)] hover:text-[var(--brand)]">
                          {item.visibleToClient ? <Eye size={13}/> : <EyeOff size={13}/>}
                        </button>
                      </td>
                      <td className="text-center text-xs text-[var(--text-muted)] font-mono">{idx}</td>
                      <td className="text-[var(--text-primary)] font-medium">
                        {displayText(item, 'itemName') || <span className="text-[var(--text-muted)] italic text-xs">—</span>}
                      </td>
                      <td className="text-xs text-[var(--text-muted)]">{displayText(item, 'spec')}</td>
                      <td className="text-xs">{getUnitDisplay(item.unit)}</td>
                      <td className="num">{fmt(item.quantity)}</td>
                      <td className="num">{fmt(item.costUnitPrice)}</td>
                      <td className="num">{fmt(item.quoteUnitPrice)}</td>
                      <td className="num text-[var(--text-muted)]">{fmt(item.costSubtotal)}</td>
                      <td className="num font-bold">{fmt(item.quoteSubtotal)}</td>
                      <td className={`num font-mono text-sm font-bold ${item.grossMargin < 15 ? 'text-red-400' : 'text-teal-400'}`}>
                        {fmtPct(item.grossMargin)}
                      </td>
                      <td className="text-xs text-[var(--text-muted)] max-w-[90px] truncate">{displayText(item, 'note')}</td>
                      <td>
                        <div className="flex gap-1">
                            <button onClick={() => onEditItem ? onEditItem(item) : startEdit(item)} className="p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--brand)] hover:bg-[var(--brand-glow)]" title={tc('edit')}><Pencil size={12}/></button>
                          <button onClick={() => copyItem(item)} className="p-1.5 rounded text-[var(--text-muted)] hover:text-blue-400 hover:bg-blue-400/10" title={tc('copy')}><Copy size={12}/></button>
                          <button onClick={() => deleteItem(item.id)} className="p-1.5 rounded text-[var(--text-muted)] hover:text-red-400 hover:bg-red-400/10" title={tc('delete')}><Trash2 size={12}/></button>
                        </div>
                      </td>
                    </tr>
                  )
                }) : []),

                // ── 分類小計列 ──
                ...(!isCollapsed && rows.length > 0 ? [
                  <tr key={`sub-${cat}`} className="bg-[#0a1a28]">
                    <td colSpan={8} className="py-2 px-3">
                      <div className="flex items-center gap-3 text-xs text-[var(--text-muted)]">
                        <span className="text-[var(--brand)] font-semibold">【{getCatDisplay(cat, rows)} {t('subtotal')}】</span>
                        <span>{t('costSubtotal')} = <span className="font-mono text-[var(--text-primary)]">{fmt(catCost)}</span></span>
                        <span>｜ {t('quoteSubtotal')} = <span className="font-mono text-[var(--brand)]">{fmt(catQuote)}</span></span>
                        <span>｜ {t('grossProfit')} = <span className={`font-mono font-bold ${catGP >= 0 ? 'text-green-400' : 'text-red-400'}`}>{fmt(catGP)}</span></span>
                      </div>
                    </td>
                    <td className="num text-sm text-[var(--text-muted)] font-mono font-bold">{fmt(catCost)}</td>
                    <td className="num text-sm text-[var(--brand)] font-mono font-bold">{fmt(catQuote)}</td>
                    <td className={`num text-sm font-mono font-bold ${catGM < 15 ? 'text-red-400' : catGM < 25 ? 'text-yellow-400' : 'text-teal-400'}`}>
                      {fmtPct(catGM)}
                    </td>
                    <td colSpan={2}/>
                  </tr>
                ] : []),
              ]
            })}
          </tbody>

          {/* ── 總合計列 ── */}
          {items.length > 0 && (
            <tfoot>
              <tr className="bg-[#071420]">
                <td colSpan={8} className="py-3 px-3">
                  <div className="flex items-center gap-3 text-xs text-[var(--text-muted)]">
                    <span className="text-white font-bold text-sm">{t('total')}</span>
                    <span>{items.length} {t('itemCount')}</span>
                    <span>｜ {t('grossProfit')} = <span className={`font-mono font-bold ${totalGP >= 0 ? 'text-green-400' : 'text-red-400'}`}>{fmt(totalGP)}</span></span>
                    <span>｜ {t('formula2')}</span>
                  </div>
                </td>
                <td className="num text-sm font-bold text-[var(--text-muted)] font-mono">{fmt(totalCost)}</td>
                <td className="num text-sm font-bold text-[var(--brand)] font-mono">{fmt(totalQuote)}</td>
                <td className={`num text-base font-bold font-mono ${totalGM < 15 ? 'text-red-400' : 'text-teal-400'}`}>{fmtPct(totalGM)}</td>
                <td colSpan={2}/>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  )
}
