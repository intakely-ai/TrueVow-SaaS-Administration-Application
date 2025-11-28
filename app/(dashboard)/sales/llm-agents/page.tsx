'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

interface LLMAgent {
  agent_id: string
  agent_name: string
  agent_type: string
  llm_provider: string
  llm_model: string
  is_active: boolean
  created_at: string
}

export default function LLMAgentsPage() {
  const [agents, setAgents] = useState<LLMAgent[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchAgents()
  }, [])

  async function fetchAgents() {
    try {
      const response = await fetch('/api/v1/sales/llm/agents?is_active=true')
      const data = await response.json()
      setAgents(data.agents || [])
    } catch (error) {
      console.error('Error fetching LLM agents:', error)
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
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">
            LLM Sales Agents
          </h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Configure and manage AI-powered BDR/SDR agents
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            href="/sales/llm-agents/performance"
            className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
          >
            Performance
          </Link>
          <button className="rounded-pill bg-tv-accent-primary px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-[#7a3dff]">
            + Create Agent
          </button>
        </div>
      </div>

      {/* Agents Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {agents.length > 0 ? (
          agents.map((agent) => (
            <div
              key={agent.agent_id}
              className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-sm hover:border-tv-accent-primary/50 transition-colors"
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-tv-text-primary">
                    {agent.agent_name}
                  </h3>
                  <p className="text-xs text-tv-text-secondary mt-1">
                    {agent.agent_type.toUpperCase()} Agent
                  </p>
                </div>
                <span className="inline-flex rounded-pill px-2 py-0.5 text-xs font-semibold bg-tv-accent-secondary/10 text-tv-accent-secondary">
                  Active
                </span>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-tv-text-secondary">Provider:</span>
                  <span className="text-tv-text-primary">{agent.llm_provider}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-tv-text-secondary">Model:</span>
                  <span className="text-tv-text-primary">{agent.llm_model}</span>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-tv-border">
                <Link
                  href={`/sales/llm-agents/${agent.agent_id}`}
                  className="text-tv-accent-primary hover:underline text-xs"
                >
                  View Details →
                </Link>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-full text-center py-12 text-tv-text-secondary">
            No LLM agents configured. Create your first agent to get started.
          </div>
        )}
      </div>
    </div>
  )
}

