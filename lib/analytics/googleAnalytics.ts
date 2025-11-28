/**
 * Google Analytics 4 (GA4) Integration
 * 
 * Tracks:
 * - Page views
 * - User behavior
 * - Conversions
 * - Custom events
 * - Scroll depth (via enhanced measurement)
 */

declare global {
  interface Window {
    gtag: (
      command: 'config' | 'event' | 'js' | 'set',
      targetId: string | Date,
      config?: Record<string, any>
    ) => void
    dataLayer: any[]
  }
}

export const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || ''

/**
 * Initialize Google Analytics
 */
export function initGoogleAnalytics() {
  if (!GA_MEASUREMENT_ID || typeof window === 'undefined') {
    return
  }

  // Initialize dataLayer
  window.dataLayer = window.dataLayer || []
  function gtag(...args: any[]) {
    window.dataLayer.push(args)
  }
  window.gtag = gtag

  // Load GA4 script
  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`
  document.head.appendChild(script)

  // Configure GA4
  gtag('js', new Date())
  gtag('config', GA_MEASUREMENT_ID, {
    page_path: window.location.pathname,
    anonymize_ip: true, // GDPR compliance
    cookie_flags: 'SameSite=None;Secure',
  })

  // Enable enhanced measurement for scroll depth
  // This automatically tracks 90% scroll depth
  // For custom milestones (25%, 50%, 75%), use trackScrollDepth()
}

/**
 * Track page view
 */
export function trackPageView(url: string) {
  if (typeof window === 'undefined' || !window.gtag) return

  window.gtag('config', GA_MEASUREMENT_ID, {
    page_path: url,
  })
}

/**
 * Track custom event
 */
export function trackEvent(
  eventName: string,
  eventParams?: {
    category?: string
    label?: string
    value?: number
    [key: string]: any
  }
) {
  if (typeof window === 'undefined' || !window.gtag) return

  window.gtag('event', eventName, {
    ...eventParams,
  })
}

/**
 * Track conversion
 */
export function trackConversion(
  value: number,
  currency: string = 'USD',
  transactionId?: string
) {
  if (typeof window === 'undefined' || !window.gtag) return

  window.gtag('event', 'conversion', {
    value,
    currency,
    transaction_id: transactionId,
  })
}

/**
 * Track scroll depth milestones
 * Call this on pages where you want granular scroll tracking
 */
export function trackScrollDepth() {
  if (typeof window === 'undefined') return

  const scrollDepths = [25, 50, 75, 90, 100]
  const triggeredDepths = new Set<number>()

  function checkScrollDepth() {
    const scrollPercent = Math.round(
      ((window.scrollY + window.innerHeight) / document.documentElement.scrollHeight) * 100
    )

    scrollDepths.forEach((depth) => {
      if (scrollPercent >= depth && !triggeredDepths.has(depth)) {
        triggeredDepths.add(depth)
        trackEvent('scroll_depth', {
          depth_percent: depth,
          page_path: window.location.pathname,
        })
      }
    })
  }

  // Throttle scroll events
  let scrollTimeout: NodeJS.Timeout
  window.addEventListener('scroll', () => {
    clearTimeout(scrollTimeout)
    scrollTimeout = setTimeout(checkScrollDepth, 100)
  })

  // Check on load
  window.addEventListener('load', checkScrollDepth)
}

/**
 * Track button clicks
 */
export function trackClick(elementId: string, label?: string) {
  trackEvent('click', {
    category: 'engagement',
    label: label || elementId,
    element_id: elementId,
  })
}

/**
 * Track form submissions
 */
export function trackFormSubmit(formName: string, success: boolean = true) {
  trackEvent(success ? 'form_submit_success' : 'form_submit_error', {
    category: 'form',
    form_name: formName,
  })
}

/**
 * Track user engagement
 */
export function trackEngagement(action: string, details?: Record<string, any>) {
  trackEvent('user_engagement', {
    category: 'engagement',
    action,
    ...details,
  })
}

