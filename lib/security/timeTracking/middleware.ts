/**
 * Time Tracking Middleware
 * 
 * Automatically tracks time for API requests and user activities
 */

import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { recordActivity, startSession, endSession } from './timeTracker'

/**
 * Middleware to track API request time
 */
export async function timeTrackingMiddleware(
  request: NextRequest,
  handler: (req: NextRequest) => Promise<NextResponse>
): Promise<NextResponse> {
  const startTime = Date.now()
  
  try {
    // Get user from request
    const supabase = createServerClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (user) {
      // Record activity
      await recordActivity(user.id, {
        actionType: `${request.method} ${request.nextUrl.pathname}`,
        resourceType: 'api_request',
        metadata: {
          method: request.method,
          path: request.nextUrl.pathname,
          userAgent: request.headers.get('user-agent') || undefined,
          ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || undefined
        }
      })
    }

    // Execute handler
    const response = await handler(request)

    // Calculate duration
    const duration = Date.now() - startTime

    // Log time if significant (more than 1 second)
    if (duration > 1000 && user) {
      // This could be logged to a separate API time tracking table
      console.log(`[Time Tracking] API ${request.method} ${request.nextUrl.pathname} took ${duration}ms`)
    }

    return response
  } catch (error) {
    console.error('[Time Tracking Middleware] Error:', error)
    // Still execute handler even if tracking fails
    return handler(request)
  }
}

/**
 * Track page view activity
 */
export async function trackPageView(
  userId: string,
  pagePath: string,
  metadata?: Record<string, any>
): Promise<void> {
  try {
    await recordActivity(userId, {
      actionType: 'page_view',
      resourceType: 'page',
      resourceId: pagePath,
      metadata: {
        path: pagePath,
        ...metadata
      }
    })
  } catch (error) {
    console.error('[Time Tracking] Error tracking page view:', error)
  }
}

/**
 * Track component interaction
 */
export async function trackInteraction(
  userId: string,
  componentName: string,
  action: string,
  metadata?: Record<string, any>
): Promise<void> {
  try {
    await recordActivity(userId, {
      actionType: `${componentName}.${action}`,
      resourceType: 'component',
      resourceId: componentName,
      metadata: {
        component: componentName,
        action,
        ...metadata
      }
    })
  } catch (error) {
    console.error('[Time Tracking] Error tracking interaction:', error)
  }
}

/**
 * Track task work time
 */
export async function trackTaskWork(
  userId: string,
  taskId: string,
  durationMinutes: number,
  metadata?: Record<string, any>
): Promise<void> {
  try {
    await recordActivity(userId, {
      actionType: 'task_work',
      resourceType: 'task',
      resourceId: taskId,
      metadata: {
        taskId,
        durationMinutes,
        ...metadata
      }
    })
  } catch (error) {
    console.error('[Time Tracking] Error tracking task work:', error)
  }
}

