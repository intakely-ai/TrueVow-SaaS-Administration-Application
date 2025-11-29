'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { AlertTriangle, Shield, TrendingUp, Activity, Clock, Wifi, WifiOff, RefreshCw, Zap } from 'lucide-react'
import { useSecurityMonitoring } from '@/hooks/useSecurityMonitoring'

interface ThreatEvent {
  eventId: string
  threatType: string
  threatLevel: string
  endpoint: string
  blocked: boolean
  createdAt: string
  tenantId?: string
  userId?: string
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

interface RemediationAction {
  actionId: string
  threatEventId: string
  actionType: string
  status: string
  executedAt?: string
  result?: string
}

export default function SecurityGuardrailsPage() {
  const { threatEvents, violations, stats, isConnected, refresh } = useSecurityMonitoring(true)
  const [remediationActions, setRemediationActions] = useState<RemediationAction[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedThreat, setSelectedThreat] = useState<string | null>(null)

  useEffect(() => {
    loadRemediationActions()
    setLoading(false)
  }, [])

  async function loadRemediationActions() {
    try {
      // Load recent remediation actions
      const response = await fetch('/api/v1/security/remediation/actions?limit=20')
      if (response.ok) {
        const { actions } = await response.json()
        setRemediationActions(actions)
      }
    } catch (error) {
      console.error('Error loading remediation actions:', error)
    }
  }

  async function loadThreatRemediation(threatEventId: string) {
    try {
      const response = await fetch(`/api/v1/security/remediation/actions?threat_event_id=${threatEventId}`)
      if (response.ok) {
        const { actions } = await response.json()
        return actions
      }
    } catch (error) {
      console.error('Error loading threat remediation:', error)
    }
    return []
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Security Guardrails</h1>
          <p className="text-muted-foreground">Monitor threats, rate limits, and security events</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            {isConnected ? (
              <>
                <Wifi className="h-4 w-4 text-green-600" />
                <span className="text-sm text-green-600">Live</span>
              </>
            ) : (
              <>
                <WifiOff className="h-4 w-4 text-gray-400" />
                <span className="text-sm text-gray-400">Offline</span>
              </>
            )}
          </div>
          <button
            onClick={refresh}
            className="flex items-center gap-2 px-3 py-2 text-sm border rounded-md hover:bg-muted"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>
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
          <TabsTrigger value="remediation">Remediation Actions</TabsTrigger>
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
                      className="border rounded-lg p-4 hover:bg-muted/50 transition-colors cursor-pointer"
                      onClick={() => setSelectedThreat(event.eventId)}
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
                            {isConnected && (() => {
                              // Show "New" badge for events created in the last 5 minutes
                              const eventTime = new Date(event.createdAt || 0).getTime()
                              const fiveMinutesAgo = Date.now() - 5 * 60 * 1000
                              return eventTime > fiveMinutesAgo
                            })() && (
                              <Badge variant="outline" className="animate-pulse">
                                <Activity className="h-3 w-3 mr-1" />
                                New
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground mb-2">
                            Endpoint: {event.endpoint}
                          </p>
                          {event.tenantId && (
                            <p className="text-xs text-muted-foreground mb-1">
                              Tenant: {event.tenantId}
                            </p>
                          )}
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

        <TabsContent value="remediation" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Automated Remediation Actions</CardTitle>
              <CardDescription>Actions taken automatically in response to threats</CardDescription>
            </CardHeader>
            <CardContent>
              {remediationActions.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Zap className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No remediation actions executed yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {remediationActions.map((action) => (
                    <div
                      key={action.actionId}
                      className="border rounded-lg p-4 hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="font-semibold">{action.actionType.replace('_', ' ')}</h3>
                            <Badge variant={
                              action.status === 'completed' ? 'default' :
                              action.status === 'failed' ? 'destructive' :
                              action.status === 'executing' ? 'secondary' :
                              'outline'
                            }>
                              {action.status}
                            </Badge>
                          </div>
                          {action.result && (
                            <p className="text-sm text-muted-foreground mb-2">
                              {action.result}
                            </p>
                          )}
                          {action.error && (
                            <p className="text-sm text-red-600 mb-2">
                              Error: {action.error}
                            </p>
                          )}
                          <p className="text-xs text-muted-foreground">
                            {action.executedAt ? new Date(action.executedAt).toLocaleString() : 'Pending'}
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

      {/* Threat Detail Modal */}
      {selectedThreat && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-2xl">
            <CardHeader>
              <CardTitle>Threat Details</CardTitle>
              <button
                onClick={() => setSelectedThreat(null)}
                className="absolute top-4 right-4 text-muted-foreground hover:text-foreground"
              >
                ✕
              </button>
            </CardHeader>
            <CardContent>
              <ThreatDetailView threatEventId={selectedThreat} />
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}

function ThreatDetailView({ threatEventId }: { threatEventId: string }) {
  const [threat, setThreat] = useState<any>(null)
  const [remediationActions, setRemediationActions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadThreatDetails()
  }, [threatEventId])

  async function loadThreatDetails() {
    setLoading(true)
    try {
      // Load threat details
      const threatRes = await fetch(`/api/v1/security/threats/${threatEventId}`)
      if (threatRes.ok) {
        const { threat: threatData } = await threatRes.json()
        setThreat(threatData)
      }

      // Load remediation actions
      const actionsRes = await fetch(`/api/v1/security/remediation/actions?threat_event_id=${threatEventId}`)
      if (actionsRes.ok) {
        const { actions } = await actionsRes.json()
        setRemediationActions(actions)
      }
    } catch (error) {
      console.error('Error loading threat details:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <div>Loading threat details...</div>
  }

  if (!threat) {
    return <div>Threat not found</div>
  }

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-semibold mb-2">Threat Information</h3>
        <div className="space-y-2 text-sm">
          <p><strong>Type:</strong> {threat.threat_type}</p>
          <p><strong>Level:</strong> {threat.threat_level}</p>
          <p><strong>Endpoint:</strong> {threat.endpoint}</p>
          <p><strong>Blocked:</strong> {threat.blocked ? 'Yes' : 'No'}</p>
          {threat.threat_details && (
            <div>
              <strong>Details:</strong>
              <pre className="mt-1 p-2 bg-muted rounded text-xs overflow-auto">
                {JSON.stringify(threat.threat_details, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </div>

      {remediationActions.length > 0 && (
        <div>
          <h3 className="font-semibold mb-2">Remediation Actions</h3>
          <div className="space-y-2">
            {remediationActions.map((action) => (
              <div key={action.action_id} className="p-2 border rounded text-sm">
                <p><strong>Action:</strong> {action.action_type}</p>
                <p><strong>Status:</strong> {action.status}</p>
                {action.result && <p><strong>Result:</strong> {action.result}</p>}
                {action.error && <p className="text-red-600"><strong>Error:</strong> {action.error}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

