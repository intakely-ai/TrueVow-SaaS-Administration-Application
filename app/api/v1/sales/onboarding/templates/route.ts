import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/sales/onboarding/templates
 * Get all onboarding templates
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const planSlug = searchParams.get('plan_slug')
    const isActive = searchParams.get('is_active')

    let query = adminSupabase
      .from('sales_onboarding_templates')
      .select('*')
      .order('created_at', { ascending: false })

    if (planSlug) {
      query = query.eq('plan_slug', planSlug)
    }
    if (isActive !== null) {
      query = query.eq('is_active', isActive === 'true')
    }

    const { data, error } = await query

    if (error) {
      logger.error('Error fetching onboarding templates:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ templates: data || [] })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/sales/onboarding/templates:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/sales/onboarding/templates
 * Create new onboarding template
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      template_name,
      plan_slug,
      workflow_steps,
      estimated_duration_days
    } = body

    if (!template_name || !workflow_steps || !Array.isArray(workflow_steps)) {
      return NextResponse.json(
        { error: 'Missing required fields: template_name, workflow_steps (array)' },
        { status: 400 }
      )
    }

    const { data, error } = await adminSupabase
      .from('sales_onboarding_templates')
      .insert({
        template_name,
        plan_slug,
        workflow_steps,
        estimated_duration_days,
        is_active: true,
        created_by: user.id
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating onboarding template:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ template: data }, { status: 201 })
  } catch (error: any) {
    logger.error('Error in POST /api/v1/sales/onboarding/templates:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

