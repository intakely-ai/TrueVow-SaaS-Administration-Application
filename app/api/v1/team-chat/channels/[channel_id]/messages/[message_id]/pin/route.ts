import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'

// POST /api/v1/team-chat/channels/[channel_id]/messages/[message_id]/pin - Pin/unpin message
export async function POST(
  request: NextRequest,
  { params }: { params: { channel_id: string; message_id: string } }
) {
  try {
    const body = await request.json()
    const { pin = true } = body

    // TODO: Get current user from session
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
    console.error('Error pinning message:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

