'use client'
import { useState, useEffect, useCallback, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Pencil, FileText, ArrowLeft, MapPin, Maximize2, Calendar, BarChart2, ClipboardList, Settings, TrendingUp, Download } from 'lucide-react'
import { getProject, upsertProject, computeProjectSummary, fmt, fmtPct } from '@/lib/utils'
import { exportCostReportPDF, exportClientQuotePDF } from '@/lib/export'
import { Project, WorkItem, TaxSettings } from '@/types'
import { WorkItemsTable } from '@/components/items/WorkItemsTable'
import { TaxPanel } from '@/components/items/TaxPanel'
import { ProfitDashboard } from '@/components/dashboard/ProfitDashboard'
import { TemplatePanel } from '@/components/items/TemplatePanel'
import { StatusBadge } from '@/components/ui/Badge'
import { SummaryTable } from '@/components/items/SummaryTable'
import { PingAnalysis } from '@/components/dashboard/PingAnalysis'
import { AddItemModal } from '@/components/items/AddItemModal'
import { useT, useI18n } from '@/lib/i18n'
import { useTranslation } from '@/lib/translationContext'
import { TranslatedItem } from '@/lib/translate'

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const t = useT('projectDetail')
  const tc = useT('common')
  const tpd = useT('profitDashboard')
  const ttax = useT('tax')
  const { t: tRaw } = useI18n()

  // 把所有 format 翻譯傳給報表匯出用
  const exportMessages = {
    currency: tRaw('format', 'currency'),
    areaUnit: tRaw('format', 'areaUnit'),
    dateLocale: tRaw('format', 'dateLocale'),
    printTitle: tRaw('format', 'printTitle'),
    printCostTitle: tRaw('format', 'printCostTitle'),
    printValidDays: tRaw('format', 'printValidDays'),
    printConfidential: tRaw('format', 'printConfidential'),
    printGeneratedBy: tRaw('format', 'printGeneratedBy'),
    printSignClient: tRaw('format', 'printSignClient'),
    printSignDesigner: tRaw('format', 'printSignDesigner'),
    printSignPrepared: tRaw('format', 'printSignPrepared'),
    printSignReviewed: tRaw('format', 'printSignReviewed'),
    printSignApproved: tRaw('format', 'printSignApproved'),
    printNotes: tRaw('format', 'printNotes'),
    printNote1: tRaw('format', 'printNote1'),
    printNote2: tRaw('format', 'printNote2'),
    printNote3: tRaw('format', 'printNote3'),
    printNote4: tRaw('format', 'printNote4'),
    printDate: tRaw('format', 'printDate'),
    printQuoteDate: tRaw('format', 'printQuoteDate'),
    printCostReport: tRaw('format', 'printCostReport'),
    printDoNotShare: tRaw('format', 'printDoNotShare'),
    // 表單欄位標籤也傳過去
    projectName: tRaw('projectForm', 'projectName').replace(' *', ''),
    clientName: tRaw('projectForm', 'clientName'),
    address: tRaw('projectForm', 'address'),
    areaPing: tRaw('projectForm', 'areaPing'),
    itemName: tRaw('workItems', 'itemName'),
    spec: tRaw('workItems', 'spec'),
    unit: tRaw('workItems', 'unit'),
    quantity: tRaw('workItems', 'quantity'),
    costUnitPrice: tRaw('workItems', 'costUnitPrice'),
    quoteUnitPrice: tRaw('workItems', 'quoteUnitPrice'),
    quoteSubtotal: tRaw('workItems', 'quoteSubtotal'),
    taxRate: tRaw('tax', 'taxRate'),
    taxAmount: tRaw('profitDashboard', 'taxAmount'),
    totalWithTax: tRaw('profitDashboard', 'totalWithTax'),
    totalWithoutTax: tRaw('profitDashboard', 'totalWithTax'),
    discount: tRaw('tax', 'discount'),
    managementFee: tRaw('tax', 'managementFee'),
  }

  const [project, setProject] = useState<Project | null>(null)
  const [saved, setSaved] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editItem, setEditItem] = useState<WorkItem | null>(null)
  const [modalDefaultCategory, setModalDefaultCategory] = useState<string | undefined>(undefined)
  const [translatedItems, setTranslatedItems] = useState<TranslatedItem[] | null>(null)

  const { locale } = useI18n()
  const { translateItems, invalidate } = useTranslation()
  // ③ 修正：用 ref 儲存 translateItems，避免 useEffect 重複觸發
  const translateRef = useRef(translateItems)
  translateRef.current = translateItems

  useEffect(() => {
    const p = getProject(id)
    if (!p) { router.push('/projects'); return }
    setProject(p)
  }, [id, router])

  const [translating, setTranslating] = useState(false)

  // 語言切換時，自動翻譯工程細項
  useEffect(() => {
    if (!project || locale === 'zh-TW') {
      setTranslatedItems(null)
      return
    }
    setTranslating(true)
    translateRef.current(id, project.workItems, locale)
      .then(result => { setTranslatedItems(result); setTranslating(false) })
      .catch(() => setTranslating(false))
  }, [locale, project, id]) // ③ 修正：移除 translateItems 依賴

  const save = useCallback((p: Project) => {
    const updated = { ...p, updatedAt: new Date().toISOString() }
    upsertProject(updated)
    setProject(updated)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }, [])

  const updateItems = (items: WorkItem[]) => {
    if (!project) return
    save({ ...project, workItems: items })
    // 資料更新後清除翻譯快取，下次語言切換會重新翻譯
    invalidate(id)
    setTranslatedItems(null)
  }

  const updateTax = (taxSettings: TaxSettings) => {
    if (!project) return
    save({ ...project, taxSettings })
  }

  const importTemplate = (items: WorkItem[]) => {
    if (!project) return
    save({ ...project, workItems: [...project.workItems, ...items] })
  }

  const handleModalSave = (item: WorkItem) => {
    if (!project) return
    if (editItem) {
      save({ ...project, workItems: project.workItems.map(i => i.id === item.id ? item : i) })
    } else {
      save({ ...project, workItems: [...project.workItems, item] })
    }
    setEditItem(null)
  }

  const handleEditItem = (item: WorkItem) => {
    setEditItem(item)
    setModalDefaultCategory(item.category)
    setModalOpen(true)
  }

  const handleOpenModal = (category?: string) => {
    setEditItem(null)
    setModalDefaultCategory(category)
    setModalOpen(true)
  }

  if (!project) return (
    <div className="flex items-center justify-center h-64 text-[var(--text-muted)]">{tc('loading')}</div>
  )

  const summary = computeProjectSummary(project.workItems, project.taxSettings)

  return (
    <div className="space-y-6 fade-in pb-12">

      {/* 頁首 */}
      <div className="flex items-start gap-4 pt-8 lg:pt-0">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <Link href="/projects" className="text-[var(--text-muted)] hover:text-[var(--brand)] transition-colors">
              <ArrowLeft size={18} />
            </Link>
            <StatusBadge status={project.status} />
            {saved && (
              <span className="text-xs text-[var(--brand)] bg-[var(--brand-glow)] px-2 py-0.5 rounded-full animate-pulse">
                {tc('autoSaved')}
              </span>
            )}
          </div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] truncate">{project.projectName}</h1>
          <div className="flex flex-wrap gap-3 mt-2 text-sm text-[var(--text-muted)]">
            {project.clientName && <span>👤 {project.clientName}</span>}
            {project.address && <span className="flex items-center gap-1"><MapPin size={13}/>{project.address}</span>}
            {project.areaPing > 0 && <span className="flex items-center gap-1"><Maximize2 size={13}/>{project.areaPing} {tRaw('format','areaUnit')}</span>}
            <span className="flex items-center gap-1"><Calendar size={13}/>{new Date(project.createdAt).toLocaleDateString()}</span>
          </div>
          {project.note && <p className="mt-2 text-sm text-[var(--text-muted)] bg-[var(--bg-input)] px-3 py-2 rounded-lg">{project.note}</p>}
        </div>
        <Link href={`/projects/${project.projectId}/edit`} className="btn-ghost text-sm shrink-0">
          <Pencil size={14}/> {t('editInfo')}
        </Link>
      </div>

      {/* 快速總覽 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <MiniStat label={t('quoteBeforeTax')} value={`$${fmt(summary.quoteSubtotal)}`} sub={`${t('totalWithTax')} $${fmt(summary.totalWithTax)}`} />
        <MiniStat label={t('costSubtotal')} value={`$${fmt(summary.costSubtotal)}`} sub={`${fmtPct(summary.costRatio)}`} />
        <MiniStat label={tpd('grossMargin')} value={fmtPct(summary.grossMargin)} sub={`${tpd('grossProfit')} $${fmt(summary.grossProfit)}`} accent={summary.grossMargin >= 15} danger={summary.grossMargin < 15} />
        <MiniStat label={tpd('netMargin')} value={fmtPct(summary.netMargin)} sub={`${tpd('netProfit')} $${fmt(summary.netProfit)}`} accent={summary.netProfit >= 0} danger={summary.netProfit < 0} />
      </div>

      {/* 區塊 1：損益儀表板 */}
      <SectionTitle icon={<BarChart2 size={18}/>} num="1" title={t('section1')} />
      <ProfitDashboard summary={summary} />
      {project.areaPing > 0 && <PingAnalysis areaPing={project.areaPing} summary={summary} />}

      {/* 區塊 2：工程總表 */}
      <SectionTitle icon={<ClipboardList size={18}/>} num="2" title={t('section2')} />
      <SummaryTable project={project} summary={summary} translatedItems={translatedItems} />

      {/* 區塊 3：工程報價明細表 */}
      <SectionTitle icon={<ClipboardList size={18}/>} num="3" title={t('section3')} />
      <TemplatePanel onImport={importTemplate} />
      {/* ⑥ 翻譯中顯示 loading 提示 */}
      {translating && (
        <div className="flex items-center gap-2 px-4 py-2.5 bg-[var(--brand-glow)] border border-[rgba(20,184,166,0.2)] rounded-lg text-sm text-[var(--brand)] fade-in">
          <span className="animate-spin inline-block">⟳</span>
          {locale === 'ja' ? '翻訳中...' : locale === 'en' ? 'Translating...' : locale === 'zh-CN' ? '翻译中...' : '翻譯中...'}
        </div>
      )}
      <WorkItemsTable
        items={project.workItems}
        onChange={updateItems}
        onOpenModal={handleOpenModal}
        onEditItem={handleEditItem}
        translatedItems={translatedItems}
      />

      <AddItemModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditItem(null); setModalDefaultCategory(undefined) }}
        onSave={handleModalSave}
        editItem={editItem}
        defaultCategory={modalDefaultCategory}
      />

      {/* 區塊 4：稅金與費用設定 */}
      <SectionTitle icon={<Settings size={18}/>} num="4" title={t('section4')} />
      <TaxPanel settings={project.taxSettings} onChange={updateTax} />

      {/* 區塊 5：利潤分析摘要 */}
      <SectionTitle icon={<TrendingUp size={18}/>} num="5" title={t('section5')} />
      <div className="card p-5">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <SummaryRow label={tpd('quoteSubtotal')} value={`$${fmt(summary.quoteSubtotal)}`} />
          <SummaryRow label={ttax('discount')} value={`－$${fmt(project.taxSettings.discountAmount)}`} />
          <SummaryRow label={ttax('managementFee')} value={`＋$${fmt(project.taxSettings.managementFee)}`} />
          <SummaryRow label={tpd('quoteSubtotal')} value={`$${fmt(summary.discountedAmount)}`} />
          <SummaryRow label={`${ttax('taxRate')} (${(project.taxSettings.taxRate*100).toFixed(0)}%)`} value={`$${fmt(summary.taxAmount)}`} />
          <SummaryRow label={tpd('totalWithTax')} value={`$${fmt(summary.totalWithTax)}`} bold />
          <SummaryRow label={tpd('costSubtotal')} value={`－$${fmt(summary.costSubtotal)}`} />
          <SummaryRow label={tpd('otherExpense')} value={`－$${fmt(summary.otherExpense)}`} />
          <SummaryRow label={tpd('grossProfit')} value={`$${fmt(summary.grossProfit)}`} />
          <SummaryRow label={tpd('grossMargin')} value={fmtPct(summary.grossMargin)} accent={summary.grossMargin >= 15} />
          <SummaryRow label={tpd('netProfit')} value={`$${fmt(summary.netProfit)}`} bold accent={summary.netProfit >= 0} />
          <SummaryRow label={tpd('netMargin')} value={fmtPct(summary.netMargin)} bold accent={summary.netMargin >= 0} />
        </div>
      </div>

      {/* 區塊 6：匯出報表 */}
      <SectionTitle icon={<Download size={18}/>} num="6" title={t('section6')} />
      <div className="card p-5">
        <div className="grid md:grid-cols-2 gap-4">
          <div className="bg-[var(--bg-input)] rounded-xl p-5 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-teal-500/20 flex items-center justify-center">
                <BarChart2 size={16} className="text-teal-400" />
              </div>
              <div>
                <div className="text-sm font-bold text-[var(--text-primary)]">{t('costReport')}</div>
                <div className="text-xs text-[var(--text-muted)]">{t('costReportDesc')}</div>
              </div>
            </div>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">{t('costReportNote')}</p>
            <button className="btn-primary w-full justify-center" onClick={() => exportCostReportPDF(project, summary, exportMessages)}>
              <Download size={14}/> {t('printCostReport')}
            </button>
          </div>

          <div className="bg-[var(--bg-input)] rounded-xl p-5 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center">
                <FileText size={16} className="text-blue-400" />
              </div>
              <div>
                <div className="text-sm font-bold text-[var(--text-primary)]">{t('clientQuote')}</div>
                <div className="text-xs text-[var(--text-muted)]">{t('clientQuoteDesc')}</div>
              </div>
            </div>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">{t('clientQuoteNote')}</p>
            <button className="btn-ghost w-full justify-center" onClick={() => exportClientQuotePDF(project, exportMessages)}>
              <FileText size={14}/> {t('printClientQuote')}
            </button>
          </div>
        </div>
      </div>

    </div>
  )
}

function SectionTitle({ icon, num, title }: { icon: React.ReactNode; num: string; title: string }) {
  return (
    <div className="flex items-center gap-3 mt-2">
      <div className="w-7 h-7 rounded-lg bg-[var(--brand-glow)] border border-[rgba(20,184,166,0.3)] flex items-center justify-center text-[var(--brand)] text-xs font-bold shrink-0">
        {num}
      </div>
      <div className="flex items-center gap-2 text-[var(--text-primary)] font-bold text-lg">
        <span className="text-[var(--brand)]">{icon}</span>
        {title}
      </div>
      <div className="flex-1 h-px bg-[var(--border)]" />
    </div>
  )
}

function MiniStat({ label, value, sub, accent, danger }: { label: string; value: string; sub?: string; accent?: boolean; danger?: boolean }) {
  const color = danger ? '#ef4444' : accent ? 'var(--brand)' : 'var(--text-primary)'
  return (
    <div className="card stat-card p-4">
      <div className="text-xs text-[var(--text-muted)]">{label}</div>
      <div className="text-base font-bold font-mono mt-1 truncate" style={{ color }}>{value}</div>
      {sub && <div className="text-[10px] text-[var(--text-muted)] mt-0.5">{sub}</div>}
    </div>
  )
}

function SummaryRow({ label, value, bold, accent }: { label: string; value: string; bold?: boolean; accent?: boolean }) {
  return (
    <div className="flex flex-col gap-0.5 p-3 rounded-lg bg-[var(--bg-input)]">
      <div className="text-[10px] text-[var(--text-muted)]">{label}</div>
      <div className={`font-mono text-sm ${bold ? 'font-bold' : ''}`} style={{ color: accent ? 'var(--brand)' : 'var(--text-primary)' }}>
        {value}
      </div>
    </div>
  )
}
