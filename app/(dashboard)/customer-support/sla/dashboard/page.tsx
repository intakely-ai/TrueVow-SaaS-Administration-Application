'use client'

import { useState, useEffect } from 'react'
import { Clock, AlertTriangle, CheckCircle, TrendingUp, TrendingDown } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import AuthGuard from '@/components/auth/AuthGuard'
import { useAuth } from '@/hooks/useAuth'
import { Permissions, Roles } from '@/lib/rbac'

interface SLAMetrics {
  total_tickets: number
  on_track: number
  at_risk: number
  breached: number
  avg_response_time_minutes: number
  sla_compliance_rate: number
  escalated_tickets: number
}

function SLADashboardContent() {
  const { user, loading: userLoading } = useAuth()
  const [metrics, setMetrics] = useState<SLAMetrics | null>(null)
  const [loading, setLoading] = useState(true)
  const [atRiskTickets, setAtRiskTickets] = useState<any[]>([])
  const [breachedTickets, setBreachedTickets] = useState<any[]>([])

  useEffect(() => {
    if (!userLoading && user) {
      fetchMetrics()
      fetchAtRiskTickets()
      fetchBreachedTickets()
    }
  }, [user, userLoading])

  async function fetchMetrics() {
    try {
      setLoading(true)
      const response = await fetch('/api/v1/support/sla/metrics')
      if (!response.ok) throw new Error('Failed to fetch metrics')
      const data = await response.json()
      setMetrics(data.metrics)
    } catch (error) {
      console.error('Error fetching metrics:', error)
    } finally {
      setLoading(false)
    }
  }

  async function fetchAtRiskTickets() {
    try {
      const response = await fetch('/api/v1/support/sla/tickets?status=at_risk')
      if (response.ok) {
        const data = await response.json()
        setAtRiskTickets(data.tickets || [])
      }
    } catch (error) {
      console.error('Error fetching at-risk tickets:', error)
    }
  }

  async function fetchBreachedTickets() {
    try {
      const response = await fetch('/api/v1/support/sla/tickets?status=breached')
      if (response.ok) {
        const data = await response.json()
        setBreachedTickets(data.tickets || [])
      }
    } catch (error) {
      console.error('Error fetching breached tickets:', error)
    }
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-sm text-tv-text-secondary">Loading SLA dashboard...</p>
      </div>
    )
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-tv-text-primary">SLA Dashboard</h1>
        <p className="text-sm text-tv-text-secondary mt-1">Monitor SLA compliance and escalation status</p>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <Card className="bg-tv-bg-secondary border-tv-border">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-tv-text-secondary">Total Tickets</CardTitle>
            <Clock className="h-4 w-4 text-tv-text-secondary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-tv-text-primary">{metrics?.total_tickets || 0}</div>
          </CardContent>
        </Card>

        <Card className="bg-tv-bg-secondary border-tv-border">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-tv-text-secondary">On Track</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-500">{metrics?.on_track || 0}</div>
            <p className="text-xs text-tv-text-secondary mt-1">
              {metrics?.total_tickets ? Math.round((metrics.on_track / metrics.total_tickets) * 100) : 0}% of total
            </p>
          </CardContent>
        </Card>

        <Card className="bg-tv-bg-secondary border-tv-border">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-tv-text-secondary">At Risk</CardTitle>
            <AlertTriangle className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-500">{metrics?.at_risk || 0}</div>
            <p className="text-xs text-tv-text-secondary mt-1">
              {metrics?.total_tickets ? Math.round((metrics.at_risk / metrics.total_tickets) * 100) : 0}% of total
            </p>
          </CardContent>
        </Card>

        <Card className="bg-tv-bg-secondary border-tv-border">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-tv-text-secondary">SLA Compliance</CardTitle>
            <TrendingUp className="h-4 w-4 text-tv-text-secondary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-tv-text-primary">{metrics?.sla_compliance_rate || 0}%</div>
            <p className="text-xs text-tv-text-secondary mt-1">Avg response: {metrics?.avg_response_time_minutes || 0} min</p>
          </CardContent>
        </Card>
      </div>

      {/* At Risk Tickets */}
      {atRiskTickets.length > 0 && (
        <Card className="bg-tv-bg-secondary border-tv-border mb-6">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-tv-text-primary">Tickets At Risk</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {atRiskTickets.slice(0, 10).map((ticket: any) => (
                <div
                  key={ticket.ticket_id}
                  className="flex items-center justify-between p-3 rounded-lg border border-tv-border bg-tv-bg-primary"
                >
                  <div>
                    <div className="font-medium text-tv-text-primary">#{ticket.ticket_number} - {ticket.subject}</div>
                    <div className="text-xs text-tv-text-secondary">
                      Due: {new Date(ticket.first_response_due_at).toLocaleString()}
                    </div>
                  </div>
                  <div className="text-xs text-yellow-500 font-medium">At Risk</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Breached Tickets */}
      {breachedTickets.length > 0 && (
        <Card className="bg-tv-bg-secondary border-tv-border">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-tv-text-primary">SLA Breached Tickets</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {breachedTickets.slice(0, 10).map((ticket: any) => (
                <div
                  key={ticket.ticket_id}
                  className="flex items-center justify-between p-3 rounded-lg border border-red-500/30 bg-red-500/10"
                >
                  <div>
                    <div className="font-medium text-tv-text-primary">#{ticket.ticket_number} - {ticket.subject}</div>
                    <div className="text-xs text-tv-text-secondary">
                      Escalation Tier: {ticket.current_escalation_tier}
                    </div>
                  </div>
                  <div className="text-xs text-red-500 font-medium">Breached</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export default function SLADashboardPage() {
  const allowedRoles = [Roles.SUPER_ADMIN, Roles.ADMIN, Roles.CUSTOMER_SUCCESS, Roles.SUPPORT]
  return (
    <AuthGuard requiredRole={allowedRoles}>
      <SLADashboardContent />
    </AuthGuard>
  )
}
