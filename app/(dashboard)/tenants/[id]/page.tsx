import { adminSupabase } from '@/lib/supabaseClient'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { TenantStatusToggle } from '@/components/admin/TenantStatusToggle'
import { ModuleAccessToggle } from '@/components/admin/ModuleAccessToggle'
import { formatDate, formatCurrency } from '@/lib/utils/formatters'

export default async function TenantDetailPage({
  params,
}: {
  params: { id: string }
}) {
  const { data: tenant, error } = await adminSupabase
    .from('core_tenants')
    .select('*')
    .eq('tenant_id', params.id)
    .eq('deleted_at', null)
    .single()

  if (error || !tenant) {
    notFound()
  }

  // Fetch subscription
  const { data: subscription } = await adminSupabase
    .from('subscriptions')
    .select('*, pricing_tiers(*)')
    .eq('tenant_id', params.id)
    .eq('deleted_at', null)
    .single()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{tenant.firm_name}</h1>
          <p className="mt-2 text-gray-600">Tenant ID: {tenant.tenant_id}</p>
        </div>
        <Link
          href="/dashboard/tenants"
          className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
        >
          ← Back to Tenants
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Tenant Details */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Tenant Information</h2>
          <dl className="space-y-4">
            <div>
              <dt className="text-sm font-medium text-gray-500">Firm Name</dt>
              <dd className="mt-1 text-sm text-gray-900">{tenant.firm_name}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Slug</dt>
              <dd className="mt-1 text-sm text-gray-900">{tenant.slug}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Status</dt>
              <dd className="mt-1">
                <TenantStatusToggle tenant={tenant} />
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Primary Contact Email</dt>
              <dd className="mt-1 text-sm text-gray-900">{tenant.primary_contact_email || 'N/A'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Created At</dt>
              <dd className="mt-1 text-sm text-gray-900">{formatDate(tenant.created_at)}</dd>
            </div>
          </dl>
        </div>

        {/* Subscription Details */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Subscription</h2>
          {subscription ? (
            <dl className="space-y-4">
              <div>
                <dt className="text-sm font-medium text-gray-500">Plan</dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {subscription.pricing_tiers?.tier_name || 'N/A'}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Status</dt>
                <dd className="mt-1">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                    subscription.status === 'active' ? 'bg-green-100 text-green-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {subscription.status}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Price</dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {formatCurrency(subscription.price_per_booking || 0)}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="text-sm text-gray-500">No active subscription</p>
          )}
        </div>
      </div>

      {/* Module Access Control */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Module Access</h2>
        <ModuleAccessToggle 
          tenantId={tenant.tenant_id} 
          subscriptionId={subscription?.subscription_id}
        />
      </div>
    </div>
  )
}

