'use client'

import Link from 'next/link'

interface PhoneConfig {
  provider: 'twilio'
  accountSid: string
  authToken: string
  phoneNumber: string
  status: 'configured' | 'not_configured' | 'error'
  lastTest?: string
  testResult?: 'success' | 'failed'
  callVolume: number
  successRate: number
}

const MOCK_PHONE_CONFIG: PhoneConfig = {
  provider: 'twilio',
  accountSid: 'AC****************************',
  authToken: '****************************',
  phoneNumber: '+1 (555) 123-4567',
  status: 'configured',
  lastTest: '2025-01-19T10:00:00Z',
  testResult: 'success',
  callVolume: 1245,
  successRate: 97.2,
}

export default function PhoneIntegrationPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/tools" className="text-xs text-tv-text-secondary hover:text-tv-text-primary">
              Tools
            </Link>
            <span className="text-xs text-tv-text-secondary">/</span>
            <span className="text-xs font-medium text-tv-text-primary">Phone Integration</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-tv-text-primary">Phone Integration</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Configure Twilio for phone number management, call routing, and voice services.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
            Test Connection
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Status</p>
          <p className="mt-1 text-lg font-semibold text-tv-text-primary">
            {MOCK_PHONE_CONFIG.status === 'configured' ? 'Configured' : 'Not Configured'}
          </p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Call Volume (30d)</p>
          <p className="mt-1 text-lg font-semibold text-tv-text-primary">
            {MOCK_PHONE_CONFIG.callVolume.toLocaleString()}
          </p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Success Rate</p>
          <p className="mt-1 text-lg font-semibold text-tv-text-primary">
            {MOCK_PHONE_CONFIG.successRate.toFixed(1)}%
          </p>
        </div>
      </div>

      {/* Twilio Configuration */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <h2 className="mb-4 text-lg font-semibold text-tv-text-primary">Twilio Configuration</h2>
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-tv-text-secondary">Account SID</label>
            <input
              type="text"
              value={MOCK_PHONE_CONFIG.accountSid}
              readOnly
              className="w-full rounded-lg border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-tv-text-secondary">Auth Token</label>
            <input
              type="password"
              value={MOCK_PHONE_CONFIG.authToken}
              readOnly
              className="w-full rounded-lg border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-tv-text-secondary">Phone Number</label>
            <input
              type="text"
              value={MOCK_PHONE_CONFIG.phoneNumber}
              readOnly
              className="w-full rounded-lg border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
            />
          </div>
          {MOCK_PHONE_CONFIG.lastTest && (
            <div className="rounded-lg border border-tv-border bg-tv-bg-primary p-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-tv-text-primary">Last Test</p>
                  <p className="text-[11px] text-tv-text-secondary">
                    {new Date(MOCK_PHONE_CONFIG.lastTest).toLocaleString()}
                  </p>
                </div>
                {MOCK_PHONE_CONFIG.testResult === 'success' ? (
                  <span className="inline-flex rounded-pill bg-emerald-500/10 px-2 py-[2px] text-[10px] font-semibold text-emerald-300">
                    Success
                  </span>
                ) : (
                  <span className="inline-flex rounded-pill bg-red-500/10 px-2 py-[2px] text-[10px] font-semibold text-red-300">
                    Failed
                  </span>
                )}
              </div>
            </div>
          )}
          <div className="flex gap-2">
            <button className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md">
              Save Configuration
            </button>
            <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
              Test Connection
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

