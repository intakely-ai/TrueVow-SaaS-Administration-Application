'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

interface EmailTemplate {
  template_id: string
  template_name: string
  template_subject?: string
  template_body: string
  template_type: 'canned_response' | 'email_template' | 'macro'
  category?: string
  tags?: string[]
  variables?: string[]
  usage_count: number
}

interface EmailTemplateSelectorProps {
  onSelect: (template: EmailTemplate) => void
  onClose: () => void
  ticketData?: {
    ticket_number?: string
    customer_name?: string
    customer_email?: string
    agent_name?: string
  }
}

export default function EmailTemplateSelector({ onSelect, onClose, ticketData }: EmailTemplateSelectorProps) {
  const [templates, setTemplates] = useState<EmailTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<string>('')
  const [categories, setCategories] = useState<string[]>([])

  useEffect(() => {
    fetchTemplates()
  }, [category])

  async function fetchTemplates() {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (category) params.append('category', category)
      if (search) params.append('search', search)

      const response = await fetch(`/api/v1/support/templates?${params.toString()}`)
      if (!response.ok) throw new Error('Failed to fetch templates')
      const data = await response.json()

      setTemplates(data.templates || [])

      // Extract unique categories
      const uniqueCategories = [...new Set((data.templates || []).map((t: EmailTemplate) => t.category).filter(Boolean))]
      setCategories(uniqueCategories as string[])
    } catch (error: any) {
      console.error('Error fetching templates:', error)
    } finally {
      setLoading(false)
    }
  }

  function replaceVariables(text: string): string {
    if (!ticketData) return text

    return text
      .replace(/\{\{customer_name\}\}/g, ticketData.customer_name || 'Customer')
      .replace(/\{\{ticket_number\}\}/g, ticketData.ticket_number || 'TICKET')
      .replace(/\{\{agent_name\}\}/g, ticketData.agent_name || 'Support Agent')
      .replace(/\{\{customer_email\}\}/g, ticketData.customer_email || 'customer@example.com')
  }

  function handleSelect(template: EmailTemplate) {
    // Replace variables in template
    const processedTemplate = {
      ...template,
      template_subject: template.template_subject ? replaceVariables(template.template_subject) : undefined,
      template_body: replaceVariables(template.template_body),
    }

    // Track usage
    fetch(`/api/v1/support/templates/${template.template_id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        usage_count: template.usage_count + 1,
        last_used_at: new Date().toISOString(),
      }),
    }).catch(console.error)

    onSelect(processedTemplate)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div
        className="rounded-lg border border-tv-border bg-tv-bg-primary p-6 max-w-2xl w-full mx-4 max-h-[80vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-tv-text-primary">Email Templates</h2>
          <button
            onClick={onClose}
            className="text-tv-text-secondary hover:text-tv-text-primary"
          >
            ✕
          </button>
        </div>

        {/* Search & Filters */}
        <div className="mb-4 space-y-2">
          <input
            type="text"
            placeholder="Search templates..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              if (e.target.value) {
                fetchTemplates()
              }
            }}
            className="w-full rounded-lg border border-tv-border bg-tv-bg-secondary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
          />
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => setCategory('')}
              className={`rounded-pill border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                !category
                  ? 'border-tv-accent-primary bg-tv-accent-primary/15 text-tv-accent-primary'
                  : 'border-tv-border bg-tv-bg-primary text-tv-text-secondary hover:bg-tv-bg-secondary'
              }`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`rounded-pill border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  category === cat
                    ? 'border-tv-accent-primary bg-tv-accent-primary/15 text-tv-accent-primary'
                    : 'border-tv-border bg-tv-bg-primary text-tv-text-secondary hover:bg-tv-bg-secondary'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Templates List */}
        <div className="flex-1 overflow-y-auto space-y-2">
          {loading ? (
            <div className="text-center py-8 text-sm text-tv-text-secondary">Loading templates...</div>
          ) : templates.length === 0 ? (
            <div className="text-center py-8 text-sm text-tv-text-secondary">No templates found</div>
          ) : (
            templates.map((template) => (
              <button
                key={template.template_id}
                onClick={() => handleSelect(template)}
                className="w-full text-left rounded-lg border border-tv-border bg-tv-bg-secondary p-3 hover:bg-tv-bg-primary hover:border-tv-accent-primary/30 transition-colors"
              >
                <div className="flex items-start justify-between mb-1">
                  <div className="flex-1">
                    <h3 className="text-sm font-semibold text-tv-text-primary">{template.template_name}</h3>
                    {template.template_subject && (
                      <p className="text-xs text-tv-text-secondary mt-1">Subject: {template.template_subject}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 ml-2">
                    {template.category && (
                      <span className="rounded-pill bg-tv-bg-primary px-2 py-1 text-[10px] font-medium text-tv-text-secondary">
                        {template.category}
                      </span>
                    )}
                    <span className="text-[10px] text-tv-text-secondary">
                      Used {template.usage_count}×
                    </span>
                  </div>
                </div>
                <p className="text-xs text-tv-text-secondary line-clamp-2 mt-1">
                  {template.template_body.substring(0, 150)}...
                </p>
                {template.variables && template.variables.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {template.variables.map((varName) => (
                      <span
                        key={varName}
                        className="rounded-pill bg-tv-accent-primary/20 border border-tv-accent-primary/30 px-1.5 py-[2px] text-[9px] font-medium text-tv-accent-primary"
                      >
                        {`{{${varName}}}`}
                      </span>
                    ))}
                  </div>
                )}
              </button>
            ))
          )}
        </div>

        <div className="mt-4 pt-4 border-t border-tv-border flex items-center justify-between">
          <Link
            href="/customer-support/templates"
            className="text-xs text-tv-accent-primary hover:underline"
          >
            Manage Templates →
          </Link>
          <button
            onClick={onClose}
            className="rounded-lg border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}

