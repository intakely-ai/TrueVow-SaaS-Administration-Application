import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/admin/onboarding
 * Get all tenants in onboarding with progress tracking
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const searchParams = request.nextUrl.searchParams
    const status = searchParams.get('status')

    let query = adminSupabase
      .from('core_tenants')
      .select(`
        tenant_id,
        firm_name,
        firm_slug,
        account_status,
        onboarding_completed,
        onboarding_step,
        created_at,
        primary_contact_email
      `)
      .in('account_status', ['onboarding', 'trial'])
      .is('deleted_at', null)
      .order('created_at', { ascending: false })

    const { data: tenants, error } = await query

    if (error) {
      logger.error('Error fetching onboarding tenants:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    const SLA_TARGET_DAYS = 7

    // Enrich with progress and SLA data
    const enrichedTenants = (tenants || []).map((tenant: any) => {
      const createdDate = new Date(tenant.created_at)
      const now = new Date()
      const daysSinceStart = Math.floor((now.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24))

      // Calculate progress based on onboarding step
      const stepOrder = getStepOrder(tenant.onboarding_step)
      const totalSteps = 6
      const progressPercentage = tenant.onboarding_completed
        ? 100
        : Math.round((stepOrder / totalSteps) * 100)

      // Calculate SLA status
      const daysRemaining = SLA_TARGET_DAYS - daysSinceStart
      let slaStatus: 'on_track' | 'at_risk' | 'overdue' = 'on_track'
      if (daysRemaining < 0) {
        slaStatus = 'overdue'
      } else if (daysRemaining <= 2) {
        slaStatus = 'at_risk'
      }

      // Estimate completion date
      const estimatedCompletion = new Date(createdDate)
      estimatedCompletion.setDate(estimatedCompletion.getDate() + SLA_TARGET_DAYS)

      return {
        ...tenant,
        onboarding_started_at: tenant.created_at,
        progress_percentage: progressPercentage,
        sla_status: slaStatus,
        days_since_start: daysSinceStart,
        estimated_completion: estimatedCompletion.toISOString(),
      }
    })

    // Filter by status if provided
    let filtered = enrichedTenants
    if (status === 'in_progress') {
      filtered = enrichedTenants.filter((t: any) => !t.onboarding_completed)
    } else if (status === 'at_risk') {
      filtered = enrichedTenants.filter((t: any) => t.sla_status === 'at_risk')
    } else if (status === 'overdue') {
      filtered = enrichedTenants.filter((t: any) => t.sla_status === 'overdue')
    }

    return createSuccessResponse({ tenants: filtered  })
  } catch (error: any) {
    logger.error('Error fetching onboarding tenants:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

function getStepOrder(step?: string): number {
  const steps: Record<string, number> = {
    account_created: 1,
    payment_added: 2,
    first_call: 3,
    settings_configured: 4,
    first_booking: 5,
    onboarding_complete: 6,
  }
  return step ? steps[step] || 0 : 0
}

