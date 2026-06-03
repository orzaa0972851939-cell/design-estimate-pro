export interface CompanySettings {
  companyName: string
  ownerName: string
  phone: string
  email: string
  address: string
  taxId: string
  bankInfo: string
  note: string
}

const KEY = 'design_estimate_pro_company'

export const DEFAULT_COMPANY: CompanySettings = {
  companyName: '',
  ownerName: '',
  phone: '',
  email: '',
  address: '',
  taxId: '',
  bankInfo: '',
  note: '',
}

export function loadCompany(): CompanySettings {
  if (typeof window === 'undefined') return DEFAULT_COMPANY
  try {
    return JSON.parse(localStorage.getItem(KEY) || 'null') ?? DEFAULT_COMPANY
  } catch { return DEFAULT_COMPANY }
}

export function saveCompany(s: CompanySettings) {
  localStorage.setItem(KEY, JSON.stringify(s))
}
