import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/integrations/crm/disconnect
 * Disconnect a CRM integration
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { tenant_id, integration_id } = body

    if (!tenant_id || !integration_id) {
      return NextResponse.json(
        { error: 'Missing required fields: tenant_id, integration_id' },
        { status: 400 }
      )
    }

    // Disable connection (soft delete)
    const { error: updateError } = await adminSupabase
      .from('integration_tenant_connections')
      .update({
        is_enabled: false,
        deleted_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('tenant_id', tenant_id)
      .eq('integration_id', integration_id)

    if (updateError) {
      logger.error('Error disconnecting:', updateError)
      return NextResponse.json(
        { error: 'Failed to disconnect' },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true, message: 'Disconnected successfully' })
  } catch (error: any) {
    logger.error('Error disconnecting CRM:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

