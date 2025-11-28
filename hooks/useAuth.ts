'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface User {
  id: string
  email: string
  role: string
  first_name?: string
  last_name?: string
  tenant_id?: string
}

interface UseAuthResult {
  user: User | null
  loading: boolean
  error: string | null
  checkAuth: () => Promise<void>
}

/**
 * Hook for client-side authentication
 * Checks if user is authenticated and redirects if not
 */
export function useAuth(redirectTo: string = '/login'): UseAuthResult {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const checkAuth = async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch('/api/v1/auth/me', {
        credentials: 'include',
      })

      if (!response.ok) {
        if (response.status === 401) {
          router.push(redirectTo)
          return
        }
        throw new Error('Failed to check authentication')
      }

      const data = await response.json()
      setUser(data.user || data)
    } catch (err: any) {
      console.error('Auth check failed:', err)
      setError(err.message)
      router.push(redirectTo)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    checkAuth()
  }, [])

  return { user, loading, error, checkAuth }
}

/**
 * Hook for checking if user has required role
 */
export function useRequireRole(requiredRole: string | string[], redirectTo: string = '/login') {
  const { user, loading } = useAuth(redirectTo)
  const router = useRouter()

  useEffect(() => {
    if (!loading && user) {
      const roles = Array.isArray(requiredRole) ? requiredRole : [requiredRole]
      if (!roles.includes(user.role)) {
        router.push('/unauthorized')
      }
    }
  }, [user, loading, requiredRole, router])

  return { user, loading }
}

/**
 * Hook for checking if user has required permission
 */
export function useRequirePermission(requiredPermission: string, redirectTo: string = '/login') {
  const { user, loading } = useAuth(redirectTo)
  const router = useRouter()

  useEffect(() => {
    if (!loading && user) {
      // Check permission via API
      fetch(`/api/v1/auth/check-permission?permission=${requiredPermission}`, {
        credentials: 'include',
      })
        .then((res) => res.json())
        .then((data) => {
          if (!data.hasPermission) {
            router.push('/unauthorized')
          }
        })
        .catch(() => {
          router.push('/unauthorized')
        })
    }
  }, [user, loading, requiredPermission, router])

  return { user, loading }
}

