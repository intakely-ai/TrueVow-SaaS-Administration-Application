'use client'

import { adminSupabase } from '@/lib/supabaseClient'
import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import { ThemeToggle } from '@/components/theme/ThemeToggle'

export function Header() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)

  useEffect(() => {
    adminSupabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user)
    })
  }, [])

  async function handleSignOut() {
    await adminSupabase.auth.signOut()
    router.push('/login')
  }

  return (
    <header className="bg-tv-bg-secondary border-b border-tv-border">
      <div className="flex items-center justify-between h-16 px-6">
        <div className="flex items-center">
          <h2 className="text-lg font-semibold text-tv-text-primary">
            SaaS Administration Dashboard
          </h2>
        </div>
        <div className="flex items-center space-x-4">
          <ThemeToggle />
          {user && (
            <div className="flex items-center space-x-3">
              <div className="text-right">
                <p className="text-sm font-medium text-tv-text-primary">{user.email}</p>
                <p className="text-xs text-tv-text-secondary">Admin User</p>
              </div>
              <button
                onClick={handleSignOut}
                className="px-4 py-2 text-sm font-medium text-tv-text-primary bg-tv-bg-primary border border-tv-border rounded-lg hover:bg-tv-bg-secondary transition-colors"
              >
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
