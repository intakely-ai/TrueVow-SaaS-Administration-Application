'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Clock, Play, Square, Activity, TrendingUp } from 'lucide-react'

interface LiveSession {
  sessionId: string
  loginAt: string
  totalActiveTime: number
  totalIdleTime: number
  isActive: boolean
  lastActivityAt: string
}

export default function LiveTimeTrackingPage() {
  const [session, setSession] = useState<LiveSession | null>(null)
  const [currentTime, setCurrentTime] = useState(new Date())
  const [isTracking, setIsTracking] = useState(false)

  useEffect(() => {
    loadCurrentSession()
    const interval = setInterval(() => {
      setCurrentTime(new Date())
      if (isTracking) {
        loadCurrentSession()
      }
    }, 1000) // Update every second

    return () => clearInterval(interval)
  }, [isTracking])

  async function loadCurrentSession() {
    try {
      const res = await fetch('/api/v1/time-tracking/session/current')
      if (res.ok) {
        const { session } = await res.json()
        setSession(session)
        setIsTracking(session?.isActive || false)
      }
    } catch (error) {
      console.error('Error loading session:', error)
    }
  }

  async function startTracking() {
    try {
      const res = await fetch('/api/v1/time-tracking/session/start', {
        method: 'POST'
      })
      if (res.ok) {
        setIsTracking(true)
        await loadCurrentSession()
      }
    } catch (error) {
      console.error('Error starting tracking:', error)
    }
  }

  async function stopTracking() {
    try {
      const res = await fetch('/api/v1/time-tracking/session/stop', {
        method: 'POST'
      })
      if (res.ok) {
        setIsTracking(false)
        await loadCurrentSession()
      }
    } catch (error) {
      console.error('Error stopping tracking:', error)
    }
  }

  function formatDuration(seconds: number): string {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  function getTimeSinceLastActivity(): string {
    if (!session?.lastActivityAt) return 'N/A'
    const lastActivity = new Date(session.lastActivityAt)
    const diff = Math.floor((currentTime.getTime() - lastActivity.getTime()) / 1000)
    return formatDuration(diff)
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Live Time Tracking</h1>
          <p className="text-muted-foreground">Real-time tracking of your work session</p>
        </div>
        <div className="flex gap-2">
          {!isTracking ? (
            <Button onClick={startTracking}>
              <Play className="h-4 w-4 mr-2" />
              Start Tracking
            </Button>
          ) : (
            <Button onClick={stopTracking} variant="destructive">
              <Square className="h-4 w-4 mr-2" />
              Stop Tracking
            </Button>
          )}
        </div>
      </div>

      {/* Current Session */}
      {session && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Active Time
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold text-blue-600">
                {formatDuration(session.totalActiveTime)}
              </div>
              <p className="text-sm text-muted-foreground mt-2">
                Time spent actively working
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                Idle Time
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold text-gray-600">
                {formatDuration(session.totalIdleTime)}
              </div>
              <p className="text-sm text-muted-foreground mt-2">
                Time with no activity
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2 mb-2">
                <Badge variant={session.isActive ? 'default' : 'secondary'}>
                  {session.isActive ? 'Active' : 'Inactive'}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                Last activity: {getTimeSinceLastActivity()} ago
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Session Info */}
      {session && (
        <Card>
          <CardHeader>
            <CardTitle>Session Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Session Started</p>
                <p className="font-semibold">
                  {new Date(session.loginAt).toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Last Activity</p>
                <p className="font-semibold">
                  {new Date(session.lastActivityAt).toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Session Time</p>
                <p className="font-semibold">
                  {formatDuration(session.totalActiveTime + session.totalIdleTime)}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Productivity</p>
                <p className="font-semibold">
                  {session.totalActiveTime + session.totalIdleTime > 0
                    ? ((session.totalActiveTime / (session.totalActiveTime + session.totalIdleTime)) * 100).toFixed(1)
                    : 0}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {!session && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8 text-muted-foreground">
              <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No active session. Click "Start Tracking" to begin.</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

