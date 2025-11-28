import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/sales/llm/agents
 * Get all LLM agents
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const agentType = searchParams.get('agent_type')
    const isActive = searchParams.get('is_active')

    let query = adminSupabase
      .from('sales_llm_agents')
      .select('*')
      .order('created_at', { ascending: false })

    if (agentType) {
      query = query.eq('agent_type', agentType)
    }
    if (isActive !== null) {
      query = query.eq('is_active', isActive === 'true')
    }

    const { data, error } = await query

    if (error) {
      console.error('Error fetching LLM agents:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ agents: data || [] })
  } catch (error: any) {
    console.error('Error in GET /api/v1/sales/llm/agents:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/sales/llm/agents
 * Create new LLM agent
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      agent_name,
      agent_type,
      llm_provider,
      llm_model,
      system_prompt,
      agent_persona,
      capabilities
    } = body

    if (!agent_name || !agent_type || !llm_provider || !llm_model || !system_prompt) {
      return NextResponse.json(
        { error: 'Missing required fields: agent_name, agent_type, llm_provider, llm_model, system_prompt' },
        { status: 400 }
      )
    }

    const { data, error } = await adminSupabase
      .from('sales_llm_agents')
      .insert({
        agent_name,
        agent_type,
        llm_provider,
        llm_model,
        system_prompt,
        agent_persona: agent_persona || {},
        capabilities: capabilities || [],
        is_active: true,
        created_by: user.id
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating LLM agent:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ agent: data }, { status: 201 })
  } catch (error: any) {
    console.error('Error in POST /api/v1/sales/llm/agents:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

