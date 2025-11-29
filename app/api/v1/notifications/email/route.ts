/**
 * POST /api/v1/notifications/email
 * Send email notification (called by Tenant App)
 * 
 * This endpoint is called by Tenant App containers to send emails via SaaS Admin's SendGrid account.
 */

import { NextRequest } from 'next/server'
import { sendEmail } from '@/lib/email/sender'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

interface EmailNotificationRequest {
  tenant_id: string
  to: string
  template: string // 'booking_confirmation', 'new_lead_alert', 'reminder_24h', 'reminder_1h', 'daily_summary'
  data: Record<string, any> // Template variables
  fromEmail?: string
  fromName?: string
  replyTo?: string
}

/**
 * Load email template
 */
async function loadTemplate(templateName: string, data: Record<string, any>): Promise<{ subject: string; text: string; html: string }> {
  // TODO: Load from database or file system
  // For now, use inline templates
  
  switch (templateName) {
    case 'booking_confirmation':
      return {
        subject: `Consultation Confirmed - ${data.appointment_time || 'Your Appointment'}`,
        text: `Hi ${data.client_name || 'there'},

Your consultation has been confirmed for ${data.appointment_time || 'your scheduled time'}.

${data.attorney_name ? `You'll be meeting with ${data.attorney_name}.` : ''}
${data.video_link ? `Join via video: ${data.video_link}` : ''}

If you need to reschedule, please call us at ${data.firm_phone || 'our office'}.

We look forward to speaking with you!

${data.firm_name || 'TrueVow'}`,
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: #f5f5f5; padding: 20px; border-radius: 8px 8px 0 0; }
              .content { background: white; padding: 20px; border-radius: 0 0 8px 8px; }
              .button { display: inline-block; padding: 12px 24px; background: #007bff; color: white; text-decoration: none; border-radius: 4px; margin: 20px 0; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h2 style="margin: 0; color: #333;">Consultation Confirmed</h2>
              </div>
              <div class="content">
                <p>Hi ${data.client_name || 'there'},</p>
                <p>Your consultation has been confirmed for <strong>${data.appointment_time || 'your scheduled time'}</strong>.</p>
                ${data.attorney_name ? `<p>You'll be meeting with <strong>${data.attorney_name}</strong>.</p>` : ''}
                ${data.video_link ? `<p><a href="${data.video_link}" class="button">Join Video Call</a></p>` : ''}
                <p>If you need to reschedule, please call us at ${data.firm_phone || 'our office'}.</p>
                <p>We look forward to speaking with you!</p>
                <p>Best regards,<br>${data.firm_name || 'TrueVow'}</p>
              </div>
            </div>
          </body>
          </html>
        `
      }
    
    case 'new_lead_alert':
      return {
        subject: `New Lead: ${data.lead_name || 'New Potential Client'}`,
        text: `New lead received:

Name: ${data.lead_name || 'N/A'}
Phone: ${data.lead_phone || 'N/A'}
Email: ${data.lead_email || 'N/A'}
Practice Area: ${data.practice_area || 'N/A'}
Lead Score: ${data.lead_score || 'N/A'} (Grade: ${data.lead_grade || 'N/A'})
Estimated Value: ${data.estimated_value || 'N/A'}

View lead: ${data.lead_url || 'Dashboard'}`,
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: #f5f5f5; padding: 20px; border-radius: 8px 8px 0 0; }
              .content { background: white; padding: 20px; border-radius: 0 0 8px 8px; }
              .button { display: inline-block; padding: 12px 24px; background: #007bff; color: white; text-decoration: none; border-radius: 4px; margin: 20px 0; }
              .info-row { margin: 10px 0; }
              .label { font-weight: bold; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h2 style="margin: 0; color: #333;">New Lead Alert</h2>
              </div>
              <div class="content">
                <div class="info-row"><span class="label">Name:</span> ${data.lead_name || 'N/A'}</div>
                <div class="info-row"><span class="label">Phone:</span> ${data.lead_phone || 'N/A'}</div>
                <div class="info-row"><span class="label">Email:</span> ${data.lead_email || 'N/A'}</div>
                <div class="info-row"><span class="label">Practice Area:</span> ${data.practice_area || 'N/A'}</div>
                <div class="info-row"><span class="label">Lead Score:</span> ${data.lead_score || 'N/A'} (Grade: ${data.lead_grade || 'N/A'})</div>
                <div class="info-row"><span class="label">Estimated Value:</span> ${data.estimated_value || 'N/A'}</div>
                ${data.lead_url ? `<p><a href="${data.lead_url}" class="button">View Lead</a></p>` : ''}
              </div>
            </div>
          </body>
          </html>
        `
      }
    
    case 'reminder_24h':
      return {
        subject: `Reminder: Consultation Tomorrow at ${data.appointment_time || 'Your Scheduled Time'}`,
        text: `Hi ${data.client_name || 'there'},

This is a reminder that you have a consultation scheduled for tomorrow at ${data.appointment_time || 'your scheduled time'}.

${data.attorney_name ? `You'll be meeting with ${data.attorney_name}.` : ''}
${data.video_link ? `Join via video: ${data.video_link}` : ''}

If you need to reschedule, please call us at ${data.firm_phone || 'our office'}.

See you tomorrow!

${data.firm_name || 'TrueVow'}`,
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: #f5f5f5; padding: 20px; border-radius: 8px 8px 0 0; }
              .content { background: white; padding: 20px; border-radius: 0 0 8px 8px; }
              .button { display: inline-block; padding: 12px 24px; background: #007bff; color: white; text-decoration: none; border-radius: 4px; margin: 20px 0; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h2 style="margin: 0; color: #333;">Consultation Reminder</h2>
              </div>
              <div class="content">
                <p>Hi ${data.client_name || 'there'},</p>
                <p>This is a reminder that you have a consultation scheduled for <strong>tomorrow at ${data.appointment_time || 'your scheduled time'}</strong>.</p>
                ${data.attorney_name ? `<p>You'll be meeting with <strong>${data.attorney_name}</strong>.</p>` : ''}
                ${data.video_link ? `<p><a href="${data.video_link}" class="button">Join Video Call</a></p>` : ''}
                <p>If you need to reschedule, please call us at ${data.firm_phone || 'our office'}.</p>
                <p>See you tomorrow!</p>
                <p>Best regards,<br>${data.firm_name || 'TrueVow'}</p>
              </div>
            </div>
          </body>
          </html>
        `
      }
    
    case 'reminder_1h':
      return {
        subject: `Reminder: Consultation in 1 Hour`,
        text: `Hi ${data.client_name || 'there'},

Your consultation is scheduled to start in 1 hour at ${data.appointment_time || 'your scheduled time'}.

${data.attorney_name ? `You'll be meeting with ${data.attorney_name}.` : ''}
${data.video_link ? `Join via video: ${data.video_link}` : ''}

We look forward to speaking with you!

${data.firm_name || 'TrueVow'}`,
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: #f5f5f5; padding: 20px; border-radius: 8px 8px 0 0; }
              .content { background: white; padding: 20px; border-radius: 0 0 8px 8px; }
              .button { display: inline-block; padding: 12px 24px; background: #007bff; color: white; text-decoration: none; border-radius: 4px; margin: 20px 0; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h2 style="margin: 0; color: #333;">Consultation Starting Soon</h2>
              </div>
              <div class="content">
                <p>Hi ${data.client_name || 'there'},</p>
                <p>Your consultation is scheduled to start <strong>in 1 hour at ${data.appointment_time || 'your scheduled time'}</strong>.</p>
                ${data.attorney_name ? `<p>You'll be meeting with <strong>${data.attorney_name}</strong>.</p>` : ''}
                ${data.video_link ? `<p><a href="${data.video_link}" class="button">Join Video Call</a></p>` : ''}
                <p>We look forward to speaking with you!</p>
                <p>Best regards,<br>${data.firm_name || 'TrueVow'}</p>
              </div>
            </div>
          </body>
          </html>
        `
      }
    
    case 'daily_summary':
      return {
        subject: `Daily Summary - ${data.date || 'Today'}`,
        text: `Daily Summary for ${data.date || 'today'}:

Total Calls: ${data.total_calls || 0}
Qualified Leads: ${data.qualified_leads || 0}
Bookings: ${data.bookings || 0}
Conversion Rate: ${data.conversion_rate || 0}%

View dashboard: ${data.dashboard_url || 'Dashboard'}`,
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: #f5f5f5; padding: 20px; border-radius: 8px 8px 0 0; }
              .content { background: white; padding: 20px; border-radius: 0 0 8px 8px; }
              .metric { margin: 15px 0; padding: 10px; background: #f9f9f9; border-radius: 4px; }
              .metric-label { font-weight: bold; color: #666; }
              .metric-value { font-size: 24px; color: #333; margin-top: 5px; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h2 style="margin: 0; color: #333;">Daily Summary - ${data.date || 'Today'}</h2>
              </div>
              <div class="content">
                <div class="metric">
                  <div class="metric-label">Total Calls</div>
                  <div class="metric-value">${data.total_calls || 0}</div>
                </div>
                <div class="metric">
                  <div class="metric-label">Qualified Leads</div>
                  <div class="metric-value">${data.qualified_leads || 0}</div>
                </div>
                <div class="metric">
                  <div class="metric-label">Bookings</div>
                  <div class="metric-value">${data.bookings || 0}</div>
                </div>
                <div class="metric">
                  <div class="metric-label">Conversion Rate</div>
                  <div class="metric-value">${data.conversion_rate || 0}%</div>
                </div>
                ${data.dashboard_url ? `<p><a href="${data.dashboard_url}">View Dashboard</a></p>` : ''}
              </div>
            </div>
          </body>
          </html>
        `
      }
    
    default:
      throw new Error(`Unknown template: ${templateName}`)
  }
}

/**
 * POST /api/v1/notifications/email
 * Send email notification (called by Tenant App)
 */
export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const body: EmailNotificationRequest = await request.json()
    
    // Validate required fields
    if (!body.tenant_id || !body.to || !body.template) {
      throw ApiErrors.BAD_REQUEST('Missing required fields: tenant_id, to, template')
    }
    
    // Verify tenant exists
    const { data: tenant, error: tenantError } = await adminSupabase
      .from('core_tenants')
      .select('tenant_id, firm_name, primary_contact_email')
      .eq('tenant_id', body.tenant_id)
      .is('deleted_at', null)
      .single()
    
    if (tenantError || !tenant) {
      throw ApiErrors.NOT_FOUND('Tenant not found or invalid')
    }
    
    // Load template
    const template = await loadTemplate(body.template, {
      ...body.data,
      firm_name: tenant.firm_name || 'TrueVow'
    })
    
    // Send email
    const emailResult = await sendEmail({
      to: body.to,
      subject: template.subject,
      text: template.text,
      html: template.html,
      fromEmail: body.fromEmail,
      fromName: body.fromName || tenant.firm_name || 'TrueVow',
      replyTo: body.replyTo
    })
    
    if (!emailResult.success) {
      logger.error('Failed to send email:', emailResult.error)
      throw ApiErrors.INTERNAL_ERROR()
    }
    
    // Log email in database (optional)
    try {
      await adminSupabase
        .from('notification_logs')
        .insert({
          tenant_id: body.tenant_id,
          notification_type: 'email',
          recipient: body.to,
          template: body.template,
          status: 'sent',
          message_id: emailResult.messageId,
          created_at: new Date().toISOString()
        })
    } catch (logError) {
      // Don't fail if logging fails
      logger.warn('Failed to log email notification:', logError)
    }
    
    return createSuccessResponse({ success: true,
      message_id: emailResult.messageId,
      sent_at: new Date().toISOString()
     })
    
  } catch (error: any) {
    logger.error('Error in POST /api/v1/notifications/email:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

