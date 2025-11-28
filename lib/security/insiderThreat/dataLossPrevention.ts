/**
 * Data Loss Prevention (DLP)
 * 
 * Prevents unauthorized data exfiltration and copying
 * NOT LLM-powered - deterministic pattern matching
 */

import { adminSupabase } from '@/lib/supabaseClient'
import crypto from 'crypto'

export interface ExportRequest {
  userId: string
  userEmail?: string
  userRole?: string
  exportType: 'csv' | 'json' | 'pdf' | 'excel' | 'api' | 'bulk_download'
  resourceType: string
  tenantId?: string
  recordCount: number
  columnsExported?: string[]
  filtersApplied?: Record<string, any>
  ipAddress?: string
}

export interface ExportResult {
  allowed: boolean
  requiresApproval: boolean
  approvalRequestId?: string
  exportId?: string
  reason?: string
  limits?: {
    maxRecords?: number
    maxExportsPerDay?: number
  }
}

/**
 * Check if export is allowed
 */
export async function checkExportAllowed(request: ExportRequest): Promise<ExportResult> {
  try {
    // 1. Check daily export count
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const { data: todayExports, error: countError } = await adminSupabase
      .from('security_data_exports')
      .select('export_id')
      .eq('user_id', request.userId)
      .gte('created_at', today.toISOString())

    if (countError) {
      console.error('Error checking export count:', countError)
      return {
        allowed: false,
        requiresApproval: false,
        reason: 'Error checking export limits'
      }
    }

    const exportCount = todayExports?.length || 0

    // 2. Get access rules for exports
    const { data: rules } = await adminSupabase
      .from('security_data_access_rules')
      .select('*')
      .eq('is_active', true)
      .or(`user_role.eq.${request.userRole},user_id.eq.${request.userId}`)
      .eq('resource_type', request.resourceType)
      .single()

    const maxExports = rules?.max_exports_per_day || 10

    if (exportCount >= maxExports) {
      return {
        allowed: false,
        requiresApproval: true,
        reason: `Daily export limit reached (${exportCount}/${maxExports})`
      }
    }

    // 3. Check if sensitive data is being exported
    const sensitiveFields = ['email', 'phone', 'ssn', 'credit_card', 'bank_account', 'password']
    const hasSensitiveData = request.columnsExported?.some(col => 
      sensitiveFields.some(field => col.toLowerCase().includes(field))
    ) || false

    // 4. Check record count limits
    const maxRecords = rules?.max_records_per_query || 1000
    if (request.recordCount > maxRecords) {
      return {
        allowed: false,
        requiresApproval: true,
        reason: `Record count (${request.recordCount}) exceeds limit (${maxRecords})`
      }
    }

    // 5. Determine if approval is required
    const requiresApproval = hasSensitiveData || request.recordCount > 500 || exportCount >= maxExports * 0.8

    if (requiresApproval) {
      // Create approval request
      const approvalId = await createApprovalRequest({
        requestorUserId: request.userId,
        requestorEmail: request.userEmail,
        requestType: 'data_export',
        resourceType: request.resourceType,
        resourceId: undefined,
        tenantId: request.tenantId,
        requestDetails: {
          exportType: request.exportType,
          recordCount: request.recordCount,
          columnsExported: request.columnsExported,
          filtersApplied: request.filtersApplied
        },
        justification: `Export ${request.exportType} of ${request.recordCount} records`
      })

      return {
        allowed: false,
        requiresApproval: true,
        approvalRequestId: approvalId || undefined,
        reason: 'Approval required for this export'
      }
    }

    // 6. Create export record
    const exportId = await createExportRecord(request)

    return {
      allowed: true,
      requiresApproval: false,
      exportId,
      limits: {
        maxRecords,
        maxExportsPerDay: maxExports
      }
    }
  } catch (error) {
    console.error('Error in checkExportAllowed:', error)
    return {
      allowed: false,
      requiresApproval: false,
      reason: 'Error checking export permissions'
    }
  }
}

/**
 * Track data export
 */
export async function trackExport(
  exportId: string,
  fileContent: string | Buffer,
  options: {
    filePath?: string
    sensitiveDataIncluded?: boolean
    piiIncluded?: boolean
    phiIncluded?: boolean
    billingDataIncluded?: boolean
  } = {}
): Promise<void> {
  try {
    const content = typeof fileContent === 'string' ? Buffer.from(fileContent) : fileContent
    const fileHash = crypto.createHash('sha256').update(content).digest('hex')
    const fileSize = content.length

    await adminSupabase
      .from('security_data_exports')
      .update({
        file_size_bytes: fileSize,
        file_path: options.filePath,
        file_hash: fileHash,
        sensitive_data_included: options.sensitiveDataIncluded || false,
        pii_included: options.piiIncluded || false,
        phi_included: options.phiIncluded || false,
        billing_data_included: options.billingDataIncluded || false
      })
      .eq('export_id', exportId)
  } catch (error) {
    console.error('Error tracking export:', error)
  }
}

/**
 * Create export record
 */
async function createExportRecord(request: ExportRequest): Promise<string | null> {
  try {
    const { data, error } = await adminSupabase
      .from('security_data_exports')
      .insert({
        user_id: request.userId,
        user_email: request.userEmail,
        user_role: request.userRole,
        export_type: request.exportType,
        resource_type: request.resourceType,
        tenant_id: request.tenantId,
        record_count: request.recordCount,
        columns_exported: request.columnsExported || [],
        filters_applied: request.filtersApplied || {},
        ip_address: request.ipAddress
      })
      .select('export_id')
      .single()

    if (error) {
      console.error('Error creating export record:', error)
      return null
    }

    return data?.export_id || null
  } catch (error) {
    console.error('Error in createExportRecord:', error)
    return null
  }
}

/**
 * Create approval request
 */
async function createApprovalRequest(request: {
  requestorUserId: string
  requestorEmail?: string
  requestType: string
  resourceType: string
  resourceId?: string
  tenantId?: string
  requestDetails: Record<string, any>
  justification: string
}): Promise<string | null> {
  try {
    const { data, error } = await adminSupabase
      .from('security_approval_requests')
      .insert({
        requestor_user_id: request.requestorUserId,
        requestor_email: request.requestorEmail,
        request_type: request.requestType,
        resource_type: request.resourceType,
        resource_id: request.resourceId,
        tenant_id: request.tenantId,
        request_details: request.requestDetails,
        justification: request.justification,
        approval_status: 'pending',
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24 hours
      })
      .select('approval_id')
      .single()

    if (error) {
      console.error('Error creating approval request:', error)
      return null
    }

    return data?.approval_id || null
  } catch (error) {
    console.error('Error in createApprovalRequest:', error)
    return null
  }
}

/**
 * Check if data copying is allowed (clipboard, screenshots, etc.)
 */
export function checkCopyAllowed(
  userId: string,
  dataType: string,
  recordCount: number
): {
  allowed: boolean
  reason?: string
  shouldLog: boolean
} {
  // For now, allow copying but log it
  // In production, could implement browser extensions or desktop apps to prevent copying
  
  const shouldLog = recordCount > 10 || ['billing', 'pii', 'phi'].includes(dataType.toLowerCase())

  return {
    allowed: true, // Can't technically prevent, but we log it
    shouldLog
  }
}

