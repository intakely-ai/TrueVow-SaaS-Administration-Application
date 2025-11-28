'use client'

import Link from 'next/link'

interface ScriptNode {
  id: string
  type: 'prompt' | 'condition' | 'action' | 'endpoint'
  name: string
  content: string
  nextNodeId?: string
}

interface FSMState {
  id: string
  name: string
  description: string
  nodes: ScriptNode[]
}

const MOCK_FSM_STATES: FSMState[] = [
  {
    id: 'state-1',
    name: 'Greeting',
    description: 'Initial greeting and introduction',
    nodes: [
      {
        id: 'node-1',
        type: 'prompt',
        name: 'Welcome Message',
        content: 'Hello, thank you for calling [Firm Name]. How can I help you today?',
        nextNodeId: 'node-2',
      },
      {
        id: 'node-2',
        type: 'condition',
        name: 'Check Intent',
        content: 'If caller mentions "injury" or "accident", route to Personal Injury flow',
        nextNodeId: 'node-3',
      },
    ],
  },
  {
    id: 'state-2',
    name: 'Qualification',
    description: 'Qualify the lead based on criteria',
    nodes: [
      {
        id: 'node-3',
        type: 'prompt',
        name: 'Qualification Questions',
        content: 'Can you tell me more about your situation?',
        nextNodeId: 'node-4',
      },
    ],
  },
]

export default function AgentScriptBuilderPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/tenants" className="text-xs text-tv-text-secondary hover:text-tv-text-primary">
              Tenants
            </Link>
            <span className="text-xs text-tv-text-secondary">/</span>
            <span className="text-xs font-medium text-tv-text-primary">Agent Script Builder</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-tv-text-primary">FSM Script Builder</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Build deterministic FSM scripts for intake flows. No generative AI - all logic is pre-scripted and
            auditable.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
            Save Draft
          </button>
          <button className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md">
            Deploy Script
          </button>
        </div>
      </div>

      {/* Compliance Banner */}
      <div className="rounded-lg border border-tv-accent-primary/30 bg-tv-accent-primary/10 p-4">
        <div className="flex items-start gap-3">
          <span className="text-lg">⚙️</span>
          <div className="flex-1">
            <h3 className="text-sm font-semibold text-tv-text-primary">Deterministic FSM Only</h3>
            <p className="mt-1 text-xs text-tv-text-secondary">
              All scripts use pre-defined states, conditions, and actions. No generative AI, LLMs, or ML. Every
              transition is auditable and compliant.
            </p>
          </div>
        </div>
      </div>

      {/* FSM States */}
      <div className="space-y-4">
        {MOCK_FSM_STATES.map((state) => (
          <div key={state.id} className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-tv-text-primary">{state.name}</h3>
                <p className="mt-1 text-xs text-tv-text-secondary">{state.description}</p>
              </div>
              <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                Edit State
              </button>
            </div>
            <div className="space-y-2">
              {state.nodes.map((node) => {
                const nodeColor =
                  node.type === 'prompt'
                    ? 'bg-blue-500/10 text-blue-300'
                    : node.type === 'condition'
                    ? 'bg-purple-500/10 text-purple-300'
                    : node.type === 'action'
                    ? 'bg-emerald-500/10 text-emerald-300'
                    : 'bg-tv-accent-primary/10 text-tv-accent-primary'
                return (
                  <div
                    key={node.id}
                    className="rounded-lg border border-tv-border bg-tv-bg-primary p-4"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${nodeColor}`}>
                            {node.type.charAt(0).toUpperCase() + node.type.slice(1)}
                          </span>
                          <span className="font-medium text-tv-text-primary">{node.name}</span>
                        </div>
                        <p className="mt-2 text-xs text-tv-text-secondary">{node.content}</p>
                      </div>
                      <button className="ml-4 rounded-pill border border-tv-border bg-tv-bg-secondary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
                        Edit
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
          + Add New State
        </button>
      </div>
    </div>
  )
}

