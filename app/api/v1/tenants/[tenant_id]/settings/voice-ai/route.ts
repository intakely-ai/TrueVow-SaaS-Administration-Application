import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/tenants/[tenant_id]/settings/voice-ai
 * Get voice and AI settings for a tenant
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { tenant_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Fetch voice/AI settings from tenant_settings
    const { data: voiceSettings } = await adminSupabase
      .from('tenant_settings')
      .select('*')
      .eq('tenant_id', params.tenant_id)
      .eq('category', 'general')
      .in('setting_key', ['voice_selection', 'vad_sensitivity', 'voice_pipeline_params'])

    // Fetch LLM setting from tenant_compliance (always false)
    const { data: compliance } = await adminSupabase
      .from('tenant_compliance')
      .select('llm_enabled')
      .eq('tenant_id', params.tenant_id)
      .single()

    // Build settings object
    const settings: any = {
      voice_selection: 'benjamin',
      vad_sensitivity: 50,
      voice_pipeline_params: {},
      llm_enabled: false,  // Always false
    }

    // Apply settings from database
    voiceSettings?.forEach((setting: any) => {
      if (setting.setting_key === 'voice_selection') {
        settings.voice_selection = setting.setting_value
      } else if (setting.setting_key === 'vad_sensitivity') {
        settings.vad_sensitivity = setting.setting_value
      } else if (setting.setting_key === 'voice_pipeline_params') {
        settings.voice_pipeline_params = setting.setting_value
      }
    })

    if (compliance) {
      settings.llm_enabled = compliance.llm_enabled || false
    }

    return NextResponse.json({ settings })
  } catch (error: any) {
    logger.error('Error fetching voice/AI settings:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * PATCH /api/v1/tenants/[tenant_id]/settings/voice-ai
 * Update voice and AI settings for a tenant
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { tenant_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      voice_selection,
      vad_sensitivity,
      voice_pipeline_params,
      // llm_enabled is ignored - always false
    } = body

    // Update or create voice_selection setting
    if (voice_selection !== undefined) {
      const { data: existing } = await adminSupabase
        .from('tenant_settings')
        .select('*')
        .eq('tenant_id', params.tenant_id)
        .eq('category', 'general')
        .eq('setting_key', 'voice_selection')
        .single()

      if (existing) {
        await adminSupabase
          .from('tenant_settings')
          .update({
            setting_value: voice_selection,
            updated_at: new Date().toISOString(),
            updated_by: user.id,
          })
          .eq('setting_id', existing.setting_id)
      } else {
        await adminSupabase
          .from('tenant_settings')
          .insert({
            tenant_id: params.tenant_id,
            category: 'general',
            setting_key: 'voice_selection',
            setting_value: voice_selection,
            setting_type: 'string',
            description: 'Selected voice for intake calls',
            created_by: user.id,
          })
      }
    }

    // Update or create vad_sensitivity setting
    if (vad_sensitivity !== undefined) {
      const { data: existing } = await adminSupabase
        .from('tenant_settings')
        .select('*')
        .eq('tenant_id', params.tenant_id)
        .eq('category', 'general')
        .eq('setting_key', 'vad_sensitivity')
        .single()

      if (existing) {
        await adminSupabase
          .from('tenant_settings')
          .update({
            setting_value: vad_sensitivity,
            updated_at: new Date().toISOString(),
            updated_by: user.id,
          })
          .eq('setting_id', existing.setting_id)
      } else {
        await adminSupabase
          .from('tenant_settings')
          .insert({
            tenant_id: params.tenant_id,
            category: 'general',
            setting_key: 'vad_sensitivity',
            setting_value: vad_sensitivity,
            setting_type: 'number',
            description: 'Voice Activity Detection sensitivity (0-100)',
            created_by: user.id,
          })
      }
    }

    // Update or create voice_pipeline_params setting
    if (voice_pipeline_params !== undefined) {
      const { data: existing } = await adminSupabase
        .from('tenant_settings')
        .select('*')
        .eq('tenant_id', params.tenant_id)
        .eq('category', 'general')
        .eq('setting_key', 'voice_pipeline_params')
        .single()

      if (existing) {
        await adminSupabase
          .from('tenant_settings')
          .update({
            setting_value: voice_pipeline_params,
            updated_at: new Date().toISOString(),
            updated_by: user.id,
          })
          .eq('setting_id', existing.setting_id)
      } else {
        await adminSupabase
          .from('tenant_settings')
          .insert({
            tenant_id: params.tenant_id,
            category: 'general',
            setting_key: 'voice_pipeline_params',
            setting_value: voice_pipeline_params,
            setting_type: 'json',
            description: 'Voice pipeline configuration parameters',
            created_by: user.id,
          })
      }
    }

    // Log audit event
    await adminSupabase.from('system_audit_log').insert({
      event_type: 'configuration',
      event_category: 'voice_ai_settings',
      actor_type: 'system_admin',
      actor_email: user.email,
      target_type: 'tenant',
      target_id: params.tenant_id,
      new_value: { voice_selection, vad_sensitivity, voice_pipeline_params },
    } as any)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    logger.error('Error updating voice/AI settings:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

