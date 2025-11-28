'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { 
  TrendingUp, 
  TrendingDown, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  Star,
  Users,
  BarChart3
} from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts'
import AuthGuard from '@/components/auth/AuthGuard'
import { useAuth } from '@/hooks/useAuth'

interface AgentPerformance {
  metricId: string
  userId: string
  userName: string
  userEmail: string
  userRole: string
  periodStart: string
  periodEnd: string
  periodType: string
  ticketsAssigned: number
  ticketsResolved: number
  ticketsClosed: number
  ticketsEscalated: number
  avgFirstResponseTime?: number
  avgResolutionTime?: number
  csatScore?: number
  csatCount: number
  slaMetCount: number
  slaBreachedCount: number
  slaMetPercentage?: number
  messagesSent: number
  internalNotesAdded: number
  totalTimeLogged?: number
  avgTimePerTicket?: number
}

function TeamPerformanceContent() {
  const { user, loading: userLoading } = useAuth()
  const [metrics, setMetrics] = useState<AgentPerformance[]>([])
  const [loading, setLoading] = useState(true)
  const [periodType, setPeriodType] = useState<string>('monthly')
  const [selectedAgent, setSelectedAgent] = useState<string>('all')

  useEffect(() => {
    if (!userLoading) {
      loadMetrics()
    }
  }, [userLoading, periodType, selectedAgent])

  async function loadMetrics() {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      params.append('period_type', periodType)
      if (selectedAgent !== 'all') {
        params.append('agent_id', selectedAgent)
      }

      const res = await fetch(`/api/v1/support/agent-performance?${params.toString()}`)
      if (res.ok) {
        const data = await res.json()
        setMetrics(data.metrics || [])
      }
    } catch (error) {
      console.error('Error loading metrics:', error)
    } finally {
      setLoading(false)
    }
  }

  function getUniqueAgents() {
    const agentMap = new Map()
    metrics.forEach(m => {
      if (!agentMap.has(m.userId)) {
        agentMap.set(m.userId, { userId: m.userId, userName: m.userName })
      }
    })
    return Array.from(agentMap.values())
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-sm text-tv-text-secondary">Loading team performance...</p>
      </div>
    )
  }

  const chartData = metrics.map(m => ({
    name: m.userName,
    resolved: m.ticketsResolved,
    assigned: m.ticketsAssigned,
    csat: m.csatScore || 0,
    slaMet: m.slaMetPercentage || 0,
  }))

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-tv-text-primary">Team Performance</h1>
          <p className="text-sm text-tv-text-secondary mt-1">Agent performance metrics and analytics</p>
        </div>
        <div className="flex gap-2">
          <Select value={periodType} onValueChange={setPeriodType}>
            <SelectTrigger className="w-[140px] bg-tv-bg-secondary border-tv-border text-tv-text-primary">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-tv-bg-primary border-tv-border text-tv-text-primary">
              <SelectItem value="daily">Daily</SelectItem>
              <SelectItem value="weekly">Weekly</SelectItem>
              <SelectItem value="monthly">Monthly</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card className="bg-tv-bg-secondary border-tv-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-tv-text-secondary mb-1">Total Agents</p>
                <p className="text-2xl font-bold text-tv-text-primary">{getUniqueAgents().length}</p>
              </div>
              <Users className="h-8 w-8 text-tv-accent-primary/20" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-tv-bg-secondary border-tv-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-tv-text-secondary mb-1">Total Resolved</p>
                <p className="text-2xl font-bold text-tv-text-primary">
                  {metrics.reduce((sum, m) => sum + m.ticketsResolved, 0)}
                </p>
              </div>
              <CheckCircle2 className="h-8 w-8 text-green-500/20" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-tv-bg-secondary border-tv-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-tv-text-secondary mb-1">Avg CSAT</p>
                <p className="text-2xl font-bold text-tv-text-primary">
                  {metrics.length > 0
                    ? (metrics.reduce((sum, m) => sum + (m.csatScore || 0), 0) / metrics.length).toFixed(1)
                    : '0.0'}
                </p>
              </div>
              <Star className="h-8 w-8 text-yellow-500/20" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-tv-bg-secondary border-tv-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-tv-text-secondary mb-1">SLA Met</p>
                <p className="text-2xl font-bold text-tv-text-primary">
                  {metrics.length > 0
                    ? (metrics.reduce((sum, m) => sum + (m.slaMetPercentage || 0), 0) / metrics.length).toFixed(0)
                    : '0'}%
                </p>
              </div>
              <BarChart3 className="h-8 w-8 text-blue-500/20" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Performance Chart */}
      <Card className="mb-6 bg-tv-bg-secondary border-tv-border">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-tv-text-primary">Tickets Resolved by Agent</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="name" stroke="#9CA3AF" />
              <YAxis stroke="#9CA3AF" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1F2937',
                  border: '1px solid #374151',
                  color: '#F3F4F6',
                }}
              />
              <Legend />
              <Bar dataKey="resolved" fill="#8B5CF6" name="Resolved" />
              <Bar dataKey="assigned" fill="#6B7280" name="Assigned" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Agent Performance Table */}
      <Card className="bg-tv-bg-secondary border-tv-border">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-tv-text-primary">Agent Metrics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-tv-border">
                  <th className="text-left p-3 text-xs font-semibold text-tv-text-secondary">Agent</th>
                  <th className="text-right p-3 text-xs font-semibold text-tv-text-secondary">Assigned</th>
                  <th className="text-right p-3 text-xs font-semibold text-tv-text-secondary">Resolved</th>
                  <th className="text-right p-3 text-xs font-semibold text-tv-text-secondary">CSAT</th>
                  <th className="text-right p-3 text-xs font-semibold text-tv-text-secondary">SLA Met</th>
                  <th className="text-right p-3 text-xs font-semibold text-tv-text-secondary">Avg Resolution</th>
                </tr>
              </thead>
              <tbody>
                {metrics.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-sm text-tv-text-secondary">
                      No performance data available
                    </td>
                  </tr>
                ) : (
                  metrics.map((metric) => (
                    <tr key={metric.metricId} className="border-b border-tv-border hover:bg-tv-bg-primary">
                      <td className="p-3">
                        <div>
                          <p className="text-sm font-medium text-tv-text-primary">{metric.userName}</p>
                          <p className="text-xs text-tv-text-secondary">{metric.userEmail}</p>
                        </div>
                      </td>
                      <td className="p-3 text-right text-sm text-tv-text-primary">{metric.ticketsAssigned}</td>
                      <td className="p-3 text-right text-sm text-tv-text-primary">{metric.ticketsResolved}</td>
                      <td className="p-3 text-right">
                        {metric.csatScore ? (
                          <div className="flex items-center justify-end gap-1">
                            <Star className="h-3 w-3 text-yellow-500" />
                            <span className="text-sm text-tv-text-primary">
                              {metric.csatScore.toFixed(1)} ({metric.csatCount})
                            </span>
                          </div>
                        ) : (
                          <span className="text-sm text-tv-text-secondary">N/A</span>
                        )}
                      </td>
                      <td className="p-3 text-right">
                        {metric.slaMetPercentage !== undefined ? (
                          <Badge
                            variant={metric.slaMetPercentage >= 90 ? 'default' : 'destructive'}
                            className="text-xs"
                          >
                            {metric.slaMetPercentage.toFixed(0)}%
                          </Badge>
                        ) : (
                          <span className="text-sm text-tv-text-secondary">N/A</span>
                        )}
                      </td>
                      <td className="p-3 text-right text-sm text-tv-text-primary">
                        {metric.avgResolutionTime
                          ? `${Math.round(metric.avgResolutionTime)}m`
                          : 'N/A'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default function TeamPerformancePage() {
  const allowedRoles = ['SUPER_ADMIN', 'ADMIN', 'SUPPORT_MANAGER']
  return (
    <AuthGuard requiredRole={allowedRoles}>
      <TeamPerformanceContent />
    </AuthGuard>
  )
}

