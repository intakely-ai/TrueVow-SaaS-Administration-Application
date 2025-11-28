'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'

interface AuthGuardProps {
  children: React.ReactNode
  requiredRole?: string | string[]
  requiredPermission?: string
  redirectTo?: string
  fallback?: React.ReactNode
}

/**
 * AuthGuard component - Protects routes that require authentication
 * 
 * Usage:
 * <AuthGuard requiredRole="admin">
 *   <YourProtectedContent />
 * </AuthGuard>
 */
export default function AuthGuard({
  children,
  requiredRole,
  requiredPermission,
  redirectTo = '/login',
  fallback,
}: AuthGuardProps) {
  const { user, loading } = useAuth(redirectTo)
  const router = useRouter()

  useEffect(() => {
    if (!loading && !user) {
      router.push(redirectTo)
      return
    }

    if (!loading && user) {
      // Check role if required
      if (requiredRole) {
        const roles = Array.isArray(requiredRole) ? requiredRole : [requiredRole]
        if (!roles.includes(user.role)) {
          router.push('/unauthorized')
          return
        }
      }

      // Check permission if required
      if (requiredPermission) {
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
    }
  }, [user, loading, requiredRole, requiredPermission, router, redirectTo])

  if (loading) {
    return (
      fallback || (
        <div className="flex h-screen items-center justify-center">
          <div className="text-center">
            <div className="mb-4 h-8 w-8 animate-spin rounded-full border-4 border-tv-accent-primary border-t-transparent mx-auto"></div>
            <p className="text-sm text-tv-text-secondary">Checking authentication...</p>
          </div>
        </div>
      )
    )
  }

  if (!user) {
    return null // Will redirect
  }

  return <>{children}</>
}

