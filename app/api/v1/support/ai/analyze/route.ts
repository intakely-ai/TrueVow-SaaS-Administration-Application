import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { adminSupabase } from '@/lib/supabaseClient'
import { callLLM, decryptAPIKey, type LLMConfig } from '@/lib/llm/multiProvider'
import { applyGuardrails, applyOutputFiltering } from '@/lib/security/guardrails/middleware'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

// POST /api/v1/support/ai/analyze - Analyze ticket and generate AI response (multi-LLM)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { ticket_id, query_text, module_name = 'support' } = body

    if (!ticket_id || !query_text) {
      return NextResponse.json(
        { error: 'ticket_id and query_text are required' },
        { status: 400 }
      )
    }

    // Get current user for context
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get ticket for tenant context
    const { data: ticket } = await adminSupabase
      .from('support_tickets')
      .select('tenant_id')
      .eq('ticket_id', ticket_id)
      .single()

    // Apply guardrails to input (includes SQL injection, cookies, emojis, URL checks)
    const clientIP = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
    const guardrailResult = await applyGuardrails(query_text, {
      userId: user.id,
      tenantId: ticket?.tenant_id,
      endpoint: '/api/v1/support/ai/analyze',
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
    const sanitizedQuery = guardrailResult.sanitizedInput || query_text

    // Get module-specific LLM config
    const { data: moduleConfig, error: configError } = await adminSupabase
      .from('system_module_llm_config')
      .select('*')
      .eq('module_name', module_name)
      .eq('is_enabled', true)
      .single()

    if (configError || !moduleConfig) {
      return NextResponse.json(
        { error: `LLM config for module '${module_name}' not found or disabled` },
        { status: 500 }
      )
    }

    // Step 1: Generate embedding for query (always use OpenAI for embeddings)
    const openaiApiKey = process.env.OPENAI_API_KEY
    if (!openaiApiKey) {
      return NextResponse.json(
        { error: 'OpenAI API key not configured' },
        { status: 500 }
      )
    }

    const queryEmbeddingResponse = await fetch('https://api.openai.com/v1/embeddings', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'text-embedding-ada-002',
        input: sanitizedQuery,
      }),
    })

    if (!queryEmbeddingResponse.ok) {
      const error = await queryEmbeddingResponse.json()
      throw new Error(`OpenAI API error: ${error.error?.message || 'Unknown error'}`)
    }

    const queryEmbeddingData = await queryEmbeddingResponse.json()
    const queryEmbedding = queryEmbeddingData.data[0].embedding

    // Step 2: Search knowledge base using vector similarity
    const { data: articles, error: searchError } = await adminSupabase.rpc(
      'match_kb_articles',
      {
        query_embedding: queryEmbedding,
        match_threshold: 0.7,
        match_count: 5,
      }
    )

    // Fallback: If RPC doesn't exist, use direct query
    let retrievedArticles: any[] = []
    if (searchError) {
      const { data: fallbackArticles } = await adminSupabase
        .from('support_kb_articles')
        .select('article_id, title, summary, content')
        .eq('status', 'approved')
        .eq('is_internal', false)
        .is('deleted_at', null)
        .ilike('content', `%${query_text}%`)
        .limit(5)

      retrievedArticles = fallbackArticles || []
    } else {
      retrievedArticles = articles || []
    }

    // Step 3: Prepare context
    const context = retrievedArticles
      .map((a: any) => `Title: ${a.title}\nSummary: ${a.summary || ''}\nContent: ${a.content}`)
      .join('\n\n---\n\n')

    const systemPrompt = `You are a helpful customer support assistant for TrueVow, a legal technology platform. 
Use the provided knowledge base articles to answer customer questions accurately and professionally.
If the answer is not in the knowledge base, say so and offer to escalate to a human agent.
Keep responses concise, clear, and helpful.`

    const userPrompt = `Customer Question: ${sanitizedQuery}

Relevant Knowledge Base Articles:
${context || 'No relevant articles found.'}

Please provide a helpful response based on the knowledge base articles above.`

    // Step 4: Call LLM(s) based on module config
    let primaryResponse: any = null
    let secondaryResponse: any = null

    // Decrypt primary LLM API key
    const primaryApiKey = moduleConfig.primary_llm_api_key_encrypted
      ? await decryptAPIKey(moduleConfig.primary_llm_api_key_encrypted)
      : process.env[`${moduleConfig.primary_llm_provider.toUpperCase()}_API_KEY`] || ''

    if (!primaryApiKey) {
      return NextResponse.json(
        { error: `API key for ${moduleConfig.primary_llm_provider} not configured` },
        { status: 500 }
      )
    }

    const primaryConfig: LLMConfig = {
      provider: moduleConfig.primary_llm_provider as any,
      model: moduleConfig.primary_llm_model,
      apiKey: primaryApiKey,
      temperature: moduleConfig.primary_llm_temperature,
      maxTokens: moduleConfig.primary_llm_max_tokens,
    }

    try {
      primaryResponse = await callLLM(primaryConfig, systemPrompt, userPrompt)
    } catch (error: any) {
      logger.error('Primary LLM error:', error)
      if (!moduleConfig.use_ensemble || moduleConfig.ensemble_strategy !== 'fallback') {
        throw error
      }
    }

    // Call secondary LLM if using ensemble
    if (moduleConfig.use_ensemble && moduleConfig.secondary_llm_provider) {
      const secondaryApiKey = moduleConfig.secondary_llm_api_key_encrypted
        ? await decryptAPIKey(moduleConfig.secondary_llm_api_key_encrypted)
        : process.env[`${moduleConfig.secondary_llm_provider.toUpperCase()}_API_KEY`] || ''

      if (secondaryApiKey) {
        const secondaryConfig: LLMConfig = {
          provider: moduleConfig.secondary_llm_provider as any,
          model: moduleConfig.secondary_llm_model || '',
          apiKey: secondaryApiKey,
          temperature: moduleConfig.secondary_llm_temperature,
          maxTokens: moduleConfig.secondary_llm_max_tokens,
        }

        try {
          secondaryResponse = await callLLM(secondaryConfig, systemPrompt, userPrompt)
        } catch (error: any) {
          logger.error('Secondary LLM error:', error)
        }
      }
    }

    // Step 5: Combine responses based on ensemble strategy
    let finalResponseText = primaryResponse?.text || ''
    let finalConfidence = 0.5

    if (moduleConfig.use_ensemble && primaryResponse && secondaryResponse) {
      switch (moduleConfig.ensemble_strategy) {
        case 'consensus':
          // Use primary, but note if secondary agrees
          finalResponseText = primaryResponse.text
          finalConfidence = primaryResponse.confidence || 0.7
          if (secondaryResponse.confidence) {
            finalConfidence = (finalConfidence + secondaryResponse.confidence) / 2
          }
          break
        case 'weighted_average':
          // Weighted average (70% primary, 30% secondary)
          finalResponseText = primaryResponse.text // Simplified - could blend responses
          finalConfidence = (primaryResponse.confidence || 0.7) * 0.7 + (secondaryResponse.confidence || 0.7) * 0.3
          break
        default:
          finalResponseText = primaryResponse.text
          finalConfidence = primaryResponse.confidence || 0.7
      }
    } else {
      finalResponseText = primaryResponse?.text || ''
      finalConfidence = primaryResponse?.confidence || 0.5
    }

    // Step 6: Determine response type
    let responseType: 'auto_responded' | 'suggested' | 'escalated' = 'escalated'
    if (finalConfidence >= 0.8 && moduleConfig.auto_respond_enabled) {
      responseType = 'auto_responded'
    } else if (finalConfidence >= 0.5 && moduleConfig.suggest_responses_enabled) {
      responseType = 'suggested'
    }

    // Step 7: Save LLM response
    const { data: llmResponse, error: saveError } = await adminSupabase
      .from('system_module_llm_responses')
      .insert({
        module_name: module_name,
        context_id: ticket_id,
        context_type: 'support_ticket',
        query_text: sanitizedQuery,
        retrieved_context: { articles: retrievedArticles.map((a: any) => a.article_id) },
        primary_response_text: primaryResponse?.text,
        primary_confidence_score: primaryResponse?.confidence,
        primary_llm_provider: moduleConfig.primary_llm_provider,
        primary_llm_model: moduleConfig.primary_llm_model,
        primary_llm_tokens_used: primaryResponse?.tokensUsed,
        primary_llm_cost: primaryResponse?.cost,
        secondary_response_text: secondaryResponse?.text,
        secondary_confidence_score: secondaryResponse?.confidence,
        secondary_llm_provider: moduleConfig.secondary_llm_provider,
        secondary_llm_model: moduleConfig.secondary_llm_model,
        secondary_llm_tokens_used: secondaryResponse?.tokensUsed,
        secondary_llm_cost: secondaryResponse?.cost,
        final_response_text: finalResponseText,
        final_confidence_score: finalConfidence,
        response_type: responseType,
      })
      .select()
      .single()

    if (saveError) throw saveError

    // Apply output filtering
    const outputFilterResult = await applyOutputFiltering(finalResponseText, {
      userId: user.id,
      tenantId: ticket?.tenant_id,
      endpoint: '/api/v1/support/ai/analyze'
    }, guardrailResult.inputLogId)

    // Update response with filtered text
    const filteredResponseText = outputFilterResult.filtered

    return NextResponse.json({
      llm_response: {
        ...llmResponse,
        final_response_text: filteredResponseText
      },
      should_auto_respond: responseType === 'auto_responded',
      should_escalate: responseType === 'escalated',
      confidence: finalConfidence,
      security: {
        input_filtered: guardrailResult.blocked === false,
        output_filtered: outputFilterResult.flagged,
        threats_detected: guardrailResult.threats?.length || 0
      }
    })
  } catch (error: any) {
    logger.error('Error analyzing ticket with AI:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
