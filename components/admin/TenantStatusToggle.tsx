'use client'

import { useState } from 'react'
import { adminSupabase } from '@/lib/supabaseClient'
import { useRouter } from 'next/navigation'

interface TenantStatusToggleProps {
  tenant: {
    tenant_id: string
    status: string
  }
}

const statusOptions = [
  { value: 'onboarding', label: 'Onboarding' },
  { value: 'trial', label: 'Trial' },
  { value: 'active', label: 'Active' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'cancelled', label: 'Cancelled' },
]

export function TenantStatusToggle({ tenant }: TenantStatusToggleProps) {
  const [status, setStatus] = useState(tenant.status)
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleStatusChange(newStatus: string) {
    setLoading(true)
    const reason = prompt('Reason for status change:')
    
    if (!reason) {
      setLoading(false)
      return
    }

    try {
      const { error } = await adminSupabase
        .from('core_tenants')
        .update({
          status: newStatus,
          account_status_reason: reason,
          updated_at: new Date().toISOString(),
        })
        .eq('tenant_id', tenant.tenant_id)

      if (error) {
        alert(`Error: ${error.message}`)
      } else {
        setStatus(newStatus)
        router.refresh()
      }
    } catch (err) {
      alert('An error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <select
      value={status}
      onChange={(e) => handleStatusChange(e.target.value)}
      disabled={loading}
      className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
    >
      {statusOptions.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )
}

