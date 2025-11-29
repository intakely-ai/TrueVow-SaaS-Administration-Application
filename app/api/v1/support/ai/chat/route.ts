import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { adminSupabase } from '@/lib/supabaseClient'
import { detectEmotion, shouldEscalate } from '@/lib/ai/empathy/emotionDetector'
import { generateEmpatheticResponse, generateCapabilityListResponse, generateEscalationMessage } from '@/lib/ai/empathy/responseGenerator'
import { applyGuardrails, applyOutputFiltering } from '@/lib/security/guardrails/middleware'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/support/ai/chat
 * AI customer service chat endpoint with empathy
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { ticket_id, message, conversation_id } = body

    if (!ticket_id || !message) {
      return NextResponse.json({ error: 'Missing required fields: ticket_id, message' }, { status: 400 })
    }

    // Get ticket
    const { data: ticket, error: ticketError } = await adminSupabase
      .from('support_tickets')
      .select('*')
      .eq('ticket_id', ticket_id)
      .single()

    if (ticketError || !ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 })
    }

    // Get current user for context
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Apply guardrails to input (includes SQL injection, cookies, emojis, URL checks)
    const clientIP = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
    const guardrailResult = await applyGuardrails(message, {
      userId: user.id,
      tenantId: ticket.tenant_id,
      endpoint: '/api/v1/support/ai/chat',
      ipAddress: clientIP,
      userAgent: request.headers.get('user-agent') || undefined
    }, {
      checkSQLInjection: true,
      checkCookies: true,
      checkEmojis: true,
      checkURL: true,
      request
    })

    if (guardrailResult.blocked) {
      return NextResponse.json(
        {
          error: 'Input blocked by security guardrails',
          reason: guardrailResult.reason,
          threats: guardrailResult.threats
        },
        { status: 403 }
      )
    }

    // Use sanitized input
    const sanitizedMessage = guardrailResult.sanitizedInput || message

    // Detect emotion and sentiment
    const emotionAnalysis = detectEmotion(sanitizedMessage)

    // Get or create conversation
    let conversation
    if (conversation_id) {
      const { data: conv } = await adminSupabase
        .from('ai_customer_service_conversations')
        .select('*')
        .eq('conversation_id', conversation_id)
        .single()
      conversation = conv
    }

    if (!conversation) {
      const { data: newConv } = await adminSupabase
        .from('ai_customer_service_conversations')
        .insert({
          ticket_id,
          tenant_id: ticket.tenant_id,
          customer_email: ticket.customer_email,
          conversation_context: {},
          emotion_history: [emotionAnalysis.emotion],
          sentiment_scores: [emotionAnalysis.sentimentScore],
        })
        .select()
        .single()
      conversation = newConv
    } else {
      // Update emotion history
      const emotionHistory = [...(conversation.emotion_history || []), emotionAnalysis.emotion]
      const sentimentScores = [...(conversation.sentiment_scores || []), emotionAnalysis.sentimentScore]

      await adminSupabase
        .from('ai_customer_service_conversations')
        .update({
          emotion_history: emotionHistory,
          sentiment_scores: sentimentScores,
        })
        .eq('conversation_id', conversation.conversation_id)
    }

    // Check escalation rules
    const shouldEscalateNow = shouldEscalate(emotionAnalysis, conversation.ai_responses_count || 0)

    // Get AI capabilities for this tenant
    const { data: capabilities } = await adminSupabase
      .from('ai_customer_service_capabilities')
      .select('*')
      .eq('tenant_id', ticket.tenant_id)
      .eq('is_active', true)
      .order('priority', { ascending: false })

    // Determine if AI can handle this
    // This is simplified - in production, use LLM to analyze intent
    const canHandle = !shouldEscalateNow && (conversation.ai_responses_count || 0) < 5

    // Generate response
    let aiResponse = ''
    let responseType = 'answer'
    const limitationsDisclosed: string[] = []
    const capabilitiesUsed: string[] = []

    if (shouldEscalateNow) {
      // Escalate
      aiResponse = generateEscalationMessage('High frustration or complexity detected')
      responseType = 'escalation'

      // Create support case
      await adminSupabase
        .from('support_tickets')
        .update({
          status: 'in_progress',
          priority: emotionAnalysis.urgencyScore > 0.7 ? 'urgent' : 'high',
        })
        .eq('ticket_id', ticket_id)

      await adminSupabase
        .from('ai_customer_service_conversations')
        .update({
          status: 'escalated',
          escalation_reason: 'High frustration or complexity',
          escalated_at: new Date().toISOString(),
        })
        .eq('conversation_id', conversation.conversation_id)
    } else if (message.toLowerCase().includes('what can you help') || message.toLowerCase().includes('what are your capabilities')) {
      // Capability list request
      const capList = (capabilities || []).map((c: any) => ({
        name: c.capability_name,
        limitations: c.limitations || [],
      }))
      aiResponse = generateCapabilityListResponse(capList)
      responseType = 'capability_list'
    } else {
      // Generate empathetic response
      // In production, this would use LLM with empathetic prompts
      const context = {
        emotion: emotionAnalysis.emotion,
        sentimentScore: emotionAnalysis.sentimentScore,
        urgencyScore: emotionAnalysis.urgencyScore,
        capabilities: (capabilities || []).slice(0, 3).map((c: any) => c.capability_name),
        limitations: (capabilities || []).flatMap((c: any) => c.limitations || []),
        canHandle,
        shouldEscalate: false,
        conversationHistory: [],
      }

      // Simplified response - in production, use LLM
      aiResponse = generateEmpatheticResponse(
        context,
        sanitizedMessage,
        "I understand your concern. Let me help you with that."
      )
      responseType = 'answer'
    }

    // Apply output filtering
    const outputFilterResult = await applyOutputFiltering(aiResponse, {
      userId: user.id,
      tenantId: ticket.tenant_id,
      endpoint: '/api/v1/support/ai/chat'
    }, guardrailResult.inputLogId)

    // Use filtered output
    aiResponse = outputFilterResult.filtered

    // Save AI response
    const { data: savedResponse } = await adminSupabase
      .from('ai_customer_service_responses')
      .insert({
        conversation_id: conversation.conversation_id,
        ticket_id,
        customer_message: message,
        detected_emotion: emotionAnalysis.emotion,
        sentiment_score: emotionAnalysis.sentimentScore,
        urgency_score: emotionAnalysis.urgencyScore,
        ai_response_text: aiResponse,
        empathy_level: 0.8, // Would be calculated from LLM response
        response_type: responseType,
        capabilities_used: capabilitiesUsed,
        limitations_disclosed: limitationsDisclosed,
        disclosed_ai_nature: true,
        disclosed_limitations: limitationsDisclosed.length > 0,
        offered_escalation: shouldEscalateNow,
      })
      .select()
      .single()

    // Update conversation
    await adminSupabase
      .from('ai_customer_service_conversations')
      .update({
        ai_responses_count: (conversation.ai_responses_count || 0) + 1,
        last_ai_response_at: new Date().toISOString(),
        capabilities_used: capabilitiesUsed,
        limitations_encountered: limitationsDisclosed,
      })
      .eq('conversation_id', conversation.conversation_id)

    return NextResponse.json({
      response: aiResponse,
      conversation_id: conversation.conversation_id,
      emotion: emotionAnalysis.emotion,
      sentiment_score: emotionAnalysis.sentimentScore,
      should_escalate: shouldEscalateNow,
      response_type: responseType,
    })
  } catch (error: any) {
    logger.error('Error in AI chat:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

