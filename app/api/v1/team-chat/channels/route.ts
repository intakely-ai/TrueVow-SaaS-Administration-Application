import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

// GET /api/v1/team-chat/channels - List team channels
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const { searchParams } = new URL(request.url)
    const channelType = searchParams.get('type')
    const category = searchParams.get('category')
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')

    let query = adminSupabase
      .from('support_team_channels')
      .select(`
        *,
        created_by_user:system_admin_users!created_by (
          admin_id,
          name,
          email
        )
      `)
      .eq('is_archived', false)
      .order('last_message_at', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (channelType) {
      query = query.eq('channel_type', channelType)
    }

    if (category) {
      query = query.eq('category', category)
    }

    const { data: channels, error } = await query

    if (error) throw error

    return createSuccessResponse({ channels: channels || []  })
  } catch (error: any) {
    logger.error('Error fetching channels:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

// POST /api/v1/team-chat/channels - Create new channel
export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const body = await request.json()
    const {
      channel_name,
      channel_slug,
      channel_description,
      channel_type = 'public',
      category,
    } = body

    if (!channel_name || !channel_slug) {
      throw ApiErrors.BAD_REQUEST('channel_name and channel_slug are required')
    }

    // NOTE: Get current user from session
    const createdBy = '00000000-0000-0000-0000-000000000000' // Placeholder

    const { data: channel, error } = await adminSupabase
      .from('support_team_channels')
      .insert({
        channel_name,
        channel_slug,
        channel_description,
        channel_type,
        category: category || null,
        created_by: createdBy,
      })
      .select(`
        *,
        created_by_user:system_admin_users!created_by (
          admin_id,
          name,
          email
        )
      `)
      .single()

    if (error) throw error

    // Add creator as admin member
    await adminSupabase.from('support_channel_members').insert({
      channel_id: channel.channel_id,
      user_id: createdBy,
      role: 'admin',
    })

    return createSuccessResponse({ channel  }, 201)
  } catch (error: any) {
    logger.error('Error creating channel:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

