/**
 * GET /api/v1/security/compliance/check
 * Run compliance checks
 */

import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { runComplianceChecks } from '@/lib/security/testing/complianceChecker'
import { logger } from '@/lib/api/logger';

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user is admin
    // TODO: Add proper role check

    const checks = await runComplianceChecks()

    return NextResponse.json({
      checks,
      overallCompliant: checks.every(c => c.compliant),
      overallScore: Math.round(checks.reduce((sum, c) => sum + c.score, 0) / checks.length)
    })
  } catch (error: any) {
    logger.error('Error running compliance checks:', error)
    return NextResponse.json(
      { error: 'Failed to run compliance checks', details: error.message },
      { status: 500 }
    )
  }
}

