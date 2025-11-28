import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/sales/scripts
 * Get all sales scripts
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const scriptType = searchParams.get('script_type')
    const isActive = searchParams.get('is_active')

    let query = adminSupabase
      .from('sales_scripts')
      .select('*')
      .order('created_at', { ascending: false })

    if (scriptType) {
      query = query.eq('script_type', scriptType)
    }
    if (isActive !== null) {
      query = query.eq('is_active', isActive === 'true')
    }

    const { data, error } = await query

    if (error) {
      console.error('Error fetching scripts:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ scripts: data || [] })
  } catch (error: any) {
    console.error('Error in GET /api/v1/sales/scripts:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/sales/scripts
 * Create new sales script
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      script_name,
      script_type,
      script_content,
      use_case,
      target_audience,
      success_metrics
    } = body

    if (!script_name || !script_type || !script_content) {
      return NextResponse.json(
        { error: 'Missing required fields: script_name, script_type, script_content' },
        { status: 400 }
      )
    }

    const { data, error } = await adminSupabase
      .from('sales_scripts')
      .insert({
        script_name,
        script_type,
        script_content,
        use_case,
        target_audience: target_audience || {},
        success_metrics: success_metrics || {},
        is_active: true,
        created_by: user.id
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating script:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ script: data }, { status: 201 })
  } catch (error: any) {
    console.error('Error in POST /api/v1/sales/scripts:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

