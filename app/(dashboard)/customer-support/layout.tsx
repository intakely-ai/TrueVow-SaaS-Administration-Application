'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { cn } from '@/lib/utils/cn'

const subNavigation = [
  { name: 'Inbox', href: '/customer-support/inbox', icon: '📥' },
  { name: 'SLA Dashboard', href: '/customer-support/sla/dashboard', icon: '⏱️' },
  { name: 'SLA Policies', href: '/customer-support/sla/policies', icon: '📋' },
  { name: 'CS Territories', href: '/customer-support/cs-territories', icon: '🗺️' },
  { name: 'AI Capabilities', href: '/customer-support/ai-capabilities', icon: '🤖' },
  { name: 'Workflows', href: '/customer-support/workflows', icon: '🔄' },
  { name: 'Automation Rules', href: '/customer-support/automation', icon: '⚙️' },
  { name: 'Knowledge Base', href: '/customer-support/knowledge-base', icon: '📚' },
  { name: 'Activity Feed', href: '/customer-support/activity-feed', icon: '📊' },
  { name: 'Team Performance', href: '/customer-support/team-performance', icon: '👥' },
  { name: 'Team Channels', href: '/team-chat', icon: '💬' },
]

export default function CustomerSupportLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()

  return (
    <div className="flex h-full">
      {/* Sub-navigation sidebar */}
      <div className="w-64 bg-tv-bg-secondary border-r border-tv-border p-4">
        <h2 className="text-sm font-semibold text-tv-text-secondary mb-4 px-2">Customer Support</h2>
        <nav className="space-y-1">
          {subNavigation.map((item) => {
            const isActive = pathname === item.href || pathname?.startsWith(item.href + '/')
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  'flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors',
                  isActive
                    ? 'bg-tv-accent-primary/15 text-tv-accent-primary'
                    : 'text-tv-text-secondary hover:bg-tv-bg-primary hover:text-tv-text-primary'
                )}
              >
                <span className="mr-2">{item.icon}</span>
                {item.name}
              </Link>
            )
          })}
        </nav>
      </div>
      {/* Main content */}
      <div className="flex-1 overflow-auto">
        {children}
      </div>
    </div>
  )
}

