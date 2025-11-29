import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/tags
 * Get all tags (central tag management system)
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const { searchParams } = new URL(request.url)
    const category = searchParams.get('category') // 'support', 'contact', 'lead', 'tenant', etc.
    const is_active = searchParams.get('is_active')

    let query = adminSupabase
      .from('system_tags')
      .select('*')
      .is('deleted_at', null)
      .order('tag_name', { ascending: true })

    if (category) {
      query = query.eq('category', category)
    }

    if (is_active !== null) {
      query = query.eq('is_active', is_active === 'true')
    }

    const { data: tags, error } = await query

    if (error) {
      logger.error('Error fetching tags:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ tags: tags || []  })
  } catch (error: any) {
    logger.error('Error fetching tags:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * POST /api/v1/tags
 * Create a new tag
 */
export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const body = await request.json()
    const { tag_name, category, color, description, is_active, metadata } = body

    if (!tag_name || !category) {
      throw ApiErrors.BAD_REQUEST('Missing required fields: tag_name, category')
    }

    const { data: tag, error } = await adminSupabase
      .from('system_tags')
      .insert({
        tag_name,
        category,
        color: color || '#6B7280',
        description: description || null,
        is_active: is_active !== undefined ? is_active : true,
        metadata: metadata || {},
        created_by: user.id,
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating tag:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ tag  }, 201)
  } catch (error: any) {
    logger.error('Error creating tag:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * PATCH /api/v1/tags/[id]
 * Update a tag
 */
export const PATCH = withErrorHandler(
  withAuth(async (request: NextRequest, context?: { params: any }) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const { searchParams } = new URL(request.url)
    const tagId = searchParams.get('id')
    const body = await request.json()

    if (!tagId) {
      throw ApiErrors.BAD_REQUEST('Missing tag ID')
    }

    const updates: any = {
      updated_at: new Date().toISOString(),
      updated_by: user.id,
    }

    if (body.tag_name) updates.tag_name = body.tag_name
    if (body.category) updates.category = body.category
    if (body.color) updates.color = body.color
    if (body.description !== undefined) updates.description = body.description
    if (body.is_active !== undefined) updates.is_active = body.is_active
    if (body.metadata) updates.metadata = body.metadata

    const { data: tag, error } = await adminSupabase
      .from('system_tags')
      .update(updates)
      .eq('tag_id', tagId)
      .select()
      .single()

    if (error) {
      logger.error('Error updating tag:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ tag  })
  } catch (error: any) {
    logger.error('Error updating tag:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * DELETE /api/v1/tags/[id]
 * Delete a tag (soft delete)
 */
export const DELETE = withErrorHandler(
  withAuth(async (request: NextRequest, context?: { params: any }) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const { searchParams } = new URL(request.url)
    const tagId = searchParams.get('id')

    if (!tagId) {
      throw ApiErrors.BAD_REQUEST('Missing tag ID')
    }

    const { error } = await adminSupabase
      .from('system_tags')
      .update({
        deleted_at: new Date().toISOString(),
        updated_by: user.id,
      })
      .eq('tag_id', tagId)

    if (error) {
      logger.error('Error deleting tag:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ success: true  })
  } catch (error: any) {
    logger.error('Error deleting tag:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

