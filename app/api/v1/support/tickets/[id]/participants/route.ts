import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'

// GET /api/v1/support/tickets/[id]/participants - Get conversation participants
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { data: participants, error } = await adminSupabase
      .from('support_conversation_participants')
      .select(`
        *,
        system_admin_users (
          admin_id,
          name,
          email,
          role
        )
      `)
      .eq('ticket_id', params.id)
      .eq('is_active', true)

    if (error) throw error

    return NextResponse.json({ participants: participants || [] })
  } catch (error: any) {
    console.error('Error fetching participants:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// POST /api/v1/support/tickets/[id]/participants - Add participant to conversation
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const { user_id, role = 'participant', notify_on_new_message = true } = body

    if (!user_id) {
      return NextResponse.json(
        { error: 'user_id is required' },
        { status: 400 }
      )
    }

    // Check if already a participant
    const { data: existing } = await adminSupabase
      .from('support_conversation_participants')
      .select('participant_id')
      .eq('ticket_id', params.id)
      .eq('user_id', user_id)
      .eq('is_active', true)
      .single()

    if (existing) {
      return NextResponse.json(
        { error: 'User is already a participant' },
        { status: 400 }
      )
    }

    // Add participant
    const { data: participant, error } = await adminSupabase
      .from('support_conversation_participants')
      .insert({
        ticket_id: params.id,
        user_id,
        role,
        notify_on_new_message,
        notify_on_status_change: true,
        notify_on_escalation: true,
      })
      .select(`
        *,
        system_admin_users (
          admin_id,
          name,
          email,
          role
        )
      `)
      .single()

    if (error) throw error

    return NextResponse.json({ participant }, { status: 201 })
  } catch (error: any) {
    console.error('Error adding participant:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// DELETE /api/v1/support/tickets/[id]/participants - Remove participant
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('user_id')

    if (!userId) {
      return NextResponse.json(
        { error: 'user_id is required' },
        { status: 400 }
      )
    }

    const { error } = await adminSupabase
      .from('support_conversation_participants')
      .update({
        is_active: false,
        removed_at: new Date().toISOString(),
      })
      .eq('ticket_id', params.id)
      .eq('user_id', userId)
      .eq('is_active', true)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error removing participant:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

