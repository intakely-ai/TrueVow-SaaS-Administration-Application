import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/admin/users
 * Get all system admin users
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    // TODO: Check if user has permission to view admin users
    // For now, allow all authenticated users

    const { data: users, error } = await adminSupabase
      .from('system_admin_users')
      .select('*')
      .is('deleted_at', null)
      .order('created_at', { ascending: false })

    if (error) {
      logger.error('Error fetching admin users:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    // Don't return sensitive data
    const sanitizedUsers = users?.map((u: any) => {
      const { mfa_secret, ...rest } = u
      return rest
    })

    return createSuccessResponse({ users: sanitizedUsers || []  })
  } catch (error: any) {
    logger.error('Error fetching admin users:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * POST /api/v1/admin/users
 * Create a new system admin user
 */
export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    // Check if user has permission to create admin users
    const { requirePermission } = await import('@/lib/auth/permissions')
    await requirePermission(user.id, { resource: 'system_admin_users', action: 'write' })

    // TODO: Check if user has permission to create admin users
    // For now, allow all authenticated users

    const body = await request.json()
    const { email, first_name, last_name, title, role, is_active, mfa_enabled } = body

    if (!email || !first_name || !last_name || !role) {
      throw ApiErrors.BAD_REQUEST('email, first_name, last_name, and role are required')
    }

    // Check if email already exists
    const { data: existing } = await adminSupabase
      .from('system_admin_users')
      .select('admin_id')
      .eq('email', email)
      .is('deleted_at', null)
      .single()

    if (existing) {
      throw ApiErrors.BAD_REQUEST('Email already exists')
    }

    const { data: newUser, error } = await adminSupabase
      .from('system_admin_users')
      .insert({
        email,
        first_name,
        last_name,
        title: title || null,
        role,
        is_active: is_active !== false,
        mfa_enabled: mfa_enabled !== false,
        created_by: user.id,
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating admin user:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    // Log audit event
    await adminSupabase.from('system_audit_log').insert({
      event_type: 'user_management',
      event_category: 'admin_user_created',
      actor_type: 'system_admin',
      actor_email: user.email,
      target_type: 'admin_user',
      target_id: newUser.admin_id,
      new_value: { email, role, is_active },
    } as any)

    // Don't return sensitive data
    const { mfa_secret, ...sanitized } = newUser

    return createSuccessResponse({ user: sanitized  }, 201)
  } catch (error: any) {
    logger.error('Error creating admin user:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

