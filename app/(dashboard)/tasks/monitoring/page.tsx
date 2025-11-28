'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { AlertCircle, TrendingUp, Clock, User } from 'lucide-react'

interface EscalatedTask {
  taskId: string
  taskTitle: string
  escalationReason: string
  escalationLevel: number
  escalatedFrom?: string
  escalatedTo?: string
  escalatedAt: string
  status: string
}

export default function TaskMonitoringPage() {
  const [escalatedTasks, setEscalatedTasks] = useState<EscalatedTask[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadEscalatedTasks()
  }, [])

  async function loadEscalatedTasks() {
    setLoading(true)
    try {
      const res = await fetch('/api/v1/tasks/escalated')
      if (res.ok) {
        const { tasks } = await res.json()
        setEscalatedTasks(tasks)
      }
    } catch (error) {
      console.error('Error loading escalated tasks:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <div className="p-6">Loading monitoring data...</div>
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Task Monitoring</h1>
        <p className="text-muted-foreground">Monitor escalated tasks and system alerts</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Active Escalations</p>
                <p className="text-2xl font-bold text-yellow-600">
                  {escalatedTasks.filter(t => t.status === 'active').length}
                </p>
              </div>
              <AlertCircle className="h-8 w-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Resolved Today</p>
                <p className="text-2xl font-bold text-green-600">
                  {escalatedTasks.filter(t => t.status === 'resolved').length}
                </p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Escalations</p>
                <p className="text-2xl font-bold">{escalatedTasks.length}</p>
              </div>
              <Clock className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Escalated Tasks */}
      <Card>
        <CardHeader>
          <CardTitle>Escalated Tasks</CardTitle>
          <CardDescription>Tasks that have been escalated by the monitoring agent</CardDescription>
        </CardHeader>
        <CardContent>
          {escalatedTasks.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <AlertCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No escalated tasks at this time</p>
            </div>
          ) : (
            <div className="space-y-4">
              {escalatedTasks.map((task) => (
                <div
                  key={task.taskId}
                  className="border rounded-lg p-4 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-semibold">{task.taskTitle}</h3>
                        <Badge variant={task.escalationLevel > 1 ? 'destructive' : 'default'}>
                          Level {task.escalationLevel}
                        </Badge>
                        <Badge variant={task.status === 'active' ? 'default' : 'secondary'}>
                          {task.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">
                        Reason: {task.escalationReason}
                      </p>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {new Date(task.escalatedAt).toLocaleString()}
                        </div>
                        {task.escalatedTo && (
                          <div className="flex items-center gap-1">
                            <User className="h-3 w-3" />
                            Escalated to: {task.escalatedTo}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

