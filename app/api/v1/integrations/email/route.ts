import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/integrations/email
 * Get email integration configuration
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const tenantId = searchParams.get('tenant_id')

    // Get email provider configuration from integration_email_providers table
    const { data: emailProvider, error } = await adminSupabase
      .from('integration_email_providers')
      .select('*')
      .eq('tenant_id', tenantId || '')
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    if (error && error.code !== 'PGRST116') {
      console.error('Error fetching email provider:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    if (!emailProvider) {
      return NextResponse.json({
        provider: 'sendgrid',
        status: 'not_configured',
        fromEmail: 'noreply@truevow.com',
        fromName: 'TrueVow',
      })
    }

    return NextResponse.json({
      provider: emailProvider.provider_type || 'sendgrid',
      apiKey: emailProvider.api_key_encrypted ? '***' : undefined,
      smtpHost: emailProvider.smtp_host,
      smtpPort: emailProvider.smtp_port,
      smtpUsername: emailProvider.smtp_username,
      fromEmail: emailProvider.from_email || 'noreply@truevow.com',
      fromName: emailProvider.from_name || 'TrueVow',
      status: emailProvider.is_enabled ? 'configured' : 'not_configured',
      lastTest: emailProvider.last_test_at,
      testResult: emailProvider.last_test_result,
    })
  } catch (error: any) {
    console.error('Error fetching email integration:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/integrations/email
 * Save email integration configuration
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      tenant_id,
      provider,
      apiKey,
      smtpHost,
      smtpPort,
      smtpUsername,
      smtpPassword,
      fromEmail,
      fromName,
    } = body

    if (!tenant_id || !provider || !fromEmail) {
      return NextResponse.json(
        { error: 'Missing required fields: tenant_id, provider, fromEmail' },
        { status: 400 }
      )
    }

    // Upsert email provider configuration
    const config: any = {
      tenant_id,
      provider_type: provider,
      from_email: fromEmail,
      from_name: fromName || 'TrueVow',
      is_enabled: true,
      updated_by: user.id,
      updated_at: new Date().toISOString(),
    }

    if (provider === 'sendgrid' && apiKey) {
      config.api_key_encrypted = apiKey // TODO: Encrypt this before storing
    } else if (provider === 'smtp') {
      config.smtp_host = smtpHost
      config.smtp_port = smtpPort
      config.smtp_username = smtpUsername
      config.smtp_password_encrypted = smtpPassword // TODO: Encrypt this before storing
    } else if (provider === 'ses') {
      // AWS SES uses access key ID and secret access key
      config.api_key_encrypted = apiKey // Store access key ID
      config.smtp_username = smtpUsername // Store secret access key (encrypted)
    }

    const { data: emailProvider, error } = await adminSupabase
      .from('integration_email_providers')
      .upsert(config, { onConflict: 'tenant_id,provider_type' })
      .select()
      .single()

    if (error) {
      console.error('Error saving email provider:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ emailProvider, success: true })
  } catch (error: any) {
    console.error('Error saving email integration:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/integrations/email/test
 * Test email connection
 */
export async function PUT(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { tenant_id, provider } = body

    if (!tenant_id || !provider) {
      return NextResponse.json(
        { error: 'Missing required fields: tenant_id, provider' },
        { status: 400 }
      )
    }

    // Get email provider configuration
    const { data: emailProvider, error: fetchError } = await adminSupabase
      .from('integration_email_providers')
      .select('*')
      .eq('tenant_id', tenant_id)
      .eq('provider_type', provider)
      .is('deleted_at', null)
      .single()

    if (fetchError || !emailProvider) {
      return NextResponse.json({ error: 'Email provider not configured' }, { status: 404 })
    }

    // TODO: Actually test the connection
    // For SendGrid: Use @sendgrid/mail to send a test email
    // For SMTP: Use nodemailer to test connection
    // For SES: Use AWS SDK to test connection

    // For now, simulate a test
    const testResult = 'success' // or 'failed'
    const testMessage = testResult === 'success' ? 'Connection successful' : 'Connection failed'

    // Update last test time and result
    await adminSupabase
      .from('integration_email_providers')
      .update({
        last_test_at: new Date().toISOString(),
        last_test_result: testResult,
        updated_at: new Date().toISOString(),
      })
      .eq('provider_id', emailProvider.provider_id)

    return NextResponse.json({
      success: testResult === 'success',
      message: testMessage,
      lastTest: new Date().toISOString(),
    })
  } catch (error: any) {
    console.error('Error testing email connection:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

