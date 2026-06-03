import type { Metadata } from 'next'
import './globals.css'
import { Sidebar } from '@/components/ui/Sidebar'
import { I18nProvider } from '@/lib/i18n'
import { TranslationProvider } from '@/lib/translationContext'

export const metadata: Metadata = {
  title: '設計估價 Pro',
  description: '室內設計工程報價與利潤分析系統',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-TW" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <I18nProvider>
          <TranslationProvider>
            <div className="flex min-h-screen">
              <Sidebar />
              <main className="flex-1 min-w-0 lg:ml-60">
                <div className="p-4 md:p-6 lg:p-8 max-w-[1400px] mx-auto">
                  {children}
                </div>
              </main>
            </div>
          </TranslationProvider>
        </I18nProvider>
      </body>
    </html>
  )
}
