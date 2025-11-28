'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'

interface LLMAgent {
  agent_id: string
  agent_name: string
  agent_type: string
  llm_provider: string
  llm_model: string
  system_prompt: string
  agent_persona: any
  capabilities: string[]
  is_active: boolean
}

export default function LLMAgentDetailPage() {
  const params = useParams()
  const agentId = params.agent_id as string

  const [agent, setAgent] = useState<LLMAgent | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (agentId) {
      fetchAgent()
    }
  }, [agentId])

  async function fetchAgent() {
    try {
      const response = await fetch(`/api/v1/sales/llm/agents/${agentId}`)
      const data = await response.json()
      setAgent(data.agent)
    } catch (error) {
      console.error('Error fetching agent:', error)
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

  if (!agent) {
    return (
      <div className="text-center py-12">
        <p className="text-tv-text-secondary">Agent not found</p>
        <Link href="/sales/llm-agents" className="text-tv-accent-primary hover:underline mt-4 inline-block">
          ← Back to Agents
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <Link href="/sales/llm-agents" className="text-tv-text-secondary hover:text-tv-text-primary">
          ← Back
        </Link>
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">{agent.agent_name}</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">{agent.agent_type.toUpperCase()} Agent</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-tv-text-primary mb-4">Configuration</h2>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-tv-text-secondary">Provider:</span>
              <span className="text-tv-text-primary">{agent.llm_provider}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-tv-text-secondary">Model:</span>
              <span className="text-tv-text-primary">{agent.llm_model}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-tv-text-secondary">Status:</span>
              <span className={`inline-flex rounded-pill px-2 py-0.5 text-xs font-semibold ${
                agent.is_active ? 'bg-tv-accent-secondary/10 text-tv-accent-secondary' : 'bg-tv-accent-warning/10 text-tv-accent-warning'
              }`}>
                {agent.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-tv-text-primary mb-4">Capabilities</h2>
          <div className="flex flex-wrap gap-2">
            {agent.capabilities && agent.capabilities.length > 0 ? (
              agent.capabilities.map((cap, idx) => (
                <span key={idx} className="inline-flex rounded-pill px-2 py-1 text-xs font-medium bg-tv-accent-primary/10 text-tv-accent-primary">
                  {cap}
                </span>
              ))
            ) : (
              <span className="text-sm text-tv-text-secondary">No capabilities defined</span>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-tv-text-primary mb-4">System Prompt</h2>
        <div className="rounded-lg border border-tv-border bg-tv-bg-primary p-4">
          <pre className="text-sm text-tv-text-primary whitespace-pre-wrap">{agent.system_prompt}</pre>
        </div>
      </div>
    </div>
  )
}

