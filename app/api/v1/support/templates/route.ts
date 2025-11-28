import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'

/**
 * GET /api/v1/support/templates
 * Get email templates and canned responses
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission
    const hasViewPermission = await hasPermission(user.id, Permissions.VIEW_INBOX)
    if (!hasViewPermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to view templates' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const category = searchParams.get('category')
    const templateType = searchParams.get('type')
    const search = searchParams.get('search')
    const includePersonal = searchParams.get('include_personal') === 'true'

    let query = adminSupabase
      .from('support_email_templates')
      .select('*')
      .eq('is_active', true)
      .is('deleted_at', null)
      .order('usage_count', { ascending: false })
      .order('template_name', { ascending: true })

    // Filter by shared/personal
    if (!includePersonal) {
      query = query.eq('is_shared', true)
    } else {
      // Include personal templates created by current user
      query = query.or(`is_shared.eq.true,created_by.eq.${user.id}`)
    }

    if (category) {
      query = query.eq('category', category)
    }

    if (templateType) {
      query = query.eq('template_type', templateType)
    }

    if (search) {
      query = query.or(`template_name.ilike.%${search}%,template_body.ilike.%${search}%`)
    }

    const { data: templates, error } = await query

    if (error) {
      console.error('Error fetching templates:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ templates: templates || [] })
  } catch (error: any) {
    console.error('Error fetching templates:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/support/templates
 * Create a new email template
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission
    const hasReplyPermission = await hasPermission(user.id, Permissions.REPLY_TO_TICKETS)
    if (!hasReplyPermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to create templates' }, { status: 403 })
    }

    const body = await request.json()
    const { template_name, template_subject, template_body, template_type, category, tags, is_shared, team_id } = body

    if (!template_name || !template_body) {
      return NextResponse.json({ error: 'Missing required fields: template_name, template_body' }, { status: 400 })
    }

    // Extract variables from template body
    const variableRegex = /\{\{(\w+)\}\}/g
    const variables: string[] = []
    let match
    while ((match = variableRegex.exec(template_body)) !== null) {
      if (!variables.includes(match[1])) {
        variables.push(match[1])
      }
    }
    if (template_subject) {
      while ((match = variableRegex.exec(template_subject)) !== null) {
        if (!variables.includes(match[1])) {
          variables.push(match[1])
        }
      }
    }

    const { data: template, error } = await adminSupabase
      .from('support_email_templates')
      .insert({
        template_name,
        template_subject: template_subject || null,
        template_body,
        template_type: template_type || 'canned_response',
        category: category || null,
        tags: tags || [],
        is_shared: is_shared !== false,
        created_by: user.id,
        team_id: team_id || null,
        variables: variables.length > 0 ? variables : null,
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating template:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ template }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating template:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

