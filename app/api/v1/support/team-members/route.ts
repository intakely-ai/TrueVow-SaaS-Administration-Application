import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/support/team-members
 * Get list of team members who can be assigned to tickets
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get all users who can handle support (support role or admin)
    const { data: teamMembers, error } = await adminSupabase
      .from('core_users')
      .select('user_id, first_name, last_name, email, role')
      .in('role', ['support', 'admin', 'super_admin'])
      .is('deleted_at', null)
      .order('first_name', { ascending: true })

    if (error) {
      console.error('Error fetching team members:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    const formatted = (teamMembers || []).map((member: any) => ({
      id: member.user_id,
      name: `${member.first_name || ''} ${member.last_name || ''}`.trim() || member.email,
      email: member.email,
      role: member.role,
    }))

    return NextResponse.json({ teamMembers: formatted })
  } catch (error: any) {
    console.error('Error fetching team members:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

