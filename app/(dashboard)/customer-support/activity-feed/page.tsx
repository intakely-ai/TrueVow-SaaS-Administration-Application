'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { 
  Activity, 
  Ticket, 
  User, 
  MessageSquare, 
  CheckCircle2, 
  Clock,
  Filter,
  RefreshCw
} from 'lucide-react'
import AuthGuard from '@/components/auth/AuthGuard'
import { useAuth } from '@/hooks/useAuth'
import { formatDistanceToNow } from '@/lib/utils/timeFormat'
import Link from 'next/link'

interface Activity {
  activityId: string
  activityType: string
  activityDescription: string
  ticketId?: string
  ticketNumber?: string
  ticketSubject?: string
  userId?: string
  userName?: string
  userEmail?: string
  relatedEntityType?: string
  relatedEntityId?: string
  metadata: any
  createdAt: string
}

function ActivityFeedContent() {
  const { user, loading: userLoading } = useAuth()
  const [activities, setActivities] = useState<Activity[]>([])
  const [loading, setLoading] = useState(true)
  const [activityTypeFilter, setActivityTypeFilter] = useState<string>('all')
  const [userIdFilter, setUserIdFilter] = useState<string>('all')
  const [ticketIdFilter, setTicketIdFilter] = useState<string>('')
  const [users, setUsers] = useState<any[]>([])

  useEffect(() => {
    if (!userLoading) {
      loadUsers()
      loadActivities()
    }
  }, [userLoading, activityTypeFilter, userIdFilter, ticketIdFilter])

  async function loadUsers() {
    try {
      const res = await fetch('/api/v1/users')
      if (res.ok) {
        const data = await res.json()
        setUsers(data.users || [])
      }
    } catch (error) {
      console.error('Error loading users:', error)
    }
  }

  async function loadActivities() {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (activityTypeFilter !== 'all') {
        params.append('activity_type', activityTypeFilter)
      }
      if (userIdFilter !== 'all') {
        params.append('user_id', userIdFilter)
      }
      if (ticketIdFilter) {
        params.append('ticket_id', ticketIdFilter)
      }

      const res = await fetch(`/api/v1/support/activity-feed?${params.toString()}`)
      if (res.ok) {
        const data = await res.json()
        setActivities(data.activities || [])
      }
    } catch (error) {
      console.error('Error loading activities:', error)
    } finally {
      setLoading(false)
    }
  }

  function getActivityIcon(type: string) {
    switch (type) {
      case 'ticket_created':
        return <Ticket className="h-4 w-4 text-blue-500" />
      case 'ticket_assigned':
        return <User className="h-4 w-4 text-purple-500" />
      case 'ticket_resolved':
        return <CheckCircle2 className="h-4 w-4 text-green-500" />
      case 'message_sent':
        return <MessageSquare className="h-4 w-4 text-orange-500" />
      case 'status_changed':
        return <Activity className="h-4 w-4 text-yellow-500" />
      case 'note_added':
        return <MessageSquare className="h-4 w-4 text-gray-500" />
      case 'sla_breached':
        return <Clock className="h-4 w-4 text-red-500" />
      default:
        return <Activity className="h-4 w-4 text-gray-500" />
    }
  }

  function getActivityColor(type: string) {
    switch (type) {
      case 'ticket_created':
        return 'bg-blue-500/10 text-blue-600'
      case 'ticket_assigned':
        return 'bg-purple-500/10 text-purple-600'
      case 'ticket_resolved':
        return 'bg-green-500/10 text-green-600'
      case 'message_sent':
        return 'bg-orange-500/10 text-orange-600'
      case 'status_changed':
        return 'bg-yellow-500/10 text-yellow-600'
      case 'note_added':
        return 'bg-gray-500/10 text-gray-600'
      case 'sla_breached':
        return 'bg-red-500/10 text-red-600'
      default:
        return 'bg-gray-500/10 text-gray-600'
    }
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-sm text-tv-text-secondary">Loading activity feed...</p>
      </div>
    )
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-tv-text-primary">Activity Feed</h1>
          <p className="text-sm text-tv-text-secondary mt-1">Team activity timeline for shared inbox</p>
        </div>
        <Button onClick={loadActivities} variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Filters */}
      <Card className="mb-6 bg-tv-bg-secondary border-tv-border">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="text-xs text-tv-text-secondary mb-1 block">Activity Type</label>
              <Select value={activityTypeFilter} onValueChange={setActivityTypeFilter}>
                <SelectTrigger className="bg-tv-bg-primary border-tv-border text-tv-text-primary">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-tv-bg-primary border-tv-border text-tv-text-primary">
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="ticket_created">Ticket Created</SelectItem>
                  <SelectItem value="ticket_assigned">Ticket Assigned</SelectItem>
                  <SelectItem value="ticket_resolved">Ticket Resolved</SelectItem>
                  <SelectItem value="message_sent">Message Sent</SelectItem>
                  <SelectItem value="status_changed">Status Changed</SelectItem>
                  <SelectItem value="note_added">Note Added</SelectItem>
                  <SelectItem value="sla_breached">SLA Breached</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-xs text-tv-text-secondary mb-1 block">Agent</label>
              <Select value={userIdFilter} onValueChange={setUserIdFilter}>
                <SelectTrigger className="bg-tv-bg-primary border-tv-border text-tv-text-primary">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-tv-bg-primary border-tv-border text-tv-text-primary">
                  <SelectItem value="all">All Agents</SelectItem>
                  {users.map((u) => (
                    <SelectItem key={u.user_id} value={u.user_id}>
                      {u.full_name || u.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-xs text-tv-text-secondary mb-1 block">Ticket ID</label>
              <Input
                value={ticketIdFilter}
                onChange={(e) => setTicketIdFilter(e.target.value)}
                placeholder="Filter by ticket ID"
                className="bg-tv-bg-primary border-tv-border text-tv-text-primary"
              />
            </div>

            <div className="flex items-end">
              <Button
                onClick={() => {
                  setActivityTypeFilter('all')
                  setUserIdFilter('all')
                  setTicketIdFilter('')
                }}
                variant="outline"
                className="w-full border-tv-border text-tv-text-secondary"
              >
                <Filter className="h-4 w-4 mr-2" />
                Clear Filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Activity Timeline */}
      <div className="space-y-3">
        {activities.length === 0 ? (
          <Card className="bg-tv-bg-secondary border-tv-border">
            <CardContent className="p-12 text-center">
              <Activity className="h-12 w-12 mx-auto mb-4 text-tv-text-secondary" />
              <p className="text-tv-text-secondary">No activities found</p>
            </CardContent>
          </Card>
        ) : (
          activities.map((activity) => (
            <Card key={activity.activityId} className="bg-tv-bg-secondary border-tv-border">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${getActivityColor(activity.activityType)}`}>
                    {getActivityIcon(activity.activityType)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="outline" className="text-xs">
                        {activity.activityType.replace('_', ' ')}
                      </Badge>
                      {activity.userName && (
                        <span className="text-sm font-medium text-tv-text-primary">
                          {activity.userName}
                        </span>
                      )}
                      <span className="text-xs text-tv-text-secondary">
                        {formatDistanceToNow(new Date(activity.createdAt), { addSuffix: true })}
                      </span>
                    </div>
                    <p className="text-sm text-tv-text-secondary mb-2">
                      {activity.activityDescription}
                    </p>
                    {activity.ticketId && (
                      <Link
                        href={`/customer-support/inbox/${activity.ticketId}`}
                        className="text-xs text-tv-accent-primary hover:underline"
                      >
                        View Ticket #{activity.ticketNumber || activity.ticketId}
                      </Link>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}

export default function ActivityFeedPage() {
  const allowedRoles = ['SUPER_ADMIN', 'ADMIN', 'SUPPORT_MANAGER', 'SUPPORT_AGENT']
  return (
    <AuthGuard requiredRole={allowedRoles}>
      <ActivityFeedContent />
    </AuthGuard>
  )
}

