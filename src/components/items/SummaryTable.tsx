'use client'
import { Printer, Download } from 'lucide-react'
import { Project, ProjectSummary } from '@/types'
import { fmt, fmtPct } from '@/lib/utils'
import { useT, useI18n } from '@/lib/i18n'
import { TranslatedItem } from '@/lib/translate'

interface Props {
  project: Project
  summary: ProjectSummary
  translatedItems?: TranslatedItem[] | null
}

export function SummaryTable({ project, summary, translatedItems }: Props) {
  const t = useT('summaryTable')
  const tpd = useT('profitDashboard')
  const tf = useT('format')
  const { t: tRaw } = useI18n()
  const currency = tf('currency')
  const dateLocale = tf('dateLocale')

  // 建立翻譯 map
  const translationMap = new Map<string, TranslatedItem>()
  if (translatedItems) {
    translatedItems.forEach(ti => translationMap.set(ti.id, ti))
  }

  // 取得分類的翻譯名稱（用該分類第一個 item 取得）
  const getCatDisplay = (cat: string, rows: typeof project.workItems) => {
    if (!translatedItems || rows.length === 0) return cat
    return translationMap.get(rows[0].id)?.category || cat
  }

  // 取得 item 欄位的翻譯
  const getItemDisplay = (item: typeof project.workItems[0], field: 'itemName' | 'spec' | 'note') => {
    if (!translatedItems) return item[field]
    return translationMap.get(item.id)?.[field] || item[field]
  }

  // 照新增順序取得分類
  const orderedCats = Array.from(new Set(project.workItems.map(i => i.category)))
  const grouped = orderedCats.map(cat => {
      const rows = project.workItems.filter(i => i.category === cat)
      const costSubtotal = rows.reduce((s, r) => s + r.costSubtotal, 0)
      const quoteSubtotal = rows.reduce((s, r) => s + r.quoteSubtotal, 0)
      const grossProfit = quoteSubtotal - costSubtotal
      const grossMargin = quoteSubtotal === 0 ? 0 : (grossProfit / quoteSubtotal) * 100
      const itemCount = rows.length
      return { cat, rows, costSubtotal, quoteSubtotal, grossProfit, grossMargin, itemCount }
    })

  const handlePrint = () => {
    // 把翻譯後的分類名稱注入 grouped
    const groupedWithTranslation = grouped.map(g => ({
      ...g,
      catDisplay: getCatDisplay(g.cat, g.rows),
      rows: g.rows.map(item => ({
        ...item,
        itemName: getItemDisplay(item, 'itemName'),
        spec: getItemDisplay(item, 'spec'),
        note: getItemDisplay(item, 'note'),
      }))
    }))
    const html = buildPrintHTML(project, groupedWithTranslation, summary, {
      currency, dateLocale,
      printDate: tf('printDate'),
      printSummaryTitle: t('title'),
      printDetailTitle: tRaw('workItems', 'itemName'),
      category: t('category'), items: t('itemCount'),
      costSub: t('costSubtotal'), quoteSub: t('quoteSubtotal'),
      profit: t('grossProfit'), gm: t('grossMargin'),
      share: t('shareOfTotal'), total: t('total'),
      itemNo: tRaw('workItems', 'itemNo'), itemName: tRaw('workItems', 'itemName'),
      spec: tRaw('workItems', 'spec'), unit: tRaw('workItems', 'unit'),
      qty: tRaw('workItems', 'quantity'), costUnit: tRaw('workItems', 'costUnitPrice'),
      quoteUnit: tRaw('workItems', 'quoteUnitPrice'),
      totalWithTax: tpd('totalWithTax'), taxAmount: tpd('taxAmount'),
      netProfit: tpd('netProfit'), netMargin: tpd('netMargin'),
      prepared: tRaw('format', 'printSignPrepared'),
      reviewed: tRaw('format', 'printSignReviewed'),
      approved: tRaw('format', 'printSignApproved'),
      generatedBy: tRaw('format', 'printGeneratedBy'),
      confidential: tRaw('format', 'printConfidential'),
    }, groupedWithTranslation)
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    window.open(url, '_blank')
  }

  const handleExcel = () => {
    // 帶入翻譯後的分類名稱和細項內容
    const detailGrouped = orderedCats.map(cat => {
      const rows = project.workItems.filter(i => i.category === cat)
      return {
        cat: getCatDisplay(cat, rows),
        rows: rows.map(item => ({
          ...item,
          itemName: getItemDisplay(item, 'itemName'),
          spec: getItemDisplay(item, 'spec'),
          note: getItemDisplay(item, 'note'),
        }))
      }
    })

    const date = new Date().toLocaleDateString(dateLocale)
    const excelSummarySheet = tf('excelSummarySheet')
    const excelDetailSheet = tf('excelDetailSheet')

    const html = `
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="UTF-8">
<!--[if gte mso 9]>
<xml><x:ExcelWorkbook><x:ExcelWorksheets>
  <x:ExcelWorksheet><x:Name>${excelSummarySheet}</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet>
  <x:ExcelWorksheet><x:Name>${excelDetailSheet}</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet>
</x:ExcelWorksheets></x:ExcelWorkbook></xml>
<![endif]-->
<style>
  body { font-family: 微軟正黑體, sans-serif; font-size: 11pt; }
  table { border-collapse: collapse; width: 100%; }
  td, th { border: 1px solid #e2e8f0; padding: 6px 10px; font-size: 11pt; }
  .title { font-size: 16pt; font-weight: bold; border: none; background: none; }
  .meta { font-size: 10pt; color: #64748b; border: none; background: none; }
  .empty { border: none; background: none; }
  .th-green { background: #0f766e; color: #ffffff; font-weight: bold; text-align: center; }
  .th-green-r { background: #0f766e; color: #ffffff; font-weight: bold; text-align: right; }
  .cat-row { background: #ccfbef; color: #0f766e; font-weight: bold; }
  .sub-row { background: #e8f5f0; font-weight: bold; }
  .sub-row-r { background: #e8f5f0; font-weight: bold; text-align: right; }
  .sub-green { background: #e8f5f0; font-weight: bold; color: #0f766e; text-align: right; }
  .total-row { background: #0f766e; color: #ffffff; font-weight: bold; }
  .total-row-r { background: #0f766e; color: #ffffff; font-weight: bold; text-align: right; }
  .zebra { background: #f8fafc; }
  .num { text-align: right; }
  .center { text-align: center; }
  .low { color: #ef4444; font-weight: bold; text-align: right; }
  .warn { color: #d97706; font-weight: bold; text-align: right; }
  .ok { color: #0f766e; font-weight: bold; text-align: right; }
  .section-title { font-size: 13pt; font-weight: bold; color: #0f766e; border: none; background: none; }
  .summary-label { font-weight: bold; background: #f1f5f9; }
  .summary-val { text-align: right; font-weight: bold; color: #0f766e; }
</style>
</head>
<body>

<!-- ════════════ 工作表一：工程總表 ════════════ -->
<table>
  <tr><td class="title" colspan="7">${project.projectName}　${t('title')}</td></tr>
  <tr><td class="meta" colspan="7">${project.clientName}　｜　${project.address}　｜　${project.areaPing > 0 ? project.areaPing + tf('areaUnit') : '—'}　｜　${date}</td></tr>
  <tr><td class="empty" colspan="7"></td></tr>
  <tr>
    <th class="th-green">${t('category')}</th>
    <th class="th-green-r">${t('itemCount')}</th>
    <th class="th-green-r">${t('costSubtotal')}</th>
    <th class="th-green-r">${t('quoteSubtotal')}</th>
    <th class="th-green-r">${t('grossProfit')}</th>
    <th class="th-green-r">${t('grossMargin')}</th>
    <th class="th-green-r">${t('shareOfTotal')}</th>
  </tr>
  ${grouped.map((g, i) => {
    const share = summary.quoteSubtotal === 0 ? 0 : (g.quoteSubtotal / summary.quoteSubtotal * 100)
    const gmClass = g.grossMargin < 0 ? 'low' : g.grossMargin < 15 ? 'warn' : 'ok'
    const zebra = i % 2 === 1 ? 'class="zebra"' : ''
    return `<tr>
      <td ${zebra}>${g.cat}</td>
      <td class="center" ${zebra}>${g.itemCount}</td>
      <td class="num" ${zebra}>${g.costSubtotal.toLocaleString()}</td>
      <td class="num" ${zebra}>${g.quoteSubtotal.toLocaleString()}</td>
      <td class="${g.grossProfit >= 0 ? 'ok' : 'low'}" ${zebra}>${g.grossProfit.toLocaleString()}</td>
      <td class="${gmClass}">${g.grossMargin.toFixed(1)}%</td>
      <td class="num" ${zebra}>${share.toFixed(1)}%</td>
    </tr>`
  }).join('')}
  <tr>
    <td class="total-row">${t('total')}</td>
    <td class="total-row-r">${project.workItems.length}</td>
    <td class="total-row-r">${currency}${summary.costSubtotal.toLocaleString()}</td>
    <td class="total-row-r">${currency}${summary.quoteSubtotal.toLocaleString()}</td>
    <td class="total-row-r">${currency}${summary.grossProfit.toLocaleString()}</td>
    <td class="total-row-r">${summary.grossMargin.toFixed(1)}%</td>
    <td class="total-row-r">100%</td>
  </tr>
  <tr><td class="empty" colspan="7"></td></tr>
  <tr><td class="section-title" colspan="7">${tpd('netProfit')} / ${tpd('netMargin')}</td></tr>
  <tr><td class="summary-label">${tpd('totalWithTax')}</td><td class="summary-val">${currency}${summary.totalWithTax.toLocaleString()}</td><td class="empty" colspan="5"></td></tr>
  <tr><td class="summary-label">${tpd('taxAmount')}</td><td class="summary-val">${currency}${summary.taxAmount.toLocaleString()}</td><td class="empty" colspan="5"></td></tr>
  <tr><td class="summary-label">${tpd('netProfit')}</td><td class="summary-val" style="color:${summary.netProfit >= 0 ? '#0f766e' : '#ef4444'}">${currency}${summary.netProfit.toLocaleString()}</td><td class="empty" colspan="5"></td></tr>
  <tr><td class="summary-label">${tpd('netMargin')}</td><td class="summary-val" style="color:${summary.netMargin >= 0 ? '#0f766e' : '#ef4444'}">${summary.netMargin.toFixed(1)}%</td><td class="empty" colspan="5"></td></tr>
</table>

<!-- ════════════ 工作表二 ════════════ -->
<br><br>
<table>
  <tr><td class="title" colspan="11">${project.projectName}　${excelDetailSheet}</td></tr>
  <tr><td class="meta" colspan="11">${project.clientName}　｜　${date}</td></tr>
  <tr><td class="empty" colspan="11"></td></tr>
  <tr>
    <th class="th-green">#</th>
    <th class="th-green">${tRaw('workItems','itemName')}</th>
    <th class="th-green">${tRaw('workItems','spec')}</th>
    <th class="th-green">${tRaw('workItems','unit')}</th>
    <th class="th-green-r">${tRaw('workItems','quantity')}</th>
    <th class="th-green-r">${tRaw('workItems','costUnitPrice')}</th>
    <th class="th-green-r">${tRaw('workItems','quoteUnitPrice')}</th>
    <th class="th-green-r">${tRaw('workItems','costSubtotal')}</th>
    <th class="th-green-r">${tRaw('workItems','quoteSubtotal')}</th>
    <th class="th-green-r">${tRaw('workItems','grossMargin')}</th>
    <th class="th-green">${tRaw('workItems','note')}</th>
  </tr>
  ${detailGrouped.map(({ cat, rows }) => {
    const catCost = rows.reduce((s, r) => s + r.costSubtotal, 0)
    const catQuote = rows.reduce((s, r) => s + r.quoteSubtotal, 0)
    const catGM = catQuote === 0 ? 0 : ((catQuote - catCost) / catQuote * 100)
    const gmClass = catGM < 0 ? 'low' : catGM < 15 ? 'warn' : 'ok'
    return `
    <tr><td class="cat-row" colspan="11">▌ ${cat}（${rows.length}）</td></tr>
    ${rows.map((item, idx) => {
      const igm = item.grossMargin < 0 ? 'low' : item.grossMargin < 15 ? 'warn' : 'ok'
      const zebra = idx % 2 === 1 ? 'style="background:#f8fafc"' : ''
      return `<tr ${zebra}>
        <td class="center">${idx + 1}</td>
        <td style="font-weight:500">${item.itemName || '—'}</td>
        <td style="color:#64748b;font-size:10pt">${item.spec}</td>
        <td class="center">${item.unit}</td>
        <td class="num">${item.quantity.toLocaleString()}</td>
        <td class="num">${currency}${item.costUnitPrice.toLocaleString()}</td>
        <td class="num">${currency}${item.quoteUnitPrice.toLocaleString()}</td>
        <td class="num" style="color:#64748b">${currency}${item.costSubtotal.toLocaleString()}</td>
        <td class="num">${currency}${item.quoteSubtotal.toLocaleString()}</td>
        <td class="${igm}">${item.grossMargin.toFixed(1)}%</td>
        <td style="color:#64748b;font-size:10pt">${item.note}</td>
      </tr>`
    }).join('')}
    <tr>
      <td class="sub-row" colspan="7">${cat}</td>
      <td class="sub-row-r">${currency}${catCost.toLocaleString()}</td>
      <td class="sub-green">${currency}${catQuote.toLocaleString()}</td>
      <td class="${gmClass}">${catGM.toFixed(1)}%</td>
      <td class="sub-row"></td>
    </tr>
    <tr><td class="empty" colspan="11"></td></tr>`
  }).join('')}
  <tr>
    <td class="total-row" colspan="7">${t('total')}</td>
    <td class="total-row-r">${currency}${summary.costSubtotal.toLocaleString()}</td>
    <td class="total-row-r">${currency}${summary.quoteSubtotal.toLocaleString()}</td>
    <td class="total-row-r">${summary.grossMargin.toFixed(1)}%</td>
    <td class="total-row"></td>
  </tr>
</table>

</body></html>`

    const blob = new Blob(['\ufeff' + html], { type: 'application/vnd.ms-excel;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${project.projectName}_工程報表.xls`
    a.click()
    URL.revokeObjectURL(url)
  }


  return (
    <div className="card p-5 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="text-xl font-bold text-[var(--text-primary)]">{t('title')}</div>
        <div className="flex gap-2">
          <button className="btn-ghost text-sm" onClick={handleExcel}>
            <Download size={14} /> {t('exportExcel')}
          </button>
          <button className="btn-primary text-sm" onClick={handlePrint}>
            <Printer size={14} /> {t('printSummary')}
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="table-scroll rounded-xl border border-[var(--border)] overflow-hidden">
        <table className="data-table min-w-[600px]">
          <thead>
            <tr>
              <th>{t('category')}</th>
              <th className="text-right">{t('itemCount')}</th>
              <th className="text-right">{t('costSubtotal')}</th>
              <th className="text-right">{t('quoteSubtotal')}</th>
              <th className="text-right">{t('grossProfit')}</th>
              <th className="text-right">{t('grossMargin')}</th>
              <th className="text-right">{t('shareOfTotal')}</th>
            </tr>
          </thead>
          <tbody>
            {grouped.map(g => {
              const shareOfTotal = summary.quoteSubtotal === 0 ? 0 : (g.quoteSubtotal / summary.quoteSubtotal) * 100
              return (
                <tr key={g.cat}>
                  <td className="font-medium text-[var(--text-primary)]">{getCatDisplay(g.cat, g.rows)}</td>
                  <td className="num text-[var(--text-muted)]">{g.itemCount}</td>
                  <td className="num text-[var(--text-muted)]">{fmt(g.costSubtotal)}</td>
                  <td className="num text-[var(--brand)]">{fmt(g.quoteSubtotal)}</td>
                  <td className={`num ${g.grossProfit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {fmt(g.grossProfit)}
                  </td>
                  <td className={`num font-mono text-sm ${g.grossMargin < 15 ? 'text-red-400' : 'text-teal-400'}`}>
                    {fmtPct(g.grossMargin)}
                  </td>
                  <td className="num">
                    <div className="flex items-center gap-2 justify-end">
                      <div className="w-16 h-1.5 bg-[var(--bg-input)] rounded-full overflow-hidden">
                        <div className="h-full bg-[var(--brand)] rounded-full" style={{ width: `${Math.min(100, shareOfTotal)}%` }} />
                      </div>
                      <span className="text-xs text-[var(--text-muted)] w-10 text-right">{fmtPct(shareOfTotal)}</span>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            <tr className="bg-[#0a1520] font-bold">
              <td className="py-3 px-3 text-[var(--text-primary)]">{t('total')}</td>
              <td className="num text-[var(--text-muted)]">{project.workItems.length}</td>
              <td className="num text-[var(--text-muted)]">{fmt(summary.costSubtotal)}</td>
              <td className="num text-[var(--brand)]">{fmt(summary.quoteSubtotal)}</td>
              <td className={`num ${summary.grossProfit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {fmt(summary.grossProfit)}
              </td>
              <td className="num text-teal-400">{fmtPct(summary.grossMargin)}</td>
              <td className="num text-[var(--text-muted)]">100%</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Bottom summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-[var(--bg-input)] rounded-lg p-3 text-center">
          <div className="text-xs text-[var(--text-muted)]">{tpd('totalWithTax')}</div>
          <div className="text-base font-bold font-mono text-[var(--brand)] mt-1">${fmt(summary.totalWithTax)}</div>
        </div>
        <div className="bg-[var(--bg-input)] rounded-lg p-3 text-center">
          <div className="text-xs text-[var(--text-muted)]">{tpd('taxAmount')}</div>
          <div className="text-base font-bold font-mono text-[var(--text-primary)] mt-1">${fmt(summary.taxAmount)}</div>
        </div>
        <div className="bg-[var(--bg-input)] rounded-lg p-3 text-center">
          <div className="text-xs text-[var(--text-muted)]">{tpd('netProfit')}</div>
          <div className={`text-base font-bold font-mono mt-1 ${summary.netProfit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            ${fmt(summary.netProfit)}
          </div>
        </div>
        <div className="bg-[var(--bg-input)] rounded-lg p-3 text-center">
          <div className="text-xs text-[var(--text-muted)]">{tpd('netMargin')}</div>
          <div className={`text-base font-bold font-mono mt-1 ${summary.netMargin >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {fmtPct(summary.netMargin)}
          </div>
        </div>
      </div>
    </div>
  )
}

function buildPrintHTML(
  project: Project,
  grouped: { cat: string; catDisplay?: string; costSubtotal: number; quoteSubtotal: number; grossProfit: number; grossMargin: number; itemCount: number; rows?: typeof project.workItems }[],
  summary: ProjectSummary,
  txt: Record<string, string> = {},
  groupedWithTranslation?: { cat: string; catDisplay: string; rows: typeof project.workItems }[]
) {
  const totalQuote = summary.quoteSubtotal
  const currency = txt.currency ?? 'NT$'
  const dateLocale = txt.dateLocale ?? 'zh-TW'
  const printDate = new Date().toLocaleDateString(dateLocale)

  const T = {
    printDate: txt.printDate ?? '列印日期',
    summaryTitle: txt.printSummaryTitle ?? '工程總表',
    detailTitle: txt.printDetailTitle ?? '工程細項明細',
    category: txt.category ?? '工程分類',
    items: txt.items ?? '項目數',
    costSub: txt.costSub ?? '成本小計',
    quoteSub: txt.quoteSub ?? '報價小計',
    profit: txt.profit ?? '毛利',
    gm: txt.gm ?? '毛利率',
    share: txt.share ?? '佔總報價',
    total: txt.total ?? '合計',
    itemNo: txt.itemNo ?? '項次',
    itemName: txt.itemName ?? '項目名稱',
    spec: txt.spec ?? '規格',
    unit: txt.unit ?? '單位',
    qty: txt.qty ?? '數量',
    costUnit: txt.costUnit ?? '成本單價',
    quoteUnit: txt.quoteUnit ?? '報價單價',
    totalWithTax: txt.totalWithTax ?? '含稅總價',
    taxAmount: txt.taxAmount ?? '稅金',
    netProfit: txt.netProfit ?? '淨利',
    netMargin: txt.netMargin ?? '淨利率',
    prepared: txt.prepared ?? '製表人',
    reviewed: txt.reviewed ?? '審核人',
    approved: txt.approved ?? '負責人',
    generatedBy: txt.generatedBy ?? '本報表由「設計估價 Pro」產生',
    confidential: txt.confidential ?? '內部機密文件',
  }

  // 細項：照新增順序取得分類
  const orderedCats = Array.from(new Set(project.workItems.map(i => i.category)))
  const detailGrouped = orderedCats.map(cat => ({
    cat,
    rows: project.workItems.filter(i => i.category === cat)
  }))

  return `<!DOCTYPE html>
<html lang="${dateLocale.split('-')[0]}"><head>
<meta charset="UTF-8">
<title>${project.projectName} ${T.summaryTitle}</title>
<style>
  @page { size: A4; margin: 18mm 15mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Noto Sans TC', '微軟正黑體', sans-serif; font-size: 12px; color: #1e293b; }
  h1 { font-size: 20px; font-weight: 700; margin-bottom: 4px; }
  h2 { font-size: 13px; font-weight: 700; color: #0f766e; border-left: 3px solid #0f766e; padding-left: 8px; margin: 16px 0 8px; }
  .meta { color: #64748b; font-size: 11px; margin-bottom: 20px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 16px; font-size: 11px; }
  th { background: #0f766e; color: #fff; padding: 7px 10px; text-align: left; font-weight: 600; }
  th.num { text-align: right; }
  td { padding: 6px 10px; border-bottom: 1px solid #e2e8f0; }
  td.num { text-align: right; font-family: monospace; }
  tr:nth-child(even) td { background: #f8fafc; }
  .cat-row td { background: #f1f5f9; font-weight: 700; color: #0f766e; }
  .sub-row td { background: #e8f5f0; font-weight: 700; border-top: 1px solid #a7f3d0; }
  .grand-row td { background: #0f766e; color: white; font-weight: 800; font-size: 12px; }
  .low { color: #ef4444; font-weight: 700; }
  .ok { color: #0f766e; font-weight: 700; }
  .warn { color: #d97706; font-weight: 700; }
  .summary-box { display: grid; grid-template-columns: repeat(4,1fr); gap: 10px; margin: 16px 0; }
  .summary-item { border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px; text-align: center; }
  .summary-label { font-size: 10px; color: #64748b; }
  .summary-value { font-size: 14px; font-weight: 700; font-family: monospace; margin-top: 3px; color: #0f766e; }
  .page-break { page-break-before: always; }
  .sign-area { margin-top: 20px; display: grid; grid-template-columns: repeat(3,1fr); gap: 16px; border-top: 1px solid #e2e8f0; padding-top: 16px; }
  .sign-box { text-align: center; }
  .sign-line { border-top: 1px solid #94a3b8; margin: 24px 8px 6px; }
  .sign-label { font-size: 10px; color: #64748b; }
  .footer { margin-top: 16px; font-size: 10px; color: #94a3b8; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 8px; }
  @media print { body { padding: 0; } }
</style>
</head><body>

  <!-- ① 工程總表 -->
  <h1>${project.projectName}　${T.summaryTitle}</h1>
  <div class="meta">${project.clientName}　|　${project.address}　|　${project.areaPing > 0 ? project.areaPing : '—'}　|　${T.printDate}：${printDate}</div>

  <h2>📊 ${T.summaryTitle}</h2>
  <table>
    <thead>
      <tr>
        <th>${T.category}</th>
        <th class="num">${T.items}</th>
        <th class="num">${T.costSub}</th>
        <th class="num">${T.quoteSub}</th>
        <th class="num">${T.profit}</th>
        <th class="num">${T.gm}</th>
        <th class="num">${T.share}</th>
      </tr>
    </thead>
    <tbody>
      ${grouped.map(g => {
        const share = totalQuote === 0 ? 0 : (g.quoteSubtotal / totalQuote * 100)
        const gmClass = g.grossMargin < 0 ? 'low' : g.grossMargin < 15 ? 'warn' : 'ok'
        const displayCat = g.catDisplay || g.cat
        return `<tr>
          <td>${displayCat}</td>
          <td class="num">${g.itemCount}</td>
          <td class="num">${currency}${g.costSubtotal.toLocaleString()}</td>
          <td class="num">${currency}${g.quoteSubtotal.toLocaleString()}</td>
          <td class="num ${g.grossProfit >= 0 ? 'ok' : 'low'}">${currency}${g.grossProfit.toLocaleString()}</td>
          <td class="num ${gmClass}">${g.grossMargin.toFixed(1)}%</td>
          <td class="num">${share.toFixed(1)}%</td>
        </tr>`
      }).join('')}
    </tbody>
    <tfoot>
      <tr class="grand-row">
        <td>${T.total}</td>
        <td class="num">${project.workItems.length}</td>
        <td class="num">${currency}${summary.costSubtotal.toLocaleString()}</td>
        <td class="num">${currency}${summary.quoteSubtotal.toLocaleString()}</td>
        <td class="num">${currency}${summary.grossProfit.toLocaleString()}</td>
        <td class="num">${summary.grossMargin.toFixed(1)}%</td>
        <td class="num">100%</td>
      </tr>
    </tfoot>
  </table>

  <div class="summary-box">
    <div class="summary-item"><div class="summary-label">${T.totalWithTax}</div><div class="summary-value">${currency}${summary.totalWithTax.toLocaleString()}</div></div>
    <div class="summary-item"><div class="summary-label">${T.taxAmount}</div><div class="summary-value" style="color:#475569">${currency}${summary.taxAmount.toLocaleString()}</div></div>
    <div class="summary-item"><div class="summary-label">${T.netProfit}</div><div class="summary-value" style="color:${summary.netProfit>=0?'#0f766e':'#ef4444'}">${currency}${summary.netProfit.toLocaleString()}</div></div>
    <div class="summary-item"><div class="summary-label">${T.netMargin}</div><div class="summary-value" style="color:${summary.netMargin>=0?'#0f766e':'#ef4444'}">${summary.netMargin.toFixed(1)}%</div></div>
  </div>

  <!-- ② 工程細項明細（換頁） -->
  <div class="page-break"></div>
  <h1>${project.projectName}　${T.detailTitle}</h1>
  <div class="meta">${project.clientName}　|　${T.printDate}：${printDate}</div>

  <h2>📋 ${T.detailTitle}</h2>
  <table>
    <thead>
      <tr>
        <th style="width:24px">${T.itemNo}</th>
        <th>${T.itemName}</th>
        <th>${T.spec}</th>
        <th>${T.unit}</th>
        <th class="num">${T.qty}</th>
        <th class="num">${T.costUnit}</th>
        <th class="num">${T.quoteUnit}</th>
        <th class="num">${T.costSub}</th>
        <th class="num">${T.quoteSub}</th>
        <th class="num">${T.gm}</th>
      </tr>
    </thead>
    <tbody>
      ${(groupedWithTranslation || grouped.map(g => ({ cat: g.catDisplay || g.cat, rows: g.rows || project.workItems.filter(i => i.category === g.cat) }))).map(({ cat, rows }) => {
        const catCost = rows.reduce((s, r) => s + r.costSubtotal, 0)
        const catQuote = rows.reduce((s, r) => s + r.quoteSubtotal, 0)
        const catGM = catQuote === 0 ? 0 : ((catQuote - catCost) / catQuote * 100)
        const gmClass = catGM < 0 ? 'low' : catGM < 15 ? 'warn' : 'ok'
        return `
          <tr class="cat-row"><td colspan="10">▌ ${cat}（${rows.length}）</td></tr>
          ${rows.map((item, idx) => `
            <tr>
              <td class="num" style="color:#94a3b8">${idx + 1}</td>
              <td>${item.itemName || '—'}</td>
              <td style="color:#64748b;font-size:10px">${item.spec}</td>
              <td>${item.unit}</td>
              <td class="num">${item.quantity.toLocaleString()}</td>
              <td class="num">${currency}${item.costUnitPrice.toLocaleString()}</td>
              <td class="num">${currency}${item.quoteUnitPrice.toLocaleString()}</td>
              <td class="num" style="color:#64748b">${currency}${item.costSubtotal.toLocaleString()}</td>
              <td class="num">${currency}${item.quoteSubtotal.toLocaleString()}</td>
              <td class="num ${item.grossMargin < 0 ? 'low' : item.grossMargin < 15 ? 'warn' : 'ok'}">${item.grossMargin.toFixed(1)}%</td>
            </tr>`).join('')}
          <tr class="sub-row">
            <td colspan="7" style="color:#0f766e">　${cat}</td>
            <td class="num">${currency}${catCost.toLocaleString()}</td>
            <td class="num">${currency}${catQuote.toLocaleString()}</td>
            <td class="num ${gmClass}">${catGM.toFixed(1)}%</td>
          </tr>`
      }).join('')}
    </tbody>
    <tfoot>
      <tr class="grand-row">
        <td colspan="7">${T.total}</td>
        <td class="num">${currency}${summary.costSubtotal.toLocaleString()}</td>
        <td class="num">${currency}${summary.quoteSubtotal.toLocaleString()}</td>
        <td class="num">${summary.grossMargin.toFixed(1)}%</td>
      </tr>
    </tfoot>
  </table>

  <div class="sign-area">
    <div class="sign-box"><div class="sign-line"></div><div class="sign-label">${T.prepared}</div></div>
    <div class="sign-box"><div class="sign-line"></div><div class="sign-label">${T.reviewed}</div></div>
    <div class="sign-box"><div class="sign-line"></div><div class="sign-label">${T.approved}</div></div>
  </div>

  <div class="footer">${T.generatedBy}｜${T.printDate} ${printDate}｜${T.confidential}</div>
  <script>window.onload = () => window.print()</script>
</body></html>`
}
