'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { AlertTriangle, Shield, TrendingUp, Activity, Clock } from 'lucide-react'

interface ThreatEvent {
  eventId: string
  threatType: string
  threatLevel: string
  endpoint: string
  blocked: boolean
  createdAt: string
}

interface RateLimitViolation {
  violationId: string
  endpoint: string
  limitType: string
  limitValue: number
  actualValue: number
  blocked: boolean
  createdAt: string
}

export default function SecurityGuardrailsPage() {
  const [threatEvents, setThreatEvents] = useState<ThreatEvent[]>([])
  const [violations, setViolations] = useState<RateLimitViolation[]>([])
  const [stats, setStats] = useState({
    totalThreats: 0,
    blockedThreats: 0,
    rateLimitViolations: 0,
    highThreatScore: 0
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    setLoading(true)
    try {
      // Load threat events
      const threatsRes = await fetch('/api/v1/security/threats?limit=50')
      if (threatsRes.ok) {
        const { threats } = await threatsRes.json()
        setThreatEvents(threats)
      }

      // Load rate limit violations
      const violationsRes = await fetch('/api/v1/security/rate-limit-violations?limit=50')
      if (violationsRes.ok) {
        const { violations } = await violationsRes.json()
        setViolations(violations)
      }

      // Load stats
      const statsRes = await fetch('/api/v1/security/stats')
      if (statsRes.ok) {
        const { stats } = await statsRes.json()
        setStats(stats)
      }
    } catch (error) {
      console.error('Error loading security data:', error)
    } finally {
      setLoading(false)
    }
  }

  function getThreatLevelColor(level: string) {
    switch (level) {
      case 'critical': return 'destructive'
      case 'high': return 'destructive'
      case 'medium': return 'default'
      case 'low': return 'secondary'
      default: return 'default'
    }
  }

  if (loading) {
    return <div className="p-6">Loading security data...</div>
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Security Guardrails</h1>
        <p className="text-muted-foreground">Monitor threats, rate limits, and security events</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Threats</p>
                <p className="text-2xl font-bold">{stats.totalThreats}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-red-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Blocked</p>
                <p className="text-2xl font-bold text-red-600">{stats.blockedThreats}</p>
              </div>
              <Shield className="h-8 w-8 text-red-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Rate Limit Violations</p>
                <p className="text-2xl font-bold text-yellow-600">{stats.rateLimitViolations}</p>
              </div>
              <Clock className="h-8 w-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">High Threat Score</p>
                <p className="text-2xl font-bold text-orange-600">{stats.highThreatScore}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Threat Events & Violations */}
      <Tabs defaultValue="threats" className="space-y-4">
        <TabsList>
          <TabsTrigger value="threats">Threat Events</TabsTrigger>
          <TabsTrigger value="violations">Rate Limit Violations</TabsTrigger>
        </TabsList>
        
        <TabsContent value="threats" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Recent Threat Events</CardTitle>
              <CardDescription>Security threats detected and blocked</CardDescription>
            </CardHeader>
            <CardContent>
              {threatEvents.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Shield className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No threat events in the last 24 hours</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {threatEvents.map((event) => (
                    <div
                      key={event.eventId}
                      className="border rounded-lg p-4 hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="font-semibold">{event.threatType}</h3>
                            <Badge variant={getThreatLevelColor(event.threatLevel)}>
                              {event.threatLevel}
                            </Badge>
                            {event.blocked && (
                              <Badge variant="destructive">Blocked</Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground mb-2">
                            Endpoint: {event.endpoint}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(event.createdAt).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="violations" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Rate Limit Violations</CardTitle>
              <CardDescription>Requests that exceeded rate limits</CardDescription>
            </CardHeader>
            <CardContent>
              {violations.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No rate limit violations in the last 24 hours</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {violations.map((violation) => (
                    <div
                      key={violation.violationId}
                      className="border rounded-lg p-4 hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="font-semibold">{violation.endpoint}</h3>
                            <Badge variant="destructive">Violation</Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mb-2">
                            Limit: {violation.limitValue} | Actual: {violation.actualValue}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(violation.createdAt).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

