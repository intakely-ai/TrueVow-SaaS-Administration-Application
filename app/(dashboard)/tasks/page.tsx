'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { 
  Plus, 
  Filter, 
  Search, 
  Clock, 
  Users, 
  AlertCircle, 
  CheckCircle2, 
  XCircle,
  TrendingUp,
  Calendar,
  User
} from 'lucide-react'
import TaskCreationForm from '@/components/tasks/TaskCreationForm'

interface Task {
  taskId: string
  taskTitle: string
  taskDescription?: string
  taskType: string
  assignedTo: string
  priority: 'low' | 'medium' | 'high' | 'urgent' | 'critical'
  status: 'pending' | 'assigned' | 'in_progress' | 'blocked' | 'review' | 'completed' | 'cancelled' | 'escalated'
  dueDate?: string
  allocatedHours?: number
  actualHours: number
  timeRemaining?: number
  isShared: boolean
  relatedModule?: string
  createdAt: string
}

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [priorityFilter, setPriorityFilter] = useState<string>('all')
  const [viewMode, setViewMode] = useState<'list' | 'board'>('board')
  const [showCreateForm, setShowCreateForm] = useState(false)

  useEffect(() => {
    loadTasks()
  }, [statusFilter, priorityFilter])

  async function loadTasks() {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (statusFilter !== 'all') params.append('status', statusFilter)
      if (priorityFilter !== 'all') params.append('priority', priorityFilter)

      const res = await fetch(`/api/v1/tasks?${params.toString()}`)
      if (res.ok) {
        const { tasks } = await res.json()
        setTasks(tasks)
      }
    } catch (error) {
      console.error('Error loading tasks:', error)
    } finally {
      setLoading(false)
    }
  }

  function getStatusColor(status: string) {
    switch (status) {
      case 'completed': return 'bg-green-500'
      case 'in_progress': return 'bg-blue-500'
      case 'blocked': return 'bg-red-500'
      case 'escalated': return 'bg-yellow-500'
      case 'pending': return 'bg-gray-500'
      default: return 'bg-gray-400'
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

  function getStatusCount(status: string) {
    return tasks.filter(t => t.status === status).length
  }

  const filteredTasks = tasks.filter(task => {
    if (searchQuery && !task.taskTitle.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false
    }
    return true
  })

  const tasksByStatus = {
    pending: filteredTasks.filter(t => t.status === 'pending' || t.status === 'assigned'),
    in_progress: filteredTasks.filter(t => t.status === 'in_progress'),
    review: filteredTasks.filter(t => t.status === 'review'),
    blocked: filteredTasks.filter(t => t.status === 'blocked'),
    escalated: filteredTasks.filter(t => t.status === 'escalated'),
    completed: filteredTasks.filter(t => t.status === 'completed')
  }

  if (loading) {
    return <div className="p-6">Loading tasks...</div>
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Tasks</h1>
          <p className="text-muted-foreground">Manage your tasks and track progress</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setShowCreateForm(true)}>
            <Plus className="h-4 w-4 mr-2" />
            New Task
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Tasks</p>
                <p className="text-2xl font-bold">{tasks.length}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">In Progress</p>
                <p className="text-2xl font-bold text-blue-600">{getStatusCount('in_progress')}</p>
              </div>
              <Clock className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Escalated</p>
                <p className="text-2xl font-bold text-yellow-600">{getStatusCount('escalated')}</p>
              </div>
              <AlertCircle className="h-8 w-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Completed</p>
                <p className="text-2xl font-bold text-green-600">{getStatusCount('completed')}</p>
              </div>
              <CheckCircle2 className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-4 items-center">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search tasks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="blocked">Blocked</SelectItem>
                <SelectItem value="escalated">Escalated</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
              </SelectContent>
            </Select>
            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Priority</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
                <SelectItem value="urgent">Urgent</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              onClick={() => setViewMode(viewMode === 'list' ? 'board' : 'list')}
            >
              {viewMode === 'list' ? 'Board View' : 'List View'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Task Board/List */}
      {viewMode === 'board' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {/* Pending */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-gray-500" />
                Pending ({tasksByStatus.pending.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {tasksByStatus.pending.map((task) => (
                <TaskCard key={task.taskId} task={task} />
              ))}
            </CardContent>
          </Card>

          {/* In Progress */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-blue-500" />
                In Progress ({tasksByStatus.in_progress.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {tasksByStatus.in_progress.map((task) => (
                <TaskCard key={task.taskId} task={task} />
              ))}
            </CardContent>
          </Card>

          {/* Review */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-purple-500" />
                Review ({tasksByStatus.review.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {tasksByStatus.review.map((task) => (
                <TaskCard key={task.taskId} task={task} />
              ))}
            </CardContent>
          </Card>

          {/* Blocked */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-red-500" />
                Blocked ({tasksByStatus.blocked.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {tasksByStatus.blocked.map((task) => (
                <TaskCard key={task.taskId} task={task} />
              ))}
            </CardContent>
          </Card>

          {/* Escalated */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-yellow-500" />
                Escalated ({tasksByStatus.escalated.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {tasksByStatus.escalated.map((task) => (
                <TaskCard key={task.taskId} task={task} />
              ))}
            </CardContent>
          </Card>

          {/* Completed */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500" />
                Completed ({tasksByStatus.completed.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {tasksByStatus.completed.map((task) => (
                <TaskCard key={task.taskId} task={task} />
              ))}
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-4">
              {filteredTasks.map((task) => (
                <TaskRow key={task.taskId} task={task} />
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function TaskCard({ task }: { task: Task }) {
  function getStatusColor(status: string) {
    switch (status) {
      case 'completed': return 'bg-green-500'
      case 'in_progress': return 'bg-blue-500'
      case 'blocked': return 'bg-red-500'
      case 'escalated': return 'bg-yellow-500'
      case 'pending': return 'bg-gray-500'
      default: return 'bg-gray-400'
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

  return (
    <div
      className="p-3 border rounded-lg hover:shadow-md cursor-pointer transition-shadow bg-white"
      onClick={() => {/* Open task details */}}
    >
      <div className="flex items-start justify-between mb-2">
        <h3 className="font-semibold text-sm line-clamp-2">{task.taskTitle}</h3>
        <Badge variant={getPriorityColor(task.priority)} className="ml-2 text-xs">
          {task.priority}
        </Badge>
      </div>
      
      {task.dueDate && (
        <div className="flex items-center gap-1 text-xs text-muted-foreground mb-2">
          <Calendar className="h-3 w-3" />
          {new Date(task.dueDate).toLocaleDateString()}
        </div>
      )}

      {task.allocatedHours && (
        <div className="flex items-center gap-1 text-xs text-muted-foreground mb-2">
          <Clock className="h-3 w-3" />
          {task.actualHours.toFixed(1)}h / {task.allocatedHours.toFixed(1)}h
        </div>
      )}

      {task.isShared && (
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <Users className="h-3 w-3" />
          Shared
        </div>
      )}
    </div>
  )
}

function TaskRow({ task }: { task: Task }) {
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

  return (
    <div
      className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
      onClick={() => {/* Open task details */}}
    >
      <div className="flex items-center gap-4 flex-1">
        <div className="w-3 h-3 rounded-full bg-blue-500" />
        <div className="flex-1">
          <h3 className="font-semibold">{task.taskTitle}</h3>
          {task.taskDescription && (
            <p className="text-sm text-muted-foreground line-clamp-1">{task.taskDescription}</p>
          )}
        </div>
        <Badge variant={getPriorityColor(task.priority)}>{task.priority}</Badge>
        {task.dueDate && (
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <Calendar className="h-4 w-4" />
            {new Date(task.dueDate).toLocaleDateString()}
          </div>
        )}
        {task.allocatedHours && (
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <Clock className="h-4 w-4" />
            {task.actualHours.toFixed(1)}h / {task.allocatedHours.toFixed(1)}h
          </div>
        )}
      </div>
    </div>
  )
}

