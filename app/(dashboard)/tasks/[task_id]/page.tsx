'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { 
  ArrowLeft,
  Clock,
  Users,
  Calendar,
  AlertCircle,
  CheckCircle2,
  MessageSquare,
  Share2,
  Play,
  Pause,
  Square
} from 'lucide-react'
import TaskComments from '@/components/tasks/TaskComments'
import TaskDependencies from '@/components/tasks/TaskDependencies'

interface Task {
  taskId: string
  taskTitle: string
  taskDescription?: string
  taskType: string
  assignedTo: string
  priority: string
  status: string
  dueDate?: string
  allocatedHours?: number
  actualHours: number
  timeRemaining?: number
  isShared: boolean
  relatedModule?: string
  relatedRecordId?: string
  createdAt: string
  updatedAt: string
}

export default function TaskDetailPage() {
  const params = useParams()
  const router = useRouter()
  const taskId = params.task_id as string
  
  const [task, setTask] = useState<Task | null>(null)
  const [loading, setLoading] = useState(true)
  const [comment, setComment] = useState('')
  const [timeLogging, setTimeLogging] = useState(false)
  const [startTime, setStartTime] = useState<Date | null>(null)

  useEffect(() => {
    loadTask()
  }, [taskId])

  async function loadTask() {
    setLoading(true)
    try {
      const res = await fetch(`/api/v1/tasks/${taskId}`)
      if (res.ok) {
        const { task } = await res.json()
        setTask(task)
      }
    } catch (error) {
      console.error('Error loading task:', error)
    } finally {
      setLoading(false)
    }
  }

  async function updateStatus(newStatus: string) {
    try {
      const res = await fetch(`/api/v1/tasks/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      })
      if (res.ok) {
        await loadTask()
      }
    } catch (error) {
      console.error('Error updating status:', error)
    }
  }

  async function startTimeLog() {
    setTimeLogging(true)
    setStartTime(new Date())
  }

  async function stopTimeLog() {
    if (!startTime) return
    
    const duration = (Date.now() - startTime.getTime()) / (1000 * 60) // minutes
    try {
      const res = await fetch(`/api/v1/tasks/${taskId}/time-log`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          startTime: startTime.toISOString(),
          endTime: new Date().toISOString(),
          durationMinutes: Math.round(duration)
        })
      })
      if (res.ok) {
        setTimeLogging(false)
        setStartTime(null)
        await loadTask()
      }
    } catch (error) {
      console.error('Error logging time:', error)
    }
  }

  function getPriorityColor(priority: string) {
    switch (priority) {
      case 'critical': return 'destructive'
      case 'urgent': return 'destructive'
      case 'high': return 'default'
      case 'medium': return 'secondary'
      case 'low': return 'outline'
      default: return 'default'
    }
  }

  if (loading) {
    return <div className="p-6">Loading task...</div>
  }

  if (!task) {
    return <div className="p-6">Task not found</div>
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold">{task.taskTitle}</h1>
          <p className="text-muted-foreground">Task Details</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Description */}
          <Card>
            <CardHeader>
              <CardTitle>Description</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                {task.taskDescription || 'No description provided.'}
              </p>
            </CardContent>
          </Card>

          {/* Time Tracking */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Time Tracking
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Allocated</p>
                  <p className="text-2xl font-bold">{task.allocatedHours?.toFixed(1) || 'N/A'}h</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Actual</p>
                  <p className="text-2xl font-bold">{task.actualHours.toFixed(1)}h</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Remaining</p>
                  <p className={`text-2xl font-bold ${task.timeRemaining && task.timeRemaining < 0 ? 'text-red-600' : ''}`}>
                    {task.timeRemaining?.toFixed(1) || 'N/A'}h
                  </p>
                </div>
              </div>
              
              <div className="flex gap-2">
                {!timeLogging ? (
                  <Button onClick={startTimeLog} variant="outline">
                    <Play className="h-4 w-4 mr-2" />
                    Start Timer
                  </Button>
                ) : (
                  <Button onClick={stopTimeLog} variant="destructive">
                    <Square className="h-4 w-4 mr-2" />
                    Stop Timer
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Comments */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                Comments
              </CardTitle>
            </CardHeader>
            <CardContent>
              <TaskComments taskId={taskId} />
            </CardContent>
          </Card>

          {/* Dependencies */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Share2 className="h-5 w-5" />
                Dependencies
              </CardTitle>
            </CardHeader>
            <CardContent>
              <TaskDependencies taskId={taskId} />
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Status & Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Status & Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground mb-2">Status</p>
                <Badge className="w-full justify-center py-2">{task.status}</Badge>
              </div>
              
              <div className="space-y-2">
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => updateStatus('in_progress')}
                  disabled={task.status === 'in_progress'}
                >
                  Start Work
                </Button>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => updateStatus('blocked')}
                  disabled={task.status === 'blocked'}
                >
                  Mark Blocked
                </Button>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => updateStatus('review')}
                  disabled={task.status === 'review'}
                >
                  Mark for Review
                </Button>
                <Button
                  className="w-full"
                  onClick={() => updateStatus('completed')}
                  disabled={task.status === 'completed'}
                >
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Complete Task
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Task Info */}
          <Card>
            <CardHeader>
              <CardTitle>Task Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Priority</p>
                <Badge variant={getPriorityColor(task.priority)} className="mt-1">
                  {task.priority}
                </Badge>
              </div>
              
              <div>
                <p className="text-sm text-muted-foreground">Type</p>
                <p className="mt-1">{task.taskType}</p>
              </div>
              
              {task.dueDate && (
                <div>
                  <p className="text-sm text-muted-foreground flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    Due Date
                  </p>
                  <p className="mt-1">{new Date(task.dueDate).toLocaleDateString()}</p>
                </div>
              )}
              
              {task.relatedModule && (
                <div>
                  <p className="text-sm text-muted-foreground">Related Module</p>
                  <p className="mt-1">{task.relatedModule}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Collaboration */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Collaboration
              </CardTitle>
            </CardHeader>
            <CardContent>
              {task.isShared ? (
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Task is shared</p>
                  <Button variant="outline" className="w-full">
                    <Share2 className="h-4 w-4 mr-2" />
                    Manage Sharing
                  </Button>
                </div>
              ) : (
                <Button variant="outline" className="w-full">
                  <Share2 className="h-4 w-4 mr-2" />
                  Share Task
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

