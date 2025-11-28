'use client'

import { useParams } from 'next/navigation'
import RecordingConfigEditor from '@/components/tenants/RecordingConfigEditor'
import AuthGuard from '@/components/auth/AuthGuard'

function RecordingConfigPageContent() {
  const params = useParams()
  const tenantId = params.tenant_id as string

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-tv-text-primary">Recording Configuration</h1>
        <p className="text-sm text-tv-text-secondary mt-1">
          Configure interaction recording settings for this law firm
        </p>
      </div>

      <RecordingConfigEditor tenantId={tenantId} />
    </div>
  )
}

export default function RecordingConfigPage() {
  const allowedRoles = ['SUPER_ADMIN', 'ADMIN', 'CUSTOMER_SUCCESS']
  return (
    <AuthGuard requiredRole={allowedRoles}>
      <RecordingConfigPageContent />
    </AuthGuard>
  )
}

