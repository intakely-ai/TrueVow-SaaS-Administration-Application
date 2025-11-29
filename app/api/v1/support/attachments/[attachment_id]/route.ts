import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';

/**
 * GET /api/v1/support/attachments/[attachment_id]
 * Download attachment
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { attachment_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: attachment, error } = await adminSupabase
      .from('support_attachments')
      .select('*')
      .eq('attachment_id', params.attachment_id)
      .single()

    if (error || !attachment) {
      return NextResponse.json({ error: 'Attachment not found' }, { status: 404 })
    }

    // Check if user has access to this ticket
    const { data: ticket } = await adminSupabase
      .from('support_tickets')
      .select('ticket_id, assigned_to')
      .eq('ticket_id', attachment.ticket_id)
      .single()

    if (!ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 })
    }

    // Convert base64 back to buffer
    const buffer = Buffer.from(attachment.file_content, 'base64')

    // Return file with appropriate headers
    return new NextResponse(buffer, {
      headers: {
        'Content-Type': attachment.file_type || 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${attachment.file_name}"`,
        'Content-Length': buffer.length.toString(),
      },
    })
  } catch (error: any) {
    logger.error('Error downloading attachment:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * DELETE /api/v1/support/attachments/[attachment_id]
 * Delete attachment
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { attachment_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Soft delete attachment
    const { error } = await adminSupabase
      .from('support_attachments')
      .update({
        deleted_at: new Date().toISOString(),
      })
      .eq('attachment_id', params.attachment_id)

    if (error) {
      logger.error('Error deleting attachment:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    logger.error('Error deleting attachment:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

