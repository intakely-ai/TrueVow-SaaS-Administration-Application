import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getWebSocketServer } from '@/lib/websocket/server'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

// GET /api/v1/team-chat/channels/[channel_id]/messages - Get channel messages
const querySchema = z.object({
  limit: CommonSchemas.pagination.shape.limit,
  offset: CommonSchemas.pagination.shape.offset,
});

export const GET = withErrorHandler(
  withAuth(async (
  request: NextRequest,
  { params }: { params: { channel_id: string } }
) {
  try {
    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')
    const threadId = searchParams.get('thread_id')

    let query = adminSupabase
      .from('support_channel_messages')
      .select(`
        *,
        user:system_admin_users!user_id (
          admin_id,
          name,
          email
        ),
        pinned_by_user:system_admin_users!pinned_by (
          admin_id,
          name
        )
      `)
      .eq('channel_id', params.channel_id)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (threadId) {
      query = query.eq('thread_id', threadId)
    } else {
      query = query.is('thread_id', null) // Only top-level messages
    }

    const { data: messages, error } = await query

    if (error) throw error

    return NextResponse.json({ messages: (messages || []).reverse() }) // Reverse to show oldest first
  } catch (error: any) {
    logger.error('Error fetching messages:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// POST /api/v1/team-chat/channels/[channel_id]/messages - Send message
const bodySchema = z.object({
  // Basic validation - refine as needed
});

export const POST = withErrorHandler(
  withAuth(async (
  request: NextRequest,
  { params }: { params: { channel_id: string } }
) {
  try {
    const body = await request.json()
    const {
      message_text,
      parent_message_id,
      thread_id,
      mentions = [],
      attachments = [],
    } = body

    if (!message_text) {
      return NextResponse.json(
        { error: 'message_text is required' },
        { status: 400 }
      )
    }

    // TODO: Get current user from session
    const userId = '00000000-0000-0000-0000-000000000000' // Placeholder

    const { data: message, error } = await adminSupabase
      .from('support_channel_messages')
      .insert({
        channel_id: params.channel_id,
        user_id: userId,
        message_text,
        parent_message_id: parent_message_id || null,
        thread_id: thread_id || null,
        mentions,
        attachments,
        message_type: attachments.length > 0 ? 'file' : 'message',
      })
      .select(`
        *,
        user:system_admin_users!user_id (
          admin_id,
          name,
          email
        )
      `)
      .single()

    if (error) throw error

    // Broadcast via WebSocket
    const io = getWebSocketServer()
    if (io) {
      io.to(`team_channel:${params.channel_id}`).emit('message_received', {
        channelId: params.channel_id,
        message,
      })
    }

    return NextResponse.json({ message }, { status: 201 })
  } catch (error: any) {
    logger.error('Error sending message:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

