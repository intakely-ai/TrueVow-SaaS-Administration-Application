import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { getCRMIntegration, syncLeadToCRM, syncBookingToCRM } from '@/lib/integrations/crm/service'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/integrations/crm/sync
 * Trigger CRM sync for a lead or booking
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission
    const hasManagePermission = await hasPermission(user.id, Permissions.MANAGE_SETTINGS)
    if (!hasManagePermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to sync CRM' }, { status: 403 })
    }

    const body = await request.json()
    const { tenant_id, sync_type, lead_data, booking_data } = body

    if (!tenant_id || !sync_type) {
      return NextResponse.json({ error: 'Missing required fields: tenant_id, sync_type' }, { status: 400 })
    }

    // Get CRM integration for tenant
    const integration = await getCRMIntegration(tenant_id)
    if (!integration) {
      return NextResponse.json({ error: 'No CRM integration configured for this tenant' }, { status: 404 })
    }

    let result

    if (sync_type === 'lead' && lead_data) {
      result = await syncLeadToCRM(integration, {
        tenant_id,
        lead_id: lead_data.lead_id || '',
        lead_data: lead_data,
        action: lead_data.action || 'create',
      })
    } else if (sync_type === 'booking' && booking_data) {
      result = await syncBookingToCRM(integration, {
        tenant_id,
        booking_id: booking_data.booking_id || '',
        booking_data: booking_data,
        action: booking_data.action || 'create',
      })
    } else {
      return NextResponse.json({ error: 'Invalid sync_type or missing data' }, { status: 400 })
    }

    if (!result.success) {
      return NextResponse.json({ error: result.error || 'CRM sync failed' }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      crm_id: result.crm_lead_id || result.crm_event_id,
    })
  } catch (error: any) {
    logger.error('Error syncing to CRM:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

