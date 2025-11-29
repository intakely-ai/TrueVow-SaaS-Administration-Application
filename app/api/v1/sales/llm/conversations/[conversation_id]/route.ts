import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';

/**
 * GET /api/v1/sales/llm/conversations/[conversation_id]
 * Get conversation details and messages
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { conversation_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get conversation
    const { data: conversation, error: conversationError } = await adminSupabase
      .from('sales_llm_conversations')
      .select(`
        *,
        sales_llm_agents:agent_id (
          agent_id,
          agent_name,
          agent_type,
          llm_provider,
          llm_model
        ),
        leads:lead_id (
          lead_id,
          firm_name,
          contact_name,
          contact_email
        )
      `)
      .eq('conversation_id', params.conversation_id)
      .single()

    if (conversationError) {
      if (conversationError.code === 'PGRST116') {
        return NextResponse.json({ error: 'Conversation not found' }, { status: 404 })
      }
      logger.error('Error fetching conversation:', conversationError)
      return NextResponse.json({ error: conversationError.message }, { status: 500 })
    }

    // Get messages
    const { data: messages, error: messagesError } = await adminSupabase
      .from('sales_llm_messages')
      .select('*')
      .eq('conversation_id', params.conversation_id)
      .order('sent_at', { ascending: true })

    if (messagesError) {
      logger.error('Error fetching messages:', messagesError)
      return NextResponse.json({ error: messagesError.message }, { status: 500 })
    }

    return NextResponse.json({
      conversation,
      messages: messages || []
    })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/sales/llm/conversations/[conversation_id]:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

