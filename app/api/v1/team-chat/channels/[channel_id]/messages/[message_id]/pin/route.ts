import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

// POST /api/v1/team-chat/channels/[channel_id]/messages/[message_id]/pin - Pin/unpin message
const bodySchema = z.object({
  // Basic validation - refine as needed
});

export const POST = withErrorHandler(
  withAuth(async (
  request: NextRequest,
  { params }: { params: { channel_id: string; message_id: string } }
) {
  try {
    const body = await request.json()
    const { pin = true } = body

    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }
    const userId = '00000000-0000-0000-0000-000000000000' // Placeholder

    const { data: message, error } = await adminSupabase
      .from('support_channel_messages')
      .update({
        is_pinned: pin,
        pinned_by: pin ? userId : null,
        pinned_at: pin ? new Date().toISOString() : null,
      })
      .eq('message_id', params.message_id)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ message })
  } catch (error: any) {
    logger.error('Error pinning message:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

