'use client'

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'

interface GrowthDataPoint {
  month: string
  count: number
}

interface TenantGrowthChartProps {
  data?: GrowthDataPoint[]
}

export function TenantGrowthChart({ data = [] }: TenantGrowthChartProps) {
  // Format data for chart: convert YYYY-MM to month abbreviation and calculate cumulative count
  const formattedData = data.map((point, index) => {
    const date = new Date(point.month + '-01')
    const monthAbbr = date.toLocaleDateString('en-US', { month: 'short' })
    
    // Calculate cumulative count (total tenants up to this month)
    const cumulativeCount = data.slice(0, index + 1).reduce((sum, d) => sum + d.count, 0)
    
    return {
      month: monthAbbr,
      tenants: cumulativeCount,
      newTenants: point.count,
    }
  })

  // If no data, show empty state
  if (formattedData.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center text-sm text-tv-text-secondary">
        No growth data available
      </div>
    )
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={formattedData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis
            dataKey="month"
            stroke="hsl(var(--foreground-muted))"
            tick={{ fontSize: 11 }}
          />
          <YAxis
            stroke="hsl(var(--foreground-muted))"
            tick={{ fontSize: 11 }}
            width={30}
            allowDecimals={false}
          />
          <Tooltip
            cursor={{ stroke: 'hsl(var(--primary))', strokeWidth: 1 }}
            contentStyle={{
              backgroundColor: 'hsl(var(--background-secondary))',
              border: '1px solid hsl(var(--border))',
              borderRadius: 8,
              fontSize: 12,
            }}
            formatter={(value: any, name: string) => {
              if (name === 'tenants') return [`${value} tenants`, 'Total Tenants']
              if (name === 'newTenants') return [`${value} new`, 'New This Month']
              return value
            }}
          />
          <Line
            type="monotone"
            dataKey="tenants"
            stroke="hsl(var(--primary))"
            strokeWidth={2}
            dot={{ r: 3, strokeWidth: 1 }}
            activeDot={{ r: 5 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}


