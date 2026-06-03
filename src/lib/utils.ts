import { WorkItem, Project, ProjectSummary, TaxSettings } from '@/types'

export function computeWorkItem(item: Omit<WorkItem, 'costSubtotal' | 'quoteSubtotal' | 'grossProfit' | 'grossMargin'>): WorkItem {
  const costSubtotal = item.quantity * item.costUnitPrice
  const quoteSubtotal = item.quantity * item.quoteUnitPrice
  const grossProfit = quoteSubtotal - costSubtotal
  const grossMargin = quoteSubtotal === 0 ? 0 : (grossProfit / quoteSubtotal) * 100
  return { ...item, costSubtotal, quoteSubtotal, grossProfit, grossMargin }
}

export function computeProjectSummary(workItems: WorkItem[], tax: TaxSettings): ProjectSummary {
  const quoteSubtotal = workItems.reduce((s, i) => s + i.quoteSubtotal, 0)
  const costSubtotal = workItems.reduce((s, i) => s + i.costSubtotal, 0)
  const grossProfit = quoteSubtotal - costSubtotal
  const grossMargin = quoteSubtotal === 0 ? 0 : (grossProfit / quoteSubtotal) * 100

  const discountedAmount = quoteSubtotal - tax.discountAmount + tax.managementFee

  let taxAmount: number, totalWithTax: number, totalWithoutTax: number
  if (tax.taxMode === '未稅') {
    taxAmount = discountedAmount * tax.taxRate
    totalWithTax = discountedAmount + taxAmount
    totalWithoutTax = discountedAmount
  } else {
    totalWithTax = discountedAmount
    totalWithoutTax = discountedAmount / (1 + tax.taxRate)
    taxAmount = totalWithTax - totalWithoutTax
  }

  const otherExpense = tax.otherExpense
  const netProfit = quoteSubtotal - costSubtotal - otherExpense
  const netMargin = quoteSubtotal === 0 ? 0 : (netProfit / quoteSubtotal) * 100
  const otherExpenseRatio = quoteSubtotal === 0 ? 0 : (otherExpense / quoteSubtotal) * 100
  const costRatio = quoteSubtotal === 0 ? 0 : (costSubtotal / quoteSubtotal) * 100

  return {
    quoteSubtotal, costSubtotal, grossProfit, grossMargin,
    discountedAmount, taxAmount, totalWithTax, totalWithoutTax,
    otherExpense, netProfit, netMargin, otherExpenseRatio, costRatio
  }
}

export function getProfitLevel(netMargin: number): { label: string; color: string; bg: string; ring: string } {
  if (netMargin < 0) return { label: '虧損風險', color: '#ef4444', bg: 'bg-red-500/10', ring: '#ef4444' }
  if (netMargin < 10) return { label: '利潤偏低', color: '#f97316', bg: 'bg-orange-500/10', ring: '#f97316' }
  if (netMargin < 20) return { label: '可接受', color: '#eab308', bg: 'bg-yellow-500/10', ring: '#eab308' }
  if (netMargin < 30) return { label: '獲利良好', color: '#22c55e', bg: 'bg-green-500/10', ring: '#22c55e' }
  return { label: '高獲利', color: '#14b8a6', bg: 'bg-teal-500/10', ring: '#14b8a6' }
}

export function fmt(n: number, decimals = 0): string {
  return n.toLocaleString('zh-TW', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
}

export function fmtPct(n: number): string {
  return `${n.toFixed(1)}%`
}

// LocalStorage
const KEY = 'design_estimate_pro_projects'

export function loadProjects(): Project[] {
  if (typeof window === 'undefined') return []
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]')
  } catch { return [] }
}

export function saveProjects(projects: Project[]) {
  localStorage.setItem(KEY, JSON.stringify(projects))
}

export function getProject(id: string): Project | undefined {
  return loadProjects().find(p => p.projectId === id)
}

export function upsertProject(project: Project) {
  const projects = loadProjects()
  const idx = projects.findIndex(p => p.projectId === project.projectId)
  if (idx >= 0) projects[idx] = project
  else projects.unshift(project)
  saveProjects(projects)
}

export function deleteProject(id: string) {
  saveProjects(loadProjects().filter(p => p.projectId !== id))
}
