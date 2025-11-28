import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'

/**
 * GET /api/v1/support/calls
 * Get call history for a tenant or all calls
 * 
 * Role-based access:
 * - All roles with VIEW_INBOX permission can view call history
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user has permission to view inbox
    const hasViewPermission = await hasPermission(user.id, Permissions.VIEW_INBOX)
    if (!hasViewPermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to view call history' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const tenantId = searchParams.get('tenant_id')
    const limit = parseInt(searchParams.get('limit') || '50')

    // Build query - get calls from support_tickets where message_type is 'call'
    let query = adminSupabase
      .from('support_messages')
      .select(`
        message_id,
        ticket_id,
        message_text,
        message_type,
        sender_name,
        created_at,
        attachments,
        metadata,
        support_tickets!inner(
          ticket_id,
          tenant_id,
          ticket_number,
          subject,
          core_tenants(
            firm_name
          )
        )
      `)
      .eq('message_type', 'call')
      .order('created_at', { ascending: false })
      .limit(limit)

    if (tenantId) {
      query = query.eq('support_tickets.tenant_id', tenantId)
    }

    const { data: messages, error } = await query

    if (error) {
      console.error('Error fetching calls:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Transform to call format
    const calls = (messages || []).map((msg: any) => {
      const recordingUrl = msg.attachments?.find((a: any) => a.type === 'recording')?.url || 
                          msg.metadata?.recording_url || null
      const transcriptionText = msg.metadata?.transcription_text || null
      
      // Extract duration from message text or metadata
      const durationMatch = msg.message_text?.match(/Duration:\s*(\d+)s/) || 
                           msg.metadata?.duration_seconds
      const durationSeconds = durationMatch ? 
        (typeof durationMatch === 'number' ? durationMatch : parseInt(durationMatch[1] || '0')) : 0

      return {
        call_sid: msg.metadata?.call_sid || msg.message_id,
        ticket_id: msg.ticket_id,
        ticket_number: msg.support_tickets?.ticket_number,
        tenant_id: msg.support_tickets?.tenant_id,
        firm_name: msg.support_tickets?.core_tenants?.firm_name,
        from: msg.sender_name || msg.metadata?.from,
        to: msg.metadata?.to,
        duration_seconds: durationSeconds,
        recording_url: recordingUrl,
        transcription_text: transcriptionText,
        created_at: msg.created_at,
        status: msg.metadata?.call_status || 'completed',
      }
    })

    return NextResponse.json({ 
      calls: calls || [], 
      count: calls.length 
    })
  } catch (error: any) {
    console.error('Error fetching calls:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

