import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/leads/[lead_id]
 * Get a single lead
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { lead_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: lead, error } = await adminSupabase
      .from('sales_leads')
      .select('*')
      .eq('lead_id', params.lead_id)
      .is('deleted_at', null)
      .single()

    if (error || !lead) {
      return NextResponse.json({ error: 'Lead not found' }, { status: 404 })
    }

    return NextResponse.json({ lead })
  } catch (error: any) {
    console.error('Error fetching lead:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * PATCH /api/v1/leads/[lead_id]
 * Update a lead (e.g., change pipeline stage)
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { lead_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get current lead for audit log
    const { data: currentLead } = await adminSupabase
      .from('sales_leads')
      .select('*')
      .eq('lead_id', params.lead_id)
      .single()

    if (!currentLead) {
      return NextResponse.json({ error: 'Lead not found' }, { status: 404 })
    }

    const body = await request.json()
    const {
      pipeline_stage,
      firm_name,
      contact_name,
      contact_email,
      contact_phone,
      source,
      estimated_arr,
      estimated_mrr,
      notes,
      owner_id,
      priority,
      practice_areas,
    } = body

    const updateData: any = {
      updated_at: new Date().toISOString(),
      updated_by: user.id,
    }

    if (pipeline_stage !== undefined) {
      updateData.pipeline_stage = pipeline_stage
      // If moving to qualified, set qualified_at
      if (pipeline_stage === 'qualified' && !currentLead.qualified_at) {
        updateData.qualified_at = new Date().toISOString()
        updateData.qualified_by = user.id
      }
    }
    if (firm_name !== undefined) updateData.firm_name = firm_name
    if (contact_name !== undefined) updateData.contact_name = contact_name
    if (contact_email !== undefined) updateData.contact_email = contact_email
    if (contact_phone !== undefined) updateData.contact_phone = contact_phone
    if (source !== undefined) updateData.source = source
    if (estimated_arr !== undefined) updateData.estimated_arr = estimated_arr ? parseFloat(estimated_arr) : null
    if (estimated_mrr !== undefined) updateData.estimated_mrr = estimated_mrr ? parseFloat(estimated_mrr) : null
    if (notes !== undefined) updateData.notes = notes
    if (owner_id !== undefined) updateData.owner_id = owner_id
    if (priority !== undefined) updateData.priority = priority
    if (practice_areas !== undefined) updateData.practice_areas = practice_areas

    const { data: lead, error } = await adminSupabase
      .from('sales_leads')
      .update(updateData)
      .eq('lead_id', params.lead_id)
      .select()
      .single()

    if (error) {
      console.error('Error updating lead:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Log audit event
    await adminSupabase.from('system_audit_log').insert({
      event_type: 'data_access',
      event_category: 'lead_updated',
      actor_type: 'system_admin',
      actor_email: user.email,
      target_type: 'lead',
      target_id: params.lead_id,
      old_value: currentLead,
      new_value: lead,
    } as any)

    return NextResponse.json({ lead })
  } catch (error: any) {
    console.error('Error updating lead:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

