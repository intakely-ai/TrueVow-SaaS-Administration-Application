import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/sales/reminders
 * Get all reminders
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const leadId = searchParams.get('lead_id')
    const status = searchParams.get('status')
    const assignedTo = searchParams.get('assigned_to')
    const dueBefore = searchParams.get('due_before')

    let query = adminSupabase
      .from('sales_reminders')
      .select(`
        *,
        leads:lead_id (
          lead_id,
          firm_name,
          contact_name,
          contact_email
        )
      `)
      .order('due_date', { ascending: true })

    if (leadId) {
      query = query.eq('lead_id', leadId)
    }
    if (status) {
      query = query.eq('reminder_status', status)
    }
    if (assignedTo) {
      query = query.eq('assigned_to', assignedTo)
    }
    if (dueBefore) {
      query = query.lte('due_date', dueBefore)
    }

    const { data, error } = await query

    if (error) {
      console.error('Error fetching reminders:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ reminders: data || [] })
  } catch (error: any) {
    console.error('Error in GET /api/v1/sales/reminders:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/sales/reminders
 * Create new reminder
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      lead_id,
      reminder_type,
      reminder_message,
      due_date,
      assigned_to
    } = body

    if (!lead_id || !reminder_type || !reminder_message || !due_date) {
      return NextResponse.json(
        { error: 'Missing required fields: lead_id, reminder_type, reminder_message, due_date' },
        { status: 400 }
      )
    }

    const { data, error } = await adminSupabase
      .from('sales_reminders')
      .insert({
        lead_id,
        reminder_type,
        reminder_message,
        due_date,
        assigned_to: assigned_to || user.id,
        reminder_status: 'pending'
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating reminder:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ reminder: data }, { status: 201 })
  } catch (error: any) {
    console.error('Error in POST /api/v1/sales/reminders:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

