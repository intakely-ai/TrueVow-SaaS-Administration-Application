'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils/cn'

const navigation = [
  { name: 'Dashboard', href: '/', icon: '📊' },
  { name: 'Leads & Pipeline', href: '/leads', icon: '🧭' },
  { name: 'Tenants', href: '/tenants', icon: '🏢' },
  { name: 'Companies', href: '/companies', icon: '🏬' },
  { name: 'Contacts & Relationships', href: '/contacts', icon: '👥' },
  { name: 'Modules', href: '/modules', icon: '🧩' },
  { name: 'Billing', href: '/billing', icon: '💳' },
  { name: 'Analytics', href: '/analytics', icon: '📈' },
  { name: 'Settings', href: '/settings', icon: '⚙️' },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <div className="flex flex-col w-64 bg-background-secondary border-r border-border theme-transition">
      <div className="flex items-center h-16 px-6 border-b border-border">
        <h1 className="text-xl font-bold text-foreground">TrueVow Admin</h1>
      </div>
      <nav className="flex-1 px-4 py-6 space-y-1">
        {navigation.map((item) => {
          const isActive = pathname === item.href || pathname?.startsWith(item.href + '/')
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                'flex items-center px-4 py-2.5 text-sm font-medium rounded-lg transition-all duration-200',
                isActive
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-foreground-secondary hover:bg-accent hover:text-foreground'
              )}
            >
              <span className="mr-3 text-lg">{item.icon}</span>
              {item.name}
            </Link>
          )
        })}
      </nav>
      <div className="p-4 border-t border-border">
        <p className="text-xs text-foreground-muted">Version 1.0.0</p>
      </div>
    </div>
  )
}
