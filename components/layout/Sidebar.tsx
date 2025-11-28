'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils/cn'

const navigation = [
  { name: 'Dashboard', href: '/', icon: '📊' },
  { name: 'Leads & Pipeline', href: '/leads', icon: '🧭' },
  { name: 'Sales', href: '/sales', icon: '💰' },
  { name: 'Marketing', href: '/marketing', icon: '📢' },
  { name: 'Tenants', href: '/tenants', icon: '🏢' },
  { name: 'Companies', href: '/companies', icon: '🏬' },
  { name: 'Contacts & Relationships', href: '/contacts', icon: '👥' },
  { name: 'Appointments & Schedule', href: '/appointments', icon: '📅' },
  { name: 'Customer Success', href: '/customer-success', icon: '🎯' },
  { name: 'Customer Support', href: '/customer-support', icon: '🎧' },
  { name: 'Organization', href: '/organization', icon: '🏛️' },
  { name: 'Modules', href: '/modules', icon: '🧩' },
  { name: 'Billing', href: '/billing', icon: '💳' },
  { name: 'Timesheet', href: '/timesheet', icon: '⏱️' },
  { name: 'Analytics', href: '/analytics', icon: '📈' },
  { name: 'Settings', href: '/settings', icon: '⚙️' },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <div className="flex flex-col w-64 bg-tv-bg-secondary border-r border-tv-border">
      <div className="flex items-center h-16 px-6 border-b border-tv-border">
        <h1 className="text-xl font-bold text-tv-text-primary">TrueVow Admin</h1>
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
                  ? 'bg-tv-accent-primary/15 text-tv-accent-primary shadow-sm'
                  : 'text-tv-text-secondary hover:bg-tv-bg-primary hover:text-tv-text-primary'
              )}
            >
              <span className="mr-3 text-lg">{item.icon}</span>
              {item.name}
            </Link>
          )
        })}
      </nav>
      <div className="p-4 border-t border-tv-border">
        <p className="text-xs text-tv-text-secondary">Version 1.0.0</p>
      </div>
    </div>
  )
}
