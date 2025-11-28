'use client'

import Link from 'next/link'

interface ClusterNode {
  id: string
  name: string
  region: string
  status: 'healthy' | 'degraded' | 'down'
  cpuUsage: number
  memoryUsage: number
  diskUsage: number
  tenantCount: number
  lastHealthCheck: string
}

const MOCK_CLUSTER_NODES: ClusterNode[] = [
  {
    id: 'node-1',
    name: 'us-west-2-primary',
    region: 'US West (Oregon)',
    status: 'healthy',
    cpuUsage: 45,
    memoryUsage: 62,
    diskUsage: 38,
    tenantCount: 24,
    lastHealthCheck: '2025-01-19T10:00:00Z',
  },
  {
    id: 'node-2',
    name: 'us-east-1-secondary',
    region: 'US East (Virginia)',
    status: 'healthy',
    cpuUsage: 38,
    memoryUsage: 55,
    diskUsage: 42,
    tenantCount: 18,
    lastHealthCheck: '2025-01-19T10:00:00Z',
  },
]

export default function ClusterAdminPage() {
  const totalTenants = MOCK_CLUSTER_NODES.reduce((sum, n) => sum + n.tenantCount, 0)
  const healthyNodes = MOCK_CLUSTER_NODES.filter((n) => n.status === 'healthy').length
  const avgCpuUsage =
    MOCK_CLUSTER_NODES.reduce((sum, n) => sum + n.cpuUsage, 0) / MOCK_CLUSTER_NODES.length

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/tenants" className="text-xs text-tv-text-secondary hover:text-tv-text-primary">
              Tenants
            </Link>
            <span className="text-xs text-tv-text-secondary">/</span>
            <span className="text-xs font-medium text-tv-text-primary">Cluster Admin</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-tv-text-primary">Cluster Administration</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Monitor multi-tenant cluster nodes, resource allocation, and deployment health.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
            Refresh
          </button>
          <button className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md">
            + Add Node
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Nodes</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{MOCK_CLUSTER_NODES.length}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Healthy Nodes</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{healthyNodes}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Tenants</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{totalTenants}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Avg CPU Usage</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{avgCpuUsage.toFixed(0)}%</p>
        </div>
      </div>

      {/* Cluster Nodes */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {MOCK_CLUSTER_NODES.map((node) => {
          const statusColor =
            node.status === 'healthy'
              ? 'bg-emerald-500/10 text-emerald-300'
              : node.status === 'degraded'
              ? 'bg-tv-accent-warning/10 text-tv-accent-warning'
              : 'bg-red-500/10 text-red-300'
          return (
            <div key={node.id} className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-semibold text-tv-text-primary">{node.name}</h3>
                    <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${statusColor}`}>
                      {node.status.charAt(0).toUpperCase() + node.status.slice(1)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-tv-text-secondary">{node.region}</p>
                  <div className="mt-4 space-y-2">
                    <div>
                      <div className="flex justify-between text-xs">
                        <span className="text-tv-text-secondary">CPU Usage</span>
                        <span className="font-medium text-tv-text-primary">{node.cpuUsage}%</span>
                      </div>
                      <div className="mt-1 h-2 w-full rounded-full bg-tv-bg-primary">
                        <div
                          className={`h-2 rounded-full ${
                            node.cpuUsage < 50 ? 'bg-emerald-500' : node.cpuUsage < 80 ? 'bg-tv-accent-primary' : 'bg-red-500'
                          }`}
                          style={{ width: `${node.cpuUsage}%` }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs">
                        <span className="text-tv-text-secondary">Memory Usage</span>
                        <span className="font-medium text-tv-text-primary">{node.memoryUsage}%</span>
                      </div>
                      <div className="mt-1 h-2 w-full rounded-full bg-tv-bg-primary">
                        <div
                          className={`h-2 rounded-full ${
                            node.memoryUsage < 50 ? 'bg-emerald-500' : node.memoryUsage < 80 ? 'bg-tv-accent-primary' : 'bg-red-500'
                          }`}
                          style={{ width: `${node.memoryUsage}%` }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs">
                        <span className="text-tv-text-secondary">Disk Usage</span>
                        <span className="font-medium text-tv-text-primary">{node.diskUsage}%</span>
                      </div>
                      <div className="mt-1 h-2 w-full rounded-full bg-tv-bg-primary">
                        <div
                          className={`h-2 rounded-full ${
                            node.diskUsage < 50 ? 'bg-emerald-500' : node.diskUsage < 80 ? 'bg-tv-accent-primary' : 'bg-red-500'
                          }`}
                          style={{ width: `${node.diskUsage}%` }}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between text-xs">
                    <span className="text-tv-text-secondary">Tenants:</span>
                    <span className="font-medium text-tv-text-primary">{node.tenantCount}</span>
                  </div>
                </div>
                <div className="ml-4 flex flex-col gap-2">
                  <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                    View Details
                  </button>
                  <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                    Manage
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

