'use client'

import { useState } from 'react'
import Link from 'next/link'

interface Task {
  id: string
  title: string
  description?: string
  status: 'todo' | 'in_progress' | 'completed' | 'cancelled'
  priority: 'low' | 'medium' | 'high' | 'urgent'
  assignedTo?: string
  createdBy: string
  dueDate?: string
  completedAt?: string
  relatedEntityType?: 'tenant' | 'lead' | 'contact' | 'ticket'
  relatedEntityId?: string
  tags: string[]
  createdAt: string
}

const MOCK_TASKS: Task[] = [
  {
    id: 'task-1',
    title: 'Follow up with Metro Legal Services on onboarding',
    description: 'Schedule demo call for advanced features',
    status: 'in_progress',
    priority: 'high',
    assignedTo: 'Alex',
    createdBy: 'System',
    dueDate: '2025-01-25',
    relatedEntityType: 'tenant',
    relatedEntityId: 'tenant-1',
    tags: ['onboarding', 'demo'],
    createdAt: '2025-01-18T10:00:00Z',
  },
  {
    id: 'task-2',
    title: 'Review billing dispute DIS-2025-002',
    description: 'Coastal Law Firm - duplicate charge claim',
    status: 'todo',
    priority: 'medium',
    assignedTo: 'Billing Team',
    createdBy: 'System',
    dueDate: '2025-01-22',
    relatedEntityType: 'ticket',
    relatedEntityId: 'ticket-2',
    tags: ['billing', 'dispute'],
    createdAt: '2025-01-19T09:00:00Z',
  },
  {
    id: 'task-3',
    title: 'Send welcome email to new tenant',
    status: 'completed',
    priority: 'low',
    assignedTo: 'Support Team',
    createdBy: 'System',
    completedAt: '2025-01-15T16:00:00Z',
    relatedEntityType: 'tenant',
    relatedEntityId: 'tenant-3',
    tags: ['onboarding', 'email'],
    createdAt: '2025-01-15T10:00:00Z',
  },
]

export default function TaskManagementPage() {
  const [selectedStatus, setSelectedStatus] = useState<string>('all')
  const [selectedPriority, setSelectedPriority] = useState<string>('all')

  const filteredTasks = MOCK_TASKS.filter((t) => {
    const statusMatch = selectedStatus === 'all' || t.status === selectedStatus
    const priorityMatch = selectedPriority === 'all' || t.priority === selectedPriority
    return statusMatch && priorityMatch
  })

  const todoTasks = MOCK_TASKS.filter((t) => t.status === 'todo').length
  const inProgressTasks = MOCK_TASKS.filter((t) => t.status === 'in_progress').length
  const completedTasks = MOCK_TASKS.filter((t) => t.status === 'completed').length
  const overdueTasks = MOCK_TASKS.filter((t) => {
    if (!t.dueDate || t.status === 'completed') return false
    return new Date(t.dueDate) < new Date() && t.status !== 'completed'
  }).length

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">Task Management</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Create, assign, and track tasks across tenants, leads, contacts, and support tickets.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
            Last 30 days
          </button>
          <button className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md">
            + Create Task
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">To Do</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{todoTasks}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">In Progress</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{inProgressTasks}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Completed</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{completedTasks}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Overdue</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{overdueTasks}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <div className="flex gap-2">
          <span className="text-xs font-medium text-tv-text-secondary">Status:</span>
          {['all', 'todo', 'in_progress', 'completed', 'cancelled'].map((status) => (
            <button
              key={status}
              onClick={() => setSelectedStatus(status)}
              className={`rounded-pill border px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedStatus === status
                  ? 'border-tv-accent-primary bg-tv-accent-primary/15 text-tv-accent-primary'
                  : 'border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
              }`}
            >
              {status === 'all' ? 'All' : status === 'in_progress' ? 'In Progress' : status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <span className="text-xs font-medium text-tv-text-secondary">Priority:</span>
          {['all', 'low', 'medium', 'high', 'urgent'].map((priority) => (
            <button
              key={priority}
              onClick={() => setSelectedPriority(priority)}
              className={`rounded-pill border px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedPriority === priority
                  ? 'border-tv-accent-primary bg-tv-accent-primary/15 text-tv-accent-primary'
                  : 'border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
              }`}
            >
              {priority === 'all' ? 'All' : priority.charAt(0).toUpperCase() + priority.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Tasks Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-tv-text-primary">Tasks</h2>
          <div className="flex gap-2">
            <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
              Filter
            </button>
            <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
              Export
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-xs">
            <thead className="bg-tv-bg-primary/60">
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Task</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Status</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Priority</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Assigned To</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Due Date</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Tags</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredTasks.map((task, idx) => {
                const statusColor =
                  task.status === 'completed'
                    ? 'bg-emerald-500/10 text-emerald-300'
                    : task.status === 'in_progress'
                    ? 'bg-tv-accent-primary/10 text-tv-accent-primary'
                    : task.status === 'cancelled'
                    ? 'bg-tv-bg-primary text-tv-text-secondary'
                    : 'bg-blue-500/10 text-blue-300'
                const priorityColor =
                  task.priority === 'urgent'
                    ? 'bg-red-500/10 text-red-300'
                    : task.priority === 'high'
                    ? 'bg-tv-accent-warning/10 text-tv-accent-warning'
                    : task.priority === 'medium'
                    ? 'bg-blue-500/10 text-blue-300'
                    : 'bg-tv-bg-primary text-tv-text-secondary'
                const isOverdue =
                  task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'completed'
                return (
                  <tr
                    key={task.id}
                    className={`border-t border-tv-border ${
                      idx % 2 === 0 ? 'bg-tv-bg-primary' : 'bg-tv-bg-secondary/60'
                    } hover:bg-tv-bg-secondary ${isOverdue ? 'bg-red-500/5' : ''}`}
                  >
                    <td className="px-4 py-3">
                      <div>
                        <p className="font-medium text-tv-text-primary">{task.title}</p>
                        {task.description && (
                          <p className="mt-1 text-[11px] text-tv-text-secondary">{task.description}</p>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${statusColor}`}>
                        {task.status === 'in_progress' ? 'In Progress' : task.status === 'todo' ? 'To Do' : task.status.charAt(0).toUpperCase() + task.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${priorityColor}`}>
                        {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary">{task.assignedTo || 'Unassigned'}</td>
                    <td className="px-4 py-3">
                      {task.dueDate ? (
                        <span className={isOverdue ? 'font-medium text-red-300' : 'text-tv-text-secondary'}>
                          {new Date(task.dueDate).toLocaleDateString()}
                        </span>
                      ) : (
                        <span className="text-tv-text-secondary/50">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {task.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded bg-tv-bg-primary px-1.5 py-0.5 text-[10px] text-tv-text-secondary"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                        View
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

