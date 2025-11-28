/**
 * Simple time formatting utilities
 * Fallback if date-fns is not available
 */

export function formatDistanceToNow(date: Date | string, options?: { addSuffix?: boolean }): string {
  const now = new Date()
  const then = typeof date === 'string' ? new Date(date) : date
  const diffMs = now.getTime() - then.getTime()
  const diffSeconds = Math.floor(diffMs / 1000)
  const diffMinutes = Math.floor(diffSeconds / 60)
  const diffHours = Math.floor(diffMinutes / 60)
  const diffDays = Math.floor(diffHours / 24)

  let result: string

  if (diffSeconds < 60) {
    result = `${diffSeconds} second${diffSeconds !== 1 ? 's' : ''}`
  } else if (diffMinutes < 60) {
    result = `${diffMinutes} minute${diffMinutes !== 1 ? 's' : ''}`
  } else if (diffHours < 24) {
    result = `${diffHours} hour${diffHours !== 1 ? 's' : ''}`
  } else if (diffDays < 7) {
    result = `${diffDays} day${diffDays !== 1 ? 's' : ''}`
  } else {
    const diffWeeks = Math.floor(diffDays / 7)
    result = `${diffWeeks} week${diffWeeks !== 1 ? 's' : ''}`
  }

  return options?.addSuffix ? `${result} ago` : result
}

