import { Project, ProjectSummary } from '@/types'
import { fmt, fmtPct, computeProjectSummary } from './utils'
import { CATEGORIES } from '@/types'
import { loadCompany } from './company'

// 從 i18n 取得目前語言的格式設定
type ExportMessages = Record<string, string>

function getFormatMsg(messages: ExportMessages, key: string): string {
  return messages[key] ?? key
}

// ─────────────────────────────────────────
// A4 成本分析報表（內部使用，含成本毛利）
// ─────────────────────────────────────────
export function exportCostReportPDF(project: Project, summary: ProjectSummary, messages?: ExportMessages) {
  const company = loadCompany()
  const f = messages ?? {}
  const currency = f['currency'] ?? 'NT$'
  const dateLocale = f['dateLocale'] ?? 'zh-TW'
  const areaUnit = f['areaUnit'] ?? '坪'
  const printDate = new Date().toLocaleDateString(dateLocale)

  // 報表文字
  const txt = {
    title: f['printCostTitle'] ?? '成本分析報表',
    subtitle: '工程報價・損益分析・內部管理文件',
    doNotShare: f['printDoNotShare'] ?? '請勿外流',
    printDate: f['printDate'] ?? '列印日期',
    costReport: f['printCostReport'] ?? '內部成本分析',
    summaryTitle: '📊 工程總表',
    detailTitle: '📋 工程報價細項',
    profitTitle: '💰 損益分析摘要',
    category: '工程分類', items: '項目數', costSub: '成本小計', quoteSub: '報價小計',
    profit: '毛利', gm: '毛利率', share: '佔總報價', total: '合計',
    itemNo: '項次', itemName: '項目名稱', spec: '規格', unit: '單位',
    qty: '數量', costUnit: '成本單價', quoteUnit: '報價單價', note: '備註',
    quoteBeforeTax: '報價未稅小計', discount: '折扣金額', mgmtFee: '管理費',
    discountedAmt: '折扣後未稅', tax: '稅金', totalWithTax: '含稅總價',
    costSubtotal: '成本小計', otherExpense: '其他費用', grossProfit: '毛利',
    grossMargin: '毛利率', netProfit: '淨利', netMargin: '淨利率',
    quoteAndTax: '報價與稅金', costAndProfit: '成本與利潤',
    prepared: f['printSignPrepared'] ?? '製表人',
    reviewed: f['printSignReviewed'] ?? '審核人',
    approved: f['printSignApproved'] ?? '負責人',
    generatedBy: f['printGeneratedBy'] ?? '本報表由「設計估價 Pro」產生',
    confidential: f['printConfidential'] ?? '內部機密文件，請妥善保管',
  }

  // 照新增順序取得分類
  const orderedCats = Array.from(new Set(project.workItems.map(i => i.category)))
  const grouped = orderedCats.map(cat => {
      const rows = project.workItems.filter(i => i.category === cat)
      const costSub = rows.reduce((s, r) => s + r.costSubtotal, 0)
      const quoteSub = rows.reduce((s, r) => s + r.quoteSubtotal, 0)
      const gp = quoteSub - costSub
      const gm = quoteSub === 0 ? 0 : (gp / quoteSub) * 100
      return { cat, rows, costSub, quoteSub, gp, gm }
    }) as {
      cat: string
      rows: typeof project.workItems
      costSub: number; quoteSub: number; gp: number; gm: number
    }[]

  const html = `<!DOCTYPE html>
<html lang="zh-TW"><head>
<meta charset="UTF-8">
<title>${project.projectName}｜成本分析報表</title>
<style>
  @page { size: A4; margin: 18mm 15mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Noto Sans TC', '微軟正黑體', sans-serif; font-size: 12px; color: #1e293b; background: #fff; }

  /* ── 頁首 ── */
  .header { display: flex; justify-content: space-between; align-items: flex-start; padding-bottom: 12px; border-bottom: 3px solid #0f766e; margin-bottom: 16px; }
  .header-left h1 { font-size: 20px; font-weight: 800; color: #0f766e; letter-spacing: 2px; }
  .header-left .subtitle { font-size: 11px; color: #64748b; margin-top: 3px; }
  .header-right { text-align: right; font-size: 11px; color: #475569; line-height: 1.8; }
  .header-right strong { color: #1e293b; }

  /* ── 專案資訊 ── */
  .project-info { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 16px; }
  .info-box { border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px 10px; background: #f8fafc; }
  .info-label { font-size: 10px; color: #94a3b8; margin-bottom: 2px; }
  .info-value { font-size: 12px; font-weight: 600; color: #1e293b; }

  /* ── 工程總表 ── */
  .section-title { font-size: 13px; font-weight: 700; color: #0f766e; border-left: 3px solid #0f766e; padding-left: 8px; margin: 16px 0 8px; }
  table { width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 16px; }
  th { background: #0f766e; color: #fff; padding: 7px 8px; text-align: left; font-weight: 600; }
  th.num { text-align: right; }
  td { padding: 6px 8px; border-bottom: 1px solid #e2e8f0; }
  td.num { text-align: right; font-family: 'Courier New', monospace; }
  tr:nth-child(even) td { background: #f8fafc; }
  .cat-row td { background: #f1f5f9; font-weight: 700; color: #0f766e; font-size: 11px; }
  .sub-row td { background: #e8f5f0; font-weight: 700; border-top: 1px solid #a7f3d0; }
  .total-row td { background: #0f766e; color: #fff; font-weight: 800; font-size: 12px; }
  .total-row td.num { font-family: 'Courier New', monospace; }
  .low { color: #ef4444; font-weight: 700; }
  .ok { color: #0f766e; font-weight: 700; }
  .warn { color: #d97706; font-weight: 700; }

  /* ── 損益摘要 ── */
  .summary-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-bottom: 16px; }
  .summary-box { border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; }
  .summary-box h3 { font-size: 11px; color: #64748b; margin-bottom: 8px; font-weight: 600; border-bottom: 1px solid #f1f5f9; padding-bottom: 4px; }
  .summary-row { display: flex; justify-content: space-between; padding: 3px 0; font-size: 11px; }
  .summary-row .lbl { color: #64748b; }
  .summary-row .val { font-family: 'Courier New', monospace; font-weight: 600; color: #1e293b; }
  .highlight-row { background: #f0fdf9; border-radius: 4px; padding: 4px 6px; margin-top: 4px; }
  .highlight-row .lbl { color: #0f766e; font-weight: 700; }
  .highlight-row .val { color: #0f766e; font-size: 14px; font-weight: 800; }

  /* ── 簽名欄 ── */
  .sign-area { margin-top: 20px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; border-top: 1px solid #e2e8f0; padding-top: 16px; }
  .sign-box { text-align: center; }
  .sign-line { border-top: 1px solid #94a3b8; margin: 24px 8px 6px; }
  .sign-label { font-size: 10px; color: #64748b; }

  /* ── 頁尾 ── */
  .footer { margin-top: 16px; font-size: 10px; color: #94a3b8; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 8px; }
  .page-break { page-break-before: always; }
  @media print { .no-print { display: none; } }
</style>
</head><body>

  <!-- 頁首 -->
  <div class="header">
    <div class="header-left">
      <h1>${company.companyName || txt.title}</h1>
      <div class="subtitle">${txt.subtitle}</div>
      ${company.phone ? `<div class="subtitle">${company.phone}${company.email ? '　|　' + company.email : ''}</div>` : ''}
    </div>
    <div class="header-right">
      <div>${txt.printDate}：<strong>${printDate}</strong></div>
      ${company.taxId ? `<div>${company.taxId}</div>` : ''}
      <div><strong>${txt.costReport}（${txt.doNotShare}）</strong></div>
    </div>
  </div>

  <!-- 專案資訊 -->
  <div class="project-info">
    <div class="info-box"><div class="info-label">${f['projectName'] ?? '專案名稱'}</div><div class="info-value">${project.projectName}</div></div>
    <div class="info-box"><div class="info-label">${f['clientName'] ?? '客戶名稱'}</div><div class="info-value">${project.clientName || '—'}</div></div>
    <div class="info-box"><div class="info-label">${f['address'] ?? '案場地址'}</div><div class="info-value">${project.address || '—'}</div></div>
    <div class="info-box"><div class="info-label">${f['areaPing'] ?? '坪數'}</div><div class="info-value">${project.areaPing > 0 ? project.areaPing + ' ' + areaUnit : '—'}　${project.status}</div></div>
  </div>

  <!-- 工程總表 -->
  <div class="section-title">📊 ${txt.summaryTitle}</div>
  <table>
    <thead>
      <tr>
        <th>${txt.category}</th>
        <th class="num">${txt.items}</th>
        <th class="num">${txt.costSub}</th>
        <th class="num">${txt.quoteSub}</th>
        <th class="num">${txt.profit}</th>
        <th class="num">${txt.gm}</th>
        <th class="num">${txt.share}</th>
      </tr>
    </thead>
    <tbody>
      ${grouped.map(g => {
        const share = summary.quoteSubtotal === 0 ? 0 : (g.quoteSub / summary.quoteSubtotal * 100)
        const gmClass = g.gm < 0 ? 'low' : g.gm < 15 ? 'warn' : 'ok'
        return `<tr>
          <td>${g.cat}</td>
          <td class="num">${g.rows.length}</td>
          <td class="num">${currency}${g.costSub.toLocaleString()}</td>
          <td class="num">${currency}${g.quoteSub.toLocaleString()}</td>
          <td class="num ${g.gp >= 0 ? 'ok' : 'low'}">${currency}${g.gp.toLocaleString()}</td>
          <td class="num ${gmClass}">${g.gm.toFixed(1)}%</td>
          <td class="num">${share.toFixed(1)}%</td>
        </tr>`
      }).join('')}
    </tbody>
    <tfoot>
      <tr class="total-row">
        <td>${txt.total}</td>
        <td class="num">${project.workItems.length}</td>
        <td class="num">${currency}${summary.costSubtotal.toLocaleString()}</td>
        <td class="num">${currency}${summary.quoteSubtotal.toLocaleString()}</td>
        <td class="num">${currency}${summary.grossProfit.toLocaleString()}</td>
        <td class="num">${summary.grossMargin.toFixed(1)}%</td>
        <td class="num">100%</td>
      </tr>
    </tfoot>
  </table>

  <!-- 工程明細 -->
  <div class="section-title">📋 ${txt.detailTitle}</div>
  <table>
    <thead>
      <tr>
        <th style="width:24px">${txt.itemNo}</th>
        <th>${txt.itemName}</th>
        <th>${txt.spec}</th>
        <th>${txt.unit}</th>
        <th class="num">${txt.qty}</th>
        <th class="num">${txt.costUnit}</th>
        <th class="num">${txt.quoteUnit}</th>
        <th class="num">${txt.costSub}</th>
        <th class="num">${txt.quoteSub}</th>
        <th class="num">${txt.gm}</th>
      </tr>
    </thead>
    <tbody>
      ${grouped.map(g => {
        const catRows = g.rows.map((item, idx) => `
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
          </tr>`).join('')
        const subGmClass = g.gm < 0 ? 'low' : g.gm < 15 ? 'warn' : 'ok'
        return `
          <tr class="cat-row"><td colspan="10">▌ ${g.cat}（${g.rows.length}）</td></tr>
          ${catRows}
          <tr class="sub-row">
            <td colspan="7" style="color:#0f766e">　${g.cat}</td>
            <td class="num">${currency}${g.costSub.toLocaleString()}</td>
            <td class="num">${currency}${g.quoteSub.toLocaleString()}</td>
            <td class="num ${subGmClass}">${g.gm.toFixed(1)}%</td>
          </tr>`
      }).join('')}
    </tbody>
    <tfoot>
      <tr class="total-row">
        <td colspan="7">${txt.total}</td>
        <td class="num">${currency}${summary.costSubtotal.toLocaleString()}</td>
        <td class="num">${currency}${summary.quoteSubtotal.toLocaleString()}</td>
        <td class="num">${summary.grossMargin.toFixed(1)}%</td>
      </tr>
    </tfoot>
  </table>

  <!-- 損益摘要 -->
  <div class="section-title">💰 ${txt.profitTitle}</div>
  <div class="summary-grid">
    <div class="summary-box">
      <h3>${txt.quoteAndTax}</h3>
      <div class="summary-row"><span class="lbl">${txt.quoteBeforeTax}</span><span class="val">${currency}${summary.quoteSubtotal.toLocaleString()}</span></div>
      <div class="summary-row"><span class="lbl">${txt.discount}</span><span class="val">－${project.taxSettings.discountAmount.toLocaleString()}</span></div>
      <div class="summary-row"><span class="lbl">${txt.mgmtFee}</span><span class="val">＋${project.taxSettings.managementFee.toLocaleString()}</span></div>
      <div class="summary-row"><span class="lbl">${txt.discountedAmt}</span><span class="val">${currency}${summary.discountedAmount.toLocaleString()}</span></div>
      <div class="summary-row"><span class="lbl">${txt.tax} (${(project.taxSettings.taxRate*100).toFixed(0)}%)</span><span class="val">${currency}${summary.taxAmount.toLocaleString()}</span></div>
      <div class="summary-row highlight-row"><span class="lbl">${txt.totalWithTax}</span><span class="val">${currency}${summary.totalWithTax.toLocaleString()}</span></div>
    </div>
    <div class="summary-box">
      <h3>${txt.costAndProfit}</h3>
      <div class="summary-row"><span class="lbl">${txt.costSubtotal}</span><span class="val">－${currency}${summary.costSubtotal.toLocaleString()}</span></div>
      <div class="summary-row"><span class="lbl">${txt.otherExpense}</span><span class="val">－${currency}${summary.otherExpense.toLocaleString()}</span></div>
      <div class="summary-row"><span class="lbl">${txt.grossProfit}</span><span class="val">${currency}${summary.grossProfit.toLocaleString()}</span></div>
      <div class="summary-row"><span class="lbl">${txt.grossMargin}</span><span class="val ${summary.grossMargin < 15 ? 'low' : 'ok'}">${summary.grossMargin.toFixed(1)}%</span></div>
      <div class="summary-row"><span class="lbl">${txt.netProfit}</span><span class="val">${currency}${summary.netProfit.toLocaleString()}</span></div>
      <div class="summary-row highlight-row"><span class="lbl">${txt.netMargin}</span><span class="val ${summary.netMargin < 0 ? 'low' : summary.netMargin < 15 ? 'warn' : 'ok'}">${summary.netMargin.toFixed(1)}%</span></div>
    </div>
  </div>

  <!-- 簽名欄 -->
  <div class="sign-area">
    <div class="sign-box"><div class="sign-line"></div><div class="sign-label">${txt.prepared}</div></div>
    <div class="sign-box"><div class="sign-line"></div><div class="sign-label">${txt.reviewed}</div></div>
    <div class="sign-box"><div class="sign-line"></div><div class="sign-label">${txt.approved}</div></div>
  </div>

  <!-- 頁尾 -->
  <div class="footer">${txt.generatedBy}｜${txt.printDate} ${printDate}｜${txt.confidential}</div>

  <script>window.onload = () => window.print()</script>
</body></html>`

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  window.open(url, '_blank')
}

// ─────────────────────────────────────────
// A4 對外報價單（給客戶，不含成本）
// ─────────────────────────────────────────
export function exportClientQuotePDF(project: Project, messages?: ExportMessages) {
  const company = loadCompany()
  const f = messages ?? {}
  const currency = f['currency'] ?? 'NT$'
  const dateLocale = f['dateLocale'] ?? 'zh-TW'
  const areaUnit = f['areaUnit'] ?? '坪'
  const printDate = new Date().toLocaleDateString(dateLocale)

  const txt = {
    title: f['printTitle'] ?? '工程報價單',
    validDays: f['printValidDays'] ?? '本報價單有效期限 30 天，逾期請重新確認',
    quoteDate: f['printQuoteDate'] ?? '報價日期',
    status: project.status,
    itemNo: '項次', itemName: f['itemName'] ?? '項目名稱',
    spec: f['spec'] ?? '規格說明', unit: f['unit'] ?? '單位',
    qty: f['quantity'] ?? '數量', quoteUnit: f['quoteUnitPrice'] ?? '報價單價',
    subtotal: f['quoteSubtotal'] ?? '小計',
    totalBeforeTax: f['quoteSubtotal'] ?? '報價合計（未稅）',
    discount: f['discount'] ?? '折扣', mgmtFee: f['managementFee'] ?? '管理費',
    beforeTax: f['totalWithoutTax'] ?? '未稅金額',
    taxRate: f['taxRate'] ?? '稅率', tax: f['taxAmount'] ?? '稅金',
    totalWithTax: f['totalWithTax'] ?? '含稅總價',
    notes: f['printNotes'] ?? '注意事項',
    note1: f['printNote1'] ?? '', note2: f['printNote2'] ?? '',
    note3: f['printNote3'] ?? '', note4: f['printNote4'] ?? '',
    signClient: f['printSignClient'] ?? '業主確認簽名',
    signDesigner: f['printSignDesigner'] ?? '設計師／承攬人簽名',
    generatedBy: f['printGeneratedBy'] ?? '本報價單由「設計估價 Pro」產生',
    projectName: f['projectName'] ?? '專案名稱',
    clientName: f['clientName'] ?? '業主姓名',
    address: f['address'] ?? '施工地址',
    areaPingLabel: f['areaPing'] ?? '施工坪數',
  }

  const summary = computeProjectSummary(project.workItems, project.taxSettings)

  const visible = project.workItems.filter(i => i.visibleToClient)
  // 照新增順序取得分類
  const orderedCats = Array.from(new Set(visible.map(i => i.category)))
  const grouped = orderedCats.map(cat => ({
    cat,
    rows: visible.filter(i => i.category === cat)
  }))

  const html = `<!DOCTYPE html>
<html lang="zh-TW"><head>
<meta charset="UTF-8">
<title>${project.projectName}｜工程報價單</title>
<style>
  @page { size: A4; margin: 18mm 15mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Noto Sans TC', '微軟正黑體', sans-serif; font-size: 12px; color: #1e293b; }

  .header { display: flex; justify-content: space-between; align-items: flex-start; padding-bottom: 12px; border-bottom: 3px solid #0f766e; margin-bottom: 16px; }
  .header-left h1 { font-size: 22px; font-weight: 800; color: #0f766e; letter-spacing: 2px; }
  .header-left .subtitle { font-size: 11px; color: #64748b; margin-top: 3px; }
  .header-right { text-align: right; font-size: 11px; color: #475569; line-height: 1.8; }

  .project-info { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 16px; }
  .info-box { border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px 10px; background: #f8fafc; }
  .info-label { font-size: 10px; color: #94a3b8; margin-bottom: 2px; }
  .info-value { font-size: 12px; font-weight: 600; color: #1e293b; }

  .section-title { font-size: 13px; font-weight: 700; color: #0f766e; border-left: 3px solid #0f766e; padding-left: 8px; margin: 14px 0 8px; }
  table { width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 12px; }
  th { background: #0f766e; color: #fff; padding: 7px 8px; text-align: left; font-weight: 600; }
  th.num { text-align: right; }
  td { padding: 6px 8px; border-bottom: 1px solid #e2e8f0; }
  td.num { text-align: right; font-family: 'Courier New', monospace; }
  tr:nth-child(even) td { background: #f8fafc; }
  .cat-row td { background: #f1f5f9; font-weight: 700; color: #0f766e; }
  .sub-row td { background: #e8f5f0; font-weight: 700; border-top: 1px solid #a7f3d0; }
  .total-row td { background: #0f766e; color: #fff; font-weight: 800; font-size: 13px; }

  .fee-table { width: 60%; margin-left: auto; margin-bottom: 20px; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; }
  .fee-row { display: flex; justify-content: space-between; padding: 7px 12px; border-bottom: 1px solid #f1f5f9; font-size: 11px; }
  .fee-row:last-child { border-bottom: none; background: #0f766e; color: #fff; font-weight: 800; font-size: 13px; }
  .fee-row .lbl { color: inherit; }
  .fee-row .val { font-family: 'Courier New', monospace; }

  .note-box { border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; margin-bottom: 16px; font-size: 11px; color: #475569; line-height: 1.8; }
  .note-box h3 { font-size: 12px; font-weight: 700; color: #1e293b; margin-bottom: 6px; }

  .sign-area { margin-top: 20px; display: grid; grid-template-columns: repeat(2, 1fr); gap: 24px; border-top: 1px solid #e2e8f0; padding-top: 16px; }
  .sign-box { text-align: center; }
  .sign-line { border-top: 1px solid #94a3b8; margin: 28px 12px 6px; }
  .sign-label { font-size: 10px; color: #64748b; }

  .footer { margin-top: 16px; font-size: 10px; color: #94a3b8; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 8px; }
</style>
</head><body>

  <div class="header">
    <div class="header-left">
      <h1>${company.companyName || txt.title}</h1>
      <div class="subtitle">${txt.validDays}</div>
      ${company.phone ? `<div class="subtitle">${company.phone}${company.email ? '　|　' + company.email : ''}${company.address ? '　|　' + company.address : ''}</div>` : ''}
      ${company.taxId ? `<div class="subtitle">${company.taxId}${company.bankInfo ? '　|　' + company.bankInfo : ''}</div>` : ''}
    </div>
    <div class="header-right">
      <div>${txt.quoteDate}：<strong>${printDate}</strong></div>
      <div>${txt.status}</div>
      ${company.ownerName ? `<div><strong>${company.ownerName}</strong></div>` : ''}
    </div>
  </div>

  <div class="project-info">
    <div class="info-box"><div class="info-label">${txt.projectName}</div><div class="info-value">${project.projectName}</div></div>
    <div class="info-box"><div class="info-label">${txt.clientName}</div><div class="info-value">${project.clientName || '—'}</div></div>
    <div class="info-box"><div class="info-label">${txt.address}</div><div class="info-value">${project.address || '—'}</div></div>
    <div class="info-box"><div class="info-label">${txt.areaPingLabel}</div><div class="info-value">${project.areaPing > 0 ? project.areaPing + ' ' + areaUnit : '—'}</div></div>
  </div>

  <div class="section-title">📋 ${txt.title}</div>
  <table>
    <thead>
      <tr>
        <th style="width:24px">${txt.itemNo}</th>
        <th>${txt.itemName}</th>
        <th>${txt.spec}</th>
        <th>${txt.unit}</th>
        <th class="num">${txt.qty}</th>
        <th class="num">${txt.quoteUnit}</th>
        <th class="num">${txt.subtotal}</th>
      </tr>
    </thead>
    <tbody>
      ${grouped.map(({ cat, rows }) => {
        const catQuote = rows.reduce((s, r) => s + r.quoteSubtotal, 0)
        const itemRows = rows.map((item, idx) => `
          <tr>
            <td class="num" style="color:#94a3b8">${idx + 1}</td>
            <td>${item.itemName || '—'}</td>
            <td style="color:#64748b;font-size:10px">${item.spec}</td>
            <td>${item.unit}</td>
            <td class="num">${item.quantity.toLocaleString()}</td>
            <td class="num">${currency}${item.quoteUnitPrice.toLocaleString()}</td>
            <td class="num">${currency}${item.quoteSubtotal.toLocaleString()}</td>
          </tr>`).join('')
        return `
          <tr class="cat-row"><td colspan="7">▌ ${cat}</td></tr>
          ${itemRows}
          <tr class="sub-row">
            <td colspan="6" style="color:#0f766e">　${cat}</td>
            <td class="num">${currency}${catQuote.toLocaleString()}</td>
          </tr>`
      }).join('')}
    </tbody>
    <tfoot>
      <tr class="total-row">
        <td colspan="6">${txt.totalBeforeTax}</td>
        <td class="num">${currency}${summary.quoteSubtotal.toLocaleString()}</td>
      </tr>
    </tfoot>
  </table>

  <div class="fee-table">
    ${project.taxSettings.discountAmount > 0 ? `<div class="fee-row"><span class="lbl">${txt.discount}</span><span class="val">－${project.taxSettings.discountAmount.toLocaleString()}</span></div>` : ''}
    ${project.taxSettings.managementFee > 0 ? `<div class="fee-row"><span class="lbl">${txt.mgmtFee}</span><span class="val">＋${project.taxSettings.managementFee.toLocaleString()}</span></div>` : ''}
    <div class="fee-row"><span class="lbl">${txt.beforeTax}</span><span class="val">${currency}${summary.totalWithoutTax.toLocaleString()}</span></div>
    <div class="fee-row"><span class="lbl">${txt.taxRate} (${(project.taxSettings.taxRate*100).toFixed(0)}%)</span><span class="val">${currency}${summary.taxAmount.toLocaleString()}</span></div>
    <div class="fee-row"><span class="lbl">${txt.totalWithTax}</span><span class="val">${currency}${summary.totalWithTax.toLocaleString()}</span></div>
  </div>

  <div class="note-box">
    <h3>${txt.notes}</h3>
    ${company.note ? company.note.replace(/\n/g, '<br>') + '<br><br>' : ''}
    1. ${txt.note1}<br>
    2. ${txt.note2}<br>
    3. ${txt.note3}<br>
    4. ${txt.note4}
  </div>

  <div class="sign-area">
    <div class="sign-box"><div class="sign-line"></div><div class="sign-label">${txt.signClient}</div></div>
    <div class="sign-box"><div class="sign-line"></div><div class="sign-label">${company.ownerName || txt.signDesigner}</div></div>
  </div>

  <div class="footer">${company.companyName || txt.generatedBy}｜${txt.quoteDate} ${printDate}${company.phone ? '　|　' + company.phone : ''}</div>

  <script>window.onload = () => window.print()</script>
</body></html>`

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  window.open(url, '_blank')
}
