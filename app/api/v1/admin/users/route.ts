import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/admin/users
 * Get all system admin users
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // TODO: Check if user has permission to view admin users
    // For now, allow all authenticated users

    const { data: users, error } = await adminSupabase
      .from('system_admin_users')
      .select('*')
      .is('deleted_at', null)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching admin users:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Don't return sensitive data
    const sanitizedUsers = users?.map((u: any) => {
      const { mfa_secret, ...rest } = u
      return rest
    })

    return NextResponse.json({ users: sanitizedUsers || [] })
  } catch (error: any) {
    console.error('Error fetching admin users:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/admin/users
 * Create a new system admin user
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user has permission to create admin users
    const { requirePermission } = await import('@/lib/auth/permissions')
    await requirePermission(user.id, { resource: 'system_admin_users', action: 'write' })

    // TODO: Check if user has permission to create admin users
    // For now, allow all authenticated users

    const body = await request.json()
    const { email, first_name, last_name, title, role, is_active, mfa_enabled } = body

    if (!email || !first_name || !last_name || !role) {
      return NextResponse.json(
        { error: 'email, first_name, last_name, and role are required' },
        { status: 400 }
      )
    }

    // Check if email already exists
    const { data: existing } = await adminSupabase
      .from('system_admin_users')
      .select('admin_id')
      .eq('email', email)
      .is('deleted_at', null)
      .single()

    if (existing) {
      return NextResponse.json({ error: 'Email already exists' }, { status: 400 })
    }

    const { data: newUser, error } = await adminSupabase
      .from('system_admin_users')
      .insert({
        email,
        first_name,
        last_name,
        title: title || null,
        role,
        is_active: is_active !== false,
        mfa_enabled: mfa_enabled !== false,
        created_by: user.id,
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating admin user:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Log audit event
    await adminSupabase.from('system_audit_log').insert({
      event_type: 'user_management',
      event_category: 'admin_user_created',
      actor_type: 'system_admin',
      actor_email: user.email,
      target_type: 'admin_user',
      target_id: newUser.admin_id,
      new_value: { email, role, is_active },
    } as any)

    // Don't return sensitive data
    const { mfa_secret, ...sanitized } = newUser

    return NextResponse.json({ user: sanitized }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating admin user:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

