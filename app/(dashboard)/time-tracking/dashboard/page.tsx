'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { 
  Clock, 
  TrendingUp, 
  Calendar, 
  Activity,
  BarChart3,
  Download
} from 'lucide-react'
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

interface TimeSummary {
  date: string
  activityTimeHours: number
  calendarTimeHours: number
  selfReportedTimeHours: number
  totalTimeHours: number
  outcomesCompleted: number
  outcomesInProgress: number
  outcomesAtRisk: number
}

interface DailyReport {
  summaries: TimeSummary[]
  totals: {
    activityTimeHours: number
    calendarTimeHours: number
    selfReportedTimeHours: number
    totalTimeHours: number
    outcomesCompleted: number
  }
}

export default function TimeTrackingDashboardPage() {
  const [dailyReport, setDailyReport] = useState<DailyReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [dateRange, setDateRange] = useState({
    start: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  })

  useEffect(() => {
    loadDailyReport()
  }, [dateRange])

  async function loadDailyReport() {
    setLoading(true)
    try {
      const res = await fetch(
        `/api/v1/time-tracking/reports/daily?start_date=${dateRange.start}&end_date=${dateRange.end}`
      )
      if (res.ok) {
        const data = await res.json()
        setDailyReport(data)
      }
    } catch (error) {
      console.error('Error loading daily report:', error)
    } finally {
      setLoading(false)
    }
  }

  function exportReport() {
    if (!dailyReport) return
    
    const csv = [
      ['Date', 'Activity Time (h)', 'Calendar Time (h)', 'Self-Reported (h)', 'Total Time (h)', 'Outcomes Completed'].join(','),
      ...dailyReport.summaries.map(s => [
        s.date,
        s.activityTimeHours.toFixed(2),
        s.calendarTimeHours.toFixed(2),
        s.selfReportedTimeHours.toFixed(2),
        s.totalTimeHours.toFixed(2),
        s.outcomesCompleted
      ].join(','))
    ].join('\n')

    const blob = new Blob([csv], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `time-tracking-report-${dateRange.start}-${dateRange.end}.csv`
    a.click()
  }

  if (loading) {
    return <div className="p-6">Loading time tracking data...</div>
  }

  if (!dailyReport) {
    return <div className="p-6">No data available</div>
  }

  const chartData = dailyReport.summaries.map(s => ({
    date: new Date(s.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    Activity: s.activityTimeHours,
    Calendar: s.calendarTimeHours,
    'Self-Reported': s.selfReportedTimeHours,
    Total: s.totalTimeHours
  }))

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Time Tracking Dashboard</h1>
          <p className="text-muted-foreground">View your time tracking data and reports</p>
        </div>
        <div className="flex gap-2">
          <input
            type="date"
            value={dateRange.start}
            onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
            className="px-3 py-2 border rounded-md"
          />
          <span className="self-center">to</span>
          <input
            type="date"
            value={dateRange.end}
            onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
            className="px-3 py-2 border rounded-md"
          />
          <Button onClick={exportReport} variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Time</p>
                <p className="text-2xl font-bold">{dailyReport.totals.totalTimeHours.toFixed(1)}h</p>
              </div>
              <Clock className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Activity Time</p>
                <p className="text-2xl font-bold text-blue-600">{dailyReport.totals.activityTimeHours.toFixed(1)}h</p>
              </div>
              <Activity className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Calendar Time</p>
                <p className="text-2xl font-bold text-green-600">{dailyReport.totals.calendarTimeHours.toFixed(1)}h</p>
              </div>
              <Calendar className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Self-Reported</p>
                <p className="text-2xl font-bold text-purple-600">{dailyReport.totals.selfReportedTimeHours.toFixed(1)}h</p>
              </div>
              <TrendingUp className="h-8 w-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Time Breakdown Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Time Breakdown</CardTitle>
            <CardDescription>Daily time breakdown by source</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="Activity" stroke="#3b82f6" strokeWidth={2} />
                <Line type="monotone" dataKey="Calendar" stroke="#10b981" strokeWidth={2} />
                <Line type="monotone" dataKey="Self-Reported" stroke="#a855f7" strokeWidth={2} />
                <Line type="monotone" dataKey="Total" stroke="#6366f1" strokeWidth={3} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Time Distribution Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Time Distribution</CardTitle>
            <CardDescription>Average time distribution</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={[
                {
                  name: 'Activity',
                  value: dailyReport.totals.activityTimeHours,
                  percentage: (dailyReport.totals.activityTimeHours / dailyReport.totals.totalTimeHours * 100).toFixed(1)
                },
                {
                  name: 'Calendar',
                  value: dailyReport.totals.calendarTimeHours,
                  percentage: (dailyReport.totals.calendarTimeHours / dailyReport.totals.totalTimeHours * 100).toFixed(1)
                },
                {
                  name: 'Self-Reported',
                  value: dailyReport.totals.selfReportedTimeHours,
                  percentage: (dailyReport.totals.selfReportedTimeHours / dailyReport.totals.totalTimeHours * 100).toFixed(1)
                }
              ]}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="value" fill="#6366f1" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Daily Breakdown Table */}
      <Card>
        <CardHeader>
          <CardTitle>Daily Breakdown</CardTitle>
          <CardDescription>Detailed daily time tracking</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-2">Date</th>
                  <th className="text-right p-2">Activity (h)</th>
                  <th className="text-right p-2">Calendar (h)</th>
                  <th className="text-right p-2">Self-Reported (h)</th>
                  <th className="text-right p-2">Total (h)</th>
                  <th className="text-right p-2">Outcomes</th>
                </tr>
              </thead>
              <tbody>
                {dailyReport.summaries.map((summary) => (
                  <tr key={summary.date} className="border-b hover:bg-muted/50">
                    <td className="p-2">{new Date(summary.date).toLocaleDateString()}</td>
                    <td className="text-right p-2">{summary.activityTimeHours.toFixed(1)}</td>
                    <td className="text-right p-2">{summary.calendarTimeHours.toFixed(1)}</td>
                    <td className="text-right p-2">{summary.selfReportedTimeHours.toFixed(1)}</td>
                    <td className="text-right p-2 font-semibold">{summary.totalTimeHours.toFixed(1)}</td>
                    <td className="text-right p-2">{summary.outcomesCompleted}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

