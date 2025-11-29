import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { logger } from '@/lib/api/logger'
import { z } from 'zod'

// GET /api/tenants/[id] - Get tenant by ID
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
params
  })
): { params: { id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const { data, error } = await adminSupabase
      .from('core_tenants')
      .select('*')
      .eq('tenant_id', params.id)
      .eq('deleted_at', null)
      .single()

    if (error) {
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    if (!data) {
      throw ApiErrors.NOT_FOUND('Tenant not found')
    }

    return createSuccessResponse({ data  })
  } catch (error: any) {
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
}

// PUT /api/tenants/[id] - Update tenant
export const PUT = withErrorHandler(
  withAuth(async (request: NextRequest) => {
params
  })
): { params: { id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const body = await request.json()
    const { status, account_status_reason, ...updateData } = body

    // Build update object
    const updates: any = {
      ...updateData,
      updated_by: user.id,
      updated_at: new Date().toISOString(),
    }

    // Handle status change
    if (status) {
      updates.status = status
      if (account_status_reason) {
        updates.account_status_reason = account_status_reason
      }
      if (status === 'active') {
        updates.activated_at = new Date().toISOString()
      }
    }

    const { data, error } = await adminSupabase
      .from('core_tenants')
      .update(updates)
      .eq('tenant_id', params.id)
      .select()
      .single()

    if (error) {
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ data  })
  } catch (error: any) {
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
}

// DELETE /api/tenants/[id] - Soft delete tenant
export const DELETE = withErrorHandler(
  withAuth(async (request: NextRequest, context?: { params: any }) => {
params
  })
): { params: { id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const { data, error } = await adminSupabase
      .from('core_tenants')
      .update({
        deleted_at: new Date().toISOString(),
        updated_by: user.id,
        updated_at: new Date().toISOString(),
      })
      .eq('tenant_id', params.id)
      .select()
      .single()

    if (error) {
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ data, message: 'Tenant deleted successfully'  })
  } catch (error: any) {
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
}

