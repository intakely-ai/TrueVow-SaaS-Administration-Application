'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { formatDate } from '@/lib/utils/formatters'

interface OnboardingTemplate {
  template_id: string
  template_name: string
  plan_slug?: string
  workflow_steps: any[]
  estimated_duration_days?: number
  is_active: boolean
  created_at: string
}

export default function OnboardingTemplatesPage() {
  const [templates, setTemplates] = useState<OnboardingTemplate[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchTemplates()
  }, [])

  async function fetchTemplates() {
    try {
      const response = await fetch('/api/v1/sales/onboarding/templates')
      const data = await response.json()
      setTemplates(data.templates || [])
    } catch (error) {
      console.error('Error fetching templates:', error)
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
          <h1 className="text-2xl font-semibold text-tv-text-primary">Onboarding Templates</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">Create and manage onboarding workflow templates</p>
        </div>
        <button className="rounded-pill bg-tv-accent-primary px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-[#7a3dff]">
          + Create Template
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {templates.map((template) => (
          <div key={template.template_id} className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-sm">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-tv-text-primary">{template.template_name}</h3>
                {template.plan_slug && (
                  <p className="text-xs text-tv-text-secondary mt-1">Plan: {template.plan_slug}</p>
                )}
              </div>
              <span className={`inline-flex rounded-pill px-2 py-0.5 text-xs font-semibold ${
                template.is_active ? 'bg-tv-accent-secondary/10 text-tv-accent-secondary' : 'bg-tv-accent-warning/10 text-tv-accent-warning'
              }`}>
                {template.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-tv-text-secondary">Steps:</span>
                <span className="text-tv-text-primary">{template.workflow_steps?.length || 0}</span>
              </div>
              {template.estimated_duration_days && (
                <div className="flex justify-between">
                  <span className="text-tv-text-secondary">Duration:</span>
                  <span className="text-tv-text-primary">{template.estimated_duration_days} days</span>
                </div>
              )}
            </div>
            <div className="mt-4 pt-4 border-t border-tv-border">
              <Link href={`/sales/onboarding/templates/${template.template_id}`} className="text-tv-accent-primary hover:underline text-xs">
                View Details →
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

