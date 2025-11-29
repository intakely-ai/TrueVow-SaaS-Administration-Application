import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/tenants/[tenant_id]/settings/notifications
 * Get notification settings for a tenant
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

    // Fetch notification settings
    const { data: notifications, error } = await adminSupabase
      .from('tenant_notifications')
      .select('*')
      .eq('tenant_id', params.tenant_id)
      .is('deleted_at', null)
      .single()

    if (error && error.code !== 'PGRST116') {  // PGRST116 = not found
      logger.error('Error fetching notification settings:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Return defaults if not found
    if (!notifications) {
      return NextResponse.json({
        settings: {
          new_lead_emails: [],
          booking_emails: [],
          system_alert_emails: [],
          payment_failed_emails: [],
          trial_expiring_emails: [],
          usage_limit_emails: [],
          new_lead_sms_numbers: [],
          booking_sms_numbers: [],
          system_alert_sms_numbers: [],
          payment_failed_sms_numbers: [],
          notification_preferences: {
            email_enabled: true,
            sms_enabled: false,
            in_app_enabled: true,
            quiet_hours_start: '22:00',
            quiet_hours_end: '08:00',
            quiet_hours_timezone: 'America/New_York',
          },
        },
      })
    }

    return NextResponse.json({
      settings: {
        new_lead_emails: notifications.new_lead_emails || [],
        booking_emails: notifications.booking_emails || [],
        system_alert_emails: notifications.system_alert_emails || [],
        payment_failed_emails: notifications.payment_failed_emails || [],
        trial_expiring_emails: notifications.trial_expiring_emails || [],
        usage_limit_emails: notifications.usage_limit_emails || [],
        new_lead_sms_numbers: notifications.new_lead_sms_numbers || [],
        booking_sms_numbers: notifications.booking_sms_numbers || [],
        system_alert_sms_numbers: notifications.system_alert_sms_numbers || [],
        payment_failed_sms_numbers: notifications.payment_failed_sms_numbers || [],
        notification_preferences: notifications.notification_preferences || {
          email_enabled: true,
          sms_enabled: false,
          in_app_enabled: true,
        },
      },
    })
  } catch (error: any) {
    logger.error('Error fetching notification settings:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * PATCH /api/v1/tenants/[tenant_id]/settings/notifications
 * Update notification settings for a tenant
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
      new_lead_emails,
      booking_emails,
      system_alert_emails,
      payment_failed_emails,
      trial_expiring_emails,
      usage_limit_emails,
      new_lead_sms_numbers,
      booking_sms_numbers,
      system_alert_sms_numbers,
      payment_failed_sms_numbers,
      notification_preferences,
    } = body

    // Check if settings exist
    const { data: existing } = await adminSupabase
      .from('tenant_notifications')
      .select('*')
      .eq('tenant_id', params.tenant_id)
      .is('deleted_at', null)
      .single()

    const updateData: any = {
      updated_at: new Date().toISOString(),
      updated_by: user.id,
    }

    if (new_lead_emails !== undefined) updateData.new_lead_emails = new_lead_emails
    if (booking_emails !== undefined) updateData.booking_emails = booking_emails
    if (system_alert_emails !== undefined) updateData.system_alert_emails = system_alert_emails
    if (payment_failed_emails !== undefined) updateData.payment_failed_emails = payment_failed_emails
    if (trial_expiring_emails !== undefined) updateData.trial_expiring_emails = trial_expiring_emails
    if (usage_limit_emails !== undefined) updateData.usage_limit_emails = usage_limit_emails
    if (new_lead_sms_numbers !== undefined) updateData.new_lead_sms_numbers = new_lead_sms_numbers
    if (booking_sms_numbers !== undefined) updateData.booking_sms_numbers = booking_sms_numbers
    if (system_alert_sms_numbers !== undefined) updateData.system_alert_sms_numbers = system_alert_sms_numbers
    if (payment_failed_sms_numbers !== undefined) updateData.payment_failed_sms_numbers = payment_failed_sms_numbers
    if (notification_preferences !== undefined) updateData.notification_preferences = notification_preferences

    let result
    if (existing) {
      // Update existing
      const { data, error } = await adminSupabase
        .from('tenant_notifications')
        .update(updateData)
        .eq('notification_settings_id', existing.notification_settings_id)
        .select()
        .single()

      if (error) {
        logger.error('Error updating notification settings:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
      }

      result = data
    } else {
      // Create new
      const { data, error } = await adminSupabase
        .from('tenant_notifications')
        .insert({
          tenant_id: params.tenant_id,
          ...updateData,
          created_by: user.id,
        })
        .select()
        .single()

      if (error) {
        logger.error('Error creating notification settings:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
      }

      result = data
    }

    // Log audit event
    await adminSupabase.from('system_audit_log').insert({
      event_type: 'configuration',
      event_category: 'notification_settings',
      actor_type: 'system_admin',
      actor_email: user.email,
      target_type: 'tenant',
      target_id: params.tenant_id,
      old_value: existing || {},
      new_value: result,
    } as any)

    return NextResponse.json({ success: true, settings: result })
  } catch (error: any) {
    logger.error('Error updating notification settings:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

