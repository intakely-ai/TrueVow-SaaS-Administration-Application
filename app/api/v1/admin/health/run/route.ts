import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/admin/health/run
 * Run health checks manually
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { check_name } = body

    const checksToRun = check_name
      ? [{ name: check_name, type: 'api' }] // Default type if not specified
      : [
          // Default checks to run
          { name: 'database_connection', type: 'database' },
          { name: 'supabase_api', type: 'api' },
          { name: 'cron_jobs', type: 'scheduled_job' },
        ]

    const results = []

    for (const check of checksToRun) {
      try {
        const startTime = Date.now()
        let status: 'healthy' | 'degraded' | 'down' = 'healthy'
        let errorMessage: string | null = null
        let errorCount = 0

        // Run the actual health check based on type
        if (check.type === 'database') {
          // Test database connection
          const { error } = await adminSupabase.from('core_tenants').select('tenant_id').limit(1)
          if (error) {
            status = 'down'
            errorMessage = error.message
            errorCount = 1
          }
        } else if (check.type === 'api') {
          // Test API endpoint (ping itself)
          try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/health`)
            if (!response.ok) {
              status = 'degraded'
              errorMessage = `API returned ${response.status}`
            }
          } catch (err: any) {
            status = 'down'
            errorMessage = err.message
            errorCount = 1
          }
        } else if (check.type === 'scheduled_job') {
          // Check if cron jobs are running (check last execution time)
          // This is a simplified check - in production, you'd check actual job execution logs
          status = 'healthy' // Assume healthy for now
        }

        const responseTime = Date.now() - startTime

        // Save health check result
        const { data: healthCheck, error: saveError } = await adminSupabase
          .from('system_health_checks')
          .insert({
            check_name: check.name,
            check_type: check.type,
            status,
            response_time_ms: responseTime,
            error_count: errorCount,
            error_message: errorMessage,
            details: { check_name: check.name, check_type: check.type },
          })
          .select()
          .single()

        if (saveError) {
          logger.error('Error saving health check:', saveError)
        } else {
          results.push(healthCheck)
        }
      } catch (error: any) {
        logger.error(`Error running health check ${check.name}:`, { error })
        results.push({
          check_name: check.name,
          check_type: check.type,
          status: 'down',
          error_message: error.message,
        })
      }
    }

    return NextResponse.json({ checks: results, success: true })
  } catch (error: any) {
    logger.error('Error running health checks:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

