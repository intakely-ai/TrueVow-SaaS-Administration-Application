import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

// GET /api/v1/team-chat/channels/[channel_id] - Get channel details
export const GET = withErrorHandler(
  withAuth(async (
  request: NextRequest,
  { params }: { params: { channel_id: string } }
) {
  try {
    const { data: channel, error } = await adminSupabase
      .from('support_team_channels')
      .select(`
        *,
        created_by_user:system_admin_users!created_by (
          admin_id,
          name,
          email
        )
      `)
      .eq('channel_id', params.channel_id)
      .eq('is_archived', false)
      .single()

    if (error) throw error

    return NextResponse.json({ channel })
  } catch (error: any) {
    logger.error('Error fetching channel:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// PATCH /api/v1/team-chat/channels/[channel_id] - Update channel
export const PATCH = withErrorHandler(
  withAuth(async (
  request: NextRequest,
  { params }: { params: { channel_id: string } }
) {
  try {
    const body = await request.json()
    const updates: any = {}

    if (body.channel_name) updates.channel_name = body.channel_name
    if (body.channel_description !== undefined) updates.channel_description = body.channel_description
    if (body.category !== undefined) updates.category = body.category
    if (body.is_archived !== undefined) {
      updates.is_archived = body.is_archived
      if (body.is_archived) {
        updates.archived_at = new Date().toISOString()
      }
    }

    const { data: channel, error } = await adminSupabase
      .from('support_team_channels')
      .update(updates)
      .eq('channel_id', params.channel_id)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ channel })
  } catch (error: any) {
    logger.error('Error updating channel:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

