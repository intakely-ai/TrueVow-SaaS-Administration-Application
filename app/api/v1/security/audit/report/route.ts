/**
 * GET /api/v1/security/audit/report
 * Generate security audit report
 */

import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { generateSecurityAuditReport, exportAuditReport, exportAuditReportCSV } from '@/lib/security/testing/auditReporter'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user is admin
    // TODO: Add proper role check

    const searchParams = request.nextUrl.searchParams
    const startDate = searchParams.get('start_date')
    const endDate = searchParams.get('end_date')
    const format = searchParams.get('format') || 'json' // 'json' | 'csv'

    const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // Default: last 30 days
    const end = endDate ? new Date(endDate) : new Date()

    const report = await generateSecurityAuditReport(start, end)

    if (format === 'csv') {
      const csv = await exportAuditReportCSV(report)
      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="security-audit-${report.reportId}.csv"`
        }
      })
    }

    return NextResponse.json(report)
  } catch (error: any) {
    logger.error('Error generating audit report:', error)
    return NextResponse.json(
      { error: 'Failed to generate audit report', details: error.message },
      { status: 500 }
    )
  }
}

