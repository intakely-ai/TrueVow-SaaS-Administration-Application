'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

interface Report {
  id: string
  name: string
  type: 'usage' | 'billing' | 'performance' | 'compliance' | 'custom'
  schedule: 'one_time' | 'daily' | 'weekly' | 'monthly'
  lastRun?: string
  nextRun?: string
  status: 'active' | 'paused'
  format: 'pdf' | 'csv' | 'excel'
  recipients: string[]
  filters?: {
    dateRange?: { start: string; end: string }
    tenants?: string[]
    metrics?: string[]
  }
}

export default function ReportsPage() {
  const [reports, setReports] = useState<Report[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    type: 'usage' as Report['type'],
    schedule: 'one_time' as Report['schedule'],
    format: 'pdf' as Report['format'],
    recipients: [] as string[],
    dateRange: { start: '', end: '' },
    tenants: [] as string[],
    metrics: [] as string[],
  })

  useEffect(() => {
    fetchReports()
  }, [])

  async function fetchReports() {
    try {
      setLoading(true)
      // TODO: Replace with actual API call
      const mockReports: Report[] = [
        {
          id: 'report-1',
          name: 'Monthly Usage Summary',
          type: 'usage',
          schedule: 'monthly',
          lastRun: '2025-01-01T00:00:00Z',
          nextRun: '2025-02-01T00:00:00Z',
          status: 'active',
          format: 'pdf',
          recipients: ['admin@truevow.com', 'billing@truevow.com'],
        },
        {
          id: 'report-2',
          name: 'Weekly Performance Dashboard',
          type: 'performance',
          schedule: 'weekly',
          lastRun: '2025-01-15T00:00:00Z',
          nextRun: '2025-01-22T00:00:00Z',
          status: 'active',
          format: 'pdf',
          recipients: ['admin@truevow.com'],
        },
        {
          id: 'report-3',
          name: 'Billing Revenue Report',
          type: 'billing',
          schedule: 'monthly',
          lastRun: '2025-01-01T00:00:00Z',
          nextRun: '2025-02-01T00:00:00Z',
          status: 'active',
          format: 'excel',
          recipients: ['finance@truevow.com'],
        },
      ]
      setReports(mockReports)
    } catch (error: any) {
      console.error('Error fetching reports:', error)
      setReports([])
    } finally {
      setLoading(false)
    }
  }

  async function handleCreateReport() {
    try {
      // TODO: Implement API call to create report
      const newReport: Report = {
        id: `report-${Date.now()}`,
        name: formData.name,
        type: formData.type,
        schedule: formData.schedule,
        format: formData.format,
        recipients: formData.recipients,
        status: 'active',
        filters: {
          dateRange: formData.dateRange.start && formData.dateRange.end ? formData.dateRange : undefined,
          tenants: formData.tenants.length > 0 ? formData.tenants : undefined,
          metrics: formData.metrics.length > 0 ? formData.metrics : undefined,
        },
      }
      setReports([...reports, newReport])
      setShowCreateModal(false)
      setFormData({
        name: '',
        type: 'usage',
        schedule: 'one_time',
        format: 'pdf',
        recipients: [],
        dateRange: { start: '', end: '' },
        tenants: [],
        metrics: [],
      })
      alert('Report created successfully!')
    } catch (error: any) {
      alert(`Error: ${error.message}`)
    }
  }

  async function handleExport(reportId: string, format: 'pdf' | 'csv' | 'excel') {
    try {
      // TODO: Implement export API call
      const report = reports.find((r) => r.id === reportId)
      if (!report) return

      alert(`Exporting ${report.name} as ${format.toUpperCase()}...`)
      // Simulate download
      const blob = new Blob(['Report data'], { type: 'text/plain' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${report.name}.${format === 'excel' ? 'xlsx' : format}`
      a.click()
      URL.revokeObjectURL(url)
    } catch (error: any) {
      alert(`Error: ${error.message}`)
    }
  }

  async function handleRunNow(reportId: string) {
    try {
      // TODO: Implement run report API call
      const report = reports.find((r) => r.id === reportId)
      if (!report) return

      alert(`Running ${report.name}...`)
      // Update last run time
      setReports((prev) =>
        prev.map((r) =>
          r.id === reportId
            ? { ...r, lastRun: new Date().toISOString() }
            : r
        )
      )
    } catch (error: any) {
      alert(`Error: ${error.message}`)
    }
  }

  const activeReports = reports.filter((r) => r.status === 'active').length
  const scheduledReports = reports.filter((r) => r.schedule !== 'one_time').length

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/analytics" className="text-xs text-tv-text-secondary hover:text-tv-text-primary">
              Analytics
            </Link>
            <span className="text-xs text-tv-text-secondary">/</span>
            <span className="text-xs font-medium text-tv-text-primary">Reports</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-tv-text-primary">Report Generation</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Create, schedule, and manage custom reports for usage, billing, performance, and compliance.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
            Last 30 days
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md"
          >
            + Create Report
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center p-8">
          <p className="text-sm text-tv-text-secondary">Loading reports...</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
              <p className="text-xs text-tv-text-secondary">Total Reports</p>
              <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{reports.length}</p>
            </div>
            <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
              <p className="text-xs text-tv-text-secondary">Active Reports</p>
              <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{activeReports}</p>
            </div>
            <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
              <p className="text-xs text-tv-text-secondary">Scheduled</p>
              <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{scheduledReports}</p>
            </div>
          </div>

      {/* Reports Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-tv-text-primary">Reports</h2>
          <div className="flex gap-2">
            <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
              Filter
            </button>
            <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
              Export
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-xs">
            <thead className="bg-tv-bg-primary/60">
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Report Name</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Type</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Schedule</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Format</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Status</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Last Run</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Next Run</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Recipients</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Actions</th>
              </tr>
            </thead>
            <tbody>
              {reports.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-sm text-tv-text-secondary">
                    No reports found. Create your first report to get started.
                  </td>
                </tr>
              ) : (
                reports.map((report, idx) => {
                  const statusColor =
                    report.status === 'active'
                      ? 'bg-emerald-500/10 text-emerald-300'
                      : 'bg-tv-bg-primary text-tv-text-secondary'
                  return (
                    <tr
                      key={report.id}
                      className={`border-t border-tv-border ${
                        idx % 2 === 0 ? 'bg-tv-bg-primary' : 'bg-tv-bg-secondary/60'
                      } hover:bg-tv-bg-secondary`}
                    >
                      <td className="px-4 py-3 font-medium text-tv-text-primary">{report.name}</td>
                      <td className="px-4 py-3 text-tv-text-secondary capitalize">{report.type}</td>
                      <td className="px-4 py-3 text-tv-text-secondary capitalize">
                        {report.schedule === 'one_time' ? 'One Time' : report.schedule}
                      </td>
                      <td className="px-4 py-3 text-tv-text-secondary uppercase">{report.format}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${statusColor}`}>
                          {report.status.charAt(0).toUpperCase() + report.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-tv-text-secondary">
                        {report.lastRun ? new Date(report.lastRun).toLocaleDateString() : '-'}
                      </td>
                      <td className="px-4 py-3 text-tv-text-secondary">
                        {report.nextRun ? new Date(report.nextRun).toLocaleDateString() : '-'}
                      </td>
                      <td className="px-4 py-3 text-tv-text-secondary">
                        {report.recipients.length} recipient{report.recipients.length !== 1 ? 's' : ''}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1">
                          <button
                            onClick={() => handleRunNow(report.id)}
                            className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                          >
                            Run Now
                          </button>
                          <button
                            onClick={() => handleExport(report.id, report.format)}
                            className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                          >
                            Export
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Report Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-2xl rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-tv-text-primary">Create New Report</h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-tv-text-secondary hover:text-tv-text-primary"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div className="space-y-1 text-xs">
                <label className="font-medium text-tv-text-primary">Report Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Monthly Usage Summary"
                  className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1 text-xs">
                  <label className="font-medium text-tv-text-primary">Report Type *</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as Report['type'] })}
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                  >
                    <option value="usage">Usage</option>
                    <option value="billing">Billing</option>
                    <option value="performance">Performance</option>
                    <option value="compliance">Compliance</option>
                    <option value="custom">Custom</option>
                  </select>
                </div>

                <div className="space-y-1 text-xs">
                  <label className="font-medium text-tv-text-primary">Schedule *</label>
                  <select
                    value={formData.schedule}
                    onChange={(e) => setFormData({ ...formData, schedule: e.target.value as Report['schedule'] })}
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                  >
                    <option value="one_time">One Time</option>
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1 text-xs">
                <label className="font-medium text-tv-text-primary">Export Format *</label>
                <select
                  value={formData.format}
                  onChange={(e) => setFormData({ ...formData, format: e.target.value as Report['format'] })}
                  className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                >
                  <option value="pdf">PDF</option>
                  <option value="csv">CSV</option>
                  <option value="excel">Excel</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1 text-xs">
                  <label className="font-medium text-tv-text-primary">Start Date</label>
                  <input
                    type="date"
                    value={formData.dateRange.start}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        dateRange: { ...formData.dateRange, start: e.target.value },
                      })
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                  />
                </div>

                <div className="space-y-1 text-xs">
                  <label className="font-medium text-tv-text-primary">End Date</label>
                  <input
                    type="date"
                    value={formData.dateRange.end}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        dateRange: { ...formData.dateRange, end: e.target.value },
                      })
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1 text-xs">
                <label className="font-medium text-tv-text-primary">Recipients (comma-separated emails)</label>
                <input
                  type="text"
                  value={formData.recipients.join(', ')}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      recipients: e.target.value.split(',').map((email) => email.trim()).filter(Boolean),
                    })
                  }
                  placeholder="admin@truevow.com, billing@truevow.com"
                  className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-pill border border-tv-border bg-tv-bg-primary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateReport}
                  disabled={!formData.name}
                  className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md disabled:opacity-50"
                >
                  Create Report
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  )
}

