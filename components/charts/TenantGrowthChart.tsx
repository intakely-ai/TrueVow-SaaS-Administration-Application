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

// Temporary mock data to give the dashboard a real chart look.
// Later we can replace this with real analytics data from Supabase.
const data = [
  { month: 'Jan', tenants: 2 },
  { month: 'Feb', tenants: 3 },
  { month: 'Mar', tenants: 5 },
  { month: 'Apr', tenants: 7 },
  { month: 'May', tenants: 9 },
  { month: 'Jun', tenants: 11 },
  { month: 'Jul', tenants: 12 },
]

export function TenantGrowthChart() {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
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


