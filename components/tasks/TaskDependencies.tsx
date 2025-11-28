'use client'

import { useState, useEffect } from 'react'
import { Link2, Plus, X, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

interface Dependency {
  dependencyId: string
  taskId: string
  dependsOnTaskId: string
  dependsOnTaskTitle: string
  dependsOnTaskStatus: string
  dependencyType: 'blocks' | 'blocked_by' | 'related'
}

interface TaskDependenciesProps {
  taskId: string
}

export default function TaskDependencies({ taskId }: TaskDependenciesProps) {
  const [dependencies, setDependencies] = useState<Dependency[]>([])
  const [availableTasks, setAvailableTasks] = useState<any[]>([])
  const [showAddForm, setShowAddForm] = useState(false)
  const [selectedTaskId, setSelectedTaskId] = useState('')
  const [dependencyType, setDependencyType] = useState<'blocks' | 'blocked_by' | 'related'>('blocks')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadDependencies()
    loadAvailableTasks()
  }, [taskId])

  async function loadDependencies() {
    setLoading(true)
    try {
      const res = await fetch(`/api/v1/tasks/${taskId}/dependencies`)
      if (res.ok) {
        const { dependencies } = await res.json()
        setDependencies(dependencies || [])
      }
    } catch (error) {
      console.error('Error loading dependencies:', error)
    } finally {
      setLoading(false)
    }
  }

  async function loadAvailableTasks() {
    try {
      const res = await fetch('/api/v1/tasks')
      if (res.ok) {
        const { tasks } = await res.json()
        // Filter out current task
        setAvailableTasks((tasks || []).filter((t: any) => t.taskId !== taskId))
      }
    } catch (error) {
      console.error('Error loading tasks:', error)
    }
  }

  async function handleAdd() {
    if (!selectedTaskId) return

    setSaving(true)
    try {
      const res = await fetch(`/api/v1/tasks/${taskId}/dependencies`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dependsOnTaskId: selectedTaskId,
          dependencyType,
        }),
      })

      if (!res.ok) {
        throw new Error('Failed to add dependency')
      }

      setSelectedTaskId('')
      setDependencyType('blocks')
      setShowAddForm(false)
      await loadDependencies()
    } catch (error) {
      console.error('Error adding dependency:', error)
      alert('Failed to add dependency')
    } finally {
      setSaving(false)
    }
  }

  async function handleRemove(dependencyId: string) {
    try {
      const res = await fetch(`/api/v1/tasks/${taskId}/dependencies/${dependencyId}`, {
        method: 'DELETE',
      })

      if (!res.ok) {
        throw new Error('Failed to remove dependency')
      }

      await loadDependencies()
    } catch (error) {
      console.error('Error removing dependency:', error)
      alert('Failed to remove dependency')
    }
  }

  function getStatusColor(status: string) {
    switch (status) {
      case 'completed': return 'bg-green-500'
      case 'in_progress': return 'bg-blue-500'
      case 'blocked': return 'bg-red-500'
      default: return 'bg-gray-500'
    }
  }

  function getDependencyTypeLabel(type: string) {
    switch (type) {
      case 'blocks': return 'Blocks'
      case 'blocked_by': return 'Blocked By'
      case 'related': return 'Related To'
      default: return type
    }
  }

  if (loading) {
    return <div className="text-sm text-tv-text-secondary">Loading dependencies...</div>
  }

  return (
    <div className="space-y-4">
      {/* Dependencies List */}
      <div className="space-y-2">
        {dependencies.length === 0 ? (
          <div className="text-center py-4 text-sm text-tv-text-secondary">
            No dependencies. This task is independent.
          </div>
        ) : (
          dependencies.map((dep) => (
            <Card key={dep.dependencyId} className="bg-tv-bg-secondary border-tv-border">
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 flex-1">
                    <Link2 className="h-4 w-4 text-tv-text-secondary" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">
                          {getDependencyTypeLabel(dep.dependencyType)}
                        </Badge>
                        <a
                          href={`/tasks/${dep.dependsOnTaskId}`}
                          className="font-medium text-tv-text-primary hover:text-tv-accent-primary truncate"
                        >
                          {dep.dependsOnTaskTitle}
                        </a>
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <span
                          className={`inline-block w-2 h-2 rounded-full ${getStatusColor(dep.dependsOnTaskStatus)}`}
                        />
                        <span className="text-xs text-tv-text-secondary capitalize">
                          {dep.dependsOnTaskStatus.replace('_', ' ')}
                        </span>
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemove(dep.dependencyId)}
                    className="text-tv-text-secondary hover:text-tv-text-primary"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Add Dependency Form */}
      {showAddForm ? (
        <Card className="bg-tv-bg-secondary border-tv-border">
          <CardContent className="p-4">
            <div className="space-y-3">
              <div>
                <label className="text-sm text-tv-text-secondary mb-1 block">Task</label>
                <Select value={selectedTaskId} onValueChange={setSelectedTaskId}>
                  <SelectTrigger className="bg-tv-bg-primary border-tv-border text-tv-text-primary">
                    <SelectValue placeholder="Select a task" />
                  </SelectTrigger>
                  <SelectContent className="bg-tv-bg-primary border-tv-border text-tv-text-primary">
                    {availableTasks.map((task) => (
                      <SelectItem key={task.taskId} value={task.taskId}>
                        {task.taskTitle}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm text-tv-text-secondary mb-1 block">Relationship</label>
                <Select value={dependencyType} onValueChange={(v: any) => setDependencyType(v)}>
                  <SelectTrigger className="bg-tv-bg-primary border-tv-border text-tv-text-primary">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-tv-bg-primary border-tv-border text-tv-text-primary">
                    <SelectItem value="blocks">Blocks (this task blocks the other)</SelectItem>
                    <SelectItem value="blocked_by">Blocked By (this task is blocked by the other)</SelectItem>
                    <SelectItem value="related">Related To (just related, no blocking)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={handleAdd}
                  disabled={saving || !selectedTaskId}
                  className="bg-tv-accent-primary hover:bg-tv-accent-primary/90"
                  size="sm"
                >
                  {saving ? 'Adding...' : 'Add Dependency'}
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setShowAddForm(false)
                    setSelectedTaskId('')
                  }}
                  size="sm"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Button
          onClick={() => setShowAddForm(true)}
          variant="outline"
          className="w-full border-tv-border text-tv-text-secondary hover:bg-tv-bg-secondary"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Dependency
        </Button>
      )}
    </div>
  )
}

