'use client'

import { useState, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Loader2, AlertCircle, CheckCircle } from 'lucide-react'

export default function CustomerPortalAccessPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [sessionToken, setSessionToken] = useState<string | null>(null)

  useEffect(() => {
    const token = searchParams.get('token')
    const ticketId = searchParams.get('ticket_id')

    if (!token) {
      setError('Missing access token')
      setLoading(false)
      return
    }

    // Validate token and create session
    async function validateToken() {
      try {
        const response = await fetch('/api/v1/customer-portal/auth/validate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        })

        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.error || 'Invalid or expired token')
        }

        const data = await response.json()
        setSessionToken(data.session_token)

        // Store session token in localStorage
        localStorage.setItem('customer_portal_session', data.session_token)
        localStorage.setItem('customer_portal_expires_at', data.expires_at)

        // Redirect to ticket view or tickets list
        if (ticketId) {
          router.push(`/customer-portal/tickets/${ticketId}`)
        } else {
          router.push('/customer-portal/tickets')
        }
      } catch (err: any) {
        setError(err.message || 'Failed to validate access token')
        setLoading(false)
      }
    }

    validateToken()
  }, [searchParams, router])

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-tv-bg-primary">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-tv-accent-primary" />
          <p className="text-sm text-tv-text-secondary">Validating access token...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-tv-bg-primary">
        <div className="text-center max-w-md">
          <AlertCircle className="h-12 w-12 mx-auto mb-4 text-red-500" />
          <h1 className="text-xl font-semibold text-tv-text-primary mb-2">Access Denied</h1>
          <p className="text-sm text-tv-text-secondary mb-6">{error}</p>
          <p className="text-xs text-tv-text-secondary">
            If you believe this is an error, please contact support.
          </p>
        </div>
      </div>
    )
  }

  return null
}

