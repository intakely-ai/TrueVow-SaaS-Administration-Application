import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/sales/calendar/integrations
 * Get calendar integrations for current user
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('user_id') || user.id
    const provider = searchParams.get('provider')

    let query = adminSupabase
      .from('sales_calendar_integrations')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (provider) {
      query = query.eq('calendar_provider', provider)
    }

    const { data, error } = await query

    if (error) {
      logger.error('Error fetching calendar integrations:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Don't return encrypted tokens
    const sanitized = (data || []).map(integration => ({
      ...integration,
      access_token_encrypted: undefined,
      refresh_token_encrypted: undefined
    }))

    return NextResponse.json({ integrations: sanitized })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/sales/calendar/integrations:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/sales/calendar/integrations
 * Connect a calendar integration
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      calendar_provider,
      calendar_id,
      access_token_encrypted,
      refresh_token_encrypted
    } = body

    if (!calendar_provider || !calendar_id || !access_token_encrypted) {
      return NextResponse.json(
        { error: 'Missing required fields: calendar_provider, calendar_id, access_token_encrypted' },
        { status: 400 }
      )
    }

    // Check if integration already exists
    const { data: existing } = await adminSupabase
      .from('sales_calendar_integrations')
      .select('*')
      .eq('user_id', user.id)
      .eq('calendar_provider', calendar_provider)
      .single()

    if (existing) {
      // Update existing
      const { data, error } = await adminSupabase
        .from('sales_calendar_integrations')
        .update({
          calendar_id,
          access_token_encrypted,
          refresh_token_encrypted,
          sync_status: 'active',
          last_synced_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('integration_id', existing.integration_id)
        .select()
        .single()

      if (error) {
        logger.error('Error updating calendar integration:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
      }

      return NextResponse.json({ integration: data })
    } else {
      // Create new
      const { data, error } = await adminSupabase
        .from('sales_calendar_integrations')
        .insert({
          user_id: user.id,
          calendar_provider,
          calendar_id,
          access_token_encrypted,
          refresh_token_encrypted,
          sync_enabled: true,
          sync_status: 'active'
        })
        .select()
        .single()

      if (error) {
        logger.error('Error creating calendar integration:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
      }

      return NextResponse.json({ integration: data }, { status: 201 })
    }
  } catch (error: any) {
    logger.error('Error in POST /api/v1/sales/calendar/integrations:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

