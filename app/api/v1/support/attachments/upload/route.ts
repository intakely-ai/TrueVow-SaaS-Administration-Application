import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';

/**
 * POST /api/v1/support/attachments/upload
 * Upload attachment for support ticket
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File
    const ticketId = formData.get('ticket_id') as string

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    if (!ticketId) {
      return NextResponse.json({ error: 'ticket_id is required' }, { status: 400 })
    }

    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024 // 10MB
    if (file.size > maxSize) {
      return NextResponse.json({ error: 'File size exceeds 10MB limit' }, { status: 400 })
    }

    // Convert file to base64 for storage
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    const base64Content = buffer.toString('base64')

    // Store attachment metadata in database
    const { data: attachment, error } = await adminSupabase
      .from('support_attachments')
      .insert({
        ticket_id: ticketId,
        file_name: file.name,
        file_type: file.type,
        file_size: file.size,
        file_content: base64Content, // Store as base64 (in production, use object storage)
        uploaded_by: user.id,
      })
      .select()
      .single()

    if (error) {
      logger.error('Error storing attachment:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      attachment: {
        attachment_id: attachment.attachment_id,
        file_name: attachment.file_name,
        file_type: attachment.file_type,
        file_size: attachment.file_size,
        uploaded_at: attachment.created_at,
      },
    })
  } catch (error: any) {
    logger.error('Error uploading attachment:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

