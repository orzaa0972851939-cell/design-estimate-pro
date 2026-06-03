'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, FolderOpen, PlusCircle, Menu, X, Settings, Database } from 'lucide-react'
import { useState } from 'react'
import { LanguageSwitcher } from './LanguageSwitcher'
import { useT } from '@/lib/i18n'

// ── NavLink 必須定義在外面，不能放在 Sidebar 函式內部 ──
interface NavLinkProps {
  href: string
  label: string
  icon: React.ElementType
  isActive: boolean
  onClick: () => void
}

function NavLink({ href, label, icon: Icon, isActive, onClick }: NavLinkProps) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all
        ${isActive
          ? 'bg-[var(--brand-glow)] text-[var(--brand)] border border-[rgba(20,184,166,0.2)]'
          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)]'
        }`}
    >
      <Icon size={17} />
      {label}
    </Link>
  )
}

export function Sidebar() {
  const tNav = useT('nav')
  const tCommon = useT('common')
  const path = usePathname()
  const [open, setOpen] = useState(false)

  const close = () => setOpen(false)

  const isActive = (href: string) => {
    if (href === '/') return path === '/'
    return path.startsWith(href)
  }

  const NAV = [
    { href: '/', label: tNav('dashboard'), icon: LayoutDashboard },
    { href: '/projects', label: tNav('projects'), icon: FolderOpen },
    { href: '/projects/new', label: tNav('newProject'), icon: PlusCircle },
  ]

  const NAV_BOTTOM = [
    { href: '/settings', label: tNav('settings'), icon: Settings },
    { href: '/backup', label: tNav('backup'), icon: Database },
  ]

  return (
    <>
      {/* Mobile toggle */}
      <button
        className="fixed top-4 left-4 z-50 lg:hidden btn-ghost p-2"
        onClick={() => setOpen(!open)}
        aria-label="Menu"
      >
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Backdrop */}
      {open && (
        <div className="fixed inset-0 z-40 bg-black/60 lg:hidden" onClick={close} />
      )}

      {/* Sidebar */}
      <aside className={`fixed top-0 left-0 h-full w-60 z-40 flex flex-col
        border-r border-[var(--border)] bg-[var(--bg-card)]
        transition-transform duration-300
        ${open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Brand */}
        <div className="px-5 py-6 border-b border-[var(--border)]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[var(--brand)] flex items-center justify-center text-[#042f2e] font-bold text-sm">
              估
            </div>
            <div>
              <div className="text-sm font-bold text-[var(--text-primary)] leading-tight">
                {tCommon('appName')}
              </div>
              <div className="text-[10px] text-[var(--text-muted)] mt-0.5">
                {tCommon('appSubtitle')}
              </div>
            </div>
          </div>
        </div>

        {/* Main Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV.map(item => (
            <NavLink
              key={item.href}
              href={item.href}
              label={item.label}
              icon={item.icon}
              isActive={isActive(item.href)}
              onClick={close}
            />
          ))}
        </nav>

        {/* Bottom Nav */}
        <div className="border-t border-[var(--border)]">
          <div className="px-3 py-3 space-y-1">
            {NAV_BOTTOM.map(item => (
              <NavLink
                key={item.href}
                href={item.href}
                label={item.label}
                icon={item.icon}
                isActive={isActive(item.href)}
                onClick={close}
              />
            ))}
          </div>

          {/* Language Switcher */}
          <div className="border-t border-[var(--border)]">
            <LanguageSwitcher />
          </div>

          <div className="px-5 py-2 text-[10px] text-[var(--text-muted)]">
            {tCommon('version')}
          </div>
        </div>
      </aside>
    </>
  )
}
