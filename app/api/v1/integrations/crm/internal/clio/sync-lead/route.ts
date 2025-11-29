import { NextRequest, NextResponse } from 'next/server'
import { syncLeadToCRM } from '@/lib/integrations/crm/fastapi-client'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/integrations/crm/internal/clio/sync-lead
 * Internal endpoint that calls FastAPI CRM service
 * 
 * This bridges TypeScript API routes to Python CRM clients via FastAPI
 */
const bodySchema = z.object({
  // Basic validation - refine as needed
});

export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) {
  try {
    const body = await request.json()
    const { api_key, lead_data, action, account_id } = body

    if (!api_key || !lead_data) {
      return NextResponse.json({ error: 'Missing api_key or lead_data' }, { status: 400 })
    }

    // Call FastAPI service
    const result = await syncLeadToCRM({
      provider: 'clio',
      api_key,
      lead_data,
      action: action || 'create',
      account_id,
    })

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'CRM sync failed' },
        { status: 500 }
      )
    }

    return NextResponse.json(result)
  } catch (error: any) {
    logger.error('Error calling CRM API:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}
