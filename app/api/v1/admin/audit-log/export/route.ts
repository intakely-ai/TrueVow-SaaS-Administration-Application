import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/admin/audit-log/export
 * Export audit log entries as CSV or JSON
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const searchParams = request.nextUrl.searchParams
    const format = searchParams.get('format') || 'csv'

    const event_category = searchParams.get('event_category')
    const actor_type = searchParams.get('actor_type')
    const actor_email = searchParams.get('actor_email')
    const target_type = searchParams.get('target_type')
    const tenant_id = searchParams.get('tenant_id')
    const start_date = searchParams.get('start_date')
    const end_date = searchParams.get('end_date')
    const search = searchParams.get('search')

    let query = adminSupabase
      .from('system_audit_log')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(10000) // Max 10k records for export

    // Apply filters (same as GET endpoint)
    if (event_category) {
      query = query.eq('event_category', event_category)
    }
    if (actor_type) {
      query = query.eq('actor_type', actor_type)
    }
    if (actor_email) {
      query = query.ilike('actor_email', `%${actor_email}%`)
    }
    if (target_type) {
      query = query.eq('target_type', target_type)
    }
    if (tenant_id) {
      query = query.eq('tenant_id', tenant_id)
    }
    if (start_date) {
      query = query.gte('created_at', `${start_date}T00:00:00Z`)
    }
    if (end_date) {
      query = query.lte('created_at', `${end_date}T23:59:59Z`)
    }
    if (search) {
      query = query.ilike('event_type', `%${search}%`)
    }

    const { data: logs, error } = await query

    if (error) {
      logger.error('Error fetching audit logs for export:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    if (format === 'json') {
      return NextResponse.json(
        { logs: logs || [] },
        {
          headers: {
            'Content-Type': 'application/json',
            'Content-Disposition': `attachment; filename="audit-log-${new Date().toISOString().split('T')[0]}.json"`,
          },
        }
      )
    }

    // CSV format
    const headers = [
      'Timestamp',
      'Event Type',
      'Event Category',
      'Actor Type',
      'Actor Email',
      'Actor IP',
      'Target Type',
      'Target ID',
      'Tenant ID',
      'Old Value',
      'New Value',
    ]

    const rows = (logs || []).map((log: any) => [
      log.created_at,
      log.event_type,
      log.event_category,
      log.actor_type,
      log.actor_email || '',
      log.actor_ip || '',
      log.target_type || '',
      log.target_id || '',
      log.tenant_id || '',
      log.old_value ? JSON.stringify(log.old_value) : '',
      log.new_value ? JSON.stringify(log.new_value) : '',
    ])

    const csvContent = [
      headers.join(','),
      ...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')),
    ].join('\n')

    return new NextResponse(csvContent, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="audit-log-${new Date().toISOString().split('T')[0]}.csv"`,
      },
    })
  } catch (error: any) {
    logger.error('Error exporting audit logs:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

