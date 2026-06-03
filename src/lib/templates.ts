import { WorkItem } from '@/types'
import { v4 as uuidv4 } from 'uuid'
import { computeWorkItem } from '@/lib/utils'

export interface Template {
  name: string
  items: Omit<WorkItem, 'id' | 'costSubtotal' | 'quoteSubtotal' | 'grossProfit' | 'grossMargin'>[]
}

export const TEMPLATES: Template[] = [
  {
    name: '住宅基本裝修',
    items: [
      { category: '拆除工程', itemName: '全室拆除', spec: '含廢棄物清運', unit: '式', quantity: 1, costUnitPrice: 45000, quoteUnitPrice: 60000, note: '', visibleToClient: true },
      { category: '保護工程', itemName: '地板保護', spec: '夾板+珍珠板', unit: '坪', quantity: 30, costUnitPrice: 200, quoteUnitPrice: 350, note: '', visibleToClient: true },
      { category: '泥作工程', itemName: '浴室防水', spec: '彈性水泥兩道', unit: '式', quantity: 1, costUnitPrice: 18000, quoteUnitPrice: 28000, note: '', visibleToClient: true },
      { category: '水電工程', itemName: '全室水電更新', spec: '含管線更換', unit: '式', quantity: 1, costUnitPrice: 80000, quoteUnitPrice: 120000, note: '', visibleToClient: true },
      { category: '木作工程', itemName: '電視牆造型', spec: '木作烤漆', unit: '式', quantity: 1, costUnitPrice: 35000, quoteUnitPrice: 55000, note: '', visibleToClient: true },
      { category: '油漆工程', itemName: '全室油漆', spec: '批土三道+面漆兩道', unit: '坪', quantity: 30, costUnitPrice: 1800, quoteUnitPrice: 2800, note: '', visibleToClient: true },
      { category: '地坪工程', itemName: '超耐磨木地板', spec: '12mm厚度', unit: '坪', quantity: 25, costUnitPrice: 3500, quoteUnitPrice: 5500, note: '', visibleToClient: true },
      { category: '清潔工程', itemName: '完工清潔', spec: '細清', unit: '式', quantity: 1, costUnitPrice: 8000, quoteUnitPrice: 12000, note: '', visibleToClient: true },
    ]
  },
  {
    name: '辦公室裝修',
    items: [
      { category: '拆除工程', itemName: '隔間拆除', spec: '含廢棄物清運', unit: '式', quantity: 1, costUnitPrice: 25000, quoteUnitPrice: 38000, note: '', visibleToClient: true },
      { category: '水電工程', itemName: '弱電配線', spec: '網路+電話線', unit: '式', quantity: 1, costUnitPrice: 30000, quoteUnitPrice: 48000, note: '', visibleToClient: true },
      { category: '天花板工程', itemName: '輕鋼架天花板', spec: '60x60明架', unit: '坪', quantity: 50, costUnitPrice: 1200, quoteUnitPrice: 1900, note: '', visibleToClient: true },
      { category: '地坪工程', itemName: '架高地板', spec: '木作+塑膠地磚', unit: '坪', quantity: 40, costUnitPrice: 3800, quoteUnitPrice: 6000, note: '', visibleToClient: true },
      { category: '系統櫃工程', itemName: '工作桌系統', spec: '系統板材+五金', unit: '組', quantity: 10, costUnitPrice: 12000, quoteUnitPrice: 18000, note: '', visibleToClient: true },
      { category: '玻璃工程', itemName: '玻璃隔間', spec: '10mm強化玻璃', unit: '才', quantity: 80, costUnitPrice: 380, quoteUnitPrice: 580, note: '', visibleToClient: true },
      { category: '燈具工程', itemName: '辦公室燈具', spec: 'LED面板燈', unit: '盞', quantity: 30, costUnitPrice: 850, quoteUnitPrice: 1400, note: '', visibleToClient: true },
    ]
  }
]

export function instantiateTemplate(template: Template): WorkItem[] {
  return template.items.map(item => computeWorkItem({ ...item, id: uuidv4() }))
}
