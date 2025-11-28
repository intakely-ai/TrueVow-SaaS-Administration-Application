import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'

/**
 * GET /api/v1/support/cs-territories
 * Get customer success territory assignments
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const tenantId = searchParams.get('tenant_id')
    const csManagerId = searchParams.get('cs_manager_id')

    let query = adminSupabase
      .from('support_cs_territory_assignments')
      .select(`
        *,
        cs_manager:cs_manager_id (
          admin_id,
          first_name,
          last_name,
          email
        ),
        solutions_engineer:solutions_engineer_id (
          admin_id,
          first_name,
          last_name,
          email
        ),
        cs_rep:cs_rep_id (
          admin_id,
          first_name,
          last_name,
          email
        ),
        tenant:tenant_id (
          tenant_id,
          firm_name
        )
      `)
      .eq('is_active', true)
      .order('created_at', { ascending: false })

    if (tenantId) {
      query = query.eq('tenant_id', tenantId)
    }

    if (csManagerId) {
      query = query.eq('cs_manager_id', csManagerId)
    }

    const { data: assignments, error } = await query

    if (error) {
      console.error('Error fetching CS territories:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ assignments: assignments || [] })
  } catch (error: any) {
    console.error('Error fetching CS territories:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/support/cs-territories
 * Create a CS territory assignment
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission
    const hasManagePermission = await hasPermission(user.id, Permissions.MANAGE_SETTINGS)
    if (!hasManagePermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to manage territories' }, { status: 403 })
    }

    const body = await request.json()
    const {
      tenant_id,
      cs_manager_id,
      solutions_engineer_id,
      cs_rep_id,
      territory_name,
      territory_description,
      region,
      auto_assign_tickets,
    } = body

    if (!tenant_id || !cs_manager_id) {
      return NextResponse.json({ error: 'Missing required fields: tenant_id, cs_manager_id' }, { status: 400 })
    }

    const { data: assignment, error } = await adminSupabase
      .from('support_cs_territory_assignments')
      .insert({
        tenant_id,
        cs_manager_id,
        solutions_engineer_id: solutions_engineer_id || null,
        cs_rep_id: cs_rep_id || null,
        territory_name: territory_name || null,
        territory_description: territory_description || null,
        region: region || null,
        auto_assign_tickets: auto_assign_tickets !== false,
        created_by: user.id,
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating CS territory:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ assignment }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating CS territory:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

