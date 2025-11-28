'use client'

import { useEffect, useState } from 'react'
import { useUser } from '@supabase/auth-helpers-react'
import { trackPageView, trackInteraction } from '@/lib/security/timeTracking/middleware'

/**
 * Hook to automatically track page views and interactions
 */
export function useTimeTracking() {
  const user = useUser()
  const [isTracking, setIsTracking] = useState(false)

  useEffect(() => {
    if (!user) return

    setIsTracking(true)

    // Track page view
    const pathname = window.location.pathname
    trackPageView(user.id, pathname, {
      referrer: document.referrer,
      timestamp: new Date().toISOString()
    })

    // Track interactions
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      const componentName = target.getAttribute('data-component') || target.tagName.toLowerCase()
      const action = target.getAttribute('data-action') || 'click'
      
      trackInteraction(user.id, componentName, action, {
        path: pathname,
        timestamp: new Date().toISOString()
      })
    }

    document.addEventListener('click', handleClick)

    return () => {
      document.removeEventListener('click', handleClick)
      setIsTracking(false)
    }
  }, [user])

  return { isTracking }
}

