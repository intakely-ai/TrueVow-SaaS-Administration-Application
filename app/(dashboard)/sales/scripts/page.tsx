'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

interface SalesScript {
  script_id: string
  script_name: string
  script_type: string
  script_content: string
  use_case?: string
  is_active: boolean
  created_at: string
}

export default function SalesScriptsPage() {
  const [scripts, setScripts] = useState<SalesScript[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchScripts()
  }, [])

  async function fetchScripts() {
    try {
      const response = await fetch('/api/v1/sales/scripts?is_active=true')
      const data = await response.json()
      setScripts(data.scripts || [])
    } catch (error) {
      console.error('Error fetching scripts:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-tv-accent-primary border-r-transparent"></div>
          <p className="mt-4 text-tv-text-secondary">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">Sales Scripts</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">Manage your sales script library</p>
        </div>
        <button className="rounded-pill bg-tv-accent-primary px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-[#7a3dff]">
          + Create Script
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {scripts.map((script) => (
          <div key={script.script_id} className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-sm">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-tv-text-primary">{script.script_name}</h3>
                <p className="text-xs text-tv-text-secondary mt-1">{script.script_type}</p>
              </div>
              <span className="inline-flex rounded-pill px-2 py-0.5 text-xs font-semibold bg-tv-accent-secondary/10 text-tv-accent-secondary">
                Active
              </span>
            </div>
            {script.use_case && (
              <p className="text-xs text-tv-text-secondary mb-3">{script.use_case}</p>
            )}
            <div className="rounded-lg border border-tv-border bg-tv-bg-primary p-3 mb-4">
              <p className="text-xs text-tv-text-secondary line-clamp-3">
                {script.script_content.substring(0, 150)}...
              </p>
            </div>
            <Link href={`/sales/scripts/${script.script_id}`} className="text-tv-accent-primary hover:underline text-xs">
              View Full Script →
            </Link>
          </div>
        ))}
      </div>
    </div>
  )
}

