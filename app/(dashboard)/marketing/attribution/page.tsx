'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DatePickerWithRange } from '@/components/ui/date-range-picker'
import { useSearchParams } from 'next/navigation'

interface AttributionData {
  group_value: string
  lead_count: number
  qualified_count: number
  booking_count: number
  total_cost: number
  total_revenue: number
  roi_percentage: number
}

interface ROIMetrics {
  total_leads: number
  qualified_leads: number
  bookings: number
  total_cost: number
  total_revenue: number
  roi_percentage: number
  cost_per_lead: number
  cost_per_qualified_lead: number
}

export default function AttributionPage() {
  const searchParams = useSearchParams()
  const tenantId = searchParams.get('tenant_id') || ''

  const [attributionData, setAttributionData] = useState<AttributionData[]>([])
  const [roiMetrics, setRoiMetrics] = useState<ROIMetrics | null>(null)
  const [loading, setLoading] = useState(true)
  const [attributionType, setAttributionType] = useState<'first_touch' | 'last_touch'>('last_touch')
  const [groupBy, setGroupBy] = useState<'source' | 'medium' | 'campaign' | 'channel'>('source')
  const [dateRange, setDateRange] = useState<{ from: Date; to: Date } | null>(null)

  useEffect(() => {
    if (tenantId) {
      fetchAttributionData()
      fetchROIMetrics()
    }
  }, [tenantId, attributionType, groupBy, dateRange])

  const fetchAttributionData = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        tenant_id: tenantId,
        attribution_type: attributionType,
        group_by: groupBy
      })

      if (dateRange?.from) {
        params.append('start_date', dateRange.from.toISOString().split('T')[0])
      }
      if (dateRange?.to) {
        params.append('end_date', dateRange.to.toISOString().split('T')[0])
      }

      const response = await fetch(`/api/v1/attribution?${params.toString()}`)
      if (!response.ok) throw new Error('Failed to fetch attribution data')

      const data = await response.json()
      setAttributionData(data.attribution_data || [])
    } catch (error) {
      console.error('Error fetching attribution data:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchROIMetrics = async () => {
    try {
      const params = new URLSearchParams({
        tenant_id: tenantId
      })

      if (dateRange?.from) {
        params.append('start_date', dateRange.from.toISOString().split('T')[0])
      }
      if (dateRange?.to) {
        params.append('end_date', dateRange.to.toISOString().split('T')[0])
      }

      const response = await fetch(`/api/v1/attribution/roi?${params.toString()}`)
      if (!response.ok) throw new Error('Failed to fetch ROI metrics')

      const data = await response.json()
      setRoiMetrics(data)
    } catch (error) {
      console.error('Error fetching ROI metrics:', error)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount)
  }

  const formatPercentage = (value: number) => {
    return `${value.toFixed(1)}%`
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Marketing Attribution</h1>
          <p className="text-muted-foreground mt-1">
            Track which marketing channels drive the most leads and revenue
          </p>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Attribution Type</label>
              <Select value={attributionType} onValueChange={(value: 'first_touch' | 'last_touch') => setAttributionType(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="last_touch">Last Touch</SelectItem>
                  <SelectItem value="first_touch">First Touch</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Group By</label>
              <Select value={groupBy} onValueChange={(value: 'source' | 'medium' | 'campaign' | 'channel') => setGroupBy(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="source">Source</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="campaign">Campaign</SelectItem>
                  <SelectItem value="channel">Channel</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="md:col-span-2">
              <label className="text-sm font-medium mb-2 block">Date Range</label>
              <DatePickerWithRange
                date={dateRange}
                onDateChange={setDateRange}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ROI Metrics */}
      {roiMetrics && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total Leads</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{roiMetrics.total_leads}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {roiMetrics.qualified_leads} qualified ({formatPercentage((roiMetrics.qualified_leads / roiMetrics.total_leads) * 100)})
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total Cost</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(roiMetrics.total_cost)}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {formatCurrency(roiMetrics.cost_per_lead)} per lead
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total Revenue</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(roiMetrics.total_revenue)}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {roiMetrics.bookings} bookings
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>ROI</CardDescription>
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${roiMetrics.roi_percentage > 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatPercentage(roiMetrics.roi_percentage)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Return on investment
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Attribution Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>Attribution Breakdown</CardTitle>
          <CardDescription>
            Performance by {groupBy} ({attributionType === 'last_touch' ? 'Last Touch' : 'First Touch'} attribution)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">Loading...</div>
          ) : attributionData.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No attribution data found for the selected filters
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 font-medium">{groupBy.charAt(0).toUpperCase() + groupBy.slice(1)}</th>
                    <th className="text-right py-3 px-4 font-medium">Leads</th>
                    <th className="text-right py-3 px-4 font-medium">Qualified</th>
                    <th className="text-right py-3 px-4 font-medium">Bookings</th>
                    <th className="text-right py-3 px-4 font-medium">Cost</th>
                    <th className="text-right py-3 px-4 font-medium">Revenue</th>
                    <th className="text-right py-3 px-4 font-medium">ROI</th>
                  </tr>
                </thead>
                <tbody>
                  {attributionData.map((item, index) => (
                    <tr key={index} className="border-b hover:bg-muted/50">
                      <td className="py-3 px-4 font-medium">{item.group_value}</td>
                      <td className="py-3 px-4 text-right">{item.lead_count}</td>
                      <td className="py-3 px-4 text-right">{item.qualified_count}</td>
                      <td className="py-3 px-4 text-right">{item.booking_count}</td>
                      <td className="py-3 px-4 text-right">{formatCurrency(item.total_cost)}</td>
                      <td className="py-3 px-4 text-right">{formatCurrency(item.total_revenue)}</td>
                      <td className={`py-3 px-4 text-right font-medium ${item.roi_percentage > 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {formatPercentage(item.roi_percentage)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

