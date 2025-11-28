/**
 * Microsoft Clarity Integration
 * 
 * FREE analytics tool perfect for:
 * - Heatmaps (where users click, focus, scroll)
 * - Session recordings (watch user sessions)
 * - Scroll depth visualization
 * - Click tracking
 * - User behavior analysis
 * 
 * Better than Google Analytics for heatmaps and visual behavior tracking!
 */

declare global {
  interface Window {
    clarity: (command: string, id: string, ...args: any[]) => void
  }
}

export const CLARITY_PROJECT_ID = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID || ''

/**
 * Initialize Microsoft Clarity
 */
export function initMicrosoftClarity() {
  if (!CLARITY_PROJECT_ID || typeof window === 'undefined') {
    return
  }

  // Clarity script
  const script = document.createElement('script')
  script.type = 'text/javascript'
  script.innerHTML = `
    (function(c,l,a,r,i,t,y){
      c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
      t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
      y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
    })(window, document, "clarity", "script", "${CLARITY_PROJECT_ID}");
  `
  document.head.appendChild(script)
}

/**
 * Track custom event in Clarity
 */
export function trackClarityEvent(name: string, value?: string) {
  if (typeof window === 'undefined' || !window.clarity) return

  window.clarity('event', name, value)
}

/**
 * Identify user (optional, for better session tracking)
 */
export function identifyClarityUser(userId: string, metadata?: Record<string, string>) {
  if (typeof window === 'undefined' || !window.clarity) return

  // Clarity doesn't have a direct identify method, but you can set metadata
  // This is useful for filtering sessions by user type
  if (metadata) {
    Object.entries(metadata).forEach(([key, value]) => {
      trackClarityEvent(`user_${key}`, value)
    })
  }
}

