import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/support/tickets/[id]/tags
 * Get tags for a ticket
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const ticketId = params.id

    // Get tags from ticket (stored in JSONB tags column or separate table)
    const { data: ticket, error } = await adminSupabase
      .from('support_tickets')
      .select('tags')
      .eq('ticket_id', ticketId)
      .is('deleted_at', null)
      .single()

    if (error) {
      logger.error('Error fetching tags:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ tags: ticket?.tags || [] })
  } catch (error: any) {
    logger.error('Error fetching tags:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/support/tickets/[id]/tags
 * Add a tag to a ticket
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const ticketId = params.id
    const body = await request.json()
    const { tag_id } = body

    if (!tag_id) {
      return NextResponse.json({ error: 'Missing tag_id' }, { status: 400 })
    }

    // Get current tags
    const { data: ticket, error: ticketError } = await adminSupabase
      .from('support_tickets')
      .select('tags')
      .eq('ticket_id', ticketId)
      .is('deleted_at', null)
      .single()

    if (ticketError || !ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 })
    }

    const currentTags = (ticket.tags as string[]) || []
    if (currentTags.includes(tag_id)) {
      return NextResponse.json({ error: 'Tag already exists' }, { status: 400 })
    }

    // Add tag
    const updatedTags = [...currentTags, tag_id]

    const { error: updateError } = await adminSupabase
      .from('support_tickets')
      .update({
        tags: updatedTags,
        updated_at: new Date().toISOString(),
        updated_by: user.id,
      })
      .eq('ticket_id', ticketId)

    if (updateError) {
      logger.error('Error adding tag:', updateError)
      return NextResponse.json({ error: updateError.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, tags: updatedTags })
  } catch (error: any) {
    logger.error('Error adding tag:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * DELETE /api/v1/support/tickets/[id]/tags
 * Remove a tag from a ticket
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const ticketId = params.id
    const { searchParams } = new URL(request.url)
    const tagId = searchParams.get('tag_id')

    if (!tagId) {
      return NextResponse.json({ error: 'Missing tag_id' }, { status: 400 })
    }

    // Get current tags
    const { data: ticket, error: ticketError } = await adminSupabase
      .from('support_tickets')
      .select('tags')
      .eq('ticket_id', ticketId)
      .is('deleted_at', null)
      .single()

    if (ticketError || !ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 })
    }

    const currentTags = (ticket.tags as string[]) || []
    const updatedTags = currentTags.filter((tag) => tag !== tagId)

    // Remove tag
    const { error: updateError } = await adminSupabase
      .from('support_tickets')
      .update({
        tags: updatedTags,
        updated_at: new Date().toISOString(),
        updated_by: user.id,
      })
      .eq('ticket_id', ticketId)

    if (updateError) {
      logger.error('Error removing tag:', updateError)
      return NextResponse.json({ error: updateError.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, tags: updatedTags })
  } catch (error: any) {
    logger.error('Error removing tag:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

