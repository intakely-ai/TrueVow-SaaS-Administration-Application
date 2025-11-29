import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/sales/onboarding/start
 * Start onboarding process for a tenant
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { tenant_id, template_id } = body

    if (!tenant_id || !template_id) {
      return NextResponse.json(
        { error: 'Missing required fields: tenant_id, template_id' },
        { status: 400 }
      )
    }

    // Verify tenant exists
    const { data: tenant, error: tenantError } = await adminSupabase
      .from('core_tenants')
      .select('tenant_id')
      .eq('tenant_id', tenant_id)
      .single()

    if (tenantError || !tenant) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 })
    }

    // Get template
    const { data: template, error: templateError } = await adminSupabase
      .from('sales_onboarding_templates')
      .select('*')
      .eq('template_id', template_id)
      .eq('is_active', true)
      .single()

    if (templateError || !template) {
      return NextResponse.json({ error: 'Template not found or inactive' }, { status: 404 })
    }

    // Check if onboarding already started
    const { data: existingProgress } = await adminSupabase
      .from('sales_onboarding_progress')
      .select('*')
      .eq('tenant_id', tenant_id)
      .single()

    if (existingProgress) {
      return NextResponse.json(
        { error: 'Onboarding already started for this tenant', progress: existingProgress },
        { status: 400 }
      )
    }

    // Create progress record
    const workflowSteps = template.workflow_steps as any[]
    const totalSteps = workflowSteps?.length || 0

    const { data: progress, error: progressError } = await adminSupabase
      .from('sales_onboarding_progress')
      .insert({
        tenant_id,
        template_id,
        total_steps: totalSteps,
        completed_steps: 0,
        current_step: 1,
        started_at: new Date().toISOString(),
        estimated_completion_date: template.estimated_duration_days
          ? new Date(Date.now() + template.estimated_duration_days * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
          : null
      })
      .select()
      .single()

    if (progressError) {
      logger.error('Error creating onboarding progress:', progressError)
      return NextResponse.json({ error: progressError.message }, { status: 500 })
    }

    // Create tasks from workflow steps
    const tasks = workflowSteps.map((step, index) => ({
      tenant_id,
      template_id,
      step_number: index + 1,
      task_name: step.name || `Step ${index + 1}`,
      task_description: step.description || null,
      task_type: step.type || 'manual',
      assigned_to: step.assigned_to || null,
      due_date: step.due_date || null,
      status: 'pending'
    }))

    if (tasks.length > 0) {
      const { error: tasksError } = await adminSupabase
        .from('sales_onboarding_tasks')
        .insert(tasks)

      if (tasksError) {
        logger.error('Error creating onboarding tasks:', tasksError)
        // Don't fail the request, just log
      }
    }

    return NextResponse.json({
      progress,
      message: 'Onboarding started successfully'
    }, { status: 201 })
  } catch (error: any) {
    logger.error('Error in POST /api/v1/sales/onboarding/start:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

