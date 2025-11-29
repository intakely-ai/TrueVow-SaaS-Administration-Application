/**
 * POST /api/v1/notifications/sms
 * Send SMS notification (called by Tenant App)
 * 
 * This endpoint is called by Tenant App containers to send SMS via SaaS Admin's Twilio account.
 */

import { NextRequest } from 'next/server'
import { sendSMSReply } from '@/lib/twilio/smsSender'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

interface SMSNotificationRequest {
  tenant_id: string
  to: string // Phone number in E.164 format
  template: string // 'booking_confirmation', 'reminder_1h', 'reschedule'
  data: Record<string, any> // Template variables
}

/**
 * Load SMS template
 */
function loadSMSTemplate(templateName: string, data: Record<string, any>): string {
  switch (templateName) {
    case 'booking_confirmation':
      return `Hi ${data.client_name || 'there'}, your consultation is confirmed for ${data.appointment_time || 'your scheduled time'}. ${data.attorney_name ? `You'll meet with ${data.attorney_name}.` : ''} ${data.video_link ? `Join: ${data.video_link}` : ''} If you need to reschedule, call ${data.firm_phone || 'us'}. - ${data.firm_name || 'TrueVow'}`

    case 'reminder_1h':
      return `Reminder: Your consultation starts in 1 hour at ${data.appointment_time || 'your scheduled time'}. ${data.video_link ? `Join: ${data.video_link}` : ''} - ${data.firm_name || 'TrueVow'}`

    case 'reschedule':
      return `Hi ${data.client_name || 'there'}, your consultation has been rescheduled to ${data.new_appointment_time || 'a new time'}. ${data.video_link ? `Join: ${data.video_link}` : ''} - ${data.firm_name || 'TrueVow'}`

    default:
      throw new Error(`Unknown SMS template: ${templateName}`)
  }
}

/**
 * POST /api/v1/notifications/sms
 * Send SMS notification (called by Tenant App)
 */
export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const body: SMSNotificationRequest = await request.json()
    
    // Validate required fields
    if (!body.tenant_id || !body.to || !body.template) {
      throw ApiErrors.BAD_REQUEST('Missing required fields: tenant_id, to, template')
    }
    
    // Verify tenant exists
    const { data: tenant, error: tenantError } = await adminSupabase
      .from('core_tenants')
      .select('tenant_id, firm_name')
      .eq('tenant_id', body.tenant_id)
      .is('deleted_at', null)
      .single()
    
    if (tenantError || !tenant) {
      throw ApiErrors.NOT_FOUND('Tenant not found or invalid')
    }
    
    // Load template
    const message = loadSMSTemplate(body.template, {
      ...body.data,
      firm_name: tenant.firm_name || 'TrueVow'
    })
    
    // Send SMS
    const smsResult = await sendSMSReply(
      body.to,
      `TENANT-${body.tenant_id}`, // Use tenant ID as ticket number for tracking
      message
    )
    
    if (!smsResult.success) {
      logger.error('Failed to send SMS:', smsResult.error)
      throw ApiErrors.INTERNAL_ERROR()
    }
    
    // Log SMS in database (optional)
    try {
      await adminSupabase
        .from('notification_logs')
        .insert({
          tenant_id: body.tenant_id,
          notification_type: 'sms',
          recipient: body.to,
          template: body.template,
          status: 'sent',
          message_id: smsResult.messageSid,
          created_at: new Date().toISOString()
        })
    } catch (logError) {
      // Don't fail if logging fails
      logger.warn('Failed to log SMS notification:', logError)
    }
    
    return createSuccessResponse({ success: true,
      message_sid: smsResult.messageSid,
      sent_at: new Date().toISOString()
     })
    
  } catch (error: any) {
    logger.error('Error in POST /api/v1/notifications/sms:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

