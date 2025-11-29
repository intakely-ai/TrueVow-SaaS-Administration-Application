import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware';

/**
 * GET /api/v1/tenants/{tenant_id}/fsm-script
 * Returns deterministic FSM script configuration for Tenant App
 * 
 * Authentication: Bearer token (tenant-specific API key)
 */
export const GET = withErrorHandler(
  withAuth(async (
  request: NextRequest,
  { params }: { params: { tenant_id: string } }
) {
  try {
    // TODO: Implement API key authentication
    const tenantId = params.tenant_id

    // Verify tenant exists
    const { data: tenant, error: tenantError } = await adminSupabase
      .from('core_tenants')
      .select('tenant_id')
      .eq('tenant_id', tenantId)
      .eq('deleted_at', null)
      .single()

    if (tenantError || !tenant) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 })
    }

    // Fetch FSM script configuration
    // TODO: Create tenant_fsm_config table if it doesn't exist
    const { data: fsmConfig } = await adminSupabase
      .from('tenant_fsm_config')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('version', { ascending: false })
      .limit(1)
      .single()

    // If no custom FSM config, return default
    if (!fsmConfig) {
      // Return default FSM script structure
      return NextResponse.json({
        version: '1.0.0',
        states: [
          {
            id: 'greeting',
            name: 'Greeting',
            type: 'prompt',
            content: "Hi there! I'm Benjamin, your dedicated assistant here at {firm_name}. This call is private. No recording is made. Nothing you say will be shared without your consent.",
            next_node_id: 'caller_status',
          },
          {
            id: 'caller_status',
            name: 'Caller Status',
            type: 'condition',
            content: 'Is this your first time calling us?',
            next_node_id: 'practice_area_identification',
          },
          // Add more default states as needed
        ],
      })
    }

    // Return custom FSM script
    return NextResponse.json({
      version: fsmConfig.version || '1.0.0',
      states: fsmConfig.states || [],
    })
  } catch (error: any) {
    logger.error('Error fetching FSM script:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

