export type ProjectStatus = '草稿' | '報價中' | '已成交' | '施工中' | '已結案'
export type TaxMode = '未稅' | '含稅'

export interface WorkItem {
  id: string
  category: string
  itemName: string
  spec: string
  unit: string
  quantity: number
  costUnitPrice: number
  quoteUnitPrice: number
  note: string
  visibleToClient: boolean
  // computed
  costSubtotal: number
  quoteSubtotal: number
  grossProfit: number
  grossMargin: number
}

export interface TaxSettings {
  taxMode: TaxMode
  taxRate: number
  discountAmount: number
  managementFee: number
  otherExpense: number
}

export interface Project {
  projectId: string
  projectName: string
  clientName: string
  address: string
  areaPing: number
  status: ProjectStatus
  note: string
  createdAt: string
  updatedAt: string
  workItems: WorkItem[]
  taxSettings: TaxSettings
}

export interface ProjectSummary {
  quoteSubtotal: number
  costSubtotal: number
  grossProfit: number
  grossMargin: number
  discountedAmount: number
  taxAmount: number
  totalWithTax: number
  totalWithoutTax: number
  otherExpense: number
  netProfit: number
  netMargin: number
  otherExpenseRatio: number
  costRatio: number
}

export const CATEGORIES = [
  '拆除工程','保護工程','泥作工程','水電工程','木作工程','油漆工程',
  '天花板工程','地坪工程','系統櫃工程','門窗工程','玻璃工程','鐵件工程',
  '空調工程','衛浴工程','廚具工程','燈具工程','弱電工程','清潔工程',
  '管理費','設計費','其他'
]

export const UNITS = [
  '式','坪','平方公尺','米','公尺','尺','才','組','樘','盞','處','批','天','人工'
]

export const STATUS_OPTIONS: ProjectStatus[] = ['草稿','報價中','已成交','施工中','已結案']
