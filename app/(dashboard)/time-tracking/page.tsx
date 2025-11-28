'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Calendar, Clock, AlertCircle, CheckCircle2, TrendingUp, Plus } from 'lucide-react'
import OutcomeCreationForm from '@/components/outcomes/OutcomeCreationForm'

interface UnifiedTimeSummary {
  date: string
  activityTimeHours: number
  calendarTimeHours: number
  selfReportedTimeHours: number
  totalTimeHours: number
  outcomesCompleted: number
  outcomesInProgress: number
  outcomesAtRisk: number
}

interface OutcomeProgressChart {
  outcomeId: string
  outcomeTitle: string
  progressPercentage: number
  currentValue: number
  targetValue?: number
  daysRemaining: number
  hoursRemaining?: number
  status: string
  priority: string
  timeElapsedPercentage: number
  progressVsTime: 'ahead' | 'on_track' | 'behind' | 'at_risk'
}

export default function TimeTrackingPage() {
  const [summary, setSummary] = useState<UnifiedTimeSummary | null>(null)
  const [outcomes, setOutcomes] = useState<OutcomeProgressChart[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [showOutcomeForm, setShowOutcomeForm] = useState(false)

  useEffect(() => {
    loadData()
  }, [selectedDate])

  async function loadData() {
    setLoading(true)
    try {
      // Load unified summary
      const summaryRes = await fetch(`/api/v1/time-tracking/unified?date=${selectedDate}`)
      if (summaryRes.ok) {
        const { summary } = await summaryRes.json()
        setSummary(summary)
      }

      // Load outcomes
      const outcomesRes = await fetch('/api/v1/time-tracking/outcomes')
      if (outcomesRes.ok) {
        const { outcomes } = await outcomesRes.json()
        setOutcomes(outcomes)
      }
    } catch (error) {
      console.error('Error loading data:', error)
    } finally {
      setLoading(false)
    }
  }

  function getStatusColor(status: string) {
    switch (status) {
      case 'completed': return 'bg-green-500'
      case 'at_risk': return 'bg-yellow-500'
      case 'overdue': return 'bg-red-500'
      case 'in_progress': return 'bg-blue-500'
      default: return 'bg-gray-500'
    }
  }

  function getPriorityColor(priority: string) {
    switch (priority) {
      case 'urgent': return 'destructive'
      case 'high': return 'destructive'
      case 'medium': return 'default'
      case 'low': return 'secondary'
      default: return 'default'
    }
  }

  function getProgressVsTimeColor(progressVsTime: string) {
    switch (progressVsTime) {
      case 'ahead': return 'text-green-600'
      case 'on_track': return 'text-blue-600'
      case 'behind': return 'text-yellow-600'
      case 'at_risk': return 'text-red-600'
      default: return 'text-gray-600'
    }
  }

  if (loading) {
    return <div className="p-6">Loading...</div>
  }

  return (
    <>
      {showOutcomeForm && (
        <OutcomeCreationForm
          onClose={() => setShowOutcomeForm(false)}
          onSave={() => {
            setShowOutcomeForm(false)
            loadData()
          }}
        />
      )}
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Time Tracking</h1>
            <p className="text-muted-foreground">Unified view of all your time and outcomes</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => setShowOutcomeForm(true)} className="bg-tv-accent-primary hover:bg-tv-accent-primary/90">
              <Plus className="h-4 w-4 mr-2" />
              New Outcome
            </Button>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-2 border rounded-md"
            />
          </div>
        </div>

      {/* Unified Time Summary */}
      {summary && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Daily Time Summary
            </CardTitle>
            <CardDescription>All time sources combined for {new Date(selectedDate).toLocaleDateString()}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{summary.activityTimeHours.toFixed(1)}h</div>
                <div className="text-sm text-muted-foreground">Activity Time</div>
                <div className="text-xs text-muted-foreground">System activities</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{summary.calendarTimeHours.toFixed(1)}h</div>
                <div className="text-sm text-muted-foreground">Calendar Time</div>
                <div className="text-xs text-muted-foreground">Calls, research, meetings</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">{summary.selfReportedTimeHours.toFixed(1)}h</div>
                <div className="text-sm text-muted-foreground">Self-Reported</div>
                <div className="text-xs text-muted-foreground">Manual entries</div>
              </div>
              <div className="text-center border-l pl-4">
                <div className="text-3xl font-bold">{summary.totalTimeHours.toFixed(1)}h</div>
                <div className="text-sm text-muted-foreground">Total Time</div>
              </div>
            </div>

            {/* Outcome Summary */}
            <div className="mt-6 pt-6 border-t grid grid-cols-3 gap-4">
              <div className="text-center">
                <div className="flex items-center justify-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                  <span className="text-xl font-bold">{summary.outcomesCompleted}</span>
                </div>
                <div className="text-sm text-muted-foreground">Completed</div>
              </div>
              <div className="text-center">
                <div className="flex items-center justify-center gap-2">
                  <TrendingUp className="h-5 w-5 text-blue-600" />
                  <span className="text-xl font-bold">{summary.outcomesInProgress}</span>
                </div>
                <div className="text-sm text-muted-foreground">In Progress</div>
              </div>
              <div className="text-center">
                <div className="flex items-center justify-center gap-2">
                  <AlertCircle className="h-5 w-5 text-yellow-600" />
                  <span className="text-xl font-bold">{summary.outcomesAtRisk}</span>
                </div>
                <div className="text-sm text-muted-foreground">At Risk</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Outcome Progress Charts */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Outcome Progress
          </CardTitle>
          <CardDescription>Track your outcomes with visual progress charts</CardDescription>
        </CardHeader>
        <CardContent>
          {outcomes.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>No outcomes to track yet.</p>
              <Button className="mt-4" variant="outline">
                <Plus className="h-4 w-4 mr-2" />
                Create Outcome
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {outcomes.map((outcome) => (
                <div key={outcome.outcomeId} className="border rounded-lg p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-semibold">{outcome.outcomeTitle}</h3>
                        <Badge variant={getPriorityColor(outcome.priority)}>{outcome.priority}</Badge>
                        <Badge className={getStatusColor(outcome.status)}>{outcome.status}</Badge>
                      </div>
                      
                      {/* Progress Bar */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Progress</span>
                          <span className="font-semibold">{outcome.progressPercentage.toFixed(0)}%</span>
                        </div>
                        <Progress value={outcome.progressPercentage} className="h-2" />
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>{outcome.currentValue} / {outcome.targetValue || 'N/A'}</span>
                          <span className={getProgressVsTimeColor(outcome.progressVsTime)}>
                            {outcome.progressVsTime.replace('_', ' ')}
                          </span>
                        </div>
                      </div>

                      {/* Time Remaining */}
                      <div className="flex items-center gap-4 mt-3 text-sm">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          <span className="text-muted-foreground">
                            {outcome.daysRemaining > 0 ? `${outcome.daysRemaining} days left` : 'Overdue'}
                          </span>
                        </div>
                        {outcome.hoursRemaining && outcome.hoursRemaining > 0 && (
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4 text-muted-foreground" />
                            <span className="text-muted-foreground">
                              {outcome.hoursRemaining.toFixed(0)} hours left
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Time vs Progress Comparison */}
                      <div className="mt-3 pt-3 border-t">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">Time Elapsed: {outcome.timeElapsedPercentage.toFixed(0)}%</span>
                          <span className="text-muted-foreground">Progress: {outcome.progressPercentage.toFixed(0)}%</span>
                        </div>
                        <div className="mt-2 flex gap-1">
                          <div className="flex-1 bg-blue-200 rounded h-2" style={{ width: `${outcome.timeElapsedPercentage}%` }} />
                          <div className="flex-1 bg-green-200 rounded h-2" style={{ width: `${outcome.progressPercentage}%` }} />
                        </div>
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

