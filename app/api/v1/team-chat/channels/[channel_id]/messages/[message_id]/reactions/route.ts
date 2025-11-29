import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

// POST /api/v1/team-chat/channels/[channel_id]/messages/[message_id]/reactions - Add/remove reaction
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
    const { emoji, action = 'toggle' } = body // action: 'add' | 'remove' | 'toggle'

    if (!emoji) {
      return NextResponse.json(
        { error: 'emoji is required' },
        { status: 400 }
      )
    }

    // TODO: Get current user from session
    const userId = '00000000-0000-0000-0000-000000000000' // Placeholder

    // Get current message
    const { data: message, error: fetchError } = await adminSupabase
      .from('support_channel_messages')
      .select('reactions')
      .eq('message_id', params.message_id)
      .single()

    if (fetchError) throw fetchError

    const currentReactions = (message.reactions as Record<string, string[]>) || {}
    const emojiReactions = currentReactions[emoji] || []

    let updatedReactions: Record<string, string[]>

    if (action === 'add' || (action === 'toggle' && !emojiReactions.includes(userId))) {
      // Add reaction
      updatedReactions = {
        ...currentReactions,
        [emoji]: [...emojiReactions, userId],
      }
    } else {
      // Remove reaction
      updatedReactions = {
        ...currentReactions,
        [emoji]: emojiReactions.filter((id) => id !== userId),
      }
      // Remove emoji key if no reactions left
      if (updatedReactions[emoji].length === 0) {
        delete updatedReactions[emoji]
      }
    }

    // Update message
    const { data: updatedMessage, error: updateError } = await adminSupabase
      .from('support_channel_messages')
      .update({ reactions: updatedReactions })
      .eq('message_id', params.message_id)
      .select()
      .single()

    if (updateError) throw updateError

    return NextResponse.json({ message: updatedMessage })
  } catch (error: any) {
    logger.error('Error updating reaction:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

