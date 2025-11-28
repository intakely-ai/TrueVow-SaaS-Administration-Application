'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { initGoogleAnalytics, trackPageView, trackScrollDepth } from '@/lib/analytics/googleAnalytics'
import { initMicrosoftClarity } from '@/lib/analytics/microsoftClarity'

/**
 * Analytics Provider Component
 * 
 * Automatically:
 * - Initializes Google Analytics 4
 * - Initializes Microsoft Clarity
 * - Tracks page views
 * - Tracks scroll depth on all pages
 */
export default function AnalyticsProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  useEffect(() => {
    // Initialize analytics on mount
    initGoogleAnalytics()
    initMicrosoftClarity()
  }, [])

  useEffect(() => {
    // Track page view on route change
    if (pathname) {
      trackPageView(pathname)
    }
  }, [pathname])

  useEffect(() => {
    // Track scroll depth on all pages
    // This will track 25%, 50%, 75%, 90%, 100% scroll milestones
    trackScrollDepth()
  }, [pathname])

  return <>{children}</>
}

